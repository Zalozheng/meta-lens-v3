// Floating "clip to Meta-Lens" button on text selection
(() => {
  const W = window as unknown as { __mlV2Injected?: boolean };
  if (W.__mlV2Injected) return;
  W.__mlV2Injected = true;

  let bubble: HTMLDivElement | null = null;
  let timer: number | null = null;

  const ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;

  const remove = () => {
    bubble?.remove();
    bubble = null;
  };

  document.addEventListener('mousedown', (e) => {
    if (bubble && !bubble.contains(e.target as Node)) remove();
  });

  document.addEventListener('mouseup', (e) => {
    if (bubble && bubble.contains(e.target as Node)) return;
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const sel = (window.getSelection()?.toString() || '').trim();
      remove();
      if (sel.length < 2) return;
      bubble = buildBubble(sel, e.pageX, e.pageY);
      document.body.appendChild(bubble);
    }, 200);
  });

  function buildBubble(text: string, x: number, y: number): HTMLDivElement {
    const el = document.createElement('div');
    el.style.cssText = `
      all:initial;position:absolute;top:${y + 12}px;left:${x + 12}px;z-index:2147483647;
      display:inline-flex;align-items:center;gap:6px;
      background:linear-gradient(135deg,#8b5cf6,#7c3aed);color:#fff;
      padding:7px 12px;border-radius:99px;
      font:600 12px/1 -apple-system,system-ui,sans-serif;cursor:pointer;
      box-shadow:0 6px 18px rgba(124,58,237,.45);user-select:none;
    `;
    el.innerHTML = `${ICON}<span style="all:unset">摘录</span><span data-ml-q="1" style="all:unset;margin-left:6px;opacity:.8;border-left:1px solid rgba(255,255,255,.4);padding-left:8px" title="作为问题节点">?</span>`;
    el.addEventListener('mousedown', (ev) => ev.preventDefault());
    el.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement;
      const asQ = target?.getAttribute?.('data-ml-q') === '1';
      chrome.runtime.sendMessage({
        action: 'EXTRACT_TEXT',
        payload: { text, asQuestion: asQ },
      });
      remove();
    });
    return el;
  }
})();

export {};
