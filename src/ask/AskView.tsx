import { useEffect, useState } from 'react';
import { useStore, selectActiveNote } from '@/store/useStore';
import { buildFollowup } from '@/lib/digest';

export default function AskView() {
  const note = useStore(selectActiveNote);
  const setFollowup = useStore((s) => s.setFollowup);
  const [mode, setMode] = useState<'step' | 'bulk'>('step');
  const [onlySelected, setOnlySelected] = useState(false);

  // re-generate followup when mode/notes change (simple heuristic)
  useEffect(() => {
    if (!note) return;
    const txt = buildFollowup(note, mode);
    setFollowup(txt);
  }, [note?.id, mode]);

  if (!note) return <section className="view ask-view active" />;
  return (
    <section className="view ask-view active ask">
      <div className="opt-head">
        <div className="opt-actions">
          <button className={`chip ${mode === 'step' ? 'on' : ''}`} onClick={() => setMode('step')}>
            步进
          </button>
          <button className={`chip ${mode === 'bulk' ? 'on' : ''}`} onClick={() => setMode('bulk')}>
            合并
          </button>
          <button
            className={`chip ${onlySelected ? 'on' : ''}`}
            onClick={() => setOnlySelected((v) => !v)}
            title="仅基于选中节点（暂以全部为基础）"
          >
            仅选中
          </button>
        </div>
      </div>
      <textarea
        className="followup"
        value={note.followup}
        onChange={(e) => setFollowup(e.target.value)}
        placeholder="整理内容后，这里会自动生成下一轮追问…"
      />
    </section>
  );
}
