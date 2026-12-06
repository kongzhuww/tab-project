import { K as Rt, d as st, w as we, B as nt, e as S, f as _, F as Q, i as p, j as Lt, z as Bt, k as De, m as W, A as Ze, h as J, t as E, T as Mt, l as V, y as _e, D as je, g as Te, u as y, p as be, v as ot, s as z, x as de, r as ye, n as Ft, b as zt, I as Je, q as pe, S as Ut } from "./vendor-vue-DOKIb4WN.js";
import { R as Ot, T as at, U as ge, V as ce, W as Ue, X as Ee, Y as lt, u as Vt, Z as jt, Q as Nt } from "./drawer-store-DqG4xkyB.js";
import { R as qt } from "./read-session-Cw0S4rkX.js";
import { s as Wt } from "./runtime-protocol-C_r09aKr.js";
import { a as Kt, b as Yt } from "./app-dialog.store-DxLIAra7.js";
import { _ as ct, t as M } from "./_plugin-vue_export-helper-ChBdJx0p.js";
const Qe = () => ({
  storageKind: null,
  hasFolder: !1,
  folderPath: "正在读取图片库…",
  folderSummary: "0 个分类",
  rootName: "",
  libraryImageCount: null,
  needsReadPermission: !1,
  activePath: "",
  displayTitle: "请选择表情包",
  breadcrumb: "",
  breadcrumbs: [],
  parentPath: null,
  subFolders: [],
  dropPrompt: "拖入图片，自动保存到当前选中的文件夹",
  totalCountText: "0 张",
  folders: [],
  subnavPills: [],
  items: [],
  emptyText: "",
  loading: !1,
  hasMore: !1,
  currentPage: 1,
  pageSize: 12,
  totalPages: 1,
  totalCount: 0
});
function dt() {
  const a = Rt(Qe()), e = /* @__PURE__ */ new Set();
  return {
    get state() {
      return a;
    },
    reset() {
      Object.assign(a, Qe());
    },
    updateState(t) {
      Object.assign(a, t);
    },
    setItems(t) {
      a.items = [...t];
    },
    onAction(t) {
      return e.add(t), () => {
        e.delete(t);
      };
    },
    async dispatch(t, r) {
      for (const i of e) await i(t, r);
    }
  };
}
const Re = dt();
Re.state;
async function Ht(a) {
  if (!a.size || a.size > 25 * 1024 * 1024) throw new Error("预览图片大小须在25MB以内");
  if (a.type === "image/gif" && a.size <= 4 * 1024 * 1024) return a;
  const e = await createImageBitmap(a);
  try {
    if (e.width * e.height > 4e7) throw new Error("图片像素过大，请先缩小副本再预览");
    const t = Math.min(1, 320 / Math.max(e.width, e.height)), r = new OffscreenCanvas(Math.max(1, Math.round(e.width * t)), Math.max(1, Math.round(e.height * t))), i = r.getContext("2d");
    if (!i) throw new Error("无法生成预览");
    return i.drawImage(e, 0, 0, r.width, r.height), await r.convertToBlob({ type: "image/webp", quality: 0.8 });
  } finally {
    e.close();
  }
}
class Gt {
  constructor() {
    this.urls = /* @__PURE__ */ new Map(), this.generation = 0, this.running = 0, this.pending = [], this.limit = 120;
  }
  get(e) {
    return this.urls.get(e) || "";
  }
  has(e) {
    return this.urls.has(e);
  }
  release(e) {
    const t = this.urls.get(e);
    if (t)
      try {
        URL.revokeObjectURL(t);
      } catch {
      }
    this.urls.delete(e);
  }
  /** In-flight native decode cannot be physically aborted, but cannot publish after this. */
  cancelPending() {
    ++this.generation;
    for (const e of this.pending.splice(0)) e.resolve(!1);
  }
  delete(e) {
    this.cancelPending(), this.release(e);
  }
  retain(e) {
    this.cancelPending();
    for (const t of this.urls.keys()) e.has(t) || this.release(t);
  }
  clear() {
    this.cancelPending();
    for (const e of this.urls.keys()) this.release(e);
  }
  acquire(e) {
    return e() ? this.running < 2 ? (++this.running, Promise.resolve(!0)) : new Promise((t) => this.pending.push({ current: e, resolve: t })) : Promise.resolve(!1);
  }
  releaseSlot() {
    for (--this.running; this.running < 2 && this.pending.length; ) {
      const e = this.pending.shift(), t = e.current();
      t && ++this.running, e.resolve(t);
    }
  }
  async prepare(e, t, r) {
    const i = this.generation, s = () => i === this.generation && r();
    if (!s()) return "";
    const n = this.get(e);
    if (n) return n;
    if (!await this.acquire(s)) return "";
    try {
      if (!s()) return "";
      const l = await t();
      if (!s()) return "";
      const c = await Ht(l);
      if (!s()) return "";
      const d = this.get(e);
      if (d) return d;
      for (; this.urls.size >= this.limit; ) {
        const o = this.urls.keys().next();
        if (o.done) break;
        this.release(o.value);
      }
      const f = URL.createObjectURL(c);
      return this.urls.set(e, f), f;
    } finally {
      this.releaseSlot();
    }
  }
}
const Xt = "folder-layout-v1";
async function Zt(a, e) {
  const t = await new Promise((s, n) => {
    const l = a.transaction("handles", "readonly"), c = l.objectStore("handles").get(Xt);
    l.oncomplete = () => s(c.result), l.onerror = l.onabort = () => n(l.error || new Error("分类设置读取失败"));
  }), r = t?.revision || "";
  let i = !1;
  try {
    i = !!t && await e.isSameEntry(t.root);
  } catch {
  }
  return t && i ? { revision: r, aliases: t.aliases, removed: t.removed, orders: t.orders } : { revision: r, aliases: {}, removed: [], orders: {} };
}
function Jt(a, e) {
  const t = new Set(e.removed), r = (s) => [
    ...s.directItems,
    ...s.subDirs.flatMap(r)
  ];
  function i(s) {
    const n = Object.hasOwn(e.aliases, s.path) ? e.aliases[s.path] : s.name, l = s.directItems.map((o) => ({ ...o, folderName: n })), c = [];
    for (const o of s.subDirs)
      t.has(o.path) ? l.push(...r(o).map((b) => ({ ...b, folderName: n }))) : c.push(i(o));
    const d = Object.hasOwn(e.orders, s.path) ? e.orders[s.path] : [], f = new Map(d.map((o, b) => [o, b]));
    return c.sort((o, b) => (f.get(o.path) ?? Number.MAX_SAFE_INTEGER) - (f.get(b.path) ?? Number.MAX_SAFE_INTEGER)), { ...s, name: n, directItems: l, subDirs: c };
  }
  return i(a);
}
const Ce = "stickerLibraryIndexRevision", Ne = "virtual-library-roots-v1", Pe = (a) => `virtual-library:${a}`, ve = (a) => `${a}_${crypto.randomUUID()}`;
async function $e(a, e) {
  try {
    return await a.isSameEntry(e);
  } catch {
    return !1;
  }
}
function Ae(a, e) {
  return new Promise((t, r) => {
    const i = a.transaction("handles", "readonly"), s = i.objectStore("handles").get(e);
    i.oncomplete = () => t(s.result), i.onerror = i.onabort = () => r(new Error("图库索引读取失败"));
  });
}
async function ht(a, e) {
  try {
    await chrome.storage.local.set({ [Ce]: `${e}:${a}` });
  } catch {
  }
}
async function qe(a, e, t) {
  const r = { ...e, revision: crypto.randomUUID() };
  return await new Promise((i, s) => {
    const n = a.transaction("handles", "readwrite"), l = n.objectStore("handles");
    let c;
    const d = l.get(Pe(e.id));
    d.onsuccess = () => {
      if (d.result?.revision !== e.revision) {
        c = new Error("图库索引已被其他页面修改，请刷新图库后再操作；未覆盖对方修改。"), n.abort();
        return;
      }
      l.put(r, Pe(r.id));
    }, n.oncomplete = () => i(), n.onerror = n.onabort = () => s(c || new Error("图库索引保存未确认，请重读核对后再试"));
  }), await ht(r.revision, t), r;
}
function ee(a) {
  return { ...a, groups: a.groups.map((e) => ({ ...e })), images: a.images.map((e) => ({ ...e })) };
}
function We(a) {
  return [...a.directItems, ...a.subDirs.flatMap(We)];
}
function Qt(a, e) {
  const t = { schema: 1, id: ve("library"), revision: crypto.randomUUID(), root: a, groups: [], images: [] };
  function r(i, s) {
    i.directItems.forEach((n) => t.images.push({
      id: ve("image"),
      path: n.relPath,
      name: n.file,
      size: n.size,
      modified: n.modified,
      groupId: s,
      hidden: !1,
      handle: n.handle
    })), i.subDirs.forEach((n, l) => {
      const c = ve("group");
      t.groups.push({ id: c, parentId: s, name: n.name, order: l }), r(n, c);
    });
  }
  return r(e, ""), t;
}
async function et(a, e) {
  const t = await Ae(a, Ne);
  for (const r of t?.entries || [])
    if (await $e(e, r.root)) {
      const i = await Ae(a, Pe(r.id));
      if (i?.schema === 1 && Array.isArray(i.groups) && Array.isArray(i.images)) return i;
      throw new Error("已有图库索引无法读取，未替换或清空");
    }
  return null;
}
async function er(a, e, t, r) {
  if (!navigator.locks) throw new Error("当前环境不支持图库索引锁");
  return navigator.locks.request("logicweaver:sticker-library-roots", { signal: AbortSignal.timeout(15e3) }, async () => {
    const i = await Ae(a, Ne) || { entries: [] };
    for (const n of i.entries)
      if (await $e(e, n.root)) {
        const l = await Ae(a, Pe(n.id));
        if (!l || l.schema !== 1 || !Array.isArray(l.images) || !Array.isArray(l.groups))
          throw new Error("已有图库索引无法读取，未创建空索引覆盖；请先备份核对");
        return l;
      }
    const s = Qt(e, t);
    if (s.images.length > 2e4 || s.groups.length > 2e3) throw new Error("图库过大，请分库管理");
    return await new Promise((n, l) => {
      const c = a.transaction("handles", "readwrite"), d = c.objectStore("handles");
      d.put(s, Pe(s.id)), d.put({ revision: crypto.randomUUID(), entries: [...i.entries, { id: s.id, root: e }] }, Ne), c.oncomplete = () => n(), c.onerror = c.onabort = () => l(new Error("图库索引初始化未确认，请重读核对"));
    }), await ht(s.revision, r), s;
  });
}
async function tr(a, e, t, r, i) {
  const s = ee(e), n = We(t);
  if (n.length > 2e4) throw new Error("图库超过两万张，本次未更新索引，请分库管理");
  const l = /* @__PURE__ */ new Map();
  e.images.forEach((o) => l.set(o.path, o));
  const c = /* @__PURE__ */ new Map();
  e.images.forEach((o) => {
    const b = `${o.size}:${o.modified}`, m = c.get(b) || [];
    m.push(o), c.set(b, m);
  });
  const d = /* @__PURE__ */ new Set();
  let f = !1;
  for (const o of n) {
    i?.throwIfAborted();
    let b = l.get(o.relPath);
    if (b?.handle && !await $e(b.handle, o.handle) && (b = void 0), b?.handle || (b = void 0), !b) {
      const m = (c.get(`${o.size}:${o.modified}`) || []).filter((P) => !d.has(P.id) && P.handle);
      if (m.length <= 16) {
        for (const P of m)
          if (await $e(P.handle, o.handle)) {
            b = P;
            break;
          }
      }
    }
    if (b && !d.has(b.id)) {
      if (d.add(b.id), o.id = b.id, b.path !== o.relPath || b.size !== o.size || b.modified !== o.modified || b.name !== o.file) {
        const m = s.images.findIndex((P) => P.id === b.id);
        s.images[m] = { ...b, path: o.relPath, name: o.file, size: o.size, modified: o.modified, handle: o.handle }, f = !0;
      }
    } else
      o.id = ve("image"), s.images.push({
        id: o.id,
        path: o.relPath,
        name: o.file,
        size: o.size,
        modified: o.modified,
        groupId: "",
        hidden: !1,
        handle: o.handle
      }), f = !0;
  }
  if (i?.throwIfAborted(), s.images.length > 2e4) throw new Error("包含失联记录的图库索引超过两万条，请先导出备份并分库管理");
  return f ? qe(a, s, r) : e;
}
function xe(a) {
  const e = /* @__PURE__ */ new Map([["", ""]]), t = (r, i, s) => {
    if (s > 32) throw new Error("分类层级无效");
    a.groups.filter((n) => n.parentId === r).forEach((n) => {
      const l = i ? `${i}/${n.id}` : n.id;
      e.set(n.id, l), t(n.id, l, s + 1);
    });
  };
  if (t("", "", 0), e.size !== a.groups.length + 1) throw new Error("分类索引包含失联节点或循环，未显示错误关系");
  return e;
}
function ke(a, e) {
  const t = [...xe(a)].find(([, r]) => r === e);
  if (!t) throw new Error("分类已变化，请重新选择");
  return t[0];
}
function tt(a, e) {
  const t = xe(a), r = /* @__PURE__ */ new Map();
  r.set("", { ...e, path: "", directItems: [], subDirs: [], totalCount: 0 }), a.groups.forEach((c) => r.set(c.id, {
    handle: e.handle,
    name: c.name,
    path: t.get(c.id),
    depth: t.get(c.id).split("/").length,
    directItems: [],
    subDirs: [],
    totalCount: 0
  })), [...a.groups].sort((c, d) => c.order - d.order).forEach((c) => r.get(c.parentId).subDirs.push(r.get(c.id)));
  const i = new Map(a.images.map((c) => [c.path, c])), s = new Map(a.images.map((c) => [c.id, c]));
  for (const c of We(e)) {
    const d = c.id && s.get(c.id) || i.get(c.relPath);
    if (!d || (c.id = d.id, d.hidden)) continue;
    const f = r.get(d.groupId) || r.get("");
    f.directItems.push({ ...c, id: d.id, folderPath: f.path, folderName: f.name });
  }
  const n = (c) => (c.directItems.sort((d, f) => f.modified - d.modified), c.totalCount = c.directItems.length + c.subDirs.reduce((d, f) => d + n(f), 0), c.totalCount), l = r.get("");
  return n(l), l;
}
function rr(a, e, t) {
  const r = ee(a), i = ke(r, e);
  if (r.groups.length >= 2e3) throw new Error("分类数量达到上限");
  if (r.groups.some((s) => s.parentId === i && s.name.toLocaleLowerCase() === t.toLocaleLowerCase())) throw new Error("同级已有同名分类");
  return r.groups.push({ id: ve("group"), parentId: i, name: t, order: Date.now() }), xe(r), r;
}
function ir(a, e, t) {
  const r = ee(a);
  if (e === "reorder-folders") {
    const i = ke(r, String(t?.parentPath || "")), s = r.groups.filter((c) => c.parentId === i), n = xe(r), l = t?.paths;
    if (!Array.isArray(l) || l.length !== s.length || new Set(l).size !== s.length || l.some((c) => !s.some((d) => n.get(d.id) === c))) throw new Error("只能调整当前同级的完整分类顺序");
    s.forEach((c) => {
      c.order = l.indexOf(n.get(c.id));
    });
  } else {
    const i = ke(r, String(t?.path || "")), s = r.groups.find((n) => n.id === i);
    if (!s) throw new Error("全部入口不能修改");
    if (e === "rename-folder") {
      if (r.groups.some((n) => n.id !== i && n.parentId === s.parentId && n.name.toLocaleLowerCase() === String(t.name).toLocaleLowerCase())) throw new Error("同级已有同名分类");
      s.name = t.name;
    } else {
      const n = /* @__PURE__ */ new Set([i]);
      for (let l = 0; l <= r.groups.length; l++) {
        const c = n.size;
        if (r.groups.forEach((d) => {
          n.has(d.parentId) && n.add(d.id);
        }), c === n.size) break;
      }
      r.groups = r.groups.filter((l) => !n.has(l.id)), r.images.forEach((l) => {
        n.has(l.groupId) && (l.groupId = s.parentId);
      });
    }
  }
  return r;
}
function sr(a, e, t) {
  const r = ee(a), i = r.images.find((s) => s.id === e);
  if (!i) throw new Error("图片索引已变化，请刷新");
  return t === null ? i.hidden = !0 : (i.groupId = ke(r, t), i.hidden = !1), r;
}
function rt(a) {
  const e = JSON.stringify({
    format: "logicweaver-sticker-index",
    schema: 1,
    rootName: a.root.name,
    groups: a.groups,
    images: a.images.map(({ handle: t, ...r }) => r)
  }, null, 2);
  if (new Blob([e]).size > 8 * 1024 * 1024) throw new Error("索引备份超过8MB，请分库管理");
  return e;
}
function nr(a, e, t) {
  if (e.length > 8 * 1024 * 1024) throw new Error("索引备份不能超过8MB");
  const r = JSON.parse(e);
  if (r?.format !== "logicweaver-sticker-index" || r.schema !== 1 || !Array.isArray(r.groups) || !Array.isArray(r.images) || r.groups.length > 2e3 || r.images.length > 2e4) throw new Error("不是受支持的图库索引备份");
  const i = ee(a), s = (h, I) => typeof h == "string" && new RegExp(`^${I}_[a-f0-9-]{36}$`).test(h), n = /* @__PURE__ */ new Set(), l = /* @__PURE__ */ new Set();
  i.groups = r.groups.map((h) => {
    if (!s(h?.id, "group") || n.has(h.id) || h.parentId !== "" && !s(h.parentId, "group") || typeof h.name != "string" || !h.name.trim() || h.name.length > 50 || /[\x00-\x1f/\\]/.test(h.name) || !Number.isFinite(h.order)) throw new Error("分类备份格式无效");
    const I = JSON.stringify([h.parentId, h.name.toLocaleLowerCase()]);
    if (l.has(I)) throw new Error("分类备份包含同级重名，未恢复");
    return l.add(I), n.add(h.id), { id: h.id, parentId: h.parentId, name: h.name, order: h.order };
  }), xe(i);
  let c = 0;
  const d = /* @__PURE__ */ new Set(), f = /* @__PURE__ */ new Set(), o = (h) => JSON.stringify([h.path, h.size, h.modified]), b = new Map(a.images.filter((h) => h.handle && t.has(h.id)).map((h) => [h.id, h])), m = /* @__PURE__ */ new Map(), P = /* @__PURE__ */ new Map();
  b.forEach((h) => {
    const I = o(h), w = m.get(I) || [];
    w.push(h), m.set(I, w);
  }), r.images.forEach((h) => {
    if (h) {
      const I = o(h);
      P.set(I, (P.get(I) || 0) + 1);
    }
  });
  const D = r.images.map((h) => {
    if (!s(h?.id, "image") || f.has(h.id) || typeof h.path != "string" || h.path.length > 4096 || h.path.startsWith("/") || /^[A-Za-z][A-Za-z0-9+.-]*:/.test(h.path) || h.path.includes("\\") || h.path.split("/").some((K) => !K || K === "." || K === "..") || typeof h.name != "string" || h.name.length > 255 || !Number.isSafeInteger(h.size) || h.size < 0 || !Number.isFinite(h.modified) || typeof h.hidden != "boolean" || h.groupId !== "" && !n.has(h.groupId)) throw new Error("图片索引备份格式无效");
    f.add(h.id);
    const I = b.get(h.id), w = o(h), A = (m.get(w) || []).filter((K) => !d.has(K.id)), L = I && !d.has(I.id) ? I : P.get(w) === 1 && A.length === 1 ? A[0] : void 0;
    return L && (c++, d.add(L.id)), {
      id: h.id,
      path: L?.path || h.path,
      name: L?.name || h.name,
      size: L?.size ?? h.size,
      modified: L?.modified ?? h.modified,
      hidden: h.hidden,
      groupId: h.groupId,
      handle: L?.handle
    };
  });
  if (i.images = [...D, ...a.images.filter((h) => !d.has(h.id) && !f.has(h.id)).map((h) => ({ ...h, groupId: "" }))], i.images.length > 2e4) throw new Error("合并后的索引超过两万条，未恢复");
  return { index: i, matched: c, unmatched: D.length - c };
}
class or {
  constructor(e) {
    this.owner = e, this.dbPromise = null;
  }
  open() {
    if (this.dbPromise) return this.dbPromise;
    const e = new Promise((t, r) => {
      let i = !1;
      const s = () => {
        i || (i = !0, clearTimeout(l), this.dbPromise === e && (this.dbPromise = null), r(new Error("图库句柄数据库暂不可用，请关闭占用页面后重读；未重置数据")));
      }, n = indexedDB.open(Ot, 1), l = setTimeout(s, 15e3);
      n.onblocked = n.onerror = s, n.onupgradeneeded = () => {
        if (i) {
          n.transaction?.abort();
          return;
        }
        n.result.objectStoreNames.contains("handles") || n.result.createObjectStore("handles");
      }, n.onsuccess = () => {
        const c = n.result;
        if (i) {
          c.close();
          return;
        }
        i = !0, clearTimeout(l);
        const d = () => {
          this.dbPromise === e && (this.dbPromise = null);
        };
        c.onversionchange = () => {
          d(), c.close();
        }, c.onclose = d, t(c);
      };
    });
    return this.dbPromise = e, e;
  }
  async readRoot() {
    const e = await this.open();
    return new Promise((t, r) => {
      const i = e.transaction("handles", "readonly"), s = i.objectStore("handles").get("root");
      i.oncomplete = () => t(s.result || null), i.onerror = i.onabort = () => r(new Error("图库根句柄读取失败，未改用其他图库"));
    });
  }
  async saveRoot(e) {
    const t = await this.open();
    await new Promise((r, i) => {
      const s = t.transaction("handles", "readwrite");
      s.objectStore("handles").put(e, "root"), s.oncomplete = () => r(), s.onerror = s.onabort = () => i(new Error("目录句柄保存未确认"));
    }), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [at]: crypto.randomUUID() });
  }
  async load(e, t, r) {
    r.throwIfAborted();
    const i = await this.open();
    r.throwIfAborted();
    const s = await Zt(i, e);
    r.throwIfAborted();
    let n = await er(i, e, Jt(t, s), this.owner);
    return r.throwIfAborted(), n = await tr(i, n, t, this.owner, r), r.throwIfAborted(), n;
  }
  async find(e) {
    const t = await this.open();
    return et(t, e);
  }
  async save(e) {
    const t = await this.open();
    return qe(t, e, this.owner);
  }
  /** Only after the caller has confirmed successful physical removal. No delete retry. */
  async forgetDeletedImage(e, t, r) {
    const i = await this.open(), s = await et(i, e);
    if (!s || s.id !== t) throw new Error("图库索引已变化");
    const n = ee(s);
    n.images = n.images.filter((l) => l.id !== r), await qe(i, n, this.owner);
  }
}
async function ar(a) {
  if (!a) return !1;
  try {
    return await a.queryPermission({ mode: "read" }) === "granted";
  } catch {
    return !1;
  }
}
async function lr(a) {
  try {
    return await a.queryPermission({ mode: "readwrite" }) === "granted" ? !0 : await a.requestPermission({ mode: "readwrite" }) === "granted";
  } catch {
    return !1;
  }
}
function he(a) {
  return a.getFile();
}
async function cr(a, e, t, r, i) {
  const n = `${(/* @__PURE__ */ new Date()).toISOString().replace(/[-:TZ.]/g, "").slice(0, 14)}-${crypto.randomUUID().slice(0, 8)}.${t}`;
  if (!i()) throw new Error("图库已切换，未继续写入旧目录");
  const l = await a.getFileHandle(n, { create: !0 }), c = await l.createWritable();
  try {
    await c.write(new Blob([e], { type: r })), await c.close();
  } catch (d) {
    try {
      await c.abort();
    } catch {
    }
    throw d;
  }
  return { fileName: n, handle: l };
}
async function dr(a, e, t, r) {
  if (!e || !await a.isSameEntry(e)) throw new Error("已切换图库，未删除原图");
  const i = await a.resolve(t.handle);
  if (!i?.length || i.join("/") !== t.relPath || i.some((d) => !d || d === "." || d === ".." || /[/\\]/.test(d)))
    throw new Error("原图已移动或位置无法确认，未删除，请刷新图库");
  let s = a;
  for (const d of i.slice(0, -1)) s = await s.getDirectoryHandle(d);
  const n = i[i.length - 1], l = await s.getFileHandle(n), c = await he(l);
  if (!await l.isSameEntry(t.handle) || c.size !== t.size || c.lastModified !== t.modified || !r())
    throw new Error("原图或图库已变化，未删除，请刷新后重新确认");
  await s.removeEntry(n);
}
function ut(a) {
  return /\.(png|jpe?g|gif|webp|bmp)$/i.test(a || "");
}
async function hr(a, e = "", t = 0, r) {
  let i = 0, s = 0;
  async function n(c, d, f) {
    if (r?.throwIfAborted(), f > 6)
      return s++, null;
    const o = { handle: c, name: c.name, path: d, depth: f, directItems: [], subDirs: [], totalCount: 0 }, b = [];
    for await (const [m, P] of c.entries())
      if (r?.throwIfAborted(), !(m.startsWith(".") || m === "$RECYCLE.BIN" || m === "System Volume Information")) {
        if (P.kind === "directory") {
          const D = await n(P, d ? `${d}/${m}` : m, f + 1);
          D && o.subDirs.push(D);
        } else if (P.kind === "file" && ut(m)) {
          if (++i > 2e4) throw new Error("图库超过两万张，请分库管理");
          b.push({ name: m, handle: P });
        }
      }
    for (let m = 0; m < b.length; m += 16) {
      r?.throwIfAborted();
      const P = await Promise.all(b.slice(m, m + 16).map(async ({ name: D, handle: h }) => {
        r?.throwIfAborted();
        try {
          const I = await he(h);
          return r?.throwIfAborted(), {
            file: D,
            relPath: d ? `${d}/${D}` : D,
            folderPath: d,
            folderName: c.name,
            size: I.size,
            modified: I.lastModified,
            handle: h,
            dirHandle: c
          };
        } catch {
          return r?.throwIfAborted(), s++, null;
        }
      }));
      for (const D of P) D && o.directItems.push(D);
    }
    return o.directItems.sort((m, P) => P.modified - m.modified), o.subDirs.sort((m, P) => m.name.localeCompare(P.name, "zh-CN")), o.totalCount = o.directItems.length + o.subDirs.reduce((m, P) => m + P.totalCount, 0), o;
  }
  const l = await n(a, e, t);
  return r?.throwIfAborted(), { tree: l, omissions: s };
}
function ft(a, e) {
  if (!a) return null;
  if (a.path === e) return a;
  for (const t of a.subDirs) {
    const r = ft(t, e);
    if (r) return r;
  }
  return null;
}
function mt(a) {
  return a ? [...a.directItems, ...a.subDirs.flatMap(mt)] : [];
}
function pt(a) {
  return a ? a.subDirs.length + a.subDirs.reduce((e, t) => e + pt(t), 0) : 0;
}
function ue(a) {
  try {
    chrome.storage.local.set({ stickerLibraryIndexRevision: `${a}:${crypto.randomUUID()}` }).catch(() => {
    });
  } catch {
  }
}
const ur = "tab_project_stickers_v2", fr = 1;
let ie = null;
function gt(a) {
  return a < 1024 ? `${a} B` : a < 1024 * 1024 ? `${Math.round(a / 1024)} KB` : `${(a / (1024 * 1024)).toFixed(1)} MB`;
}
async function H() {
  return ie || new Promise((a, e) => {
    const t = indexedDB.open(ur, fr);
    t.onupgradeneeded = (r) => {
      const i = t.result;
      if (!i.objectStoreNames.contains("stickers")) {
        const s = i.createObjectStore("stickers", { keyPath: "id" });
        s.createIndex("group", "group", { unique: !1 }), s.createIndex("createdAt", "createdAt", { unique: !1 });
      }
      i.objectStoreNames.contains("groups") || i.createObjectStore("groups", { keyPath: "name" }).createIndex("order", "order", { unique: !1 });
    }, t.onsuccess = () => {
      ie = t.result, ie.onversionchange = () => {
        ie?.close(), ie = null;
      }, a(ie);
    }, t.onerror = () => e(t.error);
  });
}
async function Oe() {
  const a = await H();
  return new Promise((e, t) => {
    const s = a.transaction("groups", "readonly").objectStore("groups").getAll();
    s.onsuccess = () => {
      const n = (s.result || []).sort((l, c) => l.order - c.order || l.name.localeCompare(c.name, "zh-CN")).map((l) => l.name);
      n.includes("默认") || n.unshift("默认"), e(n);
    }, s.onerror = () => t(s.error);
  });
}
async function mr(a, e = "external") {
  const t = a.trim();
  if (!t) return;
  const r = await H();
  return new Promise((i, s) => {
    const n = r.transaction("groups", "readwrite");
    n.objectStore("groups").add({
      name: t,
      order: Date.now(),
      createdAt: Date.now()
    }), n.oncomplete = () => {
      ue(e), i();
    }, n.onerror = n.onabort = () => s(n.error || new Error("分类创建未完成"));
  });
}
async function pr(a, e = "external") {
  if (a === "默认") return;
  const t = await H();
  return new Promise((r, i) => {
    const s = t.transaction(["groups", "stickers"], "readwrite"), n = s.objectStore("groups"), l = s.objectStore("stickers");
    let c;
    const d = n.get(a);
    d.onsuccess = () => {
      if (!d.result) {
        c = new Error("分类已被其他页面修改，请重新打开模块核对。"), s.abort();
        return;
      }
      n.delete(a);
      const f = l.index("group").openCursor(IDBKeyRange.only(a));
      f.onsuccess = () => {
        const o = f.result;
        o && (o.update({ ...o.value, group: "默认" }), o.continue());
      };
    }, s.oncomplete = () => {
      ue(e), r();
    }, s.onerror = s.onabort = () => i(c || s.error || new Error("分类删除未完成"));
  });
}
async function gr(a, e, t = "external") {
  if (a === "默认" || !e.trim() || e === "默认") throw new Error("默认分类不能重命名或覆盖");
  if (a === e) return;
  const r = await H();
  return new Promise((i, s) => {
    const n = r.transaction(["groups", "stickers"], "readwrite"), l = n.objectStore("groups"), c = n.objectStore("stickers"), d = l.getAll(), f = c.index("group").count(e);
    let o, b = 0;
    const m = () => {
      if (++b !== 2) return;
      const P = d.result, D = P.find((I) => I.name === a);
      if (!D || P.some((I) => I.name === e) || f.result) {
        o = new Error("分类已不存在或新名称已被使用，请重新打开模块核对。"), n.abort();
        return;
      }
      l.delete(a), l.add({ ...D, name: e });
      const h = c.index("group").openCursor(IDBKeyRange.only(a));
      h.onsuccess = () => {
        const I = h.result;
        I && (I.update({ ...I.value, group: e }), I.continue());
      };
    };
    d.onsuccess = f.onsuccess = m, n.oncomplete = () => {
      ue(t), i();
    }, n.onerror = n.onabort = () => s(o || n.error || new Error("分类重命名未完成"));
  });
}
async function wr(a, e = "external") {
  const t = await H();
  return new Promise((r, i) => {
    const s = t.transaction("groups", "readwrite"), n = s.objectStore("groups");
    let l;
    const c = n.getAll();
    c.onsuccess = () => {
      const d = c.result, f = /* @__PURE__ */ new Set(["默认", ...d.map((o) => o.name)]);
      if (a.length !== f.size || new Set(a).size !== f.size || a.some((o) => !f.has(o))) {
        l = new Error("分类列表已变化，请重新打开模块后再排序。"), s.abort();
        return;
      }
      a.forEach((o, b) => n.put({ ...d.find((m) => m.name === o) || { createdAt: Date.now() }, name: o, order: b }));
    }, s.oncomplete = () => {
      ue(e), r();
    }, s.onerror = s.onabort = () => i(l || s.error || new Error("排序保存未完成"));
  });
}
async function Ve(a, e, t = "默认", r = "external") {
  const i = await H(), s = `stk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, n = a.type || "image/png", l = a.size, c = {
    id: s,
    name: e || `表情_${Date.now().toString().slice(-4)}`,
    group: t || "默认",
    mimeType: n,
    blob: a,
    size: l,
    createdAt: Date.now()
  };
  return new Promise((d, f) => {
    const o = i.transaction("stickers", "readwrite");
    o.objectStore("stickers").put(c), o.oncomplete = () => {
      ue(r), d({
        id: c.id,
        name: c.name,
        group: c.group,
        mimeType: c.mimeType,
        size: c.size,
        sizeText: gt(c.size),
        createdAt: c.createdAt
      });
    }, o.onerror = () => f(o.error);
  });
}
async function br(a) {
  const e = await H();
  return new Promise((t, r) => {
    const i = e.transaction("stickers", "readonly"), s = i.objectStore("stickers").get(a);
    i.oncomplete = () => t(s.result), i.onerror = i.onabort = () => r(i.error || new Error("图片读取失败"));
  });
}
async function yr(a, e, t) {
  if (t <= 0) return [];
  const r = await H();
  return new Promise((i, s) => {
    const n = r.transaction("stickers", "readonly"), l = n.objectStore("stickers").index("createdAt").openCursor(null, "prev"), c = [];
    let d = Math.max(0, e);
    l.onsuccess = () => {
      const f = l.result;
      if (!f || c.length >= t) return;
      const o = f.value;
      (!a || o.group === a) && (d ? d-- : c.push(o)), c.length < t && f.continue();
    }, n.oncomplete = () => i(c), n.onerror = n.onabort = () => s(n.error || new Error("图片分页读取失败"));
  });
}
async function vr(a, e = "external") {
  const t = await H();
  return new Promise((r, i) => {
    const s = t.transaction("stickers", "readwrite");
    s.objectStore("stickers").delete(a), s.oncomplete = () => {
      ue(e), r();
    }, s.onerror = () => i(s.error);
  });
}
async function Pr() {
  const a = await H();
  return new Promise((e, t) => {
    const r = a.transaction("stickers", "readonly"), i = r.objectStore("stickers"), s = /* @__PURE__ */ Object.create(null), n = i.count(), l = i.index("group"), c = l.openKeyCursor(null, "nextunique");
    c.onsuccess = () => {
      const d = c.result;
      if (!d) return;
      const f = String(d.key), o = l.count(d.key);
      o.onsuccess = () => {
        s[f] = o.result;
      }, d.continue();
    }, r.oncomplete = () => e({ total: n.result, groupCounts: s }), r.onerror = r.onabort = () => t(r.error || new Error("图片统计读取失败"));
  });
}
const it = 25 * 1024 * 1024;
class wt {
  constructor(e = Re, t = () => !document.hidden, r = (s) => s(), i = 1 / 0) {
    this.board = e, this.canRead = t, this.mutation = r, this.displayLimit = i, this.root = null, this.tree = null, this.sourceTree = null, this.editingFolders = !1, this.libraryIndex = null, this.ownerId = crypto.randomUUID(), this.repository = new or(this.ownerId), this.activePath = "", this.filterSubPath = "", this.expandedPaths = /* @__PURE__ */ new Set(), this.loading = !1, this.deletingImage = !1, this.scanOmissions = 0, this.previews = new Gt(), this.initialized = !1, this.disposed = !1, this.readVersion = 0, this.libraryReads = new qt(), this.thumbnailVersion = 0, this.readWorkers = /* @__PURE__ */ new Set(), this.isUsingIndexedDb = !1, this.isBoardPaging = !0, this.currentPage = 1, this.pageSize = 12, this.totalPages = 1, this.toastTimer = 0;
  }
  beginLibraryRead(e) {
    return this.libraryReads.begin({
      timeoutMs: 6e4,
      isCurrent: () => !this.disposed && this.canRead() && e === this.readVersion,
      onStop: (t) => {
        this.loading = !1, this.previews.cancelPending(), this.board.updateState({ loading: !1 }), t === "timeout" && !this.disposed && this.canRead() && this.toast("图库读取超过60秒，已停止等待；请重读。原文件和已提交索引不会回滚。", !0);
      }
    });
  }
  pauseReads() {
    this.readVersion++, this.thumbnailVersion++, this.libraryReads.cancel(), this.previews.cancelPending();
    for (const e of this.readWorkers) e.abort();
    this.readWorkers.clear(), this.loading = !1, this.board.updateState({ loading: !1 });
  }
  dispose() {
    this.disposed = !0, this.pauseReads(), this.unsubscribeAction?.(), this.unsubscribeAction = void 0, this.storageListener && typeof chrome < "u" && chrome.storage?.onChanged?.removeListener(this.storageListener), this.storageListener = void 0, clearTimeout(this.toastTimer), this.onToast = void 0, this.clearBlobUrlCache(), this.tree = null, this.sourceTree = null, this.root = null, this.libraryIndex = null, this.board.reset();
  }
  get activeFolderPath() {
    return this.activePath;
  }
  getDirectoryTree() {
    return this.tree;
  }
  getCachedFileUrl(e) {
    return this.previews.get(e);
  }
  formatSize(e) {
    const t = Number(e || 0);
    return t < 1024 ? `${t} B` : t < 1024 * 1024 ? `${Math.round(t / 1024)} KB` : `${(t / 1024 / 1024).toFixed(1)} MB`;
  }
  toast(e, t = !1) {
    if (this.disposed) return;
    if (this.onToast) {
      this.onToast(e, t);
      return;
    }
    const r = document.getElementById("sticker-toast");
    if (!r) {
      t && console.warn(`[StickersService] ${e}`);
      return;
    }
    window.clearTimeout(this.toastTimer), r.textContent = e, r.classList.toggle("bad", t), r.hidden = !1, this.toastTimer = window.setTimeout(() => {
      r.hidden = !0;
    }, 3200);
  }
  clearBlobUrlCache() {
    this.previews.clear();
  }
  openHandleDb() {
    return this.repository.open();
  }
  readSavedRoot() {
    return this.repository.readRoot();
  }
  saveRootHandle(e) {
    return this.repository.saveRoot(e);
  }
  hasPermission(e) {
    return ar(e);
  }
  async usableRoot() {
    const e = this.readVersion, t = await this.readSavedRoot();
    return this.disposed || e !== this.readVersion ? null : (this.root = t, t && await this.hasPermission(t) ? t : null);
  }
  async chooseRootFolder() {
    if (typeof window.showDirectoryPicker != "function")
      throw new Error("当前浏览器不支持文件夹授权，请使用最新版 Edge / Chrome");
    const e = await window.showDirectoryPicker({
      id: "logicweaver-stickers",
      mode: "read",
      startIn: "pictures"
    });
    this.clearBlobUrlCache(), await this.saveRootHandle(e), this.root = e;
    let t = e.name;
    typeof chrome < "u" && chrome?.storage?.local && (await chrome.storage.local.get([ge]), t = e.name, await chrome.storage.local.set({
      [ce]: e.name,
      [ge]: t
    })), this.toast(`已关联本地文件夹「${t}」`), await this.loadLibrary();
  }
  async authorizeOrChooseRoot() {
    if (this.root && !await this.hasPermission(this.root))
      try {
        if (await this.root.requestPermission({ mode: "read" }) === "granted") {
          this.toast(`已恢复「${this.root.name}」读取授权`), await this.loadLibrary(this.activePath);
          return;
        }
      } catch {
      }
    await this.chooseRootFolder();
  }
  supportedFileName(e) {
    return ut(e);
  }
  validPackName(e) {
    const t = String(e || "").trim();
    return !t || t.length > 50 || /[<>:"/\\|?*\u0000-\u001f]/.test(t) || /[. ]$/.test(t) || t === "." || t === ".." || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(t) ? "" : t;
  }
  /**
   * 递归遍历多层子文件夹并并发解析文件属性
   */
  async scanDirectoryTree(e, t = "", r = 0, i) {
    const s = await hr(e, t, r, i);
    return this.scanOmissions = s.omissions, s.tree;
  }
  findNodeByPath(e, t) {
    return ft(e, t);
  }
  collectAllItems(e) {
    return mt(e);
  }
  countTotalFolders(e) {
    return pt(e);
  }
  async loadLibrary(e = "") {
    if (this.disposed || !this.canRead()) return;
    this.pauseReads();
    const t = this.beginLibraryRead(this.readVersion);
    if (!t.current()) return;
    this.loading = !0, this.libraryIndex = null, this.tree = null, this.sourceTree = null, this.clearBlobUrlCache(), this.board.updateState({ loading: !0, items: [], libraryImageCount: null, needsReadPermission: !1 });
    const r = t.current;
    try {
      const i = await t.wait(() => typeof chrome < "u" && chrome?.storage?.local ? chrome.storage.local.get([ce, ge, Ue, Ee]) : Promise.resolve({}));
      if (!r()) return;
      const s = await t.wait(() => this.readSavedRoot());
      if (!r()) return;
      this.root = s, this.board.updateState({
        storageKind: s || i[ce] ? "directory" : null,
        rootName: s?.name || String(i[ce] || "")
      });
      const n = s ? await t.wait(() => this.hasPermission(s)) : !1;
      if (!r()) return;
      if (s && !n || !s && i[ce]) {
        this.isUsingIndexedDb = !1, this.tree = null, this.libraryIndex = null, this.clearBlobUrlCache(), this.board.updateState({
          storageKind: "directory",
          hasFolder: !1,
          needsReadPermission: !0,
          libraryImageCount: null,
          items: [],
          folders: [],
          subFolders: [],
          folderPath: "图库目录需要重新授权",
          emptyText: "本地图库未获读取授权，请在设置 → 本地图库中授权；没有切换到内置库。"
        });
        return;
      }
      if (!s) {
        this.isUsingIndexedDb = !0, await this.loadIndexedDbLibrary(e || this.activePath || "");
        return;
      }
      this.isUsingIndexedDb = !1;
      const l = await t.wait(() => this.scanDirectoryTree(s, "", 0, t.signal));
      if (!r()) return;
      if (!l) throw new Error("图库目录无法扫描");
      const c = await t.wait(() => this.repository.load(s, l, t.signal));
      if (!r()) return;
      this.clearBlobUrlCache(), this.libraryIndex = c, this.sourceTree = l;
      const d = tt(c, l);
      this.tree = d, Array.isArray(i[Ee]) && (this.expandedPaths = new Set(i[Ee])), this.expandedPaths.size === 0 && d && this.expandedPaths.add("");
      let f = e || this.activePath || i[Ue] || "";
      for (; f && !this.findNodeByPath(d, f); )
        f = f.includes("/") ? f.slice(0, f.lastIndexOf("/")) : "";
      this.activePath = f, this.filterSubPath = "", this.currentPage = 1;
      const o = i[ge] || s?.name || "", b = this.countTotalFolders(d);
      this.board.updateState({
        storageKind: "directory",
        hasFolder: !!s,
        folderPath: s && d ? `已挂载本地目录：${o}（${b} 个虚拟分类 · ${d.totalCount} 张图片）` : o ? `已配置路径「${o}」，请显式授权访问` : "尚未选择本地文件夹",
        folderSummary: `${b} 个虚拟分类 · ${d?.totalCount || 0} 张图片`
      }), this.renderTree(), this.renderItems(), this.scanOmissions && this.toast(`有 ${this.scanOmissions} 个文件或过深目录未能读取，扫描限6层；原文件与旧索引保留。`, !0);
    } catch {
      r() && this.toast("目录读取失败，请重载表情包模块后重试；若仍失败，请检查浏览器目录访问授权。", !0);
    } finally {
      t.finish() && (this.loading = !1, this.board.updateState({ loading: !1 }));
    }
  }
  renderTree() {
    this.syncStickerTreeToVue();
  }
  syncStickerTreeToVue() {
    if (!this.tree) {
      this.board.updateState({
        hasFolder: !1,
        libraryImageCount: null,
        folderSummary: "0 个分类",
        folders: []
      });
      return;
    }
    const e = [];
    e.push({
      name: `全部 / 根目录 (${this.tree.name})`,
      path: "",
      depth: 0,
      itemCount: this.tree.totalCount || 0,
      subDirs: this.tree.subDirs || [],
      isExpanded: !0
    });
    const t = (r, i) => {
      r.forEach((s) => {
        const n = this.expandedPaths.has(s.path);
        e.push({
          name: s.name,
          path: s.path,
          depth: i,
          itemCount: s.totalCount || (s.directItems ? s.directItems.length : 0),
          subDirs: s.subDirs || [],
          isExpanded: n
        }), s.subDirs?.length > 0 && t(s.subDirs, i + 1);
      });
    };
    t(this.tree.subDirs, 1), this.board.updateState({
      hasFolder: !0,
      libraryImageCount: this.tree.totalCount,
      folderSummary: `${Math.max(0, e.length - 1)} 个分类 · ${this.tree.totalCount} 张图片`,
      activePath: this.activePath,
      folders: e
    });
  }
  renderItems() {
    if (this.disposed || !this.canRead()) return;
    if (!this.tree) {
      this.syncStickerItemsToVue([], null);
      return;
    }
    const e = this.findNodeByPath(this.tree, this.activePath) || this.tree;
    let t = e?.path === "" ? this.collectAllItems(e) : e?.directItems || [];
    e && t.length === 0 && (e.totalCount || 0) > 0 && (t = this.collectAllItems(e)), this.syncStickerItemsToVue(t, e);
  }
  syncStickerItemsToVue(e = [], t = null) {
    if (!t) {
      this.board.updateState({
        displayTitle: "请选择文件夹",
        breadcrumb: "",
        totalCountText: "0 张",
        subnavPills: [],
        items: [],
        hasMore: !1,
        emptyText: this.root ? "未找到该分类，请在左侧重新选择" : "图片库尚未就绪，请重新加载页面或重载表情包模块后重试"
      });
      return;
    }
    const r = t.path ? t.name : "全部 / 根目录", i = t.path ? `(${t.path.replace(/\//g, " > ")})` : "", s = `明确导入才写入原图库，并归入「${r}」虚拟分类`, n = e.length;
    let l = 1;
    if (this.isBoardPaging) {
      l = Math.max(1, Math.ceil(n / this.pageSize)), this.currentPage > l && (this.currentPage = l), this.currentPage < 1 && (this.currentPage = 1);
      const h = (this.currentPage - 1) * this.pageSize;
      e = e.slice(h, h + this.pageSize);
    } else
      e = e.slice(0, this.displayLimit);
    this.totalPages = l;
    const c = this.isBoardPaging ? n > this.pageSize ? `${n} 张 · 第 ${this.currentPage} / ${l} 页` : `${n} 张` : n > e.length ? `${n} 张 · 已显示 ${e.length} 张` : `${n} 张`;
    this.previews.retain(new Set(e.map((h) => h.relPath)));
    const d = [{ name: "根目录", path: "" }];
    let f = null;
    if (t.path) {
      const h = t.path.split("/");
      let I = "";
      h.forEach((w, A) => {
        I = I ? `${I}/${w}` : w, d.push({ name: w, path: I }), A === h.length - 2 && (f = I);
      }), h.length === 1 && (f = "");
    }
    const o = [];
    t.subDirs && t.subDirs.length > 0 && t.subDirs.forEach((h) => {
      o.push({
        name: h.name,
        path: h.path,
        count: h.totalCount || (h.directItems || []).length
      });
    });
    const b = [];
    t.subDirs && t.subDirs.length > 0 && (b.push({
      name: "当前文件夹",
      path: t.path,
      count: (t.directItems || []).length,
      isActive: this.filterSubPath === ""
    }), t.subDirs.forEach((h) => {
      b.push({
        name: h.name,
        path: h.path,
        count: (h.directItems || []).length,
        isActive: this.filterSubPath === h.path
      });
    }));
    const m = e.map((h) => {
      const I = this.previews.get(h.relPath);
      return {
        id: h.id || h.relPath || h.file,
        file: h.file,
        relPath: h.relPath,
        folderName: h.folderName && h.folderName !== t.name ? h.folderName : "",
        size: h.size || 0,
        sizeText: this.formatSize(h.size),
        url: I
      };
    });
    this.board.updateState({
      hasFolder: !!this.root,
      activePath: this.activePath,
      displayTitle: r,
      breadcrumb: i,
      breadcrumbs: d,
      parentPath: f,
      subFolders: o,
      dropPrompt: s,
      totalCountText: c,
      hasMore: this.isBoardPaging ? this.currentPage < l : n > e.length,
      currentPage: this.currentPage,
      pageSize: this.pageSize,
      totalPages: l,
      totalCount: n,
      subnavPills: b,
      items: m,
      emptyText: m.length || o.length ? "" : this.root ? "当前文件夹暂无图片 · 可直接拖入" : "图片库尚未就绪，请重新加载页面或重载表情包模块后重试"
    });
    const P = e.filter((h) => !this.previews.has(h.relPath)), D = ++this.thumbnailVersion;
    (async () => {
      for (let h = 0; h < P.length; h += 2) {
        if (this.disposed || !this.canRead() || D !== this.thumbnailVersion || (await Promise.all(P.slice(h, h + 2).map(async (I) => {
          try {
            const w = await this.previews.prepare(
              I.relPath,
              () => he(I.handle),
              () => !this.disposed && this.canRead() && D === this.thumbnailVersion
            );
            if (!w || this.disposed || !this.canRead() || D !== this.thumbnailVersion) return;
            const A = this.board.state.items.find((L) => L.id === (I.id || I.relPath || I.file));
            A && (A.url = w);
          } catch {
          }
        })), this.disposed || !this.canRead() || D !== this.thumbnailVersion)) return;
        this.board.updateState({ items: [...this.board.state.items] });
      }
    })();
  }
  /** Deletes only the confirmed disk image, never a category directory. */
  async deleteStickerFile(e, t = !1) {
    const r = this.collectAllItems(this.tree).filter((i) => i.relPath === e || !t && i.file === e);
    return r.length !== 1 || !r[0].id || !this.libraryIndex ? !1 : this.mutation(() => this.deleteDirectoryImage(r[0].id));
  }
  async deleteDirectoryImage(e) {
    if (this.deletingImage || Kt.isOpen) throw new Error("请先完成当前操作");
    const t = this.root, r = this.libraryIndex, i = this.readVersion, s = this.collectAllItems(this.tree).find((o) => o.id === e);
    if (!t || !r || !s || this.isUsingIndexedDb) throw new Error("图库已变化，请刷新后重试");
    const n = s.relPath, l = s.size, c = s.modified, d = () => !this.disposed && this.canRead() && this.root === t && this.libraryIndex?.id === r.id && this.readVersion === i;
    this.deletingImage = !0;
    let f = !1;
    try {
      if (!await Yt.confirm({
        title: "删除磁盘原图",
        danger: !0,
        confirmText: "永久删除原图",
        message: `将真正删除图库中的「${n}」。通常不进入系统回收站，无法通过分类索引备份或“恢复显示”找回。其他分类操作不会删除原图。确定删除这一张图片？`
      })) return !1;
      if (!d()) throw new Error("图库或页面状态已变化，未删除原图");
      if (!await this.ensureHandlePermission(t)) throw new Error("未获得写入权限，未删除原图");
      if (!d()) throw new Error("图库或页面状态已变化，未删除原图");
      const o = await this.readSavedRoot();
      return await dr(t, o, { relPath: n, size: l, modified: c, handle: s.handle }, d), f = !0, await this.repository.forgetDeletedImage(t, r.id, e), this.toast("已删除磁盘原图，分类索引备份不能恢复此文件"), !0;
    } catch (o) {
      throw f ? new Error("磁盘原图已删除，但索引清理未确认；请刷新图库核对，不要重复删除") : new Error(o?.message || "删除未确认，请刷新核对；未自动重试");
    } finally {
      if (this.deletingImage = !1, f) {
        try {
          await chrome.storage.local.set({ [Ce]: `${this.ownerId}:${crypto.randomUUID()}` });
        } catch {
        }
        !this.disposed && this.canRead() && await this.loadLibrary();
      }
    }
  }
  async copyBlob(e, t) {
    if (this.disposed || !this.canRead() || t !== this.readVersion) return !1;
    if (e.type !== "image/png") {
      const r = await createImageBitmap(e);
      try {
        const i = document.createElement("canvas");
        i.width = r.width, i.height = r.height, i.getContext("2d")?.drawImage(r, 0, 0), e = await new Promise((s, n) => i.toBlob((l) => l ? s(l) : n(new Error("图片转换失败")), "image/png"));
      } finally {
        r.close();
      }
    }
    return this.disposed || !this.canRead() || t !== this.readVersion ? !1 : (await navigator.clipboard.write([new ClipboardItem({ "image/png": e })]), !this.disposed && this.canRead() && t === this.readVersion);
  }
  async copySticker(e) {
    const t = this.readVersion;
    try {
      const r = await he(e);
      return this.disposed || !this.canRead() || t !== this.readVersion ? !1 : await this.copyBlob(r, t);
    } catch {
      return !this.disposed && this.canRead() && t === this.readVersion && this.toast("复制失败，请检查图片和剪贴板权限。", !0), !1;
    }
  }
  async copyStickerFromUrl(e) {
    const t = this.readVersion, r = new AbortController();
    this.readWorkers.add(r);
    try {
      const i = await fetch(e, { signal: AbortSignal.any([r.signal, AbortSignal.timeout(15e3)]), credentials: "omit", redirect: "error" });
      if (!i.ok) throw new Error("图片读取失败");
      return await this.copyBlob(await i.blob(), t);
    } catch {
      return !this.disposed && this.canRead() && t === this.readVersion && this.toast("图片读取或复制失败。", !0), !1;
    } finally {
      this.readWorkers.delete(r);
    }
  }
  async readItemBlob(e) {
    const t = this.readVersion;
    let r;
    if (this.isUsingIndexedDb) r = (await br(e.id))?.blob;
    else {
      const i = this.collectAllItems(this.tree).find((s) => s.id === e.id);
      i && (r = await he(i.handle));
    }
    if (!r || !r.size || r.size > it || this.disposed || !this.canRead() || t !== this.readVersion) throw new Error("图片已变化或目录不可读，请刷新图库");
    return r;
  }
  async copyItem(e) {
    const t = this.readVersion;
    try {
      return await this.copyBlob(await this.readItemBlob(e), t);
    } catch {
      return this.toast("原图读取或复制失败，请检查目录与剪贴板权限。", !0), !1;
    }
  }
  enableBoardPaging() {
    this.isBoardPaging = !0, this.displayLimit = 12, this.currentPage = 1;
  }
  prevPage() {
    this.currentPage > 1 && (this.currentPage--, this.isUsingIndexedDb ? this.loadIndexedDbLibrary(this.activePath) : this.renderItems());
  }
  nextPage() {
    this.currentPage < this.totalPages && (this.currentPage++, this.isUsingIndexedDb ? this.loadIndexedDbLibrary(this.activePath) : this.renderItems());
  }
  goToPage(e) {
    const t = Math.max(1, Math.min(e, this.totalPages));
    t !== this.currentPage && (this.currentPage = t, this.isUsingIndexedDb ? this.loadIndexedDbLibrary(this.activePath) : this.renderItems());
  }
  showMore() {
    this.nextPage();
  }
  async saveBlobToDir(e, t, r) {
    const i = this.libraryIndex;
    if (!i || !await i.root.isSameEntry(e)) throw new Error("图库索引尚未就绪或目录已切换，未写入原图");
    if (i.images.length >= 2e4) throw new Error("图库索引达到两万条，未写入新文件，请先分库管理");
    const s = ke(i, this.activePath);
    try {
      if (!await this.ensureHandlePermission(e)) throw new Error("未获得用户授予的写入权限");
      const [n, l] = await this.detectImage(t), { fileName: c, handle: d } = await cr(
        e,
        t,
        n,
        l,
        () => this.libraryIndex?.id === i.id
      );
      if (i && await i.root.isSameEntry(e)) {
        const f = await he(d), o = ee(i);
        o.images.push({
          id: `image_${crypto.randomUUID()}`,
          path: c,
          name: c,
          size: f.size,
          modified: f.lastModified,
          groupId: s,
          hidden: !1,
          handle: d
        }), await this.commitIndex(o);
      }
      this.toast(`已保存图片到原图库并加入「${r}」分类`);
    } catch (n) {
      throw this.toast("图片保存失败，可能已有部分文件完成，请核对后再操作。", !0), n;
    }
  }
  async saveFilesToDir(e, t, r) {
    if (t.length > 50) throw new Error("一次最多导入50张，请分批选择");
    for (const i of [...t])
      await this.saveBlobToDir(e, i, r);
    await this.loadLibrary(this.activePath);
  }
  async saveUrlToDir(e, t, r) {
    try {
      if (!await this.ensureHandlePermission(e)) throw new Error("未获得图库写入授权");
      if (String(t).startsWith("data:image/")) {
        await this.saveBlobToDir(e, await (await fetch(t)).blob(), r), await this.loadLibrary(this.activePath);
        return;
      }
      const i = this.assertPublicHttps(t);
      this.toast("正在读取图片…");
      const s = await fetch(i, { credentials: "omit", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15e3) });
      if (!s.ok) throw new Error(`图片请求失败（HTTP ${s.status}）`);
      await this.saveBlobToDir(e, await s.blob(), r), await this.loadLibrary(this.activePath);
    } catch (i) {
      throw this.toast("图片读取或保存失败，未自动重试。", !0), i;
    }
  }
  getActiveTargetHandle() {
    if (!this.tree) return null;
    if (this.filterSubPath) {
      const t = this.findNodeByPath(this.tree, this.filterSubPath);
      if (t) return { handle: t.handle, name: t.name };
    }
    const e = this.findNodeByPath(this.tree, this.activePath);
    return e ? { handle: e.handle, name: e.name } : this.root ? { handle: this.root, name: this.tree.name } : null;
  }
  ensureHandlePermission(e) {
    return lr(e);
  }
  async getFavoritesDirectoryHandle() {
    if (this.root || (this.root = await this.readSavedRoot()), !this.root) return null;
    try {
      return this.root;
    } catch {
      return this.root;
    }
  }
  extractImageUrlFromTransfer(e) {
    const t = e.getData("text/html") || "", r = (e.getData("text/uri-list") || e.getData("text/plain") || "").trim(), i = t + `
` + r, s = i.match(/(?:https?:)?\/\/[^\s"'()<>&;]+\.gif(?:@[^\s"'()<>&;]*)?/i);
    if (s) {
      let d = s[0];
      return d.startsWith("//") && (d = "https:" + d), d.replace(/@[^/?#]+$/i, "");
    }
    if (t)
      try {
        const d = new DOMParser().parseFromString(t, "text/html"), f = d.querySelector("img[src], img[data-src]");
        if (f) {
          let m = f.getAttribute("src") || f.getAttribute("data-src") || "";
          if (m)
            return m.startsWith("//") && (m = "https:" + m), m.includes("hdslb.com/bfs/") ? m.replace(/@[^/?#]+$/i, "") : m;
        }
        const o = d.querySelector("source:not([type*='avif'])[srcset]");
        if (o) {
          let P = (o.getAttribute("srcset") || "").split(",")[0].trim().split(" ")[0];
          return P.startsWith("//") && (P = "https:" + P), P.includes("hdslb.com/bfs/") ? P.replace(/@[^/?#]+$/i, "") : P;
        }
        const b = d.querySelector("[style*='background-image'], [style*='url']");
        if (b) {
          const P = (b.getAttribute("style") || "").match(/url\(["']?([^"')]+)["']?\)/i);
          if (P) {
            let D = P[1];
            return D.startsWith("//") && (D = "https:" + D), D.includes("hdslb.com/bfs/") ? D.replace(/@[^/?#]+$/i, "") : D;
          }
        }
      } catch {
      }
    const n = i.match(/(?:https?:)?\/\/[a-zA-Z0-9.-]*hdslb\.com\/bfs\/[^\s"'()<>&;]+/i);
    if (n) {
      let d = n[0];
      return d.startsWith("//") && (d = "https:" + d), d.replace(/@[^/?#]+$/i, "");
    }
    const l = i.match(/(?:https?:)?\/\/[^\s"'()<>&;]+\.(?:png|jpe?g|gif|webp|bmp)(?:@[^\s"'()<>&;]*)?/i);
    if (l) {
      let d = l[0];
      return d.startsWith("//") && (d = "https:" + d), d.replace(/@[^/?#]+$/i, "");
    }
    if (/^https?:\/\/[^\s]+$/i.test(r))
      return r.includes("hdslb.com/bfs/") ? r.replace(/@[^/?#]+$/i, "") : r;
    const c = i.match(/data:image\/[a-zA-Z0-9+.-]+;base64,[a-zA-Z0-9+/=]+/i);
    return c ? c[0] : null;
  }
  /**
   * 通过后台创建图片下载，保存到浏览器下载目录的「新标签页/收藏夹」。
   * 返回成功仅表示下载请求已创建，不保证文件已经下载完成。
   */
  async saveImageToDiskSafe(e) {
    let t = e.dataUrl;
    if (!t && e.file ? t = await new Promise((r, i) => {
      const s = new FileReader();
      s.onload = () => r(String(s.result || "")), s.onerror = () => i(s.error || new Error("读取图片文件失败")), s.readAsDataURL(e.file);
    }) : !t && e.blob && (t = await new Promise((r, i) => {
      const s = new FileReader();
      s.onload = () => r(String(s.result || "")), s.onerror = () => i(s.error || new Error("读取图片数据失败")), s.readAsDataURL(e.blob);
    })), typeof chrome < "u" && chrome?.runtime?.sendMessage)
      try {
        const r = await Wt({
          type: "saveToFavorites",
          url: e.url,
          dataUrl: t
        }, { throwOnError: !0 });
        return { ok: !!r?.ok, error: r?.error };
      } catch (r) {
        return console.warn("[saveImageToDiskSafe] 写入异常:", r), { ok: !1, error: r?.message };
      }
    return { ok: !1, error: "环境不支持" };
  }
  async saveImageToFavoritesAny(e) {
    if ((!this.tree || !this.libraryIndex) && await this.loadLibrary(this.activePath), !this.isUsingIndexedDb && (!this.root || !this.libraryIndex || !this.tree)) return { ok: !1, error: "请先在设置中授权并读取本地图库；未写入图片或切换存储位置" };
    if (!this.isUsingIndexedDb && this.root && !await this.ensureHandlePermission(this.root)) return { ok: !1, error: "需要用户明确授予图库写入权限" };
    try {
      let t = e.blob || e.file;
      if (!t && (e.url || e.dataUrl)) {
        const r = e.dataUrl || this.assertPublicHttps(e.url), i = await fetch(r, { credentials: "omit", redirect: "error", signal: AbortSignal.timeout(15e3) });
        if (!i.ok) throw new Error("图片读取失败");
        t = await i.blob();
      }
      if (!t) throw new Error("未提供图片");
      return await this.detectImage(t), this.isUsingIndexedDb ? (await Ve(t, e.file?.name || "收藏图片", this.activePath || "默认", this.ownerId), await this.loadIndexedDbLibrary(this.activePath)) : (await this.saveBlobToDir(this.root, t, this.tree?.name || "本地图库"), await this.loadLibrary(this.activePath)), { ok: !0 };
    } catch {
      return { ok: !1, error: "图片读取或保存未确认，请核对图库；未自动重试或回退其他目录" };
    }
  }
  async handleDropToFavorites(e) {
    let t = 0;
    const r = this.extractImageUrlFromTransfer(e);
    if (r) {
      const i = await this.saveImageToFavoritesAny({ url: r });
      if (i.ok)
        t++;
      else
        throw new Error(i.error || "图片下载并写入磁盘失败，请重试");
    }
    if (t === 0 && e.files && e.files.length > 0)
      for (const i of [...e.files])
        (i.type.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i.test(i.name)) && (await this.saveImageToFavoritesAny({ file: i })).ok && t++;
    if (t === 0 && e.items && e.items.length > 0) {
      for (const i of [...e.items])
        if (i.kind === "file" && i.type.startsWith("image/")) {
          const s = i.getAsFile();
          s && (await this.saveImageToFavoritesAny({ file: s })).ok && t++;
        }
    }
    if (t > 0) {
      const i = `✓ 已成功存入当前图库 (${t} 张)`;
      return this.toast(i), { ok: !0, count: t, message: i };
    } else
      throw new Error("未能识别到有效图片内容，请直接从网页按住图片拖过来");
  }
  /**
   * 支持通过剪贴板 Ctrl+V 粘贴直接存入收藏夹
   */
  async handlePasteToFavorites(e) {
    return this.handleDropToFavorites(e);
  }
  async detectImage(e) {
    if (e.size <= 0 || e.size > it) throw new Error("图片大小须在 25MB 以内");
    const t = new Uint8Array(await e.slice(0, 16).arrayBuffer());
    let r = "";
    for (let i = 0; i < t.length; i++)
      r += String.fromCharCode(t[i]);
    if (t[0] === 137 && r.slice(1, 4) === "PNG") return ["png", "image/png"];
    if (t[0] === 255 && t[1] === 216 && t[2] === 255) return ["jpg", "image/jpeg"];
    if (r.startsWith("GIF87a") || r.startsWith("GIF89a")) return ["gif", "image/gif"];
    if (r.startsWith("RIFF") && r.slice(8, 12) === "WEBP") return ["webp", "image/webp"];
    if (r.startsWith("BM")) return ["bmp", "image/bmp"];
    throw new Error("文件不是受支持的 PNG/JPEG/GIF/WebP/BMP 图片");
  }
  assertPublicHttps(e) {
    const t = new URL(e);
    if (t.protocol !== "https:" || t.username || t.password) throw new Error("只支持不带账号密码的 HTTPS 图片链接");
    const r = t.hostname.toLowerCase();
    if (r === "localhost" || r === "0.0.0.0" || r === "::1" || /^127\./.test(r) || /^10\./.test(r) || /^192\.168\./.test(r) || /^169\.254\./.test(r) || /^172\.(1[6-9]|2\d|3[01])\./.test(r))
      throw new Error("不允许访问本机或内网地址");
    return t.href;
  }
  droppedUrl(e) {
    const t = String(e.getData("text/uri-list") || "").split(/\r?\n/).find((s) => s && !s.startsWith("#"));
    if (t) return t;
    const r = e.getData("text/html");
    if (r) {
      const s = new DOMParser().parseFromString(r, "text/html").querySelector("img")?.src;
      if (s) return s;
    }
    const i = String(e.getData("text/plain") || "").trim();
    return /^https:\/\//i.test(i) || i.startsWith("data:image/") ? i : "";
  }
  attachBoard() {
    return this.unsubscribeAction || (this.unsubscribeAction = this.board.onAction((e, t) => {
      const r = async () => {
        if (e === "choose-folder")
          await this.authorizeOrChooseRoot();
        else if (e === "load-more")
          this.showMore();
        else if (e === "prev-page")
          this.prevPage();
        else if (e === "next-page")
          this.nextPage();
        else if (e === "go-page")
          this.goToPage(Number(t) || 1);
        else if (e === "refresh")
          this.loadLibrary(this.activePath);
        else if (e === "rename-folder" || e === "delete-folder" || e === "reorder-folders")
          await this.editFolder(e, t);
        else if (e === "create-folder") {
          if (this.isUsingIndexedDb) {
            const c = String(t || "").trim();
            if (!this.validPackName(c) || c === "全部") throw new Error("分类名称无效，不能使用保留名称“全部”。");
            if ((await Oe()).includes(c)) throw new Error("已有同名分类");
            await mr(c, this.ownerId), this.toast(`已创建分类「${c}」`), await this.loadIndexedDbLibrary(c);
            return;
          }
          const i = this.validPackName(t);
          if (!i || i === "全部") throw new Error("分类名称无效");
          if (!this.libraryIndex) throw new Error("请先授权并读取图库");
          const s = rr(this.libraryIndex, this.activePath, i), n = s.groups[s.groups.length - 1], l = this.activePath ? `${this.activePath}/${n.id}` : n.id;
          await this.commitIndex(s, l);
        } else if (e === "select-folder" || e === "select-pill") {
          if (this.currentPage = 1, this.isUsingIndexedDb) {
            const s = String(t ?? "");
            await this.loadIndexedDbLibrary(s);
            return;
          }
          const i = String(t || "");
          typeof chrome < "u" && chrome?.storage?.local && await chrome.storage.local.set({ [Ue]: i }), Number.isFinite(this.displayLimit) && (this.displayLimit = 12), this.activePath = i, this.filterSubPath = "", this.renderTree(), this.renderItems();
        } else if (e === "toggle-expand") {
          const i = String(t || ""), s = new Set(this.expandedPaths);
          s.has(i) ? s.delete(i) : s.add(i), typeof chrome < "u" && chrome?.storage?.local && await chrome.storage.local.set({ [Ee]: [...s] }), this.expandedPaths = s, this.renderTree();
        } else if (e === "pick-files")
          document.getElementById("sticker-file-input")?.click();
        else if (e === "copy-item")
          t && await this.copyItem(t);
        else if (e === "assign-item") {
          const i = t?.item;
          if (!this.libraryIndex || !i?.id || this.isUsingIndexedDb) throw new Error("该操作需要已授权的本地图库");
          await this.commitIndex(sr(this.libraryIndex, i.id, String(t?.path || "")));
        } else if (e === "delete-item") {
          const i = t;
          if (this.isUsingIndexedDb) {
            i?.id && (await vr(i.id, this.ownerId), this.previews.delete(i.id), this.toast("已删除表情"), await this.loadIndexedDbLibrary(this.activePath));
            return;
          }
          if (!this.libraryIndex || !i?.id) throw new Error("图库索引尚未就绪");
          await this.deleteDirectoryImage(i.id);
        }
      };
      return ["refresh", "load-more", "prev-page", "next-page", "go-page", "copy-item", "pick-files"].includes(e) ? r() : this.mutation(r);
    })), () => {
      this.unsubscribeAction?.(), this.unsubscribeAction = void 0;
    };
  }
  init() {
    this.initialized || this.disposed || (this.initialized = !0, this.storageListener = (e, t) => {
      if (t !== "local") return;
      const r = e[Ce]?.newValue;
      typeof r == "string" && r.startsWith(`${this.ownerId}:`) || (ce in e || ge in e || at in e || Ce in e) && (this.pauseReads(), this.clearBlobUrlCache(), this.root = null, this.tree = null, this.board.updateState({ hasFolder: !1, rootName: "", libraryImageCount: null, needsReadPermission: !1, items: [], folders: [], folderPath: "目录配置已变更，旧列表已失效" }), this.canRead() && this.loadLibrary(this.activePath));
    }, typeof chrome < "u" && chrome.storage?.onChanged?.addListener(this.storageListener), this.loadLibrary());
  }
  activate() {
    if (!(this.disposed || !this.canRead())) {
      if (!this.tree) {
        this.loadLibrary(this.activePath);
        return;
      }
      if (this.isUsingIndexedDb) {
        this.loadIndexedDbLibrary(this.activePath);
        return;
      }
      this.renderTree(), this.renderItems();
    }
  }
  async loadIndexedDbLibrary(e = "") {
    if (this.disposed || !this.canRead()) return;
    const t = this.beginLibraryRead(++this.readVersion), r = t.current;
    if (r()) {
      this.loading = !0, this.previews.cancelPending(), this.board.updateState({ loading: !0 });
      try {
        const i = await t.wait(() => Oe());
        if (!r()) return;
        const s = await t.wait(() => Pr());
        if (!r()) return;
        const n = i.includes(e) ? e : "";
        this.activePath = n;
        const l = i.map((h) => ({
          name: h,
          path: h,
          depth: 0,
          itemCount: s.groupCounts[h] || 0,
          subDirs: [],
          isExpanded: !1
        })), c = n ? s.groupCounts[n] || 0 : s.total, d = this.isBoardPaging ? this.pageSize : Math.min(this.displayLimit, 120);
        this.currentPage = Math.max(1, Math.min(this.currentPage, Math.max(1, Math.ceil(c / this.pageSize))));
        const f = await t.wait(() => yr(n || void 0, this.isBoardPaging ? (this.currentPage - 1) * this.pageSize : 0, d));
        if (!r()) return;
        const o = c;
        let b = f, m = 1;
        this.isBoardPaging && (m = Math.max(1, Math.ceil(o / this.pageSize)), this.currentPage > m && (this.currentPage = m), this.currentPage < 1 && (this.currentPage = 1)), this.totalPages = m, this.previews.retain(new Set(b.map((h) => h.id)));
        const P = [];
        for (let h = 0; h < b.length; h += 2) {
          const I = await t.wait(() => Promise.all(b.slice(h, h + 2).map(async (w) => {
            let A = "";
            try {
              A = await this.previews.prepare(
                w.id,
                async () => w.blob,
                r
              );
            } catch {
            }
            return {
              id: w.id,
              file: w.name,
              relPath: `${w.group}/${w.name}`,
              folderName: w.group,
              size: w.size,
              sizeText: gt(w.size),
              url: A
            };
          })));
          if (!r()) return;
          P.push(...I.filter((w) => !!w));
        }
        if (!r()) return;
        const D = this.isBoardPaging ? o > this.pageSize ? `${o} 张 · 第 ${this.currentPage} / ${m} 页` : `${o} 张` : `${o} 张`;
        this.board.updateState({
          storageKind: "indexeddb",
          hasFolder: !0,
          rootName: "",
          libraryImageCount: s.total,
          needsReadPermission: !1,
          folderPath: "内置本地沙箱 (免文件夹授权)",
          folderSummary: `${i.length} 个分类 · ${s.total} 张表情`,
          activePath: n,
          displayTitle: n ? `分类：${n}` : "全部表情",
          breadcrumb: n,
          breadcrumbs: [{ name: "表情包库", path: "默认" }, { name: n, path: n }],
          parentPath: null,
          subFolders: l.map((h) => ({ name: h.name, path: h.path, count: h.itemCount })),
          dropPrompt: `拖入图片直接保存到「${n || "默认"}」分类`,
          totalCountText: D,
          folders: [{ name: "全部表情", path: "", depth: 0, itemCount: s.total, subDirs: [] }, ...l],
          subnavPills: [],
          items: P,
          emptyText: P.length === 0 ? "暂无表情包，可直接从网页或电脑拖入图片保存" : "",
          loading: !1,
          hasMore: this.isBoardPaging ? this.currentPage < m : !1,
          currentPage: this.currentPage,
          pageSize: this.pageSize,
          totalPages: m,
          totalCount: o
        });
      } catch {
        if (!r()) return;
        this.board.updateState({ loading: !1, emptyText: "读取表情包数据库失败" });
      } finally {
        t.finish() && (this.loading = !1, this.board.updateState({ loading: !1 }));
      }
    }
  }
  async commitIndex(e, t = this.activePath) {
    const r = await this.repository.save(e);
    this.disposed || this.libraryIndex?.id !== r.id || (this.libraryIndex = r, this.sourceTree && (this.tree = tt(r, this.sourceTree)), this.board.updateState({ folderSummary: `${r.groups.length} 个分类 · ${this.tree?.totalCount || 0} 张图片` }), this.activePath = t, this.currentPage = 1, this.clearBlobUrlCache(), this.canRead() && (this.renderTree(), this.renderItems()));
  }
  async revealHiddenImages() {
    if (!this.libraryIndex) throw new Error("请先读取本地图库");
    const e = ee(this.libraryIndex);
    e.images.forEach((t) => {
      t.hidden = !1;
    }), await this.commitIndex(e);
  }
  async exportIndexBackup() {
    if (this.libraryIndex) return rt(this.libraryIndex);
    const e = await this.readSavedRoot();
    if (!e) throw new Error("没有已关联的目录句柄，未猜测其他图库");
    const t = await this.repository.find(e);
    if (!t) throw new Error("此目录尚未建立分类索引，请先授权读取");
    return rt(t);
  }
  async restoreIndexBackup(e) {
    if (!this.libraryIndex) throw new Error("请先读取已授权的本地图库");
    if (!this.sourceTree) throw new Error("请先刷新图库再恢复索引");
    const t = new Set(this.collectAllItems(this.sourceTree).map((i) => i.id || "")), r = nr(this.libraryIndex, e, t);
    return await this.commitIndex(r.index, ""), { matched: r.matched, unmatched: r.unmatched };
  }
  /** Virtual classification edits never touch disk directories or originals. */
  async editFolder(e, t) {
    if (this.disposed || !this.canRead() || this.editingFolders || this.loading) throw new Error("目录正在读取或保存，请稍候再操作。");
    this.editingFolders = !0;
    const r = this.activePath;
    try {
      const i = String(t?.path || ""), s = e === "rename-folder" ? this.validPackName(t?.name) : "";
      if (e === "rename-folder" && !s) throw new Error("名称不能为空，最长50字，且不能包含路径或特殊字符。");
      if (this.isUsingIndexedDb) {
        if (e === "rename-folder" && s === "全部") throw new Error("“全部”为保留名称，请换一个分类名称。");
        if (e === "reorder-folders") {
          if (!Array.isArray(t?.paths) || t.parentPath !== "") throw new Error("只能调整同级分类顺序");
          await wr(t.paths, this.ownerId);
        } else {
          if (!i || i === "默认") throw new Error("全部表情和默认分类不能删除或重命名");
          if (!(await Oe()).includes(i)) throw new Error("分类已不存在，请重新打开模块核对。");
          e === "rename-folder" ? await gr(i, s, this.ownerId) : await pr(i, this.ownerId);
        }
        if (this.disposed) return;
        const d = e !== "reorder-folders" && r === i ? e === "rename-folder" ? s : "默认" : r;
        this.canRead() && await this.loadIndexedDbLibrary(d);
        return;
      }
      if (!this.libraryIndex) throw new Error("图库索引尚未读取，请重新打开模块。");
      const n = e === "rename-folder" ? { ...t, name: s } : t, l = ir(this.libraryIndex, e, n);
      let c = r;
      e === "delete-folder" && (r === i || r.startsWith(`${i}/`)) && (c = i.includes("/") ? i.slice(0, i.lastIndexOf("/")) : ""), await this.commitIndex(l, c);
    } finally {
      this.editingFolders = !1;
    }
  }
  async saveFilesToIndexedDb(e) {
    const t = this.activePath || "默认";
    if (!this.isUsingIndexedDb) throw new Error("已配置本地图库，未转存到内置库");
    if (e.length > 50) throw new Error("一次最多导入50张，请分批选择");
    for (const r of e)
      await this.detectImage(r), await Ve(r, r.name, t, this.ownerId);
    await this.loadIndexedDbLibrary(t);
  }
  async saveUrlToIndexedDb(e) {
    if (!this.isUsingIndexedDb) throw new Error("已配置本地图库，未转存到内置库");
    const t = await fetch(e.startsWith("data:image/") ? e : this.assertPublicHttps(e), { credentials: "omit", redirect: "error", signal: AbortSignal.timeout(15e3) });
    if (!t.ok) throw new Error("图片读取失败");
    const r = await t.blob();
    await this.detectImage(r);
    const i = this.activePath || "默认", s = r.type.split("/")[1] || "png", n = `web_${Date.now()}.${s}`;
    await Ve(r, n, i, this.ownerId), await this.loadIndexedDbLibrary(i);
  }
}
const kr = new wt(Re, () => !document.hidden, lt, 120), xr = ["data-folder-path", "aria-label", "aria-disabled", "onPointerdown", "onClick", "onKeydown", "onContextmenu"], Ir = { class: "folder-info" }, Sr = {
  key: 0,
  class: "folder-error",
  role: "alert"
}, Er = { class: "folder-info" }, Dr = { class: "menu-heading" }, _r = ["disabled"], Cr = ["disabled"], Tr = {
  key: 0,
  class: "menu-note"
}, $r = { class: "menu-heading" }, Ar = ["disabled"], Rr = {
  key: 0,
  class: "menu-note"
}, Lr = {
  key: 1,
  class: "menu-note"
}, Br = {
  key: 2,
  class: "folder-error",
  role: "alert"
}, Mr = { class: "menu-actions" }, Fr = ["disabled"], zr = ["disabled"], Ur = /* @__PURE__ */ st({
  __name: "StickerFolderCards",
  props: {
    folders: {},
    activePath: {},
    parentPath: {},
    active: { type: Boolean },
    busy: { type: Boolean },
    directoryBacked: { type: Boolean },
    canReorder: { type: Boolean },
    renameFolder: { type: Function },
    deleteFolder: { type: Function },
    reorderFolders: { type: Function }
  },
  emits: ["select"],
  setup(a, { emit: e }) {
    const t = a, r = e, i = z(null), s = z(null), n = de(() => s.value || t.folders), l = z(!1), c = z(""), d = ye({ visible: !1, x: 0, y: 0, folder: null, mode: "menu", name: "" }), f = z(null);
    function o() {
      l.value || (d.visible = !1, d.folder = null, c.value = "");
    }
    const { menuRef: b, style: m } = Vt({ visible: () => d.visible && t.active, anchor: () => d, dismiss: o }), P = de(() => !d.folder?.path || !t.directoryBacked && d.folder.path === "默认");
    function D(k, x) {
      !t.active || t.busy || l.value || (q(), Object.assign(d, { visible: !0, x: x.clientX, y: x.clientY, folder: { ...k }, mode: "menu", name: k.name }), c.value = "");
    }
    async function h() {
      d.mode = "rename", await Ft(), f.value?.focus(), f.value?.select();
    }
    async function I() {
      const k = d.folder;
      if (!(!k || P.value || l.value || t.busy || !t.active)) {
        l.value = !0, c.value = "";
        try {
          d.mode === "rename" ? await t.renameFolder(k.path, d.name.trim()) : d.mode === "delete" && await t.deleteFolder(k.path), d.visible = !1, d.folder = null;
        } catch (x) {
          c.value = x instanceof Error ? x.message : "操作未确认完成，请重新打开模块核对；未自动重试。";
        } finally {
          l.value = !1;
        }
      }
    }
    const w = ye({ visible: !1, path: "", x: 0, y: 0, width: 0, height: 0, offsetX: 0, offsetY: 0, name: "", count: 0 });
    let A = null, L = 0, K = 0, j = 0, te = 0, N = null, se = "";
    function re() {
      window.removeEventListener("pointermove", Y), window.removeEventListener("pointerup", fe), window.removeEventListener("pointercancel", me), window.removeEventListener("blur", q), window.removeEventListener("keydown", $, !0), cancelAnimationFrame(j), j = 0, A = null, N = null;
    }
    function q() {
      w.visible && (te = performance.now() + 300), re(), w.visible = !1, w.path = "", s.value = null;
    }
    function G(k, x) {
      if (x.button !== 0 || !t.canReorder || t.busy || l.value || !t.active) return;
      q(), o();
      const C = x.currentTarget, R = C.getBoundingClientRect();
      A = x.pointerId, L = x.clientX, K = x.clientY, se = t.parentPath, Object.assign(w, {
        path: k.path,
        x: x.clientX,
        y: x.clientY,
        width: R.width,
        height: R.height,
        offsetX: x.clientX - R.left,
        offsetY: x.clientY - R.top,
        name: k.name,
        count: k.count
      }), N = i.value?.closest(".sticker-packs") || null, window.addEventListener("pointermove", Y, { passive: !1 }), window.addEventListener("pointerup", fe), window.addEventListener("pointercancel", me), window.addEventListener("blur", q), window.addEventListener("keydown", $, !0);
    }
    function Y(k) {
      k.pointerId === A && (!w.visible && Math.hypot(k.clientX - L, k.clientY - K) < 6 || (k.preventDefault(), w.visible || (w.visible = !0, s.value = [...t.folders]), w.x = k.clientX, w.y = k.clientY, j || (j = requestAnimationFrame(ne))));
    }
    function ne() {
      if (j = 0, !w.visible || !N || !i.value) return;
      const k = N.getBoundingClientRect();
      if (w.x >= k.left - 24 && w.x <= k.right + 24) {
        w.y < k.top + 28 ? N.scrollTop -= 7 : w.y > k.bottom - 28 && (N.scrollTop += 7);
        const x = [...i.value.querySelectorAll("[data-folder-path]")], C = (s.value || t.folders).filter((T) => T.path !== w.path), R = i.value.getBoundingClientRect().top;
        let oe = 0;
        for (const T of C) {
          const U = x.find((X) => X.dataset.folderPath === T.path);
          U && w.y > R + U.offsetTop + U.offsetHeight / 2 && oe++;
        }
        const F = t.folders.find((T) => T.path === w.path);
        if (F) {
          const T = [...C];
          T.splice(oe, 0, F), T.some((U, X) => U.path !== s.value?.[X]?.path) && (s.value = T);
        }
      }
      j = requestAnimationFrame(ne);
    }
    async function fe(k) {
      if (k.pointerId !== A) return;
      if (!w.visible) {
        q();
        return;
      }
      const x = N?.getBoundingClientRect(), C = x && k.clientX >= x.left - 24 && k.clientX <= x.right + 24 && k.clientY >= x.top - 24 && k.clientY <= x.bottom + 24;
      w.x = k.clientX, w.y = k.clientY, cancelAnimationFrame(j), j = 0, C && ne();
      const R = (s.value || t.folders).map((F) => F.path), oe = R.some((F, T) => F !== t.folders[T]?.path);
      if (re(), w.visible = !1, te = performance.now() + 300, !C || !oe || !t.active || t.busy) {
        q();
        return;
      }
      l.value = !0, c.value = "";
      try {
        await t.reorderFolders(se, R);
      } catch (F) {
        c.value = F instanceof Error ? F.message : "排序保存未确认，请重新打开模块核对。";
      } finally {
        l.value = !1, s.value = null, w.path = "";
      }
    }
    function me(k) {
      k.pointerId === A && q();
    }
    function $(k) {
      k.key === "Escape" && A !== null && (k.preventDefault(), k.stopPropagation(), q());
    }
    function B(k) {
      performance.now() < te || l.value || t.busy || r("select", k);
    }
    return we(() => [t.active, t.parentPath, t.folders.map((k) => k.path).sort().join("\0")], () => {
      q(), l.value || o();
    }), nt(q), (k, x) => (S(), _(Q, null, [
      p("div", {
        ref_key: "listRef",
        ref: i,
        class: "sticker-folder-cards-wrap"
      }, [
        Lt(Mt, {
          tag: "div",
          name: "sticker-folder",
          class: "sticker-folder-cards"
        }, {
          default: Bt(() => [
            (S(!0), _(Q, null, De(n.value, (C) => (S(), _("div", {
              key: C.path,
              class: J(["sidebar-folder-card subfolder-card folder-card", { active: C.path === a.activePath, "is-dragging": w.visible && w.path === C.path, "can-sort": a.canReorder && !a.busy && !l.value }]),
              "data-folder-path": C.path,
              role: "button",
              tabindex: "0",
              "aria-label": C.name,
              "aria-disabled": a.busy || l.value,
              onPointerdown: (R) => G(C, R),
              onDragstart: x[0] || (x[0] = W(() => {
              }, ["prevent"])),
              onClick: (R) => B(C.path),
              onKeydown: [
                Ze(W((R) => B(C.path), ["prevent"]), ["enter"]),
                Ze(W((R) => B(C.path), ["prevent"]), ["space"])
              ],
              onContextmenu: W((R) => D(C, R), ["prevent", "stop"])
            }, [
              x[5] || (x[5] = p("span", {
                class: "folder-icon",
                "aria-hidden": "true"
              }, "📁", -1)),
              p("div", Ir, [
                p("strong", null, E(C.name), 1),
                p("small", null, E(C.count) + " 张图片", 1)
              ]),
              x[6] || (x[6] = p("span", {
                class: "folder-arrow",
                "aria-hidden": "true"
              }, "›", -1))
            ], 42, xr))), 128))
          ]),
          _: 1
        }),
        c.value && !d.visible ? (S(), _("p", Sr, E(c.value), 1)) : V("", !0)
      ], 512),
      (S(), _e(je, { to: "body" }, [
        w.visible ? (S(), _("div", {
          key: 0,
          class: "folder-drag-ghost",
          style: Te({ left: `${w.x - w.offsetX}px`, top: `${w.y - w.offsetY}px`, width: `${w.width}px`, height: `${w.height}px` }),
          "aria-hidden": "true"
        }, [
          x[7] || (x[7] = p("span", { class: "folder-icon" }, "📁", -1)),
          p("div", Er, [
            p("strong", null, E(w.name), 1),
            p("small", null, E(w.count) + " 张图片", 1)
          ])
        ], 4)) : V("", !0),
        d.visible && a.active ? (S(), _("div", {
          key: 1,
          ref_key: "menuRef",
          ref: b,
          class: "folder-context-menu",
          style: Te(y(m)),
          onPointerdown: x[3] || (x[3] = W(() => {
          }, ["stop"])),
          onClick: x[4] || (x[4] = W(() => {
          }, ["stop"]))
        }, [
          d.mode === "menu" ? (S(), _(Q, { key: 0 }, [
            p("strong", Dr, E(d.folder?.name), 1),
            p("button", {
              type: "button",
              disabled: P.value || a.busy || l.value,
              onClick: h
            }, "重命名", 8, _r),
            p("button", {
              type: "button",
              class: "danger",
              disabled: P.value || a.busy || l.value,
              onClick: x[1] || (x[1] = (C) => d.mode = "delete")
            }, "删除分类", 8, Cr),
            P.value ? (S(), _("small", Tr, "默认分类保留，用于接收未分类图片。")) : V("", !0)
          ], 64)) : (S(), _("form", {
            key: 1,
            onSubmit: W(I, ["prevent"])
          }, [
            p("strong", $r, E(d.mode === "rename" ? "重命名分类" : "删除分类"), 1),
            d.mode === "rename" ? (S(), _(Q, { key: 0 }, [
              be(p("input", {
                ref_key: "nameInput",
                ref: f,
                "onUpdate:modelValue": x[2] || (x[2] = (C) => d.name = C),
                maxlength: "50",
                "aria-label": "分类新名称",
                disabled: l.value,
                required: ""
              }, null, 8, Ar), [
                [ot, d.name]
              ]),
              a.directoryBacked ? (S(), _("small", Rr, "只修改虚拟分类名称，不改磁盘目录或原图。")) : V("", !0)
            ], 64)) : (S(), _("p", Lr, E(a.directoryBacked ? "移除该分类及子分类，索引中的图片归入上一级；磁盘原图和目录均不改动。" : "移除该分类，图片转入默认分类，不删除图片。"), 1)),
            c.value ? (S(), _("p", Br, E(c.value), 1)) : V("", !0),
            p("div", Mr, [
              p("button", {
                type: "button",
                disabled: l.value,
                onClick: o
              }, "取消", 8, Fr),
              p("button", {
                type: "submit",
                disabled: l.value || a.busy,
                class: J({ danger: d.mode === "delete" })
              }, E(l.value ? "保存中…" : "确认"), 11, zr)
            ])
          ], 32))
        ], 36)) : V("", !0)
      ]))
    ], 64));
  }
}), Or = /* @__PURE__ */ ct(Ur, [["__scopeId", "data-v-81bebd33"]]), Vr = { class: "vue-sticker-board-wrapper" }, jr = {
  class: "card wide utility-workspace-stickers",
  id: "card-stickers"
}, Nr = {
  key: 0,
  role: "alert",
  class: "bad"
}, qr = ["aria-label"], Wr = { class: "sticker-sidebar-top" }, Kr = { class: "sticker-sidebar-heading" }, Yr = { class: "sidebar-heading-title" }, Hr = ["placeholder"], Gr = ["title"], Xr = ["disabled"], Zr = {
  class: "subfolder-card-icon",
  "aria-hidden": "true"
}, Jr = { class: "subfolder-card-info" }, Qr = { class: "subfolder-card-name" }, ei = { class: "subfolder-card-count" }, ti = {
  class: "subfolder-card-arrow",
  "aria-hidden": "true"
}, ri = {
  key: 0,
  class: "sticker-empty"
}, ii = { class: "sticker-library" }, si = { class: "sticker-library-header" }, ni = { class: "library-title-group" }, oi = { id: "sticker-library-title" }, ai = { id: "sticker-library-count" }, li = {
  id: "sticker-items",
  class: "sticker-grid"
}, ci = {
  key: 0,
  class: "sticker-empty"
}, di = {
  key: 1,
  class: "sticker-empty"
}, hi = {
  key: 2,
  class: "sticker-empty"
}, ui = ["onClick", "onContextmenu"], fi = ["src", "alt"], mi = {
  key: 1,
  class: "sticker-badge-tag"
}, pi = {
  key: 2,
  class: "sticker-copied-pill"
}, gi = ["onClick"], wi = {
  key: 0,
  class: "sticker-pagination",
  "aria-label": "表情包翻页导航"
}, bi = { class: "sticker-page-left" }, yi = { class: "sticker-page-summary" }, vi = { class: "sticker-page-badge" }, Pi = { class: "sticker-page-controls" }, ki = ["disabled"], xi = { class: "sticker-page-numbers" }, Ii = {
  key: 0,
  class: "sticker-page-ellipsis"
}, Si = ["disabled", "onClick"], Ei = ["disabled"], Di = { class: "sticker-page-right" }, _i = { class: "sticker-page-progress" }, Ci = {
  key: 0,
  class: "sticker-menu-classify"
}, Ti = ["disabled"], $i = {
  value: "__choose__",
  disabled: ""
}, Ai = ["value"], Ri = ["disabled"], Li = { class: "sticker-lightbox-info" }, Bi = { class: "sticker-lightbox-actions" }, Mi = { class: "sticker-lightbox-body" }, Fi = ["src", "alt"], zi = /* @__PURE__ */ st({
  __name: "StickerBoard",
  props: {
    dockOwned: { type: Boolean, default: !1 },
    active: { type: Boolean, default: !0 }
  },
  setup(a) {
    const e = z("__choose__");
    async function t() {
      const u = $.item, g = e.value;
      !u || g === "__choose__" || m.value || (U(), Z(), await ae("assign-item", { item: u, path: g }));
    }
    const r = a, i = z(!document.hidden);
    let s = !1, n = 0;
    function l() {
      return !s && r.active && i.value;
    }
    function c(u) {
      return lt(u);
    }
    const d = r.dockOwned ? dt() : Re, f = r.dockOwned ? new wt(d, l, c, 120) : kr, o = d.state, b = z(!1), m = de(() => b.value || Nt.pendingWrites > 0), P = de(() => o.subFolders.length ? o.subFolders : o.activePath ? [{ name: o.displayTitle, path: o.activePath, count: o.totalCount }] : []);
    async function D(u, g) {
      if (!l() || m.value || o.loading) throw new Error("目录正在读取或保存，请稍后再操作。");
      U(), Z(), b.value = !0;
      try {
        await d.dispatch(u, g);
      } finally {
        b.value = !1;
      }
    }
    function h(u, g) {
      return D("rename-folder", { path: u, name: g });
    }
    function I(u) {
      return D("delete-folder", { path: u });
    }
    function w(u, g) {
      return D("reorder-folders", { parentPath: u, paths: g });
    }
    const A = !!document.getElementById("vue-sticker-standalone-root"), L = z(!1), K = z(!1), j = z(""), te = z(null);
    we(() => o.activePath, () => {
      te.value && (te.value.scrollTop = 0);
    }, { flush: "post" });
    const N = z(null), se = z(!1), re = z(""), q = z(!1);
    let G, Y, ne, fe, me;
    const $ = ye({ visible: !1, x: 0, y: 0, item: null, isConfirmingDelete: !1 }), B = ye({ visible: !1, item: null }), k = ye({ x: 24, y: 80 });
    let x;
    function C() {
      x = void 0, window.removeEventListener("mousemove", R), window.removeEventListener("mouseup", C), window.removeEventListener("blur", C);
    }
    function R(u) {
      if (!l() || !x || u.buttons === 0) {
        C();
        return;
      }
      k.x = Math.max(8, Math.min(window.innerWidth - 100, x.x + u.clientX - x.mouseX)), k.y = Math.max(8, Math.min(window.innerHeight - 40, x.y + u.clientY - x.mouseY));
    }
    function oe(u) {
      !l() || u.button !== 0 || u.target.closest("button") || (u.preventDefault(), C(), x = { mouseX: u.clientX, mouseY: u.clientY, x: k.x, y: k.y }, window.addEventListener("mousemove", R), window.addEventListener("mouseup", C), window.addEventListener("blur", C));
    }
    function F() {
      L.value = A || document.body.dataset.mode === "sidepanel" || window.innerWidth < 680;
    }
    function T(u, g = !1) {
      s || (re.value = u, q.value = g, Y !== void 0 && clearTimeout(Y), l() && (Y = setTimeout(() => {
        re.value = "", Y = void 0;
      }, 3200)));
    }
    function U() {
      $.visible = !1, $.item = null, $.isConfirmingDelete = !1;
    }
    let X = "", Le = 0;
    function Z() {
      ++Le, X && URL.revokeObjectURL(X), X = "", B.visible = !1, B.item = null, C();
    }
    function Ie() {
      n++, f.pauseReads(), U(), Z(), fe?.abort(), fe = void 0, me?.abort(), me = void 0, G !== void 0 && clearTimeout(G), Y !== void 0 && clearTimeout(Y), G = void 0, Y = void 0, N.value = null, window.removeEventListener("resize", F);
    }
    const bt = r.dockOwned ? jt(Ie) : () => {
    };
    function Ke() {
      i.value = !document.hidden, document.hidden ? Ie() : r.active && (F(), window.addEventListener("resize", F), f.activate());
    }
    we(() => r.active, (u) => {
      u ? i.value && (F(), window.addEventListener("resize", F), f.activate()) : Ie();
    }, { flush: "sync" });
    function Be(u) {
      l() && u.key === "Escape" && (B.visible ? Z() : U());
    }
    function Me(u) {
      u.target?.closest?.(".sticker-context-menu") || U();
    }
    we(() => [$.visible, B.visible], () => {
      const u = $.visible || B.visible;
      window.removeEventListener("keydown", Be), document.removeEventListener("pointerdown", Me, !0), u && l() && (window.addEventListener("keydown", Be), $.visible && document.addEventListener("pointerdown", Me, !0));
    }, { flush: "sync" }), we(() => o.hasFolder, (u) => {
      u || (U(), Z());
    }), zt(() => {
      r.dockOwned && (f.onToast = T), f.enableBoardPaging(), ne = f.attachBoard(), f.init(), F(), document.addEventListener("visibilitychange", Ke), l() && window.addEventListener("resize", F);
    }), nt(() => {
      s = !0, Ie(), bt(), ne?.(), document.removeEventListener("visibilitychange", Ke), document.removeEventListener("pointerdown", Me, !0), window.removeEventListener("keydown", Be), f.dispose();
    });
    async function ae(u, g) {
      if (l()) {
        if (m.value) {
          T("操作尚未结束，请稍候；没有自动排队。");
          return;
        }
        try {
          await d.dispatch(u, g);
        } catch (v) {
          T(u === "delete-item" ? v?.message || "删除未确认，请刷新核对，不要重复删除。" : "操作未完成，目录关联或部分文件可能已保存，请核对后再操作；未自动重试。", !0);
        }
      }
    }
    async function yt() {
      const u = j.value.trim();
      if (!(!u || !l() || m.value))
        try {
          await d.dispatch("create-folder", u), s || (j.value = "");
        } catch {
          T("新建或后续读取失败，请核对目录后再操作。", !0);
        }
    }
    function vt(u) {
      const v = u.currentTarget?.querySelector(".sticker-packs");
      if (!v || u.target instanceof Node && v.contains(u.target)) return;
      const O = u.deltaMode === WheelEvent.DOM_DELTA_LINE ? u.deltaY * 16 : u.deltaMode === WheelEvent.DOM_DELTA_PAGE ? u.deltaY * v.clientHeight : u.deltaY;
      v.scrollTop += O;
    }
    const Pt = de(() => o.folders.find((u) => u.path === "")?.itemCount || o.totalCount);
    function Ye(u) {
      m.value || (U(), Z(), ae("select-folder", u), L.value && (K.value = !1));
    }
    const He = z(null);
    async function kt() {
      if (!l() || m.value) return;
      const u = f.getActiveTargetHandle();
      if (o.storageKind === "directory" && (!u || !await f.ensureHandlePermission(u.handle))) {
        T("图片目录暂不可用，请检查已有目录授权；未更改原有数据。", !0);
        return;
      }
      l() && He.value?.click();
    }
    function Fe() {
      const u = document.getElementById("sticker-items");
      u && u.scrollTo({ top: 0, behavior: "smooth" });
    }
    const xt = de(() => {
      const u = o.totalPages, g = o.currentPage;
      if (u <= 7)
        return Array.from({ length: u }, (Se, At) => At + 1);
      const v = [1];
      g > 3 && v.push(-1);
      const O = Math.max(2, g - 1), le = Math.min(u - 1, g + 1);
      for (let Se = O; Se <= le; Se++)
        v.push(Se);
      return g < u - 2 && v.push(-1), v.push(u), v;
    });
    function It(u) {
      u < 1 || u > o.totalPages || u === o.currentPage || m.value || (ae("go-page", u), Fe());
    }
    function St() {
      ae("prev-page"), Fe();
    }
    function Et() {
      ae("next-page"), Fe();
    }
    async function Ge(u) {
      if (!l() || m.value || !u.length) return;
      if (u.length > 50) {
        T("一次最多导入50张，请分批；已在图库文件夹中的图片无需再次导入。", !0);
        return;
      }
      const g = f.getActiveTargetHandle();
      if (!g) {
        if (o.storageKind !== "indexeddb") {
          T("请先在设置中重新授权图库，未转存到内置库。", !0);
          return;
        }
        try {
          await c(() => f.saveFilesToIndexedDb(u)), T(`✓ 已保存 ${u.length} 张表情到内置库`);
        } catch {
          T("保存表情失败，请稍后重试", !0);
        }
        return;
      }
      try {
        await c(() => f.saveFilesToDir(g.handle, u, g.name));
      } catch {
        T("保存未完成，可能已有部分文件写入，请核对；未自动重试。", !0);
      }
    }
    function Dt(u) {
      const g = u.target, v = Array.from(g.files || []);
      g.value = "", Ge(v);
    }
    async function _t(u) {
      const g = u.dataTransfer;
      if (!g || !l() || m.value) return;
      const v = Array.from(g.files);
      if (v.length) {
        await Ge(v);
        return;
      }
      const O = f.extractImageUrlFromTransfer(g) || f.droppedUrl(g);
      if (!O) {
        T("未识别到可拖入的图片内容。", !0);
        return;
      }
      const le = f.getActiveTargetHandle();
      if (!le) {
        if (o.storageKind !== "indexeddb") {
          T("请先在设置中重新授权图库，未转存到内置库。", !0);
          return;
        }
        try {
          await c(() => f.saveUrlToIndexedDb(O)), T("✓ 已保存网络表情到内置库");
        } catch {
          T("读取或保存网络表情失败，请核对。", !0);
        }
        return;
      }
      try {
        await c(() => f.saveUrlToDir(le.handle, O, le.name));
      } catch {
        T("读取或保存失败，请核对目录；未自动重试。", !0);
      }
    }
    async function ze(u) {
      if (!l() || se.value) return;
      se.value = !0;
      const g = n;
      try {
        if (!await f.copyItem(u) || !l() || g !== n) return;
        N.value = u.id, G !== void 0 && clearTimeout(G), G = setTimeout(() => {
          N.value = null, G = void 0;
        }, 1800);
      } finally {
        s || (se.value = !1);
      }
    }
    function Xe(u, g) {
      g.preventDefault(), g.stopPropagation(), l() && ($.item = u, $.isConfirmingDelete = !1, e.value = "__choose__", $.x = Math.max(8, Math.min(g.clientX, window.innerWidth - 250)), $.y = Math.max(8, Math.min(g.clientY, window.innerHeight - 280)), $.visible = !0);
    }
    function Ct() {
      const u = $.item;
      U(), u && ze(u);
    }
    async function Tt() {
      const u = $.item, g = n;
      U(), Z();
      const v = Le;
      if (u)
        try {
          const O = await f.readItemBlob(u);
          if (!l() || g !== n || v !== Le) return;
          X = URL.createObjectURL(O), k.x = Math.max(8, window.innerWidth - 700), k.y = 80, B.item = { ...u, url: X }, B.visible = !0;
        } catch {
          T("原图读取失败，请核对图库授权。", !0);
        }
    }
    function $t(u) {
      if (u.stopPropagation(), !$.item || m.value) return;
      if (o.storageKind !== "directory" && !$.isConfirmingDelete) {
        $.isConfirmingDelete = !0;
        return;
      }
      const g = $.item;
      U(), Z(), ae("delete-item", g);
    }
    return (u, g) => (S(), _("div", Vr, [
      be(p("section", jr, [
        re.value && q.value ? (S(), _("p", Nr, E(re.value), 1)) : V("", !0),
        p("div", {
          class: J(["sticker-layout", { "is-narrow-layout": L.value }])
        }, [
          be(p("aside", {
            class: J(["sticker-sidebar", { "is-drawer": L.value }]),
            "aria-label": y(M)("stickers.sidebarAria"),
            onWheelPassive: vt
          }, [
            p("div", Wr, [
              p("div", Kr, [
                p("span", Yr, "🏷️ " + E(y(M)("stickers.categories")), 1)
              ]),
              p("form", {
                id: "sticker-pack-form",
                class: "sticker-pack-form",
                onSubmit: W(yt, ["prevent"])
              }, [
                be(p("input", {
                  id: "sticker-pack-name",
                  "onUpdate:modelValue": g[0] || (g[0] = (v) => j.value = v),
                  maxlength: "40",
                  placeholder: y(M)("stickers.newCategoryPlaceholder"),
                  autocomplete: "off",
                  required: ""
                }, null, 8, Hr), [
                  [ot, j.value]
                ]),
                p("button", {
                  type: "submit",
                  title: y(M)("stickers.createTitle")
                }, E(y(M)("stickers.create")), 9, Gr)
              ], 32)
            ]),
            y(o).hasFolder ? (S(), _("button", {
              key: 0,
              type: "button",
              class: J(["sidebar-folder-card subfolder-card sidebar-navigation-card", { active: y(o).parentPath === null && y(o).activePath === "" }]),
              disabled: m.value || y(o).loading,
              onClick: g[1] || (g[1] = (v) => Ye(y(o).parentPath ?? ""))
            }, [
              p("span", Zr, E(y(o).parentPath !== null ? "⬅" : "🗂️"), 1),
              p("span", Jr, [
                p("strong", Qr, E(y(o).parentPath !== null ? y(M)("stickers.backToParent") : y(M)("stickers.allStickers")), 1),
                p("span", ei, E(y(o).parentPath !== null ? y(M)("stickers.currentFolder", { name: y(o).displayTitle }) : y(M)("stickers.countText", { count: Pt.value })), 1)
              ]),
              p("span", ti, E(y(o).parentPath !== null ? "‹" : "›"), 1)
            ], 10, Xr)) : V("", !0),
            p("nav", {
              ref_key: "folderList",
              ref: te,
              id: "sticker-packs",
              class: "sticker-packs",
              "aria-label": "表情包分类列表"
            }, [
              !y(o).hasFolder && (!y(o).subFolders || y(o).subFolders.length === 0) ? (S(), _("div", ri, E(y(o).loading ? y(M)("stickers.reading") : y(M)("stickers.notReady")), 1)) : (S(), _e(Or, {
                key: 1,
                folders: P.value,
                "active-path": y(o).activePath,
                "parent-path": y(o).storageKind === "indexeddb" ? "" : y(o).activePath,
                active: l(),
                busy: m.value || y(o).loading,
                "directory-backed": y(o).storageKind === "directory",
                "can-reorder": y(o).subFolders.length > 1,
                "rename-folder": h,
                "delete-folder": I,
                "reorder-folders": w,
                onSelect: Ye
              }, null, 8, ["folders", "active-path", "parent-path", "active", "busy", "directory-backed", "can-reorder"]))
            ], 512)
          ], 42, qr), [
            [Je, !L.value || K.value]
          ]),
          p("div", {
            class: "sticker-main-pane",
            onDragover: g[2] || (g[2] = W(() => {
            }, ["prevent"])),
            onDrop: W(_t, ["prevent"])
          }, [
            p("input", {
              id: "sticker-file-input",
              ref_key: "fileInput",
              ref: He,
              type: "file",
              accept: "image/png,image/jpeg,image/gif,image/webp,image/bmp",
              multiple: "",
              hidden: "",
              onChange: Dt
            }, null, 544),
            p("section", ii, [
              p("header", si, [
                p("div", ni, [
                  p("strong", oi, E(y(o).displayTitle), 1),
                  p("span", ai, E(y(o).totalCountText), 1)
                ]),
                p("button", {
                  type: "button",
                  class: "tool-btn sticker-quick-import-btn",
                  title: "导入图片到当前分类",
                  onClick: kt
                }, " ＋ 导入图片 ")
              ]),
              p("div", li, [
                y(o).loading ? (S(), _("div", ci, " 正在加载表情包… ")) : y(o).emptyText ? (S(), _("div", di, E(y(o).emptyText), 1)) : y(o).items.length === 0 ? (S(), _("div", hi, " 当前分类暂无表情包 · 可直接从电脑或网页拖入图片保存 ")) : (S(!0), _(Q, { key: 3 }, De(y(o).items, (v) => (S(), _("article", {
                  key: v.id,
                  class: J(["sticker-item", { "just-copied": N.value === v.id }]),
                  tabindex: "0",
                  title: "单击复制原图；右键查看、归类或删除图片",
                  onClick: (O) => ze(v),
                  onContextmenu: (O) => Xe(v, O)
                }, [
                  v.url ? (S(), _("img", {
                    key: 0,
                    src: v.url,
                    alt: v.file,
                    loading: "lazy"
                  }, null, 8, fi)) : V("", !0),
                  v.folderName ? (S(), _("span", mi, E(v.folderName), 1)) : V("", !0),
                  N.value === v.id ? (S(), _("span", pi, " ✓ 已复制 ")) : V("", !0),
                  p("footer", null, [
                    p("span", null, E(v.sizeText), 1),
                    p("button", {
                      type: "button",
                      title: "图片操作",
                      onClick: W((O) => Xe(v, O), ["stop"])
                    }, " ··· ", 8, gi)
                  ])
                ], 42, ui))), 128))
              ]),
              y(o).totalPages > 1 ? (S(), _("nav", wi, [
                p("div", bi, [
                  p("span", yi, [
                    g[8] || (g[8] = pe("共 ", -1)),
                    p("strong", null, E(y(o).totalCount), 1),
                    g[9] || (g[9] = pe(" 张", -1))
                  ]),
                  p("span", vi, "每页 " + E(y(o).pageSize) + " 张", 1)
                ]),
                p("div", Pi, [
                  p("button", {
                    type: "button",
                    class: "sticker-nav-btn",
                    disabled: m.value || y(o).currentPage <= 1,
                    title: "上一页",
                    onClick: St
                  }, " ‹ 上一页 ", 8, ki),
                  p("div", xi, [
                    (S(!0), _(Q, null, De(xt.value, (v, O) => (S(), _(Q, { key: O }, [
                      v === -1 ? (S(), _("span", Ii, "…")) : (S(), _("button", {
                        key: 1,
                        type: "button",
                        class: J(["sticker-num-btn", { active: v === y(o).currentPage }]),
                        disabled: m.value,
                        onClick: (le) => It(v)
                      }, E(v), 11, Si))
                    ], 64))), 128))
                  ]),
                  p("button", {
                    type: "button",
                    class: "sticker-nav-btn",
                    disabled: m.value || y(o).currentPage >= y(o).totalPages,
                    title: "下一页",
                    onClick: Et
                  }, " 下一页 › ", 8, Ei)
                ]),
                p("div", Di, [
                  p("span", _i, E(y(o).currentPage) + " / " + E(y(o).totalPages), 1)
                ])
              ])) : V("", !0)
            ])
          ], 32)
        ], 2)
      ], 512), [
        [Je, l()]
      ]),
      (S(), _e(je, { to: "body" }, [
        $.visible ? (S(), _("div", {
          key: 0,
          class: "sticker-context-menu",
          style: Te({ left: `${$.x}px`, top: `${$.y}px` }),
          onClick: g[5] || (g[5] = W(() => {
          }, ["stop"]))
        }, [
          p("button", {
            type: "button",
            class: "sticker-menu-item",
            onClick: Ct
          }, [
            g[10] || (g[10] = p("span", { class: "menu-icon" }, "📋", -1)),
            pe(" " + E(y(M)("stickers.menu.copyImage")), 1)
          ]),
          p("button", {
            type: "button",
            class: "sticker-menu-item",
            onClick: Tt
          }, [
            g[11] || (g[11] = p("span", { class: "menu-icon" }, "🔍", -1)),
            pe(" " + E(y(M)("stickers.menu.viewLarge")), 1)
          ]),
          y(o).storageKind === "directory" ? (S(), _("div", Ci, [
            be(p("select", {
              "onUpdate:modelValue": g[3] || (g[3] = (v) => e.value = v),
              "aria-label": "选择图片分类",
              disabled: m.value
            }, [
              p("option", $i, E(y(M)("stickers.menu.chooseCategory")), 1),
              (S(!0), _(Q, null, De(y(o).folders, (v) => (S(), _("option", {
                key: v.path,
                value: v.path
              }, E(v.path ? `${"－".repeat(v.depth)}${v.name}` : "未分类（全部中保留）"), 9, Ai))), 128))
            ], 8, Ti), [
              [Ut, e.value]
            ]),
            p("button", {
              type: "button",
              class: "sticker-menu-item",
              disabled: m.value || e.value === "__choose__",
              onClick: t
            }, E(y(M)("stickers.menu.saveCategory")), 9, Ri)
          ])) : V("", !0),
          g[13] || (g[13] = p("div", { class: "sticker-menu-divider" }, null, -1)),
          p("button", {
            type: "button",
            class: J(["sticker-menu-item danger", { "is-confirming": $.isConfirmingDelete }]),
            onClick: g[4] || (g[4] = (v) => $t(v))
          }, [
            g[12] || (g[12] = p("span", { class: "menu-icon" }, "🗑️", -1)),
            pe(" " + E(y(o).storageKind === "directory" ? y(M)("stickers.menu.deleteDiskOriginal") : $.isConfirmingDelete ? y(M)("stickers.menu.confirmDeleteBuiltin") : y(M)("stickers.menu.deleteBuiltin")), 1)
          ], 2)
        ], 4)) : V("", !0)
      ])),
      (S(), _e(je, { to: "body" }, [
        B.visible && B.item ? (S(), _("div", {
          key: 0,
          class: "sticker-lightbox-window",
          style: Te({ left: `${k.x}px`, top: `${k.y}px` })
        }, [
          p("div", {
            class: "sticker-lightbox-dialog",
            onClick: g[7] || (g[7] = W(() => {
            }, ["stop"]))
          }, [
            p("header", {
              class: "sticker-lightbox-head",
              onMousedown: oe
            }, [
              p("div", Li, [
                p("strong", null, E(B.item.file), 1),
                p("small", null, E(B.item.sizeText) + " · 本地浮窗预览（拖动标题栏移动，Esc 关闭）", 1)
              ]),
              p("div", Bi, [
                p("button", {
                  type: "button",
                  class: "lightbox-action-btn copy",
                  title: "复制到剪贴板，支持直接在微信/QQ粘贴",
                  onClick: g[6] || (g[6] = (v) => ze(B.item))
                }, " 📋 复制图片 "),
                p("button", {
                  type: "button",
                  class: "lightbox-close-btn",
                  title: "关闭大图预览 (Esc)",
                  onClick: Z
                }, " ✕ ")
              ])
            ], 32),
            p("div", Mi, [
              p("img", {
                src: B.item.url,
                alt: B.item.file,
                class: "sticker-lightbox-img"
              }, null, 8, Fi)
            ])
          ])
        ], 4)) : V("", !0)
      ]))
    ]));
  }
}), Wi = /* @__PURE__ */ ct(zi, [["__scopeId", "data-v-0fb22acf"]]);
export {
  Wi as S
};
