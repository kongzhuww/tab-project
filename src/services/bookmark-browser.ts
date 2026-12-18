import { bookmarkRoots, childrenOf, safeBookmarkUrl, validateTree, type TreeEntry } from './bookmark-tree';
import { ensureBindings, type Bindings } from './bookmark-identities';
import { writeExtensionStorage } from '../core/storage-repo';
import { ACTIVE_BOOKMARK_SECTION } from '../bookmarks/section-state';

declare const chrome: any;
export const archiveKey = 'webdavLocalBookmarkArchiveV1';
type Node = {
  id: string;
  title: string;
  url?: string;
  children?: Node[];
  unmodifiable?: string;
  folderType?: string;
};
const address = (parent: string, e: { url?: string; title: string }) =>
  JSON.stringify([parent, e.url ? 'link' : 'folder', e.url || e.title]);

// Path matching is only a bootstrap for unbound nodes, not the ongoing identity mechanism.
export function scanBookmarks(tree: Node[], archiveId: unknown, bindings: Bindings, cloud: TreeEntry[]) {
  const roots = new Map<string, string>(),
    nodes = new Map<string, Node>(),
    entries: TreeEntry[] = [];
  const assigned: Bindings = Object.create(null);
  const candidates = new Map<string, string[]>();
  const reserved = new Set<string>();
  const reserve = (n: Node) => {
    if (n.unmodifiable || n.id === archiveId) return;
    if (bindings[n.id]) reserved.add(bindings[n.id]);
    n.children?.forEach(reserve);
  };
  tree.forEach(reserve);
  for (const e of cloud)
    if (!reserved.has(e.uid)) {
      const k = address(e.parent, e),
        list = candidates.get(k) ?? [];
      list.push(e.uid);
      candidates.set(k, list);
    }
  let archive: Node | undefined;
  function visit(folder: Node, parent: string, depth: number) {
    if (depth > 32) throw new Error('书签目录超过 32 层');
    const counts = new Map<string, number>();
    for (const child of folder.children ?? []) {
      if (child.unmodifiable || (child.url !== undefined && !safeBookmarkUrl(child.url))) continue;
      if (child.id === archiveId && !child.url && parent === 'other') {
        archive = child;
        continue;
      }
      const key = address(parent, child),
        matches = candidates.get(key) ?? [];
      let uid = bindings[child.id];
      if (!uid) {
        const index = counts.get(key) ?? 0;
        if (!child.url && matches.length && (matches.length > 1 || index > 0))
          throw new Error('首次关联存在同名书签文件夹，请先区分名称');
        uid = matches[index] ?? crypto.randomUUID();
        counts.set(key, index + 1);
      }
      if (nodes.has(uid)) throw new Error('书签身份重复，已暂停');
      if (child.id) assigned[child.id] = uid;
      nodes.set(uid, child);
      entries.push({ uid, parent, title: child.title, ...(child.url ? { url: child.url } : {}) });
      if (!child.url) visit(child, uid, depth + 1);
    }
  }
  for (const node of tree[0]?.children ?? []) {
    const root = node.folderType ?? bookmarkRoots[Number(node.id) - 1];
    if (node.unmodifiable || !bookmarkRoots.includes(root)) continue;
    if (roots.has(root)) throw new Error('存在多个同类型书签根目录，无法安全关联');
    roots.set(root, node.id);
    visit(node, root, 0);
  }
  if (!roots.size) throw new Error('无法读取浏览器书签目录');
  return { roots, nodes, entries: validateTree(entries), assigned, archive };
}

// Keep a longest increasing subsequence of existing siblings. A rotation of 3,000 links
// then costs one move, rather than moving the other 2,999 links to the left.
function stationaryIds(current: string[], target: string[]) {
  const rank = new Map(current.map((id, i) => [id, i]));
  const tails: number[] = [],
    previous: number[] = [];
  const positions = target.map((id) => rank.get(id)!);
  for (const [i, position] of positions.entries()) {
    let lo = 0,
      hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (positions[tails[mid]] < position) lo = mid + 1;
      else hi = mid;
    }
    previous[i] = lo ? tails[lo - 1] : -1;
    tails[lo] = i;
  }
  const keep = new Set<string>();
  for (let i = tails[tails.length - 1]; i >= 0; i = previous[i]) keep.add(target[i]);
  return keep;
}

type Snapshot = ReturnType<typeof scanBookmarks>;
export async function applyTree(
  target: TreeEntry[],
  local: Snapshot,
  check: () => Promise<void>,
  mirror: boolean,
  active: unknown,
) {
  const { roots, nodes, entries } = local;
  const old = new Map(entries.map((e) => [e.uid, e]));
  const byId = new Map(target.map((e) => [e.uid, e]));
  const wanted = new Set(byId.keys());
  const incomingRoots = new Set(target.filter((e) => bookmarkRoots.includes(e.parent)).map((e) => e.parent));
  for (const root of incomingRoots) if (!roots.has(root)) throw new Error('本机缺少对应书签根目录，未修改书签');
  const extras = mirror
    ? entries.filter((e) => !wanted.has(e.uid) && (incomingRoots.has(e.parent) || wanted.has(e.parent)))
    : [];
  const other = roots.get('other');
  if (extras.length && !other) throw new Error('找不到其他书签目录，无法安全保留本机独有书签');
  const parentId = (uid: string) => roots.get(uid) ?? nodes.get(uid)?.id;
  let downloaded = 0,
    moved = 0,
    updated = 0;
  const created: Bindings = Object.create(null);
  const offsets = new Map<string, number>();
  async function flush() {
    const keys = Object.keys(created);
    if (keys.length) await ensureBindings(keys, created);
    for (const k of keys) delete created[k];
  }
  // Parent-first traversal also handles a folder moving out of a former ancestor.
  try {
    for (const [i, e] of target.entries()) {
      if (i % 64 === 0) {
        await check();
        await flush();
      }
      const node = nodes.get(e.uid),
        before = old.get(e.uid);
      const parent = parentId(e.parent);
      if (!parent) throw new Error('书签父目录缺失');
      const offset = offsets.get(parent) ?? 0;
      offsets.set(parent, offset + 1);
      if (!node) {
        const made: Node = await chrome.bookmarks.create({
          parentId: parent,
          title: e.title,
          ...(mirror ? { index: offset } : {}),
          ...(e.url ? { url: e.url } : {}),
        });
        nodes.set(e.uid, made);
        if (made.id) created[made.id] = e.uid;
        downloaded++;
      } else {
        if (!!node.url !== !!e.url) throw new Error('书签类型已变化');
        if (before?.parent !== e.parent) {
          await chrome.bookmarks.move(node.id, { parentId: parent });
          moved++;
        }
        if (node.title !== e.title || node.url !== e.url) {
          await chrome.bookmarks.update(node.id, { title: e.title, ...(e.url ? { url: e.url } : {}) });
          updated++;
        }
      }
    }
  } finally {
    await flush();
  }
  if (extras.length) {
    await check();
    const archive =
      local.archive ?? (await chrome.bookmarks.create({ parentId: other, title: 'tab-project 本机保留书签' }));
    if (!local.archive) await writeExtensionStorage({ [archiveKey]: archive.id });
    for (const extra of extras) await chrome.bookmarks.move(nodes.get(extra.uid)!.id, { parentId: archive.id });
  }
  const order = async () => {
    const map = new Map<string, string[]>();
    function visit(node: Node) {
      if (!node.children) return;
      map.set(
        node.id,
        node.children.map((n) => n.id),
      );
      node.children.forEach(visit);
    }
    (await chrome.bookmarks.getTree()).forEach(visit);
    return map;
  };
  const actual = await order();
  for (const [parent, children] of childrenOf(target)) {
    const id = parentId(parent)!;
    const desired = children.map((uid) => nodes.get(uid)!.id);
    const siblings = actual.get(id) ?? [],
      included = new Set(desired);
    const current = siblings.filter((x) => included.has(x));
    if (current.length !== desired.length) throw new Error('书签在同步期间变化，请重试');
    if (current.every((x, i) => x === desired[i])) continue;
    const keep = stationaryIds(current, desired);
    // Each move depends on its successor. Never issue these IPC calls concurrently.
    await check();
    for (let i = desired.length - 1; i >= 0; i--) {
      const child = desired[i];
      if (keep.has(child)) continue;
      const from = siblings.indexOf(child),
        before = i + 1 < desired.length ? siblings.indexOf(desired[i + 1]) : siblings.length;
      await chrome.bookmarks.move(child, {
        parentId: id,
        ...(before === siblings.length ? {} : { index: before }),
      });
      siblings.splice(from, 1);
      siblings.splice(from < before ? before - 1 : before, 0, child);
      moved++;
    }
  }
  if (downloaded || moved || updated || extras.length) {
    const live = await chrome.bookmarks.getTree();
    const after = new Map<string, Node>();
    const collect = (node: Node) => {
      after.set(node.id, node);
      node.children?.forEach(collect);
    };
    live.forEach(collect);
    for (const [parent, children] of childrenOf(target)) {
      const desired = children.map((uid) => nodes.get(uid)!);
      const included = new Set(desired.map((n) => n.id));
      const got = after.get(parentId(parent)!)?.children?.filter((n) => included.has(n.id));
      if (
        !children.every((uid, i) => {
          const n = got?.[i],
            expected = byId.get(uid)!;
          return n && n.id === desired[i].id && n.title === expected.title && n.url === expected.url;
        })
      )
        throw new Error('未能确认书签内容和顺序，请重试');
    }
  }
  if (mirror) {
    const sections = target.filter((e) => !e.url && roots.has(e.parent));
    const selected = sections.find((e) => e.uid === active) ?? sections[0];
    if (selected) await writeExtensionStorage({ [ACTIVE_BOOKMARK_SECTION]: nodes.get(selected.uid)!.id });
  }
  return {
    downloaded,
    ...(updated ? { updated } : {}),
    ...(mirror ? { moved, archived: extras.length } : moved ? { moved } : {}),
  };
}
