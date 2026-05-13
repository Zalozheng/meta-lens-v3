import type { Note, NoteEdge, NoteNode } from './types';

const SPLIT_RE = /\n(?=#{1,3}\s|\d+[.、)]\s|[一二三四五六七八九十]+[、.]\s|[•\-*]\s)/g;

export function digestText(raw: string): { label: string; content: string }[] {
  const text = raw.replace(/\r\n/g, '\n').trim();
  if (!text) return [];
  const blocks = text.split(SPLIT_RE).map((b) => b.trim()).filter(Boolean);
  if (blocks.length <= 1) {
    return text
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean)
      .map((b) => ({ label: firstLine(b, 28), content: b }));
  }
  return blocks.map((b) => ({ label: firstLine(b, 28), content: b }));
}

function firstLine(s: string, maxLen: number) {
  const head = s
    .replace(/^#{1,6}\s+/, '')
    .replace(/^[\d一二三四五六七八九十]+[、.)]\s+/, '')
    .replace(/^[•\-*]\s+/, '')
    .split('\n')[0]
    .trim();
  return head.length > maxLen ? head.slice(0, maxLen - 1) + '…' : head || '节点';
}

export function noteToMarkdown(note: Note, onlyIds?: Set<string>): string {
  const head = `# ${note.title}\n\n`;
  const sel = onlyIds ? note.nodes.filter((n) => onlyIds.has(n.id)) : note.nodes;
  const body = sel
    .map((n) => {
      const tags = n.tags?.length ? `\n\n标签：${n.tags.map((t) => `#${t}`).join(' ')}` : '';
      const src = n.sourceUrl ? `\n\n来源：${n.sourceUrl}` : '';
      return `## [${n.type}] ${n.label}\n\n${n.content}${tags}${src}`;
    })
    .join('\n\n---\n\n');
  return head + body + '\n';
}

export function buildFollowup(note: Note, mode: 'step' | 'bulk', onlyIds?: Set<string>): string {
  const ns = onlyIds ? note.nodes.filter((n) => onlyIds.has(n.id)) : note.nodes;
  if (!ns.length) return '';
  const bullets = ns.map((n) => `- ${n.label}：${truncate(n.content, 80)}`).join('\n');
  if (mode === 'bulk') {
    return [
      `基于以下笔记节点，请一次性给出 6 个互不重复、由表及里的追问：`,
      bullets,
      ``,
      `要求：每条追问 ≤ 30 字，覆盖事实/机制/反例/边界/迁移/取舍。`,
    ].join('\n');
  }
  return [
    `基于以下笔记节点，按 4 步深入提问（事实 → 机制 → 反例 → 迁移），每步 1 题：`,
    bullets,
    ``,
    `请按编号 1-4 输出，每题 ≤ 30 字。`,
  ].join('\n');
}

function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n) + '…' : s;
}

export function summarizeEdges(edges: NoteEdge[], nodes: NoteNode[]): string {
  if (!edges.length) return '';
  const map = new Map(nodes.map((n) => [n.id, n.label]));
  return edges
    .map((e) => `- ${map.get(e.from) ?? '?'} → ${map.get(e.to) ?? '?'}${e.label ? `（${e.label}）` : ''}`)
    .join('\n');
}
