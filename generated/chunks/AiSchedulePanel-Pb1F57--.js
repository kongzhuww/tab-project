import { d as ze, w as Oe, b as Je, B as We, e as s, f as o, m as oe, i as t, g as ce, u as U, h as w, t as i, l as m, F as M, k as ie, s as v, x as ne, n as xe, j as te, q as Z, p as ae, v as de, M as Ve, y as dt, A as Fe } from "./vendor-vue-DOKIb4WN.js";
import { A as we } from "./AppIcon-CffZG8Sg.js";
import { C as Ce } from "./CustomSelect-CVWWNcmR.js";
import { g as Ae } from "./glass-surface-BAxKpsVS.js";
import { l as ct } from "./byok.service-CHrbFSQM.js";
import { p as vt } from "./native-bridge.service-C9gVKPWe.js";
import pt from "./MessageMarkdown-D-PT5DSk.js";
import { _ as qe } from "./_plugin-vue_export-helper-ChBdJx0p.js";
const _e = "aiWorkspaceSchedulesV1", me = "aiScheduleLivePeekV1", mt = "sched-auto-fallback-v6";
function Ge(u) {
  return u === "deepseek" || u === "openai-compat";
}
async function Ke(u) {
  const E = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(u));
  return Array.from(new Uint8Array(E), (c) => c.toString(16).padStart(2, "0")).join("");
}
async function gt(u) {
  return u.presetId === "deepseek" && u.key ? Ke(u.key) : Ke(`${u.baseUrl || ""}::${u.key || ""}`);
}
function ft(u, E, c) {
  const b = new Date(c);
  return b.setHours(u, E, 0, 0), b.getTime() <= c && b.setDate(b.getDate() + 1), b.getTime();
}
function Ue(u) {
  if (u === void 0) return [];
  if (!Array.isArray(u) || u.length > 100 || u.some((c) => !c || typeof c.id != "string" || !["auto", "deepseek", "openai-compat", "native-pi", "multica"].includes(c.provider) || typeof c.prompt != "string" || c.prompt.length > 1e4 || !Number.isFinite(c.runAt) || !Number.isFinite(c.createdAt) || !Number.isInteger(c.localHour) || c.localHour < 0 || c.localHour > 23 || !Number.isInteger(c.localMinute) || c.localMinute < 0 || c.localMinute > 59 || !["once", "daily"].includes(c.repeat) || !["pending", "running", "completed", "failed", "unknown", "paused", "skipped"].includes(c.state))) throw new Error("定时任务数据格式异常，未覆盖原数据。");
  const E = u.filter((c) => c.provider === "auto" || c.provider === "deepseek" || c.provider === "openai-compat" || c.provider === "native-pi");
  for (const c of E) {
    if (c.state === "running" && (typeof c.runId != "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(c.runId) || !Number.isFinite(c.startedAt))) throw new Error("定时任务运行记录格式异常，未覆盖原数据。");
    if (c.notificationPending && (typeof c.notificationPending.runId != "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(c.notificationPending.runId) || !["success", "error", "unknown", "skipped"].includes(c.notificationPending.outcome))) throw new Error("定时任务通知记录格式异常，未覆盖原数据。");
  }
  return E;
}
function bt(u) {
  return { pending: "等待执行", running: "执行中", completed: "已执行", failed: "失败 · 已停止", unknown: "结果未确认", paused: "已暂停", skipped: "已跳过" }[u.state];
}
class Se extends Error {
  constructor() {
    super("未收到定时后台的确认。请在扩展管理页重新加载扩展并刷新页面；操作结果未确认，请勿重复提交。"), this.name = "ScheduleBackendUnavailable";
  }
}
async function yt(u, E, c = {}) {
  if (!u?.sendMessage) throw new Se();
  let b;
  try {
    b = await u.sendMessage({ type: `ai-schedule:${E}`, ...c });
  } catch {
    throw new Se();
  }
  if (!b || typeof b.ok != "boolean") throw new Se();
  if (!b.ok) throw new Error(typeof b.error == "string" && b.error ? b.error : "后台拒绝操作，结果未确认，请先检查任务列表。");
  return b.result;
}
const ht = { class: "speek-win-bar" }, kt = { class: "speek-win-left" }, $t = {
  key: 0,
  class: "speek-action-text"
}, wt = { class: "speek-win-controls" }, Ct = ["disabled"], _t = { class: "speek-step-count" }, St = {
  key: 0,
  class: "speek-stale-bar",
  role: "alert"
}, xt = {
  key: 1,
  class: "speek-empty"
}, At = ["disabled"], Mt = {
  key: 2,
  class: "speek-workspace"
}, Et = { class: "sim-address-bar" }, Lt = { class: "sim-url" }, Rt = { class: "sim-body" }, It = {
  key: 0,
  class: "sim-sidebar",
  "data-peek-target": "source"
}, Tt = { class: "sim-side-head" }, Nt = { key: 0 }, Dt = {
  key: 0,
  class: "sim-side-loading"
}, Pt = {
  key: 1,
  class: "sim-repo-list"
}, Bt = ["data-peek-target"], Ht = { class: "sim-rank" }, Vt = { class: "sim-repo-mini" }, Ft = ["title"], Gt = { class: "sim-repo-sub" }, Kt = { key: 0 }, Ut = { class: "sim-state-mark" }, zt = { class: "sim-canvas" }, Ot = {
  key: 0,
  class: "sim-repo-banner"
}, Jt = { class: "sim-banner-top" }, Wt = { class: "sim-banner-stats" }, qt = { key: 0 }, Yt = {
  key: 1,
  class: "today"
}, Zt = { class: "sim-banner-desc" }, Qt = {
  key: 1,
  class: "sim-repo-banner placeholder"
}, Xt = { class: "sim-banner-desc" }, jt = {
  class: "sim-readme-box",
  "data-peek-target": "readme-panel"
}, ea = { class: "sim-box-head" }, ta = { key: 0 }, aa = { class: "sim-readme-pre" }, na = { class: "sim-box-head" }, la = { class: "sim-ai-badges" }, sa = {
  key: 0,
  class: "sim-chip save",
  "data-peek-target": "library-save"
}, oa = {
  key: 1,
  class: "sim-chip done",
  "data-peek-target": "report-done"
}, ia = {
  key: 0,
  class: "sim-ai-status"
}, ua = {
  key: 1,
  class: "sim-report-preview"
}, ra = { class: "speek-cursor-tag" }, da = {
  class: "speek-timeline",
  "aria-label": "行为时间轴"
}, ca = {
  key: 0,
  class: "speek-tl-list"
}, va = ["onClick"], pa = { class: "speek-tl-idx" }, ma = { class: "speek-tl-label" }, ga = {
  key: 1,
  class: "speek-tl-list"
}, fa = { class: "speek-tl-idx" }, ba = { class: "speek-tl-label" }, ya = /* @__PURE__ */ ze({
  __name: "SchedulePeekModal",
  props: {
    mode: {},
    jobId: {},
    jobTitle: {},
    replayFrames: {},
    running: { type: Boolean },
    backendStale: { type: Boolean }
  },
  emits: ["close", "runNow", "reloadExtension"],
  setup(u, { emit: E }) {
    const c = Ae({ role: "modal", active: !0, radius: 16 }), b = u, k = E, z = v(null), T = v(null), y = v(0), S = v(!0);
    let R = null, Q = null;
    const L = v({ x: 80, y: 80, visible: !1 }), O = v(0), l = ne(() => {
      if (b.mode === "replay") {
        const r = b.replayFrames || [];
        return r.length ? r[Math.min(y.value, r.length - 1)] || r[0] : null;
      }
      return T.value;
    }), $ = ne(() => {
      const r = l.value?.timelineSteps;
      return Array.isArray(r) && r.length ? r : l.value?.cursorLabel ? [l.value.cursorLabel] : [];
    });
    async function N() {
      await xe();
      const r = z.value, d = l.value;
      if (!r || !d) {
        L.value.visible = !1;
        return;
      }
      const p = r.getBoundingClientRect(), g = r.querySelector(`[data-peek-target="${d.cursorTarget}"]`);
      if (!g) {
        L.value = { x: Math.round(p.width * 0.45), y: Math.round(p.height * 0.4), visible: !0 };
        return;
      }
      const h = g.getBoundingClientRect(), J = Math.max(16, Math.min(p.width - 150, h.left - p.left + Math.min(h.width * 0.36, 95))), j = Math.max(16, Math.min(p.height - 36, h.top - p.top + Math.min(h.height * 0.45, 42)));
      L.value = { x: Math.round(J), y: Math.round(j), visible: !0 }, O.value++;
    }
    Oe(l, () => {
      N();
    }, { immediate: !0, deep: !0 });
    function X() {
      R && (clearInterval(R), R = null);
    }
    function le() {
      if (X(), b.mode !== "replay") return;
      const r = b.replayFrames || [];
      r.length <= 1 || (R = setInterval(() => {
        S.value && (y.value < r.length - 1 ? y.value++ : S.value = !1);
      }, 1100));
    }
    function x() {
      const r = b.replayFrames || [];
      r.length && (!S.value && y.value >= r.length - 1 && (y.value = 0), S.value = !S.value);
    }
    function C(r) {
      if (!r || b.jobId && r.jobId !== b.jobId) return;
      const d = T.value;
      d && d.updatedAt === r.updatedAt && d.phase === r.phase && d.cursorTarget === r.cursorTarget && d.cursorLabel === r.cursorLabel && d.active === r.active && d.activeRepoIndex === r.activeRepoIndex && (d.timelineSteps?.length || 0) === (r.timelineSteps?.length || 0) || (T.value = r);
    }
    async function F() {
      if (!(b.mode !== "live" || typeof chrome > "u" || !chrome.storage?.local))
        try {
          const r = await chrome.storage.local.get(me);
          C(r?.[me]);
        } catch {
        }
    }
    function D(r, d) {
      b.mode !== "live" || d !== "local" || !r[me] || C(r[me].newValue);
    }
    function P(r) {
      r.key === "Escape" && (r.stopPropagation(), k("close"));
    }
    function G() {
      !document.hidden && b.mode === "live" && F();
    }
    return Je(() => {
      document.addEventListener("keydown", P), document.addEventListener("visibilitychange", G), window.addEventListener("resize", N), b.mode === "live" ? (F(), typeof chrome < "u" && chrome.storage?.onChanged?.addListener ? chrome.storage.onChanged.addListener(D) : Q = setInterval(() => {
        document.hidden || F();
      }, 1500)) : (y.value = 0, S.value = !0, le()), N();
    }), We(() => {
      X(), Q && (clearInterval(Q), Q = null), document.removeEventListener("keydown", P), document.removeEventListener("visibilitychange", G), window.removeEventListener("resize", N), typeof chrome < "u" && chrome.storage?.onChanged?.removeListener && chrome.storage.onChanged.removeListener(D);
    }), (r, d) => (s(), o("div", {
      class: "speek-overlay",
      onClick: d[4] || (d[4] = oe((p) => k("close"), ["self"]))
    }, [
      t("section", {
        class: w(["speek-window", U(c).class]),
        style: ce(U(c).style),
        role: "dialog",
        "aria-modal": "true",
        "aria-label": "自动化任务实时窥屏监视器"
      }, [
        t("header", ht, [
          t("div", kt, [
            t("span", {
              class: w(["speek-status-badge", { live: u.mode === "live" && l.value?.active }])
            }, [
              d[5] || (d[5] = t("i", { class: "speek-status-dot" }, null, -1)),
              t("span", null, i(u.mode === "live" ? l.value?.active ? "LIVE 实况窥屏" : "最近一次实况" : "历史轨迹回放"), 1)
            ], 2),
            t("strong", null, i(l.value?.jobTitle || u.jobTitle || "自动化任务"), 1),
            l.value ? (s(), o("span", $t, i(l.value.cursorLabel), 1)) : m("", !0)
          ]),
          t("div", wt, [
            u.mode === "live" && u.jobId ? (s(), o("button", {
              key: 0,
              type: "button",
              class: "speek-ctl-btn",
              disabled: u.running || !!l.value?.active,
              onClick: d[0] || (d[0] = (p) => k("runNow", u.jobId))
            }, i(u.running || l.value?.active ? "执行中…" : "▶ 立即试跑"), 9, Ct)) : m("", !0),
            u.mode === "replay" && (u.replayFrames?.length || 0) > 1 ? (s(), o(M, { key: 1 }, [
              t("button", {
                type: "button",
                class: "speek-ctl-btn",
                onClick: x
              }, i(S.value ? "暂停" : y.value >= (u.replayFrames?.length || 1) - 1 ? "重播" : "继续"), 1),
              t("span", _t, i(y.value + 1) + " / " + i(u.replayFrames?.length), 1)
            ], 64)) : m("", !0),
            t("button", {
              type: "button",
              class: "speek-close-btn",
              "aria-label": "关闭监视器",
              onClick: d[1] || (d[1] = (p) => k("close"))
            }, "×")
          ])
        ]),
        u.mode === "live" && u.backendStale ? (s(), o("div", St, [
          d[6] || (d[6] = t("span", null, "检测到扩展后台 `background.js` 尚未重载，实况窥屏需要重启后台后推送。", -1)),
          t("button", {
            type: "button",
            class: "speek-ctl-btn",
            onClick: d[2] || (d[2] = (p) => k("reloadExtension"))
          }, "🔄 立即热重载扩展")
        ])) : m("", !0),
        l.value ? (s(), o("div", Mt, [
          t("div", {
            ref_key: "stageRef",
            ref: z,
            class: "speek-stage"
          }, [
            t("div", Et, [
              d[9] || (d[9] = t("span", { class: "sim-lock" }, "GitHub · 自动化视野仿真", -1)),
              t("span", Lt, i(l.value.activeRepo?.fullName ? `github.com/${l.value.activeRepo.fullName}` : l.value.kind === "github-trending" ? "github.com/trending" : "workspace://automation"), 1)
            ]),
            t("div", Rt, [
              l.value.kind === "github-trending" ? (s(), o("aside", It, [
                t("div", Tt, [
                  d[10] || (d[10] = t("strong", null, "今日榜单目录", -1)),
                  l.value.repos?.length ? (s(), o("small", Nt, i(l.value.repos.length) + " 个", 1)) : m("", !0)
                ]),
                l.value.repos?.length ? (s(), o("div", Pt, [
                  (s(!0), o(M, null, ie(l.value.repos, (p, g) => (s(), o("div", {
                    key: p.fullName,
                    class: w(["sim-repo-row", { active: g === l.value.activeRepoIndex, done: p.status === "done" }]),
                    "data-peek-target": g === l.value.activeRepoIndex ? "repo-card" : void 0
                  }, [
                    t("span", Ht, "#" + i(p.rank), 1),
                    t("div", Vt, [
                      t("div", {
                        class: "sim-repo-name",
                        title: p.fullName
                      }, i(p.fullName.split("/")[1] || p.fullName), 9, Ft),
                      t("div", Gt, [
                        t("span", null, i(p.language || "Code"), 1),
                        p.todayStars ? (s(), o("span", Kt, "+" + i(p.todayStars) + "★", 1)) : m("", !0)
                      ])
                    ]),
                    t("span", Ut, i(p.status === "done" ? "✓" : g === l.value.activeRepoIndex ? "👁" : "·"), 1)
                  ], 10, Bt))), 128))
                ])) : (s(), o("div", Dt, "正在拉取排行榜…"))
              ])) : m("", !0),
              t("main", zt, [
                l.value.kind === "github-trending" ? (s(), o(M, { key: 0 }, [
                  l.value.activeRepo ? (s(), o("div", Ot, [
                    t("div", Jt, [
                      t("strong", null, "#" + i(l.value.activeRepo.rank) + " " + i(l.value.activeRepo.fullName), 1),
                      t("div", Wt, [
                        l.value.activeRepo.language ? (s(), o("span", qt, i(l.value.activeRepo.language), 1)) : m("", !0),
                        t("span", null, "★ " + i(l.value.activeRepo.stars), 1),
                        l.value.activeRepo.todayStars ? (s(), o("span", Yt, "+" + i(l.value.activeRepo.todayStars) + " today", 1)) : m("", !0)
                      ])
                    ]),
                    t("p", Zt, i(l.value.activeRepo.description || "暂无官方简介"), 1)
                  ])) : (s(), o("div", Qt, [
                    t("strong", null, i(l.value.sourceLabel || "正在准备 GitHub 今日榜单"), 1),
                    t("p", Xt, i(l.value.cursorLabel), 1)
                  ])),
                  t("div", jt, [
                    t("div", ea, [
                      d[11] || (d[11] = t("span", null, "README.md 实读视窗", -1)),
                      l.value.activeRepo ? (s(), o("small", ta, i(l.value.activeRepo.readmeExcerpt ? "已读取正文" : "打开仓库主页…"), 1)) : m("", !0)
                    ]),
                    t("pre", aa, i(l.value.activeRepo?.readmeExcerpt || "等待依次打开仓库并读取 README 说明…"), 1)
                  ])
                ], 64)) : m("", !0),
                t("div", {
                  class: w(["sim-ai-box", { active: ["analyzing", "saving", "done"].includes(l.value.phase) }]),
                  "data-peek-target": "ai-panel"
                }, [
                  t("div", na, [
                    t("span", null, i(l.value.provider === "native-pi" ? "本机 Pi Agent 综合研判" : `${l.value.providerLabel || (l.value.provider === "auto" ? "智能引擎" : "DeepSeek")} 综合研判`), 1),
                    t("div", la, [
                      l.value.phase === "saving" || l.value.phase === "done" ? (s(), o("span", sa, i(l.value.phase === "saving" ? "正在写入资料库…" : "✓ 已写入资料库"), 1)) : m("", !0),
                      l.value.phase === "done" ? (s(), o("span", oa, " ✓ 报告已完成 ")) : m("", !0)
                    ])
                  ]),
                  l.value.reportPreview ? (s(), o("pre", ua, i(l.value.reportPreview), 1)) : (s(), o("p", ia, i(l.value.phase === "analyzing" ? "正在结合刚才通读的所有 README 逐个评估价值并生成中文介绍报告…" : l.value.phase === "error" ? l.value.cursorLabel : "将在通读完所有候选仓库后，统一对比筛选并撰写详细介绍…"), 1))
                ], 2)
              ])
            ]),
            L.value.visible ? (s(), o("div", {
              key: 0,
              class: "speek-cursor",
              style: ce({ transform: `translate3d(${L.value.x}px, ${L.value.y}px, 0)` })
            }, [
              (s(), o("span", {
                key: O.value,
                class: "speek-cursor-ripple"
              })),
              d[12] || (d[12] = t("svg", {
                class: "speek-cursor-arrow",
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                t("path", {
                  d: "M4.5 3.5l14.5 7.2-6.2 1.8-3.1 5.9L4.5 3.5z",
                  fill: "var(--window-focus-color, #0ea5e9)",
                  stroke: "#ffffff",
                  "stroke-width": "1.6",
                  "stroke-linejoin": "round"
                })
              ], -1)),
              t("span", ra, i(l.value.cursorLabel), 1)
            ], 4)) : m("", !0)
          ], 512),
          t("aside", da, [
            d[13] || (d[13] = t("div", { class: "speek-tl-head" }, "AI 行为时间轴", -1)),
            u.mode === "replay" && u.replayFrames?.length ? (s(), o("div", ca, [
              (s(!0), o(M, null, ie(u.replayFrames, (p, g) => (s(), o("button", {
                key: g,
                type: "button",
                class: w(["speek-tl-item", { active: g === y.value, done: g < y.value }]),
                onClick: (h) => {
                  y.value = g, S.value = !1;
                }
              }, [
                t("span", pa, i(g + 1), 1),
                t("span", ma, i(p.cursorLabel), 1)
              ], 10, va))), 128))
            ])) : (s(), o("div", ga, [
              (s(!0), o(M, null, ie($.value, (p, g) => (s(), o("div", {
                key: `tl-${g}`,
                class: w(["speek-tl-item", g === $.value.length - 1 ? "active" : "done"])
              }, [
                t("span", fa, i(g === $.value.length - 1 && l.value.active ? "•" : g + 1), 1),
                t("span", ba, i(p), 1)
              ], 2))), 128))
            ]))
          ])
        ])) : (s(), o("div", xt, [
          d[7] || (d[7] = t("h3", null, "暂无可展示的窥屏实况", -1)),
          d[8] || (d[8] = t("p", null, "点击上方或下方「立即试跑」，从连接 GitHub Trending、逐个打开仓库阅读 README 到总结出报告的每一步都会在这里实时上演。", -1)),
          u.mode === "live" && u.jobId ? (s(), o("button", {
            key: 0,
            type: "button",
            class: "speek-ctl-btn",
            style: { "margin-top": "12px" },
            disabled: u.running,
            onClick: d[3] || (d[3] = (p) => k("runNow", u.jobId))
          }, i(u.running ? "执行中…" : "▶ 立即试跑"), 9, At)) : m("", !0)
        ]))
      ], 6)
    ]));
  }
}), ha = /* @__PURE__ */ qe(ya, [["__scopeId", "data-v-7022c07b"]]), ka = ["onKeydown"], $a = ["role", "aria-modal"], wa = {
  key: 0,
  class: "auto-banner warning",
  role: "alert"
}, Ca = {
  key: 1,
  class: "auto-banner warning",
  role: "alert"
}, _a = ["disabled"], Sa = {
  key: 2,
  class: "auto-banner warning",
  role: "alert"
}, xa = {
  key: 3,
  class: "auto-banner success",
  role: "status"
}, Aa = { class: "auto-list-shell" }, Ma = { class: "auto-list-head" }, Ea = { class: "auto-head-actions" }, La = ["disabled"], Ra = ["disabled"], Ia = {
  key: 0,
  class: "auto-landing-empty",
  role: "status"
}, Ta = {
  key: 1,
  class: "auto-landing-empty"
}, Na = {
  class: "auto-filter-tabs",
  role: "tablist"
}, Da = ["aria-selected", "onClick"], Pa = { class: "tab-num" }, Ba = ["disabled"], Ha = {
  key: 0,
  class: "auto-landing-empty"
}, Va = {
  key: 1,
  class: "auto-job-list"
}, Fa = { class: "job-main" }, Ga = { class: "job-top-line" }, Ka = { class: "job-headline" }, Ua = {
  key: 0,
  class: "default-badge"
}, za = {
  key: 0,
  class: "job-body"
}, Oa = { class: "job-meta-row" }, Ja = { class: "meta-chip" }, Wa = {
  key: 0,
  class: "meta-chip gh-chip"
}, qa = { class: "meta-time" }, Ya = { class: "job-side" }, Za = { class: "job-controls" }, Qa = ["onClick"], Xa = ["onClick"], ja = ["onClick"], en = ["disabled", "onClick"], tn = ["disabled", "onClick"], an = ["disabled", "onClick"], nn = ["disabled", "onClick"], ln = ["disabled", "onClick"], sn = ["title"], on = { class: "auto-editor-head" }, un = { class: "auto-editor-body" }, rn = {
  class: "auto-mode-tabs",
  role: "tablist"
}, dn = ["aria-selected"], cn = ["aria-selected"], vn = { class: "auto-context-row" }, pn = { class: "auto-selectors" }, mn = { class: "auto-subhint" }, gn = {
  key: 0,
  class: "auto-section github-cfg-card"
}, fn = { class: "gh-cfg-row" }, bn = { class: "gh-cfg-field" }, yn = { class: "gh-topn-pills" }, hn = ["onClick"], kn = { class: "gh-cfg-field" }, $n = {
  class: "auto-confirm",
  style: { "margin-top": "4px" }
}, wn = { class: "auto-section" }, Cn = { class: "trigger-card" }, _n = { class: "trigger-controls" }, Sn = {
  key: 0,
  class: "control-pill"
}, xn = {
  key: 1,
  class: "control-pill"
}, An = { class: "tz-label" }, Mn = { class: "auto-section" }, En = { class: "auto-confirm" }, Ln = { class: "auto-editor-foot" }, Rn = ["disabled"], In = { class: "auto-report-head" }, Tn = { class: "auto-head-actions" }, Nn = { class: "auto-report-body" }, Dn = ["aria-label"], Pn = { class: "guide-head" }, Bn = { class: "guide-desc" }, Hn = { class: "guide-actions" }, Vn = /* @__PURE__ */ ze({
  __name: "AiSchedulePanel",
  props: {
    model: {},
    embedded: { type: Boolean },
    active: { type: Boolean },
    nativeConnected: { type: Boolean },
    nativeAgentLabel: {}
  },
  emits: ["close", "createWithPrompt", "openSettings"],
  setup(u, { emit: E }) {
    const c = Ae({ role: "drawer", active: !0, radius: 14 }), b = Ae({ role: "modal", active: !0, radius: 14 }), k = u, z = E, T = v("daily"), y = v("auto"), S = v("云端/兼容模型"), R = v(""), Q = v("deepseek"), L = v(!1), O = v(""), l = v({ open: !1, job: null, reason: "auto-unconfigured", title: "", desc: "" }), $ = v("prompt"), N = v(10), X = v("dedup"), le = v(!0), x = v(""), C = v(""), F = v("09:00"), D = v(ve()), P = v(!0), G = v("all"), r = v([]), d = v(""), p = v(""), g = v(""), h = v(!1), J = v(""), j = v(!0), ge = v(!1), I = v(!1), fe = v(!1), B = v(""), K = v(!1), W = v(null), H = v(null), be = v(!1), V = v({ open: !1, mode: "live" });
    function Ye(a) {
      V.value = {
        open: !0,
        mode: "live",
        jobId: a.id,
        jobTitle: Y(a.prompt).head
      };
    }
    function Ze(a) {
      V.value = {
        open: !0,
        mode: "replay",
        jobId: a.id,
        jobTitle: Y(a.prompt).head,
        replayFrames: a.peekFrames || []
      };
    }
    const Me = v(null), ye = v(null), Qe = ne(() => {
      const a = -(/* @__PURE__ */ new Date()).getTimezoneOffset(), e = a >= 0 ? "+" : "-", n = Math.abs(a), f = Math.floor(n / 60), _ = n % 60;
      return _ ? `GMT${e}${f}:${String(_).padStart(2, "0")}` : `GMT${e}${f}`;
    });
    function ve() {
      const a = new Date(Date.now() + 36e5);
      a.setSeconds(0, 0);
      const e = (n) => String(n).padStart(2, "0");
      return `${a.getFullYear()}-${e(a.getMonth() + 1)}-${e(a.getDate())}T${e(a.getHours())}:${e(a.getMinutes())}`;
    }
    function Xe(a) {
      const e = /^(\d{1,2}):(\d{2})$/.exec(a.trim()), n = e ? Math.min(23, Math.max(0, Number(e[1]))) : 9, f = e ? Math.min(59, Math.max(0, Number(e[2]))) : 0, _ = /* @__PURE__ */ new Date();
      return _.setHours(n, f, 0, 0), _.getTime() <= Date.now() + 15e3 && _.setDate(_.getDate() + 1), _.getTime();
    }
    const Ee = ne(() => {
      const a = x.value.trim(), e = C.value.trim();
      return a && e ? `${a}

${e}` : e || a;
    }), Le = ne(
      () => I.value && !h.value && P.value && !!Ee.value && (T.value === "daily" ? !!F.value : !!D.value) && (y.value !== "openai-compat" || !!B.value)
    ), ue = ne(() => {
      const a = {
        all: r.value.length,
        pending: 0,
        running: 0,
        completed: 0,
        attention: 0
      };
      for (const e of r.value)
        e.state === "pending" ? a.pending++ : e.state === "running" ? a.running++ : e.state === "completed" ? a.completed++ : a.attention++;
      return a;
    }), Re = ne(() => G.value === "all" ? r.value : G.value === "attention" ? r.value.filter((a) => !["pending", "running", "completed"].includes(a.state)) : r.value.filter((a) => a.state === G.value));
    let ee = 0, se = !1;
    async function q(a, e = {}) {
      return yt(typeof chrome > "u" ? null : chrome.runtime, a, e);
    }
    async function A() {
      const a = ++ee;
      j.value = !0;
      try {
        const [e, n] = await Promise.all([
          q("list"),
          q("stamp").catch(() => null)
        ]);
        if (!Array.isArray(e)) throw new Error("后台返回的任务列表格式异常，未覆盖本机记录。");
        const f = Ue(e);
        if (se || a !== ee) return;
        r.value = f, ge.value = !0, I.value = !0, fe.value = typeof chrome < "u" && n?.stamp !== mt, d.value = "", f.length > 0 && !x.value.trim() && !C.value.trim() && (K.value = !1);
      } catch (e) {
        if (se || a !== ee) return;
        I.value = !1;
        const n = e instanceof Error ? e.message : "定时任务读取失败。";
        try {
          if (typeof chrome > "u" || !chrome.storage?.local) throw new Error("本机存储不可用");
          const f = await chrome.storage.local.get(_e), _ = Ue(f[_e]);
          if (se || a !== ee) return;
          r.value = _, ge.value = !0, d.value = `${n} 当前为本机只读预览，不能确认实际执行状态。`, _.length > 0 && !x.value.trim() && !C.value.trim() && (K.value = !1);
        } catch {
          if (se || a !== ee) return;
          d.value = `${n} 本机记录也无法读取，已有任务未被修改。`;
        }
      } finally {
        !se && a === ee && (j.value = !1);
      }
    }
    function Ie() {
      typeof chrome < "u" && chrome.runtime?.reload && chrome.runtime.reload();
    }
    function je(a = !1) {
      p.value = "", g.value = "", W.value = null, y.value = "auto", $.value = "prompt", P.value = !0, D.value || (D.value = ve()), a && !C.value.trim() && (x.value = x.value.trim() || "早间汇总", C.value = "汇总昨日项目变更、新增任务与重要更新。"), K.value = !0, xe(() => ye.value?.focus());
    }
    function et() {
      $.value = "github-trending", !x.value.trim() && !C.value.trim() && (x.value = "GitHub 今日榜单精选助手", C.value = "每天抓取 GitHub 今日 Trending 榜前 10 个仓库，全部通读 README 与说明后判断哪些真正有作用，并逐一介绍一遍。");
    }
    function tt(a) {
      const e = new Date(a);
      if (Number.isNaN(e.getTime())) return ve();
      const n = (f) => String(f).padStart(2, "0");
      return `${e.getFullYear()}-${n(e.getMonth() + 1)}-${n(e.getDate())}T${n(e.getHours())}:${n(e.getMinutes())}`;
    }
    function at(a) {
      p.value = "", g.value = "", W.value = a.id, y.value = a.provider === "auto" ? "auto" : Ge(a.provider) ? "openai-compat" : "native-pi", $.value = a.kind === "github-trending" ? "github-trending" : "prompt", T.value = a.repeat;
      const e = (f) => String(f).padStart(2, "0");
      F.value = `${e(a.localHour)}:${e(a.localMinute)}`, D.value = tt(Math.max(a.runAt, Date.now() + 6e4));
      const n = Y(a.prompt);
      n.body !== n.head ? (x.value = n.head, C.value = n.body) : (x.value = "", C.value = a.prompt), N.value = a.githubConfig?.topN || 10, X.value = a.githubConfig?.since === "rising" ? "rising" : "dedup", le.value = a.githubConfig?.saveToLibrary !== !1, P.value = !0, K.value = !0, xe(() => ye.value?.focus());
    }
    function Te() {
      p.value = "", W.value = null, x.value = "", C.value = "", $.value = "prompt", P.value = !1, K.value = !1;
    }
    async function nt(a = !1) {
      if (!Le.value) return;
      p.value = "", g.value = "";
      const e = T.value === "daily" ? Xe(F.value) : new Date(D.value).getTime();
      if (!Number.isFinite(e) || e <= Date.now() + 1e4) {
        p.value = "请选择至少 10 秒之后的时间。";
        return;
      }
      const n = Math.max(1, Math.min(25, Math.round(Number(N.value) || 10))), _ = {
        provider: y.value === "auto" ? "auto" : y.value === "openai-compat" ? Q.value === "deepseek" ? "deepseek" : "openai-compat" : "native-pi",
        kind: $.value,
        repeat: T.value,
        prompt: Ee.value,
        runAt: e,
        ...y.value === "auto" ? { providerLabel: "智能自动" } : {},
        ...y.value === "openai-compat" ? {
          providerLabel: S.value,
          model: R.value || k.model,
          keyFingerprint: B.value
        } : {},
        ...$.value === "github-trending" ? {
          githubConfig: {
            topN: n,
            since: X.value,
            focus: C.value.trim(),
            saveToLibrary: le.value
          }
        } : {}
      };
      h.value = !0;
      try {
        const re = !!W.value, ke = re ? await q("update", { id: W.value, input: _ }) : await q("create", { input: _ });
        if (W.value = null, x.value = "", C.value = "", D.value = ve(), P.value = !1, K.value = !1, a && ke?.id) {
          J.value = ke.id, g.value = $.value === "github-trending" ? `已保存任务，正在抓取 GitHub 榜单前 ${n} 个仓库并逐一阅读分析（约需 15~60 秒）…` : "已保存任务，正在立即运行一次…", await A();
          const $e = await q("run-now", { id: ke.id });
          g.value = $e?.message || "已完成一次试跑。", await A(), $e?.item?.lastReportContent && (H.value = $e.item);
        } else
          g.value = re ? "自动化配置已更新。" : "自动化任务已创建。", await A();
      } catch (re) {
        p.value = re instanceof Error ? re.message : "保存结果未确认，请先检查列表，勿重复创建。", await A();
      } finally {
        J.value = "", h.value = !1;
      }
    }
    async function Ne(a) {
      if (!I.value || h.value || a.state === "running") return;
      await pe();
      const e = !!k.nativeConnected || L.value;
      if (Ge(a.provider)) {
        if (!!!(B.value && a.keyFingerprint && B.value === a.keyFingerprint)) {
          l.value = {
            open: !0,
            job: a,
            reason: "missing-api",
            title: `需要配置「${a.providerLabel || "模型服务"}」后才能运行`,
            desc: a.kind === "github-trending" ? "当前配置尚未就绪或已更换。你可以去 30 秒配置云端 Key / 本机 Ollama，或者切换成「免配置直出」先看基础结构化简报。" : "请前往 AI 设置确认模型服务 Key 或本机 Ollama 配置后再试跑。"
          };
          return;
        }
      } else if (a.provider === "native-pi" && !e) {
        l.value = {
          open: !0,
          job: a,
          reason: "missing-native",
          title: "当前电脑未连接本机 Pi 终端",
          desc: a.kind === "github-trending" ? "普通电脑不需要装命令行也能用！建议填入模型 Key（或接本机免费 Ollama），也可以先免配置直接抓取生成基础简报。" : "该任务指定使用本机 Pi CLI 执行，当前未检测到本机连接。"
        };
        return;
      } else if (a.provider === "auto" && !B.value && !e) {
        l.value = {
          open: !0,
          job: a,
          reason: "auto-unconfigured",
          title: a.kind === "github-trending" ? "尚未配置 AI 模型，选择本次试跑方式" : "还差一步：配置一个可用的 AI 引擎",
          desc: a.kind === "github-trending" ? "你无需安装本机 Pi 终端：既可以直接先抓今日榜单与 README 生成「结构化基础简报」（立即体验窥屏），也可以 30 秒配置模型 Key / 本机免 Key Ollama 解锁深度点评。" : "纯提示词任务需要大模型来生成回复。推荐 30 秒填入 DeepSeek / 硅基流动 / Kimi / OpenRouter Key，或连接本机免 Key Ollama。"
        };
        return;
      }
      await Pe(a);
    }
    async function lt() {
      const a = l.value.job;
      if (l.value.open = !1, !a) return;
      if (a.provider !== "auto")
        try {
          const n = a.repeat === "daily" ? ft(a.localHour, a.localMinute, Date.now()) : Math.max(a.runAt, Date.now() + 6e4);
          await q("update", {
            id: a.id,
            input: {
              provider: "auto",
              kind: a.kind === "github-trending" ? "github-trending" : "prompt",
              repeat: a.repeat,
              prompt: a.prompt,
              runAt: n,
              ...a.githubConfig ? { githubConfig: a.githubConfig } : {}
            }
          }), await A();
        } catch {
        }
      const e = r.value.find((n) => n.id === a.id) || { ...a, provider: "auto" };
      await Pe(e);
    }
    function De(a) {
      l.value.open = !1, V.value.open = !1, k.embedded ? z("openSettings", a) : g.value = "请在 AI 工作区右上角打开「设置 → 模型服务」完成配置。";
    }
    async function Pe(a) {
      if (!(!I.value || h.value || a.state === "running")) {
        h.value = !0, J.value = a.id, p.value = "", g.value = a.kind === "github-trending" ? `正在抓取 ${a.githubConfig?.since === "rising" ? "新星榜" : "增量去重"} GitHub 榜单前 ${a.githubConfig?.topN || 10} 个仓库并逐一分析…` : "正在立即执行自动化任务…";
        try {
          const e = await q("run-now", { id: a.id });
          g.value = e?.message || "执行完成。", await A(), !V.value.open && e?.item?.lastReportContent && (H.value = e.item);
        } catch (e) {
          p.value = e instanceof Error ? e.message : "执行失败。", g.value = "", await A();
        } finally {
          J.value = "", h.value = !1;
        }
      }
    }
    async function st(a) {
      if (a)
        try {
          await navigator.clipboard.writeText(a), be.value = !0, setTimeout(() => {
            be.value = !1;
          }, 1600);
        } catch {
        }
    }
    function ot(a) {
      return a.repeat === "daily" && ["paused", "failed", "unknown"].includes(a.state) || a.repeat === "once" && a.state === "paused" && a.runAt > Date.now() + 1e4;
    }
    async function he(a, e) {
      if (!(!I.value || h.value || a === "delete" && !window.confirm("删除这条自动化任务？已派发或正在执行的外部任务不会被取消。"))) {
        h.value = !0, p.value = "", g.value = "";
        try {
          await q(a, { id: e.id }), await A();
        } catch (n) {
          p.value = n instanceof Error ? n.message : "操作未确认，请先检查任务列表。", await A();
        } finally {
          h.value = !1;
        }
      }
    }
    function it(a) {
      const e = new Date(a);
      return Number.isNaN(e.getTime()) ? "时间不可用" : e.toLocaleString(void 0, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    }
    function Y(a) {
      const e = a.trim().split(/\n{2,}/);
      return e.length > 1 && e[0].length <= 80 ? { head: e[0], body: e.slice(1).join(`

`) } : { head: a.trim().split(`
`)[0].slice(0, 72) || "未命名任务", body: a.trim() };
    }
    function Be(a) {
      if (a.provider === "auto")
        return B.value ? `智能自动 · ${S.value}${R.value ? ` (${R.value})` : ""}` : k.nativeConnected || L.value ? `智能自动 · ${k.nativeAgentLabel || O.value || "本机助手"}` : a.kind === "github-trending" ? "智能自动（免配可用基础版）" : "智能自动（待配模型）";
      if (a.provider === "native-pi") return "本机 Pi Agent";
      const e = a.providerLabel || "DeepSeek";
      return a.model ? `${e} · ${a.model}` : e;
    }
    function ut(a) {
      return a === "rising" ? "新星榜" : a === "weekly" ? "本周榜" : a === "monthly" ? "本月榜" : "增量去重榜";
    }
    function He(a, e) {
      e === "local" && a[_e] && A(), e === "local" && a.byokConfigV1 && pe();
    }
    async function pe() {
      try {
        const a = await ct();
        Q.value = a.presetId, S.value = a.label || "模型服务", R.value = a.model || "", B.value = a.configured ? await gt(a) : "";
      } catch {
        B.value = "";
      }
      if (k.nativeConnected)
        L.value = !0, O.value = k.nativeAgentLabel || "本机助手";
      else
        try {
          const a = await vt(), e = a?.agents?.filter((f) => f.installed) || [], n = e.find((f) => f.id === "pi") || e[0];
          L.value = !!(n || a?.piAvailable), O.value = n ? `本机 ${n.name}` : a?.piAvailable ? "本机 Pi" : "";
        } catch {
          L.value = !1, O.value = "";
        }
    }
    function rt() {
      K.value ? K.value = !1 : k.embedded || z("close");
    }
    return Oe(
      () => k.active,
      (a) => {
        a && (pe(), A());
      }
    ), Je(async () => {
      k.embedded || Me.value?.focus(), typeof chrome < "u" && chrome.storage?.onChanged?.addListener(He), await pe(), await A();
    }), We(() => {
      se = !0, ++ee, typeof chrome < "u" && chrome.storage?.onChanged?.removeListener(He);
    }), (a, e) => (s(), o("div", {
      class: w(["schedule-overlay", { embedded: u.embedded }]),
      onClick: e[26] || (e[26] = oe((n) => !u.embedded && z("close"), ["self"])),
      onKeydown: Fe(oe(rt, ["stop"]), ["esc"])
    }, [
      t("section", {
        class: "schedule-dialog",
        role: u.embedded ? "region" : "dialog",
        "aria-modal": u.embedded ? void 0 : "true",
        "aria-labelledby": "schedule-title"
      }, [
        fe.value ? (s(), o("div", wa, [
          e[27] || (e[27] = t("span", null, "!", -1)),
          e[28] || (e[28] = t("p", null, "检测到扩展后台服务脚本尚未重载（仍在使用旧版代码），默认任务与最新能力需重启后台后生效。", -1)),
          t("button", {
            type: "button",
            onClick: Ie
          }, "🔄 立即热重载扩展")
        ])) : m("", !0),
        d.value ? (s(), o("div", Ca, [
          e[29] || (e[29] = t("span", null, "!", -1)),
          t("p", null, i(d.value), 1),
          t("button", {
            type: "button",
            disabled: j.value,
            onClick: A
          }, "重新检查", 8, _a)
        ])) : m("", !0),
        p.value ? (s(), o("div", Sa, [
          e[30] || (e[30] = t("span", null, "!", -1)),
          t("p", null, i(p.value), 1),
          t("button", {
            type: "button",
            "aria-label": "关闭操作提示",
            onClick: e[0] || (e[0] = (n) => p.value = "")
          }, "×")
        ])) : g.value ? (s(), o("div", xa, [
          e[31] || (e[31] = t("span", null, "✓", -1)),
          t("p", null, i(g.value), 1),
          t("button", {
            type: "button",
            "aria-label": "关闭提示",
            onClick: e[1] || (e[1] = (n) => g.value = "")
          }, "×")
        ])) : m("", !0),
        t("div", Aa, [
          t("header", Ma, [
            e[34] || (e[34] = t("div", { class: "auto-list-title" }, [
              t("h2", { id: "schedule-title" }, "自动化")
            ], -1)),
            t("div", Ea, [
              t("button", {
                type: "button",
                class: "pill-btn subtle with-icon",
                disabled: h.value,
                onClick: e[2] || (e[2] = (n) => z("createWithPrompt"))
              }, [
                te(we, {
                  name: "sparkles",
                  size: 14
                }),
                e[32] || (e[32] = t("span", null, "提示词创建", -1))
              ], 8, La),
              t("button", {
                type: "button",
                class: "pill-btn subtle",
                disabled: !I.value || h.value,
                onClick: e[3] || (e[3] = (n) => je(!1))
              }, [
                te(we, {
                  name: "plus",
                  size: 13
                }),
                e[33] || (e[33] = Z(" 新建 ", -1))
              ], 8, Ra),
              u.embedded ? m("", !0) : (s(), o("button", {
                key: 0,
                ref_key: "closeButton",
                ref: Me,
                type: "button",
                class: "pill-btn subtle",
                "aria-label": "关闭定时任务",
                onClick: e[4] || (e[4] = (n) => z("close"))
              }, [
                te(we, {
                  name: "close",
                  size: 14
                })
              ], 512))
            ])
          ]),
          !ge.value && j.value ? (s(), o("div", Ia, [...e[35] || (e[35] = [
            t("p", null, "正在读取自动化任务…", -1)
          ])])) : r.value.length ? (s(), o(M, { key: 2 }, [
            t("div", Na, [
              (s(!0), o(M, null, ie([
                { id: "all", label: "全部", count: ue.value.all },
                { id: "pending", label: "等待执行", count: ue.value.pending },
                { id: "running", label: "运行中", count: ue.value.running },
                { id: "completed", label: "已完成", count: ue.value.completed },
                { id: "attention", label: "需关注", count: ue.value.attention }
              ], (n) => (s(), o("button", {
                key: n.id,
                type: "button",
                role: "tab",
                "aria-selected": G.value === n.id,
                class: w({ active: G.value === n.id }),
                onClick: (f) => G.value = n.id
              }, [
                Z(i(n.label) + " ", 1),
                t("span", Pa, i(n.count), 1)
              ], 10, Da))), 128)),
              t("button", {
                type: "button",
                class: "tab-refresh",
                disabled: j.value,
                title: "刷新任务列表",
                onClick: A
              }, "↻", 8, Ba)
            ]),
            Re.value.length ? (s(), o("div", Va, [
              (s(!0), o(M, null, ie(Re.value, (n) => (s(), o("article", {
                key: n.id,
                class: "auto-job-card"
              }, [
                t("div", Fa, [
                  t("div", Ga, [
                    t("span", {
                      class: w(["state-dot", n.state])
                    }, null, 2),
                    t("strong", Ka, i(Y(n.prompt).head), 1),
                    n.isDefault || n.id === "preset-github-trending-daily" ? (s(), o("span", Ua, "默认")) : m("", !0),
                    t("span", {
                      class: w(["state-badge", n.state])
                    }, i(U(bt)(n)), 3)
                  ]),
                  Y(n.prompt).body !== Y(n.prompt).head ? (s(), o("p", za, i(Y(n.prompt).body), 1)) : m("", !0),
                  t("div", Oa, [
                    t("span", Ja, i(Be(n)), 1),
                    n.kind === "github-trending" ? (s(), o("span", Wa, " GitHub " + i(ut(n.githubConfig?.since)) + " · Top " + i(n.githubConfig?.topN || 10), 1)) : m("", !0),
                    t("span", qa, [
                      n.repeat === "daily" ? (s(), o(M, { key: 0 }, [
                        Z("↻ 每天 · ")
                      ], 64)) : m("", !0),
                      Z(" ◷ " + i(it(n.runAt)), 1)
                    ])
                  ])
                ]),
                t("div", Ya, [
                  t("div", Za, [
                    t("button", {
                      type: "button",
                      title: "打开实时窥屏",
                      onClick: (f) => Ye(n)
                    }, " 窥屏 ", 8, Qa),
                    n.peekFrames?.length ? (s(), o("button", {
                      key: 0,
                      type: "button",
                      title: "回放最近一次窥屏轨迹",
                      onClick: (f) => Ze(n)
                    }, " ▶ 回放窥屏 ", 8, Xa)) : m("", !0),
                    n.lastReportContent ? (s(), o("button", {
                      key: 1,
                      type: "button",
                      class: "report-btn",
                      onClick: (f) => H.value = n
                    }, " 📄 查看报告 ", 8, ja)) : m("", !0),
                    t("button", {
                      type: "button",
                      class: "run-now-btn",
                      disabled: !I.value || h.value || n.state === "running",
                      onClick: (f) => Ne(n)
                    }, i(J.value === n.id || n.state === "running" ? "运行中…" : "▶ 立即试跑"), 9, en),
                    t("button", {
                      type: "button",
                      disabled: !I.value || h.value || n.state === "running",
                      onClick: (f) => at(n)
                    }, " 编辑 ", 8, tn),
                    n.state === "pending" ? (s(), o("button", {
                      key: 2,
                      type: "button",
                      disabled: !I.value || h.value,
                      onClick: (f) => he("pause", n)
                    }, "暂停", 8, an)) : m("", !0),
                    ot(n) ? (s(), o("button", {
                      key: 3,
                      type: "button",
                      disabled: !I.value || h.value,
                      onClick: (f) => he("resume", n)
                    }, "恢复", 8, nn)) : m("", !0),
                    t("button", {
                      type: "button",
                      class: "danger",
                      disabled: !I.value || h.value || n.state === "running",
                      onClick: (f) => he("delete", n)
                    }, "删除", 8, ln)
                  ]),
                  n.lastResult ? (s(), o("p", {
                    key: 0,
                    class: w(["job-last-result", { err: n.state === "failed" || n.state === "unknown" }]),
                    title: n.lastResult
                  }, i(n.lastResult), 11, sn)) : m("", !0)
                ])
              ]))), 128))
            ])) : (s(), o("div", Ha, [...e[37] || (e[37] = [
              t("p", null, "当前分类暂无自动化任务。", -1)
            ])]))
          ], 64)) : (s(), o("div", Ta, [...e[36] || (e[36] = [
            t("h3", null, "暂无自动化任务", -1),
            t("p", null, "按计划定时运行提示词或 GitHub 榜单助手，执行记录也会显示在这里。", -1)
          ])]))
        ]),
        K.value ? (s(), o("aside", {
          key: 4,
          class: w(["auto-editor-drawer", U(c).class]),
          style: ce(U(c).style),
          "aria-label": "编辑自动化任务"
        }, [
          t("form", {
            class: "auto-editor-form",
            onSubmit: e[16] || (e[16] = oe((n) => nt(!1), ["prevent"]))
          }, [
            t("header", on, [
              t("h3", null, i(W.value ? "编辑自动化任务" : "新建自动化任务"), 1),
              t("button", {
                type: "button",
                class: "pill-btn subtle",
                "aria-label": "关闭抽屉",
                onClick: Te
              }, "×")
            ]),
            t("div", un, [
              ae(t("input", {
                "onUpdate:modelValue": e[5] || (e[5] = (n) => x.value = n),
                type: "text",
                class: "auto-title-input",
                maxlength: "100",
                placeholder: "任务标题（例如：GitHub 今日榜单助手）",
                "aria-label": "自动化任务标题"
              }, null, 512), [
                [de, x.value]
              ]),
              t("div", rn, [
                t("button", {
                  type: "button",
                  role: "tab",
                  "aria-selected": $.value === "prompt",
                  class: w({ active: $.value === "prompt" }),
                  onClick: e[6] || (e[6] = (n) => $.value = "prompt")
                }, " 💬 定时提示词 ", 10, dn),
                t("button", {
                  type: "button",
                  role: "tab",
                  "aria-selected": $.value === "github-trending",
                  class: w({ active: $.value === "github-trending" }),
                  onClick: et
                }, " 🔥 GitHub 榜单助手 ", 10, cn)
              ]),
              t("div", vn, [
                t("div", pn, [
                  te(Ce, {
                    modelValue: y.value,
                    "onUpdate:modelValue": e[7] || (e[7] = (n) => y.value = n),
                    class: "provider-select",
                    options: [
                      { value: "auto", label: "智能自动选择（推荐 · 优先已配模型，未配也能出基础榜单）" },
                      { value: "openai-compat", label: `${S.value} · ${R.value || u.model || "未配置模型"}` },
                      { value: "native-pi", label: "本机 Pi Agent（需本机终端）" }
                    ],
                    "aria-label": "选择执行引擎"
                  }, null, 8, ["modelValue", "options"])
                ]),
                t("p", mn, [
                  y.value === "auto" ? (s(), o(M, { key: 0 }, [
                    Z(i(B.value ? `将自动使用当前「${S.value}（${R.value || u.model}）」运行。` : k.nativeConnected || L.value ? `将自动使用「${k.nativeAgentLabel || O.value || "本机终端"}」运行。` : $.value === "github-trending" ? "即使暂未配模型，也能先抓取榜单与 README 生成基础简报；配置云端 Key 或 Ollama 后自动升级为 AI 深度点评。" : "将优先使用你配置好的模型服务或本机终端。"), 1)
                  ], 64)) : y.value === "openai-compat" && !B.value ? (s(), o(M, { key: 1 }, [
                    Z("请先在「AI 设置 → 模型服务」中选择 DeepSeek / 硅基流动 / Kimi / 智谱 / 百炼 / OpenRouter / 本机 Ollama 并保存。")
                  ], 64)) : y.value === "native-pi" ? (s(), o(M, { key: 2 }, [
                    Z("通过本机 Pi CLI 执行，需电脑已安装终端桥接与 Pi。")
                  ], 64)) : (s(), o(M, { key: 3 }, [
                    Z("将使用已配置的「" + i(S.value) + "（" + i(R.value || u.model) + "）」按计划执行。", 1)
                  ], 64))
                ])
              ]),
              $.value === "github-trending" ? (s(), o("div", gn, [
                e[41] || (e[41] = t("label", { class: "section-label" }, "GitHub 榜单抓取与分析配置", -1)),
                t("div", fn, [
                  t("div", bn, [
                    e[38] || (e[38] = t("span", { class: "gh-cfg-lbl" }, "读取榜单前 N 个仓库（自选数量）", -1)),
                    t("div", yn, [
                      (s(), o(M, null, ie([5, 10, 15, 20], (n) => t("button", {
                        key: n,
                        type: "button",
                        class: w(["topn-pill", { active: N.value === n }]),
                        onClick: (f) => N.value = n
                      }, " Top " + i(n), 11, hn)), 64)),
                      ae(t("input", {
                        "onUpdate:modelValue": e[8] || (e[8] = (n) => N.value = n),
                        type: "number",
                        min: "1",
                        max: "25",
                        class: "topn-input",
                        "aria-label": "自定义抓取数量"
                      }, null, 512), [
                        [
                          de,
                          N.value,
                          void 0,
                          { number: !0 }
                        ]
                      ])
                    ])
                  ]),
                  t("div", kn, [
                    e[39] || (e[39] = t("span", { class: "gh-cfg-lbl" }, "榜单范围", -1)),
                    te(Ce, {
                      modelValue: X.value,
                      "onUpdate:modelValue": e[9] || (e[9] = (n) => X.value = n),
                      class: "gh-cfg-select-wrap",
                      size: "sm",
                      options: [
                        { value: "dedup", label: "增量去重榜（每日新上榜）" },
                        { value: "rising", label: "新星榜（近 3 天新建）" }
                      ],
                      "aria-label": "榜单模式"
                    }, null, 8, ["modelValue"])
                  ])
                ]),
                t("label", $n, [
                  ae(t("input", {
                    "onUpdate:modelValue": e[10] || (e[10] = (n) => le.value = n),
                    type: "checkbox"
                  }, null, 512), [
                    [Ve, le.value]
                  ]),
                  e[40] || (e[40] = t("span", null, "分析完成后自动写入「资料库 → 文章（GitHub 每日榜单）」", -1))
                ])
              ])) : m("", !0),
              t("div", wn, [
                e[43] || (e[43] = t("label", { class: "section-label" }, "触发时间", -1)),
                t("div", Cn, [
                  t("div", _n, [
                    te(Ce, {
                      modelValue: T.value,
                      "onUpdate:modelValue": e[11] || (e[11] = (n) => T.value = n),
                      class: "repeat-select",
                      options: [
                        { value: "daily", label: "每天" },
                        { value: "once", label: "仅一次" }
                      ],
                      "aria-label": "重复周期"
                    }, null, 8, ["modelValue"]),
                    e[42] || (e[42] = t("span", { class: "at-label" }, "于", -1)),
                    T.value === "daily" ? (s(), o("label", Sn, [
                      ae(t("input", {
                        "onUpdate:modelValue": e[12] || (e[12] = (n) => F.value = n),
                        type: "time",
                        required: "",
                        "aria-label": "每天执行时间"
                      }, null, 512), [
                        [de, F.value]
                      ])
                    ])) : (s(), o("label", xn, [
                      ae(t("input", {
                        "onUpdate:modelValue": e[13] || (e[13] = (n) => D.value = n),
                        type: "datetime-local",
                        required: "",
                        "aria-label": "单次执行时间"
                      }, null, 512), [
                        [de, D.value]
                      ])
                    ])),
                    t("span", An, i(Qe.value), 1)
                  ])
                ])
              ]),
              t("div", Mn, [
                e[44] || (e[44] = t("label", {
                  class: "section-label",
                  for: "auto-instructions"
                }, "任务指令", -1)),
                ae(t("textarea", {
                  id: "auto-instructions",
                  ref_key: "promptInput",
                  ref: ye,
                  "onUpdate:modelValue": e[14] || (e[14] = (n) => C.value = n),
                  class: "instructions-box",
                  maxlength: "10000",
                  rows: "4",
                  placeholder: "描述希望自动化执行的指令内容…"
                }, null, 512), [
                  [de, C.value]
                ])
              ]),
              t("label", En, [
                ae(t("input", {
                  "onUpdate:modelValue": e[15] || (e[15] = (n) => P.value = n),
                  type: "checkbox"
                }, null, 512), [
                  [Ve, P.value]
                ]),
                e[45] || (e[45] = t("span", null, "确认启用（浏览器开启时按本机时间触发；列表上可随时点「▶ 立即试跑」）", -1))
              ])
            ]),
            t("footer", Ln, [
              t("button", {
                type: "button",
                class: "pill-btn subtle",
                onClick: Te
              }, "取消"),
              t("button", {
                type: "submit",
                class: "pill-btn primary",
                disabled: !Le.value
              }, i(h.value ? "保存中…" : W.value ? "保存修改" : "创建任务"), 9, Rn)
            ])
          ], 32)
        ], 6)) : m("", !0),
        H.value ? (s(), o("aside", {
          key: 5,
          class: w(["auto-report-drawer", U(c).class]),
          style: ce(U(c).style),
          "aria-label": "自动化执行报告"
        }, [
          t("header", In, [
            t("div", null, [
              t("strong", null, i(Y(H.value.prompt).head), 1),
              t("small", null, i(Be(H.value)) + " · " + i(H.value.lastResult || "最新生成报告"), 1)
            ]),
            t("div", Tn, [
              t("button", {
                type: "button",
                class: "pill-btn subtle",
                onClick: e[17] || (e[17] = (n) => st(H.value.lastReportContent))
              }, i(be.value ? "✓ 已复制" : "复制全文"), 1),
              t("button", {
                type: "button",
                class: "pill-btn subtle",
                onClick: e[18] || (e[18] = (n) => H.value = null)
              }, "关闭")
            ])
          ]),
          t("div", Nn, [
            te(pt, {
              content: H.value.lastReportContent || ""
            }, null, 8, ["content"])
          ])
        ], 6)) : m("", !0),
        V.value.open ? (s(), dt(ha, {
          key: 6,
          mode: V.value.mode,
          "job-id": V.value.jobId,
          "job-title": V.value.jobTitle,
          "replay-frames": V.value.replayFrames,
          running: !!J.value,
          "backend-stale": fe.value,
          onClose: e[19] || (e[19] = (n) => V.value.open = !1),
          onRunNow: e[20] || (e[20] = (n) => {
            const f = r.value.find((_) => _.id === n);
            f && Ne(f);
          }),
          onReloadExtension: Ie
        }, null, 8, ["mode", "job-id", "job-title", "replay-frames", "running", "backend-stale"])) : m("", !0),
        l.value.open ? (s(), o("div", {
          key: 7,
          class: "guide-overlay",
          onClick: e[24] || (e[24] = oe((n) => l.value.open = !1, ["self"])),
          onKeydown: e[25] || (e[25] = Fe(oe((n) => l.value.open = !1, ["stop"]), ["esc"]))
        }, [
          t("section", {
            class: w(["guide-dialog", U(b).class]),
            style: ce(U(b).style),
            role: "dialog",
            "aria-modal": "true",
            "aria-label": l.value.title
          }, [
            t("header", Pn, [
              t("h3", null, i(l.value.title), 1),
              t("button", {
                type: "button",
                class: "pill-btn subtle",
                "aria-label": "关闭引导",
                onClick: e[21] || (e[21] = (n) => l.value.open = !1)
              }, "✕")
            ]),
            t("p", Bn, i(l.value.desc), 1),
            t("div", Hn, [
              l.value.job?.kind === "github-trending" ? (s(), o("button", {
                key: 0,
                type: "button",
                class: "pill-btn primary",
                onClick: lt
              }, i(l.value.reason === "auto-unconfigured" ? "直接抓取并生成基础简报（立即体验）" : "改用智能自动并生成基础简报"), 1)) : m("", !0),
              t("button", {
                type: "button",
                class: w(["pill-btn", { primary: l.value.job?.kind !== "github-trending" }]),
                onClick: e[22] || (e[22] = (n) => De("deepseek"))
              }, " 配置模型 Key / 本机 Ollama（推荐 · 30 秒可用） ", 2),
              t("button", {
                type: "button",
                class: "pill-btn subtle",
                onClick: e[23] || (e[23] = (n) => De("native"))
              }, " 配置本机终端引擎（开发者） ")
            ])
          ], 14, Dn)
        ], 32)) : m("", !0)
      ], 8, $a)
    ], 42, ka));
  }
}), qn = /* @__PURE__ */ qe(Vn, [["__scopeId", "data-v-1db11f8f"]]);
export {
  qn as default
};
