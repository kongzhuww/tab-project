import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from '../core/storage-repo';
import { encryptBackup } from './webdav-crypto';
import { getShardFileUrl } from './webdav-shards';
import type { WebDavShardedSyncDeps } from './webdav-shard-sync';
import { ACTIVE_BOOKMARK_SECTION } from '../bookmarks/section-state';

import { archiveKey, scanBookmarks, applyTree } from './bookmark-browser';
import { BOOKMARK_BINDINGS, ensureBindings, readBindings } from './bookmark-identities';
import { bookmarkRoots, childrenOf, planTree, validateTree, type TreeEntry, type TreeDirection } from './bookmark-tree';
import type { SyncCheck } from './sync-diff';
declare const chrome: any;
const key = 'webdavBrowserBookmarksEnabledV1';

export async function bookmarksEnabled() {
  return hasExtensionLocalStorage() && (await readExtensionStorage(key))[key] === true;
}
export async function setBookmarksEnabled(enabled: boolean) {
  await writeExtensionStorage({ [key]: enabled });
}

export type BookmarkDirection = TreeDirection;
export type BookmarkRemote = Awaited<ReturnType<WebDavShardedSyncDeps['fetchAndDecodeFile']>>;
const kind = 'tab-project-browser-bookmarks-v2';
const legacyKind = 'tab-project-browser-bookmarks-v1';

// Old files store paths, sometimes with children before parents. Convert once on the next upload.
function upgrade(entries: unknown): TreeEntry[] {
  if (!Array.isArray(entries) || entries.length > 30000) throw new Error('旧书签格式无效');
  const folders = new Map<string, string>();
  const ids = entries.map((e) => {
    if (
      !e ||
      !Array.isArray(e.path) ||
      e.path.length > 32 ||
      !e.path.every((s: unknown) => typeof s === 'string') ||
      (!e.url && (!e.path.length || e.path.at(-1) !== e.title))
    )
      throw new Error('旧书签路径无效');
    const uid = crypto.randomUUID();
    if (!e.url) {
      const path = JSON.stringify([e.root, e.path]);
      if (folders.has(path)) throw new Error('旧备份有同名文件夹，请在原设备整理后上传');
      folders.set(path, uid);
    }
    return uid;
  });
  return validateTree(
    entries.map((e, i) => {
      const path = e.url ? e.path : e.path.slice(0, -1);
      return {
        uid: ids[i],
        parent: path.length ? folders.get(JSON.stringify([e.root, path])) : e.root,
        title: e.title,
        url: e.url,
      };
    }),
  );
}
export function readBookmarkSnapshot(remote: BookmarkRemote, requireOrder: boolean) {
  if (!remote.ok && !remote.notFound) throw new Error(remote.error || '无法读取云端书签');
  if (remote.ok && ![kind, legacyKind].includes(remote.data?.kind))
    throw new Error('云端书签格式无效');
  if (requireOrder && (remote.data?.ordered !== true || !remote.data?.entries?.length))
    throw new Error('云端缺少完整排序，请先在原设备开启书签同步并强制上传一次');
  if (!remote.ok) return [];
  return remote.data.kind === kind ? validateTree(remote.data.entries) : upgrade(remote.data.entries);
}

type EncodedNode = ['L', string, string] | ['F', string, EncodedNode[]];

function compareNodes(a: EncodedNode, b: EncodedNode): number {
  if (a[0] !== b[0]) return a[0] < b[0] ? -1 : 1;
  if (a[1] !== b[1]) return a[1] < b[1] ? -1 : 1;
  if (a[0] === 'L') {
    const bu = (b as ['L', string, string])[2];
    return a[2] === bu ? 0 : a[2] < bu ? -1 : 1;
  }
  const ac = a[2];
  const bc = (b as ['F', string, EncodedNode[]])[2];
  const len = Math.min(ac.length, bc.length);
  for (let i = 0; i < len; i++) {
    const diff = compareNodes(ac[i], bc[i]);
    if (diff) return diff;
  }
  return ac.length - bc.length;
}

function encodeForest(entries: TreeEntry[], sorted: boolean): EncodedNode[][] {
  const groups = childrenOf(entries);
  const byId = new Map(entries.map((e) => [e.uid, e]));
  const visit = (parent: string): EncodedNode[] => {
    const list: EncodedNode[] = (groups.get(parent) ?? []).map((uid) => {
      const e = byId.get(uid)!;
      return e.url !== undefined ? ['L', e.title, e.url] : ['F', e.title, visit(e.uid)];
    });
    if (sorted) list.sort(compareNodes);
    return list;
  };
  return bookmarkRoots.map(visit);
}

export async function inspectBrowserBookmarks(remote: BookmarkRemote): Promise<SyncCheck> {
  const cloud = readBookmarkSnapshot(remote, false);
  const prefs = await readExtensionStorage([archiveKey, BOOKMARK_BINDINGS]);
  const tree = await chrome.bookmarks.getTree();
  // Pass an empty cloud list so inspection never invents bindings or fails on duplicate folder bootstrap.
  const local = scanBookmarks(tree, prefs[archiveKey], readBindings(prefs[BOOKMARK_BINDINGS]), []).entries;
  if (!local.length && !cloud.length) return { state: 'empty' };
  if (!cloud.length) return { state: 'missingCloud' };
  if (!local.length) return { state: 'missingLocal' };
  if (local.length !== cloud.length) return { state: 'different' };
  const ordered = remote.data?.ordered === true;
  if (JSON.stringify(encodeForest(local, !ordered)) !== JSON.stringify(encodeForest(cloud, !ordered))) {
    return { state: 'different' };
  }
  return ordered ? { state: 'same', count: local.length } : { state: 'unordered' };
}

// Books are serialized before the browser tree is published. Resolve existing cloud
// identities first, so an inspection never invents competing IDs on the second device.
export async function prepareBookBindings(fetchSnapshot: () => Promise<BookmarkRemote>) {
  const prefs = await readExtensionStorage([BOOKMARK_BINDINGS, archiveKey, 'bookmarkBooksV1']);
  const books = prefs.bookmarkBooksV1 as
    { books?: Record<string, { id: string; items: { id: string }[] }> } | undefined;
  const bindings = readBindings(prefs[BOOKMARK_BINDINGS]);
  const pending = Object.values(books?.books ?? {}).some(
    (book) =>
      !book.id.startsWith('sync-book:') && (!bindings[book.id] || book.items.some((item) => !bindings[item.id])),
  );
  if (!pending) return;
  const remote = await fetchSnapshot();
  const cloud = readBookmarkSnapshot(remote, false);
  const tree = await chrome.bookmarks.getTree();
  const local = scanBookmarks(tree, prefs[archiveKey], bindings, remote.data?.kind === kind ? cloud : []);
  await ensureBindings(Object.keys(local.assigned), local.assigned);
}

export async function syncBrowserBookmarks(
  manifest: string,
  auth: string,
  password: string | null | undefined,
  direction: BookmarkDirection,
  io: Pick<WebDavShardedSyncDeps, 'fetchAndDecodeFile' | 'putRawJson'>,
  check: () => Promise<void>,
  mirror = false,
) {
  const url = getShardFileUrl(manifest, 'browser-bookmarks');
  const remote = await io.fetchAndDecodeFile(url, auth, password ? { passphrase: password } : {});
  const cloud = readBookmarkSnapshot(remote, mirror && direction === 'download');
  if (!remote.ok && direction === 'download') return { uploaded: 0, downloaded: 0 };
  const legacy = remote.ok && remote.data.kind === legacyKind;
  const scope = Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(url))),
    (n) => n.toString(16).padStart(2, '0'),
  ).join('');
  const baseKey = 'bookmarkTreeBaseV2:' + scope;
  const prefs = await readExtensionStorage([archiveKey, ACTIVE_BOOKMARK_SECTION, BOOKMARK_BINDINGS, baseKey]);
  const bindings = readBindings(prefs[BOOKMARK_BINDINGS]);
  const base = validateTree(prefs[baseKey] ?? []);
  if (legacy && direction === 'download') throw new Error('请先在主力设备上传一次以升级书签身份，再下载');
  const tree = await chrome.bookmarks.getTree();
  // The user (or browser-native sync) may edit the tree while we encrypt or wait for WebDAV.
  const signature = (nodes: any[]): string =>
    JSON.stringify(nodes, ['id', 'title', 'url', 'children', 'folderType', 'unmodifiable']);
  const expected = signature(tree);
  async function assertUnchanged() {
    await check();
    if (signature(await chrome.bookmarks.getTree()) !== expected)
      throw new Error('本机书签在同步期间发生变化，请重试');
  }
  const local = scanBookmarks(tree, prefs[archiveKey], bindings, legacy ? [] : cloud);
  if (legacy) {
    // Match legacy folders and links against the local profile by path before publishing UUIDs.
    const byParent = new Map<string, TreeEntry[]>();
    for (const e of local.entries) {
      const list = byParent.get(e.parent) ?? [];
      list.push(e);
      byParent.set(e.parent, list);
    }
    const mapped = new Map<string, string>();
    for (const e of cloud) {
      e.parent = mapped.get(e.parent) ?? e.parent;
      const list = byParent.get(e.parent) ?? [];
      const i = list.findIndex((v) => (e.url ? v.url === e.url : !v.url && v.title === e.title));
      if (i >= 0) {
        const uid = list.splice(i, 1)[0].uid;
        mapped.set(e.uid, uid);
        e.uid = uid;
      }
    }
  }
  const entries = local.entries;
  if (mirror && direction === 'upload' && !entries.length) throw new Error('本机书签为空，未覆盖云端书签');
  if (
    direction !== 'upload' &&
    cloud.some((e) => ['bookmarks-bar', 'other', 'mobile'].includes(e.parent) && !local.roots.has(e.parent))
  )
    throw new Error('本机缺少对应书签根目录，未修改书签');
  const target = mirror ? (direction === 'upload' ? entries : cloud) : planTree(base, entries, cloud, direction);
  const selected = entries.find(
    (e) => !e.url && local.roots.has(e.parent) && local.nodes.get(e.uid)?.id === prefs[ACTIVE_BOOKMARK_SECTION],
  );
  const active = direction === 'upload' && selected ? selected.uid : remote.data?.active;
  await assertUnchanged();
  await ensureBindings(Object.keys(local.assigned), local.assigned);
  let uploaded = 0;
  if (direction !== 'download' && (legacy || mirror || JSON.stringify(target) !== JSON.stringify(cloud))) {
    const hasStrongEtag = Boolean(remote.etag && !/^W\//i.test(remote.etag));
    const payload = {
      kind,
      entries: target,
      ordered: true,
      active: target.some((e) => e.uid === active) ? active : undefined,
    };
    if (new TextEncoder().encode(JSON.stringify(payload)).length > 6 * 1024 * 1024)
      throw new Error('书签超过 6 MB，未上传');
    const body = JSON.stringify(password ? await encryptBackup(payload, password, { sessionEnvelope: true }) : payload);
    await assertUnchanged();
    const res = await io.putRawJson(
      url,
      auth,
      body,
      remote.ok ? (hasStrongEtag ? { 'If-Match': remote.etag! } : {}) : { 'If-None-Match': '*' },
    );
    if (!res.ok)
      throw new Error(res.status === 412 ? '其他设备刚更新了书签，请重试' : '书签上传失败 HTTP ' + res.status);
    const previous = new Map(cloud.map((e) => [e.uid, JSON.stringify(e)]));
    uploaded = mirror ? target.length : target.filter((e) => previous.get(e.uid) !== JSON.stringify(e)).length;
    if (!uploaded && JSON.stringify(target) !== JSON.stringify(cloud)) uploaded = 1;
  }
  if (direction !== 'upload') await assertUnchanged();
  const result =
    direction === 'upload' ? { downloaded: 0 } : await applyTree(target, local, check, mirror, active);
  // A one-way operation must not acknowledge the opposite side's pending changes.
  await writeExtensionStorage({
    [baseKey]: direction === 'upload' ? entries : direction === 'download' ? cloud : target,
  });
  return { uploaded, ...result };
}
