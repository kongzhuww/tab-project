import { d as g, f as u, g as y, h as s, K as w, b as h, w as k, o as P, e as S, l as $, A as z, z as E, u as r, k as n, t as b, j as F, q as I, n as L, T as W } from "./vendor-vue-CDQTI_pw.js";
import { _ as v } from "./_plugin-vue_export-helper-C2nGjmsA.js";
import { u as H } from "./useWindowDraggable-wlJU4FjW.js";
const N = { class: "launcher-folder-dialog-shell" }, R = /* @__PURE__ */ g({
  __name: "LauncherFolderSurface",
  setup(o, { expose: d }) {
    const a = h(null);
    return d({ element: a }), (l, i) => (u(), y("dialog", {
      ref_key: "element",
      ref: a,
      class: "launcher-dialog launcher-folder-dialog"
    }, [
      s("div", N, [
        w(l.$slots, "default", {}, void 0, !0)
      ])
    ], 512));
  }
}), V = /* @__PURE__ */ v(R, [["__scopeId", "data-v-84e6d643"]]), M = ["disabled"], T = { class: "launcher-folder-title-box" }, j = ["title"], q = ["disabled"], A = {
  key: 0,
  class: "bookmark-folder-status",
  role: "status"
}, K = { class: "launcher-folder-dialog-items bookmark-folder-content" }, U = /* @__PURE__ */ g({
  __name: "BookmarkFolderDialog",
  props: {
    folder: {},
    busy: { type: Boolean },
    status: {}
  },
  emits: ["close", "up"],
  setup(o, { emit: d }) {
    const a = o, l = d, i = h(null), { panelRef: _, headerRef: B, initialStyle: C, onHeaderPointerDown: f, stopInteractions: D, isDragging: x } = H({
      windowId: "bookmark-folder",
      managed: !1,
      defaultWidth: 440,
      defaultHeight: 340,
      minWidth: 280,
      minHeight: 200,
      resizable: !1,
      active: () => !a.busy
    });
    k(() => i.value?.element, (t) => {
      _.value = t || null;
    }, { flush: "post" }), k(() => a.busy, (t) => {
      t && D();
    });
    function c() {
      a.busy || l("close");
    }
    function m(t) {
      t.key === "Escape" && (t.preventDefault(), t.stopPropagation(), c());
    }
    return P(() => window.addEventListener("keydown", m)), S(() => window.removeEventListener("keydown", m)), (t, e) => (u(), $(W, { to: "body" }, [
      z(V, {
        ref_key: "surface",
        ref: i,
        id: "bookmark-folder-dialog",
        open: "",
        style: L(r(C)),
        "data-opened": "active",
        class: I({ dragging: r(x) }),
        "aria-label": "书签文件夹",
        onPointerdown: e[4] || (e[4] = n(() => {
        }, ["stop"])),
        onContextmenu: e[5] || (e[5] = n(() => {
        }, ["stop"])),
        onWheel: e[6] || (e[6] = n(() => {
        }, ["stop"]))
      }, {
        default: E(() => [
          s("header", {
            ref_key: "headerRef",
            ref: B,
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
            s("div", T, [
              s("h2", {
                title: o.folder.path
              }, b(o.folder.title), 9, j)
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
              onClick: c
            }, "✕", 40, q)
          ], 544),
          o.status ? (u(), y("span", A, b(o.status), 1)) : F("", !0),
          s("div", K, [
            w(t.$slots, "default", {}, void 0, !0)
          ])
        ]),
        _: 3
      }, 8, ["style", "class"])
    ]));
  }
}), Q = /* @__PURE__ */ v(U, [["__scopeId", "data-v-5d029e83"]]);
export {
  Q as default
};
