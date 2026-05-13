import { useCallback, useMemo } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  useReactFlow,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge as rfAddEdge,
  type Node as RFNode,
  type Edge as RFEdge,
  type Connection,
  type NodeChange,
  type EdgeChange,
  ConnectionMode,
  MarkerType,
} from '@xyflow/react';
import MLNode from './MLNode';
import { useStore, selectActiveNote } from '@/store/useStore';
import { dagreLayout } from '@/lib/layout';
import { IconPlus, IconLayout, IconCenter, IconCollapse, IconExpand } from '@/components/Icons';

const nodeTypes = { ml: MLNode };

function CanvasInner() {
  const note = useStore(selectActiveNote);
  const updateNode = useStore((s) => s.updateNode);
  const addNode = useStore((s) => s.addNode);
  const addEdge = useStore((s) => s.addEdge);
  const deleteNodes = useStore((s) => s.deleteNodes);
  const deleteEdges = useStore((s) => s.deleteEdges);
  const { fitView } = useReactFlow();

  const rfNodes = useMemo<RFNode[]>(() => {
    if (!note) return [];
    return note.nodes.map((n) => ({
      id: n.id,
      type: 'ml',
      position: { x: n.x, y: n.y },
      data: { ...n } as unknown as Record<string, unknown>,
      style: { width: n.w },
      draggable: true,
    }));
  }, [note]);

  const rfEdges = useMemo<RFEdge[]>(() => {
    if (!note) return [];
    return note.edges.map((e) => ({
      id: e.id,
      source: e.from,
      target: e.to,
      label: e.label || e.kind,
      markerEnd: { type: MarkerType.ArrowClosed },
    }));
  }, [note]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      if (!note) return;
      // Persist position & removal changes
      const next = applyNodeChanges(changes, rfNodes);
      const toDelete: string[] = [];
      changes.forEach((c) => {
        if (c.type === 'remove') toDelete.push(c.id);
      });
      if (toDelete.length) deleteNodes(toDelete);
      next.forEach((n) => {
        const cur = note.nodes.find((x) => x.id === n.id);
        if (cur && (cur.x !== n.position.x || cur.y !== n.position.y)) {
          updateNode(n.id, { x: Math.round(n.position.x), y: Math.round(n.position.y) });
        }
      });
    },
    [note, rfNodes, updateNode, deleteNodes],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      const toDelete: string[] = [];
      changes.forEach((c) => {
        if (c.type === 'remove') toDelete.push(c.id);
      });
      if (toDelete.length) deleteEdges(toDelete);
      applyEdgeChanges(changes, rfEdges);
    },
    [rfEdges, deleteEdges],
  );

  const onConnect = useCallback(
    (c: Connection) => {
      if (!c.source || !c.target) return;
      addEdge(c.source, c.target, 'ref');
      rfAddEdge(c, rfEdges);
    },
    [addEdge, rfEdges],
  );

  const autoLayout = useCallback(() => {
    if (!note) return;
    const { positions } = dagreLayout(note.nodes, note.edges, 'TB');
    note.nodes.forEach((n) => {
      const p = positions[n.id];
      if (p) updateNode(n.id, { x: p.x, y: p.y });
    });
    setTimeout(() => fitView({ padding: 0.25, duration: 400 }), 60);
  }, [note, updateNode, fitView]);

  const collapseAll = useCallback(
    (v: boolean) => {
      if (!note) return;
      note.nodes.forEach((n) => updateNode(n.id, { collapsed: v }));
    },
    [note, updateNode],
  );

  return (
    <section className="view canvas-view active">
      <div className="canvas-host">
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          connectionMode={ConnectionMode.Loose}
          fitView
          deleteKeyCode={['Delete', 'Backspace']}
          multiSelectionKeyCode={['Shift']}
          panOnScroll
          proOptions={{ hideAttribution: true }}
        >
          <Background gap={20} size={1} />
        </ReactFlow>
      </div>
      <div className="mini-toolbar">
        <button className="ibtn sm" title="新增节点 (N)" onClick={() => addNode()}>
          <IconPlus />
        </button>
        <button className="ibtn sm" title="自动布局" onClick={autoLayout}>
          <IconLayout />
        </button>
        <button
          className="ibtn sm"
          title="居中视图"
          onClick={() => fitView({ padding: 0.2, duration: 350 })}
        >
          <IconCenter />
        </button>
        <button className="ibtn sm" title="全部折叠" onClick={() => collapseAll(true)}>
          <IconCollapse />
        </button>
        <button className="ibtn sm" title="全部展开" onClick={() => collapseAll(false)}>
          <IconExpand />
        </button>
      </div>
    </section>
  );
}

export default function CanvasView() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
}
