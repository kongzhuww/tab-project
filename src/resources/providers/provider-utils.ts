const MAX_SNIPPET_CHARS = 160;
const MAX_TAGS = 8;
export const HASH_BATCH_SIZE = 200;

export function normalizeSnippet(raw: unknown): string {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, MAX_SNIPPET_CHARS) : '';
}

export function normalizeTags(raw: unknown): readonly string[] {
  if (!Array.isArray(raw)) return [];
  const tags: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      const clean = item.trim().slice(0, 40);
      if (clean && !tags.includes(clean)) {
        tags.push(clean);
        if (tags.length >= MAX_TAGS) break;
      }
    }
  }
  return tags;
}

export async function sha256OrFallback(text: string): Promise<string> {
  if (!text) return '';
  if (typeof crypto !== 'undefined' && crypto.subtle?.digest && typeof TextEncoder !== 'undefined') {
    try {
      const bytes = new TextEncoder().encode(text);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {}
  }
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch ^ (i & 0xff)), 0x01000193);
  }
  return `fnv-${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(4, '0')}`;
}

export function utf8Length(text: string): number {
  if (!text) return 0;
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text).byteLength;
  return text.length;
}
