import type { Settings } from './settings';

export interface ChatMsg {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatOpts {
  signal?: AbortSignal;
  onDelta?: (text: string) => void;
}

export async function chat(settings: Settings, messages: ChatMsg[], opts: ChatOpts = {}): Promise<string> {
  switch (settings.provider) {
    case 'openai':
      return chatOpenAI(settings, messages, opts);
    case 'anthropic':
      return chatAnthropic(settings, messages, opts);
    case 'ollama':
      return chatOllama(settings, messages, opts);
  }
}

// --- OpenAI (and OpenAI-compatible: Azure, DeepSeek, Moonshot, LocalAI, etc.) ---
async function chatOpenAI(s: Settings, msgs: ChatMsg[], o: ChatOpts): Promise<string> {
  const url = joinUrl(s.apiBase, '/chat/completions');
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(s.apiKey ? { Authorization: `Bearer ${s.apiKey}` } : {}),
    },
    body: JSON.stringify({
      model: s.model,
      messages: msgs,
      temperature: s.temperature,
      stream: true,
    }),
    signal: o.signal,
  });
  if (!res.ok || !res.body) throw new Error(`OpenAI HTTP ${res.status}: ${await safeText(res)}`);
  return readSSE(res.body, o.onDelta, (obj) => (obj as any)?.choices?.[0]?.delta?.content ?? '');
}

// --- Anthropic Messages API ---
async function chatAnthropic(s: Settings, msgs: ChatMsg[], o: ChatOpts): Promise<string> {
  const url = joinUrl(s.apiBase, '/messages');
  const system = msgs.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
  const nonSystem = msgs
    .filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role, content: m.content }));
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
      ...(s.apiKey ? { 'x-api-key': s.apiKey } : {}),
    },
    body: JSON.stringify({
      model: s.model,
      max_tokens: 2048,
      temperature: s.temperature,
      system: system || undefined,
      messages: nonSystem,
      stream: true,
    }),
    signal: o.signal,
  });
  if (!res.ok || !res.body) throw new Error(`Anthropic HTTP ${res.status}: ${await safeText(res)}`);
  return readSSE(res.body, o.onDelta, (obj) => {
    const o2 = obj as any;
    if (o2?.type === 'content_block_delta') return o2.delta?.text ?? '';
    return '';
  });
}

// --- Ollama /api/chat stream (newline-delimited JSON) ---
async function chatOllama(s: Settings, msgs: ChatMsg[], o: ChatOpts): Promise<string> {
  const url = joinUrl(s.apiBase, '/api/chat');
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: s.model,
      messages: msgs,
      stream: true,
      options: { temperature: s.temperature },
    }),
    signal: o.signal,
  });
  if (!res.ok || !res.body) throw new Error(`Ollama HTTP ${res.status}: ${await safeText(res)}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let full = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() || '';
    for (const line of lines) {
      const t = line.trim();
      if (!t) continue;
      try {
        const j = JSON.parse(t);
        const piece = j?.message?.content || '';
        if (piece) {
          full += piece;
          o.onDelta?.(piece);
        }
      } catch {}
    }
  }
  return full;
}

async function readSSE(
  body: ReadableStream<Uint8Array>,
  onDelta: ((t: string) => void) | undefined,
  pick: (obj: unknown) => string,
): Promise<string> {
  const reader = body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let full = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const events = buf.split('\n\n');
    buf = events.pop() || '';
    for (const ev of events) {
      for (const line of ev.split('\n')) {
        const t = line.trim();
        if (!t.startsWith('data:')) continue;
        const payload = t.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const piece = pick(JSON.parse(payload));
          if (piece) {
            full += piece;
            onDelta?.(piece);
          }
        } catch {}
      }
    }
  }
  return full;
}

function joinUrl(base: string, path: string) {
  return base.replace(/\/+$/, '') + (path.startsWith('/') ? path : '/' + path);
}

async function safeText(r: Response) {
  try {
    return (await r.text()).slice(0, 400);
  } catch {
    return '';
  }
}
