import type { ResourceProvider, ResourceProviderContent, ResourceProviderMetadata } from '../../sdk/resource-provider';
import {
  computeContentAwareFallbackSignature,
  getAuthoritativeRevisionKey,
  readAuthoritativeRevisionValue,
} from '../../services/resource-source-revisions';
import { sha256OrFallback, utf8Length } from './article.provider';

const BOOK_STORAGE_KEY = 'bookmarkBooksV1';
const HASH_BATCH_SIZE = 200;

function extractBooks(raw: unknown): any[] {
  const books = (raw as { books?: Record<string, unknown> } | undefined)?.books;
  return books && typeof books === 'object' ? Object.values(books) : [];
}

export function computeBookCanonicalHash(item: any): Promise<string> {
  const entries = Array.isArray(item?.items) ? item.items : [];
  const canonical = JSON.stringify(
    entries.map((e: any) => ({
      title: String(e?.title || ''),
      url: String(e?.url || ''),
      note: String(e?.note || ''),
    }))
  );
  return canonical ? sha256OrFallback(`book\0${canonical}`) : Promise.resolve('');
}

export const bookResourceProvider: ResourceProvider = {
  id: 'book',
  label: '书籍',
  ownerModule: '',
  storageKeys: [BOOK_STORAGE_KEY, getAuthoritativeRevisionKey('book')],
  async getRevision(read) {
    const authRev = await readAuthoritativeRevisionValue(read, 'book');
    if (authRev !== null) {
      return `auth:${authRev}`;
    }
    const raw = await read(BOOK_STORAGE_KEY);
    return `fallback:${computeContentAwareFallbackSignature('book', extractBooks(raw))}`;
  },
  async listMetadata({ read, signal, includeSnippet }): Promise<readonly ResourceProviderMetadata[]> {
    const raw = await read(BOOK_STORAGE_KEY);
    signal.throwIfAborted();
    const list = extractBooks(raw);
    const results: ResourceProviderMetadata[] = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i] as any;
      if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id.trim()) continue;
      const entries = Array.isArray(item.items) ? item.items : [];
      const lines = entries.map((e: any) => String(e?.title || e?.url || '').trim()).filter(Boolean);
      const canonical = JSON.stringify(
        entries.map((e: any) => ({
          title: String(e?.title || ''),
          url: String(e?.url || ''),
          note: String(e?.note || ''),
        }))
      );
      const updatedAt = Number(item.updatedAt || item.createdAt || 0);
      results.push({
        module: 'book',
        id: item.id.trim(),
        title: String(item.title || '未命名书籍'),
        updatedAt: Number.isFinite(updatedAt) && updatedAt >= 0 ? updatedAt : 0,
        snippet: includeSnippet ? lines.slice(0, 4).join(' · ').slice(0, 160) : '',
        tags: [],
        contentHash: canonical ? await sha256OrFallback(`book\0${canonical}`) : '',
        hasVerifiedHash: Boolean(canonical),
        byteSize: utf8Length(canonical),
      });
      if ((i + 1) % HASH_BATCH_SIZE === 0) {
        await new Promise<void>((r) => setTimeout(r, 0));
        signal.throwIfAborted();
      }
    }
    return results;
  },
  async readContent({ id, read, signal }): Promise<ResourceProviderContent | null> {
    const raw = await read(BOOK_STORAGE_KEY);
    signal.throwIfAborted();
    const books = (raw as { books?: Record<string, any> } | undefined)?.books;
    if (!books || typeof books !== 'object') return null;
    const item = books[id] ?? Object.values(books).find((b: any) => b?.id === id) ?? null;
    if (!item) return null;
    const items = Array.isArray(item.items) ? item.items : [];
    return {
      module: 'book',
      id,
      title: String(item.title || '未命名书籍'),
      text: items
        .slice(0, 20)
        .map((e: any) => `- ${String(e?.title || e?.url || '')}${e?.note ? ` (${e.note})` : ''}`)
        .join('\n'),
    };
  },
};
