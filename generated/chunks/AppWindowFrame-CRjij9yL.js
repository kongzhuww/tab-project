import { d as U, P as q, w as G, b as J, o as O, p as Q, I as X, e as d, f as w, i as t, L as m, u as e, y as Y, t as f, l as z, m as r, j as k, F as Z, g as _, h as ee, x as ie, s as W } from "./vendor-vue-DOKIb4WN.js";
import { u as oe } from "./useWindowDraggable-BzliLLTK.js";
import { w as p, d as te } from "./api-client-BN2purJU.js";
import { t as a, _ as ne } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { i as se, A as h } from "./AppIcon-CffZG8Sg.js";
/* empty css                                                                        */
const le = ["id", "aria-label"], ae = { class: "lw-window-header-left" }, re = ["src"], de = {
  key: 2,
  class: "lw-window-icon",
  "aria-hidden": "true"
}, we = { class: "lw-window-title" }, ce = { class: "lw-window-header-center" }, ue = { class: "lw-window-header-right" }, me = { class: "lw-window-controls" }, fe = ["title", "aria-label"], ze = ["title", "aria-label"], ge = ["title", "aria-label"], he = { class: "lw-window-body" }, ve = {
  key: 0,
  class: "lw-window-error-boundary"
}, be = { class: "lw-error-card" }, ye = { class: "lw-error-icon" }, ke = { class: "lw-error-title" }, pe = { class: "lw-error-desc" }, Ce = { class: "lw-error-details" }, Pe = { class: "lw-error-actions" }, Ie = {
  key: 0,
  class: "lw-window-footer"
}, Me = /* @__PURE__ */ U({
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
  setup(i, { expose: A, emit: H }) {
    const s = i, v = H, {
      panelRef: u,
      headerRef: F,
      initialStyle: R,
      isDragging: L,
      isResizing: N,
      isMaximized: g,
      bringToFront: b,
      restoreSavedPosition: C,
      onHeaderPointerDown: D,
      onResizePointerDown: c,
      toggleMaximize: y
    } = oe({
      windowId: s.windowId,
      storageKey: s.storageKey,
      defaultWidth: s.defaultWidth,
      defaultHeight: s.defaultHeight,
      minWidth: s.minWidth,
      minHeight: s.minHeight,
      resizable: s.resizable,
      onFocus: () => {
        v("activate");
      }
    }), S = ie(() => te.activeId === s.windowId);
    function K() {
      b();
    }
    function V(l) {
      const o = l.target;
      !o || o.closest("button, a, input, select, textarea, [draggable='true']") || s.resizable && s.showMaximize && y();
    }
    function $() {
      v("minimize");
    }
    function T() {
      $(), p.minimize(s.windowId);
    }
    const P = W(!1), I = W(!1), M = W("");
    q((l, o, n) => (console.error(`[AppWindowFrame:${s.windowId}] 捕获到组件内部错误:`, l, n), I.value = !0, M.value = l?.message || String(l) || "未知渲染异常", !1));
    function j() {
      I.value = !1, M.value = "";
    }
    function B() {
      P.value = !0, u.value && (u.value.style.display = "none"), v("close");
    }
    function E() {
      B(), p.close(s.windowId);
    }
    G(
      () => s.visible,
      (l) => {
        l && (P.value = !1, u.value && (u.value.style.display = ""), b(), C());
      }
    );
    const x = () => u.value;
    return J(() => {
      p.register({
        id: s.windowId,
        title: s.title,
        icon: s.icon,
        getElement: x,
        onActivate: () => {
          v("activate"), b();
        },
        onMinimize: () => {
          $();
        },
        onClose: () => (B(), !0)
      }), s.visible && C();
    }), O(() => {
      p.unregister(s.windowId, x);
    }), A({
      panelRef: u,
      bringToFront: b,
      restoreSavedPosition: C,
      toggleMaximize: y
    }), (l, o) => Q((d(), w("section", {
      id: i.id || `${i.windowId}-workspace`,
      ref_key: "panelRef",
      ref: u,
      class: ee(["lw-window-frame", [
        i.customClass,
        {
          "is-active": S.value,
          "workspace-focused": S.value,
          "is-dragging": e(L),
          "is-resizing": e(N),
          "is-maximized": e(g)
        }
      ]]),
      style: _([i.customStyle, e(R)]),
      "aria-label": i.title,
      onPointerdown: K
    }, [
      t("header", {
        ref_key: "headerRef",
        ref: F,
        class: "lw-window-header ms-drag-handle",
        onPointerdown: o[1] || (o[1] = //@ts-ignore
        (...n) => e(D) && e(D)(...n)),
        onDblclick: V
      }, [
        t("div", ae, [
          m(l.$slots, "title", {}, () => [
            i.icon && (i.icon.includes("/") || i.icon.endsWith(".png") || i.icon.endsWith(".svg")) ? (d(), w("img", {
              key: 0,
              src: i.icon,
              class: "lw-window-icon-img",
              alt: ""
            }, null, 8, re)) : i.icon && e(se)(i.icon) ? (d(), Y(h, {
              key: 1,
              name: i.icon,
              size: 16,
              class: "lw-window-icon"
            }, null, 8, ["name"])) : i.icon ? (d(), w("span", de, f(i.icon), 1)) : z("", !0),
            t("h2", we, f(i.title), 1)
          ], !0),
          m(l.$slots, "header-left", {}, void 0, !0)
        ]),
        t("div", ce, [
          m(l.$slots, "header-center", {}, void 0, !0)
        ]),
        t("div", ue, [
          m(l.$slots, "header-actions", {}, void 0, !0),
          m(l.$slots, "window-controls", {}, () => [
            t("div", me, [
              i.showMinimize ? (d(), w("button", {
                key: 0,
                type: "button",
                class: "lw-win-btn lw-win-minimize",
                title: e(a)("window.minimize"),
                "aria-label": e(a)("window.minimize"),
                onClick: r(T, ["stop"])
              }, [
                k(h, {
                  name: "minus",
                  size: 14
                })
              ], 8, fe)) : z("", !0),
              i.showMaximize && i.resizable ? (d(), w("button", {
                key: 1,
                type: "button",
                class: "lw-win-btn lw-win-maximize",
                title: e(g) ? e(a)("window.restore") : e(a)("window.maximize"),
                "aria-label": e(g) ? e(a)("window.restore") : e(a)("window.maximize"),
                onClick: o[0] || (o[0] = r(
                  //@ts-ignore
                  (...n) => e(y) && e(y)(...n),
                  ["stop"]
                ))
              }, [
                k(h, {
                  name: e(g) ? "restore" : "maximize",
                  size: 13
                }, null, 8, ["name"])
              ], 8, ze)) : z("", !0),
              i.showClose ? (d(), w("button", {
                key: 2,
                type: "button",
                class: "lw-win-btn lw-win-close",
                title: e(a)("window.closeWindow"),
                "aria-label": e(a)("window.closeWindow"),
                onClick: r(E, ["stop"])
              }, [
                k(h, {
                  name: "close",
                  size: 14
                })
              ], 8, ge)) : z("", !0)
            ])
          ], !0)
        ])
      ], 544),
      t("div", he, [
        I.value ? (d(), w("div", ve, [
          t("div", be, [
            t("span", ye, [
              k(h, {
                name: "alert-triangle",
                size: 32
              })
            ]),
            t("h3", ke, f(e(a)("window.renderError", { title: i.title })), 1),
            t("p", pe, f(e(a)("window.renderErrorDesc")), 1),
            t("div", Ce, [
              t("code", null, f(M.value), 1)
            ]),
            t("div", Pe, [
              t("button", {
                type: "button",
                class: "lw-error-btn primary",
                onClick: j
              }, f(e(a)("window.retry")), 1),
              t("button", {
                type: "button",
                class: "lw-error-btn secondary",
                onClick: E
              }, f(e(a)("window.closeThis")), 1)
            ])
          ])
        ])) : m(l.$slots, "default", {}, void 0, !0, 1)
      ]),
      l.$slots.footer ? (d(), w("footer", Ie, [
        m(l.$slots, "footer", {}, void 0, !0)
      ])) : z("", !0),
      i.resizable && !e(g) ? (d(), w(Z, { key: 1 }, [
        t("i", {
          class: "lw-resize-edge lw-resize-n",
          onPointerdown: o[2] || (o[2] = r((n) => e(c)(n, "n"), ["stop"]))
        }, null, 32),
        t("i", {
          class: "lw-resize-edge lw-resize-e",
          onPointerdown: o[3] || (o[3] = r((n) => e(c)(n, "e"), ["stop"]))
        }, null, 32),
        t("i", {
          class: "lw-resize-edge lw-resize-s",
          onPointerdown: o[4] || (o[4] = r((n) => e(c)(n, "s"), ["stop"]))
        }, null, 32),
        t("i", {
          class: "lw-resize-edge lw-resize-w",
          onPointerdown: o[5] || (o[5] = r((n) => e(c)(n, "w"), ["stop"]))
        }, null, 32),
        t("i", {
          class: "lw-resize-corner lw-resize-se",
          onPointerdown: o[6] || (o[6] = r((n) => e(c)(n, "se"), ["stop"]))
        }, null, 32),
        t("i", {
          class: "lw-resize-corner lw-resize-sw",
          onPointerdown: o[7] || (o[7] = r((n) => e(c)(n, "sw"), ["stop"]))
        }, null, 32),
        t("i", {
          class: "lw-resize-corner lw-resize-ne",
          onPointerdown: o[8] || (o[8] = r((n) => e(c)(n, "ne"), ["stop"]))
        }, null, 32),
        t("i", {
          class: "lw-resize-corner lw-resize-nw",
          onPointerdown: o[9] || (o[9] = r((n) => e(c)(n, "nw"), ["stop"]))
        }, null, 32)
      ], 64)) : z("", !0)
    ], 46, le)), [
      [X, i.visible && !P.value]
    ]);
  }
}), xe = /* @__PURE__ */ ne(Me, [["__scopeId", "data-v-63ba8d7c"]]);
export {
  xe as A
};
