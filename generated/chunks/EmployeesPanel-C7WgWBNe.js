import { d as ot, w as ke, o as at, D as lt, f as s, g as i, k as Ve, h as e, q as A, t as d, j as b, F as V, i as q, n as et, b as S, s as T, x as zt, l as Te, T as Rt, u as ce, B as Lt, A as He, z as Je, p as Z, v as se, m as tt, Q as Qe, y as Dt, M as kt } from "./vendor-vue-CDQTI_pw.js";
import { b as Gt } from "./bilibili.service-Brip_1AT.js";
import { l as Kt, g as Wt, f as qt } from "./byok.service-DhqEh-Up.js";
import { l as Ht, p as Jt, b as Qt } from "./native-bridge.service-BfQaboC3.js";
import { _ as nt, o as Yt } from "./_plugin-vue_export-helper-DUfK8-rK.js";
import { u as At } from "./useWindowDraggable-MRCnwUWe.js";
import "./window-manager.store-DYh1bOf9.js";
/* empty css                                                                        */
/* empty css                                                                             */
import { L as Ye } from "./LauncherTileContent-y5xWMh8H.js";
import { s as Xt } from "./save-bookmark-DZJZHqIS.js";
const Zt = "digitalEmployeesV1", eo = "digitalEmployeeRunsV1", ye = "digitalEmployeeLivePeekV1", Nt = "tab-project-employee-v1", to = "organizer-no-jev-v7", oo = [
  { id: "bili.source", name: "B站数据源读取", description: "读取稍后再看、指定收藏夹或播放历史视频列表" },
  { id: "bili.info", name: "视频简介与分P工具", description: "允许员工自主调用工具查看完整简介、分区、播放点赞与分P列表" },
  { id: "bili.comments", name: "评论区置顶/热评工具", description: "允许员工自主调用工具查看置顶课代表总结、热评口碑与勘误" },
  { id: "bili.subtitle", name: "字幕分段按需读取工具", description: "允许员工自主按分 P 和页码按需抓取消化字幕全文" },
  { id: "library.save", name: "沉淀至资料库", description: "将通过阈值的高价值拆解按分类写入「资料库 → 文章」" },
  { id: "notify.high_value", name: "高价值静默通知", description: "生成深度笔记后向工作区通知中心追加提醒" },
  { id: "bookmarks.read", name: "浏览器书签树读取", description: "只读读取 Chrome 书签栏与其他书签目录树用于分类盘点" },
  { id: "launcher.read", name: "桌面分区与网站读取", description: "只读读取新标签页分区、大/小文件夹、嵌套层级与网站卡片" },
  { id: "organizer.plan", name: "整理提案（审批后生效）", description: "输出分步桌面/书签整理提案，每一步需用户点击审核后才写入" },
  { id: "site.recall", name: "记忆找站与推荐", description: "根据模糊记忆描述在书签与桌面网站中召回匹配项，未找到时推荐外部入口" }
];
function Tt(v = Date.now()) {
  return {
    id: "emp-bili-curator-default",
    name: "B站分拣研究员",
    role: "后台静默分拣 · 精读沉淀",
    description: "空闲时自动巡检 B 站待看与收藏视频：先过决策漏斗过滤水视频，高价值内容再交由大模型拆解并按分类存进资料库。",
    accentColor: "#6366f1",
    enabled: !1,
    source: {
      kind: "bili-toview",
      folderId: "",
      folderTitle: "稍后再看"
    },
    runtime: {
      analyzer: "deepseek",
      piThinking: "medium",
      decisionMode: "llm-fast",
      jevEndpoint: ""
    },
    prompt: {
      systemPrompt: "你是主人的私人视频情报研究员。你可以根据需要自主决定调用哪些工具查看视频简介、分P、评论区（尤其是置顶课代表总结与热评勘误）或字幕原文；过滤情绪煽动与流水账，重点保留原理、架构、实操步骤和关键数据。如果结合简介、评论和字幕判断这个视频水、不值得精读，也可在最终 JSON 中标记 worth=false 跳过沉淀。",
      reportTemplate: `## 一句话结论

## 核心要点
- ...

## 评论区与补充勘误

## 适合进一步行动的建议`
    },
    skills: ["bili.source", "bili.info", "bili.comments", "bili.subtitle", "library.save", "notify.high_value"],
    customSkillInstructions: "",
    decisionGate: {
      worthQuestion: "这个视频是否具有清晰的信息增量、方法论或工程实践价值（而非纯情绪吐槽/水时长/标题党）？",
      minScore: 0.65,
      categories: ["AI 与 Agent", "工程与效率", "行业洞察", "娱乐/低信息跳过"],
      skipCategories: ["娱乐/低信息跳过"],
      skipWithoutSubtitle: !1,
      retryOnSkip: !0
    },
    schedulePolicy: {
      intervalMinutes: 20,
      dailyLimit: 8,
      maxFetchItems: 15
    },
    ownerFeedback: [],
    createdAt: v,
    updatedAt: v
  };
}
function ao(v = Date.now()) {
  return {
    id: "emp-workspace-organizer-default",
    name: "桌面与书签整理专员",
    role: "盘点书签与本地网站 · 提案逐条审批",
    description: "只读盘点桌面分区、大文件夹/小文件夹、嵌套层级、常用网站与浏览器书签；每一步在右侧点击确认后才生效，不自动修改。",
    accentColor: "#0ea5e9",
    enabled: !1,
    source: {
      kind: "workspace-organizer",
      folderId: "",
      folderTitle: "浏览器书签"
    },
    runtime: {
      analyzer: "deepseek",
      piThinking: "medium",
      decisionMode: "llm-fast",
      jevEndpoint: ""
    },
    prompt: {
      systemPrompt: [
        "你是主人的「浏览器书签整理专员」，负责整理浏览器原生书签（Chrome Bookmarks）：",
        "1. 一级目录（书签栏直接子目录）相当于首页的板块分区，子文件夹用于细化主题分类（在首页可展开或调整为大文件夹）。",
        "2. 优先利用已有书签目录；只有缺少合适目录时才建议通过 create_bookmark_folder 新建目录，并通过 move_bookmark 将散落书签归类。",
        "3. 允许对已有非系统根目录的书签目录改名（rename_folder）、移除冗余层级（remove_folder）、合并目录（merge_folders）以及规范书签名称（rename_link），同时保留所有书签与子目录。"
      ].join(`
`),
      reportTemplate: "先说明整体规划思路，再输出有序 JSON 步骤供主人在右侧待办清单逐一点击确认。"
    },
    skills: ["bookmarks.read", "organizer.plan"],
    customSkillInstructions: "",
    decisionGate: {
      worthQuestion: "哪些散落书签和冗余目录需要归类、重命名或合并到清晰的书签目录结构？",
      minScore: 0.5,
      categories: ["书签目录", "书签归档", "目录合并"],
      skipCategories: [],
      skipWithoutSubtitle: !1,
      retryOnSkip: !1
    },
    schedulePolicy: {
      intervalMinutes: 1440,
      dailyLimit: 10,
      maxFetchItems: 40
    },
    ownerFeedback: [],
    createdAt: v,
    updatedAt: v
  };
}
function lo(v = Date.now()) {
  return {
    id: "emp-site-finder-default",
    name: "记忆找站专员",
    role: "模糊描述找站 · 未果智能推荐",
    description: "根据你的零碎记忆描述，先用本地多路召回漏斗从浏览器书签中快速筛出候选，再由大模型精准推理匹配；若未找到，主动推荐可靠的外部网站入口。",
    accentColor: "#8b5cf6",
    enabled: !1,
    source: {
      kind: "site-finder",
      folderId: "",
      folderTitle: "浏览器书签"
    },
    runtime: {
      analyzer: "deepseek",
      piThinking: "medium",
      decisionMode: "llm-fast",
      jevEndpoint: ""
    },
    prompt: {
      systemPrompt: [
        "你是主人的「记忆找站专员」。主人经常只记得一个网站的大致用途、外观特征、领域或零碎英文关键词，需要你帮他从已收藏的浏览器书签里找回来。",
        "工作方式：",
        "1. 系统会先通过本地关键词多路召回漏斗初筛出最相关的候选清单；请你结合语义、域名联想和所在文件夹分类，找出 1~5 个最可能的站内命中（matches），说明匹配依据。",
        "2. 绝对不要编造站内原本不存在的 id 或链接。",
        "3. 如果站内候选都不太符合（foundInLibrary = false），或需要补充更顺手的替代工具，请在 recommendations 中推荐 2~4 个真实可靠的知名官方网站/工具入口（必须是明确可访问的 https 网址）。"
      ].join(`
`),
      reportTemplate: "输出严格 JSON，包含 summary、foundInLibrary、matches 与 recommendations。"
    },
    skills: ["bookmarks.read", "site.recall"],
    customSkillInstructions: "",
    decisionGate: {
      worthQuestion: "哪些书签最符合主人的模糊记忆描述？若没有，推荐哪些外部入口？",
      minScore: 0.45,
      categories: ["站内精准找回", "站内近似候选", "外部推荐入口"],
      skipCategories: [],
      skipWithoutSubtitle: !1,
      retryOnSkip: !1
    },
    schedulePolicy: {
      intervalMinutes: 1440,
      dailyLimit: 50,
      maxFetchItems: 45
    },
    ownerFeedback: [],
    createdAt: v,
    updatedAt: v
  };
}
const no = /* @__PURE__ */ new Set([
  "bili.source",
  "bili.info",
  "bili.comments",
  "bili.subtitle",
  "library.save",
  "notify.high_value",
  "bookmarks.read",
  "launcher.read",
  "organizer.plan",
  "site.recall"
]);
function Xe(v, w, p, $) {
  const k = Number(v);
  return Number.isFinite(k) ? Math.max(w, Math.min(p, k)) : $;
}
function te(v, w, p = "") {
  return typeof v != "string" ? p : v.trim().slice(0, w);
}
function Ze(v) {
  if (!v) return "";
  const w = te(v.model, 120);
  return w || (v.analyzer === "native-pi" ? te(v.piModel, 120) : "");
}
function Vt(v, w = Date.now()) {
  if (!v || typeof v != "object")
    throw new Error("员工配置格式无效。");
  const p = v, $ = p.source?.kind === "workspace-organizer" ? ao(w) : p.source?.kind === "site-finder" ? lo(w) : Tt(w), k = te(p.name, 48);
  if (!k) throw new Error("请输入员工名称。");
  const B = p.source && typeof p.source == "object" ? p.source : {}, L = B.kind === "bili-fav" || B.kind === "bili-history" || B.kind === "workspace-organizer" || B.kind === "site-finder" ? B.kind : "bili-toview", C = p.runtime && typeof p.runtime == "object" ? p.runtime : {}, N = C.analyzer === "native-pi" ? "native-pi" : "deepseek", R = te(C.piModel, 120), O = te(C.model, 120) || (N === "native-pi" ? R : ""), M = "llm-fast", U = "", m = p.prompt && typeof p.prompt == "object" ? p.prompt : {}, G = te(m.systemPrompt, 4e3, $.prompt.systemPrompt), u = te(m.reportTemplate, 2500, $.prompt.reportTemplate), P = Array.isArray(p.skills) ? p.skills : $.skills, W = Array.from(new Set(P.filter((f) => no.has(f))));
  W.length || (L === "workspace-organizer" || L === "site-finder" ? W.push(...$.skills) : W.push("bili.source", "bili.subtitle"));
  const F = p.decisionGate && typeof p.decisionGate == "object" ? p.decisionGate : {}, K = Array.isArray(F.categories) ? F.categories.map((f) => te(f, 32)).filter(Boolean).slice(0, 12) : [], Q = K.length ? Array.from(new Set(K)) : [...$.decisionGate.categories], Y = Array.isArray(F.skipCategories) ? F.skipCategories.map((f) => te(f, 32)).filter((f) => Q.includes(f)) : $.decisionGate.skipCategories.filter((f) => Q.includes(f)), x = p.schedulePolicy && typeof p.schedulePolicy == "object" ? p.schedulePolicy : {}, z = [], g = te(p.id, 64) || `emp-${w}-${Math.random().toString(36).slice(2, 7)}`, ee = te(p.lastError, 240), y = /\bjev\b/i.test(ee);
  return {
    id: g,
    name: k,
    role: te(p.role, 64, "后台智能助手"),
    description: te(p.description, 240),
    accentColor: /^#[0-9a-fA-F]{6}$/.test(String(p.accentColor || "")) ? String(p.accentColor) : "#6366f1",
    enabled: !!p.enabled,
    source: {
      kind: L,
      folderId: L === "bili-fav" ? te(B.folderId, 64) : "",
      folderTitle: L === "bili-fav" ? te(B.folderTitle, 64) : L === "bili-history" ? "播放历史" : L === "workspace-organizer" ? "本地桌面网站 + 浏览器书签" : "稍后再看"
    },
    runtime: {
      analyzer: N,
      model: O,
      piModel: N === "native-pi" ? O : "",
      piThinking: ["off", "minimal", "low", "medium", "high", "xhigh", "max"].includes(C.piThinking) ? C.piThinking : "medium",
      decisionMode: M,
      jevEndpoint: U
    },
    prompt: {
      systemPrompt: G,
      reportTemplate: u
    },
    skills: W,
    customSkillInstructions: te(p.customSkillInstructions, 4e3),
    decisionGate: {
      worthQuestion: te(F.worthQuestion, 400, $.decisionGate.worthQuestion),
      minScore: Math.round(Xe(F.minScore, 0, 1, $.decisionGate.minScore) * 100) / 100,
      categories: Q,
      skipCategories: Y,
      skipWithoutSubtitle: !!F.skipWithoutSubtitle,
      retryOnSkip: F.retryOnSkip !== void 0 ? !!F.retryOnSkip : !0
    },
    schedulePolicy: {
      intervalMinutes: Math.round(Xe(x.intervalMinutes, 5, 1440, 20)),
      dailyLimit: Math.round(Xe(x.dailyLimit, 1, 50, 8)),
      maxFetchItems: Math.round(Xe(x.maxFetchItems, 1, 40, 15))
    },
    ownerFeedback: z,
    createdAt: Number.isFinite(p.createdAt) ? p.createdAt : w,
    updatedAt: w,
    lastRunAt: Number.isFinite(p.lastRunAt) ? p.lastRunAt : void 0,
    lastError: (y ? "" : ee) || void 0,
    nextEligibleAt: y ? void 0 : Number.isFinite(p.nextEligibleAt) ? p.nextEligibleAt : void 0
  };
}
function so(v, w = {}) {
  return {
    format: Nt,
    exportedAt: w.now ?? Date.now(),
    blueprint: {
      name: v.name,
      role: v.role,
      description: v.description,
      accentColor: v.accentColor,
      source: {
        kind: v.source.kind === "workspace-organizer" ? "workspace-organizer" : v.source.kind === "bili-history" ? "bili-history" : "bili-toview",
        folderId: "",
        folderTitle: v.source.kind === "workspace-organizer" ? "本地桌面网站 + 浏览器书签" : v.source.kind === "bili-history" ? "播放历史" : "稍后再看"
      },
      runtime: {
        analyzer: v.runtime.analyzer,
        model: "",
        piModel: "",
        piThinking: v.runtime.piThinking || "medium",
        decisionMode: v.runtime.decisionMode,
        jevEndpoint: ""
      },
      prompt: { ...v.prompt },
      skills: [...v.skills],
      customSkillInstructions: v.customSkillInstructions,
      decisionGate: {
        ...v.decisionGate,
        categories: [...v.decisionGate.categories],
        skipCategories: [...v.decisionGate.skipCategories]
      },
      schedulePolicy: { ...v.schedulePolicy }
    }
  };
}
function io(v, w = Date.now()) {
  let p;
  try {
    p = JSON.parse(v);
  } catch {
    throw new Error("员工包文件不是有效的 JSON。");
  }
  if (!p || typeof p != "object")
    throw new Error("员工包内容格式无效。");
  const $ = p.format === Nt && p.blueprint ? p.blueprint : p, k = Vt(
    {
      ...$,
      id: `emp-${w}-${Math.random().toString(36).slice(2, 7)}`,
      enabled: !1,
      lastRunAt: void 0,
      lastError: void 0,
      nextEligibleAt: void 0
    },
    w
  );
  return k.source.kind === "bili-fav" && !k.source.folderId && (k.source.kind = "bili-toview", k.source.folderTitle = "稍后再看"), k;
}
function yt(v = Date.now()) {
  const w = new Date(v), p = ($) => String($).padStart(2, "0");
  return `${w.getFullYear()}-${p(w.getMonth() + 1)}-${p(w.getDate())}`;
}
class gt extends Error {
  constructor(w = "扩展后台服务暂不可用，请刷新扩展页面后重试。") {
    super(w), this.name = "EmployeeBackendUnavailable";
  }
}
async function ie(v, w, p = {}) {
  if (!v?.sendMessage)
    throw new gt();
  let $;
  try {
    $ = await v.sendMessage({ type: `employee:${w}`, ...p });
  } catch {
    throw new gt();
  }
  if (!$ || typeof $ != "object")
    throw new gt();
  if (!$.ok)
    throw new Error(typeof $.error == "string" && $.error ? $.error : "后台数字员工操作未确认。");
  return $.result;
}
const ro = {
  class: "peek-window",
  role: "dialog",
  "aria-modal": "true",
  "aria-label": "数字员工实时窥屏监视器"
}, uo = { class: "peek-win-bar" }, co = { class: "peek-win-left" }, vo = {
  key: 0,
  class: "peek-action-text"
}, po = { class: "peek-win-controls" }, mo = ["disabled"], fo = { class: "peek-step-count" }, ko = {
  key: 0,
  class: "peek-stale-bar",
  role: "alert"
}, yo = {
  key: 1,
  class: "peek-empty"
}, go = ["disabled"], bo = {
  key: 2,
  class: "peek-workspace"
}, ho = { class: "sim-address-bar" }, _o = { class: "sim-url" }, wo = { class: "sim-body" }, $o = { class: "sim-sidebar" }, Io = {
  class: "sim-state-box",
  "data-peek-target": "decision-badge"
}, Co = {
  key: 0,
  class: "sim-save-chip",
  "data-peek-target": "library-save"
}, So = { class: "sim-canvas" }, Fo = { class: "sim-section-head" }, Mo = { class: "sim-video-grid" }, xo = ["data-peek-target"], Eo = { class: "sim-cover-wrap" }, Lo = ["src"], Bo = { class: "sim-dur" }, Po = ["title"], zo = { class: "sim-v-up" }, Ro = { class: "sim-video-banner" }, Ao = ["src"], No = { class: "sim-banner-info" }, To = { class: "sim-banner-meta" }, Vo = { key: 0 }, Oo = {
  key: 0,
  class: "sim-banner-stats"
}, Uo = { class: "sim-tabs" }, jo = { class: "sim-tab-panel" }, Do = {
  key: 0,
  class: "sim-info-panel",
  "data-peek-target": "info-desc"
}, Go = {
  key: 0,
  class: "sim-pages"
}, Ko = { class: "sim-desc" }, Wo = {
  key: 1,
  class: "sim-comments-panel",
  "data-peek-target": "comments-list"
}, qo = {
  key: 0,
  class: "sim-loading-note"
}, Ho = { class: "sim-comment-head" }, Jo = {
  key: 0,
  class: "sim-top-tag"
}, Qo = { class: "sim-likes" }, Yo = {
  key: 2,
  class: "sim-subtitle-panel",
  "data-peek-target": "subtitle-lines"
}, Xo = {
  key: 0,
  class: "sim-loading-note"
}, Zo = {
  key: 0,
  class: "sim-verdict-bar"
}, ea = { class: "peek-cursor-tag" }, ta = {
  class: "peek-timeline",
  "aria-label": "行为轨迹"
}, oa = {
  key: 0,
  class: "peek-tl-list"
}, aa = ["onClick"], la = { class: "peek-tl-idx" }, na = { class: "peek-tl-label" }, sa = {
  key: 1,
  class: "peek-tl-list"
}, ia = { class: "peek-tl-idx" }, ra = { class: "peek-tl-label" }, da = { class: "peek-tl-label" }, ua = /* @__PURE__ */ ot({
  __name: "LivePeekModal",
  props: {
    mode: {},
    employeeId: {},
    employeeName: {},
    replayFrames: {},
    running: { type: Boolean },
    backendStale: { type: Boolean }
  },
  emits: ["close", "runNow", "reloadExtension"],
  setup(v, { emit: w }) {
    const p = v, $ = w, k = S(null), B = S(null), L = S([]), C = S(0), N = S(!0);
    let R = null, O = null;
    const M = S({ x: 80, y: 80, visible: !1 }), U = S(0), m = T(() => {
      if (p.mode === "replay") {
        const y = p.replayFrames || [];
        return y.length ? y[Math.min(C.value, y.length - 1)] || y[0] : null;
      }
      return B.value;
    }), G = T(() => {
      const y = m.value?.timelineSteps;
      return Array.isArray(y) && y.length ? y : L.value.length ? L.value : m.value?.cursorLabel ? [m.value.cursorLabel] : [];
    }), u = T(() => {
      const y = m.value?.phase;
      return y === "comments" ? "comments" : y === "subtitle" ? "subtitle" : "info";
    });
    function P(y) {
      const f = Math.max(0, Math.floor(Number(y || 0))), _ = Math.floor(f / 60), j = f % 60;
      return `${_}:${String(j).padStart(2, "0")}`;
    }
    function W(y) {
      const f = Number(y || 0);
      return f >= 1e4 ? `${(f / 1e4).toFixed(1)}万` : String(f);
    }
    async function F() {
      await zt();
      const y = k.value, f = m.value;
      if (!y || !f) {
        M.value.visible = !1;
        return;
      }
      const _ = y.getBoundingClientRect(), j = y.querySelector(`[data-peek-target="${f.cursorTarget}"]`);
      if (!j) {
        M.value = { x: Math.round(_.width * 0.45), y: Math.round(_.height * 0.42), visible: !0 };
        return;
      }
      const J = j.getBoundingClientRect(), de = Math.max(16, Math.min(_.width - 140, J.left - _.left + Math.min(J.width * 0.42, 110))), re = Math.max(16, Math.min(_.height - 36, J.top - _.top + Math.min(J.height * 0.48, 52)));
      M.value = { x: Math.round(de), y: Math.round(re), visible: !0 }, U.value++;
    }
    ke(m, () => {
      F();
    }, { immediate: !0, deep: !0 });
    function K() {
      R && (clearInterval(R), R = null);
    }
    function Q() {
      if (K(), p.mode !== "replay") return;
      const y = p.replayFrames || [];
      y.length <= 1 || (R = setInterval(() => {
        N.value && (C.value < y.length - 1 ? C.value++ : N.value = !1);
      }, 1500));
    }
    function Y() {
      const y = p.replayFrames || [];
      y.length && (!N.value && C.value >= y.length - 1 && (C.value = 0), N.value = !N.value);
    }
    function x(y) {
      if (!y || p.employeeId && y.employeeId !== p.employeeId) return;
      const f = B.value;
      f && f.updatedAt === y.updatedAt && f.bvid === y.bvid && f.cursorTarget === y.cursorTarget && f.cursorLabel === y.cursorLabel && f.active === y.active && f.activeVideo?.desc === y.activeVideo?.desc && f.activeVideo?.descStatus === y.activeVideo?.descStatus && (f.toolHistory?.length || 0) === (y.toolHistory?.length || 0) && (f.timelineSteps?.length || 0) === (y.timelineSteps?.length || 0) || (y.phase === "source" && y.cursorTarget === "folder" ? L.value = y.cursorLabel ? [y.cursorLabel] : [] : y.cursorLabel && L.value[L.value.length - 1] !== y.cursorLabel && (L.value = [...L.value.slice(-19), y.cursorLabel]), B.value = y);
    }
    async function z() {
      if (!(p.mode !== "live" || typeof chrome > "u" || !chrome.storage?.local))
        try {
          const y = await chrome.storage.local.get(ye);
          x(y?.[ye]);
        } catch {
        }
    }
    function g(y, f) {
      p.mode !== "live" || f !== "local" || !y[ye] || x(y[ye].newValue);
    }
    function ee(y) {
      y.key === "Escape" && (y.stopPropagation(), $("close"));
    }
    return at(() => {
      document.addEventListener("keydown", ee), window.addEventListener("resize", F), p.mode === "live" ? (z(), typeof chrome < "u" && chrome.storage?.onChanged?.addListener && chrome.storage.onChanged.addListener(g), O = setInterval(() => {
        z();
      }, 400)) : (C.value = 0, N.value = !0, Q()), F();
    }), lt(() => {
      K(), O && (clearInterval(O), O = null), document.removeEventListener("keydown", ee), window.removeEventListener("resize", F), typeof chrome < "u" && chrome.storage?.onChanged?.removeListener && chrome.storage.onChanged.removeListener(g);
    }), (y, f) => (s(), i("div", {
      class: "peek-overlay",
      onClick: f[4] || (f[4] = Ve((_) => $("close"), ["self"]))
    }, [
      e("section", ro, [
        e("header", uo, [
          e("div", co, [
            e("span", {
              class: A(["peek-status-badge", { live: v.mode === "live" && m.value?.active }])
            }, [
              f[5] || (f[5] = e("i", { class: "peek-status-dot" }, null, -1)),
              e("span", null, d(v.mode === "live" ? m.value?.active ? "LIVE 实况窥屏" : "最近一次实况" : "历史轨迹回放"), 1)
            ], 2),
            e("strong", null, d(m.value?.employeeName || v.employeeName || "数字员工"), 1),
            m.value ? (s(), i("span", vo, d(m.value.cursorLabel), 1)) : b("", !0)
          ]),
          e("div", po, [
            v.mode === "live" && v.employeeId ? (s(), i("button", {
              key: 0,
              type: "button",
              class: "peek-ctl-btn",
              disabled: v.running || !!m.value?.active,
              onClick: f[0] || (f[0] = (_) => $("runNow", v.employeeId))
            }, d(v.running || m.value?.active ? "执行中…" : "▶ 立即试跑 1 条"), 9, mo)) : b("", !0),
            v.mode === "replay" && (v.replayFrames?.length || 0) > 1 ? (s(), i(V, { key: 1 }, [
              e("button", {
                type: "button",
                class: "peek-ctl-btn",
                onClick: Y
              }, d(N.value ? "暂停" : C.value >= (v.replayFrames?.length || 1) - 1 ? "重播" : "继续"), 1),
              e("span", fo, d(C.value + 1) + " / " + d(v.replayFrames?.length), 1)
            ], 64)) : b("", !0),
            e("button", {
              type: "button",
              class: "peek-close-btn",
              "aria-label": "关闭监视器",
              onClick: f[1] || (f[1] = (_) => $("close"))
            }, "×")
          ])
        ]),
        v.mode === "live" && v.backendStale ? (s(), i("div", ko, [
          f[6] || (f[6] = e("span", null, "检测到扩展后台 `background.js` 尚未重载，当前不会推送实时窥屏画面。", -1)),
          e("button", {
            type: "button",
            class: "peek-ctl-btn",
            onClick: f[2] || (f[2] = (_) => $("reloadExtension"))
          }, "🔄 立即热重载扩展")
        ])) : b("", !0),
        m.value ? (s(), i("div", bo, [
          e("div", {
            ref_key: "stageRef",
            ref: k,
            class: "peek-stage"
          }, [
            e("div", ho, [
              f[9] || (f[9] = e("span", { class: "sim-lock" }, "Bilibili · 插件视野仿真", -1)),
              e("span", _o, d(m.value.bvid ? `bilibili.com/video/${m.value.bvid}` : `bilibili.com · ${m.value.sourceTitle}`), 1)
            ]),
            e("div", wo, [
              e("aside", $o, [
                f[13] || (f[13] = e("div", { class: "sim-side-label" }, "数据源", -1)),
                e("div", {
                  class: A(["sim-folder-item", { active: m.value.phase === "source" }]),
                  "data-peek-target": "folder"
                }, [
                  f[10] || (f[10] = e("span", { class: "sim-folder-dot" }, null, -1)),
                  e("span", null, d(m.value.sourceTitle), 1)
                ], 2),
                f[14] || (f[14] = e("div", {
                  class: "sim-side-label",
                  style: { "margin-top": "10px" }
                }, "工作状态", -1)),
                e("div", Io, [
                  m.value.verdict ? (s(), i(V, { key: 0 }, [
                    e("strong", {
                      class: A({ ok: m.value.verdict.worth, skip: !m.value.verdict.worth })
                    }, d(m.value.verdict.worth ? "推荐沉淀" : "判定跳过"), 3),
                    e("span", null, d(m.value.verdict.category) + " · " + d(Math.round(m.value.verdict.score * 100)) + "分", 1)
                  ], 64)) : (s(), i(V, { key: 1 }, [
                    f[11] || (f[11] = e("strong", null, "自主探索中", -1)),
                    f[12] || (f[12] = e("span", null, "按需调用工具研判", -1))
                  ], 64))
                ]),
                m.value.phase === "done" || m.value.cursorTarget === "library-save" ? (s(), i("div", Co, " ✓ 已写入资料库 ")) : b("", !0)
              ]),
              e("main", So, [
                m.value.phase === "source" || !m.value.activeVideo ? (s(), i(V, { key: 0 }, [
                  e("div", Fo, [
                    e("strong", null, d(m.value.sourceTitle), 1),
                    e("small", null, "扫描前 " + d(m.value.sourceVideos.length) + " 条候选视频", 1)
                  ]),
                  e("div", Mo, [
                    (s(!0), i(V, null, q(m.value.sourceVideos, (_) => (s(), i("div", {
                      key: _.bvid,
                      class: A(["sim-video-card", { picked: _.bvid === m.value.bvid }]),
                      "data-peek-target": _.bvid === m.value.bvid ? "video-card" : void 0
                    }, [
                      e("div", Eo, [
                        _.cover ? (s(), i("img", {
                          key: 0,
                          src: _.cover,
                          alt: ""
                        }, null, 8, Lo)) : b("", !0),
                        e("span", Bo, d(P(_.duration)), 1)
                      ]),
                      e("div", {
                        class: "sim-v-title",
                        title: _.title
                      }, d(_.title), 9, Po),
                      e("div", zo, d(_.author), 1)
                    ], 10, xo))), 128))
                  ])
                ], 64)) : (s(), i(V, { key: 1 }, [
                  e("div", Ro, [
                    m.value.activeVideo.cover ? (s(), i("img", {
                      key: 0,
                      class: "sim-banner-cover",
                      src: m.value.activeVideo.cover,
                      alt: ""
                    }, null, 8, Ao)) : b("", !0),
                    e("div", No, [
                      e("h4", null, d(m.value.activeVideo.title), 1),
                      e("div", To, [
                        e("span", null, "UP：" + d(m.value.activeVideo.author), 1),
                        m.value.activeVideo.tname ? (s(), i("span", Vo, d(m.value.activeVideo.tname), 1)) : b("", !0),
                        e("span", null, d(m.value.activeVideo.bvid), 1)
                      ]),
                      m.value.activeVideo.stat ? (s(), i("div", Oo, [
                        e("span", null, "播放 " + d(W(m.value.activeVideo.stat.view)), 1),
                        e("span", null, "点赞 " + d(W(m.value.activeVideo.stat.like)), 1),
                        e("span", null, "投币 " + d(W(m.value.activeVideo.stat.coin)), 1),
                        e("span", null, "收藏 " + d(W(m.value.activeVideo.stat.favorite)), 1)
                      ])) : b("", !0)
                    ])
                  ]),
                  e("div", Uo, [
                    e("span", {
                      class: A(["sim-tab", { active: u.value === "info" }]),
                      "data-peek-target": "tab-info"
                    }, "简介与分P", 2),
                    e("span", {
                      class: A(["sim-tab", { active: u.value === "comments" }]),
                      "data-peek-target": "tab-comments"
                    }, "评论区", 2),
                    e("span", {
                      class: A(["sim-tab", { active: u.value === "subtitle" }]),
                      "data-peek-target": "tab-subtitle"
                    }, "字幕正文", 2)
                  ]),
                  e("div", jo, [
                    u.value === "info" ? (s(), i("div", Do, [
                      m.value.activeVideo.pages?.length ? (s(), i("div", Go, [
                        (s(!0), i(V, null, q(m.value.activeVideo.pages, (_) => (s(), i("span", {
                          key: _.page,
                          class: "sim-page-pill"
                        }, " P" + d(_.page) + " " + d(_.part || "正片"), 1))), 128))
                      ])) : b("", !0),
                      e("p", Ko, d(m.value.activeVideo.desc || (m.value.activeVideo.descStatus === "loading" ? "正在获取视频简介内容…" : m.value.activeVideo.descStatus === "unavailable" ? "暂时无法获取视频简介。" : "该视频暂无简介。")), 1)
                    ])) : u.value === "comments" ? (s(), i("div", Wo, [
                      m.value.comments?.length ? b("", !0) : (s(), i("div", qo, "正在拉取 UP 主置顶与高赞评论…")),
                      (s(!0), i(V, null, q(m.value.comments, (_, j) => (s(), i("div", {
                        key: j,
                        class: A(["sim-comment-row", { pinned: _.isTop }])
                      }, [
                        e("div", Ho, [
                          _.isTop ? (s(), i("span", Jo, "📌 置顶")) : b("", !0),
                          e("strong", null, d(_.author), 1),
                          e("span", Qo, "👍 " + d(_.likes), 1)
                        ]),
                        e("p", null, d(_.message), 1)
                      ], 2))), 128))
                    ])) : (s(), i("div", Yo, [
                      m.value.subtitleLines?.length ? b("", !0) : (s(), i("div", Xo, "正在加载 WBI 字幕轨道…")),
                      (s(!0), i(V, null, q(m.value.subtitleLines, (_, j) => (s(), i("div", {
                        key: j,
                        class: "sim-sub-line"
                      }, d(_), 1))), 128))
                    ]))
                  ]),
                  m.value.verdict ? (s(), i("div", Zo, [
                    e("strong", null, d(m.value.verdict.category) + " · " + d(Math.round(m.value.verdict.score * 100)) + "分", 1),
                    e("span", null, d(m.value.verdict.reason), 1)
                  ])) : b("", !0)
                ], 64))
              ])
            ]),
            M.value.visible ? (s(), i("div", {
              key: 0,
              class: "peek-cursor",
              style: et({ transform: `translate3d(${M.value.x}px, ${M.value.y}px, 0)` })
            }, [
              (s(), i("span", {
                key: U.value,
                class: "peek-cursor-ripple"
              })),
              f[15] || (f[15] = e("svg", {
                class: "peek-cursor-arrow",
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                e("path", {
                  d: "M4.5 3.5l14.5 7.2-6.2 1.8-3.1 5.9L4.5 3.5z",
                  fill: "#6366f1",
                  stroke: "#ffffff",
                  "stroke-width": "1.6",
                  "stroke-linejoin": "round"
                })
              ], -1)),
              e("span", ea, d(m.value.cursorLabel), 1)
            ], 4)) : b("", !0)
          ], 512),
          e("aside", ta, [
            f[17] || (f[17] = e("div", { class: "peek-tl-head" }, "AI 行为时间轴", -1)),
            v.mode === "replay" && v.replayFrames?.length ? (s(), i("div", oa, [
              (s(!0), i(V, null, q(v.replayFrames, (_, j) => (s(), i("button", {
                key: j,
                type: "button",
                class: A(["peek-tl-item", { active: j === C.value, done: j < C.value }]),
                onClick: (J) => {
                  C.value = j, N.value = !1;
                }
              }, [
                e("span", la, d(j + 1), 1),
                e("span", na, d(_.cursorLabel), 1)
              ], 10, aa))), 128))
            ])) : (s(), i("div", sa, [
              (s(!0), i(V, null, q(G.value, (_, j) => (s(), i("div", {
                key: `tl-${j}`,
                class: A(["peek-tl-item", j === G.value.length - 1 ? "active" : "done"])
              }, [
                e("span", ia, d(j === G.value.length - 1 && m.value.active ? "•" : j + 1), 1),
                e("span", ra, d(_), 1)
              ], 2))), 128)),
              (s(!0), i(V, null, q(m.value.toolHistory, (_, j) => (s(), i("div", {
                key: j,
                class: "peek-tl-item done"
              }, [
                f[16] || (f[16] = e("span", { class: "peek-tl-idx" }, "✓", -1)),
                e("span", da, d(_.summary), 1)
              ]))), 128))
            ]))
          ])
        ])) : (s(), i("div", yo, [
          f[7] || (f[7] = e("h3", null, "暂无可展示的窥屏实况", -1)),
          f[8] || (f[8] = e("p", null, "请点击下方「立即试跑 1 条」或开启后台巡检，员工读取收藏夹、视频简介、评论区与字幕的每一步动作都会在这里实时呈现。", -1)),
          v.mode === "live" && v.employeeId ? (s(), i("button", {
            key: 0,
            type: "button",
            class: "peek-ctl-btn",
            style: { "margin-top": "12px" },
            disabled: v.running,
            onClick: f[3] || (f[3] = (_) => $("runNow", v.employeeId))
          }, d(v.running ? "执行中…" : "▶ 立即试跑 1 条"), 9, go)) : b("", !0)
        ]))
      ])
    ]));
  }
}), ca = /* @__PURE__ */ nt(ua, [["__scopeId", "data-v-54fbbe37"]]), va = (v) => v === "rename_folder" || v === "remove_folder" || v === "merge_folders";
function pa(v, w, p) {
  const $ = w ? p(w) : void 0;
  if (w && !$) throw new Error("找不到目标文件夹。");
  const k = /* @__PURE__ */ new Set([v]);
  for (let B = w; B; B = p(B)?.parentId) {
    if (k.has(B)) throw new Error("不能合并到自身或子文件夹。");
    k.add(B);
  }
  return $;
}
function Bt(v) {
  try {
    const w = new URL(String(v || ""));
    return /^https?:$/.test(w.protocol) && !w.username && !w.password ? w.href : "";
  } catch {
    return "";
  }
}
function Ie(v, w, p = !1) {
  const $ = { ...v.params };
  for (const [k, B] of Object.entries(v.refs || {})) {
    const L = w.find((N) => N.id === B);
    if (!L || p && L.status !== "applied" || L.status === "skipped" || L.status === "undone") throw new Error(`前置步骤尚未生效，请先执行 #${L?.order || "?"}。`);
    const C = p ? L.result?.bookmarkFolderId : L.result?.bookmarkFolderId || `new:${L.id}`;
    if (!C) throw new Error("找不到新建的书签目录。");
    k === "bookmarkParent" ? $.parentBookmarkId = C : $.targetFolder = C;
  }
  if (p) {
    const k = w.find((B) => v.dependsOn?.includes(B.id) && B.status !== "applied");
    if (k) throw new Error(`请先执行 #${k.order}。`);
  }
  return $;
}
function ma(v) {
  for (const w of v) {
    let p = w.params;
    try {
      p = Ie(w, v);
    } catch {
    }
    switch (w.type) {
      case "rename_folder":
      case "rename_link":
        w.title = `将「${p.sourceLabel}」改名为「${p.newName}」`;
        break;
      case "remove_folder":
        w.title = `移除「${p.sourceLabel}」，内容移到上一级`;
        break;
      case "merge_folders":
        w.title = `将「${p.sourceLabel}」合并到「${p.targetBookmarkPath || p.targetFolder}」`;
        break;
      case "create_bookmark_folder": {
        const $ = v.find((k) => k.id === w.refs?.bookmarkParent);
        w.title = `在书签目录「${$?.params.folderName || p.parentBookmarkPath || p.parentBookmarkId}」下新建「${p.folderName}」`;
        break;
      }
      case "move_bookmark": {
        const $ = v.find((k) => k.id === w.refs?.bookmarkTarget);
        w.title = `将书签「${p.bookmarkTitle}」移至「${$?.params.folderName || p.targetBookmarkPath || p.targetFolder}」`;
        break;
      }
    }
  }
}
function Pt(v, w, p, $ = "proposal") {
  const k = v.bookmarkFolders.map((M) => ({ ...M, badge: void 0 })), B = v.bookmarks.map((M) => ({ ...M, badge: void 0 })), L = /* @__PURE__ */ new Set(), C = (M) => {
    L.has(M) || (L.add(M), w.find((U) => U.id === M)?.dependsOn?.forEach(C));
  };
  p && C(p);
  const N = /* @__PURE__ */ new Set(), R = [];
  for (const M of w) {
    const U = M.status === "applied";
    if (!U && ($ === "actual" || !["pending", "error"].includes(M.status) || p && !L.has(M.id)) || M.dependsOn?.some((u) => !N.has(u))) continue;
    let m;
    try {
      m = Ie(M, w);
    } catch {
      R.push(`#${M.order}：前置步骤未生效或已跳过。`);
      continue;
    }
    const G = U ? "applied" : "new";
    if (M.type === "rename_link") {
      const u = B.find((P) => P.id === m.bookmarkId);
      u && m.newName && (u.title = m.newName);
    } else if (va(M.type) && m.sourceFolder)
      try {
        const u = k.findIndex((W) => W.id === m.sourceFolder), P = k[u];
        if (!P) continue;
        if (M.type === "rename_folder" && m.newName) P.title = m.newName;
        else {
          const W = pa(P.id, M.type === "merge_folders" ? m.targetFolder : P.parentId, (F) => k.find((K) => K.id === F));
          if (!W) continue;
          for (const F of [...k, ...B]) F.parentId === P.id && (F.parentId = W.id);
          k.splice(u, 1);
        }
      } catch (u) {
        R.push(`#${M.order}：${u.message}`);
        continue;
      }
    else if (M.type === "create_bookmark_folder" && m.folderName) {
      const u = k.find((P) => P.id === m.parentBookmarkId);
      if (!u) {
        R.push(`#${M.order}：书签父目录不存在。`);
        continue;
      }
      k.push({ id: M.result?.bookmarkFolderId || `new:${M.id}`, title: m.folderName, parentId: u.id, path: `${u.path} / ${m.folderName}`, childCount: 0, badge: G });
    } else if (M.type === "move_bookmark") {
      const u = k.find((W) => W.id === m.targetFolder), P = B.find((W) => W.id === m.bookmarkId);
      if (!u || !P) {
        R.push(`#${M.order}：书签目标不存在，保留原位置。`);
        continue;
      }
      Object.assign(P, { parentId: u.id, folderPath: u.path, badge: U ? "applied" : "moved" });
    }
    N.add(M.id);
  }
  const O = (M) => {
    const U = [M.title], m = /* @__PURE__ */ new Set([M.id]);
    let G = k.find((u) => u.id === M.parentId);
    for (; G && !m.has(G.id); )
      U.unshift(G.title), m.add(G.id), G = k.find((u) => u.id === G?.parentId);
    return U.join(" / ");
  };
  return { bookmarkFolders: k.map((M) => ({ ...M, path: O(M), items: B.filter((U) => U.parentId === M.id) })), warnings: R };
}
const fa = ["aria-label"], ka = { class: "org-head-left" }, ya = { key: 0 }, ga = { key: 1 }, ba = { class: "org-head-actions" }, ha = ["disabled"], _a = ["disabled"], wa = { class: "org-body" }, $a = { class: "org-stage-bar" }, Ia = { class: "org-stage-right" }, Ca = {
  class: "org-view-tabs org-mode-tabs",
  role: "tablist",
  "aria-label": "预览视角"
}, Sa = ["aria-selected"], Fa = ["aria-selected"], Ma = ["aria-selected"], xa = ["data-mode"], Ea = {
  key: 0,
  class: "org-stage-empty"
}, La = ["disabled"], Ba = {
  key: 1,
  class: "org-desktop-preview org-bookmarks-preview",
  "data-peek-target": "org-folders"
}, Pa = { class: "part-tabs" }, za = ["data-peek-bm-folder", "data-peek-bm-id", "onClick"], Ra = { key: 0 }, Aa = { key: 1 }, Na = {
  key: 0,
  class: "part-canvas",
  "data-peek-target": "org-links"
}, Ta = {
  key: 0,
  class: "launcher-items launcher-site-items org-preview-grid"
}, Va = ["data-peek-bm-folder", "data-peek-bm-id", "title", "onClick", "onKeydown"], Oa = ["href", "data-peek-bm-item", "title"], Ua = {
  key: 0,
  class: "peek-corner-badge moved"
}, ja = {
  key: 1,
  class: "peek-corner-badge moved"
}, Da = {
  key: 1,
  class: "mini-empty"
}, Ga = {
  key: 2,
  class: "org-flow-svg",
  "aria-hidden": "true"
}, Ka = ["d"], Wa = ["d", "marker-end"], qa = ["cx", "cy"], Ha = {
  key: 0,
  class: "org-folder-drawer",
  "aria-label": "书签文件夹展开预览"
}, Ja = { class: "org-folder-drawer-head" }, Qa = { class: "org-folder-drawer-title" }, Ya = {
  key: 1,
  class: "drawer-state-pill new"
}, Xa = {
  key: 2,
  class: "drawer-state-pill applied"
}, Za = { class: "org-folder-drawer-actions" }, el = { class: "org-folder-drawer-body" }, tl = {
  key: 0,
  class: "launcher-items launcher-site-items org-preview-grid"
}, ol = ["data-peek-bm-folder", "data-peek-bm-id", "onClick", "onKeydown"], al = ["href", "data-peek-bm-item", "title"], ll = {
  key: 0,
  class: "peek-corner-badge moved"
}, nl = {
  key: 1,
  class: "mini-empty"
}, sl = { class: "peek-cursor-tag" }, il = {
  class: "org-checklist",
  "data-peek-target": "org-approval"
}, rl = { class: "checklist-head" }, dl = ["disabled"], ul = {
  key: 0,
  class: "step-toast confirm-box"
}, cl = { class: "confirm-btns" }, vl = {
  key: 1,
  class: "step-toast err",
  role: "alert"
}, pl = {
  key: 2,
  class: "step-toast ok",
  role: "status"
}, ml = {
  key: 3,
  class: "step-toast err",
  role: "alert"
}, fl = {
  key: 4,
  class: "live-steps"
}, kl = {
  key: 5,
  class: "todo-list"
}, yl = ["onMouseenter"], gl = ["disabled", "title", "onClick"], bl = { key: 0 }, hl = { key: 1 }, _l = ["onClick"], wl = { class: "todo-top" }, $l = { class: "step-num" }, Il = {
  key: 0,
  class: "status-tag applied"
}, Cl = {
  key: 1,
  class: "status-tag skipped"
}, Sl = {
  key: 2,
  class: "status-tag skipped"
}, Fl = {
  key: 3,
  class: "status-tag skipped"
}, Ml = { class: "todo-title" }, xl = {
  key: 0,
  class: "todo-dep"
}, El = {
  key: 1,
  class: "todo-reason"
}, Ll = {
  key: 2,
  class: "todo-err"
}, Bl = {
  key: 3,
  class: "todo-edit-row"
}, Pl = { class: "todo-ops" }, zl = ["disabled", "onClick"], Rl = ["disabled", "onClick"], Al = ["disabled", "onClick"], Nl = ["disabled", "onClick"], Tl = {
  key: 6,
  class: "todo-empty"
}, Vl = /* @__PURE__ */ ot({
  __name: "OrganizerPeekModal",
  props: {
    employeeId: {},
    employeeName: {},
    latestRun: {},
    running: { type: Boolean },
    backendStale: { type: Boolean },
    generationError: {}
  },
  emits: ["close", "runNow", "updated", "reloadExtension"],
  setup(v, { emit: w }) {
    const p = v, $ = w, k = S(null), B = S(null), L = T(() => B.value?.id === p.latestRun?.id ? B.value : p.latestRun);
    ke(
      () => p.latestRun,
      (a, l) => {
        a?.id !== l?.id ? (B.value = null, x.value = "", W.value = void 0, N.value = !1) : a && (a.organizerRevision || 0) >= (B.value?.organizerRevision || 0) && (B.value = a);
      }
    );
    const C = S("step");
    ke(
      () => p.employeeId,
      () => {
        k.value = null, W.value = void 0;
      }
    );
    const N = S(!1), { panelRef: R, headerRef: O, initialStyle: M, onHeaderPointerDown: U } = At({
      windowId: "organizer-approval",
      managed: !1,
      defaultWidth: 1140,
      defaultHeight: 740,
      minWidth: 360,
      minHeight: 320
    }), m = S(null), G = S(null), u = S(""), P = S(""), W = S(void 0), F = S(""), K = S(!1), Q = S(""), Y = S(""), x = S(""), z = S(""), g = S({ x: 110, y: 90, visible: !1 }), ee = S(0);
    let y = null;
    const f = T(
      () => !!p.running || !L.value && !!(k.value?.active && k.value?.employeeId === p.employeeId)
    ), _ = T(() => L.value?.organizerSnapshot && !f.value ? L.value.organizerSnapshot : k.value?.employeeId === p.employeeId && k.value.organizerSnapshot || null), j = T(() => f.value ? k.value?.employeeId === p.employeeId ? k.value.organizerSteps || [] : [] : L.value ? L.value.planSteps || [] : k.value?.organizerSteps || []), J = T(() => {
      const a = JSON.parse(JSON.stringify(j.value)), l = a.find((t) => t.id === x.value);
      return l && (l.params.folderName = z.value), ma(a), a;
    }), de = T(
      () => W.value || F.value || void 0
    ), re = T(() => de.value && J.value.find((a) => a.id === de.value) || null), xe = T(() => C.value === "actual" ? /* @__PURE__ */ new Set() : C.value === "step" && re.value ? ["pending", "error"].includes(re.value.status) ? /* @__PURE__ */ new Set([re.value.id]) : /* @__PURE__ */ new Set() : new Set(J.value.filter((a) => ["pending", "error"].includes(a.status)).map((a) => a.id))), st = T(() => {
      const a = re.value;
      return C.value === "step" && a && ["pending", "error"].includes(a.status) && (a.type === "remove_folder" || a.type === "merge_folders") ? J.value.map((l) => l.id === a.id ? { ...l, status: "skipped" } : l) : J.value;
    }), oe = T(() => _.value ? Pt(
      _.value,
      st.value,
      C.value === "step" ? de.value : void 0,
      C.value === "actual" ? "actual" : "proposal"
    ) : { bookmarkFolders: [], warnings: [] }), it = T(() => _.value ? Pt(_.value, J.value, void 0, "actual") : { bookmarkFolders: [], warnings: [] }), Oe = T(() => j.value.some((a) => a.status === "applying" || a.status === "undoing")), ve = T(() => {
      const a = oe.value.bookmarkFolders, l = new Set(a.map((c) => c.id)), t = a.filter((c) => !c.parentId || c.parentId === "0" || !l.has(c.parentId));
      return t.length ? t : a.slice(0, 1);
    });
    ke(
      ve,
      (a) => {
        a.length && (!u.value || !a.some((l) => l.id === u.value)) && (u.value = a[0].id);
      },
      { immediate: !0 }
    );
    const ue = T(
      () => ve.value.find((a) => a.id === u.value) || ve.value[0] || null
    );
    ke(
      [() => u.value, () => C.value],
      () => {
        P.value && !oe.value.bookmarkFolders.some((a) => a.id === P.value) && (P.value = "");
      }
    );
    const ae = T(() => {
      const a = ue.value;
      return a ? oe.value.bookmarkFolders.filter((l) => l.parentId === a.id) : [];
    });
    function Ce(a, l) {
      const t = oe.value.bookmarkFolders;
      let c = t.find((h) => h.id === a || h.title === a);
      const I = /* @__PURE__ */ new Set();
      for (; c && c.parentId && c.parentId !== l && !I.has(c.id); ) {
        I.add(c.id);
        const h = t.find((E) => E.id === c.parentId);
        if (!h) break;
        c = h;
      }
      return c && c.parentId === l ? c.id : "";
    }
    function Ee(a) {
      const l = oe.value.bookmarkFolders, t = new Set(ve.value.map((h) => h.id));
      let c = l.find((h) => h.id === a || h.title === a);
      const I = /* @__PURE__ */ new Set();
      for (; c && !t.has(c.id) && c.parentId && !I.has(c.id); )
        I.add(c.id), c = l.find((h) => h.id === c.parentId);
      return c && t.has(c.id) ? c.id : "";
    }
    const ge = T(() => {
      const a = ue.value;
      if (!a) return [];
      const l = oe.value.bookmarkFolders, t = it.value.bookmarkFolders.find((D) => D.id === a.id), c = /* @__PURE__ */ new Map(), I = xe.value;
      for (const D of J.value) {
        if (D.type !== "move_bookmark" || !I.has(D.id)) continue;
        let H = D.params;
        try {
          H = Ie(D, J.value);
        } catch {
          continue;
        }
        if (!H.bookmarkId || !H.targetFolder) continue;
        const X = l.find((we) => we.id === H.targetFolder || we.title === H.targetFolder);
        if (!X) continue;
        const ne = Ce(X.id, a.id);
        ne && c.set(H.bookmarkId, {
          targetFolderTitle: X.title,
          rootFolderId: ne,
          stepId: D.id
        });
      }
      const h = [], E = /* @__PURE__ */ new Set();
      for (const D of t?.items || []) {
        const H = c.get(D.id);
        if (H)
          h.push({
            id: D.id,
            title: D.title,
            url: D.url,
            badge: "moved",
            pendingTargetFolder: H.targetFolderTitle,
            pendingRootFolderId: H.rootFolderId,
            stepId: H.stepId
          }), E.add(D.id);
        else {
          const X = a.items.find((ne) => ne.id === D.id);
          X && (h.push({ id: X.id, title: X.title, url: X.url, badge: X.badge }), E.add(D.id));
        }
      }
      for (const D of a.items)
        E.has(D.id) || (h.push({ id: D.id, title: D.title, url: D.url, badge: D.badge }), E.add(D.id));
      return h;
    });
    function Ue(a) {
      const t = oe.value.bookmarkFolders.filter((I) => I.parentId === a.id), c = [...a.items];
      for (const I of t)
        for (const h of I.items) {
          if (c.length >= 9) break;
          c.push(h);
        }
      return {
        title: a.title,
        preview: c.slice(0, 9),
        count: a.items.length + t.length
      };
    }
    const le = T(
      () => P.value && oe.value.bookmarkFolders.find((a) => a.id === P.value) || null
    ), je = T(
      () => le.value ? oe.value.bookmarkFolders.filter((a) => a.parentId === le.value?.id) : []
    );
    function be(a) {
      u.value = a, P.value = "";
    }
    function Le(a) {
      P.value = P.value === a ? "" : a;
    }
    function rt() {
      const a = le.value?.parentId;
      !a || a === ue.value?.id || a === "0" ? P.value = "" : P.value = a;
    }
    const me = S([]);
    function De(a, l, t, c, I) {
      const h = l.getBoundingClientRect(), E = t.getBoundingClientRect();
      if (h.width <= 0 || E.width <= 0) return null;
      const D = h.left - c.left + h.width * 0.5, H = h.top - c.top + Math.min(h.height * 0.36, 30), X = E.left - c.left + E.width * 0.5, ne = E.top - c.top + Math.min(E.height * 0.38, t.classList.contains("size-large") ? 68 : 30), we = X - D, $e = ne - H, qe = Math.hypot(we, $e);
      if (qe < 10) return null;
      const Ot = (D + X) * 0.5, Ut = Math.max(18, Math.min(46, qe * 0.22)), mt = Ot + ($e > 20 ? -12 : $e < -20 ? 12 : 0), ft = Math.max(6, Math.min(H, ne) - Ut), bt = mt - D, ht = ft - H, _t = Math.hypot(bt, ht) || 1, wt = Math.min(18, qe * 0.22), $t = D + bt / _t * wt, It = H + ht / _t * wt, Ct = X - mt, St = ne - ft, Ft = Math.hypot(Ct, St) || 1, jt = t.classList.contains("size-large"), Mt = Math.min(jt ? 42 : 25, qe * 0.32), xt = X - Ct / Ft * Mt, Et = ne - St / Ft * Mt;
      return {
        id: a,
        path: `M ${$t.toFixed(1)} ${It.toFixed(1)} Q ${mt.toFixed(1)} ${ft.toFixed(1)} ${xt.toFixed(1)} ${Et.toFixed(1)}`,
        sx: Number($t.toFixed(1)),
        sy: Number(It.toFixed(1)),
        ex: Number(xt.toFixed(1)),
        ey: Number(Et.toFixed(1)),
        focused: I
      };
    }
    function Be() {
      const a = G.value;
      if (!a) {
        me.value = [];
        return;
      }
      const l = a.getBoundingClientRect();
      if (l.width <= 0 || l.height <= 0) {
        me.value = [];
        return;
      }
      const t = [], c = xe.value;
      for (const h of ge.value) {
        if (!h.pendingRootFolderId) continue;
        const E = Array.from(a.querySelectorAll("[data-peek-bm-item]")).find((ne) => ne.dataset.peekBmItem === h.id), D = Array.from(a.querySelectorAll("[data-peek-bm-id]")).find((ne) => ne.dataset.peekBmId === h.pendingRootFolderId);
        if (!E || !D) continue;
        const H = !!(de.value && de.value === h.stepId) || Fe.value?.bookmarkId === h.id, X = De(`bm:${h.id}->${h.pendingRootFolderId}`, E, D, l, H);
        X && t.push(X);
      }
      const I = ue.value?.id;
      for (const h of J.value) {
        if (h.type !== "merge_folders" || !c.has(h.id) || !I) continue;
        let E = h.params;
        try {
          E = Ie(h, J.value);
        } catch {
          continue;
        }
        if (!E.sourceFolder || !E.targetFolder) continue;
        const D = Ce(E.targetFolder, I) || E.targetFolder, H = Array.from(a.querySelectorAll("[data-peek-bm-id]")).find(($e) => $e.dataset.peekBmId === E.sourceFolder), X = Array.from(a.querySelectorAll("[data-peek-bm-id]")).find(($e) => $e.dataset.peekBmId === D);
        if (!H || !X || H === X) continue;
        const ne = de.value === h.id, we = De(`bm-merge:${E.sourceFolder}->${E.targetFolder}`, H, X, l, ne);
        we && t.push(we);
      }
      me.value = t;
    }
    const Se = T(() => j.value.filter((a) => a.status === "pending" || a.status === "error").length), dt = T(() => j.value.filter((a) => a.status === "applied").length), he = T(() => k.value?.employeeId === p.employeeId && k.value?.timelineSteps?.length ? k.value.timelineSteps : []), pe = T(() => re.value), _e = T(() => f.value && k.value?.cursorLabel ? k.value.cursorLabel : pe.value ? pe.value.title : "");
    function ut(a) {
      switch (a.type) {
        case "create_bookmark_folder":
          return "书签目录";
        case "move_bookmark":
          return "书签归档";
        case "rename_folder":
        case "rename_link":
          return "改名";
        case "remove_folder":
          return "移除文件夹";
        case "merge_folders":
          return "合并文件夹";
      }
    }
    const fe = T(() => {
      const a = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map(), t = xe.value;
      for (const c of J.value) {
        if (!t.has(c.id)) continue;
        let I = c.params;
        try {
          I = Ie(c, J.value);
        } catch {
          continue;
        }
        if (c.type === "rename_folder" && I.sourceFolder) {
          const h = I.newName || "";
          h && a.set(I.sourceFolder, { text: `→ ${h}`, kind: "rename" });
        } else if (c.type === "remove_folder" && I.sourceFolder)
          a.set(I.sourceFolder, { text: "× 待移除", kind: "remove" });
        else if (c.type === "merge_folders" && I.sourceFolder) {
          const h = oe.value.bookmarkFolders.find((E) => E.id === I.targetFolder || E.title === I.targetFolder);
          a.set(I.sourceFolder, { text: `→ 并入「${h?.title || I.targetBookmarkPath || ""}」`, kind: "merge" });
        } else if (c.type === "rename_link" && I.newName && I.bookmarkId)
          l.set(I.bookmarkId, `✎ ${I.newName}`);
        else if (c.type === "move_bookmark" && I.bookmarkId && I.targetFolder) {
          const h = oe.value.bookmarkFolders.find((E) => E.id === I.targetFolder || E.title === I.targetFolder);
          h && l.set(I.bookmarkId, `→ ${h.title}`);
        }
      }
      return { bookmarkFolders: a, bookmarkLinks: l };
    }), Fe = T(() => {
      if (!pe.value) return null;
      try {
        return Ie(pe.value, J.value);
      } catch {
        return pe.value.params;
      }
    });
    function Ge(a, l) {
      const t = Fe.value;
      return t ? t.targetFolder === a || t.targetFolder === l || t.folderName === l || t.parentBookmarkId === a || t.sourceFolder === a || t.sourceFolder === l : !1;
    }
    function Me(a) {
      const l = Fe.value;
      return l ? !!l.bookmarkId && l.bookmarkId === a : !1;
    }
    function ct() {
      const a = m.value;
      if (!a) return null;
      if (!f.value && pe.value) {
        const t = pe.value, c = Fe.value || t.params;
        if (t.type === "rename_link" && c.bookmarkId) {
          const h = Array.from(a.querySelectorAll("[data-peek-bm-item]")).find((E) => E.dataset.peekBmItem === c.bookmarkId);
          if (h) return h;
        }
        if (t.type === "move_bookmark" && c.bookmarkId) {
          const h = Array.from(a.querySelectorAll("[data-peek-bm-item]")).find((E) => E.dataset.peekBmItem === c.bookmarkId);
          if (h) return h;
        }
        const I = t.type === "create_bookmark_folder" ? `new:${t.id}` : c.sourceFolder || c.targetFolder || c.folderName;
        if (I) {
          const h = Array.from(a.querySelectorAll("[data-peek-bm-id]")).find((E) => E.dataset.peekBmId === I || E.dataset.peekBmFolder === I);
          if (h) return h;
        }
        if (c.folderName) {
          const h = Array.from(a.querySelectorAll("[data-peek-bm-folder]")).find((E) => E.dataset.peekBmFolder === c.folderName);
          if (h) return h;
        }
        if (c.parentBookmarkId) {
          const h = Array.from(a.querySelectorAll("[data-peek-bm-id]")).find((E) => E.dataset.peekBmId === c.parentBookmarkId);
          if (h) return h;
        }
        return a.querySelector('[data-peek-target="org-bookmarks"]');
      }
      const l = k.value?.cursorTarget;
      return l && l !== "org-approval" ? a.querySelector(`[data-peek-target="${l}"]`) : null;
    }
    async function Pe() {
      await zt(), Be();
      const a = m.value;
      if (!a || !_.value && !f.value) {
        g.value.visible = !1;
        return;
      }
      const l = a.getBoundingClientRect();
      if (l.width <= 0 || l.height <= 0) return;
      if (f.value && k.value?.cursorTarget === "org-approval") {
        g.value = {
          x: Math.max(24, Math.round(l.width - 190)),
          y: 78,
          visible: !!_e.value
        }, ee.value++;
        return;
      }
      const t = ct();
      if (!t) {
        g.value = {
          x: Math.round(l.width * 0.42),
          y: Math.round(l.height * 0.36),
          visible: !!_e.value
        };
        return;
      }
      const c = t.getBoundingClientRect(), I = Math.max(18, Math.min(l.width - 170, c.left - l.left + Math.min(c.width * 0.48, 72))), h = Math.max(46, Math.min(l.height - 42, c.top - l.top + Math.min(c.height * 0.52, 42)));
      g.value = { x: Math.round(I), y: Math.round(h), visible: !0 }, ee.value++;
    }
    ke(
      [
        ue,
        P,
        C,
        de,
        J,
        f,
        () => k.value?.cursorTarget,
        () => k.value?.cursorLabel
      ],
      () => {
        Pe();
      },
      { immediate: !0 }
    );
    function ze(a) {
      W.value = a.id;
      let l = a.params;
      try {
        l = Ie(a, J.value);
      } catch {
      }
      const t = _.value?.bookmarks.find((E) => E.id === l.bookmarkId), c = l.sourceFolder || l.targetFolder || l.folderName || l.parentBookmarkId || t?.parentId, I = c ? Ee(c) : t?.parentId ? Ee(t.parentId) : "";
      I && u.value !== I && be(I);
      const h = oe.value.bookmarkFolders;
      if (a.type === "rename_link" && t?.parentId && t.parentId !== I && t.parentId !== "0")
        P.value = t.parentId;
      else if (a.type === "move_bookmark" && l.targetFolder) {
        const E = h.find((H) => H.id === l.targetFolder || H.title === l.targetFolder);
        !(!t || !t.parentId || t.parentId === I || t.parentId === "0") || E && E.parentId !== I ? P.value = E?.id || "" : P.value = "";
      } else if (a.type === "create_bookmark_folder" && l.parentBookmarkId && l.parentBookmarkId !== I && l.parentBookmarkId !== "0")
        P.value = l.parentBookmarkId;
      else if (l.sourceFolder) {
        const E = h.find((D) => D.id === l.sourceFolder);
        P.value = E && E.parentId && E.parentId !== I && E.parentId !== "0" ? E.parentId : "";
      } else
        P.value = "";
    }
    function vt(a) {
      if (["pending", "error"].includes(a.status)) {
        if (x.value === a.id) {
          x.value = "";
          return;
        }
        x.value = a.id, z.value = a.params.folderName || "";
      }
    }
    async function Ke(a) {
      if (!(!L.value?.id || F.value || K.value || f.value || !["pending", "error"].includes(a.status))) {
        F.value = a.id, Y.value = "", Q.value = "";
        try {
          const l = x.value === a.id && a.type === "create_bookmark_folder" ? { folderName: z.value } : void 0, t = await ie(
            typeof chrome > "u" ? null : chrome.runtime,
            "apply-plan-step",
            {
              runId: L.value.id,
              stepId: a.id,
              ...l ? { patch: l } : {}
            }
          );
          B.value = t.run, x.value = "", Q.value = t?.note || `已生效：${a.title}`, $("updated");
        } catch (l) {
          Y.value = l instanceof Error ? l.message : "执行步骤失败。", await Ae();
        } finally {
          F.value = "";
        }
      }
    }
    async function pt(a) {
      if (!(!L.value?.id || F.value || K.value || f.value || !["pending", "error", "skipped"].includes(a.status))) {
        F.value = a.id, Y.value = "";
        try {
          const l = await ie(
            typeof chrome > "u" ? null : chrome.runtime,
            "skip-plan-step",
            { runId: L.value.id, stepId: a.id }
          );
          B.value = l.run, x.value === a.id && (x.value = ""), Q.value = l.note, $("updated");
        } catch (l) {
          Y.value = l instanceof Error ? l.message : "更新状态失败。";
        } finally {
          F.value = "";
        }
      }
    }
    async function Re() {
      if (!L.value?.id || K.value || F.value || f.value || Oe.value || x.value) return;
      if (!N.value) {
        N.value = !0;
        return;
      }
      N.value = !1;
      const a = L.value.id, l = j.value.filter((c) => c.status === "pending" || c.status === "error");
      if (!l.length) return;
      K.value = !0, Y.value = "", Q.value = "";
      let t = 0;
      try {
        for (const c of l) {
          F.value = c.id, ze(c);
          try {
            const I = await ie(
              typeof chrome > "u" ? null : chrome.runtime,
              "apply-plan-step",
              { runId: a, stepId: c.id }
            );
            B.value = I.run, t++;
          } catch (I) {
            Y.value = `已生效 ${t} 步，第 #${c.order} 步停止：${I instanceof Error ? I.message : "失败"}`, await Ae();
            break;
          }
        }
        $("updated"), t > 0 && !Y.value && (Q.value = `已依次生效全部 ${t} 步，新标签页与书签已同步更新！`);
      } finally {
        F.value = "", K.value = !1;
      }
    }
    async function Ae() {
      try {
        const l = (await ie(chrome.runtime, "list", {})).runs.find((t) => t.id === L.value?.id);
        l && (B.value = l);
      } catch {
      }
      $("updated");
    }
    async function We(a) {
      if (!(!L.value || F.value || K.value || f.value)) {
        F.value = a.id, Y.value = "";
        try {
          const l = await ie(
            chrome.runtime,
            "undo-plan-step",
            { runId: L.value.id, stepId: a.id }
          );
          B.value = l.run, Q.value = l.note, $("updated");
        } catch (l) {
          Y.value = l instanceof Error ? l.message : "撤销失败。", await Ae();
        } finally {
          F.value = "";
        }
      }
    }
    function Ne(a) {
      R.value && !a.composedPath().includes(R.value) && !F.value && !K.value && $("close");
    }
    function r(a) {
      a.key === "Escape" && !F.value && !K.value && $("close");
    }
    async function o() {
      if (!(typeof chrome > "u" || !chrome.storage?.local))
        try {
          const l = (await chrome.storage.local.get(ye))?.[ye];
          l && l.employeeId === p.employeeId && l.mode === "organizer" && (k.value = l);
        } catch {
        }
    }
    function n(a, l) {
      if (l === "local" && a[ye]?.newValue) {
        const t = a[ye].newValue;
        t.employeeId === p.employeeId && t.mode === "organizer" && (k.value = t);
      }
    }
    return at(() => {
      document.addEventListener("pointerdown", Ne), document.addEventListener("keydown", r), window.addEventListener("resize", Be), o(), typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.addListener(n), y = setInterval(() => {
        p.running && !document.hidden && o();
      }, 450);
    }), lt(() => {
      document.removeEventListener("pointerdown", Ne), document.removeEventListener("keydown", r), window.removeEventListener("resize", Be), typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.removeListener(n), y && clearInterval(y);
    }), (a, l) => (s(), Te(Rt, { to: "body" }, [
      e("section", {
        ref_key: "panelRef",
        ref: R,
        class: "org-modal",
        style: et(ce(M)),
        role: "dialog",
        "aria-modal": "false",
        "aria-label": `${v.employeeName} 预览与审批`
      }, [
        e("header", {
          ref_key: "headerRef",
          ref: O,
          class: "org-head",
          onPointerdown: l[3] || (l[3] = //@ts-ignore
          (...t) => ce(U) && ce(U)(...t))
        }, [
          e("div", ka, [
            e("span", {
              class: A(["org-dot", { live: f.value }])
            }, null, 2),
            e("div", null, [
              e("strong", null, d(v.employeeName) + " · 整理窥屏与逐条审批", 1),
              L.value?.planSummary ? (s(), i("small", ya, d(L.value.planSummary), 1)) : (s(), i("small", ga, "只读生成建议：左侧实时预演整理效果，右侧每点击 1 步才真正写入那 1 步。"))
            ])
          ]),
          e("div", ba, [
            v.backendStale ? (s(), i("button", {
              key: 0,
              type: "button",
              class: "org-btn warn",
              onClick: l[0] || (l[0] = (t) => $("reloadExtension"))
            }, " 🔄 热重载扩展 ")) : b("", !0),
            e("button", {
              type: "button",
              class: "org-btn primary",
              disabled: f.value || !!F.value || K.value,
              onClick: l[1] || (l[1] = (t) => $("runNow", v.employeeId))
            }, d(f.value ? "盘点规划中…" : "↻ 重新盘点提案"), 9, ha),
            e("button", {
              type: "button",
              class: "org-btn subtle",
              disabled: !!F.value || K.value,
              "aria-label": "关闭审批窗",
              onClick: l[2] || (l[2] = (t) => $("close"))
            }, "✕", 8, _a)
          ])
        ], 544),
        e("div", wa, [
          e("div", {
            ref_key: "stageRef",
            ref: m,
            class: "org-stage"
          }, [
            e("div", $a, [
              l[14] || (l[14] = e("div", {
                class: "org-view-tabs",
                role: "tablist"
              }, [
                e("button", {
                  type: "button",
                  role: "tab",
                  "data-peek-target": "org-bookmarks",
                  "aria-selected": "true",
                  class: "active"
                }, " 🔖 浏览器书签树 ")
              ], -1)),
              e("div", Ia, [
                e("div", Ca, [
                  e("button", {
                    type: "button",
                    role: "tab",
                    "aria-selected": C.value === "step",
                    class: A({ active: C.value === "step" }),
                    title: "悬停或执行某一步时，仅隔离展示这一步及其前置效果",
                    onClick: l[4] || (l[4] = (t) => C.value = "step")
                  }, " 跟随单步 ", 10, Sa),
                  e("button", {
                    type: "button",
                    role: "tab",
                    "aria-selected": C.value === "proposal",
                    class: A({ active: C.value === "proposal" }),
                    title: "预览全部待生效步骤叠加后的最终状态",
                    onClick: l[5] || (l[5] = (t) => C.value = "proposal")
                  }, " 全案终态 ", 10, Fa),
                  e("button", {
                    type: "button",
                    role: "tab",
                    "aria-selected": C.value === "actual",
                    class: A({ active: C.value === "actual" }),
                    title: "仅展示目前已写入 Chrome 的真实状态",
                    onClick: l[6] || (l[6] = (t) => C.value = "actual")
                  }, " 当前真实 ", 10, Ma)
                ]),
                e("span", {
                  class: "org-flow-hint",
                  "data-mode": C.value === "step" ? "step" : "flow"
                }, [
                  l[13] || (l[13] = e("i", {
                    class: "hint-dash",
                    "aria-hidden": "true"
                  }, null, -1)),
                  e("span", null, d(C.value === "actual" ? "当前已生效现状" : "虚线指向待操作目标"), 1)
                ], 8, xa)
              ])
            ]),
            e("div", {
              class: "stage-scroll",
              onScroll: l[9] || (l[9] = (t) => {
                Pe();
              })
            }, [
              (s(!0), i(V, null, q(oe.value.warnings, (t) => (s(), i("p", {
                key: t,
                class: "step-toast err"
              }, d(t), 1))), 128)),
              _.value ? (s(), i("div", Ba, [
                e("div", Pa, [
                  (s(!0), i(V, null, q(ve.value, (t) => (s(), i("button", {
                    key: t.id,
                    type: "button",
                    class: A(["part-tab", { active: ue.value?.id === t.id, isNew: t.badge === "new", isApplied: t.badge === "applied" }]),
                    "data-peek-bm-folder": t.title,
                    "data-peek-bm-id": t.id,
                    onClick: (c) => be(t.id)
                  }, [
                    e("span", null, d(t.title), 1),
                    t.badge === "new" ? (s(), i("em", Ra, "+待建")) : t.badge === "applied" ? (s(), i("em", Aa, "✓已生效")) : b("", !0)
                  ], 10, za))), 128))
                ]),
                ue.value ? (s(), i("div", Na, [
                  e("div", {
                    ref_key: "gridWrapRef",
                    ref: G,
                    class: "grid-stage-wrap"
                  }, [
                    ae.value.length || ge.value.length ? (s(), i("div", Ta, [
                      (s(!0), i(V, null, q(ae.value, (t) => (s(), i("div", {
                        key: t.id,
                        class: A(["launcher-folder size-small", [
                          t.badge ? `peek-${t.badge}` : "",
                          Ge(t.id, t.title) ? "peek-focus" : "",
                          P.value === t.id ? "is-open" : ""
                        ]]),
                        "data-peek-bm-folder": t.title,
                        "data-peek-bm-id": t.id,
                        title: `${t.path || t.title}（点击在下方展开文件夹）`,
                        role: "button",
                        tabindex: "0",
                        onClick: (c) => Le(t.id),
                        onKeydown: Lt(Ve((c) => Le(t.id), ["prevent"]), ["enter"])
                      }, [
                        He(Ye, {
                          folder: Ue(t),
                          size: "small"
                        }, {
                          default: Je(() => [
                            fe.value.bookmarkFolders.get(t.id) ? (s(), i("span", {
                              key: 0,
                              class: A(["peek-corner-badge", fe.value.bookmarkFolders.get(t.id).kind])
                            }, d(fe.value.bookmarkFolders.get(t.id).text), 3)) : t.badge ? (s(), i("span", {
                              key: 1,
                              class: A(["peek-corner-badge", t.badge])
                            }, d(t.badge === "applied" ? "✓已建" : "+待建"), 3)) : b("", !0)
                          ]),
                          _: 2
                        }, 1032, ["folder"])
                      ], 42, Va))), 128)),
                      (s(!0), i(V, null, q(ge.value, (t) => (s(), i("a", {
                        href: ce(Bt)(t.url) || void 0,
                        target: "_blank",
                        rel: "noreferrer",
                        key: t.id,
                        class: A(["launcher-link", [
                          t.pendingTargetFolder ? "peek-moving-out" : t.badge ? `peek-${t.badge}` : "",
                          Me(t.id) ? "peek-focus" : ""
                        ]]),
                        "data-peek-bm-item": t.id,
                        title: t.pendingTargetFolder ? `${t.title} → 待移入「${t.pendingTargetFolder}」
${t.url}` : `${t.title}
${t.url}`
                      }, [
                        He(Ye, { link: t }, {
                          default: Je(() => [
                            fe.value.bookmarkLinks.get(t.id) ? (s(), i("span", Ua, d(fe.value.bookmarkLinks.get(t.id)), 1)) : t.pendingTargetFolder ? (s(), i("span", ja, " → " + d(t.pendingTargetFolder), 1)) : t.badge ? (s(), i("span", {
                              key: 2,
                              class: A(["peek-corner-badge", t.badge])
                            }, d(t.badge === "applied" ? "✓" : "移入"), 3)) : b("", !0)
                          ]),
                          _: 2
                        }, 1032, ["link"])
                      ], 10, Oa))), 128))
                    ])) : (s(), i("p", Da, " 该书签栏板块下暂无目录或书签。 ")),
                    me.value.length ? (s(), i("svg", Ga, [
                      l[18] || (l[18] = e("defs", null, [
                        e("marker", {
                          id: "org-bm-flow-arrow",
                          viewBox: "0 0 10 10",
                          refX: "7.5",
                          refY: "5",
                          markerWidth: "6",
                          markerHeight: "6",
                          orient: "auto-start-reverse"
                        }, [
                          e("path", {
                            d: "M 1 1.5 L 8.5 5 L 1 8.5 z",
                            fill: "#0284c7"
                          })
                        ]),
                        e("marker", {
                          id: "org-bm-flow-arrow-focus",
                          viewBox: "0 0 10 10",
                          refX: "7.5",
                          refY: "5",
                          markerWidth: "6.5",
                          markerHeight: "6.5",
                          orient: "auto-start-reverse"
                        }, [
                          e("path", {
                            d: "M 1 1.5 L 8.5 5 L 1 8.5 z",
                            fill: "#0ea5e9"
                          })
                        ])
                      ], -1)),
                      (s(!0), i(V, null, q(me.value, (t) => (s(), i("g", {
                        key: t.id,
                        class: A({ focused: t.focused })
                      }, [
                        e("path", {
                          d: t.path,
                          class: "org-flow-halo"
                        }, null, 8, Ka),
                        e("path", {
                          d: t.path,
                          class: "org-flow-path",
                          "marker-end": t.focused ? "url(#org-bm-flow-arrow-focus)" : "url(#org-bm-flow-arrow)"
                        }, null, 8, Wa),
                        e("circle", {
                          cx: t.sx,
                          cy: t.sy,
                          r: "2.8",
                          class: "org-flow-dot"
                        }, null, 8, qa)
                      ], 2))), 128))
                    ])) : b("", !0)
                  ], 512),
                  le.value ? (s(), i("section", Ha, [
                    e("header", Ja, [
                      e("div", Qa, [
                        le.value.parentId && le.value.parentId !== ue.value.id && le.value.parentId !== "0" ? (s(), i("button", {
                          key: 0,
                          type: "button",
                          class: "org-folder-icon-btn back",
                          title: "返回上一级文件夹",
                          onClick: rt
                        }, " ‹ ")) : b("", !0),
                        e("h3", null, d(le.value.title), 1),
                        le.value.badge === "new" ? (s(), i("span", Ya, "+待建")) : le.value.badge === "applied" ? (s(), i("span", Xa, "✓已建")) : b("", !0)
                      ]),
                      e("div", Za, [
                        l[19] || (l[19] = e("span", {
                          class: "org-folder-icon-btn plus",
                          "aria-hidden": "true"
                        }, "+", -1)),
                        e("button", {
                          type: "button",
                          class: "org-folder-icon-btn close",
                          title: "关闭文件夹",
                          "aria-label": "关闭文件夹",
                          onClick: l[8] || (l[8] = (t) => P.value = "")
                        }, " × ")
                      ])
                    ]),
                    e("div", el, [
                      je.value.length || le.value.items.length ? (s(), i("div", tl, [
                        (s(!0), i(V, null, q(je.value, (t) => (s(), i("div", {
                          key: t.id,
                          class: A(["launcher-folder size-small", [t.badge ? `peek-${t.badge}` : "", Ge(t.id, t.title) ? "peek-focus" : ""]]),
                          "data-peek-bm-folder": t.title,
                          "data-peek-bm-id": t.id,
                          role: "button",
                          tabindex: "0",
                          onClick: (c) => P.value = t.id,
                          onKeydown: Lt(Ve((c) => P.value = t.id, ["prevent"]), ["enter"])
                        }, [
                          He(Ye, {
                            folder: Ue(t),
                            size: "small"
                          }, {
                            default: Je(() => [
                              t.badge ? (s(), i("span", {
                                key: 0,
                                class: A(["peek-corner-badge", t.badge])
                              }, d(t.badge === "applied" ? "✓已建" : "+待建"), 3)) : b("", !0)
                            ]),
                            _: 2
                          }, 1032, ["folder"])
                        ], 42, ol))), 128)),
                        (s(!0), i(V, null, q(le.value.items, (t) => (s(), i("a", {
                          href: ce(Bt)(t.url) || void 0,
                          target: "_blank",
                          rel: "noreferrer",
                          key: t.id,
                          class: A(["launcher-link", [t.badge ? `peek-${t.badge}` : "", Me(t.id) ? "peek-focus" : ""]]),
                          "data-peek-bm-item": t.id,
                          title: `${t.title}
${t.url}`
                        }, [
                          He(Ye, { link: t }, {
                            default: Je(() => [
                              fe.value.bookmarkLinks.get(t.id) ? (s(), i("span", ll, d(fe.value.bookmarkLinks.get(t.id)), 1)) : t.badge ? (s(), i("span", {
                                key: 1,
                                class: A(["peek-corner-badge", t.badge])
                              }, d(t.badge === "applied" ? "✓" : "移入"), 3)) : b("", !0)
                            ]),
                            _: 2
                          }, 1032, ["link"])
                        ], 10, al))), 128))
                      ])) : (s(), i("p", nl, "暂无书签，审批移入后将在此处显示"))
                    ])
                  ])) : b("", !0)
                ])) : b("", !0)
              ])) : (s(), i("div", Ea, [
                l[15] || (l[15] = e("div", { class: "empty-icon" }, "🧭", -1)),
                l[16] || (l[16] = e("h4", null, "准备就绪 · 点击右上角开始盘点", -1)),
                l[17] || (l[17] = e("p", null, "专员会只读读取你的浏览器书签树，并在右侧生成类似 Todoist 的待审批列表。", -1)),
                e("button", {
                  type: "button",
                  class: "org-btn primary",
                  disabled: f.value,
                  onClick: l[7] || (l[7] = (t) => $("runNow", v.employeeId))
                }, d(f.value ? "盘点中…" : "▶ 开始生成整理提案"), 9, La)
              ]))
            ], 32),
            g.value.visible && _e.value ? (s(), i("div", {
              key: 0,
              class: "peek-cursor",
              style: et({ transform: `translate3d(${g.value.x}px, ${g.value.y}px, 0)` })
            }, [
              (s(), i("span", {
                key: ee.value,
                class: "peek-cursor-ripple"
              })),
              l[20] || (l[20] = e("svg", {
                class: "peek-cursor-arrow",
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                e("path", {
                  d: "M4.5 3.5l14.5 7.2-6.2 1.8-3.1 5.9L4.5 3.5z",
                  fill: "#0ea5e9",
                  stroke: "#ffffff",
                  "stroke-width": "1.6",
                  "stroke-linejoin": "round"
                })
              ], -1)),
              e("span", sl, d(_e.value), 1)
            ], 4)) : b("", !0)
          ], 512),
          e("aside", il, [
            e("div", rl, [
              e("div", null, [
                l[21] || (l[21] = e("strong", null, "整理待办清单", -1)),
                e("small", null, "点击圆圈才生效 · 待批 " + d(Se.value) + " · 已生效 " + d(dt.value), 1)
              ]),
              Se.value > 0 && !f.value ? (s(), i("button", {
                key: 0,
                type: "button",
                class: "apply-all-btn",
                disabled: K.value || !!F.value || Oe.value || !!x.value,
                onClick: Re
              }, d(K.value ? "执行中…" : `全部生效 (${Se.value})`), 9, dl)) : b("", !0)
            ]),
            N.value ? (s(), i("div", ul, [
              e("span", null, "将按顺序执行剩余 " + d(Se.value) + " 步（已跳过项不执行）。", 1),
              e("div", cl, [
                e("button", {
                  type: "button",
                  class: "org-btn primary",
                  onClick: Re
                }, "确认全部生效"),
                e("button", {
                  type: "button",
                  class: "org-btn subtle",
                  onClick: l[10] || (l[10] = (t) => N.value = !1)
                }, "取消")
              ])
            ])) : b("", !0),
            v.generationError ? (s(), i("p", vl, "提案生成失败：" + d(v.generationError), 1)) : b("", !0),
            Q.value ? (s(), i("p", pl, d(Q.value), 1)) : b("", !0),
            Y.value ? (s(), i("p", ml, d(Y.value), 1)) : b("", !0),
            f.value && he.value.length ? (s(), i("div", fl, [
              (s(!0), i(V, null, q(he.value, (t, c) => (s(), i("div", {
                key: c,
                class: "live-step-row"
              }, [
                l[22] || (l[22] = e("span", { class: "live-dot" }, null, -1)),
                e("span", null, d(t), 1)
              ]))), 128))
            ])) : b("", !0),
            j.value.length ? (s(), i("div", kl, [
              (s(!0), i(V, null, q(J.value, (t) => (s(), i("article", {
                key: t.id,
                class: A(["todo-item", [t.status, { active: W.value === t.id }]]),
                onMouseenter: (c) => ze(t),
                onMouseleave: l[12] || (l[12] = (c) => W.value = void 0)
              }, [
                e("button", {
                  type: "button",
                  class: "todo-check",
                  disabled: !!F.value || K.value || f.value || !["pending", "error"].includes(t.status),
                  title: t.status === "applied" ? "已写入生效" : "点击立即生效这一步",
                  onClick: (c) => Ke(t)
                }, [
                  F.value === t.id ? (s(), i("span", bl, "…")) : t.status === "applied" ? (s(), i("span", hl, "✓")) : b("", !0)
                ], 8, gl),
                e("div", {
                  class: "todo-main",
                  onClick: (c) => ze(t)
                }, [
                  e("div", wl, [
                    e("span", $l, "#" + d(t.order), 1),
                    e("span", {
                      class: A(["type-tag", t.type])
                    }, d(ut(t)), 3),
                    t.status === "applied" ? (s(), i("span", Il, "✓ 已生效")) : t.status === "skipped" ? (s(), i("span", Cl, "已跳过")) : t.status === "undone" ? (s(), i("span", Sl, "已撤销")) : t.status === "applying" || t.status === "undoing" ? (s(), i("span", Fl, "未完成")) : b("", !0)
                  ]),
                  e("div", Ml, d(t.title), 1),
                  t.dependsOn?.length ? (s(), i("p", xl, " 前置步骤：" + d(t.dependsOn.map((c) => `#${j.value.find((I) => I.id === c)?.order || "?"}`).join("、")), 1)) : b("", !0),
                  t.reason ? (s(), i("p", El, d(t.reason), 1)) : b("", !0),
                  t.errorMessage && !Y.value.includes(t.errorMessage) ? (s(), i("p", Ll, d(t.errorMessage), 1)) : b("", !0),
                  x.value === t.id ? (s(), i("div", Bl, [
                    Z(e("input", {
                      "onUpdate:modelValue": l[11] || (l[11] = (c) => z.value = c),
                      type: "text",
                      maxlength: "40",
                      placeholder: "修改名称"
                    }, null, 512), [
                      [
                        se,
                        z.value,
                        void 0,
                        { trim: !0 }
                      ]
                    ])
                  ])) : b("", !0),
                  e("div", Pl, [
                    t.status === "applied" && t.undo ? (s(), i("button", {
                      key: 0,
                      type: "button",
                      class: "op-btn subtle",
                      disabled: !!F.value || K.value || f.value,
                      onClick: (c) => We(t)
                    }, " ↶ 撤销此步 ", 8, zl)) : ["pending", "error", "skipped"].includes(t.status) ? (s(), i(V, { key: 1 }, [
                      e("button", {
                        type: "button",
                        class: "op-btn apply",
                        disabled: !!F.value || K.value || f.value || t.status === "skipped",
                        onClick: (c) => Ke(t)
                      }, d(F.value === t.id ? "写入中…" : "点击生效"), 9, Rl),
                      t.status !== "skipped" && t.type === "create_bookmark_folder" ? (s(), i("button", {
                        key: 0,
                        type: "button",
                        class: "op-btn",
                        disabled: !!F.value || K.value || f.value,
                        onClick: (c) => vt(t)
                      }, d(x.value === t.id ? "完成编辑" : "改名"), 9, Al)) : b("", !0),
                      e("button", {
                        type: "button",
                        class: "op-btn subtle",
                        disabled: !!F.value || K.value || f.value,
                        onClick: (c) => pt(t)
                      }, d(t.status === "skipped" ? "恢复" : "跳过"), 9, Nl)
                    ], 64)) : b("", !0)
                  ])
                ], 8, _l)
              ], 42, yl))), 128))
            ])) : f.value ? b("", !0) : (s(), i("div", Tl, [...l[23] || (l[23] = [
              e("p", null, "暂无待审批建议", -1),
              e("small", null, "点右上角「↻ 重新盘点提案」生成整理步骤，或调整专员提示词后重试。", -1)
            ])]))
          ])
        ])
      ], 12, fa)
    ]));
  }
}), Ol = /* @__PURE__ */ nt(Vl, [["__scopeId", "data-v-b013692d"]]), Ul = ["aria-label"], jl = { class: "sf-head-left" }, Dl = { class: "sf-body" }, Gl = { class: "sf-search-card" }, Kl = { class: "sf-search-foot" }, Wl = { class: "sf-examples" }, ql = ["onClick"], Hl = ["disabled"], Jl = {
  key: 0,
  class: "sf-error",
  role: "alert"
}, Ql = {
  key: 1,
  class: "sf-history-strip"
}, Yl = ["onClick"], Xl = {
  key: 2,
  class: "sf-results"
}, Zl = { class: "sf-summary-bar" }, en = {
  key: 0,
  class: "sf-section"
}, tn = { class: "sf-grid" }, on = { class: "sf-card-top" }, an = ["src"], ln = { class: "sf-card-title" }, nn = { class: "sf-reason" }, sn = { class: "sf-card-actions" }, rn = { class: "sf-url" }, dn = ["href"], un = {
  key: 1,
  class: "sf-section"
}, cn = { class: "sf-grid" }, vn = { class: "sf-card-top" }, pn = ["src"], mn = { class: "sf-card-title" }, fn = { class: "sf-reason" }, kn = { class: "sf-card-actions" }, yn = ["disabled", "onClick"], gn = ["href"], bn = {
  key: 3,
  class: "sf-empty"
}, hn = /* @__PURE__ */ ot({
  __name: "SiteFinderModal",
  props: {
    employeeId: {},
    employeeName: {},
    recentRuns: {}
  },
  emits: ["close", "updated"],
  setup(v, { emit: w }) {
    const p = v, $ = w, { panelRef: k, headerRef: B, initialStyle: L, onHeaderPointerDown: C } = At({
      windowId: "site-finder-modal",
      managed: !1,
      defaultWidth: 860,
      defaultHeight: 620,
      minWidth: 360,
      minHeight: 320
    }), N = S(""), R = S(!1), O = S(""), M = S({}), U = S(null), m = S(""), G = T(
      () => p.recentRuns.filter((x) => x.employeeId === p.employeeId && x.kind === "site-finder" && x.siteFinderResult).slice(0, 8)
    );
    ke(
      G,
      (x) => {
        !U.value && x[0]?.siteFinderResult && (U.value = x[0].siteFinderResult, m.value = x[0].engine, !N.value && x[0].siteFinderQuery && (N.value = x[0].siteFinderQuery));
      },
      { immediate: !0 }
    );
    const u = [
      "之前存过一个免费生成 SVG 波浪背景的英文网站",
      "书签里有个看开源论文和 AI 模型排行榜的站",
      "书签里有个租算力或者跑机器人仿真的控制台"
    ];
    async function P(x) {
      const z = (x ?? N.value).trim();
      if (!(!z || R.value)) {
        x && (N.value = x), R.value = !0, O.value = "";
        try {
          const g = await ie(
            typeof chrome > "u" ? null : chrome.runtime,
            "run-site-finder",
            { employeeId: p.employeeId, query: z }
          );
          g?.record?.siteFinderResult && (U.value = g.record.siteFinderResult, m.value = g.record.engine), $("updated");
        } catch (g) {
          O.value = g instanceof Error ? g.message : "找站执行失败，请稍后重试。";
        } finally {
          R.value = !1;
        }
      }
    }
    async function W(x, z) {
      try {
        const g = await Xt({ url: z, title: x });
        if (!g.ok) {
          O.value = g.error || "保存到书签失败。";
          return;
        }
        M.value = { ...M.value, [z]: !0 };
      } catch {
        O.value = "保存到书签失败。";
      }
    }
    function F(x) {
      try {
        const z = new URL(x).hostname;
        return typeof chrome < "u" && chrome.runtime?.getURL ? chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(x)}&size=32`) : `https://www.google.com/s2/favicons?domain=${encodeURIComponent(z)}&sz=32`;
      } catch {
        return "";
      }
    }
    function K(x) {
      x.siteFinderResult && (U.value = x.siteFinderResult, m.value = x.engine, x.siteFinderQuery && (N.value = x.siteFinderQuery));
    }
    function Q(x) {
      x.key === "Escape" && !R.value && $("close");
    }
    function Y(x) {
      k.value && !x.composedPath().includes(k.value) && !R.value && $("close");
    }
    return at(() => {
      document.addEventListener("keydown", Q), document.addEventListener("pointerdown", Y);
    }), lt(() => {
      document.removeEventListener("keydown", Q), document.removeEventListener("pointerdown", Y);
    }), (x, z) => (s(), Te(Rt, { to: "body" }, [
      e("section", {
        ref_key: "panelRef",
        ref: k,
        class: "sf-modal",
        style: et(ce(L)),
        role: "dialog",
        "aria-modal": "false",
        "aria-label": `${v.employeeName} · 记忆找站`
      }, [
        e("header", {
          ref_key: "headerRef",
          ref: B,
          class: "sf-head",
          onPointerdown: z[1] || (z[1] = //@ts-ignore
          (...g) => ce(C) && ce(C)(...g))
        }, [
          e("div", jl, [
            z[6] || (z[6] = e("span", { class: "sf-badge" }, "🔍", -1)),
            e("div", null, [
              e("strong", null, d(v.employeeName), 1),
              z[5] || (z[5] = e("small", null, "先用本地多路关键词初筛，再由大模型推理找回收藏或推荐入口", -1))
            ])
          ]),
          e("button", {
            type: "button",
            class: "sf-close",
            "aria-label": "关闭找站窗口",
            onClick: z[0] || (z[0] = (g) => $("close"))
          }, "✕")
        ], 544),
        e("div", Dl, [
          e("div", Gl, [
            Z(e("textarea", {
              "onUpdate:modelValue": z[2] || (z[2] = (g) => N.value = g),
              rows: "2",
              placeholder: "描述你隐约记得的网站特征，例如：用途、英文关键词、颜色风格、之前大概存放在哪个分区或书签里…",
              onKeydown: z[3] || (z[3] = (g) => ce(Yt)(g, () => P(), { requireCtrlOrMeta: !0 }))
            }, null, 544), [
              [se, N.value]
            ]),
            e("div", Kl, [
              e("div", Wl, [
                (s(), i(V, null, q(u, (g) => e("button", {
                  key: g,
                  type: "button",
                  onClick: (ee) => P(g)
                }, d(g), 9, ql)), 64))
              ]),
              e("button", {
                type: "button",
                class: "sf-submit",
                disabled: !N.value.trim() || R.value,
                onClick: z[4] || (z[4] = (g) => P())
              }, d(R.value ? "正在回忆检索…" : "🔍 帮我找回"), 9, Hl)
            ])
          ]),
          O.value ? (s(), i("p", Jl, d(O.value), 1)) : b("", !0),
          G.value.length ? (s(), i("div", Ql, [
            z[7] || (z[7] = e("span", null, "最近找站：", -1)),
            (s(!0), i(V, null, q(G.value, (g) => (s(), i("button", {
              key: g.id,
              type: "button",
              class: A({ active: U.value?.query === g.siteFinderQuery }),
              onClick: (ee) => K(g)
            }, d(g.siteFinderQuery), 11, Yl))), 128))
          ])) : b("", !0),
          U.value ? (s(), i("div", Xl, [
            e("div", Zl, [
              e("p", null, d(U.value.summary), 1),
              e("small", null, [
                tt(" 扫描 " + d(U.value.searchedCount) + " 项 · 初筛 " + d(U.value.shortlistCount) + " 条 ", 1),
                m.value ? (s(), i(V, { key: 0 }, [
                  tt(" · " + d(m.value === "heuristic" ? "本地规则" : m.value), 1)
                ], 64)) : b("", !0)
              ])
            ]),
            U.value.matches.length ? (s(), i("section", en, [
              z[8] || (z[8] = e("h4", null, "✨ 从你的常用网站与书签中找回", -1)),
              e("div", tn, [
                (s(!0), i(V, null, q(U.value.matches, (g) => (s(), i("article", {
                  key: g.id,
                  class: "sf-card match"
                }, [
                  e("div", on, [
                    F(g.url) ? (s(), i("img", {
                      key: 0,
                      src: F(g.url),
                      alt: "",
                      class: "sf-fav"
                    }, null, 8, an)) : b("", !0),
                    e("div", ln, [
                      e("strong", null, d(g.title), 1),
                      e("small", null, d(g.location), 1)
                    ]),
                    e("span", {
                      class: A(["sf-conf", g.confidence])
                    }, d(g.confidence === "high" ? "高匹配" : "可能相关"), 3)
                  ]),
                  e("p", nn, d(g.reason), 1),
                  e("div", sn, [
                    e("span", rn, d(g.url), 1),
                    e("a", {
                      href: g.url,
                      target: "_blank",
                      rel: "noopener noreferrer",
                      class: "sf-open-btn"
                    }, "打开 ↗", 8, dn)
                  ])
                ]))), 128))
              ])
            ])) : b("", !0),
            U.value.recommendations.length ? (s(), i("section", un, [
              e("h4", null, "🧭 " + d(U.value.matches.length ? "补充推荐相关入口" : "未在收藏中精确命中 · 为你推荐以下网站入口"), 1),
              e("div", cn, [
                (s(!0), i(V, null, q(U.value.recommendations, (g) => (s(), i("article", {
                  key: g.url,
                  class: "sf-card rec"
                }, [
                  e("div", vn, [
                    F(g.url) ? (s(), i("img", {
                      key: 0,
                      src: F(g.url),
                      alt: "",
                      class: "sf-fav"
                    }, null, 8, pn)) : b("", !0),
                    e("div", mn, [
                      e("strong", null, d(g.title), 1),
                      e("small", null, d(g.description || g.url), 1)
                    ])
                  ]),
                  e("p", fn, d(g.reason), 1),
                  e("div", kn, [
                    e("button", {
                      type: "button",
                      class: "sf-save-btn",
                      disabled: !!M.value[g.url],
                      onClick: (ee) => W(g.title, g.url)
                    }, d(M.value[g.url] ? "✓ 已收书签" : "+ 收进书签"), 9, yn),
                    e("a", {
                      href: g.url,
                      target: "_blank",
                      rel: "noopener noreferrer",
                      class: "sf-open-btn"
                    }, "打开 ↗", 8, gn)
                  ])
                ]))), 128))
              ])
            ])) : b("", !0)
          ])) : R.value ? b("", !0) : (s(), i("div", bn, [...z[9] || (z[9] = [
            e("p", null, "输入一段零碎印象（例如「记得以前存过一个做在线画图或者图标的网站」），专员会自动帮你翻找全部浏览器书签。", -1)
          ])]))
        ])
      ], 12, Ul)
    ]));
  }
}), _n = /* @__PURE__ */ nt(hn, [["__scopeId", "data-v-8561bfcd"]]), wn = {
  class: "emp-shell",
  "aria-label": "数字员工工作台"
}, $n = { class: "emp-header" }, In = { class: "emp-title-group" }, Cn = { class: "emp-stats-pill" }, Sn = ["role", "title"], Fn = { class: "emp-head-toast-text" }, Mn = { class: "emp-head-actions" }, xn = { class: "emp-body" }, En = { class: "emp-main" }, Ln = {
  key: 0,
  class: "emp-banner stale",
  role: "alert"
}, Bn = {
  key: 1,
  class: "emp-empty"
}, Pn = {
  key: 2,
  class: "emp-empty"
}, zn = {
  key: 3,
  class: "emp-grid"
}, Rn = ["onClick"], An = { class: "emp-card-top" }, Nn = { class: "emp-card-name-wrap" }, Tn = ["title"], Vn = { class: "emp-card-role" }, On = ["aria-checked", "aria-label", "title", "disabled", "onClick"], Un = { class: "emp-card-desc" }, jn = { class: "emp-card-chips" }, Dn = { class: "emp-chip sky" }, Gn = ["title"], Kn = { class: "emp-chip neutral" }, Wn = ["title"], qn = { class: "emp-card-stat" }, Hn = { key: 0 }, Jn = { key: 1 }, Qn = { key: 2 }, Yn = { class: "emp-card-btns" }, Xn = ["onClick"], Zn = ["disabled", "title", "onClick"], es = ["title", "onClick"], ts = ["onClick"], os = ["onClick"], as = {
  key: 0,
  class: "emp-drawer",
  "aria-label": "编辑数字员工"
}, ls = { class: "emp-drawer-head" }, ns = { class: "emp-drawer-title-wrap" }, ss = {
  class: "emp-drawer-tabs",
  role: "tablist"
}, is = { class: "emp-drawer-body" }, rs = { class: "emp-field" }, ds = { class: "emp-field" }, us = { class: "emp-field" }, cs = { class: "emp-row-2" }, vs = { class: "emp-field" }, ps = { class: "emp-field" }, ms = { value: "deepseek" }, fs = {
  key: 0,
  class: "emp-field"
}, ks = { class: "emp-label-inline" }, ys = ["disabled"], gs = ["value"], bs = { class: "emp-field" }, hs = { class: "emp-label-inline" }, _s = ["disabled"], ws = ["value"], $s = { value: "" }, Is = ["value"], Cs = ["value", "placeholder"], Ss = {
  key: 0,
  class: "emp-field"
}, Fs = {
  key: 1,
  class: "emp-field"
}, Ms = { class: "emp-row-3" }, xs = { class: "emp-field" }, Es = { class: "emp-field" }, Ls = {
  key: 0,
  class: "emp-field"
}, Bs = { class: "emp-check-row" }, Ps = { class: "emp-field" }, zs = { class: "emp-label-inline" }, Rs = { class: "emp-field" }, As = { class: "emp-field" }, Ns = { class: "emp-check-row" }, Ts = { class: "emp-check-row" }, Vs = { class: "emp-field" }, Os = { class: "emp-skill-list" }, Us = ["checked", "onChange"], js = { class: "emp-field" }, Ds = { class: "emp-field" }, Gs = { class: "emp-field" }, Ks = { class: "emp-logs-head" }, Ws = { key: 0 }, qs = { key: 1 }, Hs = {
  key: 0,
  class: "emp-sub-empty"
}, Js = {
  key: 1,
  class: "emp-run-list"
}, Qs = { class: "emp-run-top" }, Ys = { class: "emp-run-cat" }, Xs = { class: "emp-run-time" }, Zs = ["title"], ei = { class: "emp-run-reason" }, ti = {
  key: 0,
  class: "emp-run-trace"
}, oi = { class: "emp-run-foot" }, ai = { class: "emp-run-links" }, li = ["onClick"], ni = ["href"], si = { class: "emp-drawer-foot" }, ii = { class: "emp-drawer-foot-right" }, ri = ["disabled"], di = /* @__PURE__ */ ot({
  __name: "EmployeesPanel",
  props: {
    active: { type: Boolean }
  },
  emits: ["openLibrary"],
  setup(v, { emit: w }) {
    const p = v, $ = w, k = S([]), B = S([]), L = S(!0), C = S(""), N = S(!1), R = S(""), O = S(""), M = S(!1), U = S(null), m = S(!1), G = S("runtime"), u = S(null), P = S(""), W = S(""), F = S([]), K = S(!1), Q = S(null), Y = S([]), x = S([]), z = S(""), g = S(!1), ee = S(!1), y = S({ open: !1, mode: "live" }), f = S(""), _ = S({ open: !1, employeeId: "", employeeName: "" }), j = S({ open: !1, employeeId: "", employeeName: "" });
    function J(r) {
      j.value = { open: !0, employeeId: r.id, employeeName: r.name };
    }
    const de = T(() => {
      if (!_.value.open || !_.value.employeeId) return null;
      if (_.value.runId) {
        const r = B.value.find((o) => o.id === _.value.runId);
        if (r) return r;
      }
      return B.value.find((r) => r.employeeId === _.value.employeeId && r.kind === "organizer") || null;
    });
    function re(r, o) {
      _.value.employeeId !== r.id && (f.value = ""), _.value = {
        open: !0,
        employeeId: r.id,
        employeeName: r.name,
        runId: o
      };
    }
    function xe(r) {
      if (r.source.kind === "workspace-organizer") {
        re(r);
        return;
      }
      y.value = {
        open: !0,
        mode: "live",
        employeeId: r.id,
        employeeName: r.name
      };
    }
    function st(r, o) {
      if (r.kind === "organizer") {
        re({ id: r.employeeId, name: o || "整理专员" }, r.id);
        return;
      }
      y.value = {
        open: !0,
        mode: "replay",
        employeeId: r.employeeId,
        employeeName: o,
        replayFrames: r.peekFrames || []
      };
    }
    const oe = T(() => yt()), it = T(() => k.value.filter((r) => r.enabled).length), Oe = T(
      () => B.value.filter((r) => r.status !== "error" && yt(r.createdAt) === oe.value).length
    );
    function ve(r) {
      return B.value.filter((o) => o.employeeId === r);
    }
    function ue(r) {
      let o = 0, n = 0;
      const a = oe.value;
      for (const l of B.value)
        l.employeeId !== r || yt(l.createdAt) !== a || (l.status === "analyzed" ? o++ : (l.status === "skipped-gate" || l.status === "skipped-no-sub") && n++);
      return { analyzed: o, skipped: n };
    }
    async function ae() {
      L.value = !0, O.value = "";
      try {
        const r = await ie(
          typeof chrome > "u" ? null : chrome.runtime,
          "list"
        );
        k.value = Array.isArray(r?.employees) ? r.employees : [], B.value = Array.isArray(r?.runs) ? r.runs : [], M.value = typeof chrome < "u" && r?.workerStamp !== to;
      } catch (r) {
        O.value = r instanceof Error ? r.message : "读取数字员工失败。";
      } finally {
        L.value = !1;
      }
    }
    function Ce() {
      typeof chrome < "u" && chrome.runtime?.reload && chrome.runtime.reload();
    }
    async function Ee() {
      if (!K.value) {
        K.value = !0;
        try {
          const r = await Gt.getCreatedFolders();
          F.value = (r || []).map((o) => ({
            id: String(o.id),
            title: String(o.title || "未命名收藏夹"),
            count: Number(o.media_count || 0)
          }));
        } catch {
          F.value = [];
        } finally {
          K.value = !1;
        }
      }
    }
    async function ge(r = !1) {
      if (!g.value) {
        g.value = !0;
        try {
          const [o, n, a] = await Promise.all([
            Kt().catch(() => null),
            Ht().catch(() => null),
            Jt().catch(() => null)
          ]);
          Q.value = o, z.value = n?.piModel || "";
          const l = /* @__PURE__ */ new Set();
          if (o?.model && l.add(o.model), Array.isArray(o?.models))
            for (const c of o.models) c && l.add(c);
          if (o?.presetId) {
            const c = Wt(o.presetId);
            c.defaultModel && l.add(c.defaultModel);
          }
          if (o?.configured && (r || l.size <= 1))
            try {
              const c = await qt(o);
              for (const I of c) I && l.add(I);
            } catch {
            }
          Y.value = Array.from(l);
          const t = !!(a?.piAvailable || a?.agents?.some((c) => c.id === "pi" && c.installed));
          a?.ok && t ? x.value = await Qt().catch(() => []) : x.value = [];
        } finally {
          g.value = !1;
        }
      }
    }
    const Ue = T(() => Q.value?.label || "API 模型服务"), le = T(() => {
      if (!u.value) return [];
      if (u.value.runtime.analyzer === "native-pi") {
        const r = [], o = /* @__PURE__ */ new Set();
        for (const n of x.value) {
          const a = n.provider && !n.id.includes("/") ? `${n.provider}/${n.id}` : n.id;
          if (!a || o.has(a)) continue;
          o.add(a);
          const l = n.model || (a.includes("/") ? a.split("/").slice(1).join("/") : a);
          r.push({ value: a, label: n.provider ? `${n.provider} · ${l}` : l });
        }
        return r;
      }
      return Y.value.map((r) => ({ value: r, label: r }));
    }), je = T(() => u.value ? u.value.runtime.analyzer === "native-pi" ? z.value || "本机 Pi 默认" : Q.value?.model || "全局 API 默认" : "全局默认"), be = T(() => u.value ? Ze(u.value.runtime) : ""), Le = T(
      () => ee.value || !!be.value && !le.value.some((r) => r.value === be.value)
    ), rt = T(() => Le.value ? "__custom__" : be.value);
    function me(r) {
      u.value && (u.value.runtime.model = r, u.value.runtime.piModel = u.value.runtime.analyzer === "native-pi" ? r : "");
    }
    function De() {
      ee.value = !1, me("");
    }
    function Be(r) {
      const o = r.target.value;
      if (o === "__custom__") {
        ee.value = !0;
        return;
      }
      ee.value = !1, me(o);
    }
    function Se(r) {
      me(r.target.value);
    }
    function dt(r) {
      const o = Ze(r.runtime), n = o ? o.includes("/") ? o.split("/").slice(1).join("/") : o : "", a = r.runtime.analyzer === "native-pi" ? "本机 Pi" : Q.value?.label || "API 模型";
      return n ? `${a} · ${n}` : a;
    }
    function he(r, o = "runtime") {
      const n = JSON.parse(JSON.stringify(r));
      n.runtime.model = Ze(n.runtime), u.value = n, ee.value = !1, P.value = r.decisionGate.categories.join(", "), W.value = r.decisionGate.skipCategories.join(", "), G.value = o, m.value = !0, F.value.length || Ee(), !Y.value.length && !x.value.length && ge(!1);
    }
    function pe() {
      const r = Tt();
      r.id = `emp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, r.name = `数字员工 #${k.value.length + 1}`, he(r, "runtime");
    }
    function _e() {
      m.value = !1, u.value = null;
    }
    function ut(r) {
      if (!u.value) return;
      const o = u.value.skills.indexOf(r);
      o >= 0 ? u.value.skills.splice(o, 1) : u.value.skills.push(r);
    }
    function fe() {
      if (!u.value) return;
      const r = F.value.find((o) => o.id === u.value?.source.folderId);
      r && (u.value.source.folderTitle = r.title);
    }
    async function Fe() {
      if (!(!u.value || N.value)) {
        N.value = !0, O.value = "", R.value = "";
        try {
          const r = P.value.split(/[,，\n]+/).map((l) => l.trim()).filter(Boolean), o = W.value.split(/[,，\n]+/).map((l) => l.trim()).filter(Boolean);
          u.value.decisionGate.categories = r.length ? r : ["AI 与 Agent", "工程与效率", "行业洞察", "娱乐/低信息跳过"], u.value.decisionGate.skipCategories = o.filter((l) => u.value.decisionGate.categories.includes(l));
          const n = Vt(u.value), a = await ie(
            typeof chrome > "u" ? null : chrome.runtime,
            "save",
            { employee: n }
          );
          u.value = JSON.parse(JSON.stringify(a)), R.value = `已保存员工「${a.name}」配置。`, await ae();
        } catch (r) {
          O.value = r instanceof Error ? r.message : "保存员工配置失败。";
        } finally {
          N.value = !1;
        }
      }
    }
    async function Ge(r) {
      if (!C.value) {
        C.value = r.id, O.value = "", R.value = "";
        try {
          const o = !r.enabled;
          await ie(typeof chrome > "u" ? null : chrome.runtime, "toggle", {
            id: r.id,
            enabled: o
          }), R.value = o ? `已开启「${r.name}」后台自动巡检。` : `已暂停「${r.name}」后台巡检。`, await ae();
        } catch (o) {
          O.value = o instanceof Error ? o.message : "切换状态失败。";
        } finally {
          C.value = "";
        }
      }
    }
    async function Me(r) {
      if (r.source.kind === "site-finder") {
        J(r);
        return;
      }
      if (C.value) return;
      const o = r.source.kind === "workspace-organizer";
      C.value = r.id, O.value = "", o && (f.value = ""), R.value = o ? `「${r.name}」正在盘点桌面网站与书签，生成待审批提案…` : `「${r.name}」正在抓取并分拣 1 条视频…`, o && re(r);
      try {
        const n = await ie(
          typeof chrome > "u" ? null : chrome.runtime,
          "run-one",
          { id: r.id, organizerConsent: !0 }
        );
        if (R.value = n?.message || "试跑完成。", await ae(), o && n?.record?.id && _.value.open && _.value.employeeId === r.id && re(r, n.record.id), m.value && u.value?.id === r.id) {
          const a = k.value.find((l) => l.id === r.id);
          a && (u.value = JSON.parse(JSON.stringify(a)));
        }
      } catch (n) {
        O.value = n instanceof Error ? n.message : "试跑执行失败。", o && (f.value = O.value), R.value = "", await ae();
      } finally {
        C.value = "";
      }
    }
    async function ct(r) {
      if (window.confirm(`确定删除数字员工「${r.name}」及其运行记录吗？资料库已沉淀的文章不会被删除。`))
        try {
          await ie(typeof chrome > "u" ? null : chrome.runtime, "delete", { id: r.id }), u.value?.id === r.id && _e(), R.value = `已删除员工「${r.name}」。`, await ae();
        } catch (o) {
          O.value = o instanceof Error ? o.message : "删除失败。";
        }
    }
    function Pe(r) {
      const o = so(r), n = new Blob([JSON.stringify(o, null, 2)], { type: "application/json;charset=utf-8" }), a = URL.createObjectURL(n), l = document.createElement("a"), t = r.name.replace(/[^\w\u4e00-\u9fa5-]+/g, "_") || "employee";
      l.href = a, l.download = `${t}.tab-agent.json`, document.body.appendChild(l), l.click(), document.body.removeChild(l), URL.revokeObjectURL(a), R.value = `已导出分享包「${t}.tab-agent.json」（已自动脱敏私人收藏夹 ID 与反馈记忆）。`;
    }
    function ze() {
      U.value?.click();
    }
    function vt(r) {
      const o = r.target, n = o.files?.[0];
      if (!n) return;
      const a = new FileReader();
      a.onload = async (l) => {
        try {
          const t = String(l.target?.result || ""), c = io(t);
          await ie(typeof chrome > "u" ? null : chrome.runtime, "save", {
            employee: c
          }), await ae(), he(c, "runtime"), R.value = `已导入员工「${c.name}」，请确认数据源与模型后开启巡检。`;
        } catch (t) {
          O.value = t instanceof Error ? t.message : "导入失败，请检查文件格式。";
        } finally {
          o.value = "";
        }
      }, a.readAsText(n);
    }
    async function Ke(r) {
      try {
        await ie(typeof chrome > "u" ? null : chrome.runtime, "clear-history", { id: r }), await ae(), R.value = "已清空该员工的去重与运行历史。";
      } catch (o) {
        O.value = o instanceof Error ? o.message : "清空失败。";
      }
    }
    function pt(r) {
      return r.source.kind === "workspace-organizer" ? "桌面网站 + 书签" : r.source.kind === "site-finder" ? "记忆找站 · 书签+桌面" : r.source.kind === "bili-history" ? "播放历史" : r.source.kind === "bili-fav" ? r.source.folderTitle || "指定收藏夹" : "稍后再看";
    }
    function Re(r) {
      const n = B.value.find((a) => a.employeeId === r && a.kind === "organizer")?.planSteps || [];
      return {
        pending: n.filter((a) => a.status === "pending").length,
        applied: n.filter((a) => a.status === "applied").length
      };
    }
    function Ae(r, o) {
      return o === "organizer" ? "整理提案" : r === "analyzed" ? "已精读" : r === "skipped-gate" ? "快筛跳过" : r === "skipped-no-sub" ? "无字幕" : "异常";
    }
    function We(r) {
      return r ? new Date(r).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "尚未运行";
    }
    function Ne(r, o) {
      o === "local" && (r[Zt] || r[eo]) && ae();
    }
    return ke(
      () => p.active,
      (r) => {
        r && ae();
      }
    ), at(() => {
      ae(), ge(!1), typeof chrome < "u" && chrome.storage?.onChanged?.addListener && chrome.storage.onChanged.addListener(Ne);
    }), lt(() => {
      typeof chrome < "u" && chrome.storage?.onChanged?.removeListener && chrome.storage.onChanged.removeListener(Ne);
    }), (r, o) => (s(), i("section", wn, [
      e("header", $n, [
        e("div", In, [
          o[37] || (o[37] = e("h2", null, "数字员工", -1)),
          e("span", Cn, "巡检中 " + d(it.value) + " / " + d(k.value.length) + " · 今日处理 " + d(Oe.value) + " 条", 1),
          O.value || R.value ? (s(), i("div", {
            key: 0,
            class: A(["emp-head-toast", O.value ? "error" : "notice"]),
            role: O.value ? "alert" : "status",
            title: O.value || R.value
          }, [
            e("span", Fn, d(O.value || R.value), 1),
            e("button", {
              type: "button",
              class: "emp-head-toast-close",
              "aria-label": "关闭提醒",
              onClick: o[0] || (o[0] = (n) => {
                O.value = "", R.value = "";
              })
            }, " × ")
          ], 10, Sn)) : b("", !0)
        ]),
        e("div", Mn, [
          e("button", {
            type: "button",
            class: "emp-pill-btn subtle",
            onClick: ze
          }, [...o[38] || (o[38] = [
            e("svg", {
              viewBox: "0 0 16 16",
              fill: "none",
              stroke: "currentColor",
              "stroke-width": "1.4",
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
              "aria-hidden": "true"
            }, [
              e("path", { d: "M8 10V2.5M5 5.5l3-3 3 3M3 11.5v1.3A1.2 1.2 0 0 0 4.2 14h7.6a1.2 1.2 0 0 0 1.2-1.2v-1.3" })
            ], -1),
            e("span", null, "导入员工", -1)
          ])]),
          e("input", {
            ref_key: "importFileInput",
            ref: U,
            type: "file",
            accept: ".json",
            style: { display: "none" },
            onChange: vt
          }, null, 544),
          e("button", {
            type: "button",
            class: "emp-pill-btn primary",
            onClick: pe
          }, [...o[39] || (o[39] = [
            e("svg", {
              viewBox: "0 0 16 16",
              fill: "none",
              stroke: "currentColor",
              "stroke-width": "1.6",
              "stroke-linecap": "round",
              "aria-hidden": "true"
            }, [
              e("path", { d: "M8 3v10M3 8h10" })
            ], -1),
            e("span", null, "新建员工", -1)
          ])])
        ])
      ]),
      e("div", xn, [
        e("div", En, [
          M.value ? (s(), i("div", Ln, [
            o[40] || (o[40] = e("span", null, "检测到扩展后台服务脚本尚未更新（仅刷新了页面），实况窥屏与自动重试需重启后台服务后生效。", -1)),
            e("button", {
              type: "button",
              class: "emp-mini-btn",
              onClick: Ce
            }, "🔄 立即热重载扩展")
          ])) : b("", !0),
          L.value && !k.value.length ? (s(), i("div", Bn, "正在加载数字员工…")) : k.value.length ? (s(), i("div", zn, [
            (s(!0), i(V, null, q(k.value, (n) => (s(), i("article", {
              key: n.id,
              class: A(["emp-card", { active: m.value && u.value?.id === n.id, running: C.value === n.id }]),
              onClick: (a) => he(n, "runtime")
            }, [
              e("div", An, [
                e("div", Nn, [
                  e("h3", {
                    class: "emp-card-name",
                    title: n.name
                  }, d(n.name), 9, Tn),
                  e("span", Vn, d(n.role), 1)
                ]),
                e("button", {
                  type: "button",
                  class: A(["emp-switch", { on: n.enabled }]),
                  role: "switch",
                  "aria-checked": n.enabled,
                  "aria-label": `${n.name}后台巡检`,
                  title: n.enabled ? "已启用后台巡检（点击暂停）" : n.source.kind === "workspace-organizer" ? "开启后台巡检：按间隔将网站和书签样本交给配置的模型生成待审批提案" : "已暂停（点击开启后台自动巡检）",
                  disabled: C.value === n.id,
                  onClick: Ve((a) => Ge(n), ["stop"])
                }, [...o[43] || (o[43] = [
                  e("span", { class: "emp-switch-knob" }, null, -1)
                ])], 10, On)
              ]),
              e("p", Un, d(n.description || "按自定义规则与 Skills 自动分拣处理数据。"), 1),
              e("div", jn, [
                e("span", Dn, d(pt(n)), 1),
                e("span", {
                  class: "emp-chip neutral",
                  title: ce(Ze)(n.runtime) || void 0
                }, d(dt(n)), 9, Gn),
                e("span", Kn, d(n.skills.length) + " Skills", 1)
              ]),
              n.lastError ? (s(), i("div", {
                key: 0,
                class: "emp-card-err",
                title: n.lastError
              }, "异常：" + d(n.lastError), 9, Wn)) : b("", !0),
              e("div", {
                class: "emp-card-foot",
                onClick: o[1] || (o[1] = Ve(() => {
                }, ["stop"]))
              }, [
                e("div", qn, [
                  e("i", {
                    class: A(["emp-dot", { on: n.enabled, err: !!n.lastError }])
                  }, null, 2),
                  n.source.kind === "workspace-organizer" ? (s(), i("span", Hn, " 提案 " + d(Re(n.id).pending) + " 待批 / " + d(Re(n.id).applied) + " 已生效 ", 1)) : n.source.kind === "site-finder" ? (s(), i("span", Jn, " 累计找站 " + d(B.value.filter((a) => a.employeeId === n.id && a.kind === "site-finder").length) + " 次 ", 1)) : (s(), i("span", Qn, "今日 " + d(ue(n.id).analyzed) + " 精读 / " + d(ue(n.id).skipped) + " 跳过", 1))
                ]),
                e("div", Yn, [
                  n.source.kind === "site-finder" ? (s(), i("button", {
                    key: 0,
                    type: "button",
                    class: "emp-mini-btn",
                    onClick: (a) => J(n)
                  }, " 🔍 输入描述找站 ", 8, Xn)) : (s(), i(V, { key: 1 }, [
                    e("button", {
                      type: "button",
                      class: "emp-mini-btn",
                      disabled: !!C.value,
                      title: n.source.kind === "workspace-organizer" ? "只读盘点桌面网站与书签并生成提案" : "立即抓取 1 条未处理视频试跑",
                      onClick: (a) => Me(n)
                    }, d(C.value === n.id ? "运行中…" : n.source.kind === "workspace-organizer" ? "生成提案" : "试跑 1 条"), 9, Zn),
                    e("button", {
                      type: "button",
                      class: "emp-mini-btn ghost",
                      title: n.source.kind === "workspace-organizer" ? "打开整理预览与逐条审批清单" : "打开仿真实况窥屏窗口",
                      onClick: (a) => xe(n)
                    }, d(n.source.kind === "workspace-organizer" ? "预览审批" : "窥屏"), 9, es)
                  ], 64)),
                  e("button", {
                    type: "button",
                    class: "emp-mini-btn ghost",
                    title: "导出脱敏员工包分享给别人",
                    onClick: (a) => Pe(n)
                  }, "导出", 8, ts),
                  e("button", {
                    type: "button",
                    class: "emp-mini-btn ghost",
                    title: "编辑配置与查看运行记录",
                    onClick: (a) => he(n, "runtime")
                  }, "配置", 8, os)
                ])
              ])
            ], 10, Rn))), 128))
          ])) : (s(), i("div", Pn, [
            o[41] || (o[41] = e("h3", null, "还没有数字员工", -1)),
            o[42] || (o[42] = e("p", null, [
              tt("创建一个驻留后台的员工，或导入他人分享的 "),
              e("code", null, ".tab-agent.json"),
              tt(" 员工包。")
            ], -1)),
            e("button", {
              type: "button",
              class: "emp-pill-btn primary",
              onClick: pe
            }, "新建第一个员工")
          ]))
        ]),
        m.value && u.value ? (s(), i("aside", as, [
          e("header", ls, [
            e("div", ns, [
              e("h3", null, d(u.value.name || "未命名员工"), 1),
              e("small", null, "最近运行：" + d(We(u.value.lastRunAt)), 1)
            ]),
            e("button", {
              type: "button",
              class: "emp-close-btn",
              "aria-label": "关闭抽屉",
              onClick: _e
            }, "×")
          ]),
          e("nav", ss, [
            e("button", {
              type: "button",
              class: A({ active: G.value === "runtime" }),
              onClick: o[2] || (o[2] = (n) => G.value = "runtime")
            }, "基础与来源", 2),
            e("button", {
              type: "button",
              class: A({ active: G.value === "skills" }),
              onClick: o[3] || (o[3] = (n) => G.value = "skills")
            }, "规则与 Skills", 2),
            e("button", {
              type: "button",
              class: A({ active: G.value === "prompts" }),
              onClick: o[4] || (o[4] = (n) => G.value = "prompts")
            }, "提示词设置", 2),
            e("button", {
              type: "button",
              class: A({ active: G.value === "logs" }),
              onClick: o[5] || (o[5] = (n) => G.value = "logs")
            }, "运行记录 (" + d(ve(u.value.id).length) + ")", 3)
          ]),
          e("div", is, [
            G.value === "runtime" ? (s(), i(V, { key: 0 }, [
              e("div", rs, [
                o[44] || (o[44] = e("label", null, "员工名称", -1)),
                Z(e("input", {
                  "onUpdate:modelValue": o[6] || (o[6] = (n) => u.value.name = n),
                  type: "text",
                  maxlength: "48",
                  placeholder: "例如：B站分拣研究员"
                }, null, 512), [
                  [se, u.value.name]
                ])
              ]),
              e("div", ds, [
                o[45] || (o[45] = e("label", null, "定位标签", -1)),
                Z(e("input", {
                  "onUpdate:modelValue": o[7] || (o[7] = (n) => u.value.role = n),
                  type: "text",
                  maxlength: "64",
                  placeholder: "例如：后台静默分拣 · 精读沉淀"
                }, null, 512), [
                  [se, u.value.role]
                ])
              ]),
              e("div", us, [
                o[46] || (o[46] = e("label", null, "职责简述", -1)),
                Z(e("textarea", {
                  "onUpdate:modelValue": o[8] || (o[8] = (n) => u.value.description = n),
                  rows: "2",
                  maxlength: "240"
                }, null, 512), [
                  [se, u.value.description]
                ])
              ]),
              e("div", cs, [
                e("div", vs, [
                  o[48] || (o[48] = e("label", null, "工作数据源", -1)),
                  Z(e("select", {
                    "onUpdate:modelValue": o[9] || (o[9] = (n) => u.value.source.kind = n)
                  }, [...o[47] || (o[47] = [
                    Dt('<option value="workspace-organizer" data-v-577bd111>桌面网站 + 浏览器书签（整理审批）</option><option value="site-finder" data-v-577bd111>记忆找站（模糊检索书签/桌面 + 推荐入口）</option><option value="bili-toview" data-v-577bd111>稍后再看</option><option value="bili-fav" data-v-577bd111>指定 B 站收藏夹</option><option value="bili-history" data-v-577bd111>播放历史</option>', 5)
                  ])], 512), [
                    [Qe, u.value.source.kind]
                  ])
                ]),
                e("div", ps, [
                  o[50] || (o[50] = e("label", null, "精读分析引擎", -1)),
                  Z(e("select", {
                    "onUpdate:modelValue": o[10] || (o[10] = (n) => u.value.runtime.analyzer = n),
                    onChange: De
                  }, [
                    e("option", ms, d(Q.value?.configured ? `${Ue.value} (API)` : "API 模型服务"), 1),
                    o[49] || (o[49] = e("option", { value: "native-pi" }, "本机 Pi Agent", -1))
                  ], 544), [
                    [Qe, u.value.runtime.analyzer]
                  ])
                ])
              ]),
              u.value.source.kind === "bili-fav" ? (s(), i("div", fs, [
                e("div", ks, [
                  o[51] || (o[51] = e("label", null, "选择收藏夹（导出分享时自动脱敏）", -1)),
                  e("button", {
                    type: "button",
                    class: "emp-link-btn",
                    disabled: K.value,
                    onClick: Ee
                  }, d(K.value ? "读取中…" : "刷新收藏夹"), 9, ys)
                ]),
                Z(e("select", {
                  "onUpdate:modelValue": o[11] || (o[11] = (n) => u.value.source.folderId = n),
                  onChange: fe
                }, [
                  o[52] || (o[52] = e("option", { value: "" }, "请选择收藏夹…", -1)),
                  (s(!0), i(V, null, q(F.value, (n) => (s(), i("option", {
                    key: n.id,
                    value: n.id
                  }, d(n.title) + " (" + d(n.count) + ")", 9, gs))), 128))
                ], 544), [
                  [Qe, u.value.source.folderId]
                ])
              ])) : b("", !0),
              e("div", {
                class: A(u.value.runtime.analyzer === "native-pi" ? "emp-row-model" : "emp-field")
              }, [
                e("div", bs, [
                  e("div", hs, [
                    o[53] || (o[53] = e("label", { title: "留空则跟随当前引擎默认模型" }, "指定模型（可选）", -1)),
                    e("button", {
                      type: "button",
                      class: "emp-link-btn",
                      disabled: g.value,
                      onClick: o[12] || (o[12] = (n) => ge(!0))
                    }, d(g.value ? "读取中…" : "刷新模型"), 9, _s)
                  ]),
                  e("select", {
                    value: rt.value,
                    onChange: Be
                  }, [
                    e("option", $s, "跟随默认（" + d(je.value) + "）", 1),
                    (s(!0), i(V, null, q(le.value, (n) => (s(), i("option", {
                      key: n.value,
                      value: n.value
                    }, d(n.label), 9, Is))), 128)),
                    o[54] || (o[54] = e("option", { value: "__custom__" }, "手动输入模型 ID…", -1))
                  ], 40, ws),
                  Le.value ? (s(), i("input", {
                    key: 0,
                    value: be.value,
                    type: "text",
                    style: { "margin-top": "6px" },
                    placeholder: u.value.runtime.analyzer === "native-pi" ? "如 openai-codex/gpt-5 或 anthropic/claude-sonnet-4" : "如 deepseek-chat 或 gpt-4o-mini",
                    onInput: Se
                  }, null, 40, Cs)) : b("", !0)
                ]),
                u.value.runtime.analyzer === "native-pi" ? (s(), i("div", Ss, [
                  o[56] || (o[56] = e("label", { class: "emp-label-line" }, "思考强度", -1)),
                  Z(e("select", {
                    "onUpdate:modelValue": o[13] || (o[13] = (n) => u.value.runtime.piThinking = n)
                  }, [...o[55] || (o[55] = [
                    e("option", { value: "off" }, "关闭", -1),
                    e("option", { value: "low" }, "低", -1),
                    e("option", { value: "medium" }, "中", -1),
                    e("option", { value: "high" }, "高", -1)
                  ])], 512), [
                    [Qe, u.value.runtime.piThinking]
                  ])
                ])) : b("", !0)
              ], 2),
              u.value.source.kind === "workspace-organizer" ? (s(), i("p", Fs, "整理专员采用「提案 preview + 右侧逐条点击生效」模式，不自动改动任何数据。")) : b("", !0),
              e("div", Ms, [
                e("div", xs, [
                  o[57] || (o[57] = e("label", null, "巡检间隔 (分)", -1)),
                  Z(e("input", {
                    "onUpdate:modelValue": o[14] || (o[14] = (n) => u.value.schedulePolicy.intervalMinutes = n),
                    type: "number",
                    min: "5",
                    max: "1440"
                  }, null, 512), [
                    [
                      se,
                      u.value.schedulePolicy.intervalMinutes,
                      void 0,
                      { number: !0 }
                    ]
                  ])
                ]),
                e("div", Es, [
                  e("label", null, d(u.value.source.kind === "workspace-organizer" ? "每日提案上限" : "每日上限 (条)"), 1),
                  Z(e("input", {
                    "onUpdate:modelValue": o[15] || (o[15] = (n) => u.value.schedulePolicy.dailyLimit = n),
                    type: "number",
                    min: "1",
                    max: "50"
                  }, null, 512), [
                    [
                      se,
                      u.value.schedulePolicy.dailyLimit,
                      void 0,
                      { number: !0 }
                    ]
                  ])
                ]),
                u.value.source.kind !== "workspace-organizer" ? (s(), i("div", Ls, [
                  o[58] || (o[58] = e("label", null, "每次扫前 N 条", -1)),
                  Z(e("input", {
                    "onUpdate:modelValue": o[16] || (o[16] = (n) => u.value.schedulePolicy.maxFetchItems = n),
                    type: "number",
                    min: "1",
                    max: "40"
                  }, null, 512), [
                    [
                      se,
                      u.value.schedulePolicy.maxFetchItems,
                      void 0,
                      { number: !0 }
                    ]
                  ])
                ])) : b("", !0)
              ]),
              e("label", Bs, [
                Z(e("input", {
                  "onUpdate:modelValue": o[17] || (o[17] = (n) => u.value.enabled = n),
                  type: "checkbox"
                }, null, 512), [
                  [kt, u.value.enabled]
                ]),
                e("span", null, d(u.value.source.kind === "workspace-organizer" ? "启用后台巡检（用配置的模型生成提案，审批后才修改）" : "启用后台自动巡检（每次仅温柔处理 1 条未读视频，不主动弹窗打扰）"), 1)
              ])
            ], 64)) : G.value === "skills" ? (s(), i(V, { key: 1 }, [
              e("div", Ps, [
                e("div", zs, [
                  e("label", null, "精读最低分阈值（≥ " + d(u.value.decisionGate.minScore.toFixed(2)) + "）", 1)
                ]),
                Z(e("input", {
                  "onUpdate:modelValue": o[18] || (o[18] = (n) => u.value.decisionGate.minScore = n),
                  type: "range",
                  min: "0",
                  max: "1",
                  step: "0.05"
                }, null, 512), [
                  [
                    se,
                    u.value.decisionGate.minScore,
                    void 0,
                    { number: !0 }
                  ]
                ])
              ]),
              e("div", Rs, [
                o[59] || (o[59] = e("label", null, "分类标签选项（逗号隔开，同时作为资料库文章分类）", -1)),
                Z(e("input", {
                  "onUpdate:modelValue": o[19] || (o[19] = (n) => P.value = n),
                  type: "text",
                  placeholder: "AI 与 Agent, 工程与效率, 行业洞察, 娱乐/低信息跳过"
                }, null, 512), [
                  [se, P.value]
                ])
              ]),
              e("div", As, [
                o[60] || (o[60] = e("label", null, "命中后直接跳过的分类（逗号隔开）", -1)),
                Z(e("input", {
                  "onUpdate:modelValue": o[20] || (o[20] = (n) => W.value = n),
                  type: "text",
                  placeholder: "娱乐/低信息跳过"
                }, null, 512), [
                  [se, W.value]
                ])
              ]),
              e("label", Ns, [
                Z(e("input", {
                  "onUpdate:modelValue": o[21] || (o[21] = (n) => u.value.decisionGate.skipWithoutSubtitle = n),
                  type: "checkbox"
                }, null, 512), [
                  [kt, u.value.decisionGate.skipWithoutSubtitle]
                ]),
                o[61] || (o[61] = e("span", null, "无字幕视频自动跳过（避免无根据编造内容，节省 Token）", -1))
              ]),
              e("label", Ts, [
                Z(e("input", {
                  "onUpdate:modelValue": o[22] || (o[22] = (n) => u.value.decisionGate.retryOnSkip = n),
                  type: "checkbox"
                }, null, 512), [
                  [kt, u.value.decisionGate.retryOnSkip]
                ]),
                o[62] || (o[62] = e("span", null, "跳过的任务自动重来一轮（继续抓取下一条候选视频，默认打开）", -1))
              ]),
              e("div", Vs, [
                o[63] || (o[63] = e("label", null, "员工挂载 Skills 能力权限", -1)),
                e("div", Os, [
                  (s(!0), i(V, null, q(ce(oo), (n) => (s(), i("label", {
                    key: n.id,
                    class: "emp-skill-item"
                  }, [
                    e("input", {
                      type: "checkbox",
                      checked: u.value.skills.includes(n.id),
                      onChange: (a) => ut(n.id)
                    }, null, 40, Us),
                    e("div", null, [
                      e("strong", null, d(n.name), 1),
                      e("small", null, d(n.description), 1)
                    ])
                  ]))), 128))
                ])
              ]),
              e("div", js, [
                o[64] || (o[64] = e("label", null, "自定义 Skill 补充规则（随员工包导出分享）", -1)),
                Z(e("textarea", {
                  "onUpdate:modelValue": o[23] || (o[23] = (n) => u.value.customSkillInstructions = n),
                  rows: "3",
                  placeholder: "例如：如果视频提到 GitHub 开源项目，必须在总结末尾单独列出仓库要点。"
                }, null, 512), [
                  [se, u.value.customSkillInstructions]
                ])
              ])
            ], 64)) : G.value === "prompts" ? (s(), i(V, { key: 2 }, [
              e("div", Ds, [
                o[65] || (o[65] = e("label", null, "员工核心提示词 (System Prompt)", -1)),
                Z(e("textarea", {
                  "onUpdate:modelValue": o[24] || (o[24] = (n) => u.value.prompt.systemPrompt = n),
                  rows: "6"
                }, null, 512), [
                  [se, u.value.prompt.systemPrompt]
                ])
              ]),
              e("div", Gs, [
                o[66] || (o[66] = e("label", null, "沉淀笔记输出模板 (Markdown)", -1)),
                Z(e("textarea", {
                  "onUpdate:modelValue": o[25] || (o[25] = (n) => u.value.prompt.reportTemplate = n),
                  rows: "6",
                  class: "mono"
                }, null, 512), [
                  [se, u.value.prompt.reportTemplate]
                ])
              ])
            ], 64)) : (s(), i(V, { key: 3 }, [
              e("div", Ks, [
                u.value.source.kind === "workspace-organizer" ? (s(), i("span", Ws, "记录包含审批与撤销凭据；清空或被历史上限淘汰后无法从此处撤销。")) : (s(), i("span", qs, "仅展示最近执行轨迹，已分析/跳过的 BV 号不会重复处理。")),
                ve(u.value.id).length ? (s(), i("button", {
                  key: 2,
                  type: "button",
                  class: "emp-link-btn",
                  onClick: o[26] || (o[26] = (n) => Ke(u.value.id))
                }, " 清空记录 ")) : b("", !0)
              ]),
              ve(u.value.id).length ? (s(), i("div", Js, [
                (s(!0), i(V, null, q(ve(u.value.id), (n) => (s(), i("article", {
                  key: n.id,
                  class: "emp-run-card"
                }, [
                  e("div", Qs, [
                    e("span", {
                      class: A(["emp-run-badge", n.status])
                    }, d(Ae(n.status, n.kind)), 3),
                    e("span", Ys, d(n.category) + " · " + d(Math.round(n.score * 100)) + "分", 1),
                    e("span", Xs, d(We(n.createdAt)), 1)
                  ]),
                  e("div", {
                    class: "emp-run-title",
                    title: n.title
                  }, d(n.title), 9, Zs),
                  e("p", ei, d(n.reason), 1),
                  n.toolTrace?.length ? (s(), i("div", ti, [
                    (s(!0), i(V, null, q(n.toolTrace, (a, l) => (s(), i("span", {
                      key: l,
                      class: A(["emp-trace-pill", { fail: !a.ok }])
                    }, d(a.summary), 3))), 128))
                  ])) : b("", !0),
                  e("div", oi, [
                    e("div", ai, [
                      n.kind === "organizer" || n.peekFrames?.length ? (s(), i("button", {
                        key: 0,
                        type: "button",
                        class: "emp-link-btn",
                        onClick: (a) => st(n, u.value.name)
                      }, d(n.kind === "organizer" ? "👀 预览与逐条审批" : "▶ 回放窥屏"), 9, li)) : b("", !0),
                      n.url ? (s(), i("a", {
                        key: 1,
                        href: n.url,
                        target: "_blank",
                        rel: "noreferrer"
                      }, "原视频 ↗", 8, ni)) : b("", !0),
                      n.articleId ? (s(), i("button", {
                        key: 2,
                        type: "button",
                        class: "emp-link-btn",
                        onClick: o[27] || (o[27] = (a) => $("openLibrary"))
                      }, "去资料库看笔记 →")) : b("", !0)
                    ])
                  ])
                ]))), 128))
              ])) : (s(), i("div", Hs, d(u.value.source.kind === "workspace-organizer" ? "还没有整理提案。点击卡片上的「生成提案」或「预览审批」即可开始。" : "还没有运行流水。你可以点击卡片上的「试跑 1 条」立刻体验，或开启巡检开关。"), 1))
            ], 64))
          ]),
          e("footer", si, [
            e("button", {
              type: "button",
              class: "emp-pill-btn danger-text",
              onClick: o[28] || (o[28] = (n) => ct(u.value))
            }, "删除"),
            e("div", ii, [
              e("button", {
                type: "button",
                class: "emp-pill-btn subtle",
                onClick: o[29] || (o[29] = (n) => Pe(u.value))
              }, "导出分享"),
              e("button", {
                type: "button",
                class: "emp-pill-btn primary",
                disabled: N.value,
                onClick: Fe
              }, d(N.value ? "保存中…" : "保存配置"), 9, ri)
            ])
          ])
        ])) : b("", !0)
      ]),
      y.value.open ? (s(), Te(ca, {
        key: 0,
        mode: y.value.mode,
        "employee-id": y.value.employeeId,
        "employee-name": y.value.employeeName,
        "replay-frames": y.value.replayFrames,
        running: !!C.value,
        "backend-stale": M.value,
        onClose: o[30] || (o[30] = (n) => y.value.open = !1),
        onRunNow: o[31] || (o[31] = (n) => {
          const a = k.value.find((l) => l.id === n);
          a && Me(a);
        }),
        onReloadExtension: Ce
      }, null, 8, ["mode", "employee-id", "employee-name", "replay-frames", "running", "backend-stale"])) : b("", !0),
      _.value.open ? (s(), Te(Ol, {
        key: 1,
        "employee-id": _.value.employeeId,
        "employee-name": _.value.employeeName,
        "latest-run": de.value,
        running: C.value === _.value.employeeId,
        "generation-error": f.value,
        "backend-stale": M.value,
        onClose: o[32] || (o[32] = (n) => _.value.open = !1),
        onRunNow: o[33] || (o[33] = (n) => {
          const a = k.value.find((l) => l.id === n);
          a && Me(a);
        }),
        onUpdated: o[34] || (o[34] = (n) => {
          ae();
        }),
        onReloadExtension: Ce
      }, null, 8, ["employee-id", "employee-name", "latest-run", "running", "generation-error", "backend-stale"])) : b("", !0),
      j.value.open ? (s(), Te(_n, {
        key: 2,
        "employee-id": j.value.employeeId,
        "employee-name": j.value.employeeName,
        "recent-runs": B.value,
        onClose: o[35] || (o[35] = (n) => j.value.open = !1),
        onUpdated: o[36] || (o[36] = (n) => {
          ae();
        })
      }, null, 8, ["employee-id", "employee-name", "recent-runs"])) : b("", !0)
    ]));
  }
}), _i = /* @__PURE__ */ nt(di, [["__scopeId", "data-v-577bd111"]]);
export {
  _i as default
};
