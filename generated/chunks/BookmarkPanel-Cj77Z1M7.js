import { d as z, e as a, f as i, g as t, t as k, u as c, p as g, F as m, h as C, j as v, n as y, q as O, s as U } from "./vendor-vue-B7rxKSVJ.js";
import { y as A, b as u, c as V } from "./drawer-store-eweG1eZa.js";
import { _ as X } from "./_plugin-vue_export-helper-5cqEDKY9.js";
const Y = { class: "bookmark-panel-sheet" }, j = ["hidden"], q = ["aria-pressed", "title"], D = {
  id: "bookmark-import-list",
  class: "bookmark-import-list"
}, H = {
  key: 0,
  class: "bookmark-tree"
}, N = ["data-bookmark-folder-id"], W = ["title", "onMouseenter", "onClick", "onContextmenu"], G = { class: "bookmark-folder-name" }, J = ["data-bookmark-id", "title", "onClick", "onContextmenu"], K = ["src"], Q = { class: "bookmark-import-copy" }, Z = { class: "bookmark-import-title" }, I = { class: "bookmark-import-host" }, oo = {
  key: 1,
  class: "bookmark-import-empty"
}, eo = { class: "bookmark-flyout-list" }, to = {
  key: 0,
  class: "bookmark-tree-folder"
}, no = ["onMouseenter", "onClick", "onContextmenu"], ro = { class: "bookmark-folder-name" }, so = ["title", "onClick", "onContextmenu"], lo = ["src"], ao = { class: "bookmark-import-copy" }, io = { class: "bookmark-import-title" }, co = { class: "bookmark-import-host" }, ko = {
  key: 1,
  class: "bookmark-import-empty"
}, po = /* @__PURE__ */ z({
  __name: "BookmarkPanel",
  setup(uo) {
    const s = A, f = O([]);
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
    const L = U(() => typeof s.positionLeft == "number" ? { left: `${s.positionLeft}px` } : {});
    function S() {
      u.setPinned(!s.pinned), u.dispatch("toggle-pin", s.pinned);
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
        open: c(s).open,
        pinned: c(s).pinned
      }]),
      style: y(L.value),
      "aria-label": "浏览器书签"
    }, [
      t("section", Y, [
        t("header", null, [
          t("div", null, [
            t("h2", null, k(c(s).title), 1),
            t("p", {
              id: "bookmark-feedback",
              class: g({ error: c(s).feedbackError }),
              hidden: !c(s).feedbackVisible
            }, k(c(s).feedbackText), 11, j)
          ]),
          t("button", {
            id: "bookmark-pin",
            type: "button",
            "aria-pressed": c(s).pinned ? "true" : "false",
            title: c(s).pinned ? "取消固定（取消后点击页面空白处会自动收起）" : "固定书签窗口，不因点击页面其他位置而消失",
            onClick: S
          }, "📌", 8, q),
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
        t("div", D, [
          c(s).items.length ? (a(), i("div", H, [
            (a(!0), i(m, null, C(c(s).items, (e) => (a(), i(m, {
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
                  onMouseenter: (l) => b(0, e, l),
                  onMouseleave: x,
                  onClick: (l) => b(0, e, l),
                  onContextmenu: v((l) => _(l, e), ["prevent"])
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
                ], 44, W)
              ], 10, N)) : (a(), i("article", {
                key: 1,
                class: "bookmark-import-item",
                style: y({ paddingLeft: e.level ? e.level * 16 + 12 + "px" : void 0 }),
                "data-bookmark-id": e.id,
                title: `${e.title}
${e.url}`,
                onClick: (l) => w(e),
                onContextmenu: v((l) => _(l, e), ["prevent"])
              }, [
                t("img", {
                  src: M(e.url),
                  alt: "",
                  loading: "lazy",
                  onError: o[0] || (o[0] = (l) => $(l))
                }, null, 40, K),
                t("div", Q, [
                  t("span", Z, k(e.title || e.url || "未命名书签"), 1),
                  t("span", I, k(F(e.url)), 1)
                ])
              ], 44, J))
            ], 64))), 128))
          ])) : (a(), i("p", oo, k(c(s).emptyText || "书签栏为空"), 1))
        ]),
        (a(!0), i(m, null, C(f.value, (e, l) => (a(), i("aside", {
          key: e.folderId,
          class: "bookmark-flyout-subpanel",
          style: y({
            top: `${e.top}px`,
            left: `calc(100% + ${8 + l * 286}px)`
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
                  onMouseenter: (d) => b(l + 1, r, d),
                  onClick: (d) => b(l + 1, r, d),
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
                }, null, 40, lo),
                t("div", ao, [
                  t("span", io, k(r.title || r.url || "未命名书签"), 1),
                  t("span", co, k(F(r.url)), 1)
                ])
              ], 40, so))
            ], 64))), 128)) : (a(), i("p", ko, "该文件夹为空"))
          ])
        ], 36))), 128))
      ])
    ], 6));
  }
}), ho = /* @__PURE__ */ X(po, [["__scopeId", "data-v-278bd187"]]);
export {
  ho as default
};
