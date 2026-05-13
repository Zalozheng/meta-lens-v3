import { nanoid } from 'nanoid';

export type NodeType = 'point' | 'evidence' | 'concept' | 'question' | 'todo' | 'web';

export interface NoteNode {
  id: string;
  type: NodeType;
  label: string;
  content: string;
  sourceUrl?: string;
  x: number;
  y: number;
  w: number;
  collapsed: boolean;
  round: number;
  tags?: string[];
  timestamp: number;
}

export interface NoteEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  kind?: 'support' | 'contrast' | 'cause' | 'ref' | 'flow';
}

export interface Note {
  id: string;
  title: string;
  nodes: NoteNode[];
  edges: NoteEdge[];
  round: number;
  followup: string;
  tags: string[];
  created: number;
  updated: number;
}

export interface AppState {
  notes: Record<string, Note>;
  activeId: string | null;
  theme: 'dark' | 'light';
  view: 'canvas' | 'outline' | 'ask';
}

export const newNote = (title = '未命名笔记'): Note => ({
  id: nanoid(10),
  title,
  nodes: [],
  edges: [],
  round: 1,
  followup: '',
  tags: [],
  created: Date.now(),
  updated: Date.now(),
});

export const newNode = (p: Partial<NoteNode> = {}): NoteNode => ({
  id: nanoid(10),
  type: p.type ?? 'point',
  label: p.label ?? '节点',
  content: p.content ?? '',
  sourceUrl: p.sourceUrl,
  x: p.x ?? 80,
  y: p.y ?? 80,
  w: p.w ?? 280,
  collapsed: p.collapsed ?? false,
  round: p.round ?? 1,
  tags: p.tags ?? [],
  timestamp: Date.now(),
});
