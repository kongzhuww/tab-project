import { d as E, s as M, e as o, f as r, i as t, h as u, t as l, u as n, j as b, p as T, v as V, l as k, F as P, k as A, m as K, x as I, r as S } from "./vendor-vue-DOKIb4WN.js";
import { A as C } from "./AppIcon-CffZG8Sg.js";
import { b as i, P as h } from "./api-client-BN2purJU.js";
import { t as d, _ as G } from "./_plugin-vue_export-helper-ChBdJx0p.js";
const q = {
  key: 0,
  class: "pm-toolbar"
}, H = { class: "pm-kind-tabs" }, O = { class: "pm-toolbar-right" }, Q = { class: "pm-enabled-summary" }, J = { class: "pm-search-box" }, R = {
  key: 1,
  role: "status",
  class: "pm-operation-error"
}, W = {
  key: 2,
  role: "alert",
  class: "pm-operation-error"
}, X = { class: "pm-body" }, Y = {
  key: 0,
  class: "pm-empty"
}, Z = {
  key: 1,
  class: "pm-grid"
}, ee = { class: "pm-card-top" }, te = { class: "pm-card-icon-box" }, se = ["src", "alt", "onError"], ae = {
  key: 1,
  class: "pm-card-icon-emoji"
}, le = { class: "pm-card-title-col" }, ne = { class: "pm-card-name-row" }, oe = { class: "pm-card-title" }, re = { class: "pm-card-version" }, de = { class: "pm-card-meta-row" }, ie = {
  key: 0,
  class: "pm-card-dev-badge"
}, ce = { class: "pm-card-cat-badge" }, ue = { class: "pm-card-author" }, pe = { class: "pm-card-desc" }, me = {
  key: 0,
  class: "pm-core-tip"
}, ke = { class: "pm-card-tags" }, ve = { class: "pm-card-footer" }, he = { class: "pm-footer-right" }, _e = ["href"], fe = ["aria-checked", "aria-label", "disabled", "onClick"], ye = /* @__PURE__ */ E({
  __name: "PluginMarketPanel",
  props: {
    embedded: { type: Boolean, default: !1 }
  },
  setup(_) {
    const f = _, m = i.state, w = M(f.embedded ? "all" : m.kindFilter), y = M(""), p = I({
      get: () => f.embedded ? w.value : m.kindFilter,
      set: (s) => {
        f.embedded ? w.value = s : s !== "all" && i.setKindFilter(s);
      }
    }), v = I(() => ({
      all: h.length,
      plugin: h.filter((s) => (s.kind || "module") === "plugin").length,
      module: h.filter((s) => (s.kind || "module") === "module").length,
      enabled: h.filter((s) => i.isInstalled(s.id)).length
    })), $ = I(() => {
      const s = p.value, a = y.value.trim().toLowerCase();
      return h.filter((e) => s !== "all" && (e.kind || "module") !== s ? !1 : a ? [
        g(e.id, e.title),
        B(e.id, e.desc),
        N(e.id, e.categoryLabel),
        ...L(e.id, e.tags)
      ].join(" ").toLowerCase().includes(a) : !0);
    });
    function D(s) {
      i.install(s);
    }
    function F(s) {
      i.uninstall(s);
    }
    const x = S({});
    function U(s) {
      x[s] = !0;
    }
    function g(s, a) {
      const e = `market.item.${s}.title`;
      try {
        return d(e);
      } catch {
        return a;
      }
    }
    function N(s, a) {
      const e = `market.item.${s}.category`;
      try {
        return d(e);
      } catch {
        return a;
      }
    }
    function j(s, a) {
      const e = `market.item.${s}.author`;
      try {
        return d(e);
      } catch {
        return a;
      }
    }
    function B(s, a) {
      const e = `market.item.${s}.desc`;
      try {
        return d(e);
      } catch {
        return a;
      }
    }
    function z(s, a) {
      if (!a) return;
      const e = `market.item.${s}.devNotice`;
      try {
        return d(e);
      } catch {
        return a;
      }
    }
    function L(s, a) {
      const e = `market.item.${s}.tags`;
      try {
        const c = d(e);
        return typeof c == "string" && c.includes(",") ? c.split(",") : a;
      } catch {
        return a;
      }
    }
    return (s, a) => (o(), r("div", {
      class: u(["pm-panel", { "is-embedded": _.embedded }])
    }, [
      _.embedded ? (o(), r("div", q, [
        t("div", H, [
          t("button", {
            type: "button",
            class: u(["pm-kind-tab", { active: p.value === "all" }]),
            onClick: a[0] || (a[0] = (e) => p.value = "all")
          }, [
            t("span", null, l(n(d)("market.tab.all")), 1),
            t("small", null, l(v.value.all), 1)
          ], 2),
          t("button", {
            type: "button",
            class: u(["pm-kind-tab", { active: p.value === "plugin" }]),
            onClick: a[1] || (a[1] = (e) => p.value = "plugin")
          }, [
            t("span", null, l(n(d)("market.tab.plugins")), 1),
            t("small", null, l(v.value.plugin), 1)
          ], 2),
          t("button", {
            type: "button",
            class: u(["pm-kind-tab", { active: p.value === "module" }]),
            onClick: a[2] || (a[2] = (e) => p.value = "module")
          }, [
            t("span", null, l(n(d)("market.tab.modules")), 1),
            t("small", null, l(v.value.module), 1)
          ], 2)
        ]),
        t("div", O, [
          t("span", Q, l(v.value.enabled) + " / " + l(v.value.all) + " 已启用", 1),
          t("label", J, [
            b(C, {
              name: "search",
              size: 13
            }),
            T(t("input", {
              "onUpdate:modelValue": a[3] || (a[3] = (e) => y.value = e),
              type: "search",
              placeholder: "筛选插件或模块…",
              "aria-label": "筛选插件或模块"
            }, null, 512), [
              [V, y.value]
            ])
          ])
        ])
      ])) : k("", !0),
      n(m).isSaving ? (o(), r("p", R, "正在保存入口设置…")) : k("", !0),
      n(m).errorMessage ? (o(), r("p", W, l(n(m).errorMessage), 1)) : k("", !0),
      t("div", X, [
        $.value.length === 0 ? (o(), r("div", Y, [
          b(C, {
            name: "search",
            size: 30,
            class: "pm-empty-icon"
          }),
          t("p", null, l(n(d)("market.empty")), 1),
          t("small", null, l(n(d)("market.emptyHint")), 1)
        ])) : (o(), r("div", Z, [
          (o(!0), r(P, null, A($.value, (e) => (o(), r("article", {
            key: e.id,
            class: u(["pm-card", { "is-installed": n(i).isInstalled(e.id) }])
          }, [
            t("div", ee, [
              t("div", te, [
                e.icon && !x[e.id] ? (o(), r("img", {
                  key: 0,
                  src: e.icon,
                  alt: g(e.id, e.title),
                  class: "pm-card-icon-img",
                  onError: (c) => U(e.id)
                }, null, 40, se)) : (o(), r("span", ae, l(e.emoji || "📦"), 1))
              ]),
              t("div", le, [
                t("div", ne, [
                  t("h3", oe, l(g(e.id, e.title)), 1),
                  t("span", re, l(e.version), 1)
                ]),
                t("div", de, [
                  t("span", {
                    class: u(["pm-card-kind-badge", e.kind || "module"])
                  }, l(e.kind === "plugin" ? n(d)("market.pluginBadge") : n(d)("market.moduleBadge")), 3),
                  e.isDev ? (o(), r("span", ie, l(n(d)("market.experimentalBadge")), 1)) : k("", !0),
                  t("span", ce, l(N(e.id, e.categoryLabel)), 1),
                  t("span", ue, "by " + l(j(e.id, e.author)), 1)
                ])
              ])
            ]),
            t("p", pe, l(B(e.id, e.desc)), 1),
            e.devNotice ? (o(), r("p", me, l(z(e.id, e.devNotice)), 1)) : k("", !0),
            t("div", ke, [
              (o(!0), r(P, null, A(L(e.id, e.tags), (c) => (o(), r("span", {
                key: c,
                class: "pm-card-tag"
              }, " #" + l(c), 1))), 128))
            ]),
            t("footer", ve, [
              t("span", {
                class: u(["pm-installed-pill", { off: !n(i).isInstalled(e.id) }])
              }, l(n(i).isInstalled(e.id) ? "已开启" : "已关闭"), 3),
              t("div", he, [
                e.downloadUrl ? (o(), r("a", {
                  key: 0,
                  href: e.downloadUrl,
                  target: "_blank",
                  rel: "noreferrer",
                  class: "pm-card-download-link",
                  onClick: a[4] || (a[4] = K(() => {
                  }, ["stop"]))
                }, [
                  t("span", null, l(n(d)("market.runtime")), 1),
                  b(C, {
                    name: "external-link",
                    size: 11
                  })
                ], 8, _e)) : k("", !0),
                t("button", {
                  type: "button",
                  class: u(["pm-switch", { on: n(i).isInstalled(e.id) }]),
                  role: "switch",
                  "aria-checked": n(i).isInstalled(e.id),
                  "aria-label": `${e.title}开关`,
                  disabled: n(m).isSaving,
                  onClick: (c) => n(i).isInstalled(e.id) ? F(e.id) : D(e.id)
                }, [...a[5] || (a[5] = [
                  t("span", null, null, -1)
                ])], 10, fe)
              ])
            ])
          ], 2))), 128))
        ]))
      ])
    ], 2));
  }
}), we = /* @__PURE__ */ G(ye, [["__scopeId", "data-v-f6ab64ff"]]);
export {
  we as default
};
