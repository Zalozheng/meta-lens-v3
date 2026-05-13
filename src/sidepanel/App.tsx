import { useEffect, useMemo, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import CanvasView from '@/canvas/CanvasView';
import OutlineView from '@/outline/OutlineView';
import AskView from '@/ask/AskView';
import { useStore, selectActiveNote } from '@/store/useStore';
import { digestText, noteToMarkdown } from '@/lib/digest';
import { exportNoteZip, triggerDownload } from '@/lib/export';
import {
  IconSidebar,
  IconSun,
  IconMoon,
  IconNet,
  IconList,
  IconWand,
  IconCopy,
  IconDownload,
  IconZip,
  IconRefresh,
  IconSend,
  IconSettings,
  IconBolt,
} from '@/components/Icons';
import SettingsModal from '@/components/SettingsModal';
import Toaster, { toast } from '@/components/Toaster';
import { loadSettings } from '@/lib/settings';
import { chat } from '@/lib/llm';
import { buildFollowup } from '@/lib/digest';

export default function App() {
  const init = useStore((s) => s.init);
  const view = useStore((s) => s.view);
  const setView = useStore((s) => s.setView);
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const note = useStore(selectActiveNote);
  const renameNote = useStore((s) => s.renameNote);
  const createNote = useStore((s) => s.createNote);
  const addNode = useStore((s) => s.addNode);
  const bumpRound = useStore((s) => s.bumpRound);
  const setFollowup = useStore((s) => s.setFollowup);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [paste, setPaste] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [llmBusy, setLlmBusy] = useState(false);
  const [abortRef, setAbortRef] = useState<AbortController | null>(null);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // ensure at least one note
  useEffect(() => {
    if (!note && Object.keys(useStore.getState().notes).length === 0) {
      createNote('未命名笔记');
    }
  }, [note, createNote]);

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const editing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable;
      if (editing) return;
      if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        addNode();
        e.preventDefault();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        setSidebarOpen((v) => !v);
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [addNode]);

  const md = useMemo(() => (note ? noteToMarkdown(note) : ''), [note]);

  const onDigest = () => {
    const blocks = digestText(paste);
    if (!blocks.length || !note) return;
    blocks.forEach((b) => addNode({ type: 'point', label: b.label, content: b.content }));
    setPaste('');
    bumpRound();
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {}
  };

  const download = (text: string, filename: string) => {
    triggerDownload(new Blob([text], { type: 'text/markdown;charset=utf-8' }), filename);
  };

  const exportZip = async () => {
    if (!note) return;
    const blob = await exportNoteZip(note);
    triggerDownload(blob, `${(note.title || 'meta-lens').replace(/[\\/:*?"<>|]/g, '_')}.zip`);
  };

  const inject = (text: string) => {
    if (!text.trim()) {
      toast('追问内容为空', 'err');
      return;
    }
    chrome?.runtime?.sendMessage?.({ type: 'INJECT_PROMPT', text }, (res) => {
      if (chrome.runtime.lastError) {
        toast(chrome.runtime.lastError.message || '注入失败', 'err');
        return;
      }
      if (res?.ok) toast('已注入到当前页面', 'ok');
      else toast(res?.error || '未找到输入框', 'err');
    });
  };

  const llmRegen = async () => {
    if (!note) return;
    if (llmBusy) {
      abortRef?.abort();
      return;
    }
    const base = buildFollowup(note, 'step');
    if (!base) {
      toast('没有节点可用于追问', 'err');
      return;
    }
    const settings = await loadSettings();
    if (settings.provider !== 'ollama' && !settings.apiKey) {
      toast('请先在设置中填写 API Key', 'err');
      setSettingsOpen(true);
      return;
    }
    const ctrl = new AbortController();
    setAbortRef(ctrl);
    setLlmBusy(true);
    setFollowup('');
    let acc = '';
    try {
      await chat(
        settings,
        [
          { role: 'system', content: settings.systemPrompt },
          { role: 'user', content: base },
        ],
        {
          signal: ctrl.signal,
          onDelta: (t) => {
            acc += t;
            setFollowup(acc);
          },
        },
      );
      toast('追问已生成', 'ok');
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast((e as Error).message, 'err');
    } finally {
      setLlmBusy(false);
      setAbortRef(null);
    }
  };

  return (
    <div className="app">
      <header className="hdr">
        <button
          className="ibtn"
          title="笔记列表 (Ctrl+B)"
          onClick={() => setSidebarOpen((v) => !v)}
        >
          <IconSidebar />
        </button>
        <div className="brand">
          <div className="logo" />
          <b>Meta-Lens</b>
        </div>
        <input
          className="doc-title"
          placeholder="笔记标题…"
          value={note?.title ?? ''}
          onChange={(e) => note && renameNote(note.id, e.target.value)}
        />
        <div className="theme-tg">
          <button className="ibtn sm" title="浅色" onClick={() => setTheme('light')}>
            <IconSun />
          </button>
          <button className="ibtn sm" title="深色" onClick={() => setTheme('dark')}>
            <IconMoon />
          </button>
          <button className="ibtn sm" title="模型设置" onClick={() => setSettingsOpen(true)}>
            <IconSettings />
          </button>
        </div>
      </header>

      <div className={`layout ${sidebarOpen ? '' : 'collapsed'}`}>
        <Sidebar open={sidebarOpen} />
        <main className="main">
          <div className="sub-tabs">
            <button
              className={`stab ${view === 'canvas' ? 'active' : ''}`}
              onClick={() => setView('canvas')}
              title="节点画布"
            >
              <IconNet /> 画布
            </button>
            <button
              className={`stab ${view === 'outline' ? 'active' : ''}`}
              onClick={() => setView('outline')}
              title="大纲列表"
            >
              <IconList /> 大纲
            </button>
            <button
              className={`stab ${view === 'ask' ? 'active' : ''}`}
              onClick={() => setView('ask')}
              title="追问蒸馏"
            >
              <IconWand /> 追问
            </button>
          </div>

          <div className="view-host">
            {view === 'canvas' && <CanvasView />}
            {view === 'outline' && <OutlineView />}
            {view === 'ask' && <AskView />}
          </div>

          {view !== 'ask' && (
            <div className="paste-bar">
              <textarea
                rows={2}
                placeholder="粘贴 AI 回答 → 自动切块成节点"
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
              />
              <button className="btn-primary" onClick={onDigest} title="智能切块并加入画布">
                整理
              </button>
            </div>
          )}

          {view !== 'ask' ? (
            <div className="footer">
              <button className="ibtn" title="复制 Markdown" onClick={() => copy(md)}>
                <IconCopy /> 复制
              </button>
              <button
                className="ibtn"
                title="下载 .md"
                onClick={() =>
                  download(md, `${(note?.title || 'note').replace(/[\\/:*?"<>|]/g, '_')}.md`)
                }
              >
                <IconDownload /> .md
              </button>
              <span className="spacer" />
              <button className="ibtn primary wide" title="导出 Obsidian 图谱 ZIP" onClick={exportZip}>
                <IconZip /> ZIP 图谱
              </button>
            </div>
          ) : (
            <div className="footer">
              <button
                className="ibtn"
                title={llmBusy ? '停止' : '调用 LLM 生成追问'}
                onClick={llmRegen}
              >
                {llmBusy ? <><IconRefresh /> 停止</> : <><IconBolt /> AI 追问</>}
              </button>
              <button
                className="ibtn"
                title="本地重置（按节点重新生成模板）"
                onClick={() => note && setFollowup(buildFollowup(note, 'step'))}
              >
                <IconRefresh /> 模板
              </button>
              <button
                className="ibtn"
                title="复制追问"
                onClick={() => copy(note?.followup || '')}
              >
                <IconCopy /> 复制
              </button>
              <button
                className="ibtn"
                title="下载追问 .md"
                onClick={() =>
                  download(
                    note?.followup || '',
                    `${(note?.title || 'note').replace(/[\\/:*?"<>|]/g, '_')}-追问.md`,
                  )
                }
              >
                <IconDownload /> .md
              </button>
              <span className="spacer" />
              <button
                className="ibtn primary wide"
                title="注入当前网页输入框"
                onClick={() => inject(note?.followup || '')}
              >
                <IconSend /> 注入
              </button>
            </div>
          )}
        </main>
      </div>
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      <Toaster />
    </div>
  );
}
