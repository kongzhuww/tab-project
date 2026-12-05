import { d as z, b as a, e as i, f as t, t as k, u as c, n as g, F as m, l as C, p as v, j as y, x as O, g as U } from "./vendor-vue-F3c1IavX.js";
import { y as A, b as u, c as V } from "./drawer-store-Jz2HES9y.js";
import { _ as X } from "./_plugin-vue_export-helper-BHnenOGm.js";
const Y = { class: "bookmark-panel-sheet" }, j = ["hidden"], D = ["aria-pressed", "title"], H = {
  id: "bookmark-import-list",
  class: "bookmark-import-list"
}, N = {
  key: 0,
  class: "bookmark-tree"
}, W = ["data-bookmark-folder-id"], q = ["title", "onMouseenter", "onClick", "onContextmenu"], G = { class: "bookmark-folder-name" }, J = ["data-bookmark-id", "title", "onClick", "onContextmenu"], K = ["src"], Q = { class: "bookmark-import-copy" }, Z = { class: "bookmark-import-title" }, I = { class: "bookmark-import-host" }, oo = {
  key: 1,
  class: "bookmark-import-empty"
}, eo = { class: "bookmark-flyout-list" }, to = {
  key: 0,
  class: "bookmark-tree-folder"
}, no = ["onMouseenter", "onClick", "onContextmenu"], ro = { class: "bookmark-folder-name" }, lo = ["title", "onClick", "onContextmenu"], so = ["src"], ao = { class: "bookmark-import-copy" }, io = { class: "bookmark-import-title" }, co = { class: "bookmark-import-host" }, ko = {
  key: 1,
  class: "bookmark-import-empty"
}, po = /* @__PURE__ */ z({
  __name: "BookmarkPanel",
  setup(uo) {
    const l = A, f = O([]);
    let p;
    function b(n, o, e) {
      p && clearTimeout(p);
      const r = (typeof window < "u" ? window : null)?.LogicWeaverBookmarksService, d = r?.getChildrenOfFolder ? r.getChildrenOfFolder(o.id) : [], R = e.currentTarget, B = document.getElementById("bookmark-panel")?.getBoundingClientRect(), T = R?.getBoundingClientRect();
      let h = T && B ? Math.max(0, T.top - B.top) : 0;
      h > 280 && (h = Math.max(20, h - 100)), f.value = f.value.slice(0, n), f.value.push({
        level: n,
        folderId: o.id,
        title: o.title,
        items: d,
        top: h
      });
    }
    function x() {
      p && clearTimeout(p), p = setTimeout(() => {
        f.value = [];
      }, 240);
    }
    function E() {
      p && clearTimeout(p);
    }
    const L = U(() => typeof l.positionLeft == "number" ? { left: `${l.positionLeft}px` } : {});
    function S() {
      u.setPinned(!l.pinned), u.dispatch("toggle-pin", l.pinned);
    }
    function P() {
      u.close(), u.dispatch("close");
    }
    function w(n) {
      u.openBookmark(n);
    }
    function _(n, o) {
      u.openContextMenu(o, n.clientX, n.clientY);
      const e = typeof window < "u" ? window : null;
      V.openMenu(
        {
          id: o.id,
          title: o.title,
          url: o.url,
          isFolder: o.isFolder,
          parentId: o.parentId
        },
        n.clientX,
        n.clientY,
        {
          hostOrCount: o.isFolder ? "浏览器文件夹" : o.url || "",
          note: o.url && e?.bookmarkImportState?.remarks?.[o.url] || ""
        }
      );
    }
    function F(n) {
      if (!n) return "";
      try {
        return new URL(n).hostname.replace(/^www\./, "");
      } catch {
        return n;
      }
    }
    function M(n) {
      if (!n) return "assets/default-favicon.svg";
      const o = globalThis.chrome;
      return o?.runtime?.id ? `chrome-extension://${o.runtime.id}/_favicon/?pageUrl=${encodeURIComponent(n)}&size=32` : "assets/default-favicon.svg";
    }
    function $(n) {
      const o = n.target;
      o && (o.src = "assets/default-favicon.svg");
    }
    return (n, o) => (a(), i("aside", {
      id: "bookmark-panel",
      class: g(["bookmark-panel", {
        open: c(l).open,
        pinned: c(l).pinned
      }]),
      style: y(L.value),
      "aria-label": "浏览器书签"
    }, [
      t("section", Y, [
        t("header", null, [
          t("div", null, [
            t("h2", null, k(c(l).title), 1),
            t("p", {
              id: "bookmark-feedback",
              class: g({ error: c(l).feedbackError }),
              hidden: !c(l).feedbackVisible
            }, k(c(l).feedbackText), 11, j)
          ]),
          t("button", {
            id: "bookmark-pin",
            type: "button",
            "aria-pressed": c(l).pinned ? "true" : "false",
            title: c(l).pinned ? "取消固定（取消后点击页面空白处会自动收起）" : "固定书签窗口，不因点击页面其他位置而消失",
            onClick: S
          }, "📌", 8, D),
          t("button", {
            id: "bookmark-close",
            type: "button",
            title: "收起",
            onClick: P
          }, "✕")
        ]),
        o[6] || (o[6] = t("nav", {
          id: "bookmark-page-tabs",
          class: "bookmark-page-tabs",
          "aria-label": "书签页面",
          hidden: ""
        }, null, -1)),
        t("div", H, [
          c(l).items.length ? (a(), i("div", N, [
            (a(!0), i(m, null, C(c(l).items, (e) => (a(), i(m, {
              key: e.id
            }, [
              e.isFolder ? (a(), i("div", {
                key: 0,
                class: g(["bookmark-tree-folder", { expanded: e.expanded }]),
                "data-bookmark-folder-id": e.id
              }, [
                t("button", {
                  type: "button",
                  class: "bookmark-folder-row",
                  style: y({ paddingLeft: e.level ? e.level * 16 + 12 + "px" : void 0 }),
                  title: `打开书签文件夹：${e.title || "未命名"}`,
                  onMouseenter: (s) => b(0, e, s),
                  onMouseleave: x,
                  onClick: (s) => b(0, e, s),
                  onContextmenu: v((s) => _(s, e), ["prevent"])
                }, [
                  o[2] || (o[2] = t("span", {
                    class: "bookmark-folder-icon",
                    "aria-hidden": "true"
                  }, "📁", -1)),
                  t("span", G, k(e.title || "未命名"), 1),
                  o[3] || (o[3] = t("span", {
                    class: "bookmark-folder-arrow",
                    "aria-hidden": "true"
                  }, "›", -1))
                ], 44, q)
              ], 10, W)) : (a(), i("article", {
                key: 1,
                class: "bookmark-import-item",
                style: y({ paddingLeft: e.level ? e.level * 16 + 12 + "px" : void 0 }),
                "data-bookmark-id": e.id,
                title: `${e.title}
${e.url}`,
                onClick: (s) => w(e),
                onContextmenu: v((s) => _(s, e), ["prevent"])
              }, [
                t("img", {
                  src: M(e.url),
                  alt: "",
                  loading: "lazy",
                  onError: o[0] || (o[0] = (s) => $(s))
                }, null, 40, K),
                t("div", Q, [
                  t("span", Z, k(e.title || e.url || "未命名书签"), 1),
                  t("span", I, k(F(e.url)), 1)
                ])
              ], 44, J))
            ], 64))), 128))
          ])) : (a(), i("p", oo, k(c(l).emptyText || "书签栏为空"), 1))
        ]),
        (a(!0), i(m, null, C(f.value, (e, s) => (a(), i("aside", {
          key: e.folderId,
          class: "bookmark-flyout-subpanel",
          style: y({
            top: `${e.top}px`,
            left: `calc(100% + ${8 + s * 286}px)`
          }),
          onMouseenter: E,
          onMouseleave: x
        }, [
          t("div", eo, [
            e.items.length ? (a(!0), i(m, { key: 0 }, C(e.items, (r) => (a(), i(m, {
              key: r.id
            }, [
              r.isFolder ? (a(), i("div", to, [
                t("button", {
                  type: "button",
                  class: "bookmark-folder-row",
                  onMouseenter: (d) => b(s + 1, r, d),
                  onClick: (d) => b(s + 1, r, d),
                  onContextmenu: v((d) => _(d, r), ["prevent"])
                }, [
                  o[4] || (o[4] = t("span", {
                    class: "bookmark-folder-icon",
                    "aria-hidden": "true"
                  }, "📁", -1)),
                  t("span", ro, k(r.title || "未命名"), 1),
                  o[5] || (o[5] = t("span", {
                    class: "bookmark-folder-arrow",
                    "aria-hidden": "true"
                  }, "›", -1))
                ], 40, no)
              ])) : (a(), i("article", {
                key: 1,
                class: "bookmark-import-item",
                title: `${r.title}
${r.url}`,
                onClick: (d) => w(r),
                onContextmenu: v((d) => _(d, r), ["prevent"])
              }, [
                t("img", {
                  src: M(r.url),
                  alt: "",
                  loading: "lazy",
                  onError: o[1] || (o[1] = (d) => $(d))
                }, null, 40, so),
                t("div", ao, [
                  t("span", io, k(r.title || r.url || "未命名书签"), 1),
                  t("span", co, k(F(r.url)), 1)
                ])
              ], 40, lo))
            ], 64))), 128)) : (a(), i("p", ko, "该文件夹为空"))
          ])
        ], 36))), 128))
      ])
    ], 6));
  }
}), ho = /* @__PURE__ */ X(po, [["__scopeId", "data-v-48193063"]]);
export {
  ho as default
};
