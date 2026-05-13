import type { AppState } from './types';

const KEY = 'metaLensV3';

const isExt = typeof chrome !== 'undefined' && !!chrome.storage?.local;

export async function loadState(): Promise<Partial<AppState>> {
  if (isExt) {
    return new Promise((resolve) => {
      chrome.storage.local.get([KEY], (r) => resolve(r[KEY] || {}));
    });
  }
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export async function saveState(s: AppState): Promise<void> {
  if (isExt) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [KEY]: s }, () => resolve());
    });
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}

export function subscribeExternal(cb: (s: Partial<AppState>) => void): () => void {
  if (!isExt) return () => {};
  const handler = (
    changes: Record<string, chrome.storage.StorageChange>,
    area: string,
  ) => {
    if (area === 'local' && changes[KEY]) cb(changes[KEY].newValue || {});
  };
  chrome.storage.onChanged.addListener(handler);
  return () => chrome.storage.onChanged.removeListener(handler);
}
