import { OFFICE_DOCUMENTS_KEY } from '../../office/schema';
import type { ResourceProvider, ResourceProviderContent, ResourceProviderMetadata } from '../../sdk/resource-provider';
import {
  computeContentAwareFallbackSignature,
  getAuthoritativeRevisionKey,
  readAuthoritativeRevisionValue,
} from '../../services/resource-source-revisions';
import { sha256OrFallback, utf8Length } from './article.provider';

const HASH_BATCH_SIZE = 200;

export function computeOfficeCanonicalHash(item: any): Promise<string> {
  const canonical = JSON.stringify(item?.data || {});
  return canonical ? sha256OrFallback(`office\0${canonical}`) : Promise.resolve('');
}

export const officeResourceProvider: ResourceProvider = {
  id: 'office',
  label: '表格',
  ownerModule: 'office',
  storageKeys: [OFFICE_DOCUMENTS_KEY, getAuthoritativeRevisionKey('office')],
  async getRevision(read) {
    // Fast path: read ONLY the lightweight revision key, avoiding deserializing large Office workbooks.
    const authRev = await readAuthoritativeRevisionValue(read, 'office');
    if (authRev !== null) {
      return `auth:${authRev}`;
    }
    const raw = await read(OFFICE_DOCUMENTS_KEY);
    const list = Array.isArray(raw) ? raw : [];
    return `fallback:${computeContentAwareFallbackSignature('office', list)}`;
  },
  async listMetadata({ read, signal, includeSnippet }): Promise<readonly ResourceProviderMetadata[]> {
    const raw = await read(OFFICE_DOCUMENTS_KEY);
    signal.throwIfAborted();
    const list = Array.isArray(raw) ? raw : [];
    const results: ResourceProviderMetadata[] = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i] as any;
      if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id.trim()) continue;
      const sheets = item.data?.sheets && typeof item.data.sheets === 'object' ? item.data.sheets : {};
      const sheetNames = Object.values(sheets)
        .map((s: any) => String(s?.name || '').trim())
        .filter(Boolean);
      const canonical = JSON.stringify(item.data || {});
      const updatedAt = Number(item.updatedAt || item.createdAt || 0);
      results.push({
        module: 'office',
        id: item.id.trim(),
        title: String(item.name || item.title || '未命名表格'),
        updatedAt: Number.isFinite(updatedAt) && updatedAt >= 0 ? updatedAt : 0,
        snippet: includeSnippet
          ? (sheetNames.length ? `工作表: ${sheetNames.join(' / ')}` : '电子表格').slice(0, 160)
          : '',
        tags: [],
        contentHash: canonical ? await sha256OrFallback(`office\0${canonical}`) : '',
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
    const raw = await read(OFFICE_DOCUMENTS_KEY);
    signal.throwIfAborted();
    if (!Array.isArray(raw)) return null;
    const item = raw.find((rec: any) => rec?.id === id);
    if (!item) return null;
    const sheets = item.data?.sheets && typeof item.data.sheets === 'object' ? item.data.sheets : {};
    const names = Object.values(sheets).map((s: any) => String(s?.name || 'Sheet')).join(', ');
    return {
      module: 'office',
      id,
      title: String(item.name || item.title || '未命名表格'),
      text: names,
    };
  },
};
