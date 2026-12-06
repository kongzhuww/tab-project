import { p as s, L as M, M as E, N as T } from "./main-DqqsUm3Z.js";
import { t as d, _ as z } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { d as N, b as B, o as K, u as n, e as i, f as a, i as t, t as u, F as r, k as m, h as k, g as p, l as b, s as y, x as h } from "./vendor-vue-DOKIb4WN.js";
const $ = { class: "clock-menu-head" }, D = { class: "clock-menu-title" }, R = ["title"], I = {
  class: "clock-legacy-target-tabs",
  role: "tablist"
}, V = ["onClick"], P = { class: "clock-menu-section-title" }, U = { class: "clock-menu-font-list" }, Z = ["data-font", "onClick"], j = { class: "clock-menu-font-preview" }, q = { class: "clock-menu-section-title" }, A = { class: "clock-menu-color-row" }, G = ["data-color", "title", "onClick"], H = { class: "clock-menu-section-title" }, J = { class: "clock-menu-tz-list" }, Q = ["data-tz", "onClick"], W = { class: "clock-menu-tz-offset" }, X = /* @__PURE__ */ N({
  __name: "ClockSettingsMenuLegacy",
  setup(Y) {
    const o = s.state, _ = y(null), c = y("clock"), g = [
      { id: "clock", label: d("clock.moduleClock") },
      { id: "side", label: d("clock.moduleSide") },
      { id: "bottom", label: d("clock.moduleBottom") }
    ], S = h(() => c.value === "side" ? o.sideFont : c.value === "bottom" ? o.bottomFont : o.font), L = h(() => c.value === "side" ? o.sideColor : c.value === "bottom" ? o.bottomColor : o.color);
    function O() {
      s.close();
    }
    function w(l) {
      s.setModuleFont(c.value, l);
    }
    function x(l) {
      s.setModuleColor(c.value, l);
    }
    function F(l) {
      s.setTimezone(l);
    }
    function f(l) {
      o.isOpen && _.value && !_.value.contains(l.target) && s.close();
    }
    function C(l) {
      l.key === "Escape" && o.isOpen && s.close();
    }
    return B(() => {
      s.setMounted(!0), document.addEventListener("pointerdown", f, !0), document.addEventListener("keydown", C, !0);
    }), K(() => {
      s.setMounted(!1), document.removeEventListener("pointerdown", f, !0), document.removeEventListener("keydown", C, !0);
    }), (l, ee) => n(o).isOpen ? (i(), a("div", {
      key: 0,
      ref_key: "menuRef",
      ref: _,
      class: "clock-context-menu",
      style: p({ left: n(o).x + "px", top: n(o).y + "px" })
    }, [
      t("div", $, [
        t("span", D, u(n(d)("clock.menuTitle")), 1),
        t("button", {
          class: "clock-menu-close",
          type: "button",
          title: n(d)("common.close"),
          onClick: O
        }, "✕", 8, R)
      ]),
      t("div", I, [
        (i(), a(r, null, m(g, (e) => t("button", {
          key: e.id,
          type: "button",
          class: k(["clock-legacy-target-tab", { active: c.value === e.id }]),
          onClick: (v) => c.value = e.id
        }, u(e.label), 11, V)), 64))
      ]),
      t("div", P, u(n(d)("clock.fontStyle")), 1),
      t("div", U, [
        (i(!0), a(r, null, m(n(M), (e) => (i(), a("button", {
          key: e.id,
          type: "button",
          class: k(["clock-menu-font-btn", { active: S.value === e.id }]),
          "data-font": e.id,
          style: p({ fontFamily: e.font }),
          onClick: (v) => w(e.id)
        }, [
          t("span", null, u(e.label), 1),
          t("span", j, u(e.sample), 1)
        ], 14, Z))), 128))
      ]),
      t("div", q, u(n(d)("clock.clockColor")), 1),
      t("div", A, [
        (i(!0), a(r, null, m(n(E), (e) => (i(), a("button", {
          key: e.id,
          type: "button",
          class: k(["clock-menu-color-chip", { active: L.value === e.id }]),
          "data-color": e.id,
          title: e.label,
          style: p({ background: e.hex, borderColor: e.id === "white" ? "#cbd5e1" : void 0 }),
          onClick: (v) => x(e.id)
        }, null, 14, G))), 128))
      ]),
      c.value === "clock" ? (i(), a(r, { key: 0 }, [
        t("div", H, u(n(d)("clock.timezone")), 1),
        t("div", J, [
          (i(!0), a(r, null, m(n(T), (e) => (i(), a("button", {
            key: e.id,
            type: "button",
            class: k(["clock-menu-tz-btn", { active: n(o).timezone === e.id }]),
            "data-tz": e.id,
            onClick: (v) => F(e.id)
          }, [
            t("span", null, u(e.label), 1),
            t("span", W, u(e.offset), 1)
          ], 10, Q))), 128))
        ])
      ], 64)) : b("", !0)
    ], 4)) : b("", !0);
  }
}), le = /* @__PURE__ */ z(X, [["__scopeId", "data-v-ab749a8a"]]);
export {
  le as default
};
