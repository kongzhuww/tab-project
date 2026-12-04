import { j as s, f as e } from "./drawer-store-CsM1Xm5U.js";
import { S as i } from "./SidePanelApp-DVs8gl1T.js";
import { d as t, o as d, e as p, f as l, l as c, h as m, A as w, u as a, q as f, T as _ } from "./vendor-vue-CDQTI_pw.js";
import { _ as u } from "./_plugin-vue_export-helper-C2nGjmsA.js";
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
    }), (o, r) => (l(), c(_, { to: "body" }, [
      m("aside", {
        id: "in-page-side-drawer",
        class: f(["in-page-side-drawer", { "is-open": a(e).isOpen }]),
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
}), O = /* @__PURE__ */ u(v, [["__scopeId", "data-v-a47c2830"]]);
export {
  O as default
};
