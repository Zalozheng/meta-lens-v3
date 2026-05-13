import dagre from 'dagre';
import type { NoteEdge, NoteNode } from './types';

export interface LayoutResult {
  positions: Record<string, { x: number; y: number }>;
}

export function dagreLayout(
  nodes: NoteNode[],
  edges: NoteEdge[],
  dir: 'LR' | 'TB' = 'TB',
): LayoutResult {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: dir, nodesep: 60, ranksep: 90, marginx: 40, marginy: 40 });
  g.setDefaultEdgeLabel(() => ({}));
  nodes.forEach((n) => g.setNode(n.id, { width: n.w, height: n.collapsed ? 64 : 160 }));
  edges.forEach((e) => g.setEdge(e.from, e.to));
  dagre.layout(g);
  const positions: LayoutResult['positions'] = {};
  nodes.forEach((n) => {
    const p = g.node(n.id);
    if (p) positions[n.id] = { x: Math.round(p.x - n.w / 2), y: Math.round(p.y - 80) };
  });
  return { positions };
}
