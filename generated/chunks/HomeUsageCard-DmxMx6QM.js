import { A as ae } from "./AppIcon-CffZG8Sg.js";
import { g as le } from "./glass-surface-BAxKpsVS.js";
import { f as z } from "./token-hud-B_w3n06k.js";
import { d as re, b as ie, B as ce, e as c, f as u, i as t, j as ue, t as v, u as x, h as H, g as O, F as T, k as S, q as j, l as de, s as B, x as q } from "./vendor-vue-DOKIb4WN.js";
import { _ as ve } from "./_plugin-vue_export-helper-ChBdJx0p.js";
const Y = 26, P = [
  { tokens: 7607, zh: "《道德经》" },
  { tokens: 27557, zh: "《变形记》" },
  { tokens: 37248, zh: "《爱丽丝漫游奇境》" },
  { tokens: 51004, zh: "《绿野仙踪》" },
  { tokens: 65763, zh: "《了不起的盖茨比》" },
  { tokens: 73931, zh: "《安徒生童话》" },
  { tokens: 97886, zh: "《弗兰肯斯坦》" },
  { tokens: 115e3, zh: "《活着》" },
  { tokens: 136278, zh: "《一九八四》" },
  { tokens: 152659, zh: "《瓦尔登湖》" },
  { tokens: 171701, zh: "《傲慢与偏见》" },
  { tokens: 202e3, zh: "《三体》" },
  { tokens: 256179, zh: "《简·爱》" },
  { tokens: 285009, zh: "《罪与罚》" },
  { tokens: 336e3, zh: "《三体Ⅲ·死神永生》" },
  { tokens: 481659, zh: "《安娜·卡列尼娜》" },
  { tokens: 625e3, zh: "《魔戒》" },
  { tokens: 638009, zh: "《三国演义》" },
  { tokens: 783200, zh: "《西游记》" },
  { tokens: 903956, zh: "《红楼梦》" },
  { tokens: 958242, zh: "《水浒传》" },
  { tokens: 1409e3, zh: "《哈利·波特》全集" }
], Z = [
  "#b4403e",
  "#6e737b",
  "#8a6d1b",
  "#c95d24",
  "#2b6b64",
  "#4d6bfe",
  "#7c3aed",
  "#14b8a6"
];
function J(i) {
  return i < 10 ? `0${i}` : String(i);
}
function U(i) {
  const a = new Date(i);
  return `${a.getFullYear()}-${J(a.getMonth() + 1)}-${J(a.getDate())}`;
}
function me(i) {
  const [, a, f] = i.split("-");
  return !a || !f ? i : `${Number(a)}月${Number(f)}日`;
}
function he(i) {
  const a = (Math.floor(i) % 24 + 24) % 24, f = a % 12 === 0 ? 12 : a % 12;
  return `${a < 12 ? "上午" : "下午"} ${f} 点`;
}
function ge(i) {
  if (i <= 0) return "发送第一条消息，开始记录工作区 Token 用量轨迹。";
  let a = null;
  for (let _ = P.length - 1; _ >= 0; _--)
    if (i >= P[_].tokens) {
      a = P[_];
      break;
    }
  return a || (a = P[0]), `你的 Token 用量相当于 ${Math.max(1, Math.round(i / a.tokens)).toLocaleString("en-US")} 本${a.zh}。`;
}
function ke(i) {
  const a = i.nowMs ?? Date.now(), f = i.range === "7d" ? a - 7 * 864e5 : i.range === "30d" ? a - 30 * 864e5 : 0, p = /* @__PURE__ */ new Set(), _ = /* @__PURE__ */ new Set(), y = new Array(24).fill(0), b = /* @__PURE__ */ new Map(), M = /* @__PURE__ */ new Map(), d = /* @__PURE__ */ new Map();
  let N = 0, $ = 0;
  const L = (e, o, n, w, r, h) => {
    if (f > 0 && o < f) return;
    N++, $ += h, p.add(e);
    const m = U(o);
    _.add(m), y[new Date(o).getHours()] += 1;
    const D = b.get(m) || { tokens: 0, messages: 0 };
    D.tokens += h, D.messages += 1, b.set(m, D);
    const E = n || "未标注模型";
    let C = d.get(E);
    C || (C = { inputTokens: 0, outputTokens: 0, tokens: 0, messages: 0, sessions: /* @__PURE__ */ new Set() }, d.set(E, C)), C.inputTokens += w, C.outputTokens += r, C.tokens += h, C.messages += 1, C.sessions.add(e);
    let A = M.get(m);
    A || (A = /* @__PURE__ */ new Map(), M.set(m, A)), A.set(E, (A.get(E) || 0) + h);
  };
  for (const e of i.nativeConversations || []) {
    const o = e.model || e.agentId || "本机 Agent";
    for (const n of e.messages || []) {
      const w = n.createdAt || e.updatedAt || a, r = n.usage, h = r ? Number((r.input || 0) + (r.cacheRead || 0)) : n.role === "user" ? Math.max(0, Math.round((n.content?.length || 0) / 3)) : 0, m = r ? Number((r.output || 0) + (r.reasoning || 0)) : n.role === "assistant" ? Math.max(0, Math.round((n.content?.length || 0) / 3)) : 0, D = r ? Number(r.totalTokens || h + m) : h + m, E = n.modelLabel || o;
      L(`n:${e.id}`, w, E, h, m, D);
    }
  }
  for (const e of i.localConversations || []) {
    const o = e.model || "DeepSeek";
    for (const n of e.messages || []) {
      if (n.incomplete) continue;
      const w = n.createdAt || e.updatedAt || a, r = Math.max(0, Math.round(((n.content?.length || 0) + (n.reasoning?.length || 0)) / 3)), h = n.role === "user" ? r : 0, m = n.role === "assistant" ? r : 0;
      L(`d:${e.id}`, w, o, h, m, r);
    }
  }
  let k = -1, l = 0;
  for (let e = 0; e < 24; e++)
    y[e] > l && (l = y[e], k = e);
  const s = Math.max(
    1,
    ...Array.from(b.values()).map((e) => e.tokens > 0 ? e.tokens : e.messages * 500)
  ), g = new Date(a);
  g.setHours(0, 0, 0, 0);
  const Q = U(g.getTime()), X = g.getDay(), K = new Date(g);
  K.setDate(g.getDate() - X - (Y - 1) * 7);
  const I = [];
  for (let e = 0; e < Y * 7; e++) {
    const o = new Date(K);
    o.setDate(K.getDate() + e);
    const n = U(o.getTime()), w = n > Q, r = b.get(n), h = r ? r.tokens > 0 ? r.tokens : r.messages * 500 : 0;
    let m = 0;
    if (!w && h > 0) {
      const D = h / s * 100;
      D <= 8 ? m = 1 : D <= 28 ? m = 2 : D <= 52 ? m = 3 : D <= 76 ? m = 4 : m = 5;
    }
    I.push({
      date: n,
      tokens: r?.tokens || 0,
      messages: r?.messages || 0,
      level: m,
      future: w
    });
  }
  const ee = Array.from(d.entries()).map(([e, o]) => ({
    name: e,
    inputTokens: o.inputTokens,
    outputTokens: o.outputTokens,
    tokens: o.tokens,
    messages: o.messages,
    sessions: o.sessions.size
  })).sort((e, o) => o.tokens - e.tokens || o.messages - e.messages || e.name.localeCompare(o.name)), te = /* @__PURE__ */ new Map(), se = Math.max(1, $), F = ee.slice(0, 6).map((e, o) => {
    const n = Z[o % Z.length];
    return te.set(e.name, n), {
      ...e,
      sharePct: Math.round(e.tokens / se * 1e3) / 10,
      color: n
    };
  }), W = Array.from(b.keys()).sort();
  let G = 4;
  if (W.length > 0) {
    const e = (/* @__PURE__ */ new Date(`${W[0]}T00:00:00`)).getTime(), o = Math.ceil((g.getTime() - e) / 864e5) + 1;
    G = Math.max(4, Math.min(i.range === "7d" ? 7 : 14, o));
  }
  const V = [];
  for (let e = G - 1; e >= 0; e--) {
    const o = new Date(g);
    o.setDate(g.getDate() - e), V.push(U(o.getTime()));
  }
  const oe = V.map((e) => b.get(e)?.tokens || 0), R = Math.max(1, ...oe), ne = V.map((e) => {
    const o = M.get(e), n = b.get(e)?.tokens || 0, w = [];
    if (o)
      for (const r of F) {
        const h = o.get(r.name) || 0;
        h > 0 && w.push({
          model: r.name,
          color: r.color,
          heightPct: n > 0 ? h / n * 100 : 0,
          tokens: h
        });
      }
    return {
      date: e,
      label: me(e),
      totalTokens: n,
      totalHeightPct: n > 0 ? Math.max(3, n / R * 100) : 0,
      segments: w
    };
  });
  return {
    sessions: p.size,
    messages: N,
    totalTokens: $,
    activeDays: _.size,
    peakHourLabel: k >= 0 ? he(k) : "—",
    topModel: F[0]?.name || "—",
    funBook: ge($),
    heatmapCells: I,
    models: F,
    chartColumns: ne,
    chartMaxTokens: R
  };
}
const pe = ["aria-expanded"], fe = { class: "usage-head" }, _e = {
  class: "usage-tabs",
  role: "tablist"
}, ye = ["aria-selected"], be = ["aria-selected"], Me = {
  class: "usage-ranges",
  role: "group",
  "aria-label": "统计范围"
}, we = ["onClick"], Te = { class: "usage-stats-grid" }, De = { class: "usage-tile" }, ze = { class: "tile-val" }, Ce = { class: "usage-tile" }, xe = { class: "tile-val" }, $e = { class: "usage-tile" }, Se = { class: "tile-val" }, Ee = { class: "usage-tile" }, He = { class: "tile-val" }, Le = { class: "usage-tile" }, Ae = { class: "tile-val" }, Be = { class: "usage-tile model-tile" }, Ne = ["title"], Oe = {
  class: "heatmap-grid",
  role: "img",
  "aria-label": "近半年活跃热力图"
}, Pe = ["data-level", "onMouseenter"], Ue = { class: "heatmap-footer" }, Ke = { class: "fun-book" }, Fe = {
  key: 0,
  class: "models-empty"
}, Ve = {
  key: 1,
  class: "models-panel"
}, Ie = { class: "chart-area" }, We = { class: "y-axis" }, Ge = { class: "chart-plot" }, Re = { class: "chart-bars" }, je = ["title"], qe = { class: "chart-x-axis" }, Ye = { class: "models-legend" }, Ze = ["title"], Je = { class: "legend-io" }, Qe = { class: "legend-pct" }, Xe = /* @__PURE__ */ re({
  __name: "HomeUsageCard",
  props: {
    nativeConversations: {},
    localConversations: {}
  },
  setup(i) {
    const a = i, f = le({ role: "menu", active: !0, radius: 13 }), p = B(!1), _ = B(null), y = B("overview"), b = B("all"), M = B(null), d = q(
      () => ke({
        nativeConversations: a.nativeConversations,
        localConversations: a.localConversations,
        range: b.value
      })
    ), N = q(() => {
      const k = d.value.chartMaxTokens;
      return k <= 1 ? ["1", "0"] : [
        z(k),
        z(Math.round(k * 0.75)),
        z(Math.round(k * 0.5)),
        z(Math.round(k * 0.25)),
        "0"
      ];
    });
    function $(k) {
      !p.value || !_.value || _.value.contains(k.target) || (p.value = !1);
    }
    function L(k) {
      p.value && k.key === "Escape" && (p.value = !1);
    }
    return ie(() => {
      document.addEventListener("pointerdown", $), document.addEventListener("keydown", L);
    }), ce(() => {
      document.removeEventListener("pointerdown", $), document.removeEventListener("keydown", L);
    }), (k, l) => (c(), u("div", {
      ref_key: "rootEl",
      ref: _,
      class: "home-usage-anchor"
    }, [
      t("button", {
        type: "button",
        class: H(["usage-pill-trigger", { open: p.value }]),
        "aria-expanded": p.value,
        title: "查看工作区用量概览与活跃热力图",
        onClick: l[0] || (l[0] = (s) => p.value = !p.value)
      }, [
        ue(ae, {
          name: "bar-chart",
          size: 14
        }),
        t("span", null, v(d.value.sessions) + " 会话 · " + v(x(z)(d.value.totalTokens)) + " tok", 1),
        l[4] || (l[4] = t("span", { class: "pill-chev" }, "⌄", -1))
      ], 10, pe),
      p.value ? (c(), u("section", {
        key: 0,
        class: H(["home-usage-card", x(f).class]),
        style: O(x(f).style),
        "aria-label": "工作区用量概览"
      }, [
        t("header", fe, [
          t("div", _e, [
            t("button", {
              type: "button",
              role: "tab",
              "aria-selected": y.value === "overview",
              class: H({ active: y.value === "overview" }),
              onClick: l[1] || (l[1] = (s) => y.value = "overview")
            }, "概览", 10, ye),
            t("button", {
              type: "button",
              role: "tab",
              "aria-selected": y.value === "models",
              class: H({ active: y.value === "models" }),
              onClick: l[2] || (l[2] = (s) => y.value = "models")
            }, "模型", 10, be)
          ]),
          t("div", Me, [
            (c(), u(T, null, S([{ id: "all", label: "全部" }, { id: "30d", label: "30 天" }, { id: "7d", label: "7 天" }], (s) => t("button", {
              key: s.id,
              type: "button",
              class: H({ active: b.value === s.id }),
              onClick: (g) => b.value = s.id
            }, v(s.label), 11, we)), 64))
          ])
        ]),
        y.value === "overview" ? (c(), u(T, { key: 0 }, [
          t("div", Te, [
            t("div", De, [
              l[5] || (l[5] = t("span", { class: "tile-label" }, "会话数", -1)),
              t("strong", ze, v(d.value.sessions.toLocaleString("en-US")), 1)
            ]),
            t("div", Ce, [
              l[6] || (l[6] = t("span", { class: "tile-label" }, "消息数", -1)),
              t("strong", xe, v(d.value.messages.toLocaleString("en-US")), 1)
            ]),
            t("div", $e, [
              l[7] || (l[7] = t("span", { class: "tile-label" }, "Token 总量", -1)),
              t("strong", Se, v(x(z)(d.value.totalTokens)), 1)
            ]),
            t("div", Ee, [
              l[8] || (l[8] = t("span", { class: "tile-label" }, "活跃天数", -1)),
              t("strong", He, v(d.value.activeDays), 1)
            ]),
            t("div", Le, [
              l[9] || (l[9] = t("span", { class: "tile-label" }, "高峰时段", -1)),
              t("strong", Ae, v(d.value.peakHourLabel), 1)
            ]),
            t("div", Be, [
              l[10] || (l[10] = t("span", { class: "tile-label" }, "最常用模型", -1)),
              t("strong", {
                class: "tile-val",
                title: d.value.topModel
              }, v(d.value.topModel), 9, Ne)
            ])
          ]),
          t("div", {
            class: "heatmap-wrap",
            onMouseleave: l[3] || (l[3] = (s) => M.value = null)
          }, [
            t("div", Oe, [
              (c(!0), u(T, null, S(d.value.heatmapCells, (s) => (c(), u("span", {
                key: s.date,
                class: H(["heat-cell", { future: s.future }]),
                "data-level": s.level,
                onMouseenter: (g) => M.value = s
              }, null, 42, Pe))), 128))
            ]),
            t("div", Ue, [
              t("span", Ke, [
                M.value && !M.value.future ? (c(), u(T, { key: 0 }, [
                  j(v(M.value.date) + " · " + v(M.value.messages) + " 条消息 · " + v(x(z)(M.value.tokens)) + " tok ", 1)
                ], 64)) : (c(), u(T, { key: 1 }, [
                  j(v(d.value.funBook), 1)
                ], 64))
              ])
            ])
          ], 32)
        ], 64)) : (c(), u(T, { key: 1 }, [
          d.value.models.length ? (c(), u("div", Ve, [
            t("div", Ie, [
              t("div", We, [
                (c(!0), u(T, null, S(N.value, (s, g) => (c(), u("span", { key: g }, v(s), 1))), 128))
              ]),
              t("div", Ge, [
                t("div", Re, [
                  (c(!0), u(T, null, S(d.value.chartColumns, (s) => (c(), u("div", {
                    key: s.date,
                    class: "chart-col-slot",
                    title: `${s.label} · ${x(z)(s.totalTokens)} tok`
                  }, [
                    t("div", {
                      class: "chart-col",
                      style: O({ height: `${s.totalHeightPct}%` })
                    }, [
                      (c(!0), u(T, null, S(s.segments, (g) => (c(), u("span", {
                        key: g.model,
                        class: "chart-seg",
                        style: O({ height: `${g.heightPct}%`, background: g.color })
                      }, null, 4))), 128))
                    ], 4)
                  ], 8, je))), 128))
                ]),
                t("div", qe, [
                  (c(!0), u(T, null, S(d.value.chartColumns, (s) => (c(), u("span", {
                    key: s.date
                  }, v(s.label), 1))), 128))
                ])
              ])
            ]),
            t("div", Ye, [
              (c(!0), u(T, null, S(d.value.models, (s) => (c(), u("div", {
                key: s.name,
                class: "legend-row"
              }, [
                t("span", {
                  class: "legend-swatch",
                  style: O({ background: s.color })
                }, null, 4),
                t("span", {
                  class: "legend-name",
                  title: s.name
                }, v(s.name), 9, Ze),
                t("span", Je, v(x(z)(s.inputTokens)) + " 输入 · " + v(x(z)(s.outputTokens)) + " 输出", 1),
                t("span", Qe, v(s.sharePct.toFixed(1)) + "%", 1)
              ]))), 128))
            ])
          ])) : (c(), u("div", Fe, "当前时间范围内暂无模型调用记录。"))
        ], 64))
      ], 6)) : de("", !0)
    ], 512));
  }
}), at = /* @__PURE__ */ ve(Xe, [["__scopeId", "data-v-41fc59ff"]]);
export {
  at as default
};
