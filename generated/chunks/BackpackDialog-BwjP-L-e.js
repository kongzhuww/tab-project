import { e as c, f as d, i as e, L as he, r as lt, x as B, d as Pt, b as Vt, y as Dt, U as Bt, z as j, h as C, t as v, u as p, l as m, F as _, p as S, k as T, I as Nt, A as pe, v as I, m as k, j as y, q as E, O as ke, M as je, E as Qe, s as h } from "./vendor-vue-DOKIb4WN.js";
import { A as w } from "./AppIcon-CffZG8Sg.js";
import { C as Ye } from "./CustomSelect-CVWWNcmR.js";
import { _ as rt, o as ue } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { w as ct, P as Ce, S as dt, p as Se, A as ie } from "./revision-guard-5IS-EcTI.js";
import { B as Q, b as Y, c as pt, a as V, A as D, D as ut } from "./constants-Dt0gHheB.js";
import { h as Rt, r as Ot, b as Ge, a as Ze } from "./storage-repo-CeKQXDMh.js";
import { S as Lt } from "./StickerBoard-LrrQCgip.js";
const Ft = {}, Mt = {
  class: "backpack-embedded",
  "aria-label": "AI 工作区资料库"
}, zt = { class: "backpack-embedded-header" }, Ut = { class: "backpack-embedded-brand" }, Jt = { class: "backpack-embedded-actions" };
function Kt(s, n) {
  return c(), d("section", Mt, [
    e("header", zt, [
      e("div", Ut, [
        n[0] || (n[0] = e("h2", null, "资料库", -1)),
        he(s.$slots, "header-tabs", {}, void 0, !0)
      ]),
      e("div", Jt, [
        he(s.$slots, "header-actions", {}, void 0, !0)
      ])
    ]),
    he(s.$slots, "default", {}, void 0, !0)
  ]);
}
const jt = /* @__PURE__ */ rt(Ft, [["render", Kt], ["__scopeId", "data-v-a3a93d15"]]);
function P(s) {
  if (!s) return [];
  const n = /* @__PURE__ */ new Set(), a = /\{\{([a-zA-Z0-9_\u4e00-\u9fa5-]+)\}\}|\{([a-zA-Z0-9_\u4e00-\u9fa5-]+)\}/g;
  let u;
  for (; (u = a.exec(s)) !== null; ) {
    const f = u[1] || u[2];
    f && !/^\d+$/.test(f) && n.add(f.trim());
  }
  return Array.from(n);
}
function qe(s, n) {
  return s ? s.replace(/\{\{([a-zA-Z0-9_\u4e00-\u9fa5-]+)\}\}|\{([a-zA-Z0-9_\u4e00-\u9fa5-]+)\}/g, (a, u, f) => {
    const b = (u || f || "").trim();
    return n[b] !== void 0 && n[b] !== "" ? n[b] : a;
  }) : "";
}
const i = lt({
  prompts: [],
  categories: [...pt],
  activeCategoryId: "all",
  searchQuery: "",
  selectedTag: null,
  selectedPromptId: null,
  isEditing: !1,
  editingPrompt: null,
  isVariableDialogOpen: !1,
  variableTargetPrompt: null,
  variableFormValues: {},
  isLoading: !1,
  statusMessage: "",
  copySuccessId: null
});
let He = !1, _e = 0, We = Promise.resolve();
function fe(s, n) {
  const a = [...n];
  return a.some((u) => u.id === "default") || a.push({ id: "default", name: "默认分组", icon: "📁", isBuiltin: !1 }), { prompts: [...s], categories: a };
}
function Qt() {
  try {
    if (typeof localStorage > "u") return null;
    const s = localStorage.getItem(Y), n = localStorage.getItem(Q);
    if (!s && !n) return null;
    const a = s ? JSON.parse(s) : [], u = n ? JSON.parse(n) : null;
    return fe(
      Array.isArray(a) ? a : [],
      Array.isArray(u) && u.length ? u : pt
    );
  } catch {
    return null;
  }
}
function be(s, n) {
  try {
    if (typeof localStorage > "u") return;
    localStorage.setItem(Y, JSON.stringify(s)), localStorage.setItem(Q, JSON.stringify(n));
  } catch (a) {
    console.warn("[Backpack] persistToLocalStorage failed", a);
  }
}
const $ = {
  get state() {
    return i;
  },
  async init() {
    if (He) return;
    He = !0, i.isLoading = !0;
    const s = Qt();
    s && s.prompts.length > 0 && (i.prompts = s.prompts, s.categories?.length && (i.categories = s.categories));
    try {
      if (typeof chrome < "u" && chrome.storage?.local) {
        const n = await chrome.storage.local.get([Y, Q, Ce]);
        _e = Se(n?.[Ce]);
        const a = n?.[Y] || i.prompts, u = n?.[Q] || i.categories, f = fe(a, u);
        i.prompts = f.prompts, i.categories = f.categories, JSON.stringify(n?.[Y]) !== JSON.stringify(f.prompts) || JSON.stringify(n?.[Q]) !== JSON.stringify(f.categories) ? await this.save() : be(f.prompts, f.categories);
      } else {
        const n = fe(i.prompts, i.categories);
        i.prompts = n.prompts, i.categories = n.categories, be(i.prompts, i.categories);
      }
    } catch (n) {
      console.warn("[Backpack] init storage error:", n);
      const a = fe(i.prompts, i.categories);
      i.prompts = a.prompts, i.categories = a.categories;
    } finally {
      i.isLoading = !1;
    }
  },
  async save() {
    const s = JSON.parse(JSON.stringify(i.prompts)), n = JSON.parse(JSON.stringify(i.categories));
    if (typeof chrome < "u" && chrome.storage?.local) {
      const a = We.then(async () => {
        try {
          if (typeof navigator > "u" || !navigator.locks) throw new Error("浏览器不支持安全的背包写入锁");
          return _e = await ct(chrome.storage.local, navigator.locks, Ce, _e, {
            [Y]: s,
            [Q]: n
          }), be(s, n), i.statusMessage = "", !0;
        } catch (u) {
          return i.statusMessage = u instanceof dt ? "提示词已在其他页面更改，当前修改未保存。请先导出本页内容，再刷新并核对。" : "提示词保存失败，当前修改未保存。请先导出本页内容，再检查存储。", console.warn("[Backpack] save failed", u), !1;
        }
      });
      return We = a, a;
    }
    return be(s, n), !0;
  },
  createPrompt(s) {
    const n = Date.now(), a = {
      id: `prompt-${n}-${Math.random().toString(36).slice(2, 7)}`,
      title: s.title.trim() || "未命名提示词",
      content: s.content,
      description: s.description?.trim() || "",
      category: s.category || "default",
      tags: Array.isArray(s.tags) ? s.tags.filter(Boolean) : [],
      pinned: !!s.pinned,
      createdAt: n,
      updatedAt: n,
      useCount: 0
    };
    return i.prompts.unshift(a), this.save(), a;
  },
  updatePrompt(s, n) {
    const a = i.prompts.findIndex((f) => f.id === s);
    if (a === -1) return !1;
    const u = i.prompts[a];
    return i.prompts[a] = {
      ...u,
      ...n,
      updatedAt: Date.now()
    }, this.save(), !0;
  },
  deletePrompt(s) {
    const n = i.prompts.length;
    return i.prompts = i.prompts.filter((a) => a.id !== s), i.selectedPromptId === s && (i.selectedPromptId = null), i.editingPrompt?.id === s && (i.isEditing = !1, i.editingPrompt = null), i.prompts.length !== n ? (this.save(), !0) : !1;
  },
  togglePin(s) {
    const n = i.prompts.find((a) => a.id === s);
    n && (n.pinned = !n.pinned, n.updatedAt = Date.now(), this.save());
  },
  async copyPromptText(s, n) {
    const a = n !== void 0 ? n : s.content;
    try {
      if (typeof navigator < "u" && navigator.clipboard?.writeText)
        await navigator.clipboard.writeText(a);
      else {
        const u = document.createElement("textarea");
        u.value = a, u.style.position = "fixed", u.style.opacity = "0", document.body.appendChild(u), u.select(), document.execCommand("copy"), document.body.removeChild(u);
      }
      return s.useCount = (s.useCount || 0) + 1, s.updatedAt = Date.now(), i.copySuccessId = s.id, setTimeout(() => {
        i.copySuccessId === s.id && (i.copySuccessId = null);
      }, 1800), this.save(), !0;
    } catch (u) {
      return console.warn("[Backpack] copy failed", u), !1;
    }
  },
  openVariableDialog(s) {
    const n = P(s.content), a = {};
    for (const u of n)
      a[u] = "";
    i.variableTargetPrompt = s, i.variableFormValues = a, i.isVariableDialogOpen = !0;
  },
  closeVariableDialog() {
    i.isVariableDialogOpen = !1, i.variableTargetPrompt = null, i.variableFormValues = {};
  },
  openEditor(s) {
    s ? i.editingPrompt = { ...s, tags: [...s.tags] } : i.editingPrompt = {
      id: "",
      title: "",
      content: "",
      description: "",
      category: i.activeCategoryId === "all" || i.activeCategoryId === "starred" ? "default" : i.activeCategoryId,
      tags: [],
      pinned: !1,
      createdAt: 0,
      updatedAt: 0,
      useCount: 0
    }, i.isEditing = !0;
  },
  closeEditor() {
    i.isEditing = !1, i.editingPrompt = null;
  },
  saveEditorData(s) {
    i.editingPrompt?.id ? this.updatePrompt(i.editingPrompt.id, s) : this.createPrompt(s), this.closeEditor();
  },
  addCategory(s, n = "📁") {
    const a = s.trim();
    if (!a || i.categories.some((f) => f.name === a)) return !1;
    const u = `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    return i.categories.push({ id: u, name: a, icon: n, isBuiltin: !1 }), this.save(), !0;
  },
  renameCategory(s, n) {
    const a = n.trim();
    if (!a) return !1;
    const u = i.categories.find((f) => f.id === s);
    return !u || u.isBuiltin ? !1 : (u.name = a, this.save(), !0);
  },
  deleteCategory(s) {
    const n = i.categories.find((a) => a.id === s);
    if (!n || n.isBuiltin) return !1;
    i.categories = i.categories.filter((a) => a.id !== s), i.activeCategoryId === s && (i.activeCategoryId = "all");
    for (const a of i.prompts)
      a.category === s && (a.category = "default");
    return this.save(), !0;
  },
  exportBackup() {
    const s = {
      version: 1,
      appName: "tab-project-backpack",
      exportedAt: Date.now(),
      prompts: i.prompts,
      categories: i.categories
    }, n = new Blob([JSON.stringify(s, null, 2)], { type: "application/json" }), a = URL.createObjectURL(n), u = document.createElement("a"), f = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    u.href = a, u.download = `prompts-backpack-backup-${f}.json`, document.body.appendChild(u), u.click(), document.body.removeChild(u), URL.revokeObjectURL(a);
  },
  importBackup(s) {
    try {
      const n = JSON.parse(s);
      if (!n || !Array.isArray(n.prompts))
        return { success: !1, count: 0, error: "导入文件格式不合规，缺少 prompts 数组" };
      let a = 0;
      const u = new Set(i.prompts.map((b) => b.id)), f = [];
      for (const b of n.prompts) {
        if (!b || typeof b.title != "string" || typeof b.content != "string")
          continue;
        const A = {
          id: b.id && !u.has(b.id) ? b.id : `prompt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: b.title.trim() || "未命名提示词",
          content: b.content,
          description: typeof b.description == "string" ? b.description : "",
          category: typeof b.category == "string" ? b.category : "coding",
          tags: Array.isArray(b.tags) ? b.tags.map(String).filter(Boolean) : [],
          pinned: !!b.pinned,
          createdAt: typeof b.createdAt == "number" ? b.createdAt : Date.now(),
          updatedAt: Date.now(),
          useCount: typeof b.useCount == "number" ? b.useCount : 0
        };
        f.push(A), u.add(A.id), a++;
      }
      if (a === 0)
        return { success: !1, count: 0, error: "未在文件中找到有效提示词条目" };
      if (Array.isArray(n.categories))
        for (const b of n.categories)
          b && b.name && !i.categories.some((A) => A.name === b.name) && i.categories.push({
            id: b.id || `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: String(b.name).trim(),
            icon: typeof b.icon == "string" ? b.icon : "📁",
            isBuiltin: !1
          });
      return i.prompts = [...f, ...i.prompts], this.save(), { success: !0, count: a };
    } catch (n) {
      return { success: !1, count: 0, error: `解析 JSON 失败: ${n?.message || n}` };
    }
  }
}, we = B(() => {
  const s = i.searchQuery.trim().toLowerCase(), n = i.activeCategoryId, a = i.selectedTag;
  return i.prompts.filter((u) => {
    if (n === "starred") {
      if (!u.pinned) return !1;
    } else if (n !== "all" && u.category !== n)
      return !1;
    if (a && !u.tags.includes(a))
      return !1;
    if (s) {
      const f = u.title.toLowerCase().includes(s), b = u.description?.toLowerCase().includes(s), A = u.content.toLowerCase().includes(s), O = u.tags.some((N) => N.toLowerCase().includes(s));
      if (!f && !b && !A && !O)
        return !1;
    }
    return !0;
  }).sort((u, f) => u.pinned && !f.pinned ? -1 : !u.pinned && f.pinned ? 1 : f.updatedAt - u.updatedAt);
}), Xe = B(() => {
  const s = /* @__PURE__ */ new Set();
  for (const n of i.prompts)
    if (Array.isArray(n.tags))
      for (const a of n.tags)
        a.trim() && s.add(a.trim());
  return Array.from(s);
}), l = lt({
  articles: [],
  categories: [...ut],
  activeCategoryId: "all",
  selectedTag: null,
  selectedArticleId: null,
  isEditing: !1,
  editingArticle: null,
  isReading: !1,
  readingArticle: null,
  isLoading: !1,
  copySuccessId: null,
  statusMessage: ""
});
let et = !1, ge = 0, tt = Promise.resolve();
function Yt() {
  try {
    const s = Ze(D), n = Ze(V);
    return s === void 0 && n === void 0 ? null : {
      articles: Array.isArray(s) ? s : [],
      categories: Array.isArray(n) && n.length ? n : ut
    };
  } catch {
    return null;
  }
}
function Ae(s, n) {
  Ge(D, s), Ge(V, n);
}
const x = {
  get state() {
    return l;
  },
  async init() {
    if (et) return;
    et = !0, l.isLoading = !0;
    const s = Yt();
    s && (l.articles = s.articles, s.categories?.length && (l.categories = s.categories));
    try {
      if (Rt()) {
        const n = await Ot([D, V, ie]);
        ge = Se(n?.[ie]), n?.[D] && Array.isArray(n[D]) && (l.articles = n[D]), n?.[V] && Array.isArray(n[V]) && (l.categories = n[V]), chrome.storage?.onChanged?.addListener && chrome.storage.onChanged.addListener((a, u) => {
          if (u === "local") {
            if (a[ie])
              try {
                ge = Se(a[ie].newValue);
              } catch {
              }
            a[D] && Array.isArray(a[D].newValue) && (l.articles = a[D].newValue), a[V] && Array.isArray(a[V].newValue) && (l.categories = a[V].newValue);
          }
        });
      } else s || Ae(l.articles, l.categories);
    } catch (n) {
      console.warn("[ArticleService] init storage error:", n);
    } finally {
      l.isLoading = !1;
    }
  },
  async save() {
    const s = JSON.parse(JSON.stringify(l.articles)), n = JSON.parse(JSON.stringify(l.categories));
    if (typeof chrome < "u" && chrome.storage?.local) {
      const a = tt.then(async () => {
        try {
          if (typeof navigator > "u" || !navigator.locks) throw new Error("浏览器不支持安全的背包写入锁");
          return ge = await ct(chrome.storage.local, navigator.locks, ie, ge, {
            [D]: s,
            [V]: n
          }), Ae(s, n), l.statusMessage = "", !0;
        } catch (u) {
          return l.statusMessage = u instanceof dt ? "文章已在其他页面更改，当前修改未保存。请先导出本页内容，再刷新并核对。" : "文章保存失败，当前修改未保存。请先导出本页内容，再检查存储。", console.warn("[ArticleService] save failed", u), !1;
        }
      });
      return tt = a, a;
    }
    return Ae(s, n), !0;
  },
  createArticle(s) {
    const n = Date.now(), a = {
      id: `art-${n}-${Math.random().toString(36).slice(2, 7)}`,
      title: s.title.trim() || "未命名文章",
      content: s.content,
      url: s.url?.trim() || "",
      sourceName: s.sourceName?.trim() || "",
      description: s.description?.trim() || "",
      category: s.category || "default",
      tags: Array.isArray(s.tags) ? s.tags.filter(Boolean) : [],
      pinned: !!s.pinned,
      createdAt: n,
      updatedAt: n
    };
    return l.articles.unshift(a), this.save(), a;
  },
  updateArticle(s, n) {
    const a = l.articles.findIndex((f) => f.id === s);
    if (a === -1) return !1;
    const u = l.articles[a];
    return l.articles[a] = {
      ...u,
      ...n,
      updatedAt: Date.now()
    }, this.save(), !0;
  },
  deleteArticle(s) {
    const n = l.articles.length;
    return l.articles = l.articles.filter((a) => a.id !== s), l.selectedArticleId === s && (l.selectedArticleId = null), l.editingArticle?.id === s && (l.isEditing = !1, l.editingArticle = null), l.readingArticle?.id === s && (l.isReading = !1, l.readingArticle = null), l.articles.length !== n ? (this.save(), !0) : !1;
  },
  togglePin(s) {
    const n = l.articles.find((a) => a.id === s);
    n && (n.pinned = !n.pinned, n.updatedAt = Date.now(), this.save());
  },
  async copyArticleText(s) {
    const n = `${s.title}

${s.description ? `${s.description}

` : ""}${s.content}${s.url ? `

原文：${s.url}` : ""}`;
    try {
      if (typeof navigator < "u" && navigator.clipboard?.writeText)
        await navigator.clipboard.writeText(n);
      else {
        const a = document.createElement("textarea");
        a.value = n, a.style.position = "fixed", a.style.opacity = "0", document.body.appendChild(a), a.select(), document.execCommand("copy"), document.body.removeChild(a);
      }
      return l.copySuccessId = s.id, setTimeout(() => {
        l.copySuccessId === s.id && (l.copySuccessId = null);
      }, 1800), !0;
    } catch (a) {
      return console.warn("[ArticleService] copy failed", a), !1;
    }
  },
  openEditor(s) {
    l.isReading = !1, s ? l.editingArticle = { ...s, tags: [...s.tags] } : l.editingArticle = {
      id: "",
      title: "",
      content: "",
      url: "",
      sourceName: "",
      description: "",
      category: l.activeCategoryId === "all" || l.activeCategoryId === "starred" ? "default" : l.activeCategoryId,
      tags: [],
      pinned: !1,
      createdAt: 0,
      updatedAt: 0
    }, l.isEditing = !0;
  },
  closeEditor() {
    l.isEditing = !1, l.editingArticle = null;
  },
  openReader(s) {
    l.isEditing = !1, l.readingArticle = s, l.isReading = !0;
  },
  closeReader() {
    l.isReading = !1, l.readingArticle = null;
  },
  saveEditorData(s) {
    l.editingArticle?.id ? this.updateArticle(l.editingArticle.id, s) : this.createArticle(s), this.closeEditor();
  },
  addCategory(s, n = "📁") {
    const a = s.trim();
    if (!a || l.categories.some((f) => f.name === a)) return !1;
    const u = `cat-art-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    return l.categories.push({ id: u, name: a, icon: n, isBuiltin: !1 }), this.save(), !0;
  },
  renameCategory(s, n) {
    const a = n.trim();
    if (!a) return !1;
    const u = l.categories.find((f) => f.id === s);
    return !u || u.isBuiltin ? !1 : (u.name = a, this.save(), !0);
  },
  deleteCategory(s) {
    const n = l.categories.find((a) => a.id === s);
    if (!n || n.isBuiltin) return !1;
    l.categories = l.categories.filter((a) => a.id !== s), l.activeCategoryId === s && (l.activeCategoryId = "all");
    for (const a of l.articles)
      a.category === s && (a.category = "default");
    return this.save(), !0;
  },
  exportBackup() {
    const s = {
      version: 1,
      appName: "tab-project-articles",
      exportedAt: Date.now(),
      articles: l.articles,
      categories: l.categories
    }, n = new Blob([JSON.stringify(s, null, 2)], { type: "application/json" }), a = URL.createObjectURL(n), u = document.createElement("a"), f = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    u.href = a, u.download = `saved-articles-backup-${f}.json`, document.body.appendChild(u), u.click(), document.body.removeChild(u), URL.revokeObjectURL(a);
  },
  importBackup(s) {
    try {
      const n = JSON.parse(s);
      if (!n || !Array.isArray(n.articles))
        return { success: !1, count: 0, error: "导入文件格式不合规，缺少 articles 数组" };
      let a = 0;
      const u = new Set(l.articles.map((b) => b.id)), f = [];
      for (const b of n.articles) {
        if (!b || typeof b.title != "string" || typeof b.content != "string")
          continue;
        const A = {
          id: b.id && !u.has(b.id) ? b.id : `art-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: b.title.trim() || "未命名文章",
          content: b.content,
          url: typeof b.url == "string" ? b.url : "",
          sourceName: typeof b.sourceName == "string" ? b.sourceName : "",
          description: typeof b.description == "string" ? b.description : "",
          category: typeof b.category == "string" ? b.category : "default",
          tags: Array.isArray(b.tags) ? b.tags.map(String).filter(Boolean) : [],
          pinned: !!b.pinned,
          createdAt: typeof b.createdAt == "number" ? b.createdAt : Date.now(),
          updatedAt: Date.now()
        };
        f.push(A), u.add(A.id), a++;
      }
      if (a === 0)
        return { success: !1, count: 0, error: "未在文件中找到有效文章条目" };
      if (Array.isArray(n.categories))
        for (const b of n.categories)
          b && b.name && !l.categories.some((A) => A.name === b.name) && l.categories.push({
            id: b.id || `cat-art-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: String(b.name).trim(),
            icon: typeof b.icon == "string" ? b.icon : "📁",
            isBuiltin: !1
          });
      return l.articles = [...f, ...l.articles], this.save(), { success: !0, count: a };
    } catch (n) {
      return { success: !1, count: 0, error: `解析 JSON 失败: ${n?.message || n}` };
    }
  }
}, st = B(() => {
  const s = l.activeCategoryId, n = l.selectedTag;
  return l.articles.filter((a) => {
    if (s === "starred") {
      if (!a.pinned) return !1;
    } else if (s !== "all" && a.category !== s)
      return !1;
    return !(n && !a.tags.includes(n));
  }).sort((a, u) => a.pinned && !u.pinned ? -1 : !a.pinned && u.pinned ? 1 : u.updatedAt - a.updatedAt);
}), ot = B(() => {
  const s = /* @__PURE__ */ new Set();
  for (const n of l.articles)
    if (Array.isArray(n.tags))
      for (const a of n.tags)
        a.trim() && s.add(a.trim());
  return Array.from(s);
});
function nt(s) {
  if (!s) return "";
  const n = new Date(s);
  return `${n.getMonth() + 1}/${n.getDate()}`;
}
function Gt(s) {
  if (!s) return "";
  const n = new Date(s), a = (u) => String(u).padStart(2, "0");
  return `${n.getFullYear()}-${a(n.getMonth() + 1)}-${a(n.getDate())}`;
}
function at(s) {
  return String(s || "").split(/[,，\s]+/).map((n) => n.trim()).filter(Boolean);
}
function Zt(s, n = 600) {
  const a = String(s || "").trim();
  return a.length <= n ? a : `${a.slice(0, n)}
…`;
}
function qt(s, n) {
  return s.find((a) => a.id === n)?.name || "默认分组";
}
function it(s, n) {
  const a = s.target, u = a?.files?.[0];
  if (!u || typeof FileReader > "u") return;
  const f = new FileReader();
  f.onload = (b) => {
    const A = typeof b.target?.result == "string" ? b.target.result : "";
    A && n(A), a && (a.value = "");
  }, f.readAsText(u);
}
const Ht = {
  class: "bp-seg-tabs",
  role: "tablist",
  "aria-label": "资料库频道"
}, Wt = ["aria-selected"], Xt = ["aria-selected"], es = ["aria-selected"], ts = {
  key: 0,
  class: "bp-search-pill"
}, ss = {
  key: 0,
  class: "bp-search-pill"
}, os = {
  key: 0,
  class: "bp-alert-tip-bar"
}, ns = {
  key: 1,
  class: "bp-alert-tip-bar",
  role: "alert"
}, as = {
  key: 2,
  class: "bp-alert-tip-bar",
  role: "alert"
}, is = { class: "bp-work-area" }, ls = {
  key: 0,
  class: "bp-bili-sidebar"
}, rs = { class: "bp-sidebar-toggle-action" }, cs = { class: "bp-sidebar-toggle-chevron" }, ds = { class: "bp-channels-list" }, ps = ["onClick"], us = { class: "bp-channel-main" }, bs = { class: "bp-channel-icon" }, gs = { class: "bp-channel-text" }, fs = { class: "bp-channel-badge" }, vs = { class: "bp-sidebar-favorite-hub" }, ms = { class: "bp-hub-main" }, ys = {
  key: 0,
  class: "bp-hub-icon"
}, hs = { class: "bp-hub-text" }, ks = { key: 0 }, Cs = {
  key: 0,
  class: "bp-add-category-box"
}, _s = { class: "bp-folder-list" }, ws = {
  key: 0,
  class: "bp-folder-inline-edit"
}, As = ["onKeydown"], Ss = ["onClick"], $s = ["onClick"], Is = {
  key: 0,
  class: "bp-folder-icon"
}, xs = ["title"], Ts = {
  key: 1,
  class: "bp-folder-badge"
}, Es = {
  key: 2,
  class: "bp-folder-badge"
}, Ps = {
  key: 3,
  class: "bp-folder-badge"
}, Vs = {
  key: 2,
  class: "bp-folder-actions"
}, Ds = ["onClick"], Bs = ["onClick"], Ns = {
  key: 1,
  class: "bp-tags-container"
}, Rs = { class: "bp-tags-cloud" }, Os = ["onClick"], Ls = { class: "bp-sidebar-favorite-hub bp-hub-article" }, Fs = { class: "bp-hub-main" }, Ms = {
  key: 0,
  class: "bp-hub-icon"
}, zs = { class: "bp-hub-text" }, Us = { key: 0 }, Js = {
  key: 0,
  class: "bp-add-category-box"
}, Ks = { class: "bp-folder-list" }, js = {
  key: 0,
  class: "bp-folder-inline-edit"
}, Qs = ["onKeydown"], Ys = ["onClick"], Gs = ["onClick"], Zs = {
  key: 0,
  class: "bp-folder-icon"
}, qs = ["title"], Hs = {
  key: 1,
  class: "bp-folder-badge"
}, Ws = {
  key: 2,
  class: "bp-folder-badge"
}, Xs = {
  key: 3,
  class: "bp-folder-badge"
}, eo = {
  key: 2,
  class: "bp-folder-actions"
}, to = ["onClick"], so = ["onClick"], oo = {
  key: 1,
  class: "bp-tags-container"
}, no = { class: "bp-tags-cloud" }, ao = ["onClick"], io = {
  key: 1,
  class: "bp-content-pane"
}, lo = { class: "bp-pane-header" }, ro = { class: "bp-result-stats" }, co = {
  key: 0,
  class: "bp-active-filter-badge"
}, po = {
  key: 0,
  class: "bp-empty-state"
}, uo = {
  key: 0,
  class: "bp-empty-svg",
  "aria-hidden": "true"
}, bo = {
  key: 1,
  class: "bp-empty-icon"
}, go = { class: "bp-empty-title" }, fo = {
  key: 2,
  class: "bp-empty-desc"
}, vo = {
  key: 3,
  class: "bp-empty-desc"
}, mo = {
  key: 1,
  class: "bp-card-grid"
}, yo = ["onClick"], ho = { class: "bp-compact-head" }, ko = ["title"], Co = ["onClick"], _o = ["title", "onClick"], wo = ["onClick"], Ao = ["onClick"], So = ["title"], $o = { class: "bp-compact-chips" }, Io = ["title", "onClick"], xo = ["onClick"], To = ["title", "onClick"], Eo = { class: "bp-compact-meta" }, Po = { class: "bp-compact-meta-left" }, Vo = { class: "bp-compact-kind" }, Do = ["title", "onClick"], Bo = { key: 0 }, No = { class: "bp-compact-meta-right" }, Ro = {
  key: 0,
  class: "bp-copied-tip"
}, Oo = {
  key: 1,
  class: "bp-compact-date"
}, Lo = { class: "bp-card-header" }, Fo = { class: "bp-card-title-group" }, Mo = ["title", "onClick"], zo = ["title"], Uo = { class: "bp-card-actions" }, Jo = ["onClick"], Ko = ["onClick"], jo = {
  key: 0,
  class: "bp-card-desc"
}, Qo = ["title"], Yo = {
  key: 1,
  class: "bp-card-vars"
}, Go = ["title", "onClick"], Zo = { class: "bp-card-footer" }, qo = { class: "bp-card-tags" }, Ho = ["onClick"], Wo = { class: "bp-card-button-row" }, Xo = {
  key: 0,
  class: "bp-copied-tip"
}, en = ["onClick"], tn = ["onClick"], sn = {
  key: 2,
  class: "bp-content-pane"
}, on = { class: "bp-pane-header" }, nn = { class: "bp-result-stats" }, an = {
  key: 0,
  class: "bp-active-filter-badge bp-badge-indigo"
}, ln = {
  key: 0,
  class: "bp-empty-state"
}, rn = {
  key: 0,
  class: "bp-empty-svg",
  "aria-hidden": "true"
}, cn = {
  key: 1,
  class: "bp-empty-icon"
}, dn = { class: "bp-empty-title" }, pn = { class: "bp-empty-desc" }, un = {
  key: 1,
  class: "bp-card-grid"
}, bn = { class: "bp-card-header" }, gn = { class: "bp-card-title-group" }, fn = ["title", "onClick"], vn = ["title"], mn = { class: "bp-card-actions" }, yn = ["href"], hn = ["onClick"], kn = ["onClick"], Cn = {
  key: 0,
  class: "bp-article-meta-line"
}, _n = {
  key: 0,
  class: "bp-article-source"
}, wn = { class: "bp-article-date" }, An = {
  key: 1,
  class: "bp-card-desc"
}, Sn = { class: "bp-card-preview bp-article-preview" }, $n = { class: "bp-card-footer" }, In = { class: "bp-card-tags" }, xn = ["onClick"], Tn = { class: "bp-card-button-row" }, En = {
  key: 0,
  class: "bp-copied-tip"
}, Pn = ["onClick"], Vn = ["onClick"], Dn = {
  key: 3,
  class: "bp-content-pane bp-stickers-wrapper"
}, Bn = {
  key: 0,
  class: "bp-side-drawer"
}, Nn = { class: "bp-drawer-header" }, Rn = { class: "bp-drawer-title" }, On = { class: "bp-drawer-body" }, Ln = { class: "bp-form-group" }, Fn = { class: "bp-form-row" }, Mn = { class: "bp-form-group flex-1" }, zn = { class: "bp-form-group bp-form-checkbox-group" }, Un = { class: "bp-checkbox-label" }, Jn = { class: "bp-form-group" }, Kn = { class: "bp-form-group flex-fill" }, jn = {
  key: 0,
  class: "bp-detected-vars"
}, Qn = { class: "bp-form-group" }, Yn = { class: "bp-drawer-footer" }, Gn = {
  key: 0,
  class: "bp-side-drawer"
}, Zn = { class: "bp-drawer-header" }, qn = { class: "bp-drawer-title" }, Hn = { class: "bp-drawer-body" }, Wn = { class: "bp-drawer-desc" }, Xn = { class: "bp-vars-form" }, ea = { class: "bp-form-label" }, ta = ["onUpdate:modelValue", "placeholder"], sa = { class: "bp-preview-box" }, oa = { class: "bp-preview-text" }, na = { class: "bp-drawer-footer" }, aa = {
  key: 0,
  class: "bp-side-drawer bp-drawer-article"
}, ia = { class: "bp-drawer-header" }, la = { class: "bp-drawer-title" }, ra = { class: "bp-drawer-body" }, ca = { class: "bp-form-group" }, da = { class: "bp-form-row" }, pa = { class: "bp-form-group flex-1" }, ua = { class: "bp-form-group bp-form-checkbox-group" }, ba = { class: "bp-checkbox-label" }, ga = { class: "bp-form-row" }, fa = { class: "bp-form-group flex-1" }, va = { class: "bp-form-group flex-1" }, ma = { class: "bp-form-group" }, ya = { class: "bp-form-group flex-fill" }, ha = { class: "bp-form-group" }, ka = { class: "bp-drawer-footer" }, Ca = /* @__PURE__ */ Pt({
  __name: "BackpackDialog",
  props: {
    embedded: { type: Boolean }
  },
  setup(s) {
    const n = Qe(() => import("./MessageMarkdown-D-PT5DSk.js")), a = Qe(() => import("./BackpackArticleReaderDrawer-B9sG-RES.js")), u = [
      {
        id: "prompts",
        title: "提示词",
        subTitle: "Prompt 宝库",
        icon: "💬",
        badge: "PROMPT",
        themeClass: "bp-channel-prompts"
      },
      {
        id: "articles",
        title: "文章保存",
        subTitle: "长文收藏",
        icon: "📑",
        badge: "ARTICLE",
        themeClass: "bp-channel-articles"
      },
      {
        id: "stickers",
        title: "表情包管理",
        subTitle: "本地表情图库",
        icon: "🐱",
        badge: "STICKER",
        themeClass: "bp-channel-stickers"
      }
    ], f = h("prompts"), b = h(!1), A = h(!1), O = h(""), N = h(null), L = h(""), G = h(!1), le = h(""), F = h(null), M = h(""), $e = h(null), Ie = h(null), re = h(""), z = h(""), R = h(""), Z = h(""), q = h("default"), H = h(""), W = h(!1), U = h(""), J = h(""), X = h(""), ee = h(""), te = h(""), se = h("default"), oe = h(""), ne = h(!1);
    Vt(() => {
      $.init(), x.init();
    });
    function bt() {
      b.value = !b.value;
    }
    function ce(r) {
      f.value = r, i.isEditing = !1, i.isVariableDialogOpen = !1, l.isEditing = !1, l.isReading = !1;
    }
    function xe(r) {
      i.activeCategoryId = r;
    }
    function ve(r) {
      i.selectedTag = i.selectedTag === r ? null : r;
    }
    function gt(r) {
      l.activeCategoryId = r;
    }
    function Te(r) {
      l.selectedTag = l.selectedTag === r ? null : r;
    }
    function Ee(r) {
      $.copyPromptText(r);
    }
    function de(r) {
      i.isEditing = !1, $.openVariableDialog(r);
    }
    function ft() {
      if (!i.variableTargetPrompt) return;
      const r = qe(
        i.variableTargetPrompt.content,
        i.variableFormValues
      );
      $.copyPromptText(i.variableTargetPrompt, r), $.closeVariableDialog();
    }
    const vt = B(() => i.variableTargetPrompt ? qe(
      i.variableTargetPrompt.content,
      i.variableFormValues
    ) : ""), Pe = B(() => P(R.value));
    function Ve() {
      i.isVariableDialogOpen = !1, z.value = "", R.value = "", Z.value = "", q.value = i.activeCategoryId === "all" || i.activeCategoryId === "starred" ? Oe.value[0]?.id || "default" : i.activeCategoryId, H.value = "", W.value = !1, $.openEditor();
    }
    function me(r) {
      i.isVariableDialogOpen = !1, z.value = r.title, R.value = r.content, Z.value = r.description || "", q.value = r.category, H.value = r.tags.join(", "), W.value = !!r.pinned, $.openEditor(r);
    }
    function mt() {
      if (!z.value.trim() && !R.value.trim()) return;
      const r = at(H.value);
      $.saveEditorData({
        title: z.value.trim() || "未命名提示词",
        content: R.value,
        description: Z.value.trim(),
        category: q.value || "default",
        tags: r,
        pinned: W.value
      });
    }
    function De(r) {
      typeof window < "u" && !window.confirm("确定要删除这条提示词吗？") || $.deletePrompt(r);
    }
    function Be(r) {
      $.togglePin(r);
    }
    function Ne() {
      const r = O.value.trim();
      r && $.addCategory(r) && (O.value = "", A.value = !1);
    }
    function yt(r) {
      N.value = r.id, L.value = r.name;
    }
    function Re(r) {
      L.value.trim() && $.renameCategory(r, L.value.trim()), N.value = null, L.value = "";
    }
    function ht(r) {
      typeof window < "u" && !window.confirm(`确定删除分组「${r.name}」吗？组内提示词将归入默认分组。`) || $.deleteCategory(r.id);
    }
    const Oe = B(() => i.categories.filter((r) => r.id !== "all" && r.id !== "starred"));
    function Le() {
      l.isReading = !1, U.value = "", J.value = "", X.value = "", ee.value = "", te.value = "", se.value = l.activeCategoryId === "all" || l.activeCategoryId === "starred" ? Ue.value[0]?.id || "default" : l.activeCategoryId, oe.value = "", ne.value = !1, x.openEditor();
    }
    function kt(r) {
      l.isReading = !1, U.value = r.title, J.value = r.content, X.value = r.url || "", ee.value = r.sourceName || "", te.value = r.description || "", se.value = r.category, oe.value = r.tags.join(", "), ne.value = !!r.pinned, x.openEditor(r);
    }
    function Ct(r) {
      x.openReader(r);
    }
    function _t() {
      if (!U.value.trim() && !J.value.trim()) return;
      const r = at(oe.value);
      x.saveEditorData({
        title: U.value.trim() || "未命名文章",
        content: J.value,
        url: X.value.trim(),
        sourceName: ee.value.trim(),
        description: te.value.trim(),
        category: se.value || "default",
        tags: r,
        pinned: ne.value
      });
    }
    function wt(r) {
      typeof window < "u" && !window.confirm("确定要删除这篇保存的文章吗？") || x.deleteArticle(r);
    }
    function At(r) {
      x.togglePin(r);
    }
    function Fe(r) {
      x.copyArticleText(r);
    }
    function Me() {
      const r = le.value.trim();
      r && x.addCategory(r) && (le.value = "", G.value = !1);
    }
    function St(r) {
      F.value = r.id, M.value = r.name;
    }
    function ze(r) {
      M.value.trim() && x.renameCategory(r, M.value.trim()), F.value = null, M.value = "";
    }
    function $t(r) {
      typeof window < "u" && !window.confirm(`确定删除分组「${r.name}」吗？组内文章将归入默认分组。`) || x.deleteCategory(r.id);
    }
    const Ue = B(() => l.categories.filter((r) => r.id !== "all" && r.id !== "starred"));
    function It() {
      $e.value?.click();
    }
    function xt() {
      Ie.value?.click();
    }
    function Je(r, o) {
      re.value = r.success ? `成功导入 ${r.count} ${o}！` : r.error || "导入失败", setTimeout(() => {
        re.value = "";
      }, 3500);
    }
    function Tt(r) {
      it(r, (o) => Je($.importBackup(o), "条提示词"));
    }
    function Et(r) {
      it(r, (o) => Je(x.importBackup(o), "篇文章"));
    }
    function Ke(r) {
      return qt(i.categories, r);
    }
    const ae = h(""), ye = B(() => {
      const r = ae.value.trim().toLowerCase();
      return r ? st.value.filter(
        (o) => o.title.toLowerCase().includes(r) || o.description?.toLowerCase().includes(r) || o.sourceName?.toLowerCase().includes(r) || o.content.toLowerCase().includes(r) || o.tags.some((t) => t.toLowerCase().includes(r))
      ) : st.value;
    });
    return (r, o) => (c(), Dt(jt, null, Bt({
      "header-actions": j(() => [
        e("div", {
          class: C(["bp-top-actions", { "bp-integrated": s.embedded }])
        }, [
          f.value === "prompts" ? (c(), d(_, { key: 0 }, [
            s.embedded ? (c(), d("label", ts, [
              y(w, {
                name: "search",
                size: 13
              }),
              S(e("input", {
                "onUpdate:modelValue": o[3] || (o[3] = (t) => p(i).searchQuery = t),
                type: "search",
                placeholder: "搜索提示词…",
                "aria-label": "搜索提示词"
              }, null, 512), [
                [I, p(i).searchQuery]
              ])
            ])) : m("", !0),
            e("button", {
              type: "button",
              class: "bp-btn bp-btn-ghost",
              title: "导出备份",
              onClick: o[4] || (o[4] = (t) => p($).exportBackup())
            }, [
              y(w, {
                name: "download",
                size: 14,
                class: "bp-svg-icon"
              }),
              o[50] || (o[50] = e("span", null, "导出", -1))
            ]),
            e("button", {
              type: "button",
              class: "bp-btn bp-btn-ghost",
              title: "从文件导入",
              onClick: It
            }, [
              y(w, {
                name: "upload",
                size: 14,
                class: "bp-svg-icon"
              }),
              o[51] || (o[51] = e("span", null, "导入", -1))
            ]),
            e("button", {
              type: "button",
              class: C(["bp-btn bp-btn-primary", { active: p(i).isEditing }]),
              title: "新建提示词",
              onClick: Ve
            }, [
              y(w, {
                name: "plus",
                size: 14,
                class: "bp-svg-icon"
              }),
              e("span", null, v(s.embedded ? "新建" : "新建提示词"), 1)
            ], 2),
            e("input", {
              ref_key: "promptFileInputRef",
              ref: $e,
              type: "file",
              accept: ".json",
              style: { display: "none" },
              onChange: Tt
            }, null, 544)
          ], 64)) : f.value === "articles" ? (c(), d(_, { key: 1 }, [
            s.embedded ? (c(), d("label", ss, [
              y(w, {
                name: "search",
                size: 13
              }),
              S(e("input", {
                "onUpdate:modelValue": o[5] || (o[5] = (t) => ae.value = t),
                type: "search",
                placeholder: "搜索文章…",
                "aria-label": "搜索文章"
              }, null, 512), [
                [I, ae.value]
              ])
            ])) : m("", !0),
            e("button", {
              type: "button",
              class: "bp-btn bp-btn-ghost",
              title: "导出文章备份",
              onClick: o[6] || (o[6] = (t) => p(x).exportBackup())
            }, [
              y(w, {
                name: "download",
                size: 14,
                class: "bp-svg-icon"
              }),
              o[52] || (o[52] = e("span", null, "导出", -1))
            ]),
            e("button", {
              type: "button",
              class: "bp-btn bp-btn-ghost",
              title: "从文件导入文章",
              onClick: xt
            }, [
              y(w, {
                name: "upload",
                size: 14,
                class: "bp-svg-icon"
              }),
              o[53] || (o[53] = e("span", null, "导入", -1))
            ]),
            e("button", {
              type: "button",
              class: C(["bp-btn bp-btn-primary bp-btn-article-pri", { active: p(l).isEditing }]),
              title: "保存新文章",
              onClick: Le
            }, [
              y(w, {
                name: "plus",
                size: 14,
                class: "bp-svg-icon"
              }),
              e("span", null, v(s.embedded ? "新建" : "新建文章"), 1)
            ], 2),
            e("input", {
              ref_key: "articleFileInputRef",
              ref: Ie,
              type: "file",
              accept: ".json",
              style: { display: "none" },
              onChange: Et
            }, null, 544)
          ], 64)) : m("", !0)
        ], 2)
      ]),
      default: j(() => [
        e("div", {
          class: C(["bp-container", { "bp-integrated": s.embedded }])
        }, [
          re.value ? (c(), d("div", os, v(re.value), 1)) : m("", !0),
          p(i).statusMessage ? (c(), d("div", ns, v(p(i).statusMessage), 1)) : m("", !0),
          p(l).statusMessage ? (c(), d("div", as, v(p(l).statusMessage), 1)) : m("", !0),
          e("div", is, [
            !s.embedded || f.value !== "stickers" ? (c(), d("aside", ls, [
              s.embedded ? m("", !0) : (c(), d(_, { key: 0 }, [
                e("div", {
                  class: C(["bp-sidebar-toggle-bar", { "is-collapsed": b.value }]),
                  onClick: bt
                }, [
                  o[54] || (o[54] = e("div", { class: "bp-sidebar-toggle-title" }, [
                    e("span", { class: "bp-sidebar-toggle-icon" }, "⚡"),
                    e("strong", null, "快捷频道")
                  ], -1)),
                  e("div", rs, [
                    e("span", null, v(b.value ? "展开" : "收起"), 1),
                    e("span", cs, v(b.value ? "▾" : "▴"), 1)
                  ])
                ], 2),
                S(e("div", ds, [
                  (c(), d(_, null, T(u, (t) => e("div", {
                    key: t.id,
                    class: C(["bp-channel-wrap", t.themeClass])
                  }, [
                    e("button", {
                      type: "button",
                      class: C(["bp-channel-btn", { on: f.value === t.id }]),
                      onClick: (g) => ce(t.id)
                    }, [
                      e("div", us, [
                        e("span", bs, v(t.icon), 1),
                        e("div", gs, [
                          e("strong", null, v(t.title), 1),
                          e("small", null, v(t.subTitle), 1)
                        ])
                      ]),
                      e("span", fs, v(t.badge), 1)
                    ], 10, ps)
                  ], 2)), 64))
                ], 512), [
                  [Nt, !b.value]
                ])
              ], 64)),
              f.value === "prompts" ? (c(), d(_, { key: 1 }, [
                e("div", vs, [
                  e("div", ms, [
                    s.embedded ? m("", !0) : (c(), d("span", ys, "📁")),
                    e("div", hs, [
                      o[55] || (o[55] = e("strong", null, "提示词分组", -1)),
                      s.embedded ? m("", !0) : (c(), d("small", ks, "按自定义分组整理"))
                    ])
                  ]),
                  e("button", {
                    type: "button",
                    class: "bp-hub-add-btn",
                    title: "新增分组",
                    onClick: o[7] || (o[7] = (t) => A.value = !0)
                  }, "+")
                ]),
                A.value ? (c(), d("div", Cs, [
                  S(e("input", {
                    "onUpdate:modelValue": o[8] || (o[8] = (t) => O.value = t),
                    type: "text",
                    class: "bp-add-cat-input",
                    placeholder: "分组名称...",
                    maxlength: "16",
                    autofocus: "",
                    onKeydown: [
                      o[9] || (o[9] = (t) => p(ue)(t, Ne)),
                      o[10] || (o[10] = pe((t) => A.value = !1, ["esc"]))
                    ]
                  }, null, 544), [
                    [I, O.value]
                  ]),
                  e("button", {
                    type: "button",
                    class: "bp-btn-mini primary",
                    onClick: Ne
                  }, "✔"),
                  e("button", {
                    type: "button",
                    class: "bp-btn-mini",
                    onClick: o[11] || (o[11] = (t) => A.value = !1)
                  }, "✕")
                ])) : m("", !0),
                e("div", _s, [
                  (c(!0), d(_, null, T(p(i).categories, (t) => (c(), d("div", {
                    key: t.id,
                    class: C(["bp-folder-row", { active: p(i).activeCategoryId === t.id }])
                  }, [
                    N.value === t.id ? (c(), d("div", ws, [
                      S(e("input", {
                        "onUpdate:modelValue": o[12] || (o[12] = (g) => L.value = g),
                        type: "text",
                        class: "bp-folder-rename-input",
                        maxlength: "16",
                        autofocus: "",
                        onKeydown: [
                          (g) => p(ue)(g, () => Re(t.id)),
                          o[13] || (o[13] = pe((g) => N.value = null, ["esc"]))
                        ]
                      }, null, 40, As), [
                        [I, L.value]
                      ]),
                      e("button", {
                        type: "button",
                        class: "bp-btn-mini primary",
                        onClick: (g) => Re(t.id)
                      }, "✔", 8, Ss),
                      e("button", {
                        type: "button",
                        class: "bp-btn-mini",
                        onClick: o[14] || (o[14] = (g) => N.value = null)
                      }, "✕")
                    ])) : (c(), d("button", {
                      key: 1,
                      type: "button",
                      class: "bp-folder-btn",
                      onClick: (g) => xe(t.id)
                    }, [
                      s.embedded ? m("", !0) : (c(), d("span", Is, v(t.icon || "📁"), 1)),
                      e("span", {
                        class: "bp-folder-name",
                        title: t.name
                      }, v(t.name), 9, xs),
                      t.id === "all" ? (c(), d("span", Ts, v(p(i).prompts.length), 1)) : t.id === "starred" ? (c(), d("span", Es, v(p(i).prompts.filter((g) => g.pinned).length), 1)) : (c(), d("span", Ps, v(p(i).prompts.filter((g) => g.category === t.id).length), 1))
                    ], 8, $s)),
                    !t.isBuiltin && N.value !== t.id ? (c(), d("div", Vs, [
                      e("button", {
                        type: "button",
                        class: "bp-tool-btn",
                        title: "重命名",
                        onClick: k((g) => yt(t), ["stop"])
                      }, [
                        y(w, {
                          name: "edit",
                          size: 13,
                          class: "bp-svg-icon-sm"
                        })
                      ], 8, Ds),
                      e("button", {
                        type: "button",
                        class: "bp-tool-btn danger",
                        title: "删除",
                        onClick: k((g) => ht(t), ["stop"])
                      }, [
                        y(w, {
                          name: "trash",
                          size: 13,
                          class: "bp-svg-icon-sm"
                        })
                      ], 8, Bs)
                    ])) : m("", !0)
                  ], 2))), 128))
                ]),
                !s.embedded && p(Xe).length > 0 ? (c(), d("div", Ns, [
                  o[56] || (o[56] = e("div", { class: "bp-tags-title" }, "常用标签", -1)),
                  e("div", Rs, [
                    (c(!0), d(_, null, T(p(Xe), (t) => (c(), d("span", {
                      key: t,
                      class: C(["bp-tag-pill", { active: p(i).selectedTag === t }]),
                      onClick: (g) => ve(t)
                    }, " #" + v(t), 11, Os))), 128))
                  ])
                ])) : m("", !0)
              ], 64)) : f.value === "articles" ? (c(), d(_, { key: 2 }, [
                e("div", Ls, [
                  e("div", Fs, [
                    s.embedded ? m("", !0) : (c(), d("span", Ms, "📚")),
                    e("div", zs, [
                      o[57] || (o[57] = e("strong", null, "文章分组", -1)),
                      s.embedded ? m("", !0) : (c(), d("small", Us, "文章多级分类整理"))
                    ])
                  ]),
                  e("button", {
                    type: "button",
                    class: "bp-hub-add-btn bp-btn-indigo",
                    title: "新增文章分组",
                    onClick: o[15] || (o[15] = (t) => G.value = !0)
                  }, "+")
                ]),
                G.value ? (c(), d("div", Js, [
                  S(e("input", {
                    "onUpdate:modelValue": o[16] || (o[16] = (t) => le.value = t),
                    type: "text",
                    class: "bp-add-cat-input bp-border-indigo",
                    placeholder: "分组名称...",
                    maxlength: "16",
                    autofocus: "",
                    onKeydown: [
                      o[17] || (o[17] = (t) => p(ue)(t, Me)),
                      o[18] || (o[18] = pe((t) => G.value = !1, ["esc"]))
                    ]
                  }, null, 544), [
                    [I, le.value]
                  ]),
                  e("button", {
                    type: "button",
                    class: "bp-btn-mini primary bp-bg-indigo",
                    onClick: Me
                  }, "✔"),
                  e("button", {
                    type: "button",
                    class: "bp-btn-mini",
                    onClick: o[19] || (o[19] = (t) => G.value = !1)
                  }, "✕")
                ])) : m("", !0),
                e("div", Ks, [
                  (c(!0), d(_, null, T(p(l).categories, (t) => (c(), d("div", {
                    key: t.id,
                    class: C(["bp-folder-row bp-row-indigo", { active: p(l).activeCategoryId === t.id }])
                  }, [
                    F.value === t.id ? (c(), d("div", js, [
                      S(e("input", {
                        "onUpdate:modelValue": o[20] || (o[20] = (g) => M.value = g),
                        type: "text",
                        class: "bp-folder-rename-input",
                        maxlength: "16",
                        autofocus: "",
                        onKeydown: [
                          (g) => p(ue)(g, () => ze(t.id)),
                          o[21] || (o[21] = pe((g) => F.value = null, ["esc"]))
                        ]
                      }, null, 40, Qs), [
                        [I, M.value]
                      ]),
                      e("button", {
                        type: "button",
                        class: "bp-btn-mini primary bp-bg-indigo",
                        onClick: (g) => ze(t.id)
                      }, "✔", 8, Ys),
                      e("button", {
                        type: "button",
                        class: "bp-btn-mini",
                        onClick: o[22] || (o[22] = (g) => F.value = null)
                      }, "✕")
                    ])) : (c(), d("button", {
                      key: 1,
                      type: "button",
                      class: "bp-folder-btn",
                      onClick: (g) => gt(t.id)
                    }, [
                      s.embedded ? m("", !0) : (c(), d("span", Zs, v(t.icon || "📑"), 1)),
                      e("span", {
                        class: "bp-folder-name",
                        title: t.name
                      }, v(t.name), 9, qs),
                      t.id === "all" ? (c(), d("span", Hs, v(p(l).articles.length), 1)) : t.id === "starred" ? (c(), d("span", Ws, v(p(l).articles.filter((g) => g.pinned).length), 1)) : (c(), d("span", Xs, v(p(l).articles.filter((g) => g.category === t.id).length), 1))
                    ], 8, Gs)),
                    !t.isBuiltin && F.value !== t.id ? (c(), d("div", eo, [
                      e("button", {
                        type: "button",
                        class: "bp-tool-btn",
                        title: "重命名",
                        onClick: k((g) => St(t), ["stop"])
                      }, [
                        y(w, {
                          name: "edit",
                          size: 13,
                          class: "bp-svg-icon-sm"
                        })
                      ], 8, to),
                      e("button", {
                        type: "button",
                        class: "bp-tool-btn danger",
                        title: "删除",
                        onClick: k((g) => $t(t), ["stop"])
                      }, [
                        y(w, {
                          name: "trash",
                          size: 13,
                          class: "bp-svg-icon-sm"
                        })
                      ], 8, so)
                    ])) : m("", !0)
                  ], 2))), 128))
                ]),
                !s.embedded && p(ot).length > 0 ? (c(), d("div", oo, [
                  o[58] || (o[58] = e("div", { class: "bp-tags-title" }, "文章标签", -1)),
                  e("div", no, [
                    (c(!0), d(_, null, T(p(ot), (t) => (c(), d("span", {
                      key: t,
                      class: C(["bp-tag-pill bp-tag-indigo", { active: p(l).selectedTag === t }]),
                      onClick: (g) => Te(t)
                    }, " #" + v(t), 11, ao))), 128))
                  ])
                ])) : m("", !0)
              ], 64)) : m("", !0)
            ])) : m("", !0),
            f.value === "prompts" ? (c(), d("main", io, [
              e("div", lo, [
                e("div", ro, [
                  e("span", null, [
                    o[59] || (o[59] = E("共 ", -1)),
                    e("strong", null, v(p(we).length), 1),
                    o[60] || (o[60] = E(" 条提示词", -1))
                  ]),
                  p(i).selectedTag ? (c(), d("span", co, [
                    E(" 标签: #" + v(p(i).selectedTag) + " ", 1),
                    e("button", {
                      type: "button",
                      class: "bp-tag-close",
                      onClick: o[23] || (o[23] = (t) => p(i).selectedTag = null)
                    }, "✕")
                  ])) : m("", !0)
                ])
              ]),
              p(we).length === 0 ? (c(), d("div", po, [
                s.embedded ? (c(), d("div", uo, [
                  y(w, {
                    name: "file-text",
                    size: 23
                  })
                ])) : (c(), d("div", bo, "🎒")),
                e("h3", go, v(p(i).searchQuery.trim() || p(i).selectedTag ? "没有匹配的提示词" : "暂无提示词"), 1),
                p(i).searchQuery.trim() || p(i).selectedTag ? (c(), d("p", fo, "试试更换搜索词或清除标签筛选。")) : (c(), d("p", vo, [...o[61] || (o[61] = [
                  E("把常用的系统提示、模板指令和 ", -1),
                  e("code", null, "{{变量}}", -1),
                  E(" 存在这里，随时一键调用。", -1)
                ])])),
                e("button", {
                  type: "button",
                  class: "bp-btn bp-btn-primary",
                  onClick: Ve
                }, "新建提示词")
              ])) : (c(), d("div", mo, [
                (c(!0), d(_, null, T(p(we), (t) => (c(), d("article", {
                  key: t.id,
                  class: C(["bp-card", {
                    "bp-compact-card": s.embedded,
                    "is-pinned": t.pinned,
                    "is-selected": p(i).editingPrompt?.id === t.id
                  }]),
                  onClick: (g) => s.embedded && me(t)
                }, [
                  s.embedded ? (c(), d(_, { key: 0 }, [
                    e("div", ho, [
                      e("h4", {
                        class: "bp-compact-title",
                        title: t.title
                      }, v(t.title), 9, ko),
                      e("div", {
                        class: "bp-compact-actions",
                        onClick: o[24] || (o[24] = k(() => {
                        }, ["stop"]))
                      }, [
                        p(P)(t.content).length > 0 ? (c(), d("button", {
                          key: 0,
                          type: "button",
                          class: "bp-compact-icon-btn accent",
                          title: "填充变量并使用",
                          onClick: k((g) => de(t), ["stop"])
                        }, [
                          y(w, {
                            name: "zap",
                            size: 13
                          })
                        ], 8, Co)) : m("", !0),
                        e("button", {
                          type: "button",
                          class: C(["bp-compact-icon-btn", { success: p(i).copySuccessId === t.id }]),
                          title: p(i).copySuccessId === t.id ? "已复制" : "复制提示词",
                          onClick: k((g) => Ee(t), ["stop"])
                        }, [
                          y(w, {
                            name: p(i).copySuccessId === t.id ? "check" : "copy",
                            size: 13
                          }, null, 8, ["name"])
                        ], 10, _o),
                        e("button", {
                          type: "button",
                          class: "bp-compact-icon-btn",
                          title: "编辑提示词",
                          onClick: k((g) => me(t), ["stop"])
                        }, [
                          y(w, {
                            name: "edit",
                            size: 13
                          })
                        ], 8, wo),
                        e("button", {
                          type: "button",
                          class: "bp-compact-icon-btn danger",
                          title: "删除提示词",
                          onClick: k((g) => De(t.id), ["stop"])
                        }, [
                          y(w, {
                            name: "trash",
                            size: 13
                          })
                        ], 8, Ao)
                      ])
                    ]),
                    e("p", {
                      class: "bp-compact-desc",
                      title: t.description || t.content
                    }, v(t.description || t.content || "暂无内容描述"), 9, So),
                    e("div", $o, [
                      e("button", {
                        type: "button",
                        class: "bp-compact-folder-chip",
                        title: `查看分组「${Ke(t.category)}」`,
                        onClick: k((g) => xe(t.category || "default"), ["stop"])
                      }, [
                        y(w, {
                          name: "folder",
                          size: 11
                        }),
                        e("span", null, v(Ke(t.category)), 1)
                      ], 8, Io),
                      (c(!0), d(_, null, T(t.tags, (g) => (c(), d("span", {
                        key: g,
                        class: "bp-compact-tag-chip",
                        onClick: k((K) => ve(g), ["stop"])
                      }, "#" + v(g), 9, xo))), 128)),
                      (c(!0), d(_, null, T(p(P)(t.content), (g) => (c(), d("span", {
                        key: g,
                        class: "bp-compact-var-chip",
                        title: `点击填充变量 ${g}`,
                        onClick: k((K) => de(t), ["stop"])
                      }, "{{" + v(g) + "}}", 9, To))), 128))
                    ]),
                    e("div", Eo, [
                      e("div", Po, [
                        e("span", Vo, [
                          e("i", {
                            class: C(["bp-compact-dot", { hasVars: p(P)(t.content).length > 0 }])
                          }, null, 2),
                          e("span", null, v(p(P)(t.content).length > 0 ? `${p(P)(t.content).length} 变量` : "Prompt"), 1)
                        ]),
                        e("button", {
                          type: "button",
                          class: C(["bp-compact-star", { active: t.pinned }]),
                          title: t.pinned ? "取消置顶" : "星标置顶",
                          onClick: k((g) => Be(t.id), ["stop"])
                        }, [
                          e("span", null, v(t.pinned ? "★" : "☆"), 1),
                          t.useCount ? (c(), d("span", Bo, v(t.useCount), 1)) : m("", !0)
                        ], 10, Do)
                      ]),
                      e("div", No, [
                        p(i).copySuccessId === t.id ? (c(), d("span", Ro, "已复制")) : (c(), d("span", Oo, v(p(Gt)(t.updatedAt)), 1))
                      ])
                    ])
                  ], 64)) : (c(), d(_, { key: 1 }, [
                    e("div", Lo, [
                      e("div", Fo, [
                        e("button", {
                          type: "button",
                          class: C(["bp-pin-btn", { active: t.pinned }]),
                          title: t.pinned ? "取消置顶" : "星标置顶",
                          onClick: k((g) => Be(t.id), ["stop"])
                        }, v(t.pinned ? "★" : "☆"), 11, Mo),
                        e("h4", {
                          class: "bp-card-title",
                          title: t.title
                        }, v(t.title), 9, zo)
                      ]),
                      e("div", Uo, [
                        e("button", {
                          type: "button",
                          class: "bp-action-btn edit",
                          title: "编辑提示词",
                          onClick: k((g) => me(t), ["stop"])
                        }, "✏️", 8, Jo),
                        e("button", {
                          type: "button",
                          class: "bp-action-btn delete",
                          title: "删除提示词",
                          onClick: k((g) => De(t.id), ["stop"])
                        }, "🗑️", 8, Ko)
                      ])
                    ]),
                    t.description ? (c(), d("p", jo, v(t.description), 1)) : m("", !0),
                    e("div", {
                      class: "bp-card-preview",
                      title: t.content
                    }, [
                      e("pre", null, [
                        e("code", null, v(t.content), 1)
                      ])
                    ], 8, Qo),
                    p(P)(t.content).length > 0 ? (c(), d("div", Yo, [
                      o[62] || (o[62] = e("span", { class: "bp-vars-hint" }, "变量:", -1)),
                      (c(!0), d(_, null, T(p(P)(t.content), (g) => (c(), d("span", {
                        key: g,
                        class: "bp-var-pill",
                        title: `在无模态侧栏中填充: ${g}`,
                        onClick: k((K) => de(t), ["stop"])
                      }, " {{" + v(g) + "}} ", 9, Go))), 128))
                    ])) : m("", !0),
                    e("div", Zo, [
                      e("div", qo, [
                        (c(!0), d(_, null, T(t.tags, (g) => (c(), d("span", {
                          key: g,
                          class: "bp-tag-micro",
                          onClick: k((K) => ve(g), ["stop"])
                        }, "#" + v(g), 9, Ho))), 128))
                      ]),
                      e("div", Wo, [
                        p(i).copySuccessId === t.id ? (c(), d("span", Xo, "✓ 已复制!")) : m("", !0),
                        p(P)(t.content).length > 0 ? (c(), d("button", {
                          key: 1,
                          type: "button",
                          class: "bp-btn-use",
                          title: "填充变量并复制",
                          onClick: k((g) => de(t), ["stop"])
                        }, " ⚡ 填充使用 ", 8, en)) : m("", !0),
                        e("button", {
                          type: "button",
                          class: C(["bp-btn-copy", { success: p(i).copySuccessId === t.id }]),
                          title: "直接复制提示词文本",
                          onClick: k((g) => Ee(t), ["stop"])
                        }, v(p(i).copySuccessId === t.id ? "已复制" : "复制"), 11, tn)
                      ])
                    ])
                  ], 64))
                ], 10, yo))), 128))
              ]))
            ])) : f.value === "articles" ? (c(), d("main", sn, [
              e("div", on, [
                e("div", nn, [
                  e("span", null, [
                    o[63] || (o[63] = E("共 ", -1)),
                    e("strong", null, v(ye.value.length), 1),
                    o[64] || (o[64] = E(" 篇文章", -1))
                  ]),
                  p(l).selectedTag ? (c(), d("span", an, [
                    E(" 标签: #" + v(p(l).selectedTag) + " ", 1),
                    e("button", {
                      type: "button",
                      class: "bp-tag-close",
                      onClick: o[25] || (o[25] = (t) => p(l).selectedTag = null)
                    }, "✕")
                  ])) : m("", !0)
                ])
              ]),
              ye.value.length === 0 ? (c(), d("div", ln, [
                s.embedded ? (c(), d("div", rn, [
                  y(w, {
                    name: "book-open",
                    size: 23
                  })
                ])) : (c(), d("div", cn, "📑")),
                e("h3", dn, v(ae.value.trim() || p(l).selectedTag ? "没有匹配的文章" : "暂无保存文章"), 1),
                e("p", pn, v(ae.value.trim() || p(l).selectedTag ? "试试更换搜索词或清除标签筛选。" : "把有价值的深度长文、技术资料或视频分析笔记存在这里，随时离线阅读。"), 1),
                e("button", {
                  type: "button",
                  class: "bp-btn bp-btn-primary bp-btn-indigo",
                  onClick: Le
                }, "保存文章")
              ])) : (c(), d("div", un, [
                (c(!0), d(_, null, T(ye.value, (t) => (c(), d("article", {
                  key: t.id,
                  class: C(["bp-card bp-card-article", {
                    "is-pinned": t.pinned,
                    "is-selected": p(l).editingArticle?.id === t.id || p(l).readingArticle?.id === t.id
                  }])
                }, [
                  e("div", bn, [
                    e("div", gn, [
                      e("button", {
                        type: "button",
                        class: C(["bp-pin-btn", { active: t.pinned }]),
                        title: t.pinned ? "取消置顶" : "星标置顶",
                        onClick: k((g) => At(t.id), ["stop"])
                      }, v(t.pinned ? "★" : "☆"), 11, fn),
                      e("h4", {
                        class: "bp-card-title",
                        title: t.title
                      }, v(t.title), 9, vn)
                    ]),
                    e("div", mn, [
                      t.url ? (c(), d("a", {
                        key: 0,
                        href: t.url,
                        target: "_blank",
                        rel: "noreferrer",
                        class: "bp-action-btn",
                        title: "在浏览器中打开原文"
                      }, " ↗ ", 8, yn)) : m("", !0),
                      e("button", {
                        type: "button",
                        class: "bp-action-btn edit",
                        title: "编辑文章",
                        onClick: k((g) => kt(t), ["stop"])
                      }, [
                        y(w, {
                          name: "edit",
                          size: 13,
                          class: "bp-svg-icon-sm"
                        })
                      ], 8, hn),
                      e("button", {
                        type: "button",
                        class: "bp-action-btn delete",
                        title: "删除文章",
                        onClick: k((g) => wt(t.id), ["stop"])
                      }, [
                        y(w, {
                          name: "trash",
                          size: 13,
                          class: "bp-svg-icon-sm"
                        })
                      ], 8, kn)
                    ])
                  ]),
                  t.sourceName || t.updatedAt ? (c(), d("div", Cn, [
                    t.sourceName ? (c(), d("span", _n, v(s.embedded ? t.sourceName : `📰 ${t.sourceName}`), 1)) : m("", !0),
                    e("span", wn, v(s.embedded ? p(nt)(t.updatedAt) : `🕒 ${p(nt)(t.updatedAt)}`), 1)
                  ])) : m("", !0),
                  t.description ? (c(), d("p", An, v(t.description), 1)) : m("", !0),
                  e("div", Sn, [
                    y(p(n), {
                      class: "bp-preview-md",
                      content: p(Zt)(t.content)
                    }, null, 8, ["content"])
                  ]),
                  e("div", $n, [
                    e("div", In, [
                      (c(!0), d(_, null, T(t.tags, (g) => (c(), d("span", {
                        key: g,
                        class: "bp-tag-micro",
                        onClick: k((K) => Te(g), ["stop"])
                      }, "#" + v(g), 9, xn))), 128))
                    ]),
                    e("div", Tn, [
                      p(l).copySuccessId === t.id ? (c(), d("span", En, "✓ 已复制!")) : m("", !0),
                      e("button", {
                        type: "button",
                        class: "bp-btn-read",
                        title: "阅读全文",
                        onClick: k((g) => Ct(t), ["stop"])
                      }, v(s.embedded ? "阅读全文" : "📖 阅读全文"), 9, Pn),
                      e("button", {
                        type: "button",
                        class: C(["bp-btn-copy", { success: p(l).copySuccessId === t.id }]),
                        title: "复制文章全文",
                        onClick: k((g) => Fe(t), ["stop"])
                      }, v(p(l).copySuccessId === t.id ? "已复制" : "复制"), 11, Vn)
                    ])
                  ])
                ], 2))), 128))
              ]))
            ])) : f.value === "stickers" ? (c(), d("main", Dn, [
              y(Lt, {
                "dock-owned": "",
                active: f.value === "stickers"
              }, null, 8, ["active"])
            ])) : m("", !0),
            y(ke, { name: "drawer-slide" }, {
              default: j(() => [
                p(i).isEditing && f.value === "prompts" ? (c(), d("aside", Bn, [
                  e("header", Nn, [
                    e("h3", Rn, v(p(i).editingPrompt?.id ? s.embedded ? "编辑提示词" : "✏️ 编辑提示词" : s.embedded ? "新建提示词" : "➕ 新建提示词"), 1),
                    e("button", {
                      type: "button",
                      class: "bp-btn-icon",
                      title: "收起",
                      onClick: o[26] || (o[26] = (t) => p($).closeEditor())
                    }, "✕")
                  ]),
                  e("div", On, [
                    e("div", Ln, [
                      o[65] || (o[65] = e("label", { class: "bp-form-label" }, "提示词标题 *", -1)),
                      S(e("input", {
                        "onUpdate:modelValue": o[27] || (o[27] = (t) => z.value = t),
                        type: "text",
                        class: "bp-form-input",
                        placeholder: "例如：自研架构评审准则",
                        maxlength: "64"
                      }, null, 512), [
                        [I, z.value]
                      ])
                    ]),
                    e("div", Fn, [
                      e("div", Mn, [
                        o[66] || (o[66] = e("label", { class: "bp-form-label" }, "所属分组", -1)),
                        y(Ye, {
                          modelValue: q.value,
                          "onUpdate:modelValue": o[28] || (o[28] = (t) => q.value = t),
                          options: Oe.value.map((t) => ({ value: t.id, label: t.name }))
                        }, null, 8, ["modelValue", "options"])
                      ]),
                      e("div", zn, [
                        e("label", Un, [
                          S(e("input", {
                            "onUpdate:modelValue": o[29] || (o[29] = (t) => W.value = t),
                            type: "checkbox"
                          }, null, 512), [
                            [je, W.value]
                          ]),
                          o[67] || (o[67] = e("span", null, "星标置顶", -1))
                        ])
                      ])
                    ]),
                    e("div", Jn, [
                      o[68] || (o[68] = e("label", { class: "bp-form-label" }, "简介与用途（可选）", -1)),
                      S(e("input", {
                        "onUpdate:modelValue": o[30] || (o[30] = (t) => Z.value = t),
                        type: "text",
                        class: "bp-form-input",
                        placeholder: "简短描述该 Prompt 适合什么场景",
                        maxlength: "128"
                      }, null, 512), [
                        [I, Z.value]
                      ])
                    ]),
                    e("div", Kn, [
                      o[70] || (o[70] = e("div", { class: "bp-label-row" }, [
                        e("label", { class: "bp-form-label" }, "正文内容 *"),
                        e("span", { class: "bp-label-tip" }, [
                          E("支持 "),
                          e("code", null, "{{变量}}"),
                          E(" 动态占位符")
                        ])
                      ], -1)),
                      S(e("textarea", {
                        "onUpdate:modelValue": o[31] || (o[31] = (t) => R.value = t),
                        class: "bp-form-input bp-textarea-main",
                        placeholder: "在此输入完整的提示词内容..."
                      }, null, 512), [
                        [I, R.value]
                      ]),
                      Pe.value.length > 0 ? (c(), d("div", jn, [
                        o[69] || (o[69] = e("span", null, "检测到变量：", -1)),
                        (c(!0), d(_, null, T(Pe.value, (t) => (c(), d("span", {
                          key: t,
                          class: "bp-var-pill mini"
                        }, "{{" + v(t) + "}}", 1))), 128))
                      ])) : m("", !0)
                    ]),
                    e("div", Qn, [
                      o[71] || (o[71] = e("label", { class: "bp-form-label" }, "标签（用逗号或空格隔开）", -1)),
                      S(e("input", {
                        "onUpdate:modelValue": o[32] || (o[32] = (t) => H.value = t),
                        type: "text",
                        class: "bp-form-input",
                        placeholder: "例如：架构设计, 审查清单"
                      }, null, 512), [
                        [I, H.value]
                      ])
                    ])
                  ]),
                  e("footer", Yn, [
                    e("button", {
                      type: "button",
                      class: "bp-btn bp-btn-ghost",
                      onClick: o[33] || (o[33] = (t) => p($).closeEditor())
                    }, "取消"),
                    e("button", {
                      type: "button",
                      class: "bp-btn bp-btn-primary",
                      onClick: mt
                    }, "保存提示词")
                  ])
                ])) : m("", !0)
              ]),
              _: 1
            }),
            y(ke, { name: "drawer-slide" }, {
              default: j(() => [
                p(i).isVariableDialogOpen && f.value === "prompts" ? (c(), d("aside", Gn, [
                  e("header", Zn, [
                    e("h3", qn, v(s.embedded ? "填充变量" : "⚡ 快速填充变量"), 1),
                    e("button", {
                      type: "button",
                      class: "bp-btn-icon",
                      title: "关闭",
                      onClick: o[34] || (o[34] = (t) => p($).closeVariableDialog())
                    }, "✕")
                  ]),
                  e("div", Hn, [
                    e("p", Wn, [
                      o[72] || (o[72] = E("正在使用：", -1)),
                      e("strong", null, v(p(i).variableTargetPrompt?.title), 1)
                    ]),
                    e("div", Xn, [
                      (c(!0), d(_, null, T(p(i).variableFormValues, (t, g) => (c(), d("div", {
                        key: g,
                        class: "bp-form-group"
                      }, [
                        e("label", ea, "{{" + v(g) + "}}", 1),
                        S(e("textarea", {
                          "onUpdate:modelValue": (K) => p(i).variableFormValues[g] = K,
                          class: "bp-form-input bp-textarea-small",
                          placeholder: `请输入 ${g} 的具体内容...`,
                          rows: "2"
                        }, null, 8, ta), [
                          [I, p(i).variableFormValues[g]]
                        ])
                      ]))), 128))
                    ]),
                    e("div", sa, [
                      o[73] || (o[73] = e("div", { class: "bp-preview-header" }, "实时合并预览", -1)),
                      e("pre", oa, [
                        e("code", null, v(vt.value), 1)
                      ])
                    ])
                  ]),
                  e("footer", na, [
                    e("button", {
                      type: "button",
                      class: "bp-btn bp-btn-ghost",
                      onClick: o[35] || (o[35] = (t) => p($).closeVariableDialog())
                    }, "取消"),
                    e("button", {
                      type: "button",
                      class: "bp-btn bp-btn-primary",
                      onClick: ft
                    }, "一键复制填充内容")
                  ])
                ])) : m("", !0)
              ]),
              _: 1
            }),
            y(ke, { name: "drawer-slide" }, {
              default: j(() => [
                p(l).isEditing && f.value === "articles" ? (c(), d("aside", aa, [
                  e("header", ia, [
                    e("h3", la, v(p(l).editingArticle?.id ? s.embedded ? "编辑文章" : "✏️ 编辑文章" : s.embedded ? "保存新文章" : "➕ 保存新文章"), 1),
                    e("button", {
                      type: "button",
                      class: "bp-btn-icon",
                      title: "收起",
                      onClick: o[36] || (o[36] = (t) => p(x).closeEditor())
                    }, "✕")
                  ]),
                  e("div", ra, [
                    e("div", ca, [
                      o[74] || (o[74] = e("label", { class: "bp-form-label" }, "文章标题 *", -1)),
                      S(e("input", {
                        "onUpdate:modelValue": o[37] || (o[37] = (t) => U.value = t),
                        type: "text",
                        class: "bp-form-input",
                        placeholder: "例如：a16z 提出 B2A 经济架构深度解析",
                        maxlength: "128"
                      }, null, 512), [
                        [I, U.value]
                      ])
                    ]),
                    e("div", da, [
                      e("div", pa, [
                        o[75] || (o[75] = e("label", { class: "bp-form-label" }, "所属分组", -1)),
                        y(Ye, {
                          modelValue: se.value,
                          "onUpdate:modelValue": o[38] || (o[38] = (t) => se.value = t),
                          options: Ue.value.map((t) => ({ value: t.id, label: t.name }))
                        }, null, 8, ["modelValue", "options"])
                      ]),
                      e("div", ua, [
                        e("label", ba, [
                          S(e("input", {
                            "onUpdate:modelValue": o[39] || (o[39] = (t) => ne.value = t),
                            type: "checkbox"
                          }, null, 512), [
                            [je, ne.value]
                          ]),
                          o[76] || (o[76] = e("span", null, "星标置顶", -1))
                        ])
                      ])
                    ]),
                    e("div", ga, [
                      e("div", fa, [
                        o[77] || (o[77] = e("label", { class: "bp-form-label" }, "原文网址（可选）", -1)),
                        S(e("input", {
                          "onUpdate:modelValue": o[40] || (o[40] = (t) => X.value = t),
                          type: "url",
                          class: "bp-form-input",
                          placeholder: "https://..."
                        }, null, 512), [
                          [I, X.value]
                        ])
                      ]),
                      e("div", va, [
                        o[78] || (o[78] = e("label", { class: "bp-form-label" }, "来源 / 作者（可选）", -1)),
                        S(e("input", {
                          "onUpdate:modelValue": o[41] || (o[41] = (t) => ee.value = t),
                          type: "text",
                          class: "bp-form-input",
                          placeholder: "例如：a16z News"
                        }, null, 512), [
                          [I, ee.value]
                        ])
                      ])
                    ]),
                    e("div", ma, [
                      o[79] || (o[79] = e("label", { class: "bp-form-label" }, "核心摘要与推荐理由（可选）", -1)),
                      S(e("input", {
                        "onUpdate:modelValue": o[42] || (o[42] = (t) => te.value = t),
                        type: "text",
                        class: "bp-form-input",
                        placeholder: "一句话提炼文章核心看点...",
                        maxlength: "256"
                      }, null, 512), [
                        [I, te.value]
                      ])
                    ]),
                    e("div", ya, [
                      o[80] || (o[80] = e("label", { class: "bp-form-label" }, "文章正文内容 *", -1)),
                      S(e("textarea", {
                        "onUpdate:modelValue": o[43] || (o[43] = (t) => J.value = t),
                        class: "bp-form-input bp-textarea-main",
                        placeholder: "在此粘贴或撰写完整的文章长文本或 Markdown 内容..."
                      }, null, 512), [
                        [I, J.value]
                      ])
                    ]),
                    e("div", ha, [
                      o[81] || (o[81] = e("label", { class: "bp-form-label" }, "标签（用逗号或空格隔开）", -1)),
                      S(e("input", {
                        "onUpdate:modelValue": o[44] || (o[44] = (t) => oe.value = t),
                        type: "text",
                        class: "bp-form-input",
                        placeholder: "例如：AI, 产业观察, 商业模式"
                      }, null, 512), [
                        [I, oe.value]
                      ])
                    ])
                  ]),
                  e("footer", ka, [
                    e("button", {
                      type: "button",
                      class: "bp-btn bp-btn-ghost",
                      onClick: o[45] || (o[45] = (t) => p(x).closeEditor())
                    }, "取消"),
                    e("button", {
                      type: "button",
                      class: "bp-btn bp-btn-primary bp-btn-indigo",
                      onClick: _t
                    }, "保存文章")
                  ])
                ])) : m("", !0)
              ]),
              _: 1
            }),
            y(p(a), {
              visible: p(l).isReading && f.value === "articles",
              embedded: s.embedded,
              article: p(l).readingArticle,
              onClose: o[46] || (o[46] = (t) => p(x).closeReader()),
              onCopy: Fe
            }, null, 8, ["visible", "embedded", "article"])
          ])
        ], 2)
      ]),
      _: 2
    }, [
      s.embedded ? {
        name: "header-tabs",
        fn: j(() => [
          e("nav", Ht, [
            e("button", {
              type: "button",
              role: "tab",
              "aria-selected": f.value === "prompts",
              class: C(["bp-seg-tab", { active: f.value === "prompts" }]),
              onClick: o[0] || (o[0] = (t) => ce("prompts"))
            }, [
              o[47] || (o[47] = e("span", null, "提示词", -1)),
              e("small", null, v(p(i).prompts.length), 1)
            ], 10, Wt),
            e("button", {
              type: "button",
              role: "tab",
              "aria-selected": f.value === "articles",
              class: C(["bp-seg-tab", { active: f.value === "articles" }]),
              onClick: o[1] || (o[1] = (t) => ce("articles"))
            }, [
              o[48] || (o[48] = e("span", null, "文章", -1)),
              e("small", null, v(p(l).articles.length), 1)
            ], 10, Xt),
            e("button", {
              type: "button",
              role: "tab",
              "aria-selected": f.value === "stickers",
              class: C(["bp-seg-tab", { active: f.value === "stickers" }]),
              onClick: o[2] || (o[2] = (t) => ce("stickers"))
            }, [...o[49] || (o[49] = [
              e("span", null, "表情包", -1)
            ])], 10, es)
          ])
        ]),
        key: "0"
      } : void 0
    ]), 1024));
  }
}), _a = /* @__PURE__ */ rt(Ca, [["__scopeId", "data-v-adfa8547"]]), Pa = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: _a
}, Symbol.toStringTag, { value: "Module" }));
export {
  Pa as B,
  nt as f
};
