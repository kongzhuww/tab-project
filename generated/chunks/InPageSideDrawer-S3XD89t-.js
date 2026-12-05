import { t as s, j as e } from "./drawer-store-eweG1eZa.js";
import { S as i } from "./SidePanelApp-Bpt8l46a.js";
import { d as t, o as d, b as p, e as c, k as l, g as m, A as w, u as a, p as _, T as f } from "./vendor-vue-B7rxKSVJ.js";
import { _ as u } from "./_plugin-vue_export-helper-5cqEDKY9.js";
const k = ["inert", "aria-hidden"], g = /* @__PURE__ */ t({
  __name: "InPageSideDrawer",
  setup(v) {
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
          onClose: r[0] || (r[0] = (y) => a(s).close())
        })
      ], 10, k)
    ]));
  }
}), b = /* @__PURE__ */ u(g, [["__scopeId", "data-v-a47c2830"]]);
export {
  b as default
};
