import { d as h, b as E, o as V, e as a, f as m, i as e, u as n, l as u, t as s, h as f, p as y, v, g as M } from "./vendor-vue-DOKIb4WN.js";
import { o as S } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { c as r } from "./drawer-store-DqG4xkyB.js";
import { g as B } from "./glass-surface-BAxKpsVS.js";
import { w as D } from "./main-DqqsUm3Z.js";
const N = ["hidden"], U = ["src"], $ = { id: "bookmark-note-title" }, O = { id: "bookmark-context-host" }, L = ["hidden"], T = ["hidden"], z = {
  id: "bookmark-rename-label",
  for: "bookmark-rename-input"
}, G = ["hidden"], I = ["hidden"], K = ["hidden"], J = /* @__PURE__ */ h({
  __name: "BookmarkNoteMenu",
  setup(P) {
    const k = B({ role: "menu", active: !0, radius: 11 }), o = r.state, b = (i) => {
      if (!o.isOpen) return;
      const t = i.target, l = document.getElementById("bookmark-note-menu");
      l && !l.contains(t) && r.closeMenu();
    }, c = (i) => {
      i.key === "Escape" && o.isOpen && r.closeMenu();
    };
    E(() => {
      document.addEventListener("pointerdown", b, !0), document.addEventListener("keydown", c);
    }), V(() => {
      document.removeEventListener("pointerdown", b, !0), document.removeEventListener("keydown", c);
    });
    function x() {
      r.openBookmark();
    }
    function C() {
      const i = o.item;
      !i || i.isFolder || (D.open({
        id: i.id,
        title: o.title || i.url || "",
        url: i.url || "",
        icon: o.iconUrl || void 0,
        note: o.noteValue || void 0,
        source: "bookmark"
      }), r.closeMenu());
    }
    function w() {
      r.newSubFolder();
    }
    function d(i) {
      r.setMode(i);
    }
    function p() {
      r.saveRename();
    }
    function F() {
      r.saveNote();
    }
    function g() {
      r.confirmDelete();
    }
    return (i, t) => (a(), m("div", {
      id: "bookmark-note-menu",
      class: f(["bookmark-note-menu", n(k).class]),
      role: "menu",
      "aria-label": "书签操作",
      hidden: !n(o).isOpen,
      style: M([n(k).style, { left: n(o).left + "px", top: n(o).top + "px" }])
    }, [
      e("header", {
        class: f(["bookmark-context-head", { folder: n(o).isFolder }])
      }, [
        !n(o).isFolder && n(o).iconUrl ? (a(), m("img", {
          key: 0,
          id: "bookmark-context-icon",
          src: n(o).iconUrl,
          alt: ""
        }, null, 8, U)) : u("", !0),
        e("span", null, [
          e("b", $, s(n(o).title), 1),
          e("small", O, s(n(o).hostOrCount), 1)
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
          onClick: x
        }, [
          e("b", null, s(n(o).isFolder ? "打开文件夹" : "打开书签"), 1),
          t[9] || (t[9] = e("kbd", null, "Enter", -1))
        ]),
        n(o).isFolder ? (a(), m("button", {
          key: 0,
          id: "bookmark-context-new-folder",
          type: "button",
          role: "menuitem",
          onClick: w
        }, [...t[10] || (t[10] = [
          e("b", null, "新建子文件夹", -1)
        ])])) : u("", !0),
        n(o).isFolder ? u("", !0) : (a(), m("button", {
          key: 1,
          id: "bookmark-context-create-task",
          type: "button",
          role: "menuitem",
          onClick: C
        }, [...t[11] || (t[11] = [
          e("b", null, "创建任务", -1)
        ])])),
        e("button", {
          id: "bookmark-context-rename",
          type: "button",
          role: "menuitem",
          onClick: t[0] || (t[0] = (l) => d("rename"))
        }, [
          e("b", null, s(n(o).isFolder ? "重命名文件夹" : "重命名书签"), 1)
        ]),
        n(o).isFolder ? u("", !0) : (a(), m("button", {
          key: 2,
          id: "bookmark-context-note",
          type: "button",
          role: "menuitem",
          onClick: t[1] || (t[1] = (l) => d("note"))
        }, [...t[12] || (t[12] = [
          e("b", null, "更改备注", -1)
        ])])),
        t[13] || (t[13] = e("i", null, null, -1)),
        e("button", {
          id: "bookmark-context-delete",
          class: "danger",
          type: "button",
          role: "menuitem",
          onClick: t[2] || (t[2] = (l) => d("delete"))
        }, [
          e("b", null, s(n(o).isFolder ? "删除文件夹" : "删除书签"), 1)
        ])
      ], 8, L),
      e("section", {
        id: "bookmark-rename-editor",
        class: "bookmark-context-editor",
        hidden: n(o).mode !== "rename"
      }, [
        e("label", z, s(n(o).isFolder ? "重命名文件夹" : "重命名书签"), 1),
        y(e("input", {
          id: "bookmark-rename-input",
          "onUpdate:modelValue": t[3] || (t[3] = (l) => n(o).renameValue = l),
          type: "text",
          maxlength: "120",
          placeholder: "输入新名称",
          autocomplete: "off",
          onKeydown: t[4] || (t[4] = (l) => n(S)(l, p))
        }, null, 544), [
          [v, n(o).renameValue]
        ]),
        e("div", null, [
          e("button", {
            id: "bookmark-rename-cancel",
            type: "button",
            onClick: t[5] || (t[5] = (l) => d("actions"))
          }, "返回"),
          e("button", {
            id: "bookmark-rename-save",
            class: "primary",
            type: "button",
            onClick: p
          }, "保存")
        ])
      ], 8, T),
      e("section", {
        id: "bookmark-note-editor",
        class: "bookmark-context-editor",
        hidden: n(o).mode !== "note"
      }, [
        t[14] || (t[14] = e("label", { for: "bookmark-note-input" }, "书签备注", -1)),
        y(e("textarea", {
          id: "bookmark-note-input",
          "onUpdate:modelValue": t[6] || (t[6] = (l) => n(o).noteValue = l),
          maxlength: "160",
          rows: "3",
          placeholder: "写一句备注"
        }, null, 512), [
          [v, n(o).noteValue]
        ]),
        e("div", null, [
          e("button", {
            id: "bookmark-note-cancel",
            type: "button",
            onClick: t[7] || (t[7] = (l) => d("actions"))
          }, "返回"),
          e("button", {
            id: "bookmark-note-save",
            class: "primary",
            type: "button",
            onClick: F
          }, "保存备注")
        ])
      ], 8, G),
      e("section", {
        id: "bookmark-delete-confirm",
        class: "bookmark-delete-confirm",
        hidden: n(o).mode !== "delete"
      }, [
        e("b", null, s(n(o).isFolder ? "删除这个文件夹？" : "删除这个书签？"), 1),
        e("p", null, s(n(o).isFolder ? "文件夹及其中全部书签将从浏览器中移除，此操作无法撤销。" : "将同时从 Edge/Chrome 书签中移除，此操作无法撤销。"), 1),
        e("div", null, [
          e("button", {
            id: "bookmark-delete-cancel",
            type: "button",
            onClick: t[8] || (t[8] = (l) => d("actions"))
          }, "取消"),
          e("button", {
            id: "bookmark-delete-apply",
            class: "danger",
            type: "button",
            onClick: g
          }, "确认删除")
        ])
      ], 8, I),
      e("p", {
        id: "bookmark-context-status",
        class: "bookmark-context-status",
        role: "status",
        hidden: !n(o).statusVisible
      }, s(n(o).statusText), 9, K)
    ], 14, N));
  }
});
export {
  J as default
};
