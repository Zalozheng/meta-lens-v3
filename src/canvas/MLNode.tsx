import { memo, useCallback, useState } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { useStore } from '@/store/useStore';
import type { NoteNode, NodeType } from '@/lib/types';

const TYPES: NodeType[] = ['point', 'evidence', 'concept', 'question', 'todo', 'web'];

export type MLData = NoteNode;

function MLNodeView({ id, data, selected }: NodeProps) {
  const node = data as unknown as MLData;
  const update = useStore((s) => s.updateNode);
  const [editingLabel, setEditingLabel] = useState(false);

  const onToggleCollapse = useCallback(
    () => update(id, { collapsed: !node.collapsed }),
    [id, node.collapsed, update],
  );

  const onCycleType = useCallback(() => {
    const idx = TYPES.indexOf(node.type);
    const next = TYPES[(idx + 1) % TYPES.length];
    update(id, { type: next });
  }, [id, node.type, update]);

  return (
    <div
      className={`ml-node${selected ? ' selected' : ''}`}
      style={{ width: node.w }}
    >
      <Handle type="target" position={Position.Left} />
      <div className={`hdr-row ${node.type}`}>
        <button
          className="type-chip"
          onClick={(e) => {
            e.stopPropagation();
            onCycleType();
          }}
          title="切换节点类型"
        >
          {node.type}
        </button>
        {editingLabel ? (
          <input
            autoFocus
            defaultValue={node.label}
            onBlur={(e) => {
              update(id, { label: e.target.value.trim() || '节点' });
              setEditingLabel(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
              if (e.key === 'Escape') setEditingLabel(false);
            }}
          />
        ) : (
          <div
            className="label"
            onDoubleClick={(e) => {
              e.stopPropagation();
              setEditingLabel(true);
            }}
            title="双击重命名"
          >
            {node.label}
          </div>
        )}
        <button
          className="type-chip"
          onClick={(e) => {
            e.stopPropagation();
            onToggleCollapse();
          }}
          title={node.collapsed ? '展开' : '折叠'}
        >
          {node.collapsed ? '+' : '−'}
        </button>
      </div>
      {!node.collapsed && (
        <>
          <div className="body">
            <textarea
              rows={Math.min(10, Math.max(3, Math.ceil((node.content?.length || 0) / 48)))}
              defaultValue={node.content}
              onBlur={(e) => update(id, { content: e.target.value })}
              onMouseDown={(e) => e.stopPropagation()}
              placeholder="节点内容…"
            />
          </div>
          {(node.sourceUrl || node.round) && (
            <div className="meta-row">
              <span>R{node.round}</span>
              {node.sourceUrl && (
                <>
                  <span>·</span>
                  <a
                    href={node.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    来源
                  </a>
                </>
              )}
            </div>
          )}
        </>
      )}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

export default memo(MLNodeView);
