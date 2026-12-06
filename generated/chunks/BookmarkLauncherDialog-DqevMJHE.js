import { d as qe, w as Ge, b as Ke, o as Ne, e as u, y as ue, D as He, u as Le, z as re, i as n, m as O, f as c, p as de, v as ce, l as x, h as M, A as ft, t as g, F as P, k as Y, j as le, s as v, x as H, n as j, q as Ue, g as mt, C as se } from "./vendor-vue-DOKIb4WN.js";
import { A as De } from "./AppIcon-CffZG8Sg.js";
import { A as Oe } from "./AppWindowFrame-CRjij9yL.js";
/* empty css                                                                             */
import "./api-client-BN2purJU.js";
import { u as pt } from "./drawer-store-DqG4xkyB.js";
import { _ as We } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { n as bt } from "./store-BB1cxibH.js";
import { a as Xe } from "./LauncherTileContent-CmA2mniB.js";
import { C as kt } from "./CustomSelect-CVWWNcmR.js";
import { v as Ae, x as gt, y as Ye, z as yt, A as ht, C as Ct, E as wt, F as Me, G as Te, H as Pe, I as ze, J as Ve, K as $t } from "./main-DqqsUm3Z.js";
function ge(d) {
  const k = d.trim();
  if (!k)
    throw new Error("请输入网站地址。");
  const y = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(k) ? k : `https://${k}`;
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
function ye(d) {
  try {
    const k = new URL(ge(d)), a = k.hostname.replace(/^www\./i, ""), y = k.pathname.split("/").filter(Boolean)[0];
    return y ? `${a} / ${y}` : a;
  } catch {
    return d.trim();
  }
}
function It(d) {
  const k = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(d);
  return k ? k[1].replace(/\s+/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim().slice(0, 100) : "";
}
function xt(d) {
  if (!d) return [];
  function k(a, y) {
    const i = a.items.filter(
      (C) => C.kind === "folder"
    ), m = a.items.filter((C) => C.kind === "link");
    return {
      id: a.id,
      parentId: a.parentId,
      title: a.title,
      path: a.path,
      depth: y,
      directLinkCount: m.length,
      totalCount: a.count,
      isLooseRoot: a.id === d.id,
      children: i.map((C) => k(C, y + 1))
    };
  }
  return d.sections.map((a) => k(a, 0));
}
function Dt(d) {
  const k = [];
  function a(y) {
    for (const i of y) {
      const m = i.depth > 0 ? `${"　".repeat(i.depth)}└ ` : "";
      k.push({
        id: i.id,
        title: i.title,
        label: `${m}${i.title}`,
        depth: i.depth,
        isLooseRoot: i.isLooseRoot
      }), i.children.length && a(i.children);
    }
  }
  return a(d), k;
}
function Tt(d, k, a, y, i) {
  if (!d) return [];
  const m = y.trim().toLowerCase();
  if (i === "category") {
    const b = k.get(a);
    if (!b) return [];
    const w = [];
    for (const T of b.items)
      T.kind === "link" && (!m || T.title.toLowerCase().includes(m) || T.url.toLowerCase().includes(m)) && w.push({
        link: T,
        categoryId: b.id,
        categoryTitle: b.title,
        categoryPath: b.path
      });
    return w;
  }
  const C = [], h = /* @__PURE__ */ new Set();
  function S(b) {
    for (const w of b.items)
      if (w.kind === "link") {
        if (h.has(w.id)) continue;
        (!m || w.title.toLowerCase().includes(m) || w.url.toLowerCase().includes(m) || b.title.toLowerCase().includes(m)) && (h.add(w.id), C.push({
          link: w,
          categoryId: b.id,
          categoryTitle: b.title,
          categoryPath: b.path
        }));
      } else
        S(w);
  }
  for (const b of d.sections)
    S(b);
  return C;
}
function Lt(d) {
  if (!d) return [];
  const k = d.items.filter(
    (i) => i.kind === "link"
  ), a = d.items.filter(
    (i) => i.kind === "folder"
  ), y = [];
  (k.length > 0 || a.length === 0) && y.push({
    id: d.id,
    title: a.length > 0 ? "默认" : d.title,
    path: d.path,
    isRootGroup: !0,
    links: k,
    nestedFolders: []
  });
  for (const i of a)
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
function Rt(d) {
  const k = /* @__PURE__ */ new Map();
  for (const a of d) {
    let y = k.get(a.categoryId);
    y || (y = {
      id: a.categoryId,
      title: a.categoryPath || a.categoryTitle,
      path: a.categoryPath,
      isRootGroup: !1,
      links: [],
      nestedFolders: []
    }, k.set(a.categoryId, y)), y.links.push(a.link);
  }
  return [...k.values()];
}
const Ft = { class: "di-head-title" }, St = {
  class: "di-head-badge",
  "aria-hidden": "true"
}, Bt = { class: "di-head-text" }, _t = { class: "di-category-chip" }, Et = { class: "di-top-row" }, Ut = {
  class: "di-icon-preview",
  title: "网站图标预览"
}, At = ["src"], Mt = { class: "di-name-col" }, Pt = { class: "di-input-wrap" }, zt = ["disabled"], Vt = { class: "di-section" }, qt = { class: "di-icon-btn-row" }, Gt = ["disabled"], Kt = ["disabled"], Nt = ["disabled"], Ht = ["disabled"], Ot = {
  key: 0,
  class: "di-inline-subbox"
}, Wt = ["onKeydown"], Xt = { class: "di-section" }, Yt = { class: "di-input-wrap" }, jt = ["disabled"], Zt = { class: "di-url-actions" }, Jt = ["disabled"], Qt = ["disabled"], el = {
  key: 0,
  class: "di-tabs-box"
}, tl = {
  key: 0,
  class: "di-hint"
}, ll = {
  key: 1,
  class: "di-hint"
}, nl = {
  key: 2,
  class: "di-tabs-list"
}, il = ["title", "onClick"], al = { class: "di-tab-title" }, ol = { class: "di-tab-url" }, sl = { class: "di-section" }, ul = {
  key: 0,
  class: "di-error",
  role: "alert"
}, rl = {
  key: 1,
  class: "di-hint"
}, dl = { class: "di-footer" }, cl = ["disabled"], vl = ["disabled"], fl = /* @__PURE__ */ qe({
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
  setup(d, { emit: k }) {
    const a = d, y = k, i = v(""), m = v(""), C = v(""), h = v(""), S = v("keep"), b = v(!1), w = v(""), T = v(!1), U = v(!1), _ = v([]), z = v(!1), D = v(""), B = v(""), $ = v(null), E = v(null), Z = v(null), G = H(() => a.categories.find((o) => o.id === C.value)?.title || "未选择"), V = H(() => {
      let r = "https://example.com";
      try {
        m.value.trim() ? r = ge(m.value) : a.link?.url && (r = a.link.url);
      } catch {
      }
      return {
        title: i.value.trim() || a.link?.title || "网站",
        url: r,
        customIcon: S.value === "clear" ? void 0 : S.value === "set" ? h.value : a.link?.customIcon
      };
    });
    function K() {
      D.value = "", B.value = "", b.value = !1, T.value = !1, w.value = "", a.mode === "edit" && a.link ? (i.value = a.link.title, m.value = a.link.url, C.value = a.link.parentId, h.value = a.link.customIcon || "", S.value = "keep", j(() => E.value?.focus())) : (m.value = a.prefillUrl || "", i.value = a.prefillTitle || "", C.value = a.defaultCategoryId || a.categories[0]?.id || "", h.value = "", S.value = "keep", j(() => $.value?.focus()));
    }
    Ge(
      () => [a.open, a.mode, a.link?.id, a.defaultCategoryId, a.prefillUrl],
      ([r]) => {
        r && K();
      },
      { immediate: !0 }
    );
    function J() {
      Z.value?.click();
    }
    function N(r) {
      const o = r.target, f = o.files?.[0];
      if (o.value = "", !f) return;
      if (f.size > 1.4 * 1024 * 1024) {
        D.value = "图片文件过大，请选择小于 1.4MB 的图标。";
        return;
      }
      const F = new FileReader();
      F.onload = () => {
        try {
          const I = Ae(String(F.result || ""));
          h.value = I, S.value = "set", D.value = "", B.value = "已加载自定义图标，点击确定后保存。";
        } catch (I) {
          D.value = I instanceof Error ? I.message : "图标格式不受支持。";
        }
      }, F.readAsDataURL(f);
    }
    function Q() {
      try {
        const r = Ae(w.value.trim());
        h.value = r, S.value = "set", b.value = !1, D.value = "", B.value = "已设置自定义图标地址。";
      } catch (r) {
        D.value = r instanceof Error ? r.message : "图标链接格式不正确。";
      }
    }
    function ne() {
      h.value = "", S.value = "clear", b.value = !1, D.value = "", B.value = "已恢复使用网站默认图标。";
    }
    async function ie() {
      if (T.value = !T.value, !!T.value) {
        U.value = !0;
        try {
          if (typeof chrome < "u" && chrome.tabs?.query) {
            const r = await chrome.tabs.query({ currentWindow: !0 });
            _.value = r.filter((o) => typeof o?.url == "string" && /^https?:\/\//i.test(o.url)).map((o) => ({
              id: Number(o.id),
              title: (o.title || ye(o.url)).trim(),
              url: o.url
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
    function ae(r) {
      m.value = r.url, i.value = r.title.slice(0, 100), T.value = !1, D.value = "", B.value = "已从打开的标签页填入网站名称与网址。";
    }
    async function ee() {
      D.value = "", B.value = "";
      let r;
      try {
        r = ge(m.value), m.value = r;
      } catch (o) {
        D.value = o instanceof Error ? o.message : "请先填写有效的网址。";
        return;
      }
      z.value = !0;
      try {
        if (typeof chrome < "u" && chrome.tabs?.query)
          try {
            const o = await chrome.tabs.query({}), f = r.replace(/\/$/, ""), F = o.find(
              (I) => typeof I?.url == "string" && (I.url === r || I.url.replace(/\/$/, "") === f)
            );
            if (F?.title?.trim()) {
              i.value = F.title.trim().slice(0, 100), B.value = "已从打开的标签页自动获取网站名称。";
              return;
            }
          } catch {
          }
        try {
          const o = new AbortController(), f = setTimeout(() => o.abort(), 3500), F = await fetch(r, { signal: o.signal, mode: "cors" });
          if (clearTimeout(f), F.ok) {
            const I = It(await F.text());
            if (I) {
              i.value = I, B.value = "已自动获取网页标题。";
              return;
            }
          }
        } catch {
        }
        i.value = ye(r), B.value = "已根据网址自动填充名称，可自行修改。";
      } finally {
        z.value = !1;
      }
    }
    function p() {
      D.value = "";
      let r;
      try {
        r = gt(ge(m.value));
      } catch (f) {
        D.value = f instanceof Error ? f.message : "请填写有效的 HTTP(S) 网址。";
        return;
      }
      let o;
      try {
        o = Ye(i.value.trim() || ye(r));
      } catch (f) {
        D.value = f instanceof Error ? f.message : "网站名称无效。";
        return;
      }
      if (!C.value) {
        D.value = "请选择所属分类。";
        return;
      }
      y("submit", {
        mode: a.mode,
        link: a.link || void 0,
        title: o,
        url: r,
        targetCategoryId: C.value,
        customIconAction: S.value,
        customIconValue: h.value
      });
    }
    function L(r) {
      a.open && (r.isComposing || r.keyCode === 229 || r.key === "Escape" && (r.preventDefault(), r.stopPropagation(), y("close")));
    }
    return Ke(() => window.addEventListener("keydown", L, !0)), Ne(() => window.removeEventListener("keydown", L, !0)), (r, o) => (u(), ue(He, { to: "body" }, [
      d.open ? (u(), ue(Le(Oe), {
        key: 0,
        id: "dawn-item-editor-window",
        "window-id": "dawn-item-editor",
        title: d.mode === "edit" ? "编辑项目" : "添加项目",
        visible: d.open,
        "default-width": 540,
        "default-height": 465,
        "min-width": 400,
        "min-height": 360,
        resizable: !1,
        "show-minimize": !1,
        "show-maximize": !1,
        "custom-class": "lw-dawn-item-dialog",
        onClose: o[9] || (o[9] = (f) => y("close"))
      }, {
        title: re(() => [
          n("div", Ft, [
            n("span", St, g(d.mode === "edit" ? "✎" : "+"), 1),
            n("span", Bt, g(d.mode === "edit" ? "编辑项目" : "添加项目"), 1),
            n("span", _t, "分类：" + g(G.value), 1)
          ])
        ]),
        default: re(() => [
          n("form", {
            class: "di-form",
            onSubmit: O(p, ["prevent"]),
            onContextmenu: o[8] || (o[8] = O(() => {
            }, ["stop"]))
          }, [
            n("div", Et, [
              n("div", Ut, [
                V.value.customIcon ? (u(), c("img", {
                  key: 0,
                  src: V.value.customIcon,
                  alt: "",
                  class: "di-custom-img"
                }, null, 8, At)) : (u(), ue(Xe, {
                  key: 1,
                  link: V.value
                }, null, 8, ["link"]))
              ]),
              n("div", Mt, [
                o[10] || (o[10] = n("label", {
                  class: "di-label",
                  for: "di-name-input"
                }, "名称", -1)),
                n("div", Pt, [
                  de(n("input", {
                    id: "di-name-input",
                    ref_key: "titleInputRef",
                    ref: E,
                    "onUpdate:modelValue": o[0] || (o[0] = (f) => i.value = f),
                    type: "text",
                    class: "di-input",
                    maxlength: "100",
                    placeholder: "输入网站名称（留空则自动根据网址填充）",
                    disabled: d.saving
                  }, null, 8, zt), [
                    [ce, i.value]
                  ]),
                  i.value ? (u(), c("button", {
                    key: 0,
                    type: "button",
                    class: "di-clear-btn",
                    title: "清空名称",
                    "aria-label": "清空名称",
                    onClick: o[1] || (o[1] = (f) => i.value = "")
                  }, " × ")) : x("", !0)
                ])
              ])
            ]),
            n("div", Vt, [
              o[11] || (o[11] = n("span", { class: "di-label" }, "图标", -1)),
              n("div", qt, [
                n("button", {
                  type: "button",
                  class: "di-square-btn",
                  title: "从本地上传图片作为图标",
                  disabled: d.saving,
                  onClick: J
                }, " ↑ ", 8, Gt),
                n("button", {
                  type: "button",
                  class: M(["di-square-btn", { active: b.value }]),
                  title: "填入网络图片链接作为图标",
                  disabled: d.saving,
                  onClick: o[2] || (o[2] = (f) => b.value = !b.value)
                }, " 🔗 ", 10, Kt),
                n("button", {
                  type: "button",
                  class: "di-square-btn",
                  title: "自动获取网站名称与信息",
                  disabled: d.saving || z.value || !m.value.trim(),
                  onClick: ee
                }, " ✨ ", 8, Nt),
                n("button", {
                  type: "button",
                  class: "di-square-btn",
                  title: "恢复默认网站图标",
                  disabled: d.saving,
                  onClick: ne
                }, " ↺ ", 8, Ht),
                n("input", {
                  ref_key: "fileInputRef",
                  ref: Z,
                  type: "file",
                  accept: "image/png,image/jpeg,image/gif,image/webp,image/svg+xml",
                  hidden: "",
                  onChange: N
                }, null, 544)
              ]),
              b.value ? (u(), c("div", Ot, [
                de(n("input", {
                  "onUpdate:modelValue": o[3] || (o[3] = (f) => w.value = f),
                  type: "text",
                  class: "di-input",
                  placeholder: "粘贴图标图片链接（https://...）",
                  onKeydown: ft(O(Q, ["prevent"]), ["enter"])
                }, null, 40, Wt), [
                  [ce, w.value]
                ]),
                n("button", {
                  type: "button",
                  class: "di-pill-btn",
                  onClick: Q
                }, "应用")
              ])) : x("", !0)
            ]),
            n("div", Xt, [
              o[12] || (o[12] = n("label", {
                class: "di-label",
                for: "di-url-input"
              }, "网址", -1)),
              n("div", Yt, [
                de(n("input", {
                  id: "di-url-input",
                  ref_key: "urlInputRef",
                  ref: $,
                  "onUpdate:modelValue": o[4] || (o[4] = (f) => m.value = f),
                  type: "text",
                  class: "di-input",
                  placeholder: "https://example.com 或直接输入域名如 github.com",
                  disabled: d.saving
                }, null, 8, jt), [
                  [ce, m.value]
                ]),
                m.value ? (u(), c("button", {
                  key: 0,
                  type: "button",
                  class: "di-clear-btn",
                  title: "清空网址",
                  "aria-label": "清空网址",
                  onClick: o[5] || (o[5] = (f) => m.value = "")
                }, " × ")) : x("", !0)
              ]),
              n("div", Zt, [
                n("button", {
                  type: "button",
                  class: "di-pill-btn",
                  disabled: d.saving || U.value,
                  onClick: ie
                }, " 📂 " + g(T.value ? "收起标签页" : "从已打开标签页选择"), 9, Jt),
                n("button", {
                  type: "button",
                  class: "di-pill-btn",
                  disabled: d.saving || z.value || !m.value.trim(),
                  onClick: ee
                }, " ✨ " + g(z.value ? "正在获取…" : "获取网页标题"), 9, Qt)
              ]),
              T.value ? (u(), c("div", el, [
                U.value ? (u(), c("span", tl, "正在读取当前窗口标签页…")) : _.value.length ? (u(), c("div", nl, [
                  (u(!0), c(P, null, Y(_.value, (f) => (u(), c("button", {
                    key: f.id,
                    type: "button",
                    class: "di-tab-item",
                    title: `${f.title}
${f.url}`,
                    onClick: (F) => ae(f)
                  }, [
                    n("span", al, g(f.title), 1),
                    n("span", ol, g(f.url), 1)
                  ], 8, il))), 128))
                ])) : (u(), c("span", ll, "当前窗口暂无可选 HTTP(S) 标签页"))
              ])) : x("", !0)
            ]),
            n("div", sl, [
              o[13] || (o[13] = n("label", {
                class: "di-label",
                for: "di-cat-select"
              }, "所属分类", -1)),
              le(kt, {
                id: "di-cat-select",
                modelValue: C.value,
                "onUpdate:modelValue": o[6] || (o[6] = (f) => C.value = f),
                options: d.categories.map((f) => ({ value: f.id, label: f.label })),
                disabled: d.saving
              }, null, 8, ["modelValue", "options", "disabled"])
            ]),
            D.value ? (u(), c("p", ul, g(D.value), 1)) : B.value ? (u(), c("p", rl, g(B.value), 1)) : x("", !0),
            n("footer", dl, [
              n("button", {
                type: "button",
                class: "di-btn",
                disabled: d.saving,
                onClick: o[7] || (o[7] = (f) => y("close"))
              }, " 取消 ", 8, cl),
              n("button", {
                type: "submit",
                class: "di-btn primary",
                disabled: d.saving
              }, g(d.saving ? "保存中…" : "确定"), 9, vl)
            ])
          ], 32)
        ]),
        _: 1
      }, 8, ["title", "visible"])) : x("", !0)
    ]));
  }
}), ml = /* @__PURE__ */ We(fl, [["__scopeId", "data-v-2c5b9090"]]), pl = ["disabled"], bl = { class: "dl-menu-anchor" }, kl = { class: "dl-drop-sizes" }, gl = ["onClick"], yl = ["onClick"], hl = { class: "dl-cat-list" }, Cl = ["onClick", "onContextmenu", "onDragover", "onDragleave", "onDrop"], wl = { class: "dl-cat-label" }, $l = { class: "dl-cat-form-hint" }, Il = ["disabled"], xl = {
  key: 0,
  class: "dl-cat-err"
}, Dl = { class: "dl-cat-form-btns" }, Tl = ["disabled"], Ll = ["disabled"], Rl = ["disabled"], Fl = {
  key: 0,
  class: "dl-search-bar"
}, Sl = {
  key: 1,
  class: "dl-drill-bar"
}, Bl = { class: "dl-drill-path" }, _l = { class: "dl-scroll" }, El = {
  key: 0,
  class: "dl-empty"
}, Ul = ["onContextmenu", "onDragover", "onDragleave", "onDrop"], Al = { class: "dl-section-head" }, Ml = { class: "dl-section-title" }, Pl = { class: "dl-section-hover-actions" }, zl = ["title", "onClick"], Vl = ["title", "onClick", "onDragover", "onDrop"], ql = { class: "dl-tile-label" }, Gl = ["href", "title", "onDragstart", "onContextmenu"], Kl = { class: "dl-tile-icon" }, Nl = { class: "dl-tile-label" }, Hl = {
  key: 1,
  class: "dl-section-empty"
}, Ol = ["onClick"], Wl = {
  key: 2,
  class: "dl-empty"
}, Xl = { key: 0 }, Yl = { key: 1 }, jl = ["href"], Zl = /* @__PURE__ */ qe({
  __name: "BookmarkLauncherDialog",
  props: {
    open: { type: Boolean }
  },
  emits: ["close"],
  setup(d, { emit: k }) {
    const a = d, y = k, i = se({ sources: [], folders: /* @__PURE__ */ new Map() }), m = v(""), C = v(""), h = v(""), S = v(!1), b = v(!1), w = v(""), T = v(""), U = v(!1), _ = v(""), z = v("all"), D = v(null), B = v("md"), $ = v(!1), E = v(""), Z = v(""), G = se(null), V = v(""), K = v(""), J = v(null), N = v(!1), Q = v("add"), ne = se(null), ie = v(""), ae = v(""), ee = v(""), p = se(null), L = v(!1);
    function r() {
      p.value = null, L.value = !1;
    }
    const { menuRef: o, style: f } = pt({
      visible: () => !!p.value,
      anchor: () => p.value || { x: 0, y: 0 },
      dismiss: r
    }), F = se(null), I = v("");
    let te = 0, oe = !0, he, Re = () => {
    };
    const q = H(
      () => i.value.sources.find((t) => t.id === m.value) || i.value.sources[0]
    ), ve = H(() => q.value?.sections || []), A = H(
      () => i.value.folders.get(C.value) || ve.value[0]
    ), fe = H(() => {
      if (h.value) {
        const t = i.value.folders.get(h.value);
        if (t) return t;
      }
      return A.value;
    }), je = H(
      () => Dt(xt(q.value))
    ), me = H(() => {
      const t = _.value.trim();
      if (t) {
        const e = Tt(
          q.value,
          i.value.folders,
          C.value,
          t,
          z.value
        );
        return Rt(e);
      }
      return Lt(fe.value);
    }), Ze = H(() => {
      const t = me.value;
      return h.value && i.value.folders.has(h.value) ? h.value : t.find((l) => !l.isRootGroup)?.id || A.value?.id || "";
    });
    function Je(t) {
      C.value = t, h.value = "", r(), $.value = !1, _.value.trim() && z.value === "all" && (_.value = "");
    }
    function Qe(t) {
      h.value = t.id, r();
    }
    function et() {
      const t = fe.value?.parentId;
      t && t !== A.value?.id && i.value.folders.has(t) ? h.value = t : h.value = "";
    }
    function tt(t) {
      m.value = t, C.value = q.value?.sections[0]?.id || "", h.value = "", $.value = !1;
    }
    async function pe() {
      if (!a.open) return;
      const t = ++te;
      S.value = !0, w.value = "";
      try {
        const e = await ht(
          void 0,
          () => !oe || t !== te
        );
        if (!oe || t !== te) return;
        i.value = Ct(e), i.value.sources.some((l) => l.id === m.value) || (m.value = i.value.sources.find((l) => l.id === "1")?.id || i.value.sources[0]?.id || ""), ve.value.some((l) => l.id === C.value) || (C.value = ve.value[0]?.id || "", h.value = ""), h.value && !i.value.folders.has(h.value) && (h.value = "");
      } catch (e) {
        oe && t === te && (w.value = e instanceof Error ? e.message : "读取书签失败。");
      } finally {
        oe && t === te && (S.value = !1);
      }
    }
    function lt() {
      !a.open || b.value || (clearTimeout(he), he = setTimeout(() => {
        pe();
      }, 150));
    }
    async function W(t, e) {
      if (!b.value) {
        b.value = !0, w.value = "", T.value = "";
        try {
          const l = await t();
          return e && (T.value = e), await pe(), l;
        } catch (l) {
          w.value = l instanceof Error ? l.message : "操作失败，请刷新核对。";
          return;
        } finally {
          b.value = !1;
        }
      }
    }
    function X(t, e = "", l = "") {
      r(), $.value = !1, Q.value = "add", ne.value = null, ie.value = t || Ze.value, ae.value = e, ee.value = l, N.value = !0;
    }
    function nt(t) {
      r(), Q.value = "edit", ne.value = t, ie.value = t.parentId, ae.value = "", ee.value = "", N.value = !0;
    }
    async function it(t) {
      if (t.mode === "add") {
        await W(async () => {
          const R = await wt(
            t.targetCategoryId,
            t.title,
            t.url
          );
          if (t.customIconAction === "set" && t.customIconValue && R?.id) {
            const ke = {
              kind: "link",
              id: R.id,
              parentId: t.targetCategoryId,
              title: t.title,
              url: t.url
            };
            await Me(ke, t.customIconValue);
          }
          return R;
        }, `已添加「${t.title}」`) && (N.value = !1);
        return;
      }
      const e = t.link;
      if (!e) return;
      await W(async () => {
        let s = e;
        return t.title !== e.title && (await Te(s, "title", t.title), s = { ...s, title: t.title }), t.url !== e.url && (await Te(s, "url", t.url), s = { ...s, url: t.url }), t.customIconAction === "set" && t.customIconValue ? await Me(s, t.customIconValue) : t.customIconAction === "clear" && Pe(s.id), t.targetCategoryId && t.targetCategoryId !== e.parentId && await ze(e.id, t.targetCategoryId, void 0, !0, e.parentId), !0;
      }, `已保存「${t.title}」`) && (N.value = !1);
    }
    function Ce() {
      r(), $.value = !1, E.value = "create-root", Z.value = q.value?.id || "1", G.value = null, V.value = "", K.value = "", j(() => J.value?.focus());
    }
    function we(t) {
      r(), $.value = !1;
      const e = t || A.value;
      e && (E.value = "create-child", Z.value = e.id, G.value = e, V.value = "", K.value = "", j(() => J.value?.focus()));
    }
    function Fe(t) {
      r(), t.id !== q.value?.id && (E.value = "rename", G.value = t, V.value = t.title, K.value = "", j(() => J.value?.focus()));
    }
    function be() {
      E.value = "", K.value = "", V.value = "", G.value = null;
    }
    async function at() {
      K.value = "";
      let t;
      try {
        t = Ye(V.value);
      } catch (s) {
        K.value = s instanceof Error ? s.message : "分类名称无效。";
        return;
      }
      if (E.value === "rename" && G.value) {
        const s = G.value;
        await W(
          () => Te(s, "title", t),
          `已重命名为「${t}」`
        ) && be();
        return;
      }
      const e = Z.value;
      if (!e) return;
      const l = await W(
        () => $t(e, t),
        `已创建分类「${t}」`
      );
      l?.id && (E.value === "create-root" && (C.value = l.id, h.value = ""), be());
    }
    async function Se(t) {
      if (!L.value) {
        L.value = !0;
        return;
      }
      r(), await W(async () => {
        await Ve(t);
        const e = (l) => {
          for (const s of l.items)
            s.kind === "link" ? Pe(s.id) : e(s);
        };
        e(t);
      }, `已删除分类「${t.title}」`);
    }
    async function ot(t) {
      if (!L.value) {
        L.value = !0;
        return;
      }
      r(), await W(() => Ve(t), `已删除「${t.title}」`);
    }
    function st(t, e) {
      e.preventDefault(), e.stopPropagation(), $.value = !1, L.value = !1, p.value = {
        kind: "category",
        folder: t,
        isLooseRoot: t.id === q.value?.id,
        x: e.clientX,
        y: e.clientY
      };
    }
    function ut(t) {
      t.target.closest(".dl-cat-item, form, button") || (t.preventDefault(), t.stopPropagation(), $.value = !1, L.value = !1, p.value = { kind: "sidebar-blank", x: t.clientX, y: t.clientY });
    }
    function Be(t, e) {
      e.preventDefault(), e.stopPropagation(), $.value = !1, L.value = !1, p.value = { kind: "section", group: t, x: e.clientX, y: e.clientY };
    }
    function rt(t) {
      if (t.target.closest(".dl-tile, .dl-section-head, button, input")) return;
      const e = me.value[0];
      e && Be(e, t);
    }
    function dt(t, e) {
      e.preventDefault(), e.stopPropagation(), $.value = !1, L.value = !1, p.value = { kind: "link", link: t, x: e.clientX, y: e.clientY };
    }
    function ct(t, e) {
      F.value = t, e.dataTransfer && (e.dataTransfer.effectAllowed = "move", e.dataTransfer.setData("text/plain", t.url));
    }
    function vt() {
      F.value = null, I.value = "";
    }
    function $e(t, e) {
      !F.value && !e.dataTransfer?.types?.includes("text/uri-list") && !e.dataTransfer?.types?.includes("text/plain") || (e.preventDefault(), I.value = t);
    }
    async function Ie(t, e) {
      e.preventDefault(), e.stopPropagation(), I.value = "";
      const l = F.value;
      if (F.value = null, l) {
        l.parentId !== t && await W(
          () => ze(l.id, t, void 0, !0, l.parentId),
          "已移动到目标分类"
        );
        return;
      }
      const R = (e.dataTransfer?.getData("text/uri-list") || e.dataTransfer?.getData("text/plain") || "").split(/\r?\n/).find((ke) => ke.trim() && !ke.startsWith("#"))?.trim() || "";
      /^https?:\/\//i.test(R) && (X(t, R, ye(R)), bt.show({
        appName: "Dawn Launcher",
        title: "已捕获拖入网址",
        message: "请核对名称与分类后点击确定添加。"
      }));
    }
    function _e(t) {
      try {
        const e = new URL(t);
        return ["http:", "https:", "ftp:", "file:"].includes(e.protocol) ? t : void 0;
      } catch {
        return;
      }
    }
    function xe() {
      U.value = !U.value, $.value = !1, U.value ? j(() => D.value?.focus()) : _.value = "";
    }
    function Ee(t) {
      if (!(!a.open || N.value) && !(t.isComposing || t.keyCode === 229)) {
        if ((t.ctrlKey || t.metaKey) && t.key.toLowerCase() === "k") {
          t.preventDefault(), U.value = !0, j(() => D.value?.focus());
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
          if (E.value) {
            t.preventDefault(), be();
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
    return Ge(
      () => a.open,
      (t) => {
        t ? pe() : (r(), $.value = !1, N.value = !1, E.value = "");
      },
      { immediate: !0 }
    ), Ke(() => {
      Re = yt(lt), window.addEventListener("keydown", Ee);
    }), Ne(() => {
      oe = !1, ++te, clearTimeout(he), Re(), window.removeEventListener("keydown", Ee);
    }), (t, e) => (u(), ue(He, { to: "body" }, [
      d.open ? (u(), ue(Le(Oe), {
        key: 0,
        id: "bookmark-launcher-workspace",
        "window-id": "bookmark-launcher",
        title: "Dawn Launcher",
        visible: d.open,
        "default-width": 860,
        "default-height": 580,
        "min-width": 520,
        "min-height": 380,
        "show-minimize": !1,
        "show-maximize": !1,
        "custom-class": "lw-dawn-launcher-window",
        onClose: e[13] || (e[13] = (l) => y("close"))
      }, {
        title: re(() => [...e[28] || (e[28] = [
          n("span", { class: "dl-window-title" }, "Dawn Launcher", -1)
        ])]),
        "header-actions": re(() => [
          n("div", {
            class: "dl-header-icons",
            onPointerdown: e[7] || (e[7] = O(() => {
            }, ["stop"]))
          }, [
            n("button", {
              type: "button",
              class: "dl-head-icon-btn",
              title: "添加网站",
              "aria-label": "添加网站",
              disabled: b.value,
              onClick: e[0] || (e[0] = (l) => X())
            }, [
              le(De, {
                name: "plus",
                size: 15
              })
            ], 8, pl),
            n("button", {
              type: "button",
              class: M(["dl-head-icon-btn", { active: U.value }]),
              title: "搜索网站 (Ctrl/⌘+K)",
              "aria-label": "搜索网站",
              onClick: xe
            }, [
              le(De, {
                name: "search",
                size: 14
              })
            ], 2),
            n("div", bl, [
              n("button", {
                type: "button",
                class: M(["dl-head-icon-btn", { active: $.value }]),
                title: "菜单与视图设置",
                "aria-label": "菜单与视图设置",
                onClick: e[1] || (e[1] = (l) => $.value = !$.value)
              }, [
                le(De, {
                  name: "menu",
                  size: 15
                })
              ], 2),
              $.value ? (u(), c("div", {
                key: 0,
                class: "dl-dropdown-menu",
                onClick: e[6] || (e[6] = O(() => {
                }, ["stop"]))
              }, [
                n("button", {
                  type: "button",
                  class: "dl-drop-item",
                  onClick: e[2] || (e[2] = (l) => X())
                }, " + 添加网站 "),
                n("button", {
                  type: "button",
                  class: "dl-drop-item",
                  onClick: e[3] || (e[3] = (l) => Ce())
                }, " + 新建一级分类 "),
                A.value && A.value.id !== q.value?.id ? (u(), c("button", {
                  key: 0,
                  type: "button",
                  class: "dl-drop-item",
                  onClick: e[4] || (e[4] = (l) => we(A.value))
                }, " + 新建子分类（到「" + g(A.value.title) + "」） ", 1)) : x("", !0),
                e[31] || (e[31] = n("div", { class: "dl-drop-sep" }, null, -1)),
                e[32] || (e[32] = n("div", { class: "dl-drop-label" }, "图标大小", -1)),
                n("div", kl, [
                  (u(), c(P, null, Y(["sm", "md", "lg"], (l) => n("button", {
                    key: l,
                    type: "button",
                    class: M(["dl-size-pill", { active: B.value === l }]),
                    onClick: (s) => B.value = l
                  }, g(l === "sm" ? "小" : l === "md" ? "中" : "大"), 11, gl)), 64))
                ]),
                i.value.sources.length > 1 ? (u(), c(P, { key: 1 }, [
                  e[29] || (e[29] = n("div", { class: "dl-drop-sep" }, null, -1)),
                  e[30] || (e[30] = n("div", { class: "dl-drop-label" }, "书签来源", -1)),
                  (u(!0), c(P, null, Y(i.value.sources, (l) => (u(), c("button", {
                    key: l.id,
                    type: "button",
                    class: M(["dl-drop-item", { active: l.id === q.value?.id }]),
                    onClick: (s) => tt(l.id)
                  }, g(l.id === q.value?.id ? "✓ " : "") + g(l.title), 11, yl))), 128))
                ], 64)) : x("", !0),
                e[33] || (e[33] = n("div", { class: "dl-drop-sep" }, null, -1)),
                n("button", {
                  type: "button",
                  class: "dl-drop-item",
                  onClick: e[5] || (e[5] = (l) => {
                    $.value = !1, pe();
                  })
                }, " ↻ 刷新浏览器书签 ")
              ])) : x("", !0)
            ])
          ], 32)
        ]),
        default: re(() => [
          n("div", {
            class: "dl-body",
            onClick: e[12] || (e[12] = (l) => $.value = !1)
          }, [
            n("aside", {
              class: "dl-sidebar",
              "aria-label": "一级分类",
              onContextmenu: ut
            }, [
              n("div", hl, [
                (u(!0), c(P, null, Y(ve.value, (l) => (u(), c("button", {
                  key: l.id,
                  type: "button",
                  class: M(["dl-cat-item", {
                    active: A.value?.id === l.id,
                    "drop-hover": I.value === l.id
                  }]),
                  onClick: (s) => Je(l.id),
                  onContextmenu: (s) => st(l, s),
                  onDragover: (s) => $e(l.id, s),
                  onDragleave: (s) => I.value === l.id && (I.value = ""),
                  onDrop: (s) => Ie(l.id, s)
                }, [
                  n("span", wl, g(l.title), 1),
                  e[34] || (e[34] = n("span", {
                    class: "dl-cat-chevron",
                    "aria-hidden": "true"
                  }, "›", -1))
                ], 42, Cl))), 128))
              ]),
              E.value ? (u(), c("form", {
                key: 0,
                class: "dl-cat-form",
                onSubmit: O(at, ["prevent"])
              }, [
                n("div", $l, g(E.value === "rename" ? `重命名「${G.value?.title || ""}」` : E.value === "create-child" ? `新建子分类（${G.value?.title || ""}）` : "新建一级分类"), 1),
                de(n("input", {
                  ref_key: "catFormInputRef",
                  ref: J,
                  "onUpdate:modelValue": e[8] || (e[8] = (l) => V.value = l),
                  type: "text",
                  class: "dl-cat-input",
                  maxlength: "100",
                  placeholder: "输入名称回车保存",
                  disabled: b.value
                }, null, 8, Il), [
                  [ce, V.value]
                ]),
                K.value ? (u(), c("p", xl, g(K.value), 1)) : x("", !0),
                n("div", Dl, [
                  n("button", {
                    type: "submit",
                    class: "dl-mini-btn primary",
                    disabled: b.value
                  }, "保存", 8, Tl),
                  n("button", {
                    type: "button",
                    class: "dl-mini-btn",
                    disabled: b.value,
                    onClick: be
                  }, " 取消 ", 8, Ll)
                ])
              ], 32)) : (u(), c("button", {
                key: 1,
                type: "button",
                class: "dl-sidebar-add",
                title: "新建一级分类",
                disabled: b.value,
                onClick: Ce
              }, " + 新建分类 ", 8, Rl))
            ], 32),
            n("main", {
              class: "dl-main",
              onContextmenu: rt
            }, [
              U.value ? (u(), c("div", Fl, [
                de(n("input", {
                  ref_key: "searchInputRef",
                  ref: D,
                  "onUpdate:modelValue": e[9] || (e[9] = (l) => _.value = l),
                  type: "search",
                  class: "dl-search-input",
                  placeholder: "搜索网站名称或网址…",
                  "aria-label": "搜索网站"
                }, null, 512), [
                  [ce, _.value]
                ]),
                n("button", {
                  type: "button",
                  class: "dl-scope-btn",
                  onClick: e[10] || (e[10] = (l) => z.value = z.value === "all" ? "category" : "all")
                }, g(z.value === "all" ? "全部分类" : "当前分类"), 1),
                n("button", {
                  type: "button",
                  class: "dl-search-close",
                  onClick: xe
                }, "✕")
              ])) : x("", !0),
              h.value && fe.value ? (u(), c("div", Sl, [
                n("button", {
                  type: "button",
                  class: "dl-mini-btn",
                  onClick: et
                }, " ‹ 返回上级 "),
                n("span", Bl, g(fe.value.path), 1)
              ])) : x("", !0),
              w.value || T.value ? (u(), c("div", {
                key: 2,
                class: M(["dl-toast", { error: !!w.value }])
              }, [
                n("span", null, g(w.value || T.value), 1),
                n("button", {
                  type: "button",
                  class: "dl-toast-close",
                  onClick: e[11] || (e[11] = (l) => {
                    w.value = "", T.value = "";
                  })
                }, "✕")
              ], 2)) : x("", !0),
              n("div", _l, [
                S.value && !i.value.sources.length ? (u(), c("div", El, " 正在读取书签… ")) : me.value.length ? (u(!0), c(P, { key: 1 }, Y(me.value, (l) => (u(), c("section", {
                  key: l.id,
                  class: M(["dl-section", { "drop-hover": I.value === l.id }]),
                  onContextmenu: (s) => Be(l, s),
                  onDragover: (s) => $e(l.id, s),
                  onDragleave: (s) => I.value === l.id && (I.value = ""),
                  onDrop: (s) => Ie(l.id, s)
                }, [
                  n("header", Al, [
                    n("h3", Ml, g(l.title), 1),
                    n("div", Pl, [
                      n("button", {
                        type: "button",
                        class: "dl-sec-act",
                        title: `添加网站到「${l.title}」`,
                        onClick: (s) => X(l.id)
                      }, " + 添加网站 ", 8, zl)
                    ])
                  ]),
                  l.links.length || l.nestedFolders.length ? (u(), c("div", {
                    key: 0,
                    class: M(["dl-grid", `size-${B.value}`])
                  }, [
                    (u(!0), c(P, null, Y(l.nestedFolders, (s) => (u(), c("button", {
                      key: s.id,
                      type: "button",
                      class: "dl-tile dl-folder-tile",
                      title: s.title,
                      onClick: (R) => Qe(s),
                      onDragover: (R) => $e(s.id, R),
                      onDrop: (R) => Ie(s.id, R)
                    }, [
                      e[35] || (e[35] = n("div", {
                        class: "dl-tile-icon dl-folder-badge",
                        "aria-hidden": "true"
                      }, "📁", -1)),
                      n("span", ql, g(s.title), 1)
                    ], 40, Vl))), 128)),
                    (u(!0), c(P, null, Y(l.links, (s) => (u(), c("a", {
                      key: s.id,
                      class: "dl-tile",
                      href: _e(s.url),
                      target: "_blank",
                      rel: "noopener noreferrer",
                      title: `${s.title}
${s.url}`,
                      draggable: "true",
                      onDragstart: (R) => ct(s, R),
                      onDragend: vt,
                      onContextmenu: (R) => dt(s, R)
                    }, [
                      n("div", Kl, [
                        le(Xe, { link: s }, null, 8, ["link"])
                      ]),
                      n("span", Nl, g(s.title), 1)
                    ], 40, Gl))), 128))
                  ], 2)) : (u(), c("p", Hl, [
                    e[36] || (e[36] = Ue(" 暂无网站， ", -1)),
                    n("button", {
                      type: "button",
                      class: "dl-link-btn",
                      onClick: (s) => X(l.id)
                    }, " 点击添加 ", 8, Ol),
                    e[37] || (e[37] = Ue(" 或拖入网址 ", -1))
                  ]))
                ], 42, Ul))), 128)) : (u(), c("div", Wl, [
                  _.value.trim() ? (u(), c("p", Xl, "未找到匹配「" + g(_.value.trim()) + "」的网站", 1)) : (u(), c("p", Yl, "暂无分类或网站，右键空白处或点击右上角「+」开始添加"))
                ]))
              ])
            ], 32)
          ])
        ]),
        _: 1
      }, 8, ["visible"])) : x("", !0),
      p.value ? (u(), c("div", {
        key: 1,
        ref_key: "ctxMenuRef",
        ref: o,
        class: "folder-menu dl-ctx-menu",
        role: "menu",
        style: mt(Le(f)),
        onPointerdown: e[25] || (e[25] = O(() => {
        }, ["stop"])),
        onContextmenu: e[26] || (e[26] = O(() => {
        }, ["prevent", "stop"]))
      }, [
        p.value.kind === "link" ? (u(), c(P, { key: 0 }, [
          n("a", {
            class: "dl-ctx-item",
            href: _e(p.value.link.url),
            target: "_blank",
            rel: "noopener noreferrer",
            onClick: r
          }, " 打开网站 ", 8, jl),
          n("button", {
            type: "button",
            class: "dl-ctx-item",
            onClick: e[14] || (e[14] = (l) => nt(p.value.link))
          }, " 编辑项目 "),
          n("button", {
            type: "button",
            class: M(["dl-ctx-item danger", { "is-confirming": L.value }]),
            onClick: e[15] || (e[15] = (l) => ot(p.value.link))
          }, g(L.value ? "确定删除此网站？" : "删除项目"), 3)
        ], 64)) : p.value.kind === "section" ? (u(), c(P, { key: 1 }, [
          n("button", {
            type: "button",
            class: "dl-ctx-item",
            onClick: e[16] || (e[16] = (l) => X(p.value.group.id))
          }, " 添加网站到「" + g(p.value.group.title) + "」 ", 1),
          A.value && A.value.id !== q.value?.id ? (u(), c("button", {
            key: 0,
            type: "button",
            class: "dl-ctx-item",
            onClick: e[17] || (e[17] = (l) => we(A.value))
          }, " 新建子分类 ")) : x("", !0),
          !p.value.group.isRootGroup && i.value.folders.get(p.value.group.id) ? (u(), c(P, { key: 1 }, [
            n("button", {
              type: "button",
              class: "dl-ctx-item",
              onClick: e[18] || (e[18] = (l) => Fe(i.value.folders.get(p.value.group.id)))
            }, " 重命名「" + g(p.value.group.title) + "」 ", 1),
            n("button", {
              type: "button",
              class: M(["dl-ctx-item danger", { "is-confirming": L.value }]),
              onClick: e[19] || (e[19] = (l) => Se(i.value.folders.get(p.value.group.id)))
            }, g(L.value ? `确认删除及 ${i.value.folders.get(p.value.group.id).count} 个书签？` : "删除此子分类"), 3)
          ], 64)) : x("", !0)
        ], 64)) : p.value.kind === "category" ? (u(), c(P, { key: 2 }, [
          n("button", {
            type: "button",
            class: "dl-ctx-item",
            onClick: e[20] || (e[20] = (l) => X(p.value.folder.id))
          }, " 添加网站到此分类 "),
          p.value.isLooseRoot ? x("", !0) : (u(), c("button", {
            key: 0,
            type: "button",
            class: "dl-ctx-item",
            onClick: e[21] || (e[21] = (l) => we(p.value.folder))
          }, " 新建子分类 ")),
          p.value.isLooseRoot ? x("", !0) : (u(), c("button", {
            key: 1,
            type: "button",
            class: "dl-ctx-item",
            onClick: e[22] || (e[22] = (l) => Fe(p.value.folder))
          }, " 重命名分类 ")),
          p.value.isLooseRoot ? x("", !0) : (u(), c("button", {
            key: 2,
            type: "button",
            class: M(["dl-ctx-item danger", { "is-confirming": L.value }]),
            onClick: e[23] || (e[23] = (l) => Se(p.value.folder))
          }, g(L.value ? `确认删除及 ${p.value.folder.count} 个书签？` : "删除分类"), 3))
        ], 64)) : p.value.kind === "sidebar-blank" ? (u(), c("button", {
          key: 3,
          type: "button",
          class: "dl-ctx-item",
          onClick: e[24] || (e[24] = (l) => Ce())
        }, " 新建分类 ")) : x("", !0)
      ], 36)) : x("", !0),
      le(ml, {
        open: N.value,
        mode: Q.value,
        link: ne.value,
        "default-category-id": ie.value,
        "prefill-url": ae.value,
        "prefill-title": ee.value,
        categories: je.value,
        saving: b.value,
        onClose: e[27] || (e[27] = (l) => N.value = !1),
        onSubmit: it
      }, null, 8, ["open", "mode", "link", "default-category-id", "prefill-url", "prefill-title", "categories", "saving"])
    ]));
  }
}), dn = /* @__PURE__ */ We(Zl, [["__scopeId", "data-v-eea4bd67"]]);
export {
  dn as default
};
