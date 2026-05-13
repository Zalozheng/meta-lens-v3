import { useMemo, useState } from 'react';
import { useStore, selectActiveNote } from '@/store/useStore';
import type { NoteNode } from '@/lib/types';
import { IconChevron } from '@/components/Icons';

interface TreeNode {
  node: NoteNode;
  children: TreeNode[];
}

function buildTree(
  nodes: NoteNode[],
  edges: { from: string; to: string }[],
): TreeNode[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const childMap = new Map<string, string[]>();
  const parentMap = new Map<string, string>();
  for (const e of edges) {
    if (!byId.has(e.from) || !byId.has(e.to)) continue;
    if (parentMap.has(e.to)) continue; // one parent only
    parentMap.set(e.to, e.from);
    if (!childMap.has(e.from)) childMap.set(e.from, []);
    childMap.get(e.from)!.push(e.to);
  }
  const roots = nodes.filter((n) => !parentMap.has(n.id));
  const build = (id: string, seen: Set<string>): TreeNode => {
    seen.add(id);
    const kids = (childMap.get(id) || []).filter((c) => !seen.has(c));
    return { node: byId.get(id)!, children: kids.map((c) => build(c, seen)) };
  };
  const seen = new Set<string>();
  return roots.map((r) => build(r.id, seen));
}

function TreeItem({
  item,
  depth,
  onUpdate,
}: {
  item: TreeNode;
  depth: number;
  onUpdate: (id: string, patch: Partial<NoteNode>) => void;
}) {
  const [open, setOpen] = useState(true);
  const hasKids = item.children.length > 0;
  return (
    <div className={`tnode ${depth === 0 ? 'root' : ''}`}>
      <div className="thdr">
        <span
          className={`caret ${hasKids ? (open ? 'open' : '') : 'empty'}`}
          onClick={() => hasKids && setOpen((v) => !v)}
        >
          <IconChevron />
        </span>
        <span className="type-chip">{item.node.type}</span>
        <input
          className="tlabel"
          defaultValue={item.node.label}
          onBlur={(e) =>
            onUpdate(item.node.id, { label: e.target.value.trim() || '节点' })
          }
          style={{ background: 'transparent', border: 0, outline: 0 }}
        />
        <span style={{ fontSize: 11, color: 'var(--muted)' }}>R{item.node.round}</span>
      </div>
      {open && item.node.content && <div className="tbody">{item.node.content}</div>}
      {open &&
        item.children.map((c) => (
          <TreeItem key={c.node.id} item={c} depth={depth + 1} onUpdate={onUpdate} />
        ))}
    </div>
  );
}

export default function OutlineView() {
  const note = useStore(selectActiveNote);
  const updateNode = useStore((s) => s.updateNode);
  const tree = useMemo(
    () => (note ? buildTree(note.nodes, note.edges) : []),
    [note?.nodes, note?.edges],
  );
  if (!note) return <section className="view list-view active" />;
  return (
    <section className="view list-view active">
      <div className="ol-tree">
        {note.nodes.length === 0 && (
          <div style={{ color: 'var(--muted)' }}>
            还没有节点。切换到画布新增，或在网页上划词摘录。
          </div>
        )}
        {tree.map((t) => (
          <TreeItem key={t.node.id} item={t} depth={0} onUpdate={updateNode} />
        ))}
      </div>
    </section>
  );
}
