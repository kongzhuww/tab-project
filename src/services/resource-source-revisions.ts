import { eventJournal } from '../core/event-journal';
import {
  hasExtensionLocalStorage,
  readExtensionStorage,
  writeExtensionStorage,
} from '../core/storage-repo';

export const RESOURCE_SOURCE_REVISIONS_KEY = 'resourceSourceRevisionsV1';
export const RESOURCE_SOURCE_REVISION_PREFIX = 'resourceSourceRevisionV1:';

export type AuthoritativeResourceModule = 'article' | 'prompt' | 'book' | 'office' | 'image';
export type SourceMutationOp = 'create' | 'update' | 'delete' | 'purge' | 'restore';

export function getAuthoritativeRevisionKey(module: AuthoritativeResourceModule): string {
  return `${RESOURCE_SOURCE_REVISION_PREFIX}${module}`;
}

const localCounters: Record<AuthoritativeResourceModule, number> = {
  article: 0,
  prompt: 0,
  book: 0,
  office: 0,
  image: 0,
};

const moduleWriteQueues = new Map<AuthoritativeResourceModule, Promise<boolean>>();
const failedRevisionModules = new Set<AuthoritativeResourceModule>();
let instanceNonce = Math.random().toString(36).slice(2, 8);

function parseRevCounter(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const first = Number(raw.split(':')[0]);
    if (Number.isFinite(first) && first >= 0) return first;
  }
  return 0;
}

export function createNextRevisionToken(
  module: AuthoritativeResourceModule,
  existingStorageValue?: unknown,
  hintNumber?: number
): string {
  const prevCounter = Math.max(localCounters[module], parseRevCounter(existingStorageValue));
  const nextCounter = Math.max(prevCounter + 1, hintNumber ?? 0);
  localCounters[module] = nextCounter;
  return `${nextCounter}:${Date.now().toString(36)}:${instanceNonce}`;
}

export function markAuthoritativeRevisionWriteFailed(module: AuthoritativeResourceModule): void {
  failedRevisionModules.add(module);
}

export function clearAuthoritativeRevisionWriteFailed(module: AuthoritativeResourceModule): void {
  failedRevisionModules.delete(module);
}

export function isAuthoritativeRevisionUnverified(module: AuthoritativeResourceModule): boolean {
  return failedRevisionModules.has(module);
}

/**
 * Fallback signature used ONLY during migration / unversioned direct storage access.
 * Includes canonical body/item text so content-only edits with unchanged updatedAt are detected.
 */
export function computeContentAwareFallbackSignature(
  module: AuthoritativeResourceModule,
  items: readonly any[]
): string {
  let maxUpdated = 0;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const mix = (str: string, seed = 0) => {
    for (let j = 0; j < str.length; j++) {
      const ch = str.charCodeAt(j);
      h1 = Math.imul(h1 ^ ch, 0x01000193);
      h2 = Math.imul(h2 ^ (ch + j + seed), 0x85ebca6b);
    }
  };
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const ts = Number(item?.updatedAt || item?.createdAt || 0);
    if (Number.isFinite(ts) && ts > maxUpdated) maxUpdated = ts;
    let bodySample = '';
    if (module === 'article') {
      bodySample = `${String(item?.url || '')}\0${String(item?.summary || '')}\0${String(item?.content || '')}`;
    } else if (module === 'prompt') {
      bodySample = `${String(item?.content || '')}\0${Array.isArray(item?.tags) ? item.tags.join(',') : ''}`;
    } else if (module === 'book') {
      const entries = Array.isArray(item?.items) ? item.items : [];
      bodySample = JSON.stringify(entries.map((e: any) => [e?.id, e?.title, e?.url, e?.note]));
    } else if (module === 'office') {
      bodySample = `${String(item?.editToken || '')}\0${JSON.stringify(item?.data || {})}`;
    }
    mix(`${String(item?.id || i)}|${ts}|${String(item?.title || item?.name || '')}|${bodySample.length}|`, i);
    mix(bodySample, i + 7);
  }
  const digest = `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(4, '0')}`;
  return `${items.length}:${maxUpdated}:${digest}`;
}

export async function readAuthoritativeRevisionValue(
  read: (key: string) => Promise<unknown>,
  module: AuthoritativeResourceModule
): Promise<string | null> {
  if (failedRevisionModules.has(module)) {
    throw new Error(`Authoritative source revision for ${module} failed to persist`);
  }
  const key = getAuthoritativeRevisionKey(module);
  const raw = await read(key);
  if (raw === undefined || raw === null || raw === '') return null;
  const str = String(raw);
  const parsed = parseRevCounter(str);
  if (parsed > localCounters[module]) localCounters[module] = parsed;
  return str;
}

/**
 * Serializes updates per module using independent `resourceSourceRevisionV1:<module>` storage keys
 * so concurrent writes across different modules never overwrite each other, and 100 concurrent writes
 * on the same module preserve strict monotonicity.
 */
export function recordAuthoritativeSourceMutation(
  module: AuthoritativeResourceModule,
  operation: SourceMutationOp,
  revisionHint?: number
): Promise<boolean> {
  const targetCounter = Math.max(localCounters[module] + 1, revisionHint ?? 0);
  localCounters[module] = targetCounter;
  eventJournal.record({
    module,
    operation: operation === 'restore' ? 'sync' : operation,
    revision: targetCounter,
  });

  if (!hasExtensionLocalStorage()) {
    return Promise.resolve(true);
  }

  const key = getAuthoritativeRevisionKey(module);
  const prev = moduleWriteQueues.get(module) ?? Promise.resolve(true);
  const task = prev
    .catch(() => true)
    .then(async () => {
      const execWrite = async () => {
        const stored = await readExtensionStorage([key]);
        const storedCounter = parseRevCounter(stored?.[key]);
        const committedCounter = Math.max(targetCounter, storedCounter + 1);
        localCounters[module] = Math.max(localCounters[module], committedCounter);
        const token = `${committedCounter}:${Date.now().toString(36)}:${instanceNonce}`;
        await writeExtensionStorage({ [key]: token });
        failedRevisionModules.delete(module);
        return true;
      };
      try {
        const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
        if (locks?.request) {
          return await locks.request(`tab-project:src-rev:${module}`, execWrite);
        }
        return await execWrite();
      } catch (err) {
        failedRevisionModules.add(module);
        console.warn(`[SourceRevisions] Failed to persist ${key}:`, err);
        return false;
      }
    });
  moduleWriteQueues.set(module, task);
  return task;
}

export function resetSourceRevisionsForTests(): void {
  for (const mod of Object.keys(localCounters) as AuthoritativeResourceModule[]) {
    localCounters[mod] = 0;
  }
  failedRevisionModules.clear();
  moduleWriteQueues.clear();
  instanceNonce = Math.random().toString(36).slice(2, 8);
}
