import { d as V, w as ee, b as ve, B as te, e as m, f, s as x, n as ce, m as S, h as z, t as C, l as I, C as le, y as N, u as a, i as b, j as U, L as fe, F, o as be, k as R, x as T, z as ge, g as ye, D as ke } from "./vendor-vue-DOKIb4WN.js";
import { g as pe } from "./glass-surface-BAxKpsVS.js";
import { i as Ce, _ as G } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { u as he, a2 as O } from "./drawer-store-DqG4xkyB.js";
import { n as Z } from "./store-BB1cxibH.js";
import { w as xe, Q as $e } from "./main-DqqsUm3Z.js";
const we = ["value", "readonly", "aria-busy"], K = /* @__PURE__ */ V({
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
    ee(() => l.revision, () => {
      g = !1;
    });
    function w(o) {
      i("update:modelValue", o.target.value);
    }
    function h() {
      g || d || p || l.busy || (g = !0, i("commit"));
    }
    function s(o) {
      if (!(d || Ce(o))) {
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
      d = !1, ce(() => {
        !p && t.value && document.activeElement !== t.value && h();
      });
    }
    return ve(() => {
      t.value?.focus(), t.value?.select();
    }), te(() => {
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
    }, null, 40, we));
  }
}), Be = /* @__PURE__ */ V({
  __name: "InlineEditStatus",
  props: {
    message: {},
    failed: { type: Boolean }
  },
  setup(e) {
    return (k, l) => e.message ? (m(), f("span", {
      key: 0,
      class: z(["inline-edit-status", { failed: e.failed }]),
      role: "status",
      "aria-live": "polite",
      onPointerdown: l[0] || (l[0] = S(() => {
      }, ["stop"]))
    }, C(e.message), 35)) : I("", !0);
  }
}), W = /* @__PURE__ */ G(Be, [["__scopeId", "data-v-c63d0c6d"]]);
function D(e) {
  const k = x(!1), l = x(!1), i = x(""), t = x(""), d = x(!1), g = x(0), p = le(null);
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
  return te(s), { editing: k, busy: l, draft: i, message: t, failed: d, revision: g, start: y, cancel: c, commit: o, reset: s };
}
const Te = { class: "link-menu-header" }, Ie = ["id"], Se = /* @__PURE__ */ V({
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
    return (i, t) => (m(), f("div", Te, [
      e.editing ? (m(), N(a(K), {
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
        }, C(e.title), 9, Ie),
        t[4] || (t[4] = b("span", {
          class: "link-menu-title-edit-hint",
          "aria-hidden": "true"
        }, "✎", -1))
      ])),
      U(a(W), {
        message: e.message,
        failed: e.failed
      }, null, 8, ["message", "failed"]),
      fe(i.$slots, "default")
    ]));
  }
}), Ee = ["title"], Fe = { class: "link-menu-subtext" }, Me = /* @__PURE__ */ V({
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
      e.editing ? (m(), N(a(K), {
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
        b("span", Fe, C(e.url || "未设置网址"), 1),
        t[5] || (t[5] = b("span", {
          class: "link-menu-title-edit-hint",
          "aria-hidden": "true"
        }, "✎", -1))
      ], 8, Ee)),
      U(a(W), {
        message: e.message,
        failed: e.failed
      }, null, 8, ["message", "failed"])
    ], 64));
  }
}), Ue = ["id", "disabled", "title"], ze = ["id", "hidden"], Ve = {
  key: 0,
  class: "folder-submenu-empty"
}, Pe = ["disabled", "title", "onClick"], Ne = { class: "folder-submenu-text" }, Le = /* @__PURE__ */ V({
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
    return ee(() => [l.open, l.visible, l.disabled], () => {
      (!l.open || !l.visible || l.disabled) && g(), (!l.visible || l.disabled) && l.open && i("update:open", !1);
    }), be(g), (y, c) => (m(), f("div", {
      class: z(["folder-menu-sub-wrapper", { open: e.open }]),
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
      ], 8, Ue),
      b("div", {
        id: e.submenuId,
        class: z(["folder-submenu", d.value]),
        role: "menu",
        hidden: !e.open,
        onMouseenter: p,
        onMouseleave: w,
        onWheel: c[0] || (c[0] = S(() => {
        }, ["stop"]))
      }, [
        e.items.length ? I("", !0) : (m(), f("span", Ve, C(e.emptyText), 1)),
        (m(!0), f(F, null, R(e.items, (o) => (m(), f("button", {
          key: o.id,
          class: "folder-submenu-item",
          type: "button",
          disabled: o.disabled || e.disabled,
          title: o.name,
          onClick: S(($) => s(o.id), ["stop"])
        }, [
          c[2] || (c[2] = b("span", { class: "folder-submenu-icon" }, "📁", -1)),
          b("span", Ne, C(o.name), 1)
        ], 8, Pe))), 128))
      ], 42, ze)
    ], 34));
  }
}), _ = /* @__PURE__ */ G(Le, [["__scopeId", "data-v-15e16b6e"]]), Ae = { key: 1 }, De = {
  key: 2,
  class: "bookmark-menu-error",
  role: "status"
}, Re = ["disabled"], Ge = ["disabled"], Ke = ["disabled", "onClick"], We = {
  key: 0,
  style: { "margin-right": "6px" }
}, je = ["disabled"], He = ["disabled"], Qe = ["disabled"], Xe = ["disabled"], Ye = ["disabled"], qe = ["disabled", "onClick"], Je = {
  key: 0,
  style: { "margin-right": "6px" }
}, Oe = ["disabled"], Ze = ["disabled"], _e = ["disabled"], et = {
  key: 0,
  class: "link-menu-header"
}, tt = ["disabled"], lt = /* @__PURE__ */ V({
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
    const i = e, t = l, d = x(!1), g = x(!1), p = x(""), w = x("small"), h = (u) => Z.show({ appName: "书签", title: "保存未完成", message: u }), s = le(i.target.item), y = D({ save: (u, n) => i.saveText(u, "title", n), apply: (u, n) => {
      $.value = n, s.value = { ...u, title: n };
    }, detachedError: h }), c = D({ save: (u, n) => i.saveText(u, "url", n), apply: (u, n) => {
      B.value = n, u.kind === "link" && (s.value = { ...u, url: n });
    }, detachedError: h }), o = D({ save: (u, n) => i.createFolder(u, n, w.value), apply: () => t("close"), detachedError: h }), $ = x(i.target.item?.title || "书签"), B = x(i.target.item?.kind === "link" ? i.target.item.url : ""), M = T(() => i.busy || y.busy.value || c.busy.value || o.busy.value), E = T(() => y.editing.value || c.editing.value || o.editing.value), v = T(() => M.value || i.blocked || E.value), j = T(() => !M.value && !E.value);
    k({ canDismiss: j });
    function ne() {
      j.value && t("close");
    }
    const { menuRef: ie, style: P } = he({ visible: () => !0, anchor: () => i.target, dismiss: ne }), H = pe({ role: "menu", active: !0, radius: 12 }), ae = T(() => ({
      ...H.style,
      ...P.value,
      overflowX: g.value ? "visible" : "hidden",
      overflowY: g.value ? "visible" : "auto"
    })), L = T(() => i.destinations.map((u) => ({ id: u.id, name: u.title, disabled: u.disabled })));
    function oe() {
      if (!s.value || s.value.kind !== "link" || v.value) return;
      const u = globalThis.chrome, n = s.value.url && u?.runtime?.id ? `chrome-extension://${u.runtime.id}/_favicon/?pageUrl=${encodeURIComponent(s.value.url)}&size=32` : void 0;
      xe.open({
        id: s.value.id,
        title: s.value.title || s.value.url,
        url: s.value.url,
        icon: n,
        source: "bookmark"
      }), t("close");
    }
    function se() {
      if (!s.value || s.value.kind !== "link" || v.value) return;
      const u = globalThis.chrome, n = s.value.url && u?.runtime?.id ? `chrome-extension://${u.runtime.id}/_favicon/?pageUrl=${encodeURIComponent(s.value.url)}&size=32` : void 0;
      $e.open({
        id: s.value.id,
        title: $.value || s.value.url,
        url: B.value || s.value.url,
        icon: n,
        category: "书签",
        source: "bookmark"
      }), t("close");
    }
    function A() {
      v.value || !s.value || (c.reset(), d.value = !1, y.start({ ...s.value, title: $.value }, $.value));
    }
    function Q() {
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
    async function q() {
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
    function ue(u) {
      v.value || (t("toggleSize", u), t("close"));
    }
    const de = T(() => !i.target.item || i.target.item.kind !== "folder" ? [] : O.getMenuActionsForTarget({
      id: i.target.item.id,
      title: i.target.item.title,
      kind: "folder",
      source: "bookmarks"
    })), re = T(() => !i.target.item || i.target.item.kind !== "link" ? [] : O.getMenuActionsForTarget({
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
          Z.show({ appName: "插件扩展", title: "执行失败", message: r?.message || "操作未完成" });
        }
      }
    }
    return (u, n) => (m(), N(ke, { to: "body" }, [
      b("div", {
        ref_key: "menuRef",
        ref: ie,
        class: z(["folder-menu bookmark-board-menu", a(H).class]),
        role: "menu",
        style: ye(ae.value),
        onPointerdown: n[9] || (n[9] = S(() => {
        }, ["stop"])),
        onContextmenu: n[10] || (n[10] = S(() => {
        }, ["prevent", "stop"])),
        onClickCapture: n[11] || (n[11] = (r) => M.value && (r.preventDefault(), r.stopPropagation()))
      }, [
        e.target.item ? (m(), N(Se, {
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
          onStart: A,
          onCommit: a(y).commit,
          onCancel: a(y).cancel
        }, {
          default: ge(() => [
            e.target.item.kind === "link" ? (m(), N(Me, {
              key: 0,
              url: B.value,
              editing: a(c).editing.value,
              draft: a(c).draft.value,
              "onUpdate:draft": n[0] || (n[0] = (r) => a(c).draft.value = r),
              busy: a(c).busy.value,
              revision: a(c).revision.value,
              failed: a(c).failed.value,
              message: a(c).message.value,
              onStart: Q,
              onCommit: a(c).commit,
              onCancel: a(c).cancel
            }, null, 8, ["url", "editing", "draft", "busy", "revision", "failed", "message", "onCommit", "onCancel"])) : I("", !0)
          ]),
          _: 1
        }, 8, ["title", "editing", "draft", "busy", "revision", "failed", "message", "onCommit", "onCancel"])) : (m(), f("p", Ae, "书签操作")),
        p.value ? (m(), f("span", De, C(p.value), 1)) : I("", !0),
        e.target.item?.kind === "folder" ? (m(), f(F, { key: 3 }, [
          b("button", {
            id: "folder-menu-rename",
            type: "button",
            disabled: v.value,
            onClick: A
          }, C(e.target.section ? "重命名板块" : "重命名收藏夹"), 9, Re),
          e.target.section ? I("", !0) : (m(), f("button", {
            key: 0,
            id: "folder-menu-size",
            type: "button",
            disabled: v.value,
            onClick: n[2] || (n[2] = (r) => ue(e.target.item.id))
          }, C(e.size === "small" ? "扩大为大收藏夹" : "收缩为中收藏夹"), 9, Ge)),
          U(_, {
            open: g.value,
            "onUpdate:open": n[3] || (n[3] = (r) => g.value = r),
            visible: !0,
            disabled: v.value || !L.value.length,
            label: "移动到其他分区",
            items: L.value,
            x: Number.parseFloat(String(a(P).left || 0)),
            y: Number.parseFloat(String(a(P).top || 0)),
            "vertical-budget": 240,
            "empty-text": "暂无其他分区",
            onSelect: Y
          }, null, 8, ["open", "disabled", "items", "x", "y"]),
          (m(!0), f(F, null, R(de.value, (r) => (m(), f("button", {
            key: r.id,
            type: "button",
            disabled: v.value || r.disabled?.({ id: e.target.item.id, title: e.target.item.title, kind: "folder" }),
            onClick: (me) => J(r, { id: e.target.item.id, title: e.target.item.title, kind: "folder" })
          }, [
            r.icon ? (m(), f("span", We, C(r.icon), 1)) : I("", !0),
            b("span", null, C(r.label), 1)
          ], 8, Ke))), 128)),
          b("button", {
            id: "folder-menu-delete",
            type: "button",
            class: z(["danger", { "is-confirming": d.value }]),
            disabled: v.value,
            onClick: q
          }, C(d.value ? `确认删除整个文件夹及 ${e.target.item.count} 个书签？` : e.target.section ? "删除板块" : "删除文件夹"), 11, je)
        ], 64)) : e.target.item?.kind === "link" ? (m(), f(F, { key: 4 }, [
          U(_, {
            open: g.value,
            "onUpdate:open": n[4] || (n[4] = (r) => g.value = r),
            visible: !0,
            disabled: v.value || !L.value.length,
            label: "移动到分区",
            items: L.value,
            x: Number.parseFloat(String(a(P).left || 0)),
            y: Number.parseFloat(String(a(P).top || 0)),
            "vertical-budget": 280,
            "empty-text": "暂无其他可移动分区",
            onSelect: Y
          }, null, 8, ["open", "disabled", "items", "x", "y"]),
          b("button", {
            id: "link-menu-preview",
            type: "button",
            disabled: v.value,
            onClick: se
          }, "预览", 8, He),
          b("button", {
            id: "link-menu-rename",
            type: "button",
            disabled: v.value,
            onClick: A
          }, "重命名", 8, Qe),
          b("button", {
            id: "link-menu-create-task",
            type: "button",
            disabled: v.value,
            onClick: oe
          }, "创建任务", 8, Xe),
          b("button", {
            id: "link-menu-edit",
            type: "button",
            disabled: v.value,
            onClick: Q
          }, "编辑", 8, Ye),
          (m(!0), f(F, null, R(re.value, (r) => (m(), f("button", {
            key: r.id,
            type: "button",
            disabled: v.value || r.disabled?.({ id: e.target.item.id, title: e.target.item.title, url: e.target.item.url, kind: "link" }),
            onClick: (me) => J(r, { id: e.target.item.id, title: e.target.item.title, url: e.target.item.url, kind: "link" })
          }, [
            r.icon ? (m(), f("span", Je, C(r.icon), 1)) : I("", !0),
            b("span", null, C(r.label), 1)
          ], 8, qe))), 128)),
          b("button", {
            id: "link-menu-delete",
            type: "button",
            class: z(["danger", { "is-confirming": d.value }]),
            disabled: v.value,
            onClick: q
          }, C(d.value ? "确定删除此书签？" : "删除网站"), 11, Oe)
        ], 64)) : (m(), f(F, { key: 5 }, [
          b("button", {
            id: "blank-menu-create-folder",
            type: "button",
            disabled: v.value,
            onClick: n[5] || (n[5] = (r) => X("large"))
          }, "创建大文件夹", 8, Ze),
          b("button", {
            id: "blank-menu-create-medium-folder",
            type: "button",
            disabled: v.value,
            onClick: n[6] || (n[6] = (r) => X("small"))
          }, "创建中文件夹", 8, _e),
          a(o).editing.value ? (m(), f("div", et, [
            U(a(K), {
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
            U(a(W), {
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
        }, "刷新核对后恢复操作", 8, tt)) : I("", !0)
      ], 38)
    ]));
  }
}), dt = /* @__PURE__ */ G(lt, [["__scopeId", "data-v-17d45874"]]);
export {
  dt as default
};
