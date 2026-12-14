import { BACKPACK_STORAGE_KEY } from '../../backpack/constants';
import { PROMPT_REVISION_KEY } from '../../backpack/revision-guard';
import type { ResourceProvider, ResourceProviderContent, ResourceProviderMetadata } from '../../sdk/resource-provider';
import {
  computeContentAwareFallbackSignature,
  getAuthoritativeRevisionKey,
  readAuthoritativeRevisionValue,
} from '../../services/resource-source-revisions';
import { sha256OrFallback, utf8Length } from './article.provider';

const MAX_SNIPPET_CHARS = 160;
const MAX_TAGS = 8;
const HASH_BATCH_SIZE = 200;

function normalizeSnippet(raw: unknown): string {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, MAX_SNIPPET_CHARS) : '';
}

function normalizeTags(raw: unknown): readonly string[] {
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

export function computePromptCanonicalHash(item: any): Promise<string> {
  const canonical = typeof item?.content === 'string' ? item.content.trim() : '';
  return canonical ? sha256OrFallback(`prompt\0${canonical}`) : Promise.resolve('');
}

export const promptResourceProvider: ResourceProvider = {
  id: 'prompt',
  label: '背包提示词',
  ownerModule: 'backpack',
  storageKeys: [BACKPACK_STORAGE_KEY, PROMPT_REVISION_KEY, getAuthoritativeRevisionKey('prompt')],
  async getRevision(read) {
    // Fast path: read ONLY lightweight authoritative revision keys without scanning full prompt bodies.
    const authRev = await readAuthoritativeRevisionValue(read, 'prompt');
    if (authRev !== null) {
      const repoRev = await read(PROMPT_REVISION_KEY).catch(() => '');
      return `auth:${authRev}:repo:${String(repoRev ?? '')}`;
    }
    const raw = await read(BACKPACK_STORAGE_KEY);
    const list = Array.isArray(raw) ? raw : [];
    return `fallback:${computeContentAwareFallbackSignature('prompt', list)}`;
  },
  async listMetadata({ read, signal, includeSnippet }): Promise<readonly ResourceProviderMetadata[]> {
    const raw = await read(BACKPACK_STORAGE_KEY);
    signal.throwIfAborted();
    const list = Array.isArray(raw) ? raw : [];
    const results: ResourceProviderMetadata[] = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i] as any;
      if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id.trim()) continue;
      const body = typeof item.content === 'string' ? item.content : '';
      const canonical = body.trim();
      const updatedAt = Number(item.updatedAt || item.createdAt || 0);
      results.push({
        module: 'prompt',
        id: item.id.trim(),
        title: String(item.title || '未命名提示词'),
        updatedAt: Number.isFinite(updatedAt) && updatedAt >= 0 ? updatedAt : 0,
        snippet: includeSnippet ? normalizeSnippet(body) : '',
        tags: normalizeTags(item.tags),
        contentHash: canonical ? await sha256OrFallback(`prompt\0${canonical}`) : '',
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
    const raw = await read(BACKPACK_STORAGE_KEY);
    signal.throwIfAborted();
    if (!Array.isArray(raw)) return null;
    const item = raw.find((rec: any) => rec?.id === id);
    if (!item) return null;
    return {
      module: 'prompt',
      id,
      title: String(item.title || '未命名提示词'),
      text: String(item.content || ''),
    };
  },
};
