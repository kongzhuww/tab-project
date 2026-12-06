import { A as N } from "./AppIcon-CffZG8Sg.js";
import { g as A } from "./glass-surface-BAxKpsVS.js";
import { a as V } from "./nested-wheel-scroll-NKhZepcT.js";
import { f as d, a as q } from "./token-hud-B_w3n06k.js";
import { d as G, b as U, B as j, e as n, y as J, i as e, t as s, f as a, l as h, j as O, g as m, u as r, q as y, F as v, h as k, k as x, D as Q, s as w, x as b } from "./vendor-vue-DOKIb4WN.js";
import { _ as X } from "./_plugin-vue_export-helper-ChBdJx0p.js";
const Y = { class: "hud-top" }, Z = { class: "hud-title-col" }, _ = ["title"], ee = { class: "hud-actions" }, te = { class: "hud-hero" }, se = { class: "hud-hero-line" }, le = { class: "hud-hero-sub" }, oe = {
  key: 0,
  class: "hud-hero-quota"
}, ne = {
  class: "hud-bar",
  "aria-hidden": "true"
}, ae = {
  class: "hud-tabs",
  role: "tablist"
}, ie = ["aria-selected"], re = ["aria-selected"], de = ["aria-selected"], ce = ["aria-selected"], ue = { class: "kpi-grid" }, me = { class: "kpi-card" }, he = { class: "kpi-sub" }, ve = { class: "kpi-card" }, ye = { class: "kpi-v" }, ke = { class: "kpi-sub" }, pe = { class: "kpi-card" }, fe = { class: "kpi-v" }, ge = { class: "kpi-sub" }, be = { class: "kpi-card" }, xe = { class: "kpi-v" }, we = { class: "kpi-sub" }, Ce = { class: "seg-rows" }, Te = { class: "seg-label" }, Me = { class: "seg-val" }, $e = { class: "seg-footer" }, Re = { class: "latest-grid" }, Pe = {
  key: 0,
  class: "hud-empty"
}, Fe = {
  key: 1,
  class: "turns-list"
}, Le = { class: "turn-top" }, Be = { class: "turn-idx" }, Se = { class: "turn-model" }, De = { class: "turn-ctx" }, He = {
  key: 0,
  class: "turn-prompt"
}, Ne = { class: "turn-meta" }, Oe = { key: 0 }, Ie = { key: 1 }, Ee = { key: 2 }, We = { key: 3 }, Ke = {
  key: 0,
  class: "hud-empty"
}, ze = {
  key: 1,
  class: "tool-list"
}, Ae = { class: "tool-info" }, Ve = { class: "tool-bar" }, qe = {
  key: 0,
  class: "hud-empty"
}, Ge = {
  key: 1,
  class: "turns-list"
}, Ue = { class: "turn-top" }, je = {
  class: "turn-model",
  style: { color: "var(--text, #26334b)", "font-weight": "600" }
}, Je = { class: "turn-ctx" }, Qe = { class: "turn-meta" }, Xe = {
  key: 0,
  style: { color: "#257de0", "font-weight": "600" }
}, Ye = /* @__PURE__ */ G({
  __name: "TokenHudPopover",
  props: {
    telemetry: {},
    canCompact: { type: Boolean },
    service: {},
    piModels: {},
    deepseekModels: {},
    anchorRect: {},
    align: {}
  },
  emits: ["close", "compact", "refresh"],
  setup(o, { emit: I }) {
    const c = o, f = I, R = A({ role: "menu", active: !0, radius: 14 }), u = w("breakdown"), C = w(!1), P = w(null), T = w(null);
    let M = null;
    const E = b(() => {
      if (typeof window > "u" || !c.anchorRect) return {};
      const i = window.innerWidth, t = window.innerHeight, l = Math.min(436, i - 24), g = c.align === "right" ? c.anchorRect.right - l : c.anchorRect.left, D = Math.max(12, Math.min(g, i - l - 12)), $ = Math.max(180, c.anchorRect.top - 16), H = Math.max(180, t - c.anchorRect.bottom - 16);
      return $ >= 320 || $ >= H ? {
        position: "fixed",
        left: `${Math.round(D)}px`,
        bottom: `${Math.round(t - c.anchorRect.top + 8)}px`,
        top: "auto",
        right: "auto",
        width: `${Math.round(l)}px`,
        maxHeight: `${Math.min(640, Math.round($))}px`
      } : {
        position: "fixed",
        left: `${Math.round(D)}px`,
        top: `${Math.round(c.anchorRect.bottom + 8)}px`,
        bottom: "auto",
        right: "auto",
        width: `${Math.round(l)}px`,
        maxHeight: `${Math.min(640, Math.round(H))}px`
      };
    }), p = (i) => Math.max(0, Math.min(100, i / (c.telemetry.maxContext || 1) * 100)), W = b(() => {
      const i = c.telemetry, t = [
        { id: "fresh", color: "#3b82f6", label: "新输入上下文", val: i.freshInput },
        { id: "cache", color: "#10b981", label: "缓存读取复用", val: i.cacheRead }
      ];
      return i.cacheWrite > 0 && t.push({ id: "cwrite", color: "#8b5cf6", label: "提示词缓存写入", val: i.cacheWrite }), t.push(
        { id: "out", color: "#f59e0b", label: "回复与思考输出", val: i.lastOutput + i.lastThinking },
        { id: "draft", color: "#ec4899", label: `当前输入草稿 (${i.draftChars} 字)`, val: i.draftTokens },
        { id: "rem", color: i.ringColor, label: "剩余可用容量", val: i.remainingTokens }
      ), t;
    }), F = b(() => {
      if (c.service === "deepseek") {
        const t = c.telemetry.modelName;
        return (c.deepseekModels?.length ? c.deepseekModels : [t]).map((g) => ({
          id: g,
          title: g,
          provider: "DeepSeek API",
          context: "128K",
          maxOut: "8K / 64K",
          active: g === t
        }));
      }
      const i = c.telemetry.modelName.toLowerCase();
      return (c.piModels || []).map((t) => ({
        id: t.id,
        title: t.model,
        provider: t.provider,
        context: t.context || "默认",
        maxOut: t.maxOut || "—",
        active: t.id.toLowerCase() === i || t.model.toLowerCase() === i
      }));
    }), K = b(() => Math.max(1, ...c.telemetry.toolLeaderboard.map((i) => i.count))), L = b(() => c.telemetry.turns.slice().reverse());
    async function z() {
      try {
        await navigator.clipboard.writeText(q(c.telemetry)), C.value = !0, setTimeout(() => {
          C.value = !1;
        }, 1500);
      } catch {
      }
    }
    function B(i) {
      const t = i.target;
      t && (P.value?.contains(t) || t.closest('[data-hud-trigger="1"]') || f("close"));
    }
    function S(i) {
      i.key === "Escape" && (i.stopPropagation(), f("close"));
    }
    return U(() => {
      document.addEventListener("pointerdown", B), document.addEventListener("keydown", S), T.value && (M = V(T.value));
    }), j(() => {
      M?.(), M = null, document.removeEventListener("pointerdown", B), document.removeEventListener("keydown", S);
    }), (i, t) => (n(), J(Q, { to: "body" }, [
      e("section", {
        ref_key: "popRef",
        ref: P,
        class: k(["hud-popover", r(R).class]),
        style: m([r(R).style, E.value]),
        role: "dialog",
        "aria-label": "上下文窗口与 Token 监控"
      }, [
        e("header", Y, [
          e("div", Z, [
            t[7] || (t[7] = e("span", { class: "hud-title" }, "上下文窗口与 Token 监控", -1)),
            e("span", {
              class: "hud-model-badge",
              title: o.telemetry.modelName
            }, s(o.telemetry.modelName), 9, _)
          ]),
          e("div", ee, [
            o.canCompact ? (n(), a("button", {
              key: 0,
              type: "button",
              class: "hud-btn",
              title: "填入 /compact 压缩上下文",
              onClick: t[0] || (t[0] = (l) => f("compact"))
            }, "/compact")) : h("", !0),
            e("button", {
              type: "button",
              class: "hud-btn",
              onClick: z
            }, s(C.value ? "已复制" : "复制报告"), 1),
            e("button", {
              type: "button",
              class: "hud-btn is-icon",
              title: "刷新状态与统计",
              "aria-label": "刷新状态与统计",
              onClick: t[1] || (t[1] = (l) => f("refresh"))
            }, [
              O(N, {
                name: "refresh",
                size: 14
              })
            ]),
            e("button", {
              type: "button",
              class: "hud-btn is-close",
              "aria-label": "关闭监控",
              onClick: t[2] || (t[2] = (l) => f("close"))
            }, [
              O(N, {
                name: "close",
                size: 13
              })
            ])
          ])
        ]),
        e("div", te, [
          e("div", se, [
            e("span", {
              class: "hud-rem-main",
              style: m({ color: o.telemetry.ringColor })
            }, " 剩余可用 " + s(r(d)(o.telemetry.remainingTokens)) + " / " + s(r(d)(o.telemetry.maxContext)) + " (" + s(o.telemetry.remainingPct.toFixed(1)) + "%) ", 5)
          ]),
          e("div", le, [
            e("span", null, [
              y("已用 " + s(r(d)(o.telemetry.usedTokens)) + " (" + s(o.telemetry.usedPct.toFixed(1)) + "%)", 1),
              o.telemetry.draftTokens > 0 ? (n(), a(v, { key: 0 }, [
                y(" · 草稿 +" + s(r(d)(o.telemetry.draftTokens)), 1)
              ], 64)) : h("", !0)
            ]),
            o.telemetry.hasTelemetry ? (n(), a("span", oe, "缓存命中 " + s(o.telemetry.cacheHitPct.toFixed(1)) + "%", 1)) : h("", !0)
          ]),
          e("div", ne, [
            e("span", {
              class: "seg-fresh",
              style: m({ width: `${p(o.telemetry.freshInput).toFixed(2)}%` })
            }, null, 4),
            e("span", {
              class: "seg-cwrite",
              style: m({ width: `${p(o.telemetry.cacheWrite).toFixed(2)}%` })
            }, null, 4),
            e("span", {
              class: "seg-cache",
              style: m({ width: `${p(o.telemetry.cacheRead).toFixed(2)}%` })
            }, null, 4),
            e("span", {
              class: "seg-out",
              style: m({ width: `${p(o.telemetry.lastOutput + o.telemetry.lastThinking).toFixed(2)}%` })
            }, null, 4),
            e("span", {
              class: "seg-draft",
              style: m({ width: `${p(o.telemetry.draftTokens).toFixed(2)}%` })
            }, null, 4)
          ])
        ]),
        e("div", ae, [
          e("button", {
            type: "button",
            role: "tab",
            "aria-selected": u.value === "breakdown",
            class: k({ active: u.value === "breakdown" }),
            onClick: t[3] || (t[3] = (l) => u.value = "breakdown")
          }, "上下文拆分", 10, ie),
          e("button", {
            type: "button",
            role: "tab",
            "aria-selected": u.value === "turns",
            class: k({ active: u.value === "turns" }),
            onClick: t[4] || (t[4] = (l) => u.value = "turns")
          }, "对话轮次 (" + s(o.telemetry.turnCount) + ")", 11, re),
          e("button", {
            type: "button",
            role: "tab",
            "aria-selected": u.value === "tools",
            class: k({ active: u.value === "tools" }),
            onClick: t[5] || (t[5] = (l) => u.value = "tools")
          }, "工具/代理 (" + s(o.telemetry.totalToolCalls) + ")", 11, de),
          e("button", {
            type: "button",
            role: "tab",
            "aria-selected": u.value === "models",
            class: k({ active: u.value === "models" }),
            onClick: t[6] || (t[6] = (l) => u.value = "models")
          }, "模型窗口", 10, ce)
        ]),
        e("div", {
          ref_key: "hudBodyRef",
          ref: T,
          class: "hud-body"
        }, [
          u.value === "breakdown" ? (n(), a(v, { key: 0 }, [
            e("div", ue, [
              e("div", me, [
                t[8] || (t[8] = e("span", { class: "kpi-k" }, "剩余可用容量", -1)),
                e("span", {
                  class: "kpi-v",
                  style: m({ color: o.telemetry.ringColor })
                }, [
                  y(s(r(d)(o.telemetry.remainingTokens)) + " ", 1),
                  e("small", null, "(" + s(o.telemetry.remainingPct.toFixed(1)) + "%)", 1)
                ], 4),
                e("span", he, "已用 " + s(r(d)(o.telemetry.usedTokens)) + " / " + s(r(d)(o.telemetry.maxContext)), 1)
              ]),
              e("div", ve, [
                t[9] || (t[9] = e("span", { class: "kpi-k" }, "缓存命中率", -1)),
                e("span", ye, s(o.telemetry.cacheHitPct.toFixed(1)) + "%", 1),
                e("span", ke, "读 " + s(r(d)(o.telemetry.cacheRead)) + " · 新 " + s(r(d)(o.telemetry.freshInput)), 1)
              ]),
              e("div", pe, [
                t[10] || (t[10] = e("span", { class: "kpi-k" }, "生成吞吐速度", -1)),
                e("span", fe, s(o.telemetry.lastSpeed ? `${o.telemetry.lastSpeed} tok/s` : "—"), 1),
                e("span", ge, "均值 " + s(o.telemetry.avgSpeed ? `${o.telemetry.avgSpeed} tok/s` : "—") + " · " + s(o.telemetry.avgDurationMs ? `${(o.telemetry.avgDurationMs / 1e3).toFixed(2)}s` : "—"), 1)
              ]),
              e("div", be, [
                t[11] || (t[11] = e("span", { class: "kpi-k" }, "会话累计消耗", -1)),
                e("span", xe, s(r(d)(o.telemetry.totalTokens)), 1),
                e("span", we, s(o.telemetry.turnCount) + " 轮 · " + s(o.telemetry.totalToolCalls) + " 次调用 · 输出 " + s(r(d)(o.telemetry.totalOutput)), 1)
              ])
            ]),
            t[19] || (t[19] = e("div", { class: "sec-title" }, "上下文窗口构成明细", -1)),
            e("div", Ce, [
              (n(!0), a(v, null, x(W.value, (l) => (n(), a("div", {
                key: l.id,
                class: k(["seg-row", { highlight: l.id === "rem" }])
              }, [
                e("span", Te, [
                  e("i", {
                    style: m({ background: l.color })
                  }, null, 4),
                  y(s(l.label), 1)
                ]),
                e("span", Me, [
                  y(s(r(d)(l.val)) + " ", 1),
                  e("small", null, "(" + s(p(l.val).toFixed(1)) + "%)", 1)
                ])
              ], 2))), 128))
            ]),
            e("div", $e, [
              e("span", null, [
                t[12] || (t[12] = y("已用占比：", -1)),
                e("strong", null, s(o.telemetry.usedPct.toFixed(1)) + "%", 1)
              ]),
              e("span", null, [
                t[13] || (t[13] = y("工具调用：", -1)),
                e("strong", null, s(o.telemetry.totalToolCalls), 1)
              ]),
              e("span", null, [
                t[14] || (t[14] = y("窗口上限：", -1)),
                e("strong", null, s(r(d)(o.telemetry.maxContext)), 1)
              ])
            ]),
            t[20] || (t[20] = e("div", { class: "sec-title" }, "最近一次调用指标", -1)),
            e("div", Re, [
              e("div", null, [
                t[15] || (t[15] = e("span", null, "新输入", -1)),
                e("strong", null, s(r(d)(o.telemetry.freshInput)), 1)
              ]),
              e("div", null, [
                t[16] || (t[16] = e("span", null, "缓存读取", -1)),
                e("strong", null, s(r(d)(o.telemetry.cacheRead)), 1)
              ]),
              e("div", null, [
                t[17] || (t[17] = e("span", null, "回复输出", -1)),
                e("strong", null, s(r(d)(o.telemetry.lastOutput)), 1)
              ]),
              e("div", null, [
                t[18] || (t[18] = e("span", null, "思考 Token", -1)),
                e("strong", null, s(r(d)(o.telemetry.lastThinking)), 1)
              ])
            ])
          ], 64)) : u.value === "turns" ? (n(), a(v, { key: 1 }, [
            L.value.length ? (n(), a("div", Fe, [
              (n(!0), a(v, null, x(L.value, (l) => (n(), a("div", {
                key: l.turn,
                class: "turn-card"
              }, [
                e("div", Le, [
                  e("span", Be, "#T" + s(l.turn), 1),
                  e("span", Se, s(l.model), 1),
                  e("span", De, "Ctx " + s(r(d)(l.ctxUsed)), 1),
                  e("span", {
                    class: k(["turn-delta", { high: l.ctxDelta >= 15e3 }])
                  }, s(l.ctxDelta >= 0 ? "+" : "") + s(r(d)(l.ctxDelta)), 3)
                ]),
                l.userPreview ? (n(), a("div", He, s(l.userPreview), 1)) : h("", !0),
                e("div", Ne, [
                  e("span", null, "输出 " + s(r(d)(l.output)), 1),
                  l.thinking ? (n(), a("span", Oe, "思考 " + s(r(d)(l.thinking)), 1)) : h("", !0),
                  l.toolCalls ? (n(), a("span", Ie, "🔧 ×" + s(l.toolCalls), 1)) : h("", !0),
                  l.speed ? (n(), a("span", Ee, "⚡ " + s(l.speed) + " tok/s", 1)) : h("", !0),
                  l.cacheHitPct ? (n(), a("span", We, "缓存 " + s(l.cacheHitPct) + "%", 1)) : h("", !0)
                ])
              ]))), 128))
            ])) : (n(), a("div", Pe, "当前会话还没有轮次记录。"))
          ], 64)) : u.value === "tools" ? (n(), a(v, { key: 2 }, [
            o.telemetry.toolLeaderboard.length ? (n(), a("div", ze, [
              (n(!0), a(v, null, x(o.telemetry.toolLeaderboard, (l) => (n(), a("div", {
                key: l.name,
                class: "tool-row"
              }, [
                e("div", Ae, [
                  e("span", null, s(l.name), 1),
                  e("strong", null, "×" + s(l.count), 1)
                ]),
                e("div", Ve, [
                  e("span", {
                    style: m({ width: `${Math.round(l.count / K.value * 100)}%` })
                  }, null, 4)
                ])
              ]))), 128))
            ])) : (n(), a("div", Ke, "当前会话暂未记录本机工具调用。"))
          ], 64)) : (n(), a(v, { key: 3 }, [
            F.value.length ? (n(), a("div", Ge, [
              (n(!0), a(v, null, x(F.value, (l) => (n(), a("div", {
                key: l.id,
                class: k(["turn-card", { activeModel: l.active }])
              }, [
                e("div", Ue, [
                  e("span", je, s(l.title), 1),
                  e("span", Je, "窗口 " + s(l.context), 1)
                ]),
                e("div", Qe, [
                  e("span", null, s(l.provider), 1),
                  e("span", null, "最大输出 " + s(l.maxOut), 1),
                  l.active ? (n(), a("span", Xe, "当前使用")) : h("", !0)
                ])
              ], 2))), 128))
            ])) : (n(), a("div", qe, "暂无更多模型窗口元数据，当前上限 " + s(r(d)(o.telemetry.maxContext)) + "。", 1))
          ], 64))
        ], 512)
      ], 6)
    ]));
  }
}), ot = /* @__PURE__ */ X(Ye, [["__scopeId", "data-v-3fc1818e"]]);
export {
  ot as default
};
