import JSZip from 'jszip';
import type { Note, NoteEdge, NoteNode } from './types';

// Obsidian-compatible graph export:
// - md vault (one .md per node, linked via [[wiki-links]])
// - .canvas (JSONCanvas) for visual layout
// - edges -> wiki links + labeled lines in canvas

const safe = (s: string) =>
  s
    .replace(/[\\/:*?"<>|#^\[\]]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'node';

export async function exportNoteZip(note: Note): Promise<Blob> {
  const zip = new JSZip();
  const root = zip.folder(safe(note.title) || 'meta-lens')!;

  const nodeMap = new Map<string, NoteNode>();
  note.nodes.forEach((n) => nodeMap.set(n.id, n));

  const outMap = new Map<string, NoteEdge[]>();
  const inMap = new Map<string, NoteEdge[]>();
  note.edges.forEach((e) => {
    if (!outMap.has(e.from)) outMap.set(e.from, []);
    outMap.get(e.from)!.push(e);
    if (!inMap.has(e.to)) inMap.set(e.to, []);
    inMap.get(e.to)!.push(e);
  });

  const fileNameOf = new Map<string, string>();
  const used = new Set<string>();
  for (const n of note.nodes) {
    let base = safe(n.label || n.id);
    let name = base;
    let i = 2;
    while (used.has(name)) name = `${base} ${i++}`;
    used.add(name);
    fileNameOf.set(n.id, name);
  }

  for (const n of note.nodes) {
    const name = fileNameOf.get(n.id)!;
    const tags = (n.tags || []).map((t) => `#${t}`).join(' ');
    const outLinks = (outMap.get(n.id) || [])
      .map((e) => {
        const target = fileNameOf.get(e.to);
        if (!target) return '';
        const rel = e.label || e.kind || '引用';
        return `- [[${target}]] · ${rel}`;
      })
      .filter(Boolean)
      .join('\n');
    const inLinks = (inMap.get(n.id) || [])
      .map((e) => {
        const src = fileNameOf.get(e.from);
        if (!src) return '';
        const rel = e.label || e.kind || '引用';
        return `- [[${src}]] · ${rel}`;
      })
      .filter(Boolean)
      .join('\n');
    const frontmatter = [
      '---',
      `type: ${n.type}`,
      `round: ${n.round}`,
      n.sourceUrl ? `source: ${n.sourceUrl}` : '',
      `created: ${new Date(n.timestamp).toISOString()}`,
      (n.tags || []).length ? `tags: [${(n.tags || []).join(', ')}]` : '',
      '---',
    ]
      .filter(Boolean)
      .join('\n');
    const sections: string[] = [
      frontmatter,
      `# ${n.label}`,
      n.content || '',
    ];
    if (outLinks) sections.push(`## 链接\n${outLinks}`);
    if (inLinks) sections.push(`## 被引用\n${inLinks}`);
    if (tags) sections.push(tags);
    const md = sections.join('\n\n') + '\n';
    root.file(`${name}.md`, md);
  }

  // JSONCanvas (.canvas)
  const canvasNodes = note.nodes.map((n) => ({
    id: n.id,
    type: 'file',
    file: `${fileNameOf.get(n.id)}.md`,
    x: Math.round(n.x),
    y: Math.round(n.y),
    width: n.w,
    height: n.collapsed ? 64 : 180,
    color: colorFor(n.type),
  }));
  const canvasEdges = note.edges.map((e) => ({
    id: e.id,
    fromNode: e.from,
    fromSide: 'right',
    toNode: e.to,
    toSide: 'left',
    label: e.label || e.kind || '',
    color: edgeColor(e.kind),
  }));
  root.file(
    `${safe(note.title)}.canvas`,
    JSON.stringify({ nodes: canvasNodes, edges: canvasEdges }, null, 2),
  );

  // Index + raw JSON backup
  const index = [
    `# ${note.title}`,
    ``,
    `> 导出时间：${new Date().toISOString()}`,
    ``,
    `## 节点`,
    ...note.nodes.map((n) => `- [[${fileNameOf.get(n.id)}]] · ${n.type} · R${n.round}`),
  ].join('\n');
  root.file('Index.md', index);
  root.file('note.json', JSON.stringify(note, null, 2));

  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

function colorFor(t: NoteNode['type']): string {
  switch (t) {
    case 'point': return '4';
    case 'evidence': return '5';
    case 'concept': return '6';
    case 'question': return '3';
    case 'todo': return '2';
    case 'web': return '1';
    default: return '';
  }
}

function edgeColor(k?: string): string {
  switch (k) {
    case 'support': return '5';
    case 'contrast': return '1';
    case 'cause': return '4';
    case 'ref': return '6';
    case 'flow': return '2';
    default: return '';
  }
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  if (typeof chrome !== 'undefined' && chrome.downloads?.download) {
    chrome.downloads.download({ url, filename, saveAs: true }, () => {
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    });
    return;
  }
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
