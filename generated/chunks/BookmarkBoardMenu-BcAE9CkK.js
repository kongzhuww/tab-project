import { d as z, w as _, o as me, D as ee, f as m, g as f, b as x, x as ve, k as S, q as N, t as C, j as I, E as te, l as P, u as a, h as b, A as U, K as ce, F, e as fe, i as R, s as T, z as be, n as ge, T as ye } from "./vendor-vue-CDQTI_pw.js";
import { i as ke, _ as K } from "./_plugin-vue_export-helper-DUfK8-rK.js";
import { u as pe } from "./InlineEditStatus.vue_vue_type_style_index_0_scoped_c63d0c6d_lang-Db4hlMrS.js";
import { l as O } from "./drawer-store-D-RiUR2L.js";
import { n as Q } from "./store-Bxhyr6qO.js";
import { w as Ce } from "./web-task-store-B3zmH-8M.js";
import { x as he } from "./main-CFOFbZ3e.js";
const xe = ["value", "readonly", "aria-busy"], W = /* @__PURE__ */ z({
  __name: "InlineTitleInput",
  props: {
    modelValue: {},
    busy: { type: Boolean },
    revision: {}
  },
  emits: ["update:modelValue", "commit", "cancel"],
  setup(e, { emit: k }) {
    const l = e, i = k, t = x(null);
    let d = !1, g = !1, p = !1;
    _(() => l.revision, () => {
      g = !1;
    });
    function w(o) {
      i("update:modelValue", o.target.value);
    }
    function h() {
      g || d || p || l.busy || (g = !0, i("commit"));
    }
    function s(o) {
      if (!(d || ke(o))) {
        if (l.busy) {
          (o.key === "Enter" || o.key === "Escape") && (o.preventDefault(), o.stopPropagation());
          return;
        }
        o.key === "Enter" ? (o.preventDefault(), o.stopPropagation(), h()) : o.key === "Escape" && (o.preventDefault(), o.stopPropagation(), g = !0, i("cancel"));
      }
    }
    function y() {
      d = !0;
    }
    function c() {
      d = !1, ve(() => {
        !p && t.value && document.activeElement !== t.value && h();
      });
    }
    return me(() => {
      t.value?.focus(), t.value?.select();
    }), ee(() => {
      p = !0;
    }), (o, $) => (m(), f("input", {
      ref_key: "input",
      ref: t,
      type: "text",
      value: l.modelValue,
      readonly: l.busy,
      "aria-busy": l.busy || void 0,
      onInput: w,
      onCompositionstart: y,
      onCompositionend: c,
      onKeydown: s,
      onBlur: h
    }, null, 40, xe));
  }
}), $e = /* @__PURE__ */ z({
  __name: "InlineEditStatus",
  props: {
    message: {},
    failed: { type: Boolean }
  },
  setup(e) {
    return (k, l) => e.message ? (m(), f("span", {
      key: 0,
      class: N(["inline-edit-status", { failed: e.failed }]),
      role: "status",
      "aria-live": "polite",
      onPointerdown: l[0] || (l[0] = S(() => {
      }, ["stop"]))
    }, C(e.message), 35)) : I("", !0);
  }
}), j = /* @__PURE__ */ K($e, [["__scopeId", "data-v-c63d0c6d"]]);
function L(e) {
  const k = x(!1), l = x(!1), i = x(""), t = x(""), d = x(!1), g = x(0), p = te(null);
  let w = "", h = 0;
  function s() {
    ++h, k.value = !1, t.value = "", d.value = !1, p.value = null;
  }
  function y($, B) {
    l.value || (s(), p.value = $, w = B, i.value = B, k.value = !0);
  }
  function c() {
    l.value || s();
  }
  async function o() {
    if (!k.value || l.value || p.value === null) return;
    if (i.value === w) {
      s();
      return;
    }
    const $ = p.value, B = h, M = i.value;
    l.value = !0, t.value = "保存中…", d.value = !1;
    try {
      const E = await e.save($, M);
      if (B !== h) return;
      k.value = !1, t.value = "已保存";
      try {
        e.apply($, E);
      } catch {
        t.value = "内容已保存，但界面更新失败，请刷新核对。", d.value = !0;
      }
    } catch (E) {
      const v = E instanceof Error ? E.message : "保存失败，请保留草稿后核对。";
      B === h ? (d.value = !0, t.value = v, ++g.value) : e.detachedError(v);
    } finally {
      l.value = !1;
    }
  }
  return ee(s), { editing: k, busy: l, draft: i, message: t, failed: d, revision: g, start: y, cancel: c, commit: o, reset: s };
}
const we = { class: "link-menu-header" }, Be = ["id"], Te = /* @__PURE__ */ z({
  __name: "LauncherMenuTitle",
  props: {
    title: {},
    titleId: {},
    editing: { type: Boolean },
    draft: {},
    busy: { type: Boolean },
    revision: {},
    failed: { type: Boolean },
    message: {},
    maxlength: { default: 50 },
    placeholder: { default: "输入新标题" }
  },
  emits: ["update:draft", "start", "commit", "cancel"],
  setup(e, { emit: k }) {
    const l = k;
    return (i, t) => (m(), f("div", we, [
      e.editing ? (m(), P(a(W), {
        key: 0,
        "model-value": e.draft,
        busy: e.busy,
        revision: e.revision,
        "aria-invalid": e.failed || void 0,
        class: "link-menu-title-input",
        maxlength: e.maxlength,
        placeholder: e.placeholder,
        "onUpdate:modelValue": t[0] || (t[0] = (d) => l("update:draft", d)),
        onCommit: t[1] || (t[1] = (d) => l("commit")),
        onCancel: t[2] || (t[2] = (d) => l("cancel"))
      }, null, 8, ["model-value", "busy", "revision", "aria-invalid", "maxlength", "placeholder"])) : (m(), f("div", {
        key: 1,
        class: "link-menu-title-display",
        title: "点击直接修改名称",
        onClick: t[3] || (t[3] = S((d) => l("start"), ["stop"]))
      }, [
        b("span", {
          id: e.titleId,
          class: "link-menu-title-text"
        }, C(e.title), 9, Be),
        t[4] || (t[4] = b("span", {
          class: "link-menu-title-edit-hint",
          "aria-hidden": "true"
        }, "✎", -1))
      ])),
      U(a(j), {
        message: e.message,
        failed: e.failed
      }, null, 8, ["message", "failed"]),
      ce(i.$slots, "default")
    ]));
  }
}), Ie = ["title"], Se = { class: "link-menu-subtext" }, Ee = /* @__PURE__ */ z({
  __name: "LauncherMenuUrl",
  props: {
    url: {},
    editing: { type: Boolean },
    draft: {},
    busy: { type: Boolean },
    revision: {},
    failed: { type: Boolean },
    message: {}
  },
  emits: ["update:draft", "start", "commit", "cancel"],
  setup(e, { emit: k }) {
    const l = k;
    return (i, t) => (m(), f(F, null, [
      e.editing ? (m(), P(a(W), {
        key: 0,
        "model-value": e.draft,
        busy: e.busy,
        revision: e.revision,
        "aria-invalid": e.failed || void 0,
        "aria-label": "网站网址",
        class: "link-menu-title-input link-menu-note-input",
        placeholder: "https://...",
        "onUpdate:modelValue": t[0] || (t[0] = (d) => l("update:draft", d)),
        onCommit: t[1] || (t[1] = (d) => l("commit")),
        onCancel: t[2] || (t[2] = (d) => l("cancel"))
      }, null, 8, ["model-value", "busy", "revision", "aria-invalid"])) : (m(), f("div", {
        key: 1,
        class: "link-menu-subtitle",
        title: "点击直接修改网址: " + e.url,
        onClick: t[3] || (t[3] = S((d) => l("start"), ["stop"]))
      }, [
        t[4] || (t[4] = b("span", { class: "link-menu-note-badge" }, "🔗", -1)),
        b("span", Se, C(e.url || "未设置网址"), 1),
        t[5] || (t[5] = b("span", {
          class: "link-menu-title-edit-hint",
          "aria-hidden": "true"
        }, "✎", -1))
      ], 8, Ie)),
      U(a(j), {
        message: e.message,
        failed: e.failed
      }, null, 8, ["message", "failed"])
    ], 64));
  }
}), Fe = ["id", "disabled", "title"], Me = ["id", "hidden"], Ue = {
  key: 0,
  class: "folder-submenu-empty"
}, ze = ["disabled", "title", "onClick"], Ve = { class: "folder-submenu-text" }, Pe = /* @__PURE__ */ z({
  __name: "LauncherMoveMenu",
  props: {
    open: { type: Boolean },
    visible: { type: Boolean },
    disabled: { type: Boolean, default: !1 },
    items: {},
    x: {},
    y: {},
    verticalBudget: { default: 240 },
    buttonId: {},
    submenuId: {},
    label: { default: "移动到" },
    title: {},
    emptyText: { default: "暂无其他分组" }
  },
  emits: ["update:open", "select"],
  setup(e, { emit: k }) {
    const l = e, i = k;
    let t;
    const d = T(() => ({
      "open-left": l.x + 196 + 220 > window.innerWidth,
      "open-up": l.y + l.verticalBudget > window.innerHeight
    }));
    function g() {
      clearTimeout(t), t = void 0;
    }
    function p() {
      g(), l.visible && !l.disabled && i("update:open", !0);
    }
    function w() {
      g(), t = setTimeout(() => {
        i("update:open", !1), t = void 0;
      }, 280);
    }
    function h() {
      g(), l.disabled || i("update:open", !l.open);
    }
    function s(y) {
      g(), i("update:open", !1), i("select", y);
    }
    return _(() => [l.open, l.visible, l.disabled], () => {
      (!l.open || !l.visible || l.disabled) && g(), (!l.visible || l.disabled) && l.open && i("update:open", !1);
    }), fe(g), (y, c) => (m(), f("div", {
      class: N(["folder-menu-sub-wrapper", { open: e.open }]),
      onMouseenter: p,
      onMouseleave: w
    }, [
      b("button", {
        id: e.buttonId,
        type: "button",
        class: "folder-menu-has-sub",
        disabled: e.disabled,
        title: e.title,
        onClick: S(h, ["stop"])
      }, [
        b("span", null, C(e.label), 1),
        c[1] || (c[1] = b("span", { class: "folder-menu-arrow" }, "›", -1))
      ], 8, Fe),
      b("div", {
        id: e.submenuId,
        class: N(["folder-submenu", d.value]),
        role: "menu",
        hidden: !e.open,
        onMouseenter: p,
        onMouseleave: w,
        onWheel: c[0] || (c[0] = S(() => {
        }, ["stop"]))
      }, [
        e.items.length ? I("", !0) : (m(), f("span", Ue, C(e.emptyText), 1)),
        (m(!0), f(F, null, R(e.items, (o) => (m(), f("button", {
          key: o.id,
          class: "folder-submenu-item",
          type: "button",
          disabled: o.disabled || e.disabled,
          title: o.name,
          onClick: S(($) => s(o.id), ["stop"])
        }, [
          c[2] || (c[2] = b("span", { class: "folder-submenu-icon" }, "📁", -1)),
          b("span", Ve, C(o.name), 1)
        ], 8, ze))), 128))
      ], 42, Me)
    ], 34));
  }
}), Z = /* @__PURE__ */ K(Pe, [["__scopeId", "data-v-15e16b6e"]]), Ne = { key: 1 }, Ae = {
  key: 2,
  class: "bookmark-menu-error",
  role: "status"
}, De = ["disabled"], Le = ["disabled"], Re = ["disabled", "onClick"], Ke = {
  key: 0,
  style: { "margin-right": "6px" }
}, We = ["disabled"], je = ["disabled"], qe = ["disabled"], He = ["disabled"], Xe = ["disabled"], Ye = ["disabled", "onClick"], Ge = {
  key: 0,
  style: { "margin-right": "6px" }
}, Je = ["disabled"], Oe = ["disabled"], Qe = ["disabled"], Ze = {
  key: 0,
  class: "link-menu-header"
}, _e = ["disabled"], et = /* @__PURE__ */ z({
  __name: "BookmarkBoardMenu",
  props: {
    target: {},
    busy: { type: Boolean },
    blocked: { type: Boolean },
    size: {},
    outerParentId: {},
    destinations: {},
    saveText: { type: Function },
    createFolder: { type: Function },
    remove: { type: Function },
    move: { type: Function }
  },
  emits: ["close", "toggleSize", "refresh"],
  setup(e, { expose: k, emit: l }) {
    const i = e, t = l, d = x(!1), g = x(!1), p = x(""), w = x("small"), h = (u) => Q.show({ appName: "书签", title: "保存未完成", message: u }), s = te(i.target.item), y = L({ save: (u, n) => i.saveText(u, "title", n), apply: (u, n) => {
      $.value = n, s.value = { ...u, title: n };
    }, detachedError: h }), c = L({ save: (u, n) => i.saveText(u, "url", n), apply: (u, n) => {
      B.value = n, u.kind === "link" && (s.value = { ...u, url: n });
    }, detachedError: h }), o = L({ save: (u, n) => i.createFolder(u, n, w.value), apply: () => t("close"), detachedError: h }), $ = x(i.target.item?.title || "书签"), B = x(i.target.item?.kind === "link" ? i.target.item.url : ""), M = T(() => i.busy || y.busy.value || c.busy.value || o.busy.value), E = T(() => y.editing.value || c.editing.value || o.editing.value), v = T(() => M.value || i.blocked || E.value), q = T(() => !M.value && !E.value);
    k({ canDismiss: q });
    function le() {
      q.value && t("close");
    }
    const { menuRef: ne, style: V } = pe({ visible: () => !0, anchor: () => i.target, dismiss: le }), ie = T(() => ({
      ...V.value,
      overflowX: g.value ? "visible" : "hidden",
      overflowY: g.value ? "visible" : "auto"
    })), A = T(() => i.destinations.map((u) => ({ id: u.id, name: u.title, disabled: u.disabled })));
    function ae() {
      if (!s.value || s.value.kind !== "link" || v.value) return;
      const u = globalThis.chrome, n = s.value.url && u?.runtime?.id ? `chrome-extension://${u.runtime.id}/_favicon/?pageUrl=${encodeURIComponent(s.value.url)}&size=32` : void 0;
      Ce.open({
        id: s.value.id,
        title: s.value.title || s.value.url,
        url: s.value.url,
        icon: n,
        source: "bookmark"
      }), t("close");
    }
    function oe() {
      if (!s.value || s.value.kind !== "link" || v.value) return;
      const u = globalThis.chrome, n = s.value.url && u?.runtime?.id ? `chrome-extension://${u.runtime.id}/_favicon/?pageUrl=${encodeURIComponent(s.value.url)}&size=32` : void 0;
      he.open({
        id: s.value.id,
        title: $.value || s.value.url,
        url: B.value || s.value.url,
        icon: n,
        category: "书签",
        source: "bookmark"
      }), t("close");
    }
    function D() {
      v.value || !s.value || (c.reset(), d.value = !1, y.start({ ...s.value, title: $.value }, $.value));
    }
    function H() {
      v.value || s.value?.kind !== "link" || (y.reset(), d.value = !1, c.start({ ...s.value, url: B.value }, B.value));
    }
    function X(u = "small") {
      v.value || (w.value = u, o.start(i.target.item?.kind === "folder" ? i.target.item.id : i.target.parentId, ""));
    }
    async function Y(u) {
      if (!(!s.value || v.value))
        try {
          await i.move(s.value, u), t("close");
        } catch (n) {
          p.value = n instanceof Error ? n.message : "移动失败，请刷新核对。";
        }
    }
    async function G() {
      if (!(!s.value || v.value)) {
        if (!d.value) {
          d.value = !0;
          return;
        }
        try {
          await i.remove(s.value), t("close");
        } catch (u) {
          d.value = !1, p.value = u instanceof Error ? u.message : "删除失败，请刷新核对。";
        }
      }
    }
    function se(u) {
      v.value || (t("toggleSize", u), t("close"));
    }
    const ue = T(() => !i.target.item || i.target.item.kind !== "folder" ? [] : O.getMenuActionsForTarget({
      id: i.target.item.id,
      title: i.target.item.title,
      kind: "folder",
      source: "bookmarks"
    })), de = T(() => !i.target.item || i.target.item.kind !== "link" ? [] : O.getMenuActionsForTarget({
      id: i.target.item.id,
      title: i.target.item.title,
      url: i.target.item.url,
      kind: "link",
      source: "bookmarks"
    }));
    async function J(u, n) {
      if (!v.value) {
        t("close");
        try {
          await u.execute(n);
        } catch (r) {
          Q.show({ appName: "插件扩展", title: "执行失败", message: r?.message || "操作未完成" });
        }
      }
    }
    return (u, n) => (m(), P(ye, { to: "body" }, [
      b("div", {
        ref_key: "menuRef",
        ref: ne,
        class: "folder-menu bookmark-board-menu",
        role: "menu",
        style: ge(ie.value),
        onPointerdown: n[9] || (n[9] = S(() => {
        }, ["stop"])),
        onContextmenu: n[10] || (n[10] = S(() => {
        }, ["prevent", "stop"])),
        onClickCapture: n[11] || (n[11] = (r) => M.value && (r.preventDefault(), r.stopPropagation()))
      }, [
        e.target.item ? (m(), P(Te, {
          key: 0,
          title: $.value,
          editing: a(y).editing.value,
          draft: a(y).draft.value,
          "onUpdate:draft": n[1] || (n[1] = (r) => a(y).draft.value = r),
          busy: a(y).busy.value,
          revision: a(y).revision.value,
          failed: a(y).failed.value,
          message: a(y).message.value,
          maxlength: 100,
          onStart: D,
          onCommit: a(y).commit,
          onCancel: a(y).cancel
        }, {
          default: be(() => [
            e.target.item.kind === "link" ? (m(), P(Ee, {
              key: 0,
              url: B.value,
              editing: a(c).editing.value,
              draft: a(c).draft.value,
              "onUpdate:draft": n[0] || (n[0] = (r) => a(c).draft.value = r),
              busy: a(c).busy.value,
              revision: a(c).revision.value,
              failed: a(c).failed.value,
              message: a(c).message.value,
              onStart: H,
              onCommit: a(c).commit,
              onCancel: a(c).cancel
            }, null, 8, ["url", "editing", "draft", "busy", "revision", "failed", "message", "onCommit", "onCancel"])) : I("", !0)
          ]),
          _: 1
        }, 8, ["title", "editing", "draft", "busy", "revision", "failed", "message", "onCommit", "onCancel"])) : (m(), f("p", Ne, "书签操作")),
        p.value ? (m(), f("span", Ae, C(p.value), 1)) : I("", !0),
        e.target.item?.kind === "folder" ? (m(), f(F, { key: 3 }, [
          b("button", {
            id: "folder-menu-rename",
            type: "button",
            disabled: v.value,
            onClick: D
          }, C(e.target.section ? "重命名板块" : "重命名收藏夹"), 9, De),
          e.target.section ? I("", !0) : (m(), f("button", {
            key: 0,
            id: "folder-menu-size",
            type: "button",
            disabled: v.value,
            onClick: n[2] || (n[2] = (r) => se(e.target.item.id))
          }, C(e.size === "small" ? "扩大为大收藏夹" : "收缩为中收藏夹"), 9, Le)),
          U(Z, {
            open: g.value,
            "onUpdate:open": n[3] || (n[3] = (r) => g.value = r),
            visible: !0,
            disabled: v.value || !A.value.length,
            label: "移动到其他分区",
            items: A.value,
            x: Number.parseFloat(String(a(V).left || 0)),
            y: Number.parseFloat(String(a(V).top || 0)),
            "vertical-budget": 240,
            "empty-text": "暂无其他分区",
            onSelect: Y
          }, null, 8, ["open", "disabled", "items", "x", "y"]),
          (m(!0), f(F, null, R(ue.value, (r) => (m(), f("button", {
            key: r.id,
            type: "button",
            disabled: v.value || r.disabled?.({ id: e.target.item.id, title: e.target.item.title, kind: "folder" }),
            onClick: (re) => J(r, { id: e.target.item.id, title: e.target.item.title, kind: "folder" })
          }, [
            r.icon ? (m(), f("span", Ke, C(r.icon), 1)) : I("", !0),
            b("span", null, C(r.label), 1)
          ], 8, Re))), 128)),
          b("button", {
            id: "folder-menu-delete",
            type: "button",
            class: N(["danger", { "is-confirming": d.value }]),
            disabled: v.value,
            onClick: G
          }, C(d.value ? `确认删除整个文件夹及 ${e.target.item.count} 个书签？` : e.target.section ? "删除板块" : "删除文件夹"), 11, We)
        ], 64)) : e.target.item?.kind === "link" ? (m(), f(F, { key: 4 }, [
          U(Z, {
            open: g.value,
            "onUpdate:open": n[4] || (n[4] = (r) => g.value = r),
            visible: !0,
            disabled: v.value || !A.value.length,
            label: "移动到分区",
            items: A.value,
            x: Number.parseFloat(String(a(V).left || 0)),
            y: Number.parseFloat(String(a(V).top || 0)),
            "vertical-budget": 280,
            "empty-text": "暂无其他可移动分区",
            onSelect: Y
          }, null, 8, ["open", "disabled", "items", "x", "y"]),
          b("button", {
            id: "link-menu-preview",
            type: "button",
            disabled: v.value,
            onClick: oe
          }, "预览", 8, je),
          b("button", {
            id: "link-menu-rename",
            type: "button",
            disabled: v.value,
            onClick: D
          }, "重命名", 8, qe),
          b("button", {
            id: "link-menu-create-task",
            type: "button",
            disabled: v.value,
            onClick: ae
          }, "创建任务", 8, He),
          b("button", {
            id: "link-menu-edit",
            type: "button",
            disabled: v.value,
            onClick: H
          }, "编辑", 8, Xe),
          (m(!0), f(F, null, R(de.value, (r) => (m(), f("button", {
            key: r.id,
            type: "button",
            disabled: v.value || r.disabled?.({ id: e.target.item.id, title: e.target.item.title, url: e.target.item.url, kind: "link" }),
            onClick: (re) => J(r, { id: e.target.item.id, title: e.target.item.title, url: e.target.item.url, kind: "link" })
          }, [
            r.icon ? (m(), f("span", Ge, C(r.icon), 1)) : I("", !0),
            b("span", null, C(r.label), 1)
          ], 8, Ye))), 128)),
          b("button", {
            id: "link-menu-delete",
            type: "button",
            class: N(["danger", { "is-confirming": d.value }]),
            disabled: v.value,
            onClick: G
          }, C(d.value ? "确定删除此书签？" : "删除网站"), 11, Je)
        ], 64)) : (m(), f(F, { key: 5 }, [
          b("button", {
            id: "blank-menu-create-folder",
            type: "button",
            disabled: v.value,
            onClick: n[5] || (n[5] = (r) => X("large"))
          }, "创建大文件夹", 8, Oe),
          b("button", {
            id: "blank-menu-create-medium-folder",
            type: "button",
            disabled: v.value,
            onClick: n[6] || (n[6] = (r) => X("small"))
          }, "创建中文件夹", 8, Qe),
          a(o).editing.value ? (m(), f("div", Ze, [
            U(a(W), {
              modelValue: a(o).draft.value,
              "onUpdate:modelValue": n[7] || (n[7] = (r) => a(o).draft.value = r),
              busy: a(o).busy.value,
              revision: a(o).revision.value,
              "aria-invalid": a(o).failed.value || void 0,
              class: "link-menu-title-input",
              maxlength: "100",
              placeholder: w.value === "large" ? "输入大文件夹名称" : "输入中文件夹名称",
              onCommit: a(o).commit,
              onCancel: a(o).cancel
            }, null, 8, ["modelValue", "busy", "revision", "aria-invalid", "placeholder", "onCommit", "onCancel"]),
            U(a(j), {
              message: a(o).message.value,
              failed: a(o).failed.value
            }, null, 8, ["message", "failed"])
          ])) : I("", !0)
        ], 64)),
        e.blocked ? (m(), f("button", {
          key: 6,
          type: "button",
          disabled: M.value,
          onClick: n[8] || (n[8] = (r) => t("refresh"))
        }, "刷新核对后恢复操作", 8, _e)) : I("", !0)
      ], 36)
    ]));
  }
}), ut = /* @__PURE__ */ K(et, [["__scopeId", "data-v-8f67e232"]]);
export {
  ut as default
};
