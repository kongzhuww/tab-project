import { d as F, o as g, b as h, e as a, f as m, g as e, u as n, i as u, t as d, p as E, m as c, v as f, n as V } from "./vendor-vue-B7rxKSVJ.js";
import { o as M } from "./_plugin-vue_export-helper-5cqEDKY9.js";
import { c as r } from "./drawer-store-eweG1eZa.js";
import { w as S } from "./main-DLsO4xHd.js";
const B = ["hidden"], D = ["src"], N = { id: "bookmark-note-title" }, U = { id: "bookmark-context-host" }, $ = ["hidden"], O = ["hidden"], L = {
  id: "bookmark-rename-label",
  for: "bookmark-rename-input"
}, T = ["hidden"], z = ["hidden"], I = ["hidden"], A = /* @__PURE__ */ F({
  __name: "BookmarkNoteMenu",
  setup(K) {
    const o = r.state, k = (l) => {
      if (!o.isOpen) return;
      const t = l.target, i = document.getElementById("bookmark-note-menu");
      i && !i.contains(t) && r.closeMenu();
    }, b = (l) => {
      l.key === "Escape" && o.isOpen && r.closeMenu();
    };
    g(() => {
      document.addEventListener("pointerdown", k, !0), document.addEventListener("keydown", b);
    }), h(() => {
      document.removeEventListener("pointerdown", k, !0), document.removeEventListener("keydown", b);
    });
    function y() {
      r.openBookmark();
    }
    function v() {
      const l = o.item;
      !l || l.isFolder || (S.open({
        id: l.id,
        title: o.title || l.url || "",
        url: l.url || "",
        icon: o.iconUrl || void 0,
        note: o.noteValue || void 0,
        source: "bookmark"
      }), r.closeMenu());
    }
    function x() {
      r.newSubFolder();
    }
    function s(l) {
      r.setMode(l);
    }
    function p() {
      r.saveRename();
    }
    function C() {
      r.saveNote();
    }
    function w() {
      r.confirmDelete();
    }
    return (l, t) => (a(), m("div", {
      id: "bookmark-note-menu",
      class: "bookmark-note-menu",
      role: "menu",
      "aria-label": "书签操作",
      hidden: !n(o).isOpen,
      style: V({ left: n(o).left + "px", top: n(o).top + "px" })
    }, [
      e("header", {
        class: E(["bookmark-context-head", { folder: n(o).isFolder }])
      }, [
        !n(o).isFolder && n(o).iconUrl ? (a(), m("img", {
          key: 0,
          id: "bookmark-context-icon",
          src: n(o).iconUrl,
          alt: ""
        }, null, 8, D)) : u("", !0),
        e("span", null, [
          e("b", N, d(n(o).title), 1),
          e("small", U, d(n(o).hostOrCount), 1)
        ])
      ], 2),
      e("div", {
        id: "bookmark-context-actions",
        class: "bookmark-context-actions",
        hidden: n(o).mode !== "actions"
      }, [
        e("button", {
          id: "bookmark-context-open",
          type: "button",
          role: "menuitem",
          onClick: y
        }, [
          e("b", null, d(n(o).isFolder ? "打开文件夹" : "打开书签"), 1),
          t[9] || (t[9] = e("kbd", null, "Enter", -1))
        ]),
        n(o).isFolder ? (a(), m("button", {
          key: 0,
          id: "bookmark-context-new-folder",
          type: "button",
          role: "menuitem",
          onClick: x
        }, [...t[10] || (t[10] = [
          e("b", null, "新建子文件夹", -1)
        ])])) : u("", !0),
        n(o).isFolder ? u("", !0) : (a(), m("button", {
          key: 1,
          id: "bookmark-context-create-task",
          type: "button",
          role: "menuitem",
          onClick: v
        }, [...t[11] || (t[11] = [
          e("b", null, "创建任务", -1)
        ])])),
        e("button", {
          id: "bookmark-context-rename",
          type: "button",
          role: "menuitem",
          onClick: t[0] || (t[0] = (i) => s("rename"))
        }, [
          e("b", null, d(n(o).isFolder ? "重命名文件夹" : "重命名书签"), 1)
        ]),
        n(o).isFolder ? u("", !0) : (a(), m("button", {
          key: 2,
          id: "bookmark-context-note",
          type: "button",
          role: "menuitem",
          onClick: t[1] || (t[1] = (i) => s("note"))
        }, [...t[12] || (t[12] = [
          e("b", null, "更改备注", -1)
        ])])),
        t[13] || (t[13] = e("i", null, null, -1)),
        e("button", {
          id: "bookmark-context-delete",
          class: "danger",
          type: "button",
          role: "menuitem",
          onClick: t[2] || (t[2] = (i) => s("delete"))
        }, [
          e("b", null, d(n(o).isFolder ? "删除文件夹" : "删除书签"), 1)
        ])
      ], 8, $),
      e("section", {
        id: "bookmark-rename-editor",
        class: "bookmark-context-editor",
        hidden: n(o).mode !== "rename"
      }, [
        e("label", L, d(n(o).isFolder ? "重命名文件夹" : "重命名书签"), 1),
        c(e("input", {
          id: "bookmark-rename-input",
          "onUpdate:modelValue": t[3] || (t[3] = (i) => n(o).renameValue = i),
          type: "text",
          maxlength: "120",
          placeholder: "输入新名称",
          autocomplete: "off",
          onKeydown: t[4] || (t[4] = (i) => n(M)(i, p))
        }, null, 544), [
          [f, n(o).renameValue]
        ]),
        e("div", null, [
          e("button", {
            id: "bookmark-rename-cancel",
            type: "button",
            onClick: t[5] || (t[5] = (i) => s("actions"))
          }, "返回"),
          e("button", {
            id: "bookmark-rename-save",
            class: "primary",
            type: "button",
            onClick: p
          }, "保存")
        ])
      ], 8, O),
      e("section", {
        id: "bookmark-note-editor",
        class: "bookmark-context-editor",
        hidden: n(o).mode !== "note"
      }, [
        t[14] || (t[14] = e("label", { for: "bookmark-note-input" }, "书签备注", -1)),
        c(e("textarea", {
          id: "bookmark-note-input",
          "onUpdate:modelValue": t[6] || (t[6] = (i) => n(o).noteValue = i),
          maxlength: "160",
          rows: "3",
          placeholder: "写一句备注"
        }, null, 512), [
          [f, n(o).noteValue]
        ]),
        e("div", null, [
          e("button", {
            id: "bookmark-note-cancel",
            type: "button",
            onClick: t[7] || (t[7] = (i) => s("actions"))
          }, "返回"),
          e("button", {
            id: "bookmark-note-save",
            class: "primary",
            type: "button",
            onClick: C
          }, "保存备注")
        ])
      ], 8, T),
      e("section", {
        id: "bookmark-delete-confirm",
        class: "bookmark-delete-confirm",
        hidden: n(o).mode !== "delete"
      }, [
        e("b", null, d(n(o).isFolder ? "删除这个文件夹？" : "删除这个书签？"), 1),
        e("p", null, d(n(o).isFolder ? "文件夹及其中全部书签将从浏览器中移除，此操作无法撤销。" : "将同时从 Edge/Chrome 书签中移除，此操作无法撤销。"), 1),
        e("div", null, [
          e("button", {
            id: "bookmark-delete-cancel",
            type: "button",
            onClick: t[8] || (t[8] = (i) => s("actions"))
          }, "取消"),
          e("button", {
            id: "bookmark-delete-apply",
            class: "danger",
            type: "button",
            onClick: w
          }, "确认删除")
        ])
      ], 8, z),
      e("p", {
        id: "bookmark-context-status",
        class: "bookmark-context-status",
        role: "status",
        hidden: !n(o).statusVisible
      }, d(n(o).statusText), 9, I)
    ], 12, B));
  }
});
export {
  A as default
};
