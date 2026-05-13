/// <reference types="chrome" />
import { loadState, saveState } from '@/lib/storage';
import { newNode, newNote, type AppState } from '@/lib/types';

chrome.runtime.onInstalled.addListener(async () => {
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch {}
  try {
    chrome.contextMenus.create({
      id: 'ml-extract',
      title: '摘录到 Meta-Lens',
      contexts: ['selection'],
    });
    chrome.contextMenus.create({
      id: 'ml-extract-question',
      title: '作为问题节点摘录',
      contexts: ['selection'],
    });
  } catch {}
});

chrome.action.onClicked.addListener(async (tab) => {
  if (tab?.id) {
    try {
      await chrome.sidePanel.open({ tabId: tab.id });
    } catch {}
  }
});

chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd === 'new-note') {
    const s = (await loadState()) as Partial<AppState>;
    const notes = { ...(s.notes || {}) };
    const n = newNote();
    notes[n.id] = n;
    const next: AppState = {
      notes,
      activeId: n.id,
      theme: s.theme ?? 'dark',
      view: s.view ?? 'canvas',
    };
    await saveState(next);
  }
});

chrome.contextMenus?.onClicked.addListener(async (info, tab) => {
  if (!info.selectionText) return;
  const asQuestion = info.menuItemId === 'ml-extract-question';
  await extractSelection(info.selectionText, tab?.url, asQuestion);
  if (tab?.windowId != null) {
    try {
      await chrome.sidePanel.open({ windowId: tab.windowId });
    } catch {}
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.action === 'EXTRACT_TEXT') {
    (async () => {
      await extractSelection(
        msg.payload?.text || '',
        sender.tab?.url,
        !!msg.payload?.asQuestion,
      );
      if (sender.tab?.windowId != null) {
        try {
          await chrome.sidePanel.open({ windowId: sender.tab.windowId });
        } catch {}
      }
      sendResponse({ ok: true });
    })();
    return true;
  }
  if (msg?.type === 'INJECT_PROMPT') {
    (async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab?.id) {
          sendResponse({ ok: false, error: 'No active tab' });
          return;
        }
        const [res] = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: injectText,
          args: [msg.text || ''],
        });
        sendResponse({ ok: !!res?.result });
      } catch (err) {
        sendResponse({ ok: false, error: (err as Error).message });
      }
    })();
    return true;
  }
  return false;
});

async function extractSelection(text: string, url: string | undefined, asQuestion: boolean) {
  const s = (await loadState()) as Partial<AppState>;
  const notes = { ...(s.notes || {}) };
  let activeId = s.activeId && notes[s.activeId] ? s.activeId : null;
  if (!activeId) {
    const n = newNote();
    notes[n.id] = n;
    activeId = n.id;
  }
  const note = notes[activeId]!;
  const maxY = note.nodes.reduce((m, n) => Math.max(m, n.y + 160), 40);
  const node = newNode({
    type: asQuestion ? 'question' : 'web',
    label: asQuestion ? '待解问题' : '网页摘录',
    content: text,
    sourceUrl: url,
    x: 40,
    y: maxY,
    round: note.round,
  });
  const updated = { ...note, nodes: [...note.nodes, node], updated: Date.now() };
  notes[activeId] = updated;
  const next: AppState = {
    notes,
    activeId,
    theme: s.theme ?? 'dark',
    view: s.view ?? 'canvas',
  };
  await saveState(next);
}

function injectText(text: string) {
  const cur = document.activeElement as HTMLElement | null;
  const isEditable = (el: HTMLElement | null) =>
    !!el && (el.isContentEditable || ['TEXTAREA', 'INPUT'].includes(el.tagName));
  const el =
    (isEditable(cur) ? cur : null) ||
    (document.querySelector(
      'textarea,[contenteditable="true"],input[type=text]',
    ) as HTMLElement | null);
  if (!el) return false;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
    const input = el as HTMLInputElement | HTMLTextAreaElement;
    input.focus();
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    el.focus();
    el.innerText = text;
    el.dispatchEvent(new InputEvent('input', { bubbles: true }));
  }
  return true;
}

export {};
