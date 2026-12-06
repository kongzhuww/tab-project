import { g as i } from "./glass-surface-BAxKpsVS.js";
import { t, j as a } from "./drawer-store-DqG4xkyB.js";
import { S as d } from "./SidePanelApp-0c9XZB33.js";
import { d as p, b as l, o as c, e as m, y as w, i as f, j as _, u as e, g as u, h as y, D as g } from "./vendor-vue-DOKIb4WN.js";
import { _ as S } from "./_plugin-vue_export-helper-ChBdJx0p.js";
const v = ["inert", "aria-hidden"], D = /* @__PURE__ */ p({
  __name: "InPageSideDrawer",
  setup(k) {
    const s = i({ role: "drawer", active: !0 });
    function r(o) {
      o.key === "Escape" && a.isOpen && t.close();
    }
    return l(() => {
      window.addEventListener("keydown", r);
    }), c(() => {
      window.removeEventListener("keydown", r);
    }), (o, n) => (m(), w(g, { to: "body" }, [
      f("aside", {
        id: "in-page-side-drawer",
        class: y(["in-page-side-drawer", [e(s).class, { "is-open": e(a).isOpen }]]),
        style: u(e(s).style),
        inert: !e(a).isOpen,
        "aria-hidden": !e(a).isOpen,
        "aria-label": "网页工具与收集箱侧栏抽屉"
      }, [
        _(d, {
          "in-drawer": "",
          onClose: n[0] || (n[0] = (b) => e(t).close())
        })
      ], 14, v)
    ]));
  }
}), B = /* @__PURE__ */ S(D, [["__scopeId", "data-v-4f7c02b7"]]);
export {
  B as default
};
