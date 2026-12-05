import { d as V, P as j, w as q, o as J, h as U, q as G, J as O, b as d, e as w, f as o, L as f, t as c, m as g, p as a, u as e, F as Q, j as X, n as Y, g as Z, x as M } from "./vendor-vue-F3c1IavX.js";
import { u as _ } from "./useWindowDraggable-CBFYSnOU.js";
import { w as y, d as ee } from "./api-client-CwOtWpkb.js";
import { t as r, _ as ie } from "./_plugin-vue_export-helper-BHnenOGm.js";
/* empty css                                                                        */
const oe = ["id", "aria-label"], te = { class: "lw-window-header-left" }, ne = ["src"], se = {
  key: 1,
  class: "lw-window-icon",
  "aria-hidden": "true"
}, le = { class: "lw-window-title" }, re = { class: "lw-window-header-center" }, ae = { class: "lw-window-header-right" }, de = { class: "lw-window-controls" }, we = ["title", "aria-label"], ue = ["title", "aria-label"], ce = ["title", "aria-label"], me = { class: "lw-window-body" }, fe = {
  key: 0,
  class: "lw-window-error-boundary"
}, ge = { class: "lw-error-card" }, ve = { class: "lw-error-title" }, ze = { class: "lw-error-desc" }, he = { class: "lw-error-details" }, be = { class: "lw-error-actions" }, ye = {
  key: 0,
  class: "lw-window-footer"
}, pe = /* @__PURE__ */ V({
  __name: "AppWindowFrame",
  props: {
    windowId: {},
    id: {},
    title: {},
    icon: {},
    visible: { type: Boolean, default: !0 },
    defaultWidth: { default: 840 },
    defaultHeight: { default: 580 },
    minWidth: { default: 380 },
    minHeight: { default: 260 },
    resizable: { type: Boolean, default: !0 },
    showMinimize: { type: Boolean, default: !0 },
    showMaximize: { type: Boolean, default: !0 },
    showClose: { type: Boolean, default: !0 },
    customClass: {},
    customStyle: {},
    storageKey: {}
  },
  emits: ["minimize", "close", "activate"],
  setup(t, { expose: B, emit: H }) {
    const s = t, z = H, {
      panelRef: m,
      headerRef: x,
      initialStyle: F,
      isDragging: R,
      isResizing: A,
      isMaximized: v,
      bringToFront: h,
      restoreSavedPosition: p,
      onHeaderPointerDown: W,
      onResizePointerDown: u,
      toggleMaximize: b
    } = _({
      windowId: s.windowId,
      storageKey: s.storageKey,
      defaultWidth: s.defaultWidth,
      defaultHeight: s.defaultHeight,
      minWidth: s.minWidth,
      minHeight: s.minHeight,
      resizable: s.resizable,
      onFocus: () => {
        z("activate");
      }
    }), I = Z(() => ee.activeId === s.windowId);
    function L() {
      h();
    }
    function K(l) {
      const i = l.target;
      !i || i.closest("button, a, input, select, textarea, [draggable='true']") || s.resizable && s.showMaximize && b();
    }
    function D() {
      z("minimize");
    }
    function N() {
      D(), y.minimize(s.windowId);
    }
    const k = M(!1), C = M(!1), P = M("");
    j((l, i, n) => (console.error(`[AppWindowFrame:${s.windowId}] 捕获到组件内部错误:`, l, n), C.value = !0, P.value = l?.message || String(l) || "未知渲染异常", !1));
    function T() {
      C.value = !1, P.value = "";
    }
    function S() {
      k.value = !0, m.value && (m.value.style.display = "none"), z("close");
    }
    function $() {
      S(), y.close(s.windowId);
    }
    q(
      () => s.visible,
      (l) => {
        l && (k.value = !1, m.value && (m.value.style.display = ""), h(), p());
      }
    );
    const E = () => m.value;
    return J(() => {
      y.register({
        id: s.windowId,
        title: s.title,
        icon: s.icon,
        getElement: E,
        onActivate: () => {
          z("activate"), h();
        },
        onMinimize: () => {
          D();
        },
        onClose: () => (S(), !0)
      }), s.visible && p();
    }), U(() => {
      y.unregister(s.windowId, E);
    }), B({
      panelRef: m,
      bringToFront: h,
      restoreSavedPosition: p,
      toggleMaximize: b
    }), (l, i) => G((d(), w("section", {
      id: t.id || `${t.windowId}-workspace`,
      ref_key: "panelRef",
      ref: m,
      class: Y(["lw-window-frame", [
        t.customClass,
        {
          "is-active": I.value,
          "workspace-focused": I.value,
          "is-dragging": e(R),
          "is-resizing": e(A),
          "is-maximized": e(v)
        }
      ]]),
      style: X([t.customStyle, e(F)]),
      "aria-label": t.title,
      onPointerdown: L
    }, [
      o("header", {
        ref_key: "headerRef",
        ref: x,
        class: "lw-window-header ms-drag-handle",
        onPointerdown: i[1] || (i[1] = //@ts-ignore
        (...n) => e(W) && e(W)(...n)),
        onDblclick: K
      }, [
        o("div", te, [
          f(l.$slots, "title", {}, () => [
            t.icon && (t.icon.includes("/") || t.icon.endsWith(".png") || t.icon.endsWith(".svg")) ? (d(), w("img", {
              key: 0,
              src: t.icon,
              class: "lw-window-icon-img",
              alt: ""
            }, null, 8, ne)) : t.icon ? (d(), w("span", se, c(t.icon), 1)) : g("", !0),
            o("h2", le, c(t.title), 1)
          ], !0),
          f(l.$slots, "header-left", {}, void 0, !0)
        ]),
        o("div", re, [
          f(l.$slots, "header-center", {}, void 0, !0)
        ]),
        o("div", ae, [
          f(l.$slots, "header-actions", {}, void 0, !0),
          f(l.$slots, "window-controls", {}, () => [
            o("div", de, [
              t.showMinimize ? (d(), w("button", {
                key: 0,
                type: "button",
                class: "lw-win-btn lw-win-minimize",
                title: e(r)("window.minimize"),
                "aria-label": e(r)("window.minimize"),
                onClick: a(N, ["stop"])
              }, " − ", 8, we)) : g("", !0),
              t.showMaximize && t.resizable ? (d(), w("button", {
                key: 1,
                type: "button",
                class: "lw-win-btn lw-win-maximize",
                title: e(v) ? e(r)("window.restore") : e(r)("window.maximize"),
                "aria-label": e(v) ? e(r)("window.restore") : e(r)("window.maximize"),
                onClick: i[0] || (i[0] = a(
                  //@ts-ignore
                  (...n) => e(b) && e(b)(...n),
                  ["stop"]
                ))
              }, c(e(v) ? "❐" : "□"), 9, ue)) : g("", !0),
              t.showClose ? (d(), w("button", {
                key: 2,
                type: "button",
                class: "lw-win-btn lw-win-close",
                title: e(r)("window.closeWindow"),
                "aria-label": e(r)("window.closeWindow"),
                onClick: a($, ["stop"])
              }, " ✕ ", 8, ce)) : g("", !0)
            ])
          ], !0)
        ])
      ], 544),
      o("div", me, [
        C.value ? (d(), w("div", fe, [
          o("div", ge, [
            i[10] || (i[10] = o("span", { class: "lw-error-icon" }, "⚠️", -1)),
            o("h3", ve, c(e(r)("window.renderError", { title: t.title })), 1),
            o("p", ze, c(e(r)("window.renderErrorDesc")), 1),
            o("div", he, [
              o("code", null, c(P.value), 1)
            ]),
            o("div", be, [
              o("button", {
                type: "button",
                class: "lw-error-btn primary",
                onClick: T
              }, c(e(r)("window.retry")), 1),
              o("button", {
                type: "button",
                class: "lw-error-btn secondary",
                onClick: $
              }, c(e(r)("window.closeThis")), 1)
            ])
          ])
        ])) : f(l.$slots, "default", {}, void 0, !0, 1)
      ]),
      l.$slots.footer ? (d(), w("footer", ye, [
        f(l.$slots, "footer", {}, void 0, !0)
      ])) : g("", !0),
      t.resizable && !e(v) ? (d(), w(Q, { key: 1 }, [
        o("i", {
          class: "lw-resize-edge lw-resize-n",
          onPointerdown: i[2] || (i[2] = a((n) => e(u)(n, "n"), ["stop"]))
        }, null, 32),
        o("i", {
          class: "lw-resize-edge lw-resize-e",
          onPointerdown: i[3] || (i[3] = a((n) => e(u)(n, "e"), ["stop"]))
        }, null, 32),
        o("i", {
          class: "lw-resize-edge lw-resize-s",
          onPointerdown: i[4] || (i[4] = a((n) => e(u)(n, "s"), ["stop"]))
        }, null, 32),
        o("i", {
          class: "lw-resize-edge lw-resize-w",
          onPointerdown: i[5] || (i[5] = a((n) => e(u)(n, "w"), ["stop"]))
        }, null, 32),
        o("i", {
          class: "lw-resize-corner lw-resize-se",
          onPointerdown: i[6] || (i[6] = a((n) => e(u)(n, "se"), ["stop"]))
        }, null, 32),
        o("i", {
          class: "lw-resize-corner lw-resize-sw",
          onPointerdown: i[7] || (i[7] = a((n) => e(u)(n, "sw"), ["stop"]))
        }, null, 32),
        o("i", {
          class: "lw-resize-corner lw-resize-ne",
          onPointerdown: i[8] || (i[8] = a((n) => e(u)(n, "ne"), ["stop"]))
        }, null, 32),
        o("i", {
          class: "lw-resize-corner lw-resize-nw",
          onPointerdown: i[9] || (i[9] = a((n) => e(u)(n, "nw"), ["stop"]))
        }, null, 32)
      ], 64)) : g("", !0)
    ], 46, oe)), [
      [O, t.visible && !k.value]
    ]);
  }
}), Ie = /* @__PURE__ */ ie(pe, [["__scopeId", "data-v-5e8f32c9"]]);
export {
  Ie as A
};
