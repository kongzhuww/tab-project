import { t as s, j as e } from "./drawer-store-Jz2HES9y.js";
import { S as i } from "./SidePanelApp-CvAOnXQX.js";
import { d as t, o as d, h as p, b as c, y as l, f as m, k as w, u as a, n as _, D as f } from "./vendor-vue-F3c1IavX.js";
import { _ as u } from "./_plugin-vue_export-helper-BHnenOGm.js";
const k = ["inert", "aria-hidden"], y = /* @__PURE__ */ t({
  __name: "InPageSideDrawer",
  setup(D) {
    function n(o) {
      o.key === "Escape" && e.isOpen && s.close();
    }
    return d(() => {
      window.addEventListener("keydown", n);
    }), p(() => {
      window.removeEventListener("keydown", n);
    }), (o, r) => (c(), l(f, { to: "body" }, [
      m("aside", {
        id: "in-page-side-drawer",
        class: _(["in-page-side-drawer", { "is-open": a(e).isOpen }]),
        inert: !a(e).isOpen,
        "aria-hidden": !a(e).isOpen,
        "aria-label": "网页工具与收集箱侧栏抽屉"
      }, [
        w(i, {
          "in-drawer": "",
          onClose: r[0] || (r[0] = (v) => a(s).close())
        })
      ], 10, k)
    ]));
  }
}), O = /* @__PURE__ */ u(y, [["__scopeId", "data-v-196833c9"]]);
export {
  O as default
};
