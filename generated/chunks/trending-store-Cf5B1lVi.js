import { r as pe, d as Pe, w as P, o as je, B as Je, b as w, e as _, u as a, t as C, m as R, k as J, T as Ve, z as se, F as Z, l as he, n as K, f as h, p as B, y as Re, j as Ie, D as We, x as I, g as F, L as He } from "./vendor-vue-F3c1IavX.js";
import { A as Ze } from "./AppWindowFrame-DgO3d0eX.js";
/* empty css                                                                             */
import { j as qe, k as Qe, G as et } from "./api-client-CwOtWpkb.js";
import { u as tt } from "./drawer-store-Jz2HES9y.js";
import { _ as Be, t as S } from "./_plugin-vue_export-helper-BHnenOGm.js";
import { L as ae } from "./LauncherTileContent-CBVIe2K1.js";
import { s as v, a as W, h as E, k as le, R as ot, r as nt, i as rt, n as A, d as H, j as it, l as ce } from "./github.service-Dkf5mQVW.js";
import { a as st } from "./repo-detail-store-Co8GZGZ2.js";
import { b as Me } from "./app-dialog.store-fdluTGnX.js";
import { R as at } from "./read-session-Cw0S4rkX.js";
const lt = 5, ct = 180;
function ut(t, c, s) {
  const d = c - t.left, p = s - t.top;
  return d > t.width * 0.25 && d < t.width * 0.75 && p > t.height * 0.25 && p < t.height * 0.75;
}
function dt(t, c, s) {
  return Math.hypot(c - (t.left + t.width / 2), s - (t.top + t.height / 2)) <= Math.max(t.width, t.height) * 0.55;
}
const ue = pe({
  isOpen: !1,
  repository: null
}), lo = {
  open(t) {
    ue.repository = t, ue.isOpen = !0;
  },
  close() {
    ue.isOpen = !1;
  }
};
function V(t) {
  return {
    id: t.full_name,
    title: t.name,
    url: t.html_url || `https://github.com/${t.full_name}`,
    customIcon: t.owner?.avatar_url || "assets/github-star.svg"
  };
}
function ft(t, c, s, d, p) {
  const u = p || "默认", i = c.filter((g) => (g.section || "默认") === u).map((g) => ({
    key: `list:${g.id}`,
    kind: "folder",
    title: g.name,
    list: g,
    repos: t.filter((b) => s.get(b.full_name.toLowerCase())?.includes(g.name))
  }));
  for (const g of t)
    s.get(g.full_name.toLowerCase())?.length || i.push({ key: `repo:${g.full_name.toLowerCase()}`, kind: "repo", title: g.name, repo: g });
  const y = new Map(d.map((g, b) => [g, b]));
  return i.sort((g, b) => (y.get(g.key) ?? d.length) - (y.get(b.key) ?? d.length));
}
function Oe(t, c, s) {
  const d = t.indexOf(c), p = t.indexOf(s);
  if (d < 0 || p < 0 || d === p) return [...t];
  const u = [...t];
  return u.splice(d, 1), u.splice(p, 0, c), u;
}
function ht(t) {
  return Array.isArray(t) ? [...new Set(t.filter((c) => typeof c == "string" && c.length <= 300 && /^(list|repo):.+/.test(c)))].slice(0, 2e3) : [];
}
const pt = {
  key: 0,
  class: "gh-shortcut-status",
  role: "status"
}, gt = ["data-gh-tile", "data-gh-list-drop", "onDragover", "onDrop"], vt = ["aria-label", "title", "onContextmenu", "onClick", "onPointerdown", "onKeydown"], mt = {
  key: 1,
  class: "gh-shortcut-help"
}, bt = ["disabled"], wt = ["data-gh-list-drop"], yt = { class: "gh-shortcut-help" }, kt = { class: "gh-folder-repo-grid" }, _t = ["title", "onContextmenu", "onClick", "onPointerdown"], xt = {
  key: 0,
  class: "gh-shortcut-help"
}, Ct = ["aria-label"], Tt = { class: "gh-shortcut-menu-title" }, Lt = ["disabled"], Dt = /* @__PURE__ */ Pe({
  __name: "GitHubFolders",
  props: {
    active: { type: Boolean, default: !0 }
  },
  emits: ["select"],
  setup(t, { emit: c }) {
    const s = t, d = c, p = I(null), u = I(""), r = I(""), i = I([]), y = I(""), g = I(null), b = F(() => g.value?.ownerKey === v.ownerKey ? v.repos.find((e) => e.full_name === g.value?.fullName) : void 0), ge = F(() => !!(b.value && v.repoListNames.get(b.value.full_name.toLowerCase())?.length));
    function x() {
      g.value = null;
    }
    const { menuRef: Fe, style: Ke } = tt({
      visible: () => s.active && !!b.value,
      anchor: () => g.value || { x: 0, y: 0 },
      dismiss: x
    });
    function ve(e, o) {
      e.preventDefault(), e.stopPropagation(), s.active && (T(), g.value = { fullName: o.full_name, ownerKey: v.ownerKey, x: e.clientX, y: e.clientY });
    }
    function ze() {
      const e = b.value;
      !e || !ge.value || E.busy || !s.active || (x(), ee(e.full_name, "未分类"));
    }
    function Ne() {
      const e = b.value;
      x(), e && Q(e);
    }
    let z = 0, N = 0, me = Promise.resolve();
    const O = F(() => ft(v.repos, v.lists, v.repoListNames, i.value, v.activeSection)), L = F(() => O.value.find((e) => e.kind === "folder" && e.list.id === u.value)), q = F(() => L.value?.kind === "folder" ? L.value.repos : []);
    function be(e) {
      return e.kind === "folder" ? { title: e.title, preview: e.repos.slice(0, 4).map(V), count: Math.max(e.repos.length, e.list.totalCount) } : void 0;
    }
    const Y = () => v.ownerKey ? `ghSidebarTileOrderV1:${v.ownerKey}:${v.activeSection || "default"}` : "";
    function we() {
      ++z;
      const e = Y(), o = [...i.value];
      e && (me = me.catch(() => {
      }).then(async () => {
        try {
          typeof chrome < "u" && chrome.storage?.local ? await chrome.storage.local.set({ [e]: o }) : localStorage.setItem(e, JSON.stringify(o)), e === Y() && (y.value = "");
        } catch {
          e === Y() && (y.value = "顺序暂未保存，本页仍可使用。");
        }
      }));
    }
    function Q(e) {
      !s.active || Date.now() < X || (x(), u.value = "", d("select"), st.open(e.full_name, void 0, e));
    }
    function Ye(e) {
      if (!(!s.active || Date.now() < X)) {
        if (e.kind === "repo") {
          Q(e.repo);
          return;
        }
        x(), u.value = u.value === e.list.id ? "" : e.list.id, le.select(e.title), d("select");
      }
    }
    function U(e) {
      return s.active && !E.busy && rt.folders.some((o) => o.title === e && (o.kind === "custom" || o.kind === "uncategorized"));
    }
    function ee(e, o) {
      U(o) && v.repos.some((n) => n.full_name.toLowerCase() === e.toLowerCase()) && le.dropRepository(e, o);
    }
    function ye(e, o) {
      !U(o) || !Array.from(e.dataTransfer?.types || []).includes(ot) || (e.preventDefault(), e.stopPropagation(), e.dataTransfer && (e.dataTransfer.dropEffect = "move"), r.value = o);
    }
    function ke(e, o) {
      r.value = "";
      const n = nt(e.dataTransfer);
      !n || !U(o) || (e.preventDefault(), e.stopPropagation(), ee(n, o));
    }
    function _e(e) {
      const o = e.currentTarget;
      o instanceof Node && e.relatedTarget instanceof Node && o.contains(e.relatedTarget) || (r.value = "");
    }
    const l = pe({ visible: !1, x: 0, y: 0, offsetX: 0, offsetY: 0, tile: null });
    let k = null, X = 0, te = 0, oe = "", ne, re = null;
    function xe() {
      re?.classList.remove("gh-sidebar-pointer-drop"), re = null;
    }
    function Ce(e, o) {
      if (e.button !== 0 || !s.active || E.busy) return;
      T(), x();
      const n = e.currentTarget.getBoundingClientRect();
      k = { pointer: e.pointerId, x: e.clientX, y: e.clientY, owner: v.ownerKey, tile: o, original: [...i.value] }, l.x = e.clientX, l.y = e.clientY, l.offsetX = e.clientX - n.left, l.offsetY = e.clientY - n.top, l.tile = o, window.addEventListener("pointermove", Te, { passive: !1 }), window.addEventListener("pointerup", Le), window.addEventListener("pointercancel", T);
    }
    function Ue(e, o) {
      Ce(e, { key: `repo:${o.full_name.toLowerCase()}`, kind: "repo", title: o.name, repo: o });
    }
    function ie() {
      if (xe(), r.value = "", !k || !l.visible) return;
      const e = document.elementFromPoint(l.x, l.y), o = e?.closest("[data-gh-list-drop]"), n = o?.dataset.ghListDrop;
      if (k.tile.kind === "repo" && n && U(n) && o && (!o.hasAttribute("data-gh-tile") || ut(o.getBoundingClientRect(), l.x, l.y))) {
        r.value = n, re = o, o.classList.add("gh-sidebar-pointer-drop");
        return;
      }
      const f = e?.closest("[data-gh-tile]"), D = f?.dataset.ghTile;
      if (!D || !f || D === k.tile.key || !dt(f.getBoundingClientRect(), l.x, l.y) || D === oe || Date.now() - te < ct) return;
      const $ = O.value.map((G) => G.key);
      $.includes(k.tile.key) && (i.value = Oe($, k.tile.key, D), oe = D, te = Date.now());
    }
    function Te(e) {
      !k || e.pointerId !== k.pointer || (l.x = e.clientX, l.y = e.clientY, !(!l.visible && Math.hypot(e.clientX - k.x, e.clientY - k.y) < lt) && (e.preventDefault(), l.visible || (++z, l.visible = !0, ne = setInterval(() => {
        const n = document.elementFromPoint(l.x, l.y)?.closest(".gh-bili-folder-list, .gh-shortcut-window-content");
        if (n) {
          const f = n.getBoundingClientRect();
          l.y < f.top + 36 ? n.scrollTop -= 12 : l.y > f.bottom - 36 && (n.scrollTop += 12);
        }
        ie();
      }, 32)), ie()));
    }
    function Le(e) {
      if (!k || e.pointerId !== k.pointer) return;
      l.visible && (l.x = e.clientX, l.y = e.clientY, ie());
      const o = k, n = l.visible, f = r.value;
      if (n) {
        e.preventDefault(), X = Date.now() + 300, o.owner === v.ownerKey && f && o.tile.kind === "repo" && ee(o.tile.repo.full_name, f);
        const D = o.original.length !== i.value.length || o.original.some(($, G) => i.value[G] !== $);
        o.owner === v.ownerKey && !f && D && we();
      }
      f && (i.value = o.original), De();
    }
    function De() {
      xe(), clearInterval(ne), ne = void 0, window.removeEventListener("pointermove", Te), window.removeEventListener("pointerup", Le), window.removeEventListener("pointercancel", T), l.visible = !1, l.tile = null, k = null, r.value = "", oe = "", te = 0;
    }
    function T() {
      k && (i.value = k.original, l.visible && (X = Date.now() + 300)), De();
    }
    function Xe(e, o) {
      if (!e.altKey || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
      e.preventDefault();
      const n = O.value.map((G) => G.key), f = n.indexOf(o.key), D = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" ? -2 : 2, $ = n[f + D];
      $ && (i.value = Oe(n, o.key, $), we());
    }
    function Se(e) {
      const o = e.target;
      !k && !p.value?.contains(o) && !o?.closest("#gh-list-shortcut-window, .gh-shortcut-context-menu") && (u.value = "");
    }
    function $e(e) {
      e.key === "Escape" && (T(), x(), u.value = "");
    }
    function Ee() {
      document.hidden && (T(), x(), u.value = "");
    }
    function j() {
      r.value = "";
    }
    P(() => [v.ownerKey, v.activeSection], async () => {
      const e = ++N;
      T(), x(), u.value = "", i.value = [], y.value = "";
      const o = Y(), n = ++z;
      if (o)
        try {
          const f = typeof chrome < "u" && chrome.storage?.local ? (await chrome.storage.local.get(o))[o] : JSON.parse(localStorage.getItem(o) || "[]");
          e === N && n === z && (i.value = ht(f));
        } catch {
          e === N && (y.value = "图标顺序读取失败，可继续操作。");
        }
    }, { immediate: !0 });
    const Ae = /* @__PURE__ */ new Set();
    return P(() => [s.active, v.ownerKey, v.loading], ([e, o, n]) => {
      !e || !o || n || Ae.has(o) || (Ae.add(o), W.ensureAllStarsLoaded());
    }, { immediate: !0 }), P(() => s.active, (e) => {
      e || (T(), x(), u.value = "");
    }), P(() => L.value, (e) => {
      e || (u.value = "");
    }), P(b, (e) => {
      e || x();
    }), je(() => {
      window.addEventListener("pointerdown", Se), window.addEventListener("keydown", $e), window.addEventListener("blur", T), window.addEventListener("dragend", j), window.addEventListener("drop", j), document.addEventListener("visibilitychange", Ee);
    }), Je(() => {
      ++N, T(), window.removeEventListener("pointerdown", Se), window.removeEventListener("keydown", $e), window.removeEventListener("blur", T), window.removeEventListener("dragend", j), window.removeEventListener("drop", j), document.removeEventListener("visibilitychange", Ee);
    }), (e, o) => (w(), _("div", {
      ref_key: "root",
      ref: p,
      class: "gh-shortcut-sidebar"
    }, [
      a(E).message || y.value ? (w(), _("p", pt, C(a(E).message || y.value), 1)) : R("", !0),
      J(Ve, {
        name: "gh-shortcut",
        tag: "div",
        class: "gh-shortcut-grid"
      }, {
        default: se(() => [
          (w(!0), _(Z, null, he(O.value, (n) => (w(), _("div", {
            key: n.key,
            class: K(["gh-shortcut-cell", { "is-dragging": l.visible && l.tile?.key === n.key, "drop-into": n.kind === "folder" && r.value === n.title }]),
            "data-gh-tile": n.key,
            "data-gh-list-drop": n.kind === "folder" ? n.title : void 0,
            onDragover: (f) => n.kind === "folder" && ye(f, n.title),
            onDragleave: _e,
            onDrop: (f) => n.kind === "folder" && ke(f, n.title)
          }, [
            h("button", {
              type: "button",
              class: "gh-shortcut-tile",
              "aria-label": n.kind === "folder" ? `打开本地分组 ${n.title}` : `查看仓库 ${n.repo.full_name}`,
              title: n.kind === "folder" ? `${n.title}（拖入将加入本地分组，保留其他归属）` : n.repo.full_name,
              onContextmenu: (f) => n.kind === "repo" && ve(f, n.repo),
              onClick: (f) => Ye(n),
              onPointerdown: (f) => Ce(f, n),
              onDragstart: o[0] || (o[0] = B(() => {
              }, ["prevent"])),
              onKeydown: (f) => Xe(f, n)
            }, [
              J(ae, {
                link: n.kind === "repo" ? a(V)(n.repo) : void 0,
                folder: be(n)
              }, null, 8, ["link", "folder"])
            ], 40, vt)
          ], 42, gt))), 128))
        ]),
        _: 1
      }),
      O.value.length ? R("", !0) : (w(), _("p", mt, C(a(v).loading ? "正在读取仓库与列表…" : "暂无本地分组或未分类仓库"), 1)),
      (w(), Re(We, { to: "body" }, [
        L.value && t.active ? (w(), Re(a(Ze), {
          key: 0,
          id: "gh-list-shortcut-window",
          "window-id": "gh-list-shortcut",
          title: L.value.title,
          icon: "📁",
          "default-width": 420,
          "default-height": 420,
          "min-width": 300,
          "min-height": 260,
          "show-minimize": !1,
          "show-maximize": !1,
          "custom-class": "gh-shortcut-folder-window",
          "custom-style": { background: "var(--panel)" },
          onClose: o[5] || (o[5] = (n) => {
            u.value = "", x();
          })
        }, {
          "header-actions": se(() => [
            h("button", {
              type: "button",
              class: "gh-folder-delete-action",
              disabled: a(E).busy,
              title: "删除本地分组（不会取消 Star）",
              onClick: o[1] || (o[1] = (n) => a(le).delete(L.value.title))
            }, "删除分组", 8, bt)
          ]),
          default: se(() => [
            h("div", {
              class: K(["gh-shortcut-window-content", { "drop-into": r.value === L.value.title }]),
              "data-gh-list-drop": L.value.title,
              onDragover: o[3] || (o[3] = (n) => ye(n, L.value.title)),
              onDragleave: _e,
              onDrop: o[4] || (o[4] = (n) => ke(n, L.value.title))
            }, [
              h("p", yt, C(q.value.length) + " 个已加载仓库 · 可拖到其他文件夹以加入本地分组", 1),
              h("div", kt, [
                (w(!0), _(Z, null, he(q.value, (n) => (w(), _("div", {
                  key: n.full_name,
                  class: "gh-folder-repo-cell"
                }, [
                  h("button", {
                    type: "button",
                    class: "gh-shortcut-tile",
                    title: n.full_name,
                    onContextmenu: (f) => ve(f, n),
                    onClick: (f) => Q(n),
                    onPointerdown: (f) => Ue(f, n),
                    onDragstart: o[2] || (o[2] = B(() => {
                    }, ["prevent"]))
                  }, [
                    J(ae, {
                      link: a(V)(n)
                    }, null, 8, ["link"])
                  ], 40, _t)
                ]))), 128))
              ]),
              q.value.length ? R("", !0) : (w(), _("p", xt, C(a(v).loading ? "正在读取…" : "空文件夹，可拖入仓库"), 1))
            ], 42, wt)
          ]),
          _: 1
        }, 8, ["title"])) : R("", !0),
        b.value && t.active ? (w(), _("div", {
          key: 1,
          ref_key: "menuRef",
          ref: Fe,
          class: "gh-shortcut-context-menu",
          style: Ie(a(Ke)),
          role: "menu",
          "aria-label": b.value.full_name + " 操作",
          onPointerdown: o[6] || (o[6] = B(() => {
          }, ["stop"])),
          onClick: o[7] || (o[7] = B(() => {
          }, ["stop"])),
          onContextmenu: o[8] || (o[8] = B(() => {
          }, ["prevent"]))
        }, [
          h("div", Tt, C(b.value.full_name), 1),
          h("button", {
            type: "button",
            role: "menuitem",
            onClick: Ne
          }, "查看仓库详情"),
          h("button", {
            type: "button",
            role: "menuitem",
            disabled: a(E).busy || !ge.value,
            title: "从所有本地分组移出，保留 GitHub 收藏",
            onClick: ze
          }, "移到未分组", 8, Lt)
        ], 44, Ct)) : R("", !0),
        l.visible && l.tile ? (w(), _("div", {
          key: 2,
          class: "gh-shortcut-ghost gh-shortcut-tile",
          style: Ie({ left: `${l.x - l.offsetX}px`, top: `${l.y - l.offsetY}px` })
        }, [
          J(ae, {
            link: l.tile.kind === "repo" ? a(V)(l.tile.repo) : void 0,
            folder: be(l.tile)
          }, null, 8, ["link", "folder"])
        ], 4)) : R("", !0)
      ]))
    ], 512));
  }
}), co = /* @__PURE__ */ Be(Dt, [["__scopeId", "data-v-9b591454"]]), St = { class: "gh-hero-left" }, $t = {
  id: "gh-hero-cover",
  class: "gh-bili-cover"
}, Et = { key: 0 }, At = { key: 1 }, Rt = {
  key: 2,
  class: "fo-folder-icon"
}, It = { class: "gh-bili-heading" }, Ht = { class: "gh-hero-title-row" }, Mt = ["title"], Ot = {
  class: "gh-hero-sections-tabs",
  role: "tablist",
  "aria-label": "收藏大分组标签"
}, Gt = ["title", "onClick", "onContextmenu"], Pt = ["role", "aria-live"], Bt = ["title"], Ft = ["title", "aria-label"], Kt = { id: "gh-hero-desc" }, zt = { class: "gh-hero-search-area" }, Nt = { class: "gh-bili-actions" }, Yt = ["title"], Ut = { class: "gh-batch-btn-text" }, Xt = ["title"], jt = ["title"], Jt = /* @__PURE__ */ Pe({
  __name: "GitHubHero",
  emits: ["open-ai-settings", "open-guide"],
  setup(t, { emit: c }) {
    const s = c;
    async function d() {
      let u;
      try {
        u = await Me.prompt({
          title: "新建分组标签",
          message: "创建一个新的顶层分组标签（类似常用网站的分区）：",
          placeholder: "分组名称（如：工作区、AI、工具）…"
        });
      } catch {
        return;
      }
      const r = u?.trim();
      r && await W.createSection(r);
    }
    async function p(u, r) {
      if (u.preventDefault(), u.stopPropagation(), r === "默认" && v.sections.length === 1) return;
      await Me.confirm({
        title: "删除分组标签",
        message: `确定删除分组标签「${r}」吗？里面的文件夹会自动合并至默认分组，仓库不会丢失。`,
        danger: !0
      }) && await W.deleteSection(r);
    }
    return (u, r) => (w(), _(Z, null, [
      h("div", St, [
        h("div", $t, [
          a(A).kind === "all" ? (w(), _("span", Et, "⭐")) : a(A).kind === "uncategorized" ? (w(), _("span", At, "📄")) : (w(), _("i", Rt))
        ]),
        h("div", It, [
          h("div", Ht, [
            h("h3", {
              id: "gh-hero-title",
              title: a(A).title
            }, C(a(A).title), 9, Mt),
            h("div", Ot, [
              (w(!0), _(Z, null, he(a(v).sections, (i) => (w(), _("button", {
                key: i,
                type: "button",
                class: K(["gh-section-tab", { active: i === a(v).activeSection }]),
                title: `切换到分组「${i}」；右键可删除此标签`,
                onClick: (y) => a(W).switchSection(i),
                onContextmenu: (y) => p(y, i)
              }, C(i), 43, Gt))), 128)),
              h("button", {
                type: "button",
                class: "gh-section-add-btn",
                title: "添加新分组标签",
                "aria-label": "添加新分组标签",
                onClick: d
              }, " ＋ ")
            ]),
            a(H).actionText ? (w(), _("div", {
              key: 0,
              class: K(["gh-hero-inline-status", { "is-error": a(H).actionError }]),
              role: a(H).actionError ? "alert" : "status",
              "aria-live": a(H).actionError ? "assertive" : "polite",
              "aria-atomic": "true"
            }, [
              h("span", {
                class: "gh-hero-status-text",
                title: a(H).actionText
              }, C(a(H).actionText), 9, Bt),
              h("button", {
                type: "button",
                title: a(S)("github.hero.closeTip"),
                "aria-label": a(S)("github.hero.closeTip"),
                onClick: r[0] || (r[0] = (i) => a(it).update({ actionText: "", actionError: !1 }))
              }, "×", 8, Ft)
            ], 10, Pt)) : R("", !0)
          ]),
          h("p", Kt, C(a(A).description), 1)
        ])
      ]),
      h("div", zt, [
        He(u.$slots, "search", {}, void 0, !0)
      ]),
      h("div", Nt, [
        He(u.$slots, "actions-prefix", {}, void 0, !0),
        h("button", {
          type: "button",
          class: "gh-hero-btn gh-github-help-btn",
          title: "GitHub 使用手册",
          "aria-label": "打开 GitHub 使用手册",
          onClick: r[1] || (r[1] = (i) => s("open-guide"))
        }, "?"),
        h("button", {
          id: "gh-batch-toggle-btn",
          type: "button",
          class: K(["gh-hero-btn gh-batch-toggle-btn", { active: a(A).batchMode }]),
          title: a(S)("github.hero.batchToggle"),
          onClick: r[2] || (r[2] = (i) => a(ce).toggleBatch())
        }, [
          r[5] || (r[5] = h("span", { class: "gh-batch-btn-icon" }, "☑", -1)),
          h("span", Ut, C(a(A).batchMode ? a(S)("github.hero.batchBack") : a(S)("github.hero.batch")), 1)
        ], 10, Yt),
        h("button", {
          id: "gh-refresh-btn",
          type: "button",
          class: "gh-hero-btn",
          title: a(S)("github.hero.refreshTitle"),
          onClick: r[3] || (r[3] = (i) => a(ce).refresh())
        }, C(a(S)("github.hero.refresh")), 9, Xt),
        h("button", {
          id: "gh-hero-add-folder-btn",
          type: "button",
          class: "gh-hero-btn primary",
          title: a(S)("github.hero.addFolderTitle"),
          onClick: r[4] || (r[4] = (i) => a(ce).createFolder())
        }, C(a(S)("github.hero.addFolder")), 9, jt)
      ])
    ], 64));
  }
}), uo = /* @__PURE__ */ Be(Jt, [["__scopeId", "data-v-45340fb2"]]), m = pe({
  currentTab: "stars",
  rangeText: "近 7 天",
  sinceDays: 7,
  repos: [],
  isLoading: !1,
  errorMessage: "",
  sourceText: "",
  fetchedAt: 0,
  hasLoaded: !1
}), de = /* @__PURE__ */ new Set();
let M;
const fe = new at();
async function Vt(t, c) {
  if (c.throwIfAborted(), new URL(t).origin !== "https://ghapi.h11.dev") throw new Error("Unexpected public source");
  const s = new AbortController(), d = () => s.abort();
  c.addEventListener("abort", d, { once: !0 });
  const p = setTimeout(d, 15e3);
  try {
    const u = await fetch(t, {
      signal: s.signal,
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      headers: { Accept: "application/json" }
    });
    if (!u.ok)
      throw u.body?.cancel().catch(() => {
      }), new Error("Source unavailable");
    if (!u.body) throw new Error("Empty public source");
    const r = u.body.getReader(), i = new TextDecoder("utf-8", { fatal: !0 });
    let y = 0, g = "";
    try {
      for (; ; ) {
        s.signal.throwIfAborted();
        const b = await r.read();
        if (b.done) break;
        if (y += b.value.byteLength, y > 2 * 1024 * 1024) throw new Error("Public source exceeds limit");
        g += i.decode(b.value, { stream: !0 });
      }
      return s.signal.throwIfAborted(), JSON.parse(g + i.decode());
    } finally {
      r.cancel().catch(() => {
      }), r.releaseLock();
    }
  } finally {
    clearTimeout(p), c.removeEventListener("abort", d);
  }
}
function Ge(t, c) {
  const s = t?.name || t?.repository, d = c ? t?.full_name || (typeof s == "string" && s.includes("/") ? s : t?.author && s ? `${t.author}/${s}` : "") : t?.full_name;
  if (typeof d != "string" || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(d) || d.split("/").some((i) => i === "." || i === "..")) throw new Error("Invalid repository");
  const [p, u] = d.split("/"), r = (i) => typeof i == "number" && Number.isFinite(i) && i >= 0 ? i : void 0;
  return {
    name: u,
    full_name: d,
    owner: { login: p },
    description: typeof t.description == "string" ? t.description : "",
    language: typeof t.language == "string" ? t.language : "",
    stargazers_count: r(c ? t.stars ?? t.stargazers_count : t.stargazers_count),
    forks_count: r(c ? t.forks ?? t.forks_count : t.forks_count),
    html_url: `https://github.com/${encodeURIComponent(p)}/${encodeURIComponent(u)}`
  };
}
async function Wt(t, c) {
  const s = new Date(Date.now() - t * 864e5).toISOString().slice(0, 10);
  let d = "";
  try {
    const r = await qe(c), { data: i } = await Qe(`/search/repositories?q=${encodeURIComponent(`is:public created:>${s}`)}&sort=stars&order=desc&per_page=30`, { headers: r, signal: c, maxBytes: 2 * 1024 * 1024 });
    if (c.throwIfAborted(), !Array.isArray(i?.items)) throw new Error("Invalid search response");
    return {
      repos: i.items.slice(0, 30).map((y) => Ge(y, !1)),
      sourceText: `GitHub Search：UTC 日期 ${s} 之后新建的仓库，按累计 Star 排序；不是官方 Trending 榜。${i.incomplete_results ? " API 标记为不完整结果。" : ""}`
    };
  } catch (r) {
    c.throwIfAborted(), d = r instanceof et ? r.message : "主源响应格式无效。";
  }
  const p = t === 1 ? "daily" : t === 7 ? "weekly" : "monthly", u = await Vt(`https://ghapi.h11.dev/repositories?since=${p}`, c);
  if (c.throwIfAborted(), !Array.isArray(u)) throw new Error("Invalid fallback response");
  return {
    repos: u.slice(0, 30).map((r) => Ge(r, !0)),
    sourceText: `GitHub Search 不可用：${d} 改用第三方 ghapi.h11.dev 的 ${p} 趋势快照（不发送账号凭据）；口径与新建仓库搜索不同，源更新时间未提供。`
  };
}
const fo = {
  get state() {
    return m;
  },
  // View attachment permits starting reads; detaching does not cancel an
  // already requested read. Range changes still replace the old session.
  attachView(t) {
    return M = t, !t.aborted && !m.hasLoaded && !fe.pending && this.refresh(), () => {
      M === t && (M = void 0);
    };
  },
  switchTab(t) {
    m.currentTab = t, this.dispatch("switch-tab", t);
  },
  async switchRange(t, c) {
    !M || M.aborted || ![1, 7, 30].includes(t) || t === m.sinceDays || (fe.cancel(), Object.assign(m, {
      sinceDays: t,
      rangeText: `近 ${t} 天`,
      repos: [],
      sourceText: "",
      fetchedAt: 0,
      hasLoaded: !1,
      errorMessage: "",
      isLoading: !1
    }), this.dispatch("switch-range", { days: t, text: m.rangeText }), await this.refresh());
  },
  async refresh() {
    const t = M;
    if (!t || t.aborted || m.isLoading) return;
    const c = m.sinceDays, s = fe.begin({
      timeoutMs: 45e3,
      isCurrent: () => m.sinceDays === c,
      onStop: (p) => {
        m.isLoading = !1, p === "timeout" && (m.errorMessage = "数据源读取超过整体45秒上限，请手动刷新；没有继续请求备用源。");
      }
    }), d = s.current;
    if (d()) {
      m.isLoading = !0, m.errorMessage = "";
      try {
        const p = await s.wait(() => Wt(c, s.signal));
        if (!d()) return;
        m.repos = p.repos, m.sourceText = p.sourceText, m.fetchedAt = Date.now(), m.hasLoaded = !0;
      } catch {
        d() && (m.errorMessage = m.hasLoaded ? "刷新失败，保留同一时间范围的上次读取结果；请检查网络或额度后手动刷新。" : "数据源读取失败或超时；未使用内置样例，请稍后手动刷新。");
      } finally {
        s.finish() && (m.isLoading = !1, this.dispatch("refresh"));
      }
    }
  },
  selectRepo(t) {
    this.dispatch("select-repo", t);
  },
  onAction(t) {
    return de.add(t), () => {
      de.delete(t);
    };
  },
  dispatch(t, c) {
    for (const s of de)
      try {
        s(t, c);
      } catch {
      }
  }
};
export {
  co as G,
  lt as T,
  dt as a,
  ct as b,
  lo as c,
  uo as d,
  fo as e,
  m as f,
  ue as g,
  ut as i
};
