import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from '../core/storage-repo';
import { encryptBackup } from './webdav-crypto';
import { getShardFileUrl } from './webdav-shards';
import type { WebDavShardedSyncDeps } from './webdav-shard-sync';

declare const chrome: any;
const key = 'webdavBrowserBookmarksEnabledV1';
export async function bookmarksEnabled() {
  return hasExtensionLocalStorage() && (await readExtensionStorage(key))[key] === true;
}
export async function setBookmarksEnabled(enabled: boolean) {
  await writeExtensionStorage({ [key]: enabled });
}

type Node = { id: string; title: string; url?: string; children?: Node[]; unmodifiable?: string; folderType?: string };
type Entry = { root: string; path: string[]; title: string; url?: string };
export type BookmarkDirection = 'upload' | 'download' | 'merge';
const roots = ['bookmarks-bar', 'other', 'mobile'];
const kind = 'tab-project-browser-bookmarks-v1';
const identity = (e: Entry) => JSON.stringify([e.root, e.path, e.url ?? null]);
function safeUrl(url: string) {
  try {
    const u = new URL(url);
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password;
  } catch { return false; }
}
function validate(entries: unknown): Entry[] {
  if (!Array.isArray(entries) || entries.length > 30000) throw new Error('书签格式无效或超过 3 万项');
  return entries.map(e => {
    if (!e || !roots.includes(e.root) || !Array.isArray(e.path) || e.path.length > 32 ||
        e.path.some((p: unknown) => typeof p !== 'string' || p.length > 1024) || typeof e.title !== 'string' || e.title.length > 4096 ||
        (e.url === undefined ? !e.path.length : typeof e.url !== 'string' || !safeUrl(e.url))) throw new Error('书签内容无效，已停止同步');
    return { root: e.root, path: e.path, title: e.title, ...(e.url ? { url: e.url } : {}) };
  });
}

// Browser IDs are transient and never leave this device. Each folder is a separate entry, including empty folders.
function snapshot(tree: Node[]) {
  const folders = new Map<string, string>();
  const entries: Entry[] = [];
  function visit(node: Node, root: string, path: string[]) {
    if (path.length > 32) throw new Error('书签目录超过 32 层');
    folders.set(JSON.stringify([root, path]), node.id);
    for (const child of node.children ?? []) {
      if (child.unmodifiable) continue;
      if (child.url !== undefined) {
        if (safeUrl(child.url)) entries.push({ root, path, url: child.url, title: child.title });
      } else {
        const next = [...path, child.title];
        entries.push({ root, path: next, title: child.title });
        visit(child, root, next);
      }
    }
  }
  for (const node of tree[0]?.children ?? []) {
    const root = node.folderType ?? roots[Number(node.id) - 1];
    if (!node.unmodifiable && roots.includes(root)) visit(node, root, []);
  }
  if (!folders.size) throw new Error('无法读取浏览器书签目录');
  return { entries: validate(entries), folders };
}

export async function syncBrowserBookmarks(manifest: string, auth: string, password: string, direction: BookmarkDirection,
  io: Pick<WebDavShardedSyncDeps, 'fetchAndDecodeFile' | 'putRawJson'>, check: () => Promise<void>) {
  const url = getShardFileUrl(manifest, 'browser-bookmarks');
  const remote = await io.fetchAndDecodeFile(url, auth, { passphrase: password });
  if (!remote.ok && !remote.notFound) throw new Error(remote.error || '无法读取云端书签');
  if (remote.ok && (!remote.encrypted || remote.data?.kind !== kind)) throw new Error('云端书签不是有效的加密备份');
  const cloud = validate(remote.ok ? remote.data.entries : []);
  const { entries, folders } = snapshot(await chrome.bookmarks.getTree());
  const union = new Map(cloud.map(e => [identity(e), e]));
  const known = new Set(entries.map(identity));
  const before = union.size;
  for (const e of entries) if (!union.has(identity(e))) union.set(identity(e), e);
  let uploaded = 0, downloaded = 0;
  if (direction !== 'download' && union.size > before) {
    if (remote.ok && !remote.etag) throw new Error('缺少 ETag，未覆盖书签');
    const payload = { kind, entries: validate([...union.values()]) };
    if (new TextEncoder().encode(JSON.stringify(payload)).length > 6 * 1024 * 1024) throw new Error('书签超过 6 MB，未上传');
    const body = JSON.stringify(await encryptBackup(payload, password, { sessionEnvelope: true }));
    await check();
    const res = await io.putRawJson(url, auth, body, remote.ok ? { 'If-Match': remote.etag! } : { 'If-None-Match': '*' });
    if (!res.ok) throw new Error(res.status === 412 ? '其他设备刚更新了书签，请重试' : `书签上传失败 HTTP ${res.status}`);
    uploaded = union.size - before;
  }
  if (direction !== 'upload') {
    for (const e of cloud.sort((a,b) => a.path.length - b.path.length || Number(!!a.url) - Number(!!b.url))) {
      if (known.has(identity(e))) continue;
      const parent = e.url ? e.path : e.path.slice(0, -1);
      const parentId = folders.get(JSON.stringify([e.root, parent]));
      if (!parentId) throw new Error('本机缺少对应的书签目录，部分书签未恢复');
      if (downloaded % 25 === 0) await check();
      const created = await chrome.bookmarks.create({ parentId, title: e.url ? e.title : e.path.at(-1), ...(e.url ? { url: e.url } : {}) });
      if (!e.url) folders.set(JSON.stringify([e.root, e.path]), created.id);
      known.add(identity(e));
      downloaded++;
    }
  }
  return { uploaded, downloaded };
}
