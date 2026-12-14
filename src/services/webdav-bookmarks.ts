import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from '../core/storage-repo';
import { encryptBackup } from './webdav-crypto';
import { getShardFileUrl } from './webdav-shards';
import type { WebDavShardedSyncDeps } from './webdav-shard-sync';
import { ACTIVE_BOOKMARK_SECTION } from '../bookmarks/section-state';

declare const chrome: any;
const key = 'webdavBrowserBookmarksEnabledV1';
const archiveKey = 'webdavLocalBookmarkArchiveV1';
export async function bookmarksEnabled() {
  return hasExtensionLocalStorage() && (await readExtensionStorage(key))[key] === true;
}
export async function setBookmarksEnabled(enabled: boolean) {
  await writeExtensionStorage({ [key]: enabled });
}

type Node = { id: string; title: string; url?: string; children?: Node[]; unmodifiable?: string; folderType?: string };
type Entry = { root: string; path: string[]; title: string; url?: string; occurrence?: number };
export type BookmarkDirection = 'upload' | 'download' | 'merge';
const roots = ['bookmarks-bar', 'other', 'mobile'];
const kind = 'tab-project-browser-bookmarks-v1';
const folderKey = (root: string, path: string[]) => JSON.stringify([root, path]);
const identity = (e: Entry) => JSON.stringify([e.root, e.path, e.url ?? null, e.occurrence ?? 0]);
function withOccurrence(e: Entry, counts: Map<string, number>) {
  if (!e.url) return e;
  const address = identity(e);
  const n = counts.get(address) ?? 0;
  counts.set(address, n + 1);
  return n ? { ...e, occurrence: n } : e;
}
const parentPath = (e: Entry) => e.url ? e.path : e.path.slice(0, -1);
const isSection = (e: Entry) => !e.url && e.path.length === 1;
function safeUrl(url: string) {
  try {
    const u = new URL(url);
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password;
  } catch { return false; }
}
function validate(entries: unknown): Entry[] {
  if (!Array.isArray(entries) || entries.length > 30000) throw new Error('书签格式无效或超过 3 万项');
  const counts = new Map<string, number>();
  return entries.map(e => {
    if (!e || !roots.includes(e.root) || !Array.isArray(e.path) || e.path.length > 32 ||
        e.path.some((p: unknown) => typeof p !== 'string' || p.length > 1024) || typeof e.title !== 'string' || e.title.length > 4096 ||
        (e.url === undefined ? !e.path.length || e.path.at(-1) !== e.title : typeof e.url !== 'string' || !safeUrl(e.url))) throw new Error('书签内容无效，已停止同步');
    return withOccurrence({ root: e.root, path: e.path, title: e.title, ...(e.url ? { url: e.url } : {}) }, counts);
  });
}

// Paths include the browser root type, never its localized title or a foreign node ID.
function snapshot(tree: Node[], archiveId: unknown) {
  const folders = new Map<string, string>();
  const nodes = new Map<string, Node>();
  const order = new Map<string, string[]>();
  const entries: Entry[] = [];
  let archive: Node | undefined;
  let ambiguous = false;
  function visit(node: Node, root: string, path: string[]) {
    if (path.length > 32) throw new Error('书签目录超过 32 层');
    const address = folderKey(root, path);
    if (folders.has(address)) ambiguous = true;
    folders.set(address, node.id);
    order.set(node.id, (node.children ?? []).map(c => c.id));
    const counts = new Map<string, number>();
    for (const child of node.children ?? []) {
      if (child.unmodifiable || (child.url !== undefined && !safeUrl(child.url))) continue;
      if (child.id === archiveId && !child.url && root === 'other' && !path.length) { archive = child; continue; }
      const e = child.url ? withOccurrence({ root, path, title: child.title, url: child.url }, counts) : { root, path: [...path, child.title], title: child.title };
      entries.push(e);
      nodes.set(identity(e), child);
      if (!child.url) visit(child, root, e.path);
    }
  }
  for (const node of tree[0]?.children ?? []) {
    const root = node.folderType ?? roots[Number(node.id) - 1];
    if (!node.unmodifiable && roots.includes(root)) visit(node, root, []);
  }
  if (!folders.size) throw new Error('无法读取浏览器书签目录');
  return { entries: validate(entries), folders, nodes, order, archive, ambiguous };
}

type Snapshot = ReturnType<typeof snapshot>;
async function restore(cloud: Entry[], local: Snapshot, check: () => Promise<void>, mirror: boolean, active: unknown) {
  const { folders, nodes, order, entries } = local;
  const wanted = new Set(cloud.map(identity));
  const incomingFolders = new Set(cloud.filter(e => !e.url).map(e => folderKey(e.root, e.path)));
  const incomingRoots = new Set(cloud.map(e => e.root));
  for (const e of cloud) {
    const parent = parentPath(e);
    if (!folders.has(folderKey(e.root, [])) || (parent.length && !incomingFolders.has(folderKey(e.root, parent)))) {
      throw new Error('书签目录不完整或本机缺少对应根目录，未修改浏览器书签');
    }
  }
  // Only park topmost unmatched nodes. Descendants stay together and no bookmarks are deleted.
  const extras = mirror ? entries.filter(e => incomingRoots.has(e.root) && !wanted.has(identity(e)) &&
    (!parentPath(e).length || incomingFolders.has(folderKey(e.root, parentPath(e))))) : [];
  const other = folders.get(folderKey('other', []));
  if (extras.length && !other) throw new Error('找不到其他书签目录，无法安全保留本机独有书签');
  const positions = new Map<string, number>();
  let downloaded = 0, moved = 0;
  // Sort by parent depth only: preserve the source's mixed order of folders and links within each parent.
  for (const [i, e] of [...cloud].sort((a,b) => parentPath(a).length - parentPath(b).length).entries()) {
    if (i % 100 === 0) await check();
    const parentId = folders.get(folderKey(e.root, parentPath(e)))!;
    const index = positions.get(parentId) ?? 0;
    positions.set(parentId, index + 1);
    const siblings = order.get(parentId)!;
    let node = nodes.get(identity(e));
    if (!node) {
      node = await chrome.bookmarks.create({ parentId, title: e.title, ...(mirror ? { index } : {}), ...(e.url ? { url: e.url } : {}) }) as Node;
      nodes.set(identity(e), node);
      siblings.splice(mirror ? index : siblings.length, 0, node.id);
      if (!e.url) { folders.set(folderKey(e.root, e.path), node.id); order.set(node.id, []); }
      downloaded++;
    } else if (mirror) {
      if (node.title !== e.title) await chrome.bookmarks.update(node.id, { title: e.title });
      if (siblings[index] !== node.id) {
        await chrome.bookmarks.move(node.id, { parentId, index });
        siblings.splice(siblings.indexOf(node.id), 1);
        siblings.splice(index, 0, node.id);
        moved++;
      }
    }
  }
  if (extras.length && other) {
    await check();
    const archive = local.archive ?? await chrome.bookmarks.create({ parentId: other, title: 'tab-project 本机保留书签' });
    if (!local.archive) await writeExtensionStorage({ [archiveKey]: archive.id });
    for (const [i, e] of extras.entries()) {
      if (i % 25 === 0) await check();
      await chrome.bookmarks.move(nodes.get(identity(e))!.id, { parentId: archive.id });
    }
  }
  if (mirror) {
    const selected = cloud.find(e => isSection(e) && identity(e) === active) ?? cloud.find(isSection);
    if (selected) await writeExtensionStorage({ [ACTIVE_BOOKMARK_SECTION]: nodes.get(identity(selected))!.id });
  }
  return { downloaded, ...(mirror ? { moved, archived: extras.length } : {}) };
}

export type BookmarkRemote = Awaited<ReturnType<WebDavShardedSyncDeps['fetchAndDecodeFile']>>;
export function readBookmarkSnapshot(remote: BookmarkRemote, requireOrder: boolean) {
  if (!remote.ok && !remote.notFound) throw new Error(remote.error || '无法读取云端书签');
  if (remote.ok && (!remote.encrypted || remote.data?.kind !== kind)) throw new Error('云端书签不是有效的加密备份');
  const cloud = validate(remote.ok ? remote.data.entries : []);
  if (requireOrder && (remote.data?.ordered !== true || !cloud.length)) throw new Error('云端缺少完整排序，请先在原设备开启书签同步并强制上传一次');
  return cloud;
}

export async function syncBrowserBookmarks(manifest: string, auth: string, password: string, direction: BookmarkDirection,
  io: Pick<WebDavShardedSyncDeps, 'fetchAndDecodeFile' | 'putRawJson'>, check: () => Promise<void>, mirror = false) {
  const url = getShardFileUrl(manifest, 'browser-bookmarks');
  const remote = await io.fetchAndDecodeFile(url, auth, { passphrase: password });
  const cloud = readBookmarkSnapshot(remote, mirror && direction === 'download');
  const prefs = await readExtensionStorage([archiveKey, ACTIVE_BOOKMARK_SECTION]);
  const local = snapshot(await chrome.bookmarks.getTree(), prefs[archiveKey]);
  const { entries, nodes } = local;
  const union = new Map(cloud.map(e => [identity(e), e]));
  const before = union.size;
  if (mirror && (local.ambiguous || nodes.size !== entries.length || before !== cloud.length)) {
    throw new Error('有重名文件夹或多个同类型书签根目录，无法唯一匹配，请先整理或改用普通同步');
  }
  if (mirror && direction === 'upload' && !entries.length) throw new Error('本机书签为空，未覆盖云端书签');
  for (const e of entries) if (!union.has(identity(e))) union.set(identity(e), e);
  let uploaded = 0;
  if (direction !== 'download' && (mirror || union.size > before)) {
    if (remote.ok && !remote.etag) throw new Error('缺少 ETag，未覆盖书签');
    const selected = entries.find(e => isSection(e) && nodes.get(identity(e))?.id === prefs[ACTIVE_BOOKMARK_SECTION]);
    const payload = { kind, entries: mirror ? entries : validate([...union.values()]),
      ordered: mirror || !remote.ok || remote.data?.ordered === true,
      active: selected && direction === 'upload' ? identity(selected) : mirror ? undefined : remote.data?.active };
    if (new TextEncoder().encode(JSON.stringify(payload)).length > 6 * 1024 * 1024) throw new Error('书签超过 6 MB，未上传');
    const body = JSON.stringify(await encryptBackup(payload, password, { sessionEnvelope: true }));
    await check();
    const res = await io.putRawJson(url, auth, body, remote.ok ? { 'If-Match': remote.etag! } : { 'If-None-Match': '*' });
    if (!res.ok) throw new Error(res.status === 412 ? '其他设备刚更新了书签，请重试' : `书签上传失败 HTTP ${res.status}`);
    uploaded = mirror ? entries.length : union.size - before;
  }
  if (direction === 'upload') return { uploaded, downloaded: 0 };
  return { uploaded, ...await restore(cloud, local, check, mirror, remote.data?.active) };
}
