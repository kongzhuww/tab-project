import { d as D, B as N, e as l, f as r, i as s, J as G, g as p, u as i, h as m, F as w, q as W, t as v, k as V, m as k, l as U, x as j } from "./vendor-vue-DOKIb4WN.js";
import { d as F, f as P, g as d } from "./main-DqqsUm3Z.js";
const O = ["hidden"], R = {
  id: "nav-wheel-beam-svg",
  class: "nav-wheel-beam-svg",
  viewBox: "0 0 320 320",
  "aria-hidden": "true"
}, T = ["d"], q = ["x1", "y1", "x2", "y2"], J = ["x1", "y1", "x2", "y2"], A = ["d"], K = {
  id: "nav-wheel-hub-icon",
  class: "nav-wheel-hub-icon"
}, Q = ["src"], Z = {
  id: "nav-wheel-hub-title",
  class: "nav-wheel-hub-title"
}, ee = {
  id: "nav-wheel-hub-desc",
  class: "nav-wheel-hub-desc"
}, te = {
  id: "nav-wheel-sectors",
  class: "nav-wheel-sectors"
}, ne = ["data-id", "title", "aria-label", "onMouseenter", "onMouseleave", "onClick", "onContextmenu"], ie = ["title", "aria-label", "onClick"], ae = { class: "nav-wheel-sector-icon" }, oe = ["src", "onError"], de = /* @__PURE__ */ D({
  __name: "NavWheelOverlay",
  setup(se) {
    const n = F, C = j(() => !n.ballPosition.x && !n.ballPosition.y ? {} : {
      left: `${n.ballPosition.x}px`,
      top: `${n.ballPosition.y}px`
    });
    function f(e) {
      return e ? e.endsWith(".svg") || e.endsWith(".png") || e.endsWith(".ico") || e.endsWith(".webp") || e.endsWith(".jpg") || e.endsWith(".jpeg") || e.startsWith("assets/") || e.startsWith("http://") || e.startsWith("https://") || e.startsWith("data:") || e.startsWith("blob:") || e.startsWith("chrome://") || e.startsWith("chrome-extension://") || e.includes("/_favicon/") : !1;
    }
    function E(e, a) {
      const t = e.target;
      if (t) {
        if (a.desc && a.desc.startsWith("http"))
          try {
            const o = new URL(a.desc).origin;
            if (!t.src.includes(o)) {
              t.src = `${o}/favicon.ico`;
              return;
            }
          } catch {
          }
        t.style.display = "none";
      }
    }
    let h = !1, x = 0, g = 0, y = 0, _ = 0, c = !1;
    function S(e) {
      if (e.button === 0) {
        e.stopPropagation(), h = !0, c = !1, x = e.clientX, g = e.clientY, y = n.ballPosition.x, _ = n.ballPosition.y;
        try {
          e.currentTarget?.setPointerCapture?.(e.pointerId);
        } catch {
        }
        window.addEventListener("pointermove", b), window.addEventListener("pointerup", u), window.addEventListener("pointercancel", u);
      }
    }
    function b(e) {
      if (!h) return;
      const a = e.clientX - x, t = e.clientY - g;
      if (!c && Math.hypot(a, t) > 4 && (c = !0), c) {
        const o = n.isExpanded ? 160 : 24, X = Math.max(o + 8, Math.min(window.innerWidth - o - 8, y + a)), Y = Math.max(o + 8, Math.min(window.innerHeight - o - 8, _ + t));
        d.setBallPosition(X, Y);
      }
    }
    function u(e) {
      h && (h = !1, window.removeEventListener("pointermove", b), window.removeEventListener("pointerup", u), window.removeEventListener("pointercancel", u));
    }
    N(() => {
      h = !1, window.removeEventListener("pointermove", b), window.removeEventListener("pointerup", u), window.removeEventListener("pointercancel", u);
    });
    function $(e) {
      if (e.stopPropagation(), c) {
        c = !1;
        return;
      }
      d.dispatch("hub:click");
    }
    function M(e) {
      !n.isExpanded || e.target?.closest("#nav-wheel-hub, #nav-wheel-context-menu, .nav-wheel-sector") || d.dispatch("container:click");
    }
    function L(e) {
      d.dispatch("sector:hover", e);
    }
    function z(e) {
      d.dispatch("sector:leave", e);
    }
    function B(e, a) {
      a.stopPropagation(), d.dispatch("sector:click", e);
    }
    function H(e) {
      P.removeShortcut(e.id);
    }
    function I(e, a) {
      a.preventDefault(), a.stopPropagation(), d.dispatch("sector:contextmenu", { sector: e, clientX: a.clientX, clientY: a.clientY });
    }
    return (e, a) => (l(), r("div", {
      id: "nav-wheel-overlay",
      class: "nav-wheel-overlay",
      hidden: !i(n).isOpen,
      "aria-label": "页面导航悬浮球与轮盘"
    }, [
      a[2] || (a[2] = s("div", {
        id: "nav-wheel-center-dot",
        class: "nav-wheel-center-dot"
      }, null, -1)),
      s("div", {
        id: "nav-wheel-container",
        class: m(["nav-wheel-container", { expanded: i(n).isExpanded }]),
        style: p(C.value),
        onClick: M
      }, [
        (l(), r("svg", R, [
          a[1] || (a[1] = G('<defs><radialGradient id="navWheelBeamGrad" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="rgba(255, 255, 255, 0.28)"></stop><stop offset="50%" stop-color="rgba(255, 255, 255, 0.16)"></stop><stop offset="85%" stop-color="rgba(255, 255, 255, 0.06)"></stop><stop offset="100%" stop-color="rgba(255, 255, 255, 0.01)"></stop></radialGradient></defs>', 1)),
          s("g", {
            id: "nav-wheel-beam-group",
            class: "nav-wheel-beam-group",
            style: p({ opacity: i(n).beam.visible ? "1" : "0" })
          }, [
            s("path", {
              id: "nav-wheel-beam-wedge",
              class: "nav-wheel-beam-wedge",
              fill: "url(#navWheelBeamGrad)",
              d: i(n).beam.wedgePath
            }, null, 8, T),
            s("line", {
              id: "nav-wheel-beam-line1",
              class: "nav-wheel-beam-line",
              x1: i(n).beam.line1.x1,
              y1: i(n).beam.line1.y1,
              x2: i(n).beam.line1.x2,
              y2: i(n).beam.line1.y2
            }, null, 8, q),
            s("line", {
              id: "nav-wheel-beam-line2",
              class: "nav-wheel-beam-line",
              x1: i(n).beam.line2.x1,
              y1: i(n).beam.line2.y1,
              x2: i(n).beam.line2.x2,
              y2: i(n).beam.line2.y2
            }, null, 8, J),
            s("path", {
              id: "nav-wheel-beam-arc",
              class: "nav-wheel-beam-arc",
              d: i(n).beam.arcPath
            }, null, 8, A)
          ], 4)
        ])),
        s("div", {
          id: "nav-wheel-hub",
          class: m(["nav-wheel-hub", { active: i(n).hub.active, dragging: i(h) }]),
          role: "button",
          tabindex: "0",
          title: "按住中心可拖拽移动轮盘位置；点击返回上级或收起",
          onPointerdown: S,
          onClick: $
        }, [
          s("div", K, [
            f(i(n).hub.icon) ? (l(), r("img", {
              key: 0,
              src: i(n).hub.icon,
              alt: "",
              referrerpolicy: "no-referrer"
            }, null, 8, Q)) : (l(), r(w, { key: 1 }, [
              W(v(i(n).hub.icon), 1)
            ], 64))
          ]),
          s("div", Z, v(i(n).hub.title), 1),
          s("div", ee, v(i(n).hub.desc), 1)
        ], 34),
        s("div", te, [
          (l(!0), r(w, null, V(i(n).sectors, (t) => (l(), r("button", {
            key: t.id,
            type: "button",
            class: m(["nav-wheel-sector", { active: t.id === i(n).activeSectorId }]),
            "data-id": t.id,
            style: p({
              left: `${t.x}px`,
              top: `${t.y}px`,
              width: t.size && t.size !== 56 ? `${t.size}px` : void 0,
              height: t.size && t.size !== 56 ? `${t.size}px` : void 0
            }),
            title: `${t.title} - ${t.desc || ""}`,
            "aria-label": t.title,
            onMouseenter: (o) => L(t),
            onMouseleave: (o) => z(t),
            onClick: (o) => B(t, o),
            onContextmenu: (o) => I(t, o)
          }, [
            i(n).mode === "shortcuts" && t.isShortcut && i(P).isEditingShortcuts ? (l(), r("span", {
              key: 0,
              role: "button",
              tabindex: "0",
              class: "nav-wheel-sector-del",
              title: `从快捷轮盘移除「${t.title}」`,
              "aria-label": `删除 ${t.title}`,
              onPointerdown: a[0] || (a[0] = k(() => {
              }, ["stop"])),
              onClick: k((o) => H(t), ["stop", "prevent"])
            }, " ✕ ", 40, ie)) : U("", !0),
            s("span", ae, [
              f(t.icon) ? (l(), r("img", {
                key: 0,
                src: t.icon,
                alt: "",
                referrerpolicy: "no-referrer",
                onError: (o) => E(o, t)
              }, null, 40, oe)) : (l(), r(w, { key: 1 }, [
                W(v(t.icon || "🔗"), 1)
              ], 64))
            ]),
            s("span", {
              class: "nav-wheel-sector-label",
              style: p(t.size && t.size < 50 ? { fontSize: "8px", maxWidth: "40px" } : void 0)
            }, v(t.title), 5)
          ], 46, ne))), 128))
        ])
      ], 6)
    ], 8, O));
  }
});
export {
  de as default
};
