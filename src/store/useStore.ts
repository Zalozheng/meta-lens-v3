import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import {
  type AppState,
  type Note,
  type NoteEdge,
  type NoteNode,
  newNode,
  newNote,
} from '@/lib/types';
import { loadState, saveState, subscribeExternal } from '@/lib/storage';

interface Actions {
  init: () => Promise<void>;
  setView: (v: AppState['view']) => void;
  setTheme: (t: AppState['theme']) => void;
  createNote: (title?: string) => string;
  selectNote: (id: string) => void;
  deleteNote: (id: string) => void;
  renameNote: (id: string, title: string) => void;
  addNode: (p?: Partial<NoteNode>) => string | null;
  updateNode: (id: string, patch: Partial<NoteNode>) => void;
  deleteNodes: (ids: string[]) => void;
  addEdge: (from: string, to: string, kind?: NoteEdge['kind']) => void;
  deleteEdges: (ids: string[]) => void;
  setFollowup: (text: string) => void;
  bumpRound: () => void;
  importNotes: (notes: Note[]) => void;
}

type Store = AppState & Actions;

const initial: AppState = {
  notes: {},
  activeId: null,
  theme: 'dark',
  view: 'canvas',
};

let saveTimer: number | undefined;
const persist = (s: AppState) => {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveState(s), 250) as unknown as number;
};

const touchActive = (notes: Record<string, Note>, id: string | null) => {
  if (!id) return;
  const n = notes[id];
  if (n) n.updated = Date.now();
};

export const useStore = create<Store>()(
  subscribeWithSelector((set, get) => ({
    ...initial,

    init: async () => {
      const loaded = await loadState();
      const merged: AppState = { ...initial, ...loaded } as AppState;
      if (!merged.notes || typeof merged.notes !== 'object') merged.notes = {};
      if (!merged.activeId || !merged.notes[merged.activeId]) {
        const ids = Object.keys(merged.notes);
        merged.activeId = ids[0] ?? null;
      }
      set(merged);
      subscribeExternal((ext) => {
        const cur = get();
        if (ext.notes) set({ notes: ext.notes });
        if (ext.activeId !== undefined && ext.activeId !== cur.activeId)
          set({ activeId: ext.activeId });
      });
    },

    setView: (v) => set({ view: v }),
    setTheme: (t) => {
      set({ theme: t });
      persist(get());
    },

    createNote: (title) => {
      const n = newNote(title);
      set((s) => {
        const notes = { ...s.notes, [n.id]: n };
        return { notes, activeId: n.id };
      });
      persist(get());
      return n.id;
    },

    selectNote: (id) => {
      set({ activeId: id });
      persist(get());
    },

    deleteNote: (id) => {
      set((s) => {
        const notes = { ...s.notes };
        delete notes[id];
        const activeId = s.activeId === id ? Object.keys(notes)[0] ?? null : s.activeId;
        return { notes, activeId };
      });
      persist(get());
    },

    renameNote: (id, title) => {
      set((s) => {
        const note = s.notes[id];
        if (!note) return s;
        const notes = { ...s.notes, [id]: { ...note, title, updated: Date.now() } };
        return { notes };
      });
      persist(get());
    },

    addNode: (p) => {
      const { activeId } = get();
      if (!activeId) return null;
      const node = newNode(p);
      set((s) => {
        const note = s.notes[activeId];
        if (!note) return s;
        const maxY = note.nodes.reduce((m, n) => Math.max(m, n.y + 160), 40);
        const placed = { ...node, y: p?.y ?? maxY, round: p?.round ?? note.round };
        const updated = {
          ...note,
          nodes: [...note.nodes, placed],
          updated: Date.now(),
        };
        return { notes: { ...s.notes, [activeId]: updated } };
      });
      persist(get());
      return node.id;
    },

    updateNode: (id, patch) => {
      const { activeId } = get();
      if (!activeId) return;
      set((s) => {
        const note = s.notes[activeId];
        if (!note) return s;
        const nodes = note.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n));
        return {
          notes: { ...s.notes, [activeId]: { ...note, nodes, updated: Date.now() } },
        };
      });
      persist(get());
    },

    deleteNodes: (ids) => {
      const { activeId } = get();
      if (!activeId) return;
      const set2 = new Set(ids);
      set((s) => {
        const note = s.notes[activeId];
        if (!note) return s;
        const nodes = note.nodes.filter((n) => !set2.has(n.id));
        const edges = note.edges.filter((e) => !set2.has(e.from) && !set2.has(e.to));
        return {
          notes: {
            ...s.notes,
            [activeId]: { ...note, nodes, edges, updated: Date.now() },
          },
        };
      });
      persist(get());
    },

    addEdge: (from, to, kind = 'ref') => {
      const { activeId } = get();
      if (!activeId || from === to) return;
      set((s) => {
        const note = s.notes[activeId];
        if (!note) return s;
        if (note.edges.some((e) => e.from === from && e.to === to)) return s;
        const edge: NoteEdge = { id: nanoid(8), from, to, kind };
        return {
          notes: {
            ...s.notes,
            [activeId]: { ...note, edges: [...note.edges, edge], updated: Date.now() },
          },
        };
      });
      persist(get());
    },

    deleteEdges: (ids) => {
      const { activeId } = get();
      if (!activeId) return;
      const drop = new Set(ids);
      set((s) => {
        const note = s.notes[activeId];
        if (!note) return s;
        const edges = note.edges.filter((e) => !drop.has(e.id));
        return {
          notes: { ...s.notes, [activeId]: { ...note, edges, updated: Date.now() } },
        };
      });
      persist(get());
    },

    setFollowup: (text) => {
      const { activeId, notes } = get();
      if (!activeId) return;
      const note = notes[activeId];
      if (!note) return;
      set({
        notes: {
          ...notes,
          [activeId]: { ...note, followup: text, updated: Date.now() },
        },
      });
      persist(get());
    },

    bumpRound: () => {
      const { activeId, notes } = get();
      if (!activeId) return;
      const note = notes[activeId];
      if (!note) return;
      set({
        notes: {
          ...notes,
          [activeId]: { ...note, round: note.round + 1, updated: Date.now() },
        },
      });
      persist(get());
    },

    importNotes: (incoming) => {
      set((s) => {
        const notes = { ...s.notes };
        incoming.forEach((n) => (notes[n.id] = n));
        return { notes };
      });
      persist(get());
    },
  })),
);

export const selectActiveNote = (s: Store): Note | null =>
  s.activeId ? s.notes[s.activeId] ?? null : null;

export { touchActive };
