// Browser bookmarks have no icon field. Keep decoration separate, keyed by bookmark ID.
const BOOKMARK_ICON_PREFIX = 'bookmarkBoardIcon:';
let iconCache: Map<string, string> | null = null;
let iconStorageBound = false;

function ensureIconCache(): Map<string, string> | null {
  if (typeof localStorage === 'undefined' || typeof localStorage.length !== 'number' || typeof localStorage.key !== 'function') {
    return null;
  }
  if (!iconCache) {
    const next = new Map<string, string>();
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(BOOKMARK_ICON_PREFIX)) {
          const val = localStorage.getItem(key);
          if (val) next.set(key.slice(BOOKMARK_ICON_PREFIX.length), val);
        }
      }
    } catch {}
    iconCache = next;
  }
  if (!iconStorageBound && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    iconStorageBound = true;
    window.addEventListener('storage', (event) => {
      if (!iconCache || !event.key || !event.key.startsWith(BOOKMARK_ICON_PREFIX)) return;
      const id = event.key.slice(BOOKMARK_ICON_PREFIX.length);
      if (event.newValue) iconCache.set(id, event.newValue);
      else iconCache.delete(id);
    });
  }
  return iconCache;
}

export function bookmarkIconKey(id: string): string { return BOOKMARK_ICON_PREFIX + id; }
export function readBookmarkIcon(id: string): string {
  const cache = ensureIconCache();
  if (cache) return cache.get(id) || '';
  try { return localStorage.getItem(bookmarkIconKey(id)) || ''; } catch { return ''; }
}
export function writeBookmarkIcon(id: string, value: string): void {
  const key = bookmarkIconKey(id);
  localStorage.setItem(key, value);
  if (iconCache) {
    if (value) iconCache.set(id, value);
    else iconCache.delete(id);
  }
}
export function removeBookmarkIcon(id: string): void {
  try { localStorage.removeItem(bookmarkIconKey(id)); } catch {}
  iconCache?.delete(id);
}
export function cleanBookmarkIcon(value: string): string {
  if (!value || value.length > 2 * 1024 * 1024) throw new Error('头像为空或超过2MiB。');
  if (/^data:image\/(?:png|jpeg|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=\s]+$/.test(value)) return value;
  try {
    const url = new URL(value);
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return value;
  } catch { /* reject unsupported sources */ }
  throw new Error('请使用图片文件或不含账号密码的HTTP(S)图片地址。');
}
