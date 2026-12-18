/** V2: only opaque IDs cross devices. Preorder is the authoritative mixed sibling order. */
export type TreeEntry = { uid: string; parent: string; title: string; url?: string };
export const bookmarkRoots = ['bookmarks-bar', 'other', 'mobile'];
export const isBookmarkId = (s: unknown): s is string =>
  typeof s === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(s);
export function safeBookmarkUrl(url: string) {
  try {
    const u = new URL(url);
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password;
  } catch {
    return false;
  }
}
export function childrenOf(entries: TreeEntry[]) {
  const groups = new Map<string, string[]>();
  for (const e of entries) {
    const ids = groups.get(e.parent) ?? [];
    ids.push(e.uid);
    groups.set(e.parent, ids);
  }
  return groups;
}
export function validateTree(raw: unknown): TreeEntry[] {
  if (!Array.isArray(raw) || raw.length > 30000) throw new Error('书签格式无效或超过 3 万项');
  const nodes = new Map<string, TreeEntry>();
  for (const e of raw) {
    if (
      !e ||
      !isBookmarkId(e.uid) ||
      nodes.has(e.uid) ||
      typeof e.parent !== 'string' ||
      typeof e.title !== 'string' ||
      e.title.length > (e.url === undefined ? 1024 : 4096) ||
      (e.url !== undefined && (typeof e.url !== 'string' || !safeBookmarkUrl(e.url)))
    )
      throw new Error('书签内容或稳定标识无效');
    nodes.set(e.uid, { uid: e.uid, parent: e.parent, title: e.title, ...(e.url ? { url: e.url } : {}) });
  }
  const groups = childrenOf([...nodes.values()]);
  const out: TreeEntry[] = [];
  function visit(parent: string, depth: number) {
    for (const id of groups.get(parent) ?? []) {
      const e = nodes.get(id)!;
      if (!e.url && depth >= 32) throw new Error('书签目录超过 32 层');
      out.push(e);
      if (!e.url) visit(id, depth + 1);
    }
  }
  bookmarkRoots.forEach((root) => visit(root, 0));
  if (out.length !== nodes.size) throw new Error('书签目录存在循环、缺失父目录或无效根目录');
  return out;
}

// Preserve the winning order and insert concurrent additions near their next surviving sibling.
function weave(primary: string[], secondary: string[]) {
  const seen = new Set(primary),
    before = new Map<string, string[]>();
  let pending: string[] = [];
  for (const id of secondary) {
    if (!seen.has(id)) pending.push(id);
    else if (pending.length) {
      before.set(id, pending);
      pending = [];
    }
  }
  return primary.flatMap((id) => [...(before.get(id) ?? []), id]).concat(pending);
}
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
export type TreeDirection = 'upload' | 'download' | 'merge';
export function planTree(base: TreeEntry[], local: TreeEntry[], cloud: TreeEntry[], direction: TreeDirection) {
  const index = (list: TreeEntry[]) => new Map(list.map((e) => [e.uid, e]));
  const b = index(base),
    l = index(local),
    r = index(cloud);
  const result = new Map<string, TreeEntry>();
  for (const id of new Set([...l.keys(), ...r.keys()])) {
    const left = l.get(id),
      right = r.get(id),
      old = b.get(id);
    if (!left || !right) {
      result.set(id, (left ?? right)!);
      continue;
    }
    if (!!left.url !== !!right.url) throw new Error('书签类型冲突，已暂停');
    function field(k: 'parent' | 'title' | 'url') {
      const a = left![k],
        c = right![k];
      if (a === c) return a;
      if (old && old[k] !== a && old[k] !== c) throw new Error('同一书签在两端同时修改，已暂停，请核对后重试');
      if (direction === 'upload') return old && a === old[k] ? c : a;
      if (direction === 'download') return old && c === old[k] ? a : c;
      return old && c === old[k] ? a : c;
    }
    result.set(id, {
      uid: id,
      parent: field('parent')!,
      title: field('title')!,
      ...(left.url ? { url: field('url')! } : {}),
    });
  }
  const [bg, lg, rg] = [base, local, cloud].map(childrenOf);
  const ordered: TreeEntry[] = [];
  for (const parent of childrenOf([...result.values()]).keys()) {
    const keep = (id: string) => result.get(id)?.parent === parent;
    const a = (lg.get(parent) ?? []).filter(keep),
      c = (rg.get(parent) ?? []).filter(keep);
    const common = (id: string) =>
      b.get(id)?.parent === parent && l.get(id)?.parent === parent && r.get(id)?.parent === parent;
    const prior = (bg.get(parent) ?? []).filter(common),
      la = a.filter(common),
      rc = c.filter(common);
    const localChanged = !same(prior, la),
      remoteChanged = !same(prior, rc);
    if (localChanged && remoteChanged && !same(la, rc))
      throw new Error('同一文件夹在两端同时调整了顺序，已暂停，请先统一顺序');
    const localFirst =
      localChanged ||
      (!remoteChanged && (direction === 'upload' || !a.some((id) => r.get(id)?.parent === parent)));
    for (const id of localFirst ? weave(a, c) : weave(c, a)) ordered.push(result.get(id)!);
  }
  return validateTree(ordered);
}
