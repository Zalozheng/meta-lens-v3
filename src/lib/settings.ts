export type Provider = 'openai' | 'anthropic' | 'ollama';

export interface Settings {
  provider: Provider;
  apiBase: string;
  apiKey: string;
  model: string;
  temperature: number;
  systemPrompt: string;
}

export const DEFAULTS: Record<Provider, Pick<Settings, 'apiBase' | 'model'>> = {
  openai: { apiBase: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  anthropic: { apiBase: 'https://api.anthropic.com/v1', model: 'claude-3-5-haiku-latest' },
  ollama: { apiBase: 'http://localhost:11434', model: 'llama3.2' },
};

export const DEFAULT_SYSTEM =
  '你是一位结构化追问助手。基于笔记节点，生成精炼、由表及里、互不重复的追问。';

export const defaultSettings: Settings = {
  provider: 'openai',
  apiBase: DEFAULTS.openai.apiBase,
  apiKey: '',
  model: DEFAULTS.openai.model,
  temperature: 0.6,
  systemPrompt: DEFAULT_SYSTEM,
};

const KEY = 'metaLensV3Settings';
const isExt = typeof chrome !== 'undefined' && !!chrome.storage?.local;

export async function loadSettings(): Promise<Settings> {
  if (isExt) {
    return new Promise((resolve) => {
      chrome.storage.local.get([KEY], (r) =>
        resolve({ ...defaultSettings, ...(r[KEY] || {}) }),
      );
    });
  }
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

export async function saveSettings(s: Settings): Promise<void> {
  if (isExt) {
    return new Promise((resolve) => chrome.storage.local.set({ [KEY]: s }, () => resolve()));
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}
