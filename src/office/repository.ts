import type { IWorkbookData } from '@univerjs/core';
import { readExtensionStorage, writeExtensionStorage, hasExtensionLocalStorage } from '../core/storage-repo';
import { OFFICE_DOCUMENTS_KEY, blankWorkbook, validateOfficeDocuments, type OfficeDocument } from './schema';
import { canonicalJson } from '../services/sync-schema';
import {
  createNextRevisionToken,
  getAuthoritativeRevisionKey,
  recordAuthoritativeSourceMutation,
} from '../services/resource-source-revisions';

export const OFFICE_WRITE_LOCK = 'tab-project:office-documents';
export class OfficeConflictError extends Error { readonly code = 'office-conflict'; }
export interface OfficeStorage {
  read(): Promise<unknown>;
  write(documents: OfficeDocument[]): Promise<void>;
  lock<T>(operation: () => Promise<T>): Promise<T>;
  uuid(): string;
  now(): number;
}
const browserStorage: OfficeStorage = {
  async read() {
    if (!hasExtensionLocalStorage()) throw new Error('表格需要扩展本地存储；未使用临时网页存储冒充已保存');
    return (await readExtensionStorage(OFFICE_DOCUMENTS_KEY))[OFFICE_DOCUMENTS_KEY];
  },
  async write(documents) {
    await writeExtensionStorage({
      [OFFICE_DOCUMENTS_KEY]: documents,
      [getAuthoritativeRevisionKey('office')]: createNextRevisionToken('office'),
    });
  },
  async lock(operation) {
    if (typeof navigator === 'undefined' || !navigator.locks) throw new Error('浏览器不支持安全的跨页面表格写入锁');
    return navigator.locks.request(OFFICE_WRITE_LOCK, { signal: AbortSignal.timeout(10000) }, operation);
  },
  uuid: () => crypto.randomUUID(), now: () => Date.now()
};
export function scopedOfficeStorage(scope: {
  read(key: string): Promise<Record<string, unknown>>;
  write(values: Record<string, unknown>): Promise<void>;
}): OfficeStorage {
  return {
    ...browserStorage,
    async read() {
      if (!hasExtensionLocalStorage()) throw new Error('表格需要扩展本地存储');
      return (await scope.read(OFFICE_DOCUMENTS_KEY))[OFFICE_DOCUMENTS_KEY];
    },
    write: docs => scope.write({ [OFFICE_DOCUMENTS_KEY]: docs })
  };
}
export function createOfficeRepository(storage: OfficeStorage = browserStorage) {
  const load = async () => {
    const raw = await storage.read();
    return raw === undefined ? [] : validateOfficeDocuments(raw);
  };
  const save = (document: OfficeDocument, expectedToken: string | null, expectedDocument?: OfficeDocument): Promise<OfficeDocument> => storage.lock(async () => {
    const documents = await load();
    const current = documents.find(item => item.id === document.id);
    if (expectedToken === null ? Boolean(current) : !current || current.editToken !== expectedToken) throw new OfficeConflictError('表格已在其他页面或同步中修改/删除；草稿未覆盖对方，请导出草稿或另存副本');
    if (expectedDocument && canonicalJson(current) !== canonicalJson(expectedDocument)) throw new OfficeConflictError('表格内容已变化，即使版本标记相同也未覆盖；请另存副本');
    const name = document.name.trim();
    if (!name || name.length > 120) throw new Error('表格名称需为 1–120 个字符');
    const next: OfficeDocument = {
      schemaVersion: 1, id: document.id, name,
      createdAt: current?.createdAt ?? storage.now(), updatedAt: storage.now(), editToken: storage.uuid(),
      data: { ...document.data, id: document.id, name }
    };
    const result = validateOfficeDocuments([...documents.filter(item => item.id !== document.id), next]);
    await storage.write(result);
    if (storage === browserStorage) {
      recordAuthoritativeSourceMutation('office', current ? 'update' : 'create');
    }
    return result.find(item => item.id === document.id)!;
  });
  return {
    load, save,
    async create(name = '未命名表格', data?: IWorkbookData, explicitId?: string): Promise<OfficeDocument> {
      const id = explicitId && /^[a-zA-Z0-9_-]{1,160}$/.test(explicitId) ? explicitId : `office_${storage.uuid()}`;
      return save({ schemaVersion: 1, id, name, createdAt: storage.now(), updatedAt: storage.now(), editToken: '', data: data ? { ...data, id, name } : blankWorkbook(id, name) }, null);
    },
    remove(id: string, expectedToken: string, expectedDocument?: OfficeDocument): Promise<void> {
      return storage.lock(async () => {
        const documents = await load();
        const current = documents.find(item => item.id === id);
        if (!current || current.editToken !== expectedToken || (expectedDocument && canonicalJson(current) !== canonicalJson(expectedDocument))) throw new OfficeConflictError('文档已变化，未删除；请重新查看后再操作');
        await storage.write(documents.filter(item => item.id !== id));
        if (storage === browserStorage) {
          recordAuthoritativeSourceMutation('office', 'delete');
        }
      });
    }
  };
}
export type OfficeRepository = ReturnType<typeof createOfficeRepository>;
