import { ARTICLES_STORAGE_KEY, ARTICLE_REVISION_KEY } from '../../backpack/storage-keys';
import type { ResourceProvider, ResourceProviderContent, ResourceProviderMetadata } from '../../sdk/resource-provider';
import {
  computeContentAwareFallbackSignature,
  getAuthoritativeRevisionKey,
  readAuthoritativeRevisionValue,
} from '../../services/resource-source-revisions';

import { HASH_BATCH_SIZE, normalizeSnippet, normalizeTags, sha256OrFallback, utf8Length } from './provider-utils';

export function computeArticleCanonicalHash(item: any): Promise<string> {
  const body = typeof item?.content === 'string' ? item.content : typeof item?.summary === 'string' ? item.summary : '';
  const url = typeof item?.url === 'string' ? item.url.trim() : '';
  const canonical = body.trim() || url;
  return canonical ? sha256OrFallback(`article\0${canonical}`) : Promise.resolve('');
}

export const articleResourceProvider: ResourceProvider = {
  id: 'article',
  label: '背包文章',
  ownerModule: 'backpack',
  storageKeys: [ARTICLES_STORAGE_KEY, ARTICLE_REVISION_KEY, getAuthoritativeRevisionKey('article')],
  async getRevision(read) {
    // Fast path: read ONLY lightweight authoritative revision keys without scanning full article bodies.
    const authRev = await readAuthoritativeRevisionValue(read, 'article');
    if (authRev !== null) {
      const repoRev = await read(ARTICLE_REVISION_KEY).catch(() => '');
      return `auth:${authRev}:repo:${String(repoRev ?? '')}`;
    }
    // Unversioned / migration fallback: compute content-aware signature over records.
    const raw = await read(ARTICLES_STORAGE_KEY);
    const list = Array.isArray(raw) ? raw : [];
    return `fallback:${computeContentAwareFallbackSignature('article', list)}`;
  },
  async listMetadata({ read, signal, includeSnippet }): Promise<readonly ResourceProviderMetadata[]> {
    const raw = await read(ARTICLES_STORAGE_KEY);
    signal.throwIfAborted();
    const list = Array.isArray(raw) ? raw : [];
    const results: ResourceProviderMetadata[] = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i] as any;
      if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id.trim()) continue;
      const body = typeof item.content === 'string' ? item.content : typeof item.summary === 'string' ? item.summary : '';
      const url = typeof item.url === 'string' ? item.url.trim() : '';
      const canonical = body.trim() || url;
      const updatedAt = Number(item.updatedAt || item.createdAt || 0);
      results.push({
        module: 'article',
        id: item.id.trim(),
        title: String(item.title || '未命名文章'),
        updatedAt: Number.isFinite(updatedAt) && updatedAt >= 0 ? updatedAt : 0,
        snippet: includeSnippet ? normalizeSnippet(body || url) : '',
        tags: normalizeTags(item.tags),
        contentHash: canonical ? await sha256OrFallback(`article\0${canonical}`) : '',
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
    const raw = await read(ARTICLES_STORAGE_KEY);
    signal.throwIfAborted();
    if (!Array.isArray(raw)) return null;
    const item = raw.find((rec: any) => rec?.id === id);
    if (!item) return null;
    const url = typeof item.url === 'string' ? `URL: ${item.url.trim()}\n` : '';
    return {
      module: 'article',
      id,
      title: String(item.title || '未命名文章'),
      text: `${url}${String(item.content || item.summary || '')}`,
    };
  },
};
