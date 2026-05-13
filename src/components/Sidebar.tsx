import { useMemo } from 'react';
import { useStore } from '@/store/useStore';
import { IconPlus, IconTrash } from './Icons';

export default function Sidebar({ open }: { open: boolean }) {
  const notes = useStore((s) => s.notes);
  const activeId = useStore((s) => s.activeId);
  const createNote = useStore((s) => s.createNote);
  const selectNote = useStore((s) => s.selectNote);
  const deleteNote = useStore((s) => s.deleteNote);

  const sorted = useMemo(
    () =>
      Object.values(notes).sort((a, b) => (b.updated || b.created) - (a.updated || a.created)),
    [notes],
  );

  return (
    <aside className="sidebar" style={{ display: open ? 'flex' : 'none' }}>
      <div className="sb-head">
        <span>笔记 · {sorted.length}</span>
        <button className="ibtn sm" title="新建笔记 (Ctrl+Shift+N)" onClick={() => createNote()}>
          <IconPlus />
        </button>
      </div>
      <div className="notes-list">
        {sorted.map((n) => (
          <div
            key={n.id}
            className={`note-item ${n.id === activeId ? 'active' : ''}`}
            onClick={() => selectNote(n.id)}
          >
            <div className="n-title" title={n.title}>
              {n.title || '未命名笔记'}
            </div>
            <div className="n-meta">{n.nodes.length}</div>
            <button
              className="ibtn sm n-del"
              title="删除"
              onClick={(e) => {
                e.stopPropagation();
                if (confirm(`删除笔记「${n.title}」？此操作不可撤销。`)) deleteNote(n.id);
              }}
            >
              <IconTrash />
            </button>
          </div>
        ))}
        {sorted.length === 0 && (
          <div style={{ color: 'var(--muted)', padding: 10 }}>还没有笔记，点击 + 新建。</div>
        )}
      </div>
    </aside>
  );
}
