import { readExtensionStorage, writeExtensionStorage } from '../core/storage-repo';
import { isBookmarkId } from './bookmark-tree';

// Profile-local only. The wire format must never contain Chromium's numeric IDs.
export const BOOKMARK_BINDINGS = 'bookmarkNativeBindingsV2';
export type Bindings = Record<string, string>;
export function readBindings(value: unknown): Bindings {
  const ids: Bindings = Object.create(null);
  if (value && typeof value === 'object')
    for (const [id, uid] of Object.entries(value)) if (isBookmarkId(uid)) ids[id] = uid;
  return ids;
}
async function update(ids: string[], assigned: Bindings) {
  const map = readBindings((await readExtensionStorage(BOOKMARK_BINDINGS))[BOOKMARK_BINDINGS]);
  let changed = false;
  for (const id of ids) {
    if (!id || id.startsWith('sync-book:') || id.startsWith('sync-item:')) continue;
    if (map[id] && assigned[id] && map[id] !== assigned[id]) throw new Error('本机书签身份已变化，请重新同步');
    const uid = assigned[id] || map[id] || crypto.randomUUID();
    if (uid !== map[id]) {
      map[id] = uid;
      changed = true;
    }
  }
  if (changed) await writeExtensionStorage({ [BOOKMARK_BINDINGS]: map });
  return map;
}
export async function ensureBindings(ids: string[], assigned: Bindings = Object.create(null)): Promise<Bindings> {
  const run = () => update(ids, assigned);
  if (globalThis.navigator?.locks) return await navigator.locks.request('tab-project:bookmark-identities', run);
  return run();
}
