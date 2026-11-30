import { r as s, m as e } from "./drawer-store-Cu8pubvh.js";
import { S as i } from "./SidePanelApp-BRCl5Apt.js";
import { d as t, o as d, e as p, f as l, l as c, h as m, B as w, u as a, q as _, T as f } from "./vendor-vue-DVLQ1yru.js";
import { _ as u } from "./_plugin-vue_export-helper-DKoq6ovA.js";
const k = ["inert", "aria-hidden"], v = /* @__PURE__ */ t({
  __name: "InPageSideDrawer",
  setup(y) {
    function n(o) {
      o.key === "Escape" && e.isOpen && s.close();
    }
    return d(() => {
      window.addEventListener("keydown", n);
    }), p(() => {
      window.removeEventListener("keydown", n);
    }), (o, r) => (l(), c(f, { to: "body" }, [
      m("aside", {
        id: "in-page-side-drawer",
        class: _(["in-page-side-drawer", { "is-open": a(e).isOpen }]),
        inert: !a(e).isOpen,
        "aria-hidden": !a(e).isOpen,
        "aria-label": "网页工具与收集箱侧栏抽屉"
      }, [
        w(i, {
          "in-drawer": "",
          onClose: r[0] || (r[0] = (D) => a(s).close())
        })
      ], 10, k)
    ]));
  }
}), C = /* @__PURE__ */ u(v, [["__scopeId", "data-v-a47c2830"]]);
export {
  C as default
};
