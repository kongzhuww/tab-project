import { d as Be, w as He, o as Fe, D as Ve, e as l, f as o, j as ae, g as t, p as x, t as i, i as g, F as L, h as ne, n as nt, q as c, s as ee, x as ke, l as j, u as lt, m as K, v as ie, S as be, M as Ie, A as st, k as ot, B as Te } from "./vendor-vue-B7rxKSVJ.js";
import { l as it } from "./byok.service-CHrbFSQM.js";
import { p as ut } from "./native-bridge.service-C9gVKPWe.js";
import rt from "./MessageMarkdown-4G654ZN5.js";
import { _ as Ke } from "./_plugin-vue_export-helper-5cqEDKY9.js";
const ye = "aiWorkspaceSchedulesV1", de = "aiScheduleLivePeekV1", dt = "sched-auto-fallback-v6";
function Ne(r) {
  return r === "deepseek" || r === "openai-compat";
}
async function De(r) {
  const S = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(r));
  return Array.from(new Uint8Array(S), (u) => u.toString(16).padStart(2, "0")).join("");
}
async function vt(r) {
  return r.presetId === "deepseek" && r.key ? De(r.key) : De(`${r.baseUrl || ""}::${r.key || ""}`);
}
function ct(r, S, u) {
  const b = new Date(u);
  return b.setHours(r, S, 0, 0), b.getTime() <= u && b.setDate(b.getDate() + 1), b.getTime();
}
function Pe(r) {
  if (r === void 0) return [];
  if (!Array.isArray(r) || r.length > 100 || r.some((u) => !u || typeof u.id != "string" || !["auto", "deepseek", "openai-compat", "native-pi", "multica"].includes(u.provider) || typeof u.prompt != "string" || u.prompt.length > 1e4 || !Number.isFinite(u.runAt) || !Number.isFinite(u.createdAt) || !Number.isInteger(u.localHour) || u.localHour < 0 || u.localHour > 23 || !Number.isInteger(u.localMinute) || u.localMinute < 0 || u.localMinute > 59 || !["once", "daily"].includes(u.repeat) || !["pending", "running", "completed", "failed", "unknown", "paused", "skipped"].includes(u.state))) throw new Error("定时任务数据格式异常，未覆盖原数据。");
  const S = r.filter((u) => u.provider === "auto" || u.provider === "deepseek" || u.provider === "openai-compat" || u.provider === "native-pi");
  for (const u of S) {
    if (u.state === "running" && (typeof u.runId != "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(u.runId) || !Number.isFinite(u.startedAt))) throw new Error("定时任务运行记录格式异常，未覆盖原数据。");
    if (u.notificationPending && (typeof u.notificationPending.runId != "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(u.notificationPending.runId) || !["success", "error", "unknown", "skipped"].includes(u.notificationPending.outcome))) throw new Error("定时任务通知记录格式异常，未覆盖原数据。");
  }
  return S;
}
function pt(r) {
  return { pending: "等待执行", running: "执行中", completed: "已执行", failed: "失败 · 已停止", unknown: "结果未确认", paused: "已暂停", skipped: "已跳过" }[r.state];
}
class he extends Error {
  constructor() {
    super("未收到定时后台的确认。请在扩展管理页重新加载扩展并刷新页面；操作结果未确认，请勿重复提交。"), this.name = "ScheduleBackendUnavailable";
  }
}
async function mt(r, S, u = {}) {
  if (!r?.sendMessage) throw new he();
  let b;
  try {
    b = await r.sendMessage({ type: `ai-schedule:${S}`, ...u });
  } catch {
    throw new he();
  }
  if (!b || typeof b.ok != "boolean") throw new he();
  if (!b.ok) throw new Error(typeof b.error == "string" && b.error ? b.error : "后台拒绝操作，结果未确认，请先检查任务列表。");
  return b.result;
}
const gt = {
  class: "speek-window",
  role: "dialog",
  "aria-modal": "true",
  "aria-label": "自动化任务实时窥屏监视器"
}, ft = { class: "speek-win-bar" }, bt = { class: "speek-win-left" }, yt = {
  key: 0,
  class: "speek-action-text"
}, ht = { class: "speek-win-controls" }, kt = ["disabled"], $t = { class: "speek-step-count" }, wt = {
  key: 0,
  class: "speek-stale-bar",
  role: "alert"
}, _t = {
  key: 1,
  class: "speek-empty"
}, Ct = ["disabled"], Mt = {
  key: 2,
  class: "speek-workspace"
}, xt = { class: "sim-address-bar" }, Lt = { class: "sim-url" }, St = { class: "sim-body" }, Et = {
  key: 0,
  class: "sim-sidebar",
  "data-peek-target": "source"
}, At = { class: "sim-side-head" }, Rt = { key: 0 }, It = {
  key: 0,
  class: "sim-side-loading"
}, Tt = {
  key: 1,
  class: "sim-repo-list"
}, Nt = ["data-peek-target"], Dt = { class: "sim-rank" }, Pt = { class: "sim-repo-mini" }, Bt = ["title"], Ht = { class: "sim-repo-sub" }, Ft = { key: 0 }, Vt = { class: "sim-state-mark" }, Kt = { class: "sim-canvas" }, Gt = {
  key: 0,
  class: "sim-repo-banner"
}, Ut = { class: "sim-banner-top" }, Ot = { class: "sim-banner-stats" }, zt = { key: 0 }, Jt = {
  key: 1,
  class: "today"
}, Wt = { class: "sim-banner-desc" }, qt = {
  key: 1,
  class: "sim-repo-banner placeholder"
}, Yt = { class: "sim-banner-desc" }, Zt = {
  class: "sim-readme-box",
  "data-peek-target": "readme-panel"
}, Qt = { class: "sim-box-head" }, Xt = { key: 0 }, jt = { class: "sim-readme-pre" }, ea = { class: "sim-box-head" }, ta = { class: "sim-ai-badges" }, aa = {
  key: 0,
  class: "sim-chip save",
  "data-peek-target": "library-save"
}, na = {
  key: 1,
  class: "sim-chip done",
  "data-peek-target": "report-done"
}, la = {
  key: 0,
  class: "sim-ai-status"
}, sa = {
  key: 1,
  class: "sim-report-preview"
}, oa = { class: "speek-cursor-tag" }, ia = {
  class: "speek-timeline",
  "aria-label": "行为时间轴"
}, ua = {
  key: 0,
  class: "speek-tl-list"
}, ra = ["onClick"], da = { class: "speek-tl-idx" }, va = { class: "speek-tl-label" }, ca = {
  key: 1,
  class: "speek-tl-list"
}, pa = { class: "speek-tl-idx" }, ma = { class: "speek-tl-label" }, ga = /* @__PURE__ */ Be({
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
  setup(r, { emit: S }) {
    const u = r, b = S, D = c(null), k = c(null), h = c(0), $ = c(!0);
    let Y = null, N = null;
    const A = c({ x: 80, y: 80, visible: !1 }), y = c(0), s = ee(() => {
      if (u.mode === "replay") {
        const v = u.replayFrames || [];
        return v.length ? v[Math.min(h.value, v.length - 1)] || v[0] : null;
      }
      return k.value;
    }), P = ee(() => {
      const v = s.value?.timelineSteps;
      return Array.isArray(v) && v.length ? v : s.value?.cursorLabel ? [s.value.cursorLabel] : [];
    });
    async function G() {
      await ke();
      const v = D.value, d = s.value;
      if (!v || !d) {
        A.value.visible = !1;
        return;
      }
      const p = v.getBoundingClientRect(), m = v.querySelector(`[data-peek-target="${d.cursorTarget}"]`);
      if (!m) {
        A.value = { x: Math.round(p.width * 0.45), y: Math.round(p.height * 0.4), visible: !0 };
        return;
      }
      const I = m.getBoundingClientRect(), Q = Math.max(16, Math.min(p.width - 150, I.left - p.left + Math.min(I.width * 0.36, 95))), le = Math.max(16, Math.min(p.height - 36, I.top - p.top + Math.min(I.height * 0.45, 42)));
      A.value = { x: Math.round(Q), y: Math.round(le), visible: !0 }, y.value++;
    }
    He(s, () => {
      G();
    }, { immediate: !0, deep: !0 });
    function Z() {
      Y && (clearInterval(Y), Y = null);
    }
    function C() {
      if (Z(), u.mode !== "replay") return;
      const v = u.replayFrames || [];
      v.length <= 1 || (Y = setInterval(() => {
        $.value && (h.value < v.length - 1 ? h.value++ : $.value = !1);
      }, 1100));
    }
    function w() {
      const v = u.replayFrames || [];
      v.length && (!$.value && h.value >= v.length - 1 && (h.value = 0), $.value = !$.value);
    }
    function z(v) {
      if (!v || u.jobId && v.jobId !== u.jobId) return;
      const d = k.value;
      d && d.updatedAt === v.updatedAt && d.phase === v.phase && d.cursorTarget === v.cursorTarget && d.cursorLabel === v.cursorLabel && d.active === v.active && d.activeRepoIndex === v.activeRepoIndex && (d.timelineSteps?.length || 0) === (v.timelineSteps?.length || 0) || (k.value = v);
    }
    async function R() {
      if (!(u.mode !== "live" || typeof chrome > "u" || !chrome.storage?.local))
        try {
          const v = await chrome.storage.local.get(de);
          z(v?.[de]);
        } catch {
        }
    }
    function B(v, d) {
      u.mode !== "live" || d !== "local" || !v[de] || z(v[de].newValue);
    }
    function U(v) {
      v.key === "Escape" && (v.stopPropagation(), b("close"));
    }
    function E() {
      !document.hidden && u.mode === "live" && R();
    }
    return Fe(() => {
      document.addEventListener("keydown", U), document.addEventListener("visibilitychange", E), window.addEventListener("resize", G), u.mode === "live" ? (R(), typeof chrome < "u" && chrome.storage?.onChanged?.addListener ? chrome.storage.onChanged.addListener(B) : N = setInterval(() => {
        document.hidden || R();
      }, 1500)) : (h.value = 0, $.value = !0, C()), G();
    }), Ve(() => {
      Z(), N && (clearInterval(N), N = null), document.removeEventListener("keydown", U), document.removeEventListener("visibilitychange", E), window.removeEventListener("resize", G), typeof chrome < "u" && chrome.storage?.onChanged?.removeListener && chrome.storage.onChanged.removeListener(B);
    }), (v, d) => (l(), o("div", {
      class: "speek-overlay",
      onClick: d[4] || (d[4] = ae((p) => b("close"), ["self"]))
    }, [
      t("section", gt, [
        t("header", ft, [
          t("div", bt, [
            t("span", {
              class: x(["speek-status-badge", { live: r.mode === "live" && s.value?.active }])
            }, [
              d[5] || (d[5] = t("i", { class: "speek-status-dot" }, null, -1)),
              t("span", null, i(r.mode === "live" ? s.value?.active ? "LIVE 实况窥屏" : "最近一次实况" : "历史轨迹回放"), 1)
            ], 2),
            t("strong", null, i(s.value?.jobTitle || r.jobTitle || "自动化任务"), 1),
            s.value ? (l(), o("span", yt, i(s.value.cursorLabel), 1)) : g("", !0)
          ]),
          t("div", ht, [
            r.mode === "live" && r.jobId ? (l(), o("button", {
              key: 0,
              type: "button",
              class: "speek-ctl-btn",
              disabled: r.running || !!s.value?.active,
              onClick: d[0] || (d[0] = (p) => b("runNow", r.jobId))
            }, i(r.running || s.value?.active ? "执行中…" : "▶ 立即试跑"), 9, kt)) : g("", !0),
            r.mode === "replay" && (r.replayFrames?.length || 0) > 1 ? (l(), o(L, { key: 1 }, [
              t("button", {
                type: "button",
                class: "speek-ctl-btn",
                onClick: w
              }, i($.value ? "暂停" : h.value >= (r.replayFrames?.length || 1) - 1 ? "重播" : "继续"), 1),
              t("span", $t, i(h.value + 1) + " / " + i(r.replayFrames?.length), 1)
            ], 64)) : g("", !0),
            t("button", {
              type: "button",
              class: "speek-close-btn",
              "aria-label": "关闭监视器",
              onClick: d[1] || (d[1] = (p) => b("close"))
            }, "×")
          ])
        ]),
        r.mode === "live" && r.backendStale ? (l(), o("div", wt, [
          d[6] || (d[6] = t("span", null, "检测到扩展后台 `background.js` 尚未重载，实况窥屏需要重启后台后推送。", -1)),
          t("button", {
            type: "button",
            class: "speek-ctl-btn",
            onClick: d[2] || (d[2] = (p) => b("reloadExtension"))
          }, "🔄 立即热重载扩展")
        ])) : g("", !0),
        s.value ? (l(), o("div", Mt, [
          t("div", {
            ref_key: "stageRef",
            ref: D,
            class: "speek-stage"
          }, [
            t("div", xt, [
              d[9] || (d[9] = t("span", { class: "sim-lock" }, "GitHub · 自动化视野仿真", -1)),
              t("span", Lt, i(s.value.activeRepo?.fullName ? `github.com/${s.value.activeRepo.fullName}` : s.value.kind === "github-trending" ? "github.com/trending" : "workspace://automation"), 1)
            ]),
            t("div", St, [
              s.value.kind === "github-trending" ? (l(), o("aside", Et, [
                t("div", At, [
                  d[10] || (d[10] = t("strong", null, "今日榜单目录", -1)),
                  s.value.repos?.length ? (l(), o("small", Rt, i(s.value.repos.length) + " 个", 1)) : g("", !0)
                ]),
                s.value.repos?.length ? (l(), o("div", Tt, [
                  (l(!0), o(L, null, ne(s.value.repos, (p, m) => (l(), o("div", {
                    key: p.fullName,
                    class: x(["sim-repo-row", { active: m === s.value.activeRepoIndex, done: p.status === "done" }]),
                    "data-peek-target": m === s.value.activeRepoIndex ? "repo-card" : void 0
                  }, [
                    t("span", Dt, "#" + i(p.rank), 1),
                    t("div", Pt, [
                      t("div", {
                        class: "sim-repo-name",
                        title: p.fullName
                      }, i(p.fullName.split("/")[1] || p.fullName), 9, Bt),
                      t("div", Ht, [
                        t("span", null, i(p.language || "Code"), 1),
                        p.todayStars ? (l(), o("span", Ft, "+" + i(p.todayStars) + "★", 1)) : g("", !0)
                      ])
                    ]),
                    t("span", Vt, i(p.status === "done" ? "✓" : m === s.value.activeRepoIndex ? "👁" : "·"), 1)
                  ], 10, Nt))), 128))
                ])) : (l(), o("div", It, "正在拉取排行榜…"))
              ])) : g("", !0),
              t("main", Kt, [
                s.value.kind === "github-trending" ? (l(), o(L, { key: 0 }, [
                  s.value.activeRepo ? (l(), o("div", Gt, [
                    t("div", Ut, [
                      t("strong", null, "#" + i(s.value.activeRepo.rank) + " " + i(s.value.activeRepo.fullName), 1),
                      t("div", Ot, [
                        s.value.activeRepo.language ? (l(), o("span", zt, i(s.value.activeRepo.language), 1)) : g("", !0),
                        t("span", null, "★ " + i(s.value.activeRepo.stars), 1),
                        s.value.activeRepo.todayStars ? (l(), o("span", Jt, "+" + i(s.value.activeRepo.todayStars) + " today", 1)) : g("", !0)
                      ])
                    ]),
                    t("p", Wt, i(s.value.activeRepo.description || "暂无官方简介"), 1)
                  ])) : (l(), o("div", qt, [
                    t("strong", null, i(s.value.sourceLabel || "正在准备 GitHub 今日榜单"), 1),
                    t("p", Yt, i(s.value.cursorLabel), 1)
                  ])),
                  t("div", Zt, [
                    t("div", Qt, [
                      d[11] || (d[11] = t("span", null, "README.md 实读视窗", -1)),
                      s.value.activeRepo ? (l(), o("small", Xt, i(s.value.activeRepo.readmeExcerpt ? "已读取正文" : "打开仓库主页…"), 1)) : g("", !0)
                    ]),
                    t("pre", jt, i(s.value.activeRepo?.readmeExcerpt || "等待依次打开仓库并读取 README 说明…"), 1)
                  ])
                ], 64)) : g("", !0),
                t("div", {
                  class: x(["sim-ai-box", { active: ["analyzing", "saving", "done"].includes(s.value.phase) }]),
                  "data-peek-target": "ai-panel"
                }, [
                  t("div", ea, [
                    t("span", null, i(s.value.provider === "native-pi" ? "本机 Pi Agent 综合研判" : `${s.value.providerLabel || (s.value.provider === "auto" ? "智能引擎" : "DeepSeek")} 综合研判`), 1),
                    t("div", ta, [
                      s.value.phase === "saving" || s.value.phase === "done" ? (l(), o("span", aa, i(s.value.phase === "saving" ? "正在写入资料库…" : "✓ 已写入资料库"), 1)) : g("", !0),
                      s.value.phase === "done" ? (l(), o("span", na, " ✓ 报告已完成 ")) : g("", !0)
                    ])
                  ]),
                  s.value.reportPreview ? (l(), o("pre", sa, i(s.value.reportPreview), 1)) : (l(), o("p", la, i(s.value.phase === "analyzing" ? "正在结合刚才通读的所有 README 逐个评估价值并生成中文介绍报告…" : s.value.phase === "error" ? s.value.cursorLabel : "将在通读完所有候选仓库后，统一对比筛选并撰写详细介绍…"), 1))
                ], 2)
              ])
            ]),
            A.value.visible ? (l(), o("div", {
              key: 0,
              class: "speek-cursor",
              style: nt({ transform: `translate3d(${A.value.x}px, ${A.value.y}px, 0)` })
            }, [
              (l(), o("span", {
                key: y.value,
                class: "speek-cursor-ripple"
              })),
              d[12] || (d[12] = t("svg", {
                class: "speek-cursor-arrow",
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                t("path", {
                  d: "M4.5 3.5l14.5 7.2-6.2 1.8-3.1 5.9L4.5 3.5z",
                  fill: "#6366f1",
                  stroke: "#ffffff",
                  "stroke-width": "1.6",
                  "stroke-linejoin": "round"
                })
              ], -1)),
              t("span", oa, i(s.value.cursorLabel), 1)
            ], 4)) : g("", !0)
          ], 512),
          t("aside", ia, [
            d[13] || (d[13] = t("div", { class: "speek-tl-head" }, "AI 行为时间轴", -1)),
            r.mode === "replay" && r.replayFrames?.length ? (l(), o("div", ua, [
              (l(!0), o(L, null, ne(r.replayFrames, (p, m) => (l(), o("button", {
                key: m,
                type: "button",
                class: x(["speek-tl-item", { active: m === h.value, done: m < h.value }]),
                onClick: (I) => {
                  h.value = m, $.value = !1;
                }
              }, [
                t("span", da, i(m + 1), 1),
                t("span", va, i(p.cursorLabel), 1)
              ], 10, ra))), 128))
            ])) : (l(), o("div", ca, [
              (l(!0), o(L, null, ne(P.value, (p, m) => (l(), o("div", {
                key: `tl-${m}`,
                class: x(["speek-tl-item", m === P.value.length - 1 ? "active" : "done"])
              }, [
                t("span", pa, i(m === P.value.length - 1 && s.value.active ? "•" : m + 1), 1),
                t("span", ma, i(p), 1)
              ], 2))), 128))
            ]))
          ])
        ])) : (l(), o("div", _t, [
          d[7] || (d[7] = t("h3", null, "暂无可展示的窥屏实况", -1)),
          d[8] || (d[8] = t("p", null, "点击上方或下方「立即试跑」，从连接 GitHub Trending、逐个打开仓库阅读 README 到总结出报告的每一步都会在这里实时上演。", -1)),
          r.mode === "live" && r.jobId ? (l(), o("button", {
            key: 0,
            type: "button",
            class: "speek-ctl-btn",
            style: { "margin-top": "12px" },
            disabled: r.running,
            onClick: d[3] || (d[3] = (p) => b("runNow", r.jobId))
          }, i(r.running ? "执行中…" : "▶ 立即试跑"), 9, Ct)) : g("", !0)
        ]))
      ])
    ]));
  }
}), fa = /* @__PURE__ */ Ke(ga, [["__scopeId", "data-v-c5c9365f"]]), ba = ["onKeydown"], ya = ["role", "aria-modal"], ha = {
  key: 0,
  class: "auto-banner warning",
  role: "alert"
}, ka = {
  key: 1,
  class: "auto-banner warning",
  role: "alert"
}, $a = ["disabled"], wa = {
  key: 2,
  class: "auto-banner warning",
  role: "alert"
}, _a = {
  key: 3,
  class: "auto-banner success",
  role: "status"
}, Ca = { class: "auto-list-shell" }, Ma = { class: "auto-list-head" }, xa = { class: "auto-head-actions" }, La = ["disabled"], Sa = ["disabled"], Ea = {
  key: 0,
  class: "auto-landing-empty",
  role: "status"
}, Aa = {
  key: 1,
  class: "auto-landing-empty"
}, Ra = {
  class: "auto-filter-tabs",
  role: "tablist"
}, Ia = ["aria-selected", "onClick"], Ta = { class: "tab-num" }, Na = ["disabled"], Da = {
  key: 0,
  class: "auto-landing-empty"
}, Pa = {
  key: 1,
  class: "auto-job-list"
}, Ba = { class: "job-main" }, Ha = { class: "job-top-line" }, Fa = { class: "job-headline" }, Va = {
  key: 0,
  class: "default-badge"
}, Ka = {
  key: 0,
  class: "job-body"
}, Ga = { class: "job-meta-row" }, Ua = { class: "meta-chip" }, Oa = {
  key: 0,
  class: "meta-chip gh-chip"
}, za = { class: "meta-time" }, Ja = { class: "job-side" }, Wa = { class: "job-controls" }, qa = ["onClick"], Ya = ["onClick"], Za = ["onClick"], Qa = ["disabled", "onClick"], Xa = ["disabled", "onClick"], ja = ["disabled", "onClick"], en = ["disabled", "onClick"], tn = ["disabled", "onClick"], an = ["title"], nn = {
  key: 4,
  class: "auto-editor-drawer",
  "aria-label": "编辑自动化任务"
}, ln = { class: "auto-editor-head" }, sn = { class: "auto-editor-body" }, on = {
  class: "auto-mode-tabs",
  role: "tablist"
}, un = ["aria-selected"], rn = ["aria-selected"], dn = { class: "auto-context-row" }, vn = { class: "auto-selectors" }, cn = { class: "select-pill" }, pn = { value: "openai-compat" }, mn = { class: "auto-subhint" }, gn = {
  key: 0,
  class: "auto-section github-cfg-card"
}, fn = { class: "gh-cfg-row" }, bn = { class: "gh-cfg-field" }, yn = { class: "gh-topn-pills" }, hn = ["onClick"], kn = { class: "gh-cfg-field" }, $n = {
  class: "auto-confirm",
  style: { "margin-top": "4px" }
}, wn = { class: "auto-section" }, _n = { class: "trigger-card" }, Cn = { class: "trigger-controls" }, Mn = { class: "control-pill" }, xn = {
  key: 0,
  class: "control-pill"
}, Ln = {
  key: 1,
  class: "control-pill"
}, Sn = { class: "tz-label" }, En = { class: "auto-section" }, An = { class: "auto-confirm" }, Rn = { class: "auto-editor-foot" }, In = ["disabled"], Tn = {
  key: 5,
  class: "auto-report-drawer",
  "aria-label": "自动化执行报告"
}, Nn = { class: "auto-report-head" }, Dn = { class: "auto-head-actions" }, Pn = { class: "auto-report-body" }, Bn = ["aria-label"], Hn = { class: "guide-head" }, Fn = { class: "guide-desc" }, Vn = { class: "guide-actions" }, Kn = /* @__PURE__ */ Be({
  __name: "AiSchedulePanel",
  props: {
    model: {},
    embedded: { type: Boolean },
    active: { type: Boolean },
    nativeConnected: { type: Boolean },
    nativeAgentLabel: {}
  },
  emits: ["close", "createWithPrompt", "openSettings"],
  setup(r, { emit: S }) {
    const u = r, b = S, D = c("daily"), k = c("auto"), h = c("云端/兼容模型"), $ = c(""), Y = c("deepseek"), N = c(!1), A = c(""), y = c({ open: !1, job: null, reason: "auto-unconfigured", title: "", desc: "" }), s = c("prompt"), P = c(10), G = c("dedup"), Z = c(!0), C = c(""), w = c(""), z = c("09:00"), R = c(ue()), B = c(!0), U = c("all"), E = c([]), v = c(""), d = c(""), p = c(""), m = c(!1), I = c(""), Q = c(!0), le = c(!1), T = c(!1), ve = c(!1), H = c(""), O = c(!1), J = c(null), F = c(null), ce = c(!1), V = c({ open: !1, mode: "live" });
    function Ge(a) {
      V.value = {
        open: !0,
        mode: "live",
        jobId: a.id,
        jobTitle: q(a.prompt).head
      };
    }
    function Ue(a) {
      V.value = {
        open: !0,
        mode: "replay",
        jobId: a.id,
        jobTitle: q(a.prompt).head,
        replayFrames: a.peekFrames || []
      };
    }
    const $e = c(null), pe = c(null), Oe = ee(() => {
      const a = -(/* @__PURE__ */ new Date()).getTimezoneOffset(), e = a >= 0 ? "+" : "-", n = Math.abs(a), f = Math.floor(n / 60), _ = n % 60;
      return _ ? `GMT${e}${f}:${String(_).padStart(2, "0")}` : `GMT${e}${f}`;
    });
    function ue() {
      const a = new Date(Date.now() + 36e5);
      a.setSeconds(0, 0);
      const e = (n) => String(n).padStart(2, "0");
      return `${a.getFullYear()}-${e(a.getMonth() + 1)}-${e(a.getDate())}T${e(a.getHours())}:${e(a.getMinutes())}`;
    }
    function ze(a) {
      const e = /^(\d{1,2}):(\d{2})$/.exec(a.trim()), n = e ? Math.min(23, Math.max(0, Number(e[1]))) : 9, f = e ? Math.min(59, Math.max(0, Number(e[2]))) : 0, _ = /* @__PURE__ */ new Date();
      return _.setHours(n, f, 0, 0), _.getTime() <= Date.now() + 15e3 && _.setDate(_.getDate() + 1), _.getTime();
    }
    const we = ee(() => {
      const a = C.value.trim(), e = w.value.trim();
      return a && e ? `${a}

${e}` : e || a;
    }), _e = ee(
      () => T.value && !m.value && B.value && !!we.value && (D.value === "daily" ? !!z.value : !!R.value) && (k.value !== "openai-compat" || !!H.value)
    ), se = ee(() => {
      const a = {
        all: E.value.length,
        pending: 0,
        running: 0,
        completed: 0,
        attention: 0
      };
      for (const e of E.value)
        e.state === "pending" ? a.pending++ : e.state === "running" ? a.running++ : e.state === "completed" ? a.completed++ : a.attention++;
      return a;
    }), Ce = ee(() => U.value === "all" ? E.value : U.value === "attention" ? E.value.filter((a) => !["pending", "running", "completed"].includes(a.state)) : E.value.filter((a) => a.state === U.value));
    let X = 0, te = !1;
    async function W(a, e = {}) {
      return mt(typeof chrome > "u" ? null : chrome.runtime, a, e);
    }
    async function M() {
      const a = ++X;
      Q.value = !0;
      try {
        const [e, n] = await Promise.all([
          W("list"),
          W("stamp").catch(() => null)
        ]);
        if (!Array.isArray(e)) throw new Error("后台返回的任务列表格式异常，未覆盖本机记录。");
        const f = Pe(e);
        if (te || a !== X) return;
        E.value = f, le.value = !0, T.value = !0, ve.value = typeof chrome < "u" && n?.stamp !== dt, v.value = "", f.length > 0 && !C.value.trim() && !w.value.trim() && (O.value = !1);
      } catch (e) {
        if (te || a !== X) return;
        T.value = !1;
        const n = e instanceof Error ? e.message : "定时任务读取失败。";
        try {
          if (typeof chrome > "u" || !chrome.storage?.local) throw new Error("本机存储不可用");
          const f = await chrome.storage.local.get(ye), _ = Pe(f[ye]);
          if (te || a !== X) return;
          E.value = _, le.value = !0, v.value = `${n} 当前为本机只读预览，不能确认实际执行状态。`, _.length > 0 && !C.value.trim() && !w.value.trim() && (O.value = !1);
        } catch {
          if (te || a !== X) return;
          v.value = `${n} 本机记录也无法读取，已有任务未被修改。`;
        }
      } finally {
        !te && a === X && (Q.value = !1);
      }
    }
    function Me() {
      typeof chrome < "u" && chrome.runtime?.reload && chrome.runtime.reload();
    }
    function Je(a = !1) {
      d.value = "", p.value = "", J.value = null, k.value = "auto", s.value = "prompt", B.value = !0, R.value || (R.value = ue()), a && !w.value.trim() && (C.value = C.value.trim() || "早间汇总", w.value = "汇总昨日项目变更、新增任务与重要更新。"), O.value = !0, ke(() => pe.value?.focus());
    }
    function We() {
      s.value = "github-trending", !C.value.trim() && !w.value.trim() && (C.value = "GitHub 今日榜单精选助手", w.value = "每天抓取 GitHub 今日 Trending 榜前 10 个仓库，全部通读 README 与说明后判断哪些真正有作用，并逐一介绍一遍。");
    }
    function qe(a) {
      const e = new Date(a);
      if (Number.isNaN(e.getTime())) return ue();
      const n = (f) => String(f).padStart(2, "0");
      return `${e.getFullYear()}-${n(e.getMonth() + 1)}-${n(e.getDate())}T${n(e.getHours())}:${n(e.getMinutes())}`;
    }
    function Ye(a) {
      d.value = "", p.value = "", J.value = a.id, k.value = a.provider === "auto" ? "auto" : Ne(a.provider) ? "openai-compat" : "native-pi", s.value = a.kind === "github-trending" ? "github-trending" : "prompt", D.value = a.repeat;
      const e = (f) => String(f).padStart(2, "0");
      z.value = `${e(a.localHour)}:${e(a.localMinute)}`, R.value = qe(Math.max(a.runAt, Date.now() + 6e4));
      const n = q(a.prompt);
      n.body !== n.head ? (C.value = n.head, w.value = n.body) : (C.value = "", w.value = a.prompt), P.value = a.githubConfig?.topN || 10, G.value = a.githubConfig?.since === "rising" ? "rising" : "dedup", Z.value = a.githubConfig?.saveToLibrary !== !1, B.value = !0, O.value = !0, ke(() => pe.value?.focus());
    }
    function xe() {
      d.value = "", J.value = null, C.value = "", w.value = "", s.value = "prompt", B.value = !1, O.value = !1;
    }
    async function Ze(a = !1) {
      if (!_e.value) return;
      d.value = "", p.value = "";
      const e = D.value === "daily" ? ze(z.value) : new Date(R.value).getTime();
      if (!Number.isFinite(e) || e <= Date.now() + 1e4) {
        d.value = "请选择至少 10 秒之后的时间。";
        return;
      }
      const n = Math.max(1, Math.min(25, Math.round(Number(P.value) || 10))), _ = {
        provider: k.value === "auto" ? "auto" : k.value === "openai-compat" ? Y.value === "deepseek" ? "deepseek" : "openai-compat" : "native-pi",
        kind: s.value,
        repeat: D.value,
        prompt: we.value,
        runAt: e,
        ...k.value === "auto" ? { providerLabel: "智能自动" } : {},
        ...k.value === "openai-compat" ? {
          providerLabel: h.value,
          model: $.value || u.model,
          keyFingerprint: H.value
        } : {},
        ...s.value === "github-trending" ? {
          githubConfig: {
            topN: n,
            since: G.value,
            focus: w.value.trim(),
            saveToLibrary: Z.value
          }
        } : {}
      };
      m.value = !0;
      try {
        const oe = !!J.value, ge = oe ? await W("update", { id: J.value, input: _ }) : await W("create", { input: _ });
        if (J.value = null, C.value = "", w.value = "", R.value = ue(), B.value = !1, O.value = !1, a && ge?.id) {
          I.value = ge.id, p.value = s.value === "github-trending" ? `已保存任务，正在抓取 GitHub 榜单前 ${n} 个仓库并逐一阅读分析（约需 15~60 秒）…` : "已保存任务，正在立即运行一次…", await M();
          const fe = await W("run-now", { id: ge.id });
          p.value = fe?.message || "已完成一次试跑。", await M(), fe?.item?.lastReportContent && (F.value = fe.item);
        } else
          p.value = oe ? "自动化配置已更新。" : "自动化任务已创建。", await M();
      } catch (oe) {
        d.value = oe instanceof Error ? oe.message : "保存结果未确认，请先检查列表，勿重复创建。", await M();
      } finally {
        I.value = "", m.value = !1;
      }
    }
    async function Le(a) {
      if (!T.value || m.value || a.state === "running") return;
      await re();
      const e = !!u.nativeConnected || N.value;
      if (Ne(a.provider)) {
        if (!!!(H.value && a.keyFingerprint && H.value === a.keyFingerprint)) {
          y.value = {
            open: !0,
            job: a,
            reason: "missing-api",
            title: `需要配置「${a.providerLabel || "模型服务"}」后才能运行`,
            desc: a.kind === "github-trending" ? "当前配置尚未就绪或已更换。你可以去 30 秒配置云端 Key / 本机 Ollama，或者切换成「免配置直出」先看基础结构化简报。" : "请前往 AI 设置确认模型服务 Key 或本机 Ollama 配置后再试跑。"
          };
          return;
        }
      } else if (a.provider === "native-pi" && !e) {
        y.value = {
          open: !0,
          job: a,
          reason: "missing-native",
          title: "当前电脑未连接本机 Pi 终端",
          desc: a.kind === "github-trending" ? "普通电脑不需要装命令行也能用！建议填入模型 Key（或接本机免费 Ollama），也可以先免配置直接抓取生成基础简报。" : "该任务指定使用本机 Pi CLI 执行，当前未检测到本机连接。"
        };
        return;
      } else if (a.provider === "auto" && !H.value && !e) {
        y.value = {
          open: !0,
          job: a,
          reason: "auto-unconfigured",
          title: a.kind === "github-trending" ? "尚未配置 AI 模型，选择本次试跑方式" : "还差一步：配置一个可用的 AI 引擎",
          desc: a.kind === "github-trending" ? "你无需安装本机 Pi 终端：既可以直接先抓今日榜单与 README 生成「结构化基础简报」（立即体验窥屏），也可以 30 秒配置模型 Key / 本机免 Key Ollama 解锁深度点评。" : "纯提示词任务需要大模型来生成回复。推荐 30 秒填入 DeepSeek / 硅基流动 / Kimi / OpenRouter Key，或连接本机免 Key Ollama。"
        };
        return;
      }
      await Ee(a);
    }
    async function Qe() {
      const a = y.value.job;
      if (y.value.open = !1, !a) return;
      if (a.provider !== "auto")
        try {
          const n = a.repeat === "daily" ? ct(a.localHour, a.localMinute, Date.now()) : Math.max(a.runAt, Date.now() + 6e4);
          await W("update", {
            id: a.id,
            input: {
              provider: "auto",
              kind: a.kind === "github-trending" ? "github-trending" : "prompt",
              repeat: a.repeat,
              prompt: a.prompt,
              runAt: n,
              ...a.githubConfig ? { githubConfig: a.githubConfig } : {}
            }
          }), await M();
        } catch {
        }
      const e = E.value.find((n) => n.id === a.id) || { ...a, provider: "auto" };
      await Ee(e);
    }
    function Se(a) {
      y.value.open = !1, V.value.open = !1, u.embedded ? b("openSettings", a) : p.value = "请在 AI 工作区右上角打开「设置 → 模型服务」完成配置。";
    }
    async function Ee(a) {
      if (!(!T.value || m.value || a.state === "running")) {
        m.value = !0, I.value = a.id, d.value = "", p.value = a.kind === "github-trending" ? `正在抓取 ${a.githubConfig?.since === "rising" ? "新星榜" : "增量去重"} GitHub 榜单前 ${a.githubConfig?.topN || 10} 个仓库并逐一分析…` : "正在立即执行自动化任务…";
        try {
          const e = await W("run-now", { id: a.id });
          p.value = e?.message || "执行完成。", await M(), !V.value.open && e?.item?.lastReportContent && (F.value = e.item);
        } catch (e) {
          d.value = e instanceof Error ? e.message : "执行失败。", p.value = "", await M();
        } finally {
          I.value = "", m.value = !1;
        }
      }
    }
    async function Xe(a) {
      if (a)
        try {
          await navigator.clipboard.writeText(a), ce.value = !0, setTimeout(() => {
            ce.value = !1;
          }, 1600);
        } catch {
        }
    }
    function je(a) {
      return a.repeat === "daily" && ["paused", "failed", "unknown"].includes(a.state) || a.repeat === "once" && a.state === "paused" && a.runAt > Date.now() + 1e4;
    }
    async function me(a, e) {
      if (!(!T.value || m.value || a === "delete" && !window.confirm("删除这条自动化任务？已派发或正在执行的外部任务不会被取消。"))) {
        m.value = !0, d.value = "", p.value = "";
        try {
          await W(a, { id: e.id }), await M();
        } catch (n) {
          d.value = n instanceof Error ? n.message : "操作未确认，请先检查任务列表。", await M();
        } finally {
          m.value = !1;
        }
      }
    }
    function et(a) {
      const e = new Date(a);
      return Number.isNaN(e.getTime()) ? "时间不可用" : e.toLocaleString(void 0, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    }
    function q(a) {
      const e = a.trim().split(/\n{2,}/);
      return e.length > 1 && e[0].length <= 80 ? { head: e[0], body: e.slice(1).join(`

`) } : { head: a.trim().split(`
`)[0].slice(0, 72) || "未命名任务", body: a.trim() };
    }
    function Ae(a) {
      if (a.provider === "auto")
        return H.value ? `智能自动 · ${h.value}${$.value ? ` (${$.value})` : ""}` : u.nativeConnected || N.value ? `智能自动 · ${u.nativeAgentLabel || A.value || "本机助手"}` : a.kind === "github-trending" ? "智能自动（免配可用基础版）" : "智能自动（待配模型）";
      if (a.provider === "native-pi") return "本机 Pi Agent";
      const e = a.providerLabel || "DeepSeek";
      return a.model ? `${e} · ${a.model}` : e;
    }
    function tt(a) {
      return a === "rising" ? "新星榜" : a === "weekly" ? "本周榜" : a === "monthly" ? "本月榜" : "增量去重榜";
    }
    function Re(a, e) {
      e === "local" && a[ye] && M(), e === "local" && a.byokConfigV1 && re();
    }
    async function re() {
      try {
        const a = await it();
        Y.value = a.presetId, h.value = a.label || "模型服务", $.value = a.model || "", H.value = a.configured ? await vt(a) : "";
      } catch {
        H.value = "";
      }
      if (u.nativeConnected)
        N.value = !0, A.value = u.nativeAgentLabel || "本机助手";
      else
        try {
          const a = await ut(), e = a?.agents?.filter((f) => f.installed) || [], n = e.find((f) => f.id === "pi") || e[0];
          N.value = !!(n || a?.piAvailable), A.value = n ? `本机 ${n.name}` : a?.piAvailable ? "本机 Pi" : "";
        } catch {
          N.value = !1, A.value = "";
        }
    }
    function at() {
      O.value ? O.value = !1 : u.embedded || b("close");
    }
    return He(
      () => u.active,
      (a) => {
        a && (re(), M());
      }
    ), Fe(async () => {
      u.embedded || $e.value?.focus(), typeof chrome < "u" && chrome.storage?.onChanged?.addListener(Re), await re(), await M();
    }), Ve(() => {
      te = !0, ++X, typeof chrome < "u" && chrome.storage?.onChanged?.removeListener(Re);
    }), (a, e) => (l(), o("div", {
      class: x(["schedule-overlay", { embedded: r.embedded }]),
      onClick: e[26] || (e[26] = ae((n) => !r.embedded && b("close"), ["self"])),
      onKeydown: Te(ae(at, ["stop"]), ["esc"])
    }, [
      t("section", {
        class: "schedule-dialog",
        role: r.embedded ? "region" : "dialog",
        "aria-modal": r.embedded ? void 0 : "true",
        "aria-labelledby": "schedule-title"
      }, [
        ve.value ? (l(), o("div", ha, [
          e[27] || (e[27] = t("span", null, "!", -1)),
          e[28] || (e[28] = t("p", null, "检测到扩展后台服务脚本尚未重载（仍在使用旧版代码），默认任务与最新能力需重启后台后生效。", -1)),
          t("button", {
            type: "button",
            onClick: Me
          }, "🔄 立即热重载扩展")
        ])) : g("", !0),
        v.value ? (l(), o("div", ka, [
          e[29] || (e[29] = t("span", null, "!", -1)),
          t("p", null, i(v.value), 1),
          t("button", {
            type: "button",
            disabled: Q.value,
            onClick: M
          }, "重新检查", 8, $a)
        ])) : g("", !0),
        d.value ? (l(), o("div", wa, [
          e[30] || (e[30] = t("span", null, "!", -1)),
          t("p", null, i(d.value), 1),
          t("button", {
            type: "button",
            "aria-label": "关闭操作提示",
            onClick: e[0] || (e[0] = (n) => d.value = "")
          }, "×")
        ])) : p.value ? (l(), o("div", _a, [
          e[31] || (e[31] = t("span", null, "✓", -1)),
          t("p", null, i(p.value), 1),
          t("button", {
            type: "button",
            "aria-label": "关闭提示",
            onClick: e[1] || (e[1] = (n) => p.value = "")
          }, "×")
        ])) : g("", !0),
        t("div", Ca, [
          t("header", Ma, [
            e[33] || (e[33] = t("div", { class: "auto-list-title" }, [
              t("h2", { id: "schedule-title" }, "自动化")
            ], -1)),
            t("div", xa, [
              t("button", {
                type: "button",
                class: "pill-btn subtle with-icon",
                disabled: m.value,
                onClick: e[2] || (e[2] = (n) => b("createWithPrompt"))
              }, [...e[32] || (e[32] = [
                t("svg", {
                  viewBox: "0 0 16 16",
                  fill: "none",
                  stroke: "currentColor",
                  "stroke-width": "1.35",
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  "aria-hidden": "true"
                }, [
                  t("path", { d: "M8 2.2l1.1 2.9 2.9 1.1-2.9 1.1L8 10.2 6.9 7.3 4 6.2l2.9-1.1L8 2.2Z" }),
                  t("path", { d: "M12.5 10.5l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6.6-1.5Z" })
                ], -1),
                t("span", null, "提示词创建", -1)
              ])], 8, La),
              t("button", {
                type: "button",
                class: "pill-btn subtle",
                disabled: !T.value || m.value,
                onClick: e[3] || (e[3] = (n) => Je(!1))
              }, " ＋ 新建 ", 8, Sa),
              r.embedded ? g("", !0) : (l(), o("button", {
                key: 0,
                ref_key: "closeButton",
                ref: $e,
                type: "button",
                class: "pill-btn subtle",
                "aria-label": "关闭定时任务",
                onClick: e[4] || (e[4] = (n) => b("close"))
              }, "×", 512))
            ])
          ]),
          !le.value && Q.value ? (l(), o("div", Ea, [...e[34] || (e[34] = [
            t("p", null, "正在读取自动化任务…", -1)
          ])])) : E.value.length ? (l(), o(L, { key: 2 }, [
            t("div", Ra, [
              (l(!0), o(L, null, ne([
                { id: "all", label: "全部", count: se.value.all },
                { id: "pending", label: "等待执行", count: se.value.pending },
                { id: "running", label: "运行中", count: se.value.running },
                { id: "completed", label: "已完成", count: se.value.completed },
                { id: "attention", label: "需关注", count: se.value.attention }
              ], (n) => (l(), o("button", {
                key: n.id,
                type: "button",
                role: "tab",
                "aria-selected": U.value === n.id,
                class: x({ active: U.value === n.id }),
                onClick: (f) => U.value = n.id
              }, [
                j(i(n.label) + " ", 1),
                t("span", Ta, i(n.count), 1)
              ], 10, Ia))), 128)),
              t("button", {
                type: "button",
                class: "tab-refresh",
                disabled: Q.value,
                title: "刷新任务列表",
                onClick: M
              }, "↻", 8, Na)
            ]),
            Ce.value.length ? (l(), o("div", Pa, [
              (l(!0), o(L, null, ne(Ce.value, (n) => (l(), o("article", {
                key: n.id,
                class: "auto-job-card"
              }, [
                t("div", Ba, [
                  t("div", Ha, [
                    t("span", {
                      class: x(["state-dot", n.state])
                    }, null, 2),
                    t("strong", Fa, i(q(n.prompt).head), 1),
                    n.isDefault || n.id === "preset-github-trending-daily" ? (l(), o("span", Va, "默认")) : g("", !0),
                    t("span", {
                      class: x(["state-badge", n.state])
                    }, i(lt(pt)(n)), 3)
                  ]),
                  q(n.prompt).body !== q(n.prompt).head ? (l(), o("p", Ka, i(q(n.prompt).body), 1)) : g("", !0),
                  t("div", Ga, [
                    t("span", Ua, i(Ae(n)), 1),
                    n.kind === "github-trending" ? (l(), o("span", Oa, " GitHub " + i(tt(n.githubConfig?.since)) + " · Top " + i(n.githubConfig?.topN || 10), 1)) : g("", !0),
                    t("span", za, [
                      n.repeat === "daily" ? (l(), o(L, { key: 0 }, [
                        j("↻ 每天 · ")
                      ], 64)) : g("", !0),
                      j(" ◷ " + i(et(n.runAt)), 1)
                    ])
                  ])
                ]),
                t("div", Ja, [
                  t("div", Wa, [
                    t("button", {
                      type: "button",
                      title: "打开实时窥屏",
                      onClick: (f) => Ge(n)
                    }, " 窥屏 ", 8, qa),
                    n.peekFrames?.length ? (l(), o("button", {
                      key: 0,
                      type: "button",
                      title: "回放最近一次窥屏轨迹",
                      onClick: (f) => Ue(n)
                    }, " ▶ 回放窥屏 ", 8, Ya)) : g("", !0),
                    n.lastReportContent ? (l(), o("button", {
                      key: 1,
                      type: "button",
                      class: "report-btn",
                      onClick: (f) => F.value = n
                    }, " 📄 查看报告 ", 8, Za)) : g("", !0),
                    t("button", {
                      type: "button",
                      class: "run-now-btn",
                      disabled: !T.value || m.value || n.state === "running",
                      onClick: (f) => Le(n)
                    }, i(I.value === n.id || n.state === "running" ? "运行中…" : "▶ 立即试跑"), 9, Qa),
                    t("button", {
                      type: "button",
                      disabled: !T.value || m.value || n.state === "running",
                      onClick: (f) => Ye(n)
                    }, " 编辑 ", 8, Xa),
                    n.state === "pending" ? (l(), o("button", {
                      key: 2,
                      type: "button",
                      disabled: !T.value || m.value,
                      onClick: (f) => me("pause", n)
                    }, "暂停", 8, ja)) : g("", !0),
                    je(n) ? (l(), o("button", {
                      key: 3,
                      type: "button",
                      disabled: !T.value || m.value,
                      onClick: (f) => me("resume", n)
                    }, "恢复", 8, en)) : g("", !0),
                    t("button", {
                      type: "button",
                      class: "danger",
                      disabled: !T.value || m.value || n.state === "running",
                      onClick: (f) => me("delete", n)
                    }, "删除", 8, tn)
                  ]),
                  n.lastResult ? (l(), o("p", {
                    key: 0,
                    class: x(["job-last-result", { err: n.state === "failed" || n.state === "unknown" }]),
                    title: n.lastResult
                  }, i(n.lastResult), 11, an)) : g("", !0)
                ])
              ]))), 128))
            ])) : (l(), o("div", Da, [...e[36] || (e[36] = [
              t("p", null, "当前分类暂无自动化任务。", -1)
            ])]))
          ], 64)) : (l(), o("div", Aa, [...e[35] || (e[35] = [
            t("h3", null, "暂无自动化任务", -1),
            t("p", null, "按计划定时运行提示词或 GitHub 榜单助手，执行记录也会显示在这里。", -1)
          ])]))
        ]),
        O.value ? (l(), o("aside", nn, [
          t("form", {
            class: "auto-editor-form",
            onSubmit: e[16] || (e[16] = ae((n) => Ze(!1), ["prevent"]))
          }, [
            t("header", ln, [
              t("h3", null, i(J.value ? "编辑自动化任务" : "新建自动化任务"), 1),
              t("button", {
                type: "button",
                class: "pill-btn subtle",
                "aria-label": "关闭抽屉",
                onClick: xe
              }, "×")
            ]),
            t("div", sn, [
              K(t("input", {
                "onUpdate:modelValue": e[5] || (e[5] = (n) => C.value = n),
                type: "text",
                class: "auto-title-input",
                maxlength: "100",
                placeholder: "任务标题（例如：GitHub 今日榜单助手）",
                "aria-label": "自动化任务标题"
              }, null, 512), [
                [ie, C.value]
              ]),
              t("div", on, [
                t("button", {
                  type: "button",
                  role: "tab",
                  "aria-selected": s.value === "prompt",
                  class: x({ active: s.value === "prompt" }),
                  onClick: e[6] || (e[6] = (n) => s.value = "prompt")
                }, " 💬 定时提示词 ", 10, un),
                t("button", {
                  type: "button",
                  role: "tab",
                  "aria-selected": s.value === "github-trending",
                  class: x({ active: s.value === "github-trending" }),
                  onClick: We
                }, " 🔥 GitHub 榜单助手 ", 10, rn)
              ]),
              t("div", dn, [
                t("div", vn, [
                  t("label", cn, [
                    K(t("select", {
                      "onUpdate:modelValue": e[7] || (e[7] = (n) => k.value = n),
                      "aria-label": "选择执行引擎"
                    }, [
                      e[37] || (e[37] = t("option", { value: "auto" }, "智能自动选择（推荐 · 优先已配模型，未配也能出基础榜单）", -1)),
                      t("option", pn, i(h.value) + " · " + i($.value || r.model || "未配置模型"), 1),
                      e[38] || (e[38] = t("option", { value: "native-pi" }, "本机 Pi Agent（需本机终端）", -1))
                    ], 512), [
                      [be, k.value]
                    ])
                  ])
                ]),
                t("p", mn, [
                  k.value === "auto" ? (l(), o(L, { key: 0 }, [
                    j(i(H.value ? `将自动使用当前「${h.value}（${$.value || r.model}）」运行。` : u.nativeConnected || N.value ? `将自动使用「${u.nativeAgentLabel || A.value || "本机终端"}」运行。` : s.value === "github-trending" ? "即使暂未配模型，也能先抓取榜单与 README 生成基础简报；配置云端 Key 或 Ollama 后自动升级为 AI 深度点评。" : "将优先使用你配置好的模型服务或本机终端。"), 1)
                  ], 64)) : k.value === "openai-compat" && !H.value ? (l(), o(L, { key: 1 }, [
                    j("请先在「AI 设置 → 模型服务」中选择 DeepSeek / 硅基流动 / Kimi / 智谱 / 百炼 / OpenRouter / 本机 Ollama 并保存。")
                  ], 64)) : k.value === "native-pi" ? (l(), o(L, { key: 2 }, [
                    j("通过本机 Pi CLI 执行，需电脑已安装终端桥接与 Pi。")
                  ], 64)) : (l(), o(L, { key: 3 }, [
                    j("将使用已配置的「" + i(h.value) + "（" + i($.value || r.model) + "）」按计划执行。", 1)
                  ], 64))
                ])
              ]),
              s.value === "github-trending" ? (l(), o("div", gn, [
                e[43] || (e[43] = t("label", { class: "section-label" }, "GitHub 榜单抓取与分析配置", -1)),
                t("div", fn, [
                  t("div", bn, [
                    e[39] || (e[39] = t("span", { class: "gh-cfg-lbl" }, "读取榜单前 N 个仓库（自选数量）", -1)),
                    t("div", yn, [
                      (l(), o(L, null, ne([5, 10, 15, 20], (n) => t("button", {
                        key: n,
                        type: "button",
                        class: x(["topn-pill", { active: P.value === n }]),
                        onClick: (f) => P.value = n
                      }, " Top " + i(n), 11, hn)), 64)),
                      K(t("input", {
                        "onUpdate:modelValue": e[8] || (e[8] = (n) => P.value = n),
                        type: "number",
                        min: "1",
                        max: "25",
                        class: "topn-input",
                        "aria-label": "自定义抓取数量"
                      }, null, 512), [
                        [
                          ie,
                          P.value,
                          void 0,
                          { number: !0 }
                        ]
                      ])
                    ])
                  ]),
                  t("div", kn, [
                    e[41] || (e[41] = t("span", { class: "gh-cfg-lbl" }, "榜单范围", -1)),
                    K(t("select", {
                      "onUpdate:modelValue": e[9] || (e[9] = (n) => G.value = n),
                      class: "gh-cfg-select",
                      "aria-label": "榜单模式"
                    }, [...e[40] || (e[40] = [
                      t("option", { value: "dedup" }, "增量去重榜（每日新上榜）", -1),
                      t("option", { value: "rising" }, "新星榜（近 3 天新建）", -1)
                    ])], 512), [
                      [be, G.value]
                    ])
                  ])
                ]),
                t("label", $n, [
                  K(t("input", {
                    "onUpdate:modelValue": e[10] || (e[10] = (n) => Z.value = n),
                    type: "checkbox"
                  }, null, 512), [
                    [Ie, Z.value]
                  ]),
                  e[42] || (e[42] = t("span", null, "分析完成后自动写入「资料库 → 文章（GitHub 每日榜单）」", -1))
                ])
              ])) : g("", !0),
              t("div", wn, [
                e[47] || (e[47] = t("label", { class: "section-label" }, "触发时间", -1)),
                t("div", _n, [
                  t("div", Cn, [
                    t("label", Mn, [
                      K(t("select", {
                        "onUpdate:modelValue": e[11] || (e[11] = (n) => D.value = n),
                        "aria-label": "重复周期"
                      }, [...e[44] || (e[44] = [
                        t("option", { value: "daily" }, "每天", -1),
                        t("option", { value: "once" }, "仅一次", -1)
                      ])], 512), [
                        [be, D.value]
                      ]),
                      e[45] || (e[45] = t("span", { class: "chev" }, "⌄", -1))
                    ]),
                    e[46] || (e[46] = t("span", { class: "at-label" }, "于", -1)),
                    D.value === "daily" ? (l(), o("label", xn, [
                      K(t("input", {
                        "onUpdate:modelValue": e[12] || (e[12] = (n) => z.value = n),
                        type: "time",
                        required: "",
                        "aria-label": "每天执行时间"
                      }, null, 512), [
                        [ie, z.value]
                      ])
                    ])) : (l(), o("label", Ln, [
                      K(t("input", {
                        "onUpdate:modelValue": e[13] || (e[13] = (n) => R.value = n),
                        type: "datetime-local",
                        required: "",
                        "aria-label": "单次执行时间"
                      }, null, 512), [
                        [ie, R.value]
                      ])
                    ])),
                    t("span", Sn, i(Oe.value), 1)
                  ])
                ])
              ]),
              t("div", En, [
                e[48] || (e[48] = t("label", {
                  class: "section-label",
                  for: "auto-instructions"
                }, "任务指令", -1)),
                K(t("textarea", {
                  id: "auto-instructions",
                  ref_key: "promptInput",
                  ref: pe,
                  "onUpdate:modelValue": e[14] || (e[14] = (n) => w.value = n),
                  class: "instructions-box",
                  maxlength: "10000",
                  rows: "4",
                  placeholder: "描述希望自动化执行的指令内容…"
                }, null, 512), [
                  [ie, w.value]
                ])
              ]),
              t("label", An, [
                K(t("input", {
                  "onUpdate:modelValue": e[15] || (e[15] = (n) => B.value = n),
                  type: "checkbox"
                }, null, 512), [
                  [Ie, B.value]
                ]),
                e[49] || (e[49] = t("span", null, "确认启用（浏览器开启时按本机时间触发；列表上可随时点「▶ 立即试跑」）", -1))
              ])
            ]),
            t("footer", Rn, [
              t("button", {
                type: "button",
                class: "pill-btn subtle",
                onClick: xe
              }, "取消"),
              t("button", {
                type: "submit",
                class: "pill-btn primary",
                disabled: !_e.value
              }, i(m.value ? "保存中…" : J.value ? "保存修改" : "创建任务"), 9, In)
            ])
          ], 32)
        ])) : g("", !0),
        F.value ? (l(), o("aside", Tn, [
          t("header", Nn, [
            t("div", null, [
              t("strong", null, i(q(F.value.prompt).head), 1),
              t("small", null, i(Ae(F.value)) + " · " + i(F.value.lastResult || "最新生成报告"), 1)
            ]),
            t("div", Dn, [
              t("button", {
                type: "button",
                class: "pill-btn subtle",
                onClick: e[17] || (e[17] = (n) => Xe(F.value.lastReportContent))
              }, i(ce.value ? "✓ 已复制" : "复制全文"), 1),
              t("button", {
                type: "button",
                class: "pill-btn subtle",
                onClick: e[18] || (e[18] = (n) => F.value = null)
              }, "关闭")
            ])
          ]),
          t("div", Pn, [
            st(rt, {
              content: F.value.lastReportContent || ""
            }, null, 8, ["content"])
          ])
        ])) : g("", !0),
        V.value.open ? (l(), ot(fa, {
          key: 6,
          mode: V.value.mode,
          "job-id": V.value.jobId,
          "job-title": V.value.jobTitle,
          "replay-frames": V.value.replayFrames,
          running: !!I.value,
          "backend-stale": ve.value,
          onClose: e[19] || (e[19] = (n) => V.value.open = !1),
          onRunNow: e[20] || (e[20] = (n) => {
            const f = E.value.find((_) => _.id === n);
            f && Le(f);
          }),
          onReloadExtension: Me
        }, null, 8, ["mode", "job-id", "job-title", "replay-frames", "running", "backend-stale"])) : g("", !0),
        y.value.open ? (l(), o("div", {
          key: 7,
          class: "guide-overlay",
          onClick: e[24] || (e[24] = ae((n) => y.value.open = !1, ["self"])),
          onKeydown: e[25] || (e[25] = Te(ae((n) => y.value.open = !1, ["stop"]), ["esc"]))
        }, [
          t("section", {
            class: "guide-dialog",
            role: "dialog",
            "aria-modal": "true",
            "aria-label": y.value.title
          }, [
            t("header", Hn, [
              t("h3", null, i(y.value.title), 1),
              t("button", {
                type: "button",
                class: "pill-btn subtle",
                "aria-label": "关闭引导",
                onClick: e[21] || (e[21] = (n) => y.value.open = !1)
              }, "✕")
            ]),
            t("p", Fn, i(y.value.desc), 1),
            t("div", Vn, [
              y.value.job?.kind === "github-trending" ? (l(), o("button", {
                key: 0,
                type: "button",
                class: "pill-btn primary",
                onClick: Qe
              }, i(y.value.reason === "auto-unconfigured" ? "直接抓取并生成基础简报（立即体验）" : "改用智能自动并生成基础简报"), 1)) : g("", !0),
              t("button", {
                type: "button",
                class: x(["pill-btn", { primary: y.value.job?.kind !== "github-trending" }]),
                onClick: e[22] || (e[22] = (n) => Se("deepseek"))
              }, " 配置模型 Key / 本机 Ollama（推荐 · 30 秒可用） ", 2),
              t("button", {
                type: "button",
                class: "pill-btn subtle",
                onClick: e[23] || (e[23] = (n) => Se("native"))
              }, " 配置本机终端引擎（开发者） ")
            ])
          ], 8, Bn)
        ], 32)) : g("", !0)
      ], 8, ya)
    ], 42, ba));
  }
}), Wn = /* @__PURE__ */ Ke(Kn, [["__scopeId", "data-v-df84b20f"]]);
export {
  Wn as default
};
