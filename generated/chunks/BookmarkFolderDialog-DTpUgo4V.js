import { d as y, e as u, f as g, i as s, L as w, s as h, w as b, b as P, o as S, y as L, j as $, z, u as r, m as n, t as k, l as E, h as F, g as I, D as W } from "./vendor-vue-DOKIb4WN.js";
import { _ as v } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { u as H } from "./useWindowDraggable-BzliLLTK.js";
const N = { class: "launcher-folder-dialog-shell" }, R = /* @__PURE__ */ y({
  __name: "LauncherFolderSurface",
  setup(o, { expose: d }) {
    const a = h(null);
    return d({ element: a }), (l, i) => (u(), g("dialog", {
      ref_key: "element",
      ref: a,
      class: "launcher-dialog launcher-folder-dialog"
    }, [
      s("div", N, [
        w(l.$slots, "default", {}, void 0, !0)
      ])
    ], 512));
  }
}), V = /* @__PURE__ */ v(R, [["__scopeId", "data-v-84e6d643"]]), M = ["disabled"], j = { class: "launcher-folder-title-box" }, T = ["title"], U = ["disabled"], q = {
  key: 0,
  class: "bookmark-folder-status",
  role: "status"
}, A = { class: "launcher-folder-dialog-items bookmark-folder-content" }, G = /* @__PURE__ */ y({
  __name: "BookmarkFolderDialog",
  props: {
    folder: {},
    busy: { type: Boolean },
    status: {}
  },
  emits: ["close", "up"],
  setup(o, { emit: d }) {
    const a = o, l = d, i = h(null), { panelRef: _, headerRef: D, initialStyle: B, onHeaderPointerDown: f, stopInteractions: C, isDragging: x } = H({
      windowId: "bookmark-folder",
      managed: !1,
      defaultWidth: 440,
      defaultHeight: 340,
      minWidth: 280,
      minHeight: 200,
      resizable: !1,
      active: () => !a.busy
    });
    b(() => i.value?.element, (t) => {
      _.value = t || null;
    }, { flush: "post" }), b(() => a.busy, (t) => {
      t && C();
    });
    function m() {
      a.busy || l("close");
    }
    function c(t) {
      t.key === "Escape" && (t.preventDefault(), t.stopPropagation(), m());
    }
    return P(() => window.addEventListener("keydown", c)), S(() => window.removeEventListener("keydown", c)), (t, e) => (u(), L(W, { to: "body" }, [
      $(V, {
        ref_key: "surface",
        ref: i,
        id: "bookmark-folder-dialog",
        open: "",
        style: I(r(B)),
        "data-opened": "active",
        class: F({ dragging: r(x) }),
        "aria-label": "书签文件夹",
        onPointerdown: e[4] || (e[4] = n(() => {
        }, ["stop"])),
        onContextmenu: e[5] || (e[5] = n(() => {
        }, ["stop"])),
        onWheel: e[6] || (e[6] = n(() => {
        }, ["stop"]))
      }, {
        default: z(() => [
          s("header", {
            ref_key: "headerRef",
            ref: D,
            title: "按住标题栏可拖动",
            onPointerdown: e[3] || (e[3] = //@ts-ignore
            (...p) => r(f) && r(f)(...p))
          }, [
            s("button", {
              type: "button",
              disabled: o.busy,
              title: "返回上一级",
              onPointerdown: e[0] || (e[0] = n(() => {
              }, ["stop"])),
              onClick: e[1] || (e[1] = (p) => l("up"))
            }, "‹", 40, M),
            s("div", j, [
              s("h2", {
                title: o.folder.path
              }, k(o.folder.title), 9, T)
            ]),
            e[7] || (e[7] = s("div", {
              class: "launcher-folder-drag-spacer",
              "aria-hidden": "true"
            }, null, -1)),
            s("button", {
              type: "button",
              disabled: o.busy,
              title: "关闭",
              "aria-label": "关闭书签文件夹",
              onPointerdown: e[2] || (e[2] = n(() => {
              }, ["stop"])),
              onClick: m
            }, "✕", 40, U)
          ], 544),
          o.status ? (u(), g("span", q, k(o.status), 1)) : E("", !0),
          s("div", A, [
            w(t.$slots, "default", {}, void 0, !0)
          ])
        ]),
        _: 3
      }, 8, ["style", "class"])
    ]));
  }
}), Q = /* @__PURE__ */ v(G, [["__scopeId", "data-v-5d029e83"]]);
export {
  Q as default
};
