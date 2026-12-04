import { d as ze, w as qe, o as Ge, e as Ke, f as a, l as ue, T as Ne, u as De, z as re, h as l, k as W, g as d, p as le, v as de, j as I, q as A, B as vt, t as b, F as E, i as O, Q as ft, b as v, s as H, x as Y, A as _e, m as Me, n as mt, E as se } from "./vendor-vue-CDQTI_pw.js";
import { A as He } from "./AppWindowFrame-0zygMZBI.js";
/* empty css                                                                             */
import "./window-manager.store-DYh1bOf9.js";
import { u as pt } from "./InlineEditStatus.vue_vue_type_style_index_0_scoped_c63d0c6d_lang-Db4hlMrS.js";
import { _ as Oe } from "./_plugin-vue_export-helper-DUfK8-rK.js";
import { n as kt } from "./store-Bxhyr6qO.js";
import { a as We } from "./LauncherTileContent-y5xWMh8H.js";
import { g as Ee, h as bt, i as je, s as gt, r as yt, p as ht, j as wt, k as Ue, l as Ie, m as Pe, o as Ae, q as Ve, u as Ct } from "./main-CFOFbZ3e.js";
function be(c) {
  const g = c.trim();
  if (!g)
    throw new Error("请输入网站地址。");
  const y = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(g) ? g : `https://${g}`;
  let i;
  try {
    i = new URL(y);
  } catch {
    throw new Error("网址格式不正确，请输入有效的 HTTP(S) 网址。");
  }
  if (!["http:", "https:"].includes(i.protocol) || i.username || i.password)
    throw new Error("仅支持不含账号密码的 HTTP(S) 网址。");
  return i.href;
}
function ge(c) {
  try {
    const g = new URL(be(c)), o = g.hostname.replace(/^www\./i, ""), y = g.pathname.split("/").filter(Boolean)[0];
    return y ? `${o} / ${y}` : o;
  } catch {
    return c.trim();
  }
}
function $t(c) {
  const g = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(c);
  return g ? g[1].replace(/\s+/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim().slice(0, 100) : "";
}
function xt(c) {
  if (!c) return [];
  function g(o, y) {
    const i = o.items.filter(
      (w) => w.kind === "folder"
    ), m = o.items.filter((w) => w.kind === "link");
    return {
      id: o.id,
      parentId: o.parentId,
      title: o.title,
      path: o.path,
      depth: y,
      directLinkCount: m.length,
      totalCount: o.count,
      isLooseRoot: o.id === c.id,
      children: i.map((w) => g(w, y + 1))
    };
  }
  return c.sections.map((o) => g(o, 0));
}
function It(c) {
  const g = [];
  function o(y) {
    for (const i of y) {
      const m = i.depth > 0 ? `${"　".repeat(i.depth)}└ ` : "";
      g.push({
        id: i.id,
        title: i.title,
        label: `${m}${i.title}`,
        depth: i.depth,
        isLooseRoot: i.isLooseRoot
      }), i.children.length && o(i.children);
    }
  }
  return o(c), g;
}
function Dt(c, g, o, y, i) {
  if (!c) return [];
  const m = y.trim().toLowerCase();
  if (i === "category") {
    const k = g.get(o);
    if (!k) return [];
    const C = [];
    for (const T of k.items)
      T.kind === "link" && (!m || T.title.toLowerCase().includes(m) || T.url.toLowerCase().includes(m)) && C.push({
        link: T,
        categoryId: k.id,
        categoryTitle: k.title,
        categoryPath: k.path
      });
    return C;
  }
  const w = [], h = /* @__PURE__ */ new Set();
  function S(k) {
    for (const C of k.items)
      if (C.kind === "link") {
        if (h.has(C.id)) continue;
        (!m || C.title.toLowerCase().includes(m) || C.url.toLowerCase().includes(m) || k.title.toLowerCase().includes(m)) && (h.add(C.id), w.push({
          link: C,
          categoryId: k.id,
          categoryTitle: k.title,
          categoryPath: k.path
        }));
      } else
        S(C);
  }
  for (const k of c.sections)
    S(k);
  return w;
}
function Tt(c) {
  if (!c) return [];
  const g = c.items.filter(
    (i) => i.kind === "link"
  ), o = c.items.filter(
    (i) => i.kind === "folder"
  ), y = [];
  (g.length > 0 || o.length === 0) && y.push({
    id: c.id,
    title: o.length > 0 ? "默认" : c.title,
    path: c.path,
    isRootGroup: !0,
    links: g,
    nestedFolders: []
  });
  for (const i of o)
    y.push({
      id: i.id,
      title: i.title,
      path: i.path,
      isRootGroup: !1,
      links: i.items.filter((m) => m.kind === "link"),
      nestedFolders: i.items.filter(
        (m) => m.kind === "folder"
      )
    });
  return y;
}
function Lt(c) {
  const g = /* @__PURE__ */ new Map();
  for (const o of c) {
    let y = g.get(o.categoryId);
    y || (y = {
      id: o.categoryId,
      title: o.categoryPath || o.categoryTitle,
      path: o.categoryPath,
      isRootGroup: !1,
      links: [],
      nestedFolders: []
    }, g.set(o.categoryId, y)), y.links.push(o.link);
  }
  return [...g.values()];
}
const Bt = { class: "di-head-title" }, Rt = {
  class: "di-head-badge",
  "aria-hidden": "true"
}, St = { class: "di-head-text" }, Ft = { class: "di-category-chip" }, _t = { class: "di-top-row" }, Mt = {
  class: "di-icon-preview",
  title: "网站图标预览"
}, Et = ["src"], Ut = { class: "di-name-col" }, Pt = { class: "di-input-wrap" }, At = ["disabled"], Vt = { class: "di-section" }, zt = { class: "di-icon-btn-row" }, qt = ["disabled"], Gt = ["disabled"], Kt = ["disabled"], Nt = ["disabled"], Ht = {
  key: 0,
  class: "di-inline-subbox"
}, Ot = ["onKeydown"], Wt = { class: "di-section" }, jt = { class: "di-input-wrap" }, Xt = ["disabled"], Yt = { class: "di-url-actions" }, Qt = ["disabled"], Zt = ["disabled"], Jt = {
  key: 0,
  class: "di-tabs-box"
}, el = {
  key: 0,
  class: "di-hint"
}, tl = {
  key: 1,
  class: "di-hint"
}, ll = {
  key: 2,
  class: "di-tabs-list"
}, nl = ["title", "onClick"], il = { class: "di-tab-title" }, ol = { class: "di-tab-url" }, al = { class: "di-section" }, sl = ["disabled"], ul = ["value"], rl = {
  key: 0,
  class: "di-error",
  role: "alert"
}, dl = {
  key: 1,
  class: "di-hint"
}, cl = { class: "di-footer" }, vl = ["disabled"], fl = ["disabled"], ml = /* @__PURE__ */ ze({
  __name: "DawnItemDialog",
  props: {
    open: { type: Boolean },
    mode: {},
    link: {},
    defaultCategoryId: {},
    prefillUrl: {},
    prefillTitle: {},
    categories: {},
    saving: { type: Boolean }
  },
  emits: ["close", "submit"],
  setup(c, { emit: g }) {
    const o = c, y = g, i = v(""), m = v(""), w = v(""), h = v(""), S = v("keep"), k = v(!1), C = v(""), T = v(!1), U = v(!1), _ = v([]), V = v(!1), D = v(""), F = v(""), $ = v(null), M = v(null), Q = v(null), G = H(() => o.categories.find((s) => s.id === w.value)?.title || "未选择"), z = H(() => {
      let r = "https://example.com";
      try {
        m.value.trim() ? r = be(m.value) : o.link?.url && (r = o.link.url);
      } catch {
      }
      return {
        title: i.value.trim() || o.link?.title || "网站",
        url: r,
        customIcon: S.value === "clear" ? void 0 : S.value === "set" ? h.value : o.link?.customIcon
      };
    });
    function K() {
      D.value = "", F.value = "", k.value = !1, T.value = !1, C.value = "", o.mode === "edit" && o.link ? (i.value = o.link.title, m.value = o.link.url, w.value = o.link.parentId, h.value = o.link.customIcon || "", S.value = "keep", Y(() => M.value?.focus())) : (m.value = o.prefillUrl || "", i.value = o.prefillTitle || "", w.value = o.defaultCategoryId || o.categories[0]?.id || "", h.value = "", S.value = "keep", Y(() => $.value?.focus()));
    }
    qe(
      () => [o.open, o.mode, o.link?.id, o.defaultCategoryId, o.prefillUrl],
      ([r]) => {
        r && K();
      },
      { immediate: !0 }
    );
    function Z() {
      Q.value?.click();
    }
    function N(r) {
      const s = r.target, f = s.files?.[0];
      if (s.value = "", !f) return;
      if (f.size > 1.4 * 1024 * 1024) {
        D.value = "图片文件过大，请选择小于 1.4MB 的图标。";
        return;
      }
      const R = new FileReader();
      R.onload = () => {
        try {
          const x = Ee(String(R.result || ""));
          h.value = x, S.value = "set", D.value = "", F.value = "已加载自定义图标，点击确定后保存。";
        } catch (x) {
          D.value = x instanceof Error ? x.message : "图标格式不受支持。";
        }
      }, R.readAsDataURL(f);
    }
    function J() {
      try {
        const r = Ee(C.value.trim());
        h.value = r, S.value = "set", k.value = !1, D.value = "", F.value = "已设置自定义图标地址。";
      } catch (r) {
        D.value = r instanceof Error ? r.message : "图标链接格式不正确。";
      }
    }
    function ne() {
      h.value = "", S.value = "clear", k.value = !1, D.value = "", F.value = "已恢复使用网站默认图标。";
    }
    async function ie() {
      if (T.value = !T.value, !!T.value) {
        U.value = !0;
        try {
          if (typeof chrome < "u" && chrome.tabs?.query) {
            const r = await chrome.tabs.query({ currentWindow: !0 });
            _.value = r.filter((s) => typeof s?.url == "string" && /^https?:\/\//i.test(s.url)).map((s) => ({
              id: Number(s.id),
              title: (s.title || ge(s.url)).trim(),
              url: s.url
            }));
          } else
            _.value = [];
        } catch {
          _.value = [];
        } finally {
          U.value = !1;
        }
      }
    }
    function oe(r) {
      m.value = r.url, i.value = r.title.slice(0, 100), T.value = !1, D.value = "", F.value = "已从打开的标签页填入网站名称与网址。";
    }
    async function ee() {
      D.value = "", F.value = "";
      let r;
      try {
        r = be(m.value), m.value = r;
      } catch (s) {
        D.value = s instanceof Error ? s.message : "请先填写有效的网址。";
        return;
      }
      V.value = !0;
      try {
        if (typeof chrome < "u" && chrome.tabs?.query)
          try {
            const s = await chrome.tabs.query({}), f = r.replace(/\/$/, ""), R = s.find(
              (x) => typeof x?.url == "string" && (x.url === r || x.url.replace(/\/$/, "") === f)
            );
            if (R?.title?.trim()) {
              i.value = R.title.trim().slice(0, 100), F.value = "已从打开的标签页自动获取网站名称。";
              return;
            }
          } catch {
          }
        try {
          const s = new AbortController(), f = setTimeout(() => s.abort(), 3500), R = await fetch(r, { signal: s.signal, mode: "cors" });
          if (clearTimeout(f), R.ok) {
            const x = $t(await R.text());
            if (x) {
              i.value = x, F.value = "已自动获取网页标题。";
              return;
            }
          }
        } catch {
        }
        i.value = ge(r), F.value = "已根据网址自动填充名称，可自行修改。";
      } finally {
        V.value = !1;
      }
    }
    function p() {
      D.value = "";
      let r;
      try {
        r = bt(be(m.value));
      } catch (f) {
        D.value = f instanceof Error ? f.message : "请填写有效的 HTTP(S) 网址。";
        return;
      }
      let s;
      try {
        s = je(i.value.trim() || ge(r));
      } catch (f) {
        D.value = f instanceof Error ? f.message : "网站名称无效。";
        return;
      }
      if (!w.value) {
        D.value = "请选择所属分类。";
        return;
      }
      y("submit", {
        mode: o.mode,
        link: o.link || void 0,
        title: s,
        url: r,
        targetCategoryId: w.value,
        customIconAction: S.value,
        customIconValue: h.value
      });
    }
    function L(r) {
      o.open && (r.isComposing || r.keyCode === 229 || r.key === "Escape" && (r.preventDefault(), r.stopPropagation(), y("close")));
    }
    return Ge(() => window.addEventListener("keydown", L, !0)), Ke(() => window.removeEventListener("keydown", L, !0)), (r, s) => (a(), ue(Ne, { to: "body" }, [
      c.open ? (a(), ue(De(He), {
        key: 0,
        id: "dawn-item-editor-window",
        "window-id": "dawn-item-editor",
        title: c.mode === "edit" ? "编辑项目" : "添加项目",
        visible: c.open,
        "default-width": 540,
        "default-height": 465,
        "min-width": 400,
        "min-height": 360,
        resizable: !1,
        "show-minimize": !1,
        "show-maximize": !1,
        "custom-class": "lw-dawn-item-dialog",
        onClose: s[9] || (s[9] = (f) => y("close"))
      }, {
        title: re(() => [
          l("div", Bt, [
            l("span", Rt, b(c.mode === "edit" ? "✎" : "+"), 1),
            l("span", St, b(c.mode === "edit" ? "编辑项目" : "添加项目"), 1),
            l("span", Ft, "分类：" + b(G.value), 1)
          ])
        ]),
        default: re(() => [
          l("form", {
            class: "di-form",
            onSubmit: W(p, ["prevent"]),
            onContextmenu: s[8] || (s[8] = W(() => {
            }, ["stop"]))
          }, [
            l("div", _t, [
              l("div", Mt, [
                z.value.customIcon ? (a(), d("img", {
                  key: 0,
                  src: z.value.customIcon,
                  alt: "",
                  class: "di-custom-img"
                }, null, 8, Et)) : (a(), ue(We, {
                  key: 1,
                  link: z.value
                }, null, 8, ["link"]))
              ]),
              l("div", Ut, [
                s[10] || (s[10] = l("label", {
                  class: "di-label",
                  for: "di-name-input"
                }, "名称", -1)),
                l("div", Pt, [
                  le(l("input", {
                    id: "di-name-input",
                    ref_key: "titleInputRef",
                    ref: M,
                    "onUpdate:modelValue": s[0] || (s[0] = (f) => i.value = f),
                    type: "text",
                    class: "di-input",
                    maxlength: "100",
                    placeholder: "输入网站名称（留空则自动根据网址填充）",
                    disabled: c.saving
                  }, null, 8, At), [
                    [de, i.value]
                  ]),
                  i.value ? (a(), d("button", {
                    key: 0,
                    type: "button",
                    class: "di-clear-btn",
                    title: "清空名称",
                    "aria-label": "清空名称",
                    onClick: s[1] || (s[1] = (f) => i.value = "")
                  }, " × ")) : I("", !0)
                ])
              ])
            ]),
            l("div", Vt, [
              s[11] || (s[11] = l("span", { class: "di-label" }, "图标", -1)),
              l("div", zt, [
                l("button", {
                  type: "button",
                  class: "di-square-btn",
                  title: "从本地上传图片作为图标",
                  disabled: c.saving,
                  onClick: Z
                }, " ↑ ", 8, qt),
                l("button", {
                  type: "button",
                  class: A(["di-square-btn", { active: k.value }]),
                  title: "填入网络图片链接作为图标",
                  disabled: c.saving,
                  onClick: s[2] || (s[2] = (f) => k.value = !k.value)
                }, " 🔗 ", 10, Gt),
                l("button", {
                  type: "button",
                  class: "di-square-btn",
                  title: "自动获取网站名称与信息",
                  disabled: c.saving || V.value || !m.value.trim(),
                  onClick: ee
                }, " ✨ ", 8, Kt),
                l("button", {
                  type: "button",
                  class: "di-square-btn",
                  title: "恢复默认网站图标",
                  disabled: c.saving,
                  onClick: ne
                }, " ↺ ", 8, Nt),
                l("input", {
                  ref_key: "fileInputRef",
                  ref: Q,
                  type: "file",
                  accept: "image/png,image/jpeg,image/gif,image/webp,image/svg+xml",
                  hidden: "",
                  onChange: N
                }, null, 544)
              ]),
              k.value ? (a(), d("div", Ht, [
                le(l("input", {
                  "onUpdate:modelValue": s[3] || (s[3] = (f) => C.value = f),
                  type: "text",
                  class: "di-input",
                  placeholder: "粘贴图标图片链接（https://...）",
                  onKeydown: vt(W(J, ["prevent"]), ["enter"])
                }, null, 40, Ot), [
                  [de, C.value]
                ]),
                l("button", {
                  type: "button",
                  class: "di-pill-btn",
                  onClick: J
                }, "应用")
              ])) : I("", !0)
            ]),
            l("div", Wt, [
              s[12] || (s[12] = l("label", {
                class: "di-label",
                for: "di-url-input"
              }, "网址", -1)),
              l("div", jt, [
                le(l("input", {
                  id: "di-url-input",
                  ref_key: "urlInputRef",
                  ref: $,
                  "onUpdate:modelValue": s[4] || (s[4] = (f) => m.value = f),
                  type: "text",
                  class: "di-input",
                  placeholder: "https://example.com 或直接输入域名如 github.com",
                  disabled: c.saving
                }, null, 8, Xt), [
                  [de, m.value]
                ]),
                m.value ? (a(), d("button", {
                  key: 0,
                  type: "button",
                  class: "di-clear-btn",
                  title: "清空网址",
                  "aria-label": "清空网址",
                  onClick: s[5] || (s[5] = (f) => m.value = "")
                }, " × ")) : I("", !0)
              ]),
              l("div", Yt, [
                l("button", {
                  type: "button",
                  class: "di-pill-btn",
                  disabled: c.saving || U.value,
                  onClick: ie
                }, " 📂 " + b(T.value ? "收起标签页" : "从已打开标签页选择"), 9, Qt),
                l("button", {
                  type: "button",
                  class: "di-pill-btn",
                  disabled: c.saving || V.value || !m.value.trim(),
                  onClick: ee
                }, " ✨ " + b(V.value ? "正在获取…" : "获取网页标题"), 9, Zt)
              ]),
              T.value ? (a(), d("div", Jt, [
                U.value ? (a(), d("span", el, "正在读取当前窗口标签页…")) : _.value.length ? (a(), d("div", ll, [
                  (a(!0), d(E, null, O(_.value, (f) => (a(), d("button", {
                    key: f.id,
                    type: "button",
                    class: "di-tab-item",
                    title: `${f.title}
${f.url}`,
                    onClick: (R) => oe(f)
                  }, [
                    l("span", il, b(f.title), 1),
                    l("span", ol, b(f.url), 1)
                  ], 8, nl))), 128))
                ])) : (a(), d("span", tl, "当前窗口暂无可选 HTTP(S) 标签页"))
              ])) : I("", !0)
            ]),
            l("div", al, [
              s[13] || (s[13] = l("label", {
                class: "di-label",
                for: "di-cat-select"
              }, "所属分类", -1)),
              le(l("select", {
                id: "di-cat-select",
                "onUpdate:modelValue": s[6] || (s[6] = (f) => w.value = f),
                class: "di-select",
                disabled: c.saving
              }, [
                (a(!0), d(E, null, O(c.categories, (f) => (a(), d("option", {
                  key: f.id,
                  value: f.id
                }, b(f.label), 9, ul))), 128))
              ], 8, sl), [
                [ft, w.value]
              ])
            ]),
            D.value ? (a(), d("p", rl, b(D.value), 1)) : F.value ? (a(), d("p", dl, b(F.value), 1)) : I("", !0),
            l("footer", cl, [
              l("button", {
                type: "button",
                class: "di-btn",
                disabled: c.saving,
                onClick: s[7] || (s[7] = (f) => y("close"))
              }, " 取消 ", 8, vl),
              l("button", {
                type: "submit",
                class: "di-btn primary",
                disabled: c.saving
              }, b(c.saving ? "保存中…" : "确定"), 9, fl)
            ])
          ], 32)
        ]),
        _: 1
      }, 8, ["title", "visible"])) : I("", !0)
    ]));
  }
}), pl = /* @__PURE__ */ Oe(ml, [["__scopeId", "data-v-c917f3c8"]]), kl = ["disabled"], bl = { class: "dl-menu-anchor" }, gl = { class: "dl-drop-sizes" }, yl = ["onClick"], hl = ["onClick"], wl = { class: "dl-cat-list" }, Cl = ["onClick", "onContextmenu", "onDragover", "onDragleave", "onDrop"], $l = { class: "dl-cat-label" }, xl = { class: "dl-cat-form-hint" }, Il = ["disabled"], Dl = {
  key: 0,
  class: "dl-cat-err"
}, Tl = { class: "dl-cat-form-btns" }, Ll = ["disabled"], Bl = ["disabled"], Rl = ["disabled"], Sl = {
  key: 0,
  class: "dl-search-bar"
}, Fl = {
  key: 1,
  class: "dl-drill-bar"
}, _l = { class: "dl-drill-path" }, Ml = { class: "dl-scroll" }, El = {
  key: 0,
  class: "dl-empty"
}, Ul = ["onContextmenu", "onDragover", "onDragleave", "onDrop"], Pl = { class: "dl-section-head" }, Al = { class: "dl-section-title" }, Vl = { class: "dl-section-hover-actions" }, zl = ["title", "onClick"], ql = ["title", "onClick", "onDragover", "onDrop"], Gl = { class: "dl-tile-label" }, Kl = ["href", "title", "onDragstart", "onContextmenu"], Nl = { class: "dl-tile-icon" }, Hl = { class: "dl-tile-label" }, Ol = {
  key: 1,
  class: "dl-section-empty"
}, Wl = ["onClick"], jl = {
  key: 2,
  class: "dl-empty"
}, Xl = { key: 0 }, Yl = { key: 1 }, Ql = ["href"], Zl = /* @__PURE__ */ ze({
  __name: "BookmarkLauncherDialog",
  props: {
    open: { type: Boolean }
  },
  emits: ["close"],
  setup(c, { emit: g }) {
    const o = c, y = g, i = se({ sources: [], folders: /* @__PURE__ */ new Map() }), m = v(""), w = v(""), h = v(""), S = v(!1), k = v(!1), C = v(""), T = v(""), U = v(!1), _ = v(""), V = v("all"), D = v(null), F = v("md"), $ = v(!1), M = v(""), Q = v(""), G = se(null), z = v(""), K = v(""), Z = v(null), N = v(!1), J = v("add"), ne = se(null), ie = v(""), oe = v(""), ee = v(""), p = se(null), L = v(!1);
    function r() {
      p.value = null, L.value = !1;
    }
    const { menuRef: s, style: f } = pt({
      visible: () => !!p.value,
      anchor: () => p.value || { x: 0, y: 0 },
      dismiss: r
    }), R = se(null), x = v("");
    let te = 0, ae = !0, ye, Te = () => {
    };
    const q = H(
      () => i.value.sources.find((t) => t.id === m.value) || i.value.sources[0]
    ), ce = H(() => q.value?.sections || []), P = H(
      () => i.value.folders.get(w.value) || ce.value[0]
    ), ve = H(() => {
      if (h.value) {
        const t = i.value.folders.get(h.value);
        if (t) return t;
      }
      return P.value;
    }), Xe = H(
      () => It(xt(q.value))
    ), fe = H(() => {
      const t = _.value.trim();
      if (t) {
        const e = Dt(
          q.value,
          i.value.folders,
          w.value,
          t,
          V.value
        );
        return Lt(e);
      }
      return Tt(ve.value);
    }), Ye = H(() => {
      const t = fe.value;
      return h.value && i.value.folders.has(h.value) ? h.value : t.find((n) => !n.isRootGroup)?.id || P.value?.id || "";
    });
    function Qe(t) {
      w.value = t, h.value = "", r(), $.value = !1, _.value.trim() && V.value === "all" && (_.value = "");
    }
    function Ze(t) {
      h.value = t.id, r();
    }
    function Je() {
      const t = ve.value?.parentId;
      t && t !== P.value?.id && i.value.folders.has(t) ? h.value = t : h.value = "";
    }
    function et(t) {
      m.value = t, w.value = q.value?.sections[0]?.id || "", h.value = "", $.value = !1;
    }
    async function me() {
      if (!o.open) return;
      const t = ++te;
      S.value = !0, C.value = "";
      try {
        const e = await yt(
          void 0,
          () => !ae || t !== te
        );
        if (!ae || t !== te) return;
        i.value = ht(e), i.value.sources.some((n) => n.id === m.value) || (m.value = i.value.sources.find((n) => n.id === "1")?.id || i.value.sources[0]?.id || ""), ce.value.some((n) => n.id === w.value) || (w.value = ce.value[0]?.id || "", h.value = ""), h.value && !i.value.folders.has(h.value) && (h.value = "");
      } catch (e) {
        ae && t === te && (C.value = e instanceof Error ? e.message : "读取书签失败。");
      } finally {
        ae && t === te && (S.value = !1);
      }
    }
    function tt() {
      !o.open || k.value || (clearTimeout(ye), ye = setTimeout(() => {
        me();
      }, 150));
    }
    async function j(t, e) {
      if (!k.value) {
        k.value = !0, C.value = "", T.value = "";
        try {
          const n = await t();
          return e && (T.value = e), await me(), n;
        } catch (n) {
          C.value = n instanceof Error ? n.message : "操作失败，请刷新核对。";
          return;
        } finally {
          k.value = !1;
        }
      }
    }
    function X(t, e = "", n = "") {
      r(), $.value = !1, J.value = "add", ne.value = null, ie.value = t || Ye.value, oe.value = e, ee.value = n, N.value = !0;
    }
    function lt(t) {
      r(), J.value = "edit", ne.value = t, ie.value = t.parentId, oe.value = "", ee.value = "", N.value = !0;
    }
    async function nt(t) {
      if (t.mode === "add") {
        await j(async () => {
          const B = await wt(
            t.targetCategoryId,
            t.title,
            t.url
          );
          if (t.customIconAction === "set" && t.customIconValue && B?.id) {
            const ke = {
              kind: "link",
              id: B.id,
              parentId: t.targetCategoryId,
              title: t.title,
              url: t.url
            };
            await Ue(ke, t.customIconValue);
          }
          return B;
        }, `已添加「${t.title}」`) && (N.value = !1);
        return;
      }
      const e = t.link;
      if (!e) return;
      await j(async () => {
        let u = e;
        return t.title !== e.title && (await Ie(u, "title", t.title), u = { ...u, title: t.title }), t.url !== e.url && (await Ie(u, "url", t.url), u = { ...u, url: t.url }), t.customIconAction === "set" && t.customIconValue ? await Ue(u, t.customIconValue) : t.customIconAction === "clear" && Pe(u.id), t.targetCategoryId && t.targetCategoryId !== e.parentId && await Ae(e.id, t.targetCategoryId, void 0, !0, e.parentId), !0;
      }, `已保存「${t.title}」`) && (N.value = !1);
    }
    function he() {
      r(), $.value = !1, M.value = "create-root", Q.value = q.value?.id || "1", G.value = null, z.value = "", K.value = "", Y(() => Z.value?.focus());
    }
    function we(t) {
      r(), $.value = !1;
      const e = t || P.value;
      e && (M.value = "create-child", Q.value = e.id, G.value = e, z.value = "", K.value = "", Y(() => Z.value?.focus()));
    }
    function Le(t) {
      r(), t.id !== q.value?.id && (M.value = "rename", G.value = t, z.value = t.title, K.value = "", Y(() => Z.value?.focus()));
    }
    function pe() {
      M.value = "", K.value = "", z.value = "", G.value = null;
    }
    async function it() {
      K.value = "";
      let t;
      try {
        t = je(z.value);
      } catch (u) {
        K.value = u instanceof Error ? u.message : "分类名称无效。";
        return;
      }
      if (M.value === "rename" && G.value) {
        const u = G.value;
        await j(
          () => Ie(u, "title", t),
          `已重命名为「${t}」`
        ) && pe();
        return;
      }
      const e = Q.value;
      if (!e) return;
      const n = await j(
        () => Ct(e, t),
        `已创建分类「${t}」`
      );
      n?.id && (M.value === "create-root" && (w.value = n.id, h.value = ""), pe());
    }
    async function Be(t) {
      if (!L.value) {
        L.value = !0;
        return;
      }
      r(), await j(async () => {
        await Ve(t);
        const e = (n) => {
          for (const u of n.items)
            u.kind === "link" ? Pe(u.id) : e(u);
        };
        e(t);
      }, `已删除分类「${t.title}」`);
    }
    async function ot(t) {
      if (!L.value) {
        L.value = !0;
        return;
      }
      r(), await j(() => Ve(t), `已删除「${t.title}」`);
    }
    function at(t, e) {
      e.preventDefault(), e.stopPropagation(), $.value = !1, L.value = !1, p.value = {
        kind: "category",
        folder: t,
        isLooseRoot: t.id === q.value?.id,
        x: e.clientX,
        y: e.clientY
      };
    }
    function st(t) {
      t.target.closest(".dl-cat-item, form, button") || (t.preventDefault(), t.stopPropagation(), $.value = !1, L.value = !1, p.value = { kind: "sidebar-blank", x: t.clientX, y: t.clientY });
    }
    function Re(t, e) {
      e.preventDefault(), e.stopPropagation(), $.value = !1, L.value = !1, p.value = { kind: "section", group: t, x: e.clientX, y: e.clientY };
    }
    function ut(t) {
      if (t.target.closest(".dl-tile, .dl-section-head, button, input")) return;
      const e = fe.value[0];
      e && Re(e, t);
    }
    function rt(t, e) {
      e.preventDefault(), e.stopPropagation(), $.value = !1, L.value = !1, p.value = { kind: "link", link: t, x: e.clientX, y: e.clientY };
    }
    function dt(t, e) {
      R.value = t, e.dataTransfer && (e.dataTransfer.effectAllowed = "move", e.dataTransfer.setData("text/plain", t.url));
    }
    function ct() {
      R.value = null, x.value = "";
    }
    function Ce(t, e) {
      !R.value && !e.dataTransfer?.types?.includes("text/uri-list") && !e.dataTransfer?.types?.includes("text/plain") || (e.preventDefault(), x.value = t);
    }
    async function $e(t, e) {
      e.preventDefault(), e.stopPropagation(), x.value = "";
      const n = R.value;
      if (R.value = null, n) {
        n.parentId !== t && await j(
          () => Ae(n.id, t, void 0, !0, n.parentId),
          "已移动到目标分类"
        );
        return;
      }
      const B = (e.dataTransfer?.getData("text/uri-list") || e.dataTransfer?.getData("text/plain") || "").split(/\r?\n/).find((ke) => ke.trim() && !ke.startsWith("#"))?.trim() || "";
      /^https?:\/\//i.test(B) && (X(t, B, ge(B)), kt.show({
        appName: "Dawn Launcher",
        title: "已捕获拖入网址",
        message: "请核对名称与分类后点击确定添加。"
      }));
    }
    function Se(t) {
      try {
        const e = new URL(t);
        return ["http:", "https:", "ftp:", "file:"].includes(e.protocol) ? t : void 0;
      } catch {
        return;
      }
    }
    function xe() {
      U.value = !U.value, $.value = !1, U.value ? Y(() => D.value?.focus()) : _.value = "";
    }
    function Fe(t) {
      if (!(!o.open || N.value) && !(t.isComposing || t.keyCode === 229)) {
        if ((t.ctrlKey || t.metaKey) && t.key.toLowerCase() === "k") {
          t.preventDefault(), U.value = !0, Y(() => D.value?.focus());
          return;
        }
        if (t.key === "Escape") {
          if (p.value) {
            t.preventDefault(), r();
            return;
          }
          if ($.value) {
            t.preventDefault(), $.value = !1;
            return;
          }
          if (M.value) {
            t.preventDefault(), pe();
            return;
          }
          if (U.value) {
            t.preventDefault(), xe();
            return;
          }
          t.preventDefault(), y("close");
        }
      }
    }
    return qe(
      () => o.open,
      (t) => {
        t ? me() : (r(), $.value = !1, N.value = !1, M.value = "");
      },
      { immediate: !0 }
    ), Ge(() => {
      Te = gt(tt), window.addEventListener("keydown", Fe);
    }), Ke(() => {
      ae = !1, ++te, clearTimeout(ye), Te(), window.removeEventListener("keydown", Fe);
    }), (t, e) => (a(), ue(Ne, { to: "body" }, [
      c.open ? (a(), ue(De(He), {
        key: 0,
        id: "bookmark-launcher-workspace",
        "window-id": "bookmark-launcher",
        title: "Dawn Launcher",
        visible: c.open,
        "default-width": 860,
        "default-height": 580,
        "min-width": 520,
        "min-height": 380,
        "show-minimize": !1,
        "show-maximize": !1,
        "custom-class": "lw-dawn-launcher-window",
        onClose: e[13] || (e[13] = (n) => y("close"))
      }, {
        title: re(() => [...e[28] || (e[28] = [
          l("span", { class: "dl-window-title" }, "Dawn Launcher", -1)
        ])]),
        "header-actions": re(() => [
          l("div", {
            class: "dl-header-icons",
            onPointerdown: e[7] || (e[7] = W(() => {
            }, ["stop"]))
          }, [
            l("button", {
              type: "button",
              class: "dl-head-icon-btn",
              title: "添加网站",
              "aria-label": "添加网站",
              disabled: k.value,
              onClick: e[0] || (e[0] = (n) => X())
            }, [...e[29] || (e[29] = [
              l("svg", {
                viewBox: "0 0 16 16",
                width: "15",
                height: "15",
                fill: "none",
                stroke: "currentColor",
                "stroke-width": "1.6",
                "stroke-linecap": "round"
              }, [
                l("path", { d: "M8 3.2v9.6M3.2 8h9.6" })
              ], -1)
            ])], 8, kl),
            l("button", {
              type: "button",
              class: A(["dl-head-icon-btn", { active: U.value }]),
              title: "搜索网站 (Ctrl/⌘+K)",
              "aria-label": "搜索网站",
              onClick: xe
            }, [...e[30] || (e[30] = [
              l("svg", {
                viewBox: "0 0 16 16",
                width: "14",
                height: "14",
                fill: "none",
                stroke: "currentColor",
                "stroke-width": "1.5",
                "stroke-linecap": "round"
              }, [
                l("circle", {
                  cx: "7",
                  cy: "7",
                  r: "4.5"
                }),
                l("path", { d: "M10.4 10.4 13.5 13.5" })
              ], -1)
            ])], 2),
            l("div", bl, [
              l("button", {
                type: "button",
                class: A(["dl-head-icon-btn", { active: $.value }]),
                title: "菜单与视图设置",
                "aria-label": "菜单与视图设置",
                onClick: e[1] || (e[1] = (n) => $.value = !$.value)
              }, [...e[31] || (e[31] = [
                l("svg", {
                  viewBox: "0 0 16 16",
                  width: "15",
                  height: "15",
                  fill: "none",
                  stroke: "currentColor",
                  "stroke-width": "1.5",
                  "stroke-linecap": "round"
                }, [
                  l("path", { d: "M2.8 4.5h10.4M2.8 8h10.4M2.8 11.5h10.4" })
                ], -1)
              ])], 2),
              $.value ? (a(), d("div", {
                key: 0,
                class: "dl-dropdown-menu",
                onClick: e[6] || (e[6] = W(() => {
                }, ["stop"]))
              }, [
                l("button", {
                  type: "button",
                  class: "dl-drop-item",
                  onClick: e[2] || (e[2] = (n) => X())
                }, " + 添加网站 "),
                l("button", {
                  type: "button",
                  class: "dl-drop-item",
                  onClick: e[3] || (e[3] = (n) => he())
                }, " + 新建一级分类 "),
                P.value && P.value.id !== q.value?.id ? (a(), d("button", {
                  key: 0,
                  type: "button",
                  class: "dl-drop-item",
                  onClick: e[4] || (e[4] = (n) => we(P.value))
                }, " + 新建子分类（到「" + b(P.value.title) + "」） ", 1)) : I("", !0),
                e[34] || (e[34] = l("div", { class: "dl-drop-sep" }, null, -1)),
                e[35] || (e[35] = l("div", { class: "dl-drop-label" }, "图标大小", -1)),
                l("div", gl, [
                  (a(), d(E, null, O(["sm", "md", "lg"], (n) => l("button", {
                    key: n,
                    type: "button",
                    class: A(["dl-size-pill", { active: F.value === n }]),
                    onClick: (u) => F.value = n
                  }, b(n === "sm" ? "小" : n === "md" ? "中" : "大"), 11, yl)), 64))
                ]),
                i.value.sources.length > 1 ? (a(), d(E, { key: 1 }, [
                  e[32] || (e[32] = l("div", { class: "dl-drop-sep" }, null, -1)),
                  e[33] || (e[33] = l("div", { class: "dl-drop-label" }, "书签来源", -1)),
                  (a(!0), d(E, null, O(i.value.sources, (n) => (a(), d("button", {
                    key: n.id,
                    type: "button",
                    class: A(["dl-drop-item", { active: n.id === q.value?.id }]),
                    onClick: (u) => et(n.id)
                  }, b(n.id === q.value?.id ? "✓ " : "") + b(n.title), 11, hl))), 128))
                ], 64)) : I("", !0),
                e[36] || (e[36] = l("div", { class: "dl-drop-sep" }, null, -1)),
                l("button", {
                  type: "button",
                  class: "dl-drop-item",
                  onClick: e[5] || (e[5] = (n) => {
                    $.value = !1, me();
                  })
                }, " ↻ 刷新浏览器书签 ")
              ])) : I("", !0)
            ])
          ], 32)
        ]),
        default: re(() => [
          l("div", {
            class: "dl-body",
            onClick: e[12] || (e[12] = (n) => $.value = !1)
          }, [
            l("aside", {
              class: "dl-sidebar",
              "aria-label": "一级分类",
              onContextmenu: st
            }, [
              l("div", wl, [
                (a(!0), d(E, null, O(ce.value, (n) => (a(), d("button", {
                  key: n.id,
                  type: "button",
                  class: A(["dl-cat-item", {
                    active: P.value?.id === n.id,
                    "drop-hover": x.value === n.id
                  }]),
                  onClick: (u) => Qe(n.id),
                  onContextmenu: (u) => at(n, u),
                  onDragover: (u) => Ce(n.id, u),
                  onDragleave: (u) => x.value === n.id && (x.value = ""),
                  onDrop: (u) => $e(n.id, u)
                }, [
                  l("span", $l, b(n.title), 1),
                  e[37] || (e[37] = l("span", {
                    class: "dl-cat-chevron",
                    "aria-hidden": "true"
                  }, "›", -1))
                ], 42, Cl))), 128))
              ]),
              M.value ? (a(), d("form", {
                key: 0,
                class: "dl-cat-form",
                onSubmit: W(it, ["prevent"])
              }, [
                l("div", xl, b(M.value === "rename" ? `重命名「${G.value?.title || ""}」` : M.value === "create-child" ? `新建子分类（${G.value?.title || ""}）` : "新建一级分类"), 1),
                le(l("input", {
                  ref_key: "catFormInputRef",
                  ref: Z,
                  "onUpdate:modelValue": e[8] || (e[8] = (n) => z.value = n),
                  type: "text",
                  class: "dl-cat-input",
                  maxlength: "100",
                  placeholder: "输入名称回车保存",
                  disabled: k.value
                }, null, 8, Il), [
                  [de, z.value]
                ]),
                K.value ? (a(), d("p", Dl, b(K.value), 1)) : I("", !0),
                l("div", Tl, [
                  l("button", {
                    type: "submit",
                    class: "dl-mini-btn primary",
                    disabled: k.value
                  }, "保存", 8, Ll),
                  l("button", {
                    type: "button",
                    class: "dl-mini-btn",
                    disabled: k.value,
                    onClick: pe
                  }, " 取消 ", 8, Bl)
                ])
              ], 32)) : (a(), d("button", {
                key: 1,
                type: "button",
                class: "dl-sidebar-add",
                title: "新建一级分类",
                disabled: k.value,
                onClick: he
              }, " + 新建分类 ", 8, Rl))
            ], 32),
            l("main", {
              class: "dl-main",
              onContextmenu: ut
            }, [
              U.value ? (a(), d("div", Sl, [
                le(l("input", {
                  ref_key: "searchInputRef",
                  ref: D,
                  "onUpdate:modelValue": e[9] || (e[9] = (n) => _.value = n),
                  type: "search",
                  class: "dl-search-input",
                  placeholder: "搜索网站名称或网址…",
                  "aria-label": "搜索网站"
                }, null, 512), [
                  [de, _.value]
                ]),
                l("button", {
                  type: "button",
                  class: "dl-scope-btn",
                  onClick: e[10] || (e[10] = (n) => V.value = V.value === "all" ? "category" : "all")
                }, b(V.value === "all" ? "全部分类" : "当前分类"), 1),
                l("button", {
                  type: "button",
                  class: "dl-search-close",
                  onClick: xe
                }, "✕")
              ])) : I("", !0),
              h.value && ve.value ? (a(), d("div", Fl, [
                l("button", {
                  type: "button",
                  class: "dl-mini-btn",
                  onClick: Je
                }, " ‹ 返回上级 "),
                l("span", _l, b(ve.value.path), 1)
              ])) : I("", !0),
              C.value || T.value ? (a(), d("div", {
                key: 2,
                class: A(["dl-toast", { error: !!C.value }])
              }, [
                l("span", null, b(C.value || T.value), 1),
                l("button", {
                  type: "button",
                  class: "dl-toast-close",
                  onClick: e[11] || (e[11] = (n) => {
                    C.value = "", T.value = "";
                  })
                }, "✕")
              ], 2)) : I("", !0),
              l("div", Ml, [
                S.value && !i.value.sources.length ? (a(), d("div", El, " 正在读取书签… ")) : fe.value.length ? (a(!0), d(E, { key: 1 }, O(fe.value, (n) => (a(), d("section", {
                  key: n.id,
                  class: A(["dl-section", { "drop-hover": x.value === n.id }]),
                  onContextmenu: (u) => Re(n, u),
                  onDragover: (u) => Ce(n.id, u),
                  onDragleave: (u) => x.value === n.id && (x.value = ""),
                  onDrop: (u) => $e(n.id, u)
                }, [
                  l("header", Pl, [
                    l("h3", Al, b(n.title), 1),
                    l("div", Vl, [
                      l("button", {
                        type: "button",
                        class: "dl-sec-act",
                        title: `添加网站到「${n.title}」`,
                        onClick: (u) => X(n.id)
                      }, " + 添加网站 ", 8, zl)
                    ])
                  ]),
                  n.links.length || n.nestedFolders.length ? (a(), d("div", {
                    key: 0,
                    class: A(["dl-grid", `size-${F.value}`])
                  }, [
                    (a(!0), d(E, null, O(n.nestedFolders, (u) => (a(), d("button", {
                      key: u.id,
                      type: "button",
                      class: "dl-tile dl-folder-tile",
                      title: u.title,
                      onClick: (B) => Ze(u),
                      onDragover: (B) => Ce(u.id, B),
                      onDrop: (B) => $e(u.id, B)
                    }, [
                      e[38] || (e[38] = l("div", {
                        class: "dl-tile-icon dl-folder-badge",
                        "aria-hidden": "true"
                      }, "📁", -1)),
                      l("span", Gl, b(u.title), 1)
                    ], 40, ql))), 128)),
                    (a(!0), d(E, null, O(n.links, (u) => (a(), d("a", {
                      key: u.id,
                      class: "dl-tile",
                      href: Se(u.url),
                      target: "_blank",
                      rel: "noopener noreferrer",
                      title: `${u.title}
${u.url}`,
                      draggable: "true",
                      onDragstart: (B) => dt(u, B),
                      onDragend: ct,
                      onContextmenu: (B) => rt(u, B)
                    }, [
                      l("div", Nl, [
                        _e(We, { link: u }, null, 8, ["link"])
                      ]),
                      l("span", Hl, b(u.title), 1)
                    ], 40, Kl))), 128))
                  ], 2)) : (a(), d("p", Ol, [
                    e[39] || (e[39] = Me(" 暂无网站， ", -1)),
                    l("button", {
                      type: "button",
                      class: "dl-link-btn",
                      onClick: (u) => X(n.id)
                    }, " 点击添加 ", 8, Wl),
                    e[40] || (e[40] = Me(" 或拖入网址 ", -1))
                  ]))
                ], 42, Ul))), 128)) : (a(), d("div", jl, [
                  _.value.trim() ? (a(), d("p", Xl, "未找到匹配「" + b(_.value.trim()) + "」的网站", 1)) : (a(), d("p", Yl, "暂无分类或网站，右键空白处或点击右上角「+」开始添加"))
                ]))
              ])
            ], 32)
          ])
        ]),
        _: 1
      }, 8, ["visible"])) : I("", !0),
      p.value ? (a(), d("div", {
        key: 1,
        ref_key: "ctxMenuRef",
        ref: s,
        class: "folder-menu dl-ctx-menu",
        role: "menu",
        style: mt(De(f)),
        onPointerdown: e[25] || (e[25] = W(() => {
        }, ["stop"])),
        onContextmenu: e[26] || (e[26] = W(() => {
        }, ["prevent", "stop"]))
      }, [
        p.value.kind === "link" ? (a(), d(E, { key: 0 }, [
          l("a", {
            class: "dl-ctx-item",
            href: Se(p.value.link.url),
            target: "_blank",
            rel: "noopener noreferrer",
            onClick: r
          }, " 打开网站 ", 8, Ql),
          l("button", {
            type: "button",
            class: "dl-ctx-item",
            onClick: e[14] || (e[14] = (n) => lt(p.value.link))
          }, " 编辑项目 "),
          l("button", {
            type: "button",
            class: A(["dl-ctx-item danger", { "is-confirming": L.value }]),
            onClick: e[15] || (e[15] = (n) => ot(p.value.link))
          }, b(L.value ? "确定删除此网站？" : "删除项目"), 3)
        ], 64)) : p.value.kind === "section" ? (a(), d(E, { key: 1 }, [
          l("button", {
            type: "button",
            class: "dl-ctx-item",
            onClick: e[16] || (e[16] = (n) => X(p.value.group.id))
          }, " 添加网站到「" + b(p.value.group.title) + "」 ", 1),
          P.value && P.value.id !== q.value?.id ? (a(), d("button", {
            key: 0,
            type: "button",
            class: "dl-ctx-item",
            onClick: e[17] || (e[17] = (n) => we(P.value))
          }, " 新建子分类 ")) : I("", !0),
          !p.value.group.isRootGroup && i.value.folders.get(p.value.group.id) ? (a(), d(E, { key: 1 }, [
            l("button", {
              type: "button",
              class: "dl-ctx-item",
              onClick: e[18] || (e[18] = (n) => Le(i.value.folders.get(p.value.group.id)))
            }, " 重命名「" + b(p.value.group.title) + "」 ", 1),
            l("button", {
              type: "button",
              class: A(["dl-ctx-item danger", { "is-confirming": L.value }]),
              onClick: e[19] || (e[19] = (n) => Be(i.value.folders.get(p.value.group.id)))
            }, b(L.value ? `确认删除及 ${i.value.folders.get(p.value.group.id).count} 个书签？` : "删除此子分类"), 3)
          ], 64)) : I("", !0)
        ], 64)) : p.value.kind === "category" ? (a(), d(E, { key: 2 }, [
          l("button", {
            type: "button",
            class: "dl-ctx-item",
            onClick: e[20] || (e[20] = (n) => X(p.value.folder.id))
          }, " 添加网站到此分类 "),
          p.value.isLooseRoot ? I("", !0) : (a(), d("button", {
            key: 0,
            type: "button",
            class: "dl-ctx-item",
            onClick: e[21] || (e[21] = (n) => we(p.value.folder))
          }, " 新建子分类 ")),
          p.value.isLooseRoot ? I("", !0) : (a(), d("button", {
            key: 1,
            type: "button",
            class: "dl-ctx-item",
            onClick: e[22] || (e[22] = (n) => Le(p.value.folder))
          }, " 重命名分类 ")),
          p.value.isLooseRoot ? I("", !0) : (a(), d("button", {
            key: 2,
            type: "button",
            class: A(["dl-ctx-item danger", { "is-confirming": L.value }]),
            onClick: e[23] || (e[23] = (n) => Be(p.value.folder))
          }, b(L.value ? `确认删除及 ${p.value.folder.count} 个书签？` : "删除分类"), 3))
        ], 64)) : p.value.kind === "sidebar-blank" ? (a(), d("button", {
          key: 3,
          type: "button",
          class: "dl-ctx-item",
          onClick: e[24] || (e[24] = (n) => he())
        }, " 新建分类 ")) : I("", !0)
      ], 36)) : I("", !0),
      _e(pl, {
        open: N.value,
        mode: J.value,
        link: ne.value,
        "default-category-id": ie.value,
        "prefill-url": oe.value,
        "prefill-title": ee.value,
        categories: Xe.value,
        saving: k.value,
        onClose: e[27] || (e[27] = (n) => N.value = !1),
        onSubmit: nt
      }, null, 8, ["open", "mode", "link", "default-category-id", "prefill-url", "prefill-title", "categories", "saving"])
    ]));
  }
}), rn = /* @__PURE__ */ Oe(Zl, [["__scopeId", "data-v-7bf38ce4"]]);
export {
  rn as default
};
