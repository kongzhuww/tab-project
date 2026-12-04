import { d as F, o as h, e as g, f as a, g as m, h as e, u as n, j as u, t as d, q as E, p, v as c, n as V } from "./vendor-vue-CDQTI_pw.js";
import { o as M } from "./_plugin-vue_export-helper-C2nGjmsA.js";
import { d as r } from "./drawer-store-CsM1Xm5U.js";
import { w as S } from "./web-task-store-B3zmH-8M.js";
const B = ["hidden"], D = ["src"], N = { id: "bookmark-note-title" }, U = { id: "bookmark-context-host" }, $ = ["hidden"], O = ["hidden"], L = {
  id: "bookmark-rename-label",
  for: "bookmark-rename-input"
}, T = ["hidden"], z = ["hidden"], I = ["hidden"], A = /* @__PURE__ */ F({
  __name: "BookmarkNoteMenu",
  setup(K) {
    const o = r.state;
    h(() => {
      const i = (l) => {
        if (!o.isOpen) return;
        const w = l.target, b = document.getElementById("bookmark-note-menu");
        b && !b.contains(w) && r.closeMenu();
      }, t = (l) => {
        l.key === "Escape" && o.isOpen && r.closeMenu();
      };
      document.addEventListener("pointerdown", i, !0), document.addEventListener("keydown", t), g(() => {
        document.removeEventListener("pointerdown", i, !0), document.removeEventListener("keydown", t);
      });
    });
    function f() {
      r.openBookmark();
    }
    function y() {
      const i = o.item;
      !i || i.isFolder || (S.open({
        id: i.id,
        title: o.title || i.url || "",
        url: i.url || "",
        icon: o.iconUrl || void 0,
        note: o.noteValue || void 0,
        source: "bookmark"
      }), r.closeMenu());
    }
    function v() {
      r.newSubFolder();
    }
    function s(i) {
      r.setMode(i);
    }
    function k() {
      r.saveRename();
    }
    function x() {
      r.saveNote();
    }
    function C() {
      r.confirmDelete();
    }
    return (i, t) => (a(), m("div", {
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
          onClick: f
        }, [
          e("b", null, d(n(o).isFolder ? "打开文件夹" : "打开书签"), 1),
          t[9] || (t[9] = e("kbd", null, "Enter", -1))
        ]),
        n(o).isFolder ? (a(), m("button", {
          key: 0,
          id: "bookmark-context-new-folder",
          type: "button",
          role: "menuitem",
          onClick: v
        }, [...t[10] || (t[10] = [
          e("b", null, "新建子文件夹", -1)
        ])])) : u("", !0),
        n(o).isFolder ? u("", !0) : (a(), m("button", {
          key: 1,
          id: "bookmark-context-create-task",
          type: "button",
          role: "menuitem",
          onClick: y
        }, [...t[11] || (t[11] = [
          e("b", null, "创建任务", -1)
        ])])),
        e("button", {
          id: "bookmark-context-rename",
          type: "button",
          role: "menuitem",
          onClick: t[0] || (t[0] = (l) => s("rename"))
        }, [
          e("b", null, d(n(o).isFolder ? "重命名文件夹" : "重命名书签"), 1)
        ]),
        n(o).isFolder ? u("", !0) : (a(), m("button", {
          key: 2,
          id: "bookmark-context-note",
          type: "button",
          role: "menuitem",
          onClick: t[1] || (t[1] = (l) => s("note"))
        }, [...t[12] || (t[12] = [
          e("b", null, "更改备注", -1)
        ])])),
        t[13] || (t[13] = e("i", null, null, -1)),
        e("button", {
          id: "bookmark-context-delete",
          class: "danger",
          type: "button",
          role: "menuitem",
          onClick: t[2] || (t[2] = (l) => s("delete"))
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
        p(e("input", {
          id: "bookmark-rename-input",
          "onUpdate:modelValue": t[3] || (t[3] = (l) => n(o).renameValue = l),
          type: "text",
          maxlength: "120",
          placeholder: "输入新名称",
          autocomplete: "off",
          onKeydown: t[4] || (t[4] = (l) => n(M)(l, k))
        }, null, 544), [
          [c, n(o).renameValue]
        ]),
        e("div", null, [
          e("button", {
            id: "bookmark-rename-cancel",
            type: "button",
            onClick: t[5] || (t[5] = (l) => s("actions"))
          }, "返回"),
          e("button", {
            id: "bookmark-rename-save",
            class: "primary",
            type: "button",
            onClick: k
          }, "保存")
        ])
      ], 8, O),
      e("section", {
        id: "bookmark-note-editor",
        class: "bookmark-context-editor",
        hidden: n(o).mode !== "note"
      }, [
        t[14] || (t[14] = e("label", { for: "bookmark-note-input" }, "书签备注", -1)),
        p(e("textarea", {
          id: "bookmark-note-input",
          "onUpdate:modelValue": t[6] || (t[6] = (l) => n(o).noteValue = l),
          maxlength: "160",
          rows: "3",
          placeholder: "写一句备注"
        }, null, 512), [
          [c, n(o).noteValue]
        ]),
        e("div", null, [
          e("button", {
            id: "bookmark-note-cancel",
            type: "button",
            onClick: t[7] || (t[7] = (l) => s("actions"))
          }, "返回"),
          e("button", {
            id: "bookmark-note-save",
            class: "primary",
            type: "button",
            onClick: x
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
            onClick: t[8] || (t[8] = (l) => s("actions"))
          }, "取消"),
          e("button", {
            id: "bookmark-delete-apply",
            class: "danger",
            type: "button",
            onClick: C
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
