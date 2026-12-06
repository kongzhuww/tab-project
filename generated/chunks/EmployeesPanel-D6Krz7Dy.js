import { d as at, w as ge, b as lt, B as nt, e as s, f as i, m as je, i as e, h as A, t as d, l as b, F as j, k as Y, g as Be, u as ee, s as S, x as O, n as Nt, y as Ge, D as Tt, A as Pt, j as ve, z as Xe, p as oe, v as de, q as ot, M as gt } from "./vendor-vue-DOKIb4WN.js";
import { A as bt } from "./AppIcon-CffZG8Sg.js";
import { C as Ue } from "./CustomSelect-CVWWNcmR.js";
import { g as st } from "./glass-surface-BAxKpsVS.js";
import { b as Wt } from "./bilibili.service-lHBSZER6.js";
import { l as qt, o as Ht, n as Jt } from "./byok.service-CHrbFSQM.js";
import { l as Qt, p as Yt, b as Xt } from "./native-bridge.service-C9gVKPWe.js";
import { _ as it, o as Zt } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { u as Vt } from "./useWindowDraggable-BzliLLTK.js";
import "./api-client-BN2purJU.js";
/* empty css                                                                        */
/* empty css                                                                             */
import { L as Ze } from "./LauncherTileContent-CmA2mniB.js";
import { s as eo } from "./save-bookmark-DZJZHqIS.js";
const to = "digitalEmployeesV1", oo = "digitalEmployeeRunsV1", be = "digitalEmployeeLivePeekV1", Ot = "tab-project-employee-v1", ao = "organizer-no-jev-v7", lo = [
  { id: "bili.source", name: "B站数据源读取", description: "读取稍后再看、指定收藏夹或播放历史视频列表" },
  { id: "bili.info", name: "视频简介与分P工具", description: "允许员工自主调用工具查看完整简介、分区、播放点赞与分P列表" },
  { id: "bili.comments", name: "评论区置顶/热评工具", description: "允许员工自主调用工具查看置顶课代表总结、热评口碑与勘误" },
  { id: "bili.subtitle", name: "字幕分段按需读取工具", description: "允许员工自主按分 P 和页码按需抓取消化字幕全文" },
  { id: "library.save", name: "沉淀至资料库", description: "将通过阈值的高价值拆解按分类写入「资料库 → 文章」" },
  { id: "notify.high_value", name: "高价值静默通知", description: "生成深度笔记后向工作区通知中心追加提醒" },
  { id: "bookmarks.read", name: "浏览器书签树读取", description: "只读读取 Chrome 书签栏与其他书签目录树用于分类盘点" },
  { id: "launcher.read", name: "桌面分类与书签读取", description: "只读读取新标签页分区、大/小文件夹、嵌套层级与书签卡片" },
  { id: "organizer.plan", name: "整理提案（审批后生效）", description: "输出分步桌面/书签整理提案，每一步需用户点击审核后才写入" },
  { id: "site.recall", name: "记忆找站与推荐", description: "根据模糊记忆描述在书签与桌面分类中召回匹配项，未找到时推荐外部入口" }
];
function Ut(v = Date.now()) {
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
function no(v = Date.now()) {
  return {
    id: "emp-workspace-organizer-default",
    name: "桌面与书签整理专员",
    role: "盘点书签与本地网站 · 提案逐条审批",
    description: "只读盘点桌面分类、大文件夹/小文件夹、嵌套层级与浏览器书签；每一步在右侧点击确认后才生效，不自动修改。",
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
function so(v = Date.now()) {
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
const io = /* @__PURE__ */ new Set([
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
function et(v, w, m, h) {
  const $ = Number(v);
  return Number.isFinite($) ? Math.max(w, Math.min(m, $)) : h;
}
function ae(v, w, m = "") {
  return typeof v != "string" ? m : v.trim().slice(0, w);
}
function tt(v) {
  if (!v) return "";
  const w = ae(v.model, 120);
  return w || (v.analyzer === "native-pi" ? ae(v.piModel, 120) : "");
}
function Gt(v, w = Date.now()) {
  if (!v || typeof v != "object")
    throw new Error("员工配置格式无效。");
  const m = v, h = m.source?.kind === "workspace-organizer" ? no(w) : m.source?.kind === "site-finder" ? so(w) : Ut(w), $ = ae(m.name, 48);
  if (!$) throw new Error("请输入员工名称。");
  const C = m.source && typeof m.source == "object" ? m.source : {}, L = C.kind === "bili-fav" || C.kind === "bili-history" || C.kind === "workspace-organizer" || C.kind === "site-finder" ? C.kind : "bili-toview", N = m.runtime && typeof m.runtime == "object" ? m.runtime : {}, M = N.analyzer === "native-pi" ? "native-pi" : "deepseek", U = ae(N.piModel, 120), G = ae(N.model, 120) || (M === "native-pi" ? U : ""), g = "llm-fast", q = "", R = m.prompt && typeof m.prompt == "object" ? m.prompt : {}, p = ae(R.systemPrompt, 4e3, h.prompt.systemPrompt), B = ae(R.reportTemplate, 2500, h.prompt.reportTemplate), u = Array.isArray(m.skills) ? m.skills : h.skills, z = Array.from(new Set(u.filter((J) => io.has(J))));
  z.length || (L === "workspace-organizer" || L === "site-finder" ? z.push(...h.skills) : z.push("bili.source", "bili.subtitle"));
  const K = m.decisionGate && typeof m.decisionGate == "object" ? m.decisionGate : {}, P = Array.isArray(K.categories) ? K.categories.map((J) => ae(J, 32)).filter(Boolean).slice(0, 12) : [], W = P.length ? Array.from(new Set(P)) : [...h.decisionGate.categories], X = Array.isArray(K.skipCategories) ? K.skipCategories.map((J) => ae(J, 32)).filter((J) => W.includes(J)) : h.decisionGate.skipCategories.filter((J) => W.includes(J)), H = m.schedulePolicy && typeof m.schedulePolicy == "object" ? m.schedulePolicy : {}, E = [], T = ae(m.id, 64) || `emp-${w}-${Math.random().toString(36).slice(2, 7)}`, y = ae(m.lastError, 240), te = /\bjev\b/i.test(y);
  return {
    id: T,
    name: $,
    role: ae(m.role, 64, "后台智能助手"),
    description: ae(m.description, 240),
    accentColor: /^#[0-9a-fA-F]{6}$/.test(String(m.accentColor || "")) ? String(m.accentColor) : "#6366f1",
    enabled: !!m.enabled,
    source: {
      kind: L,
      folderId: L === "bili-fav" ? ae(C.folderId, 64) : "",
      folderTitle: L === "bili-fav" ? ae(C.folderTitle, 64) : L === "bili-history" ? "播放历史" : L === "workspace-organizer" ? "本地书签分类 + 浏览器书签" : L === "site-finder" ? "记忆找站" : "稍后再看"
    },
    runtime: {
      analyzer: M,
      model: G,
      piModel: M === "native-pi" ? G : "",
      piThinking: ["off", "minimal", "low", "medium", "high", "xhigh", "max"].includes(N.piThinking) ? N.piThinking : "medium",
      decisionMode: g,
      jevEndpoint: q
    },
    prompt: {
      systemPrompt: p,
      reportTemplate: B
    },
    skills: z,
    customSkillInstructions: ae(m.customSkillInstructions, 4e3),
    decisionGate: {
      worthQuestion: ae(K.worthQuestion, 400, h.decisionGate.worthQuestion),
      minScore: Math.round(et(K.minScore, 0, 1, h.decisionGate.minScore) * 100) / 100,
      categories: W,
      skipCategories: X,
      skipWithoutSubtitle: !!K.skipWithoutSubtitle,
      retryOnSkip: K.retryOnSkip !== void 0 ? !!K.retryOnSkip : !0
    },
    schedulePolicy: {
      intervalMinutes: Math.round(et(H.intervalMinutes, 5, 1440, 20)),
      dailyLimit: Math.round(et(H.dailyLimit, 1, 50, 8)),
      maxFetchItems: Math.round(et(H.maxFetchItems, 1, 40, 15))
    },
    ownerFeedback: E,
    createdAt: Number.isFinite(m.createdAt) ? m.createdAt : w,
    updatedAt: w,
    lastRunAt: Number.isFinite(m.lastRunAt) ? m.lastRunAt : void 0,
    lastError: (te ? "" : y) || void 0,
    nextEligibleAt: te ? void 0 : Number.isFinite(m.nextEligibleAt) ? m.nextEligibleAt : void 0
  };
}
function ro(v, w = {}) {
  return {
    format: Ot,
    exportedAt: w.now ?? Date.now(),
    blueprint: {
      name: v.name,
      role: v.role,
      description: v.description,
      accentColor: v.accentColor,
      source: {
        kind: v.source.kind === "workspace-organizer" ? "workspace-organizer" : v.source.kind === "bili-history" ? "bili-history" : v.source.kind === "site-finder" ? "site-finder" : "bili-toview",
        folderId: "",
        folderTitle: v.source.kind === "workspace-organizer" ? "本地书签分类 + 浏览器书签" : v.source.kind === "bili-history" ? "播放历史" : v.source.kind === "site-finder" ? "记忆找站" : "稍后再看"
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
function uo(v, w = Date.now()) {
  let m;
  try {
    m = JSON.parse(v);
  } catch {
    throw new Error("员工包文件不是有效的 JSON。");
  }
  if (!m || typeof m != "object")
    throw new Error("员工包内容格式无效。");
  const h = m.format === Ot && m.blueprint ? m.blueprint : m, $ = Gt(
    {
      ...h,
      id: `emp-${w}-${Math.random().toString(36).slice(2, 7)}`,
      enabled: !1,
      lastRunAt: void 0,
      lastError: void 0,
      nextEligibleAt: void 0
    },
    w
  );
  return $.source.kind === "bili-fav" && !$.source.folderId && ($.source.kind = "bili-toview", $.source.folderTitle = "稍后再看"), $;
}
function ht(v = Date.now()) {
  const w = new Date(v), m = (h) => String(h).padStart(2, "0");
  return `${w.getFullYear()}-${m(w.getMonth() + 1)}-${m(w.getDate())}`;
}
class _t extends Error {
  constructor(w = "扩展后台服务暂不可用，请刷新扩展页面后重试。") {
    super(w), this.name = "EmployeeBackendUnavailable";
  }
}
async function ue(v, w, m = {}) {
  if (!v?.sendMessage)
    throw new _t();
  let h;
  try {
    h = await v.sendMessage({ type: `employee:${w}`, ...m });
  } catch {
    throw new _t();
  }
  if (!h || typeof h != "object")
    throw new _t();
  if (!h.ok)
    throw new Error(typeof h.error == "string" && h.error ? h.error : "后台数字员工操作未确认。");
  return h.result;
}
const co = { class: "peek-win-bar" }, vo = { class: "peek-win-left" }, po = {
  key: 0,
  class: "peek-action-text"
}, mo = { class: "peek-win-controls" }, fo = ["disabled"], ko = { class: "peek-step-count" }, yo = {
  key: 0,
  class: "peek-stale-bar",
  role: "alert"
}, go = {
  key: 1,
  class: "peek-empty"
}, bo = ["disabled"], ho = {
  key: 2,
  class: "peek-workspace"
}, _o = { class: "sim-address-bar" }, wo = { class: "sim-url" }, $o = { class: "sim-body" }, Io = { class: "sim-sidebar" }, Co = {
  class: "sim-state-box",
  "data-peek-target": "decision-badge"
}, So = {
  key: 0,
  class: "sim-save-chip",
  "data-peek-target": "library-save"
}, Fo = { class: "sim-canvas" }, Mo = { class: "sim-section-head" }, Eo = { class: "sim-video-grid" }, xo = ["data-peek-target"], Lo = { class: "sim-cover-wrap" }, Bo = ["src"], zo = { class: "sim-dur" }, Po = ["title"], Ro = { class: "sim-v-up" }, Ao = { class: "sim-video-banner" }, No = ["src"], To = { class: "sim-banner-info" }, Vo = { class: "sim-banner-meta" }, Oo = { key: 0 }, Uo = {
  key: 0,
  class: "sim-banner-stats"
}, Go = { class: "sim-tabs" }, jo = { class: "sim-tab-panel" }, Do = {
  key: 0,
  class: "sim-info-panel",
  "data-peek-target": "info-desc"
}, Ko = {
  key: 0,
  class: "sim-pages"
}, Wo = { class: "sim-desc" }, qo = {
  key: 1,
  class: "sim-comments-panel",
  "data-peek-target": "comments-list"
}, Ho = {
  key: 0,
  class: "sim-loading-note"
}, Jo = { class: "sim-comment-head" }, Qo = {
  key: 0,
  class: "sim-top-tag"
}, Yo = { class: "sim-likes" }, Xo = {
  key: 2,
  class: "sim-subtitle-panel",
  "data-peek-target": "subtitle-lines"
}, Zo = {
  key: 0,
  class: "sim-loading-note"
}, ea = {
  key: 0,
  class: "sim-verdict-bar"
}, ta = { class: "peek-cursor-tag" }, oa = {
  class: "peek-timeline",
  "aria-label": "行为轨迹"
}, aa = {
  key: 0,
  class: "peek-tl-list"
}, la = ["onClick"], na = { class: "peek-tl-idx" }, sa = { class: "peek-tl-label" }, ia = {
  key: 1,
  class: "peek-tl-list"
}, ra = { class: "peek-tl-idx" }, da = { class: "peek-tl-label" }, ua = { class: "peek-tl-label" }, ca = /* @__PURE__ */ at({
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
    const m = st({ role: "modal", active: !0, radius: 16 }), h = v, $ = w, C = S(null), L = S(null), N = S([]), M = S(0), U = S(!0);
    let G = null, g = null;
    const q = S({ x: 80, y: 80, visible: !1 }), R = S(0), p = O(() => {
      if (h.mode === "replay") {
        const f = h.replayFrames || [];
        return f.length ? f[Math.min(M.value, f.length - 1)] || f[0] : null;
      }
      return L.value;
    }), B = O(() => {
      const f = p.value?.timelineSteps;
      return Array.isArray(f) && f.length ? f : N.value.length ? N.value : p.value?.cursorLabel ? [p.value.cursorLabel] : [];
    }), u = O(() => {
      const f = p.value?.phase;
      return f === "comments" ? "comments" : f === "subtitle" ? "subtitle" : "info";
    });
    function z(f) {
      const k = Math.max(0, Math.floor(Number(f || 0))), F = Math.floor(k / 60), V = k % 60;
      return `${F}:${String(V).padStart(2, "0")}`;
    }
    function K(f) {
      const k = Number(f || 0);
      return k >= 1e4 ? `${(k / 1e4).toFixed(1)}万` : String(k);
    }
    async function P() {
      await Nt();
      const f = C.value, k = p.value;
      if (!f || !k) {
        q.value.visible = !1;
        return;
      }
      const F = f.getBoundingClientRect(), V = f.querySelector(`[data-peek-target="${k.cursorTarget}"]`);
      if (!V) {
        q.value = { x: Math.round(F.width * 0.45), y: Math.round(F.height * 0.42), visible: !0 };
        return;
      }
      const ne = V.getBoundingClientRect(), ce = Math.max(16, Math.min(F.width - 140, ne.left - F.left + Math.min(ne.width * 0.42, 110))), he = Math.max(16, Math.min(F.height - 36, ne.top - F.top + Math.min(ne.height * 0.48, 52)));
      q.value = { x: Math.round(ce), y: Math.round(he), visible: !0 }, R.value++;
    }
    ge(p, () => {
      P();
    }, { immediate: !0, deep: !0 });
    function W() {
      G && (clearInterval(G), G = null);
    }
    function X() {
      if (W(), h.mode !== "replay") return;
      const f = h.replayFrames || [];
      f.length <= 1 || (G = setInterval(() => {
        U.value && (M.value < f.length - 1 ? M.value++ : U.value = !1);
      }, 1500));
    }
    function H() {
      const f = h.replayFrames || [];
      f.length && (!U.value && M.value >= f.length - 1 && (M.value = 0), U.value = !U.value);
    }
    function E(f) {
      if (!f || h.employeeId && f.employeeId !== h.employeeId) return;
      const k = L.value;
      k && k.updatedAt === f.updatedAt && k.bvid === f.bvid && k.cursorTarget === f.cursorTarget && k.cursorLabel === f.cursorLabel && k.active === f.active && k.activeVideo?.desc === f.activeVideo?.desc && k.activeVideo?.descStatus === f.activeVideo?.descStatus && (k.toolHistory?.length || 0) === (f.toolHistory?.length || 0) && (k.timelineSteps?.length || 0) === (f.timelineSteps?.length || 0) || (f.phase === "source" && f.cursorTarget === "folder" ? N.value = f.cursorLabel ? [f.cursorLabel] : [] : f.cursorLabel && N.value[N.value.length - 1] !== f.cursorLabel && (N.value = [...N.value.slice(-19), f.cursorLabel]), L.value = f);
    }
    async function T() {
      if (!(h.mode !== "live" || typeof chrome > "u" || !chrome.storage?.local))
        try {
          const f = await chrome.storage.local.get(be);
          E(f?.[be]);
        } catch {
        }
    }
    function y(f, k) {
      h.mode !== "live" || k !== "local" || !f[be] || E(f[be].newValue);
    }
    function te(f) {
      f.key === "Escape" && (f.stopPropagation(), $("close"));
    }
    function J() {
      !document.hidden && h.mode === "live" && T();
    }
    return lt(() => {
      document.addEventListener("keydown", te), document.addEventListener("visibilitychange", J), window.addEventListener("resize", P), h.mode === "live" ? (T(), typeof chrome < "u" && chrome.storage?.onChanged?.addListener ? chrome.storage.onChanged.addListener(y) : g = setInterval(() => {
        document.hidden || T();
      }, 1500)) : (M.value = 0, U.value = !0, X()), P();
    }), nt(() => {
      W(), g && (clearInterval(g), g = null), document.removeEventListener("keydown", te), document.removeEventListener("visibilitychange", J), window.removeEventListener("resize", P), typeof chrome < "u" && chrome.storage?.onChanged?.removeListener && chrome.storage.onChanged.removeListener(y);
    }), (f, k) => (s(), i("div", {
      class: "peek-overlay",
      onClick: k[4] || (k[4] = je((F) => $("close"), ["self"]))
    }, [
      e("section", {
        class: A(["peek-window", ee(m).class]),
        style: Be(ee(m).style),
        role: "dialog",
        "aria-modal": "true",
        "aria-label": "数字员工实时窥屏监视器"
      }, [
        e("header", co, [
          e("div", vo, [
            e("span", {
              class: A(["peek-status-badge", { live: v.mode === "live" && p.value?.active }])
            }, [
              k[5] || (k[5] = e("i", { class: "peek-status-dot" }, null, -1)),
              e("span", null, d(v.mode === "live" ? p.value?.active ? "LIVE 实况窥屏" : "最近一次实况" : "历史轨迹回放"), 1)
            ], 2),
            e("strong", null, d(p.value?.employeeName || v.employeeName || "数字员工"), 1),
            p.value ? (s(), i("span", po, d(p.value.cursorLabel), 1)) : b("", !0)
          ]),
          e("div", mo, [
            v.mode === "live" && v.employeeId ? (s(), i("button", {
              key: 0,
              type: "button",
              class: "peek-ctl-btn",
              disabled: v.running || !!p.value?.active,
              onClick: k[0] || (k[0] = (F) => $("runNow", v.employeeId))
            }, d(v.running || p.value?.active ? "执行中…" : "▶ 立即试跑 1 条"), 9, fo)) : b("", !0),
            v.mode === "replay" && (v.replayFrames?.length || 0) > 1 ? (s(), i(j, { key: 1 }, [
              e("button", {
                type: "button",
                class: "peek-ctl-btn",
                onClick: H
              }, d(U.value ? "暂停" : M.value >= (v.replayFrames?.length || 1) - 1 ? "重播" : "继续"), 1),
              e("span", ko, d(M.value + 1) + " / " + d(v.replayFrames?.length), 1)
            ], 64)) : b("", !0),
            e("button", {
              type: "button",
              class: "peek-close-btn",
              "aria-label": "关闭监视器",
              onClick: k[1] || (k[1] = (F) => $("close"))
            }, "×")
          ])
        ]),
        v.mode === "live" && v.backendStale ? (s(), i("div", yo, [
          k[6] || (k[6] = e("span", null, "检测到扩展后台 `background.js` 尚未重载，当前不会推送实时窥屏画面。", -1)),
          e("button", {
            type: "button",
            class: "peek-ctl-btn",
            onClick: k[2] || (k[2] = (F) => $("reloadExtension"))
          }, "🔄 立即热重载扩展")
        ])) : b("", !0),
        p.value ? (s(), i("div", ho, [
          e("div", {
            ref_key: "stageRef",
            ref: C,
            class: "peek-stage"
          }, [
            e("div", _o, [
              k[9] || (k[9] = e("span", { class: "sim-lock" }, "Bilibili · 插件视野仿真", -1)),
              e("span", wo, d(p.value.bvid ? `bilibili.com/video/${p.value.bvid}` : `bilibili.com · ${p.value.sourceTitle}`), 1)
            ]),
            e("div", $o, [
              e("aside", Io, [
                k[13] || (k[13] = e("div", { class: "sim-side-label" }, "数据源", -1)),
                e("div", {
                  class: A(["sim-folder-item", { active: p.value.phase === "source" }]),
                  "data-peek-target": "folder"
                }, [
                  k[10] || (k[10] = e("span", { class: "sim-folder-dot" }, null, -1)),
                  e("span", null, d(p.value.sourceTitle), 1)
                ], 2),
                k[14] || (k[14] = e("div", {
                  class: "sim-side-label",
                  style: { "margin-top": "10px" }
                }, "工作状态", -1)),
                e("div", Co, [
                  p.value.verdict ? (s(), i(j, { key: 0 }, [
                    e("strong", {
                      class: A({ ok: p.value.verdict.worth, skip: !p.value.verdict.worth })
                    }, d(p.value.verdict.worth ? "推荐沉淀" : "判定跳过"), 3),
                    e("span", null, d(p.value.verdict.category) + " · " + d(Math.round(p.value.verdict.score * 100)) + "分", 1)
                  ], 64)) : (s(), i(j, { key: 1 }, [
                    k[11] || (k[11] = e("strong", null, "自主探索中", -1)),
                    k[12] || (k[12] = e("span", null, "按需调用工具研判", -1))
                  ], 64))
                ]),
                p.value.phase === "done" || p.value.cursorTarget === "library-save" ? (s(), i("div", So, " ✓ 已写入资料库 ")) : b("", !0)
              ]),
              e("main", Fo, [
                p.value.phase === "source" || !p.value.activeVideo ? (s(), i(j, { key: 0 }, [
                  e("div", Mo, [
                    e("strong", null, d(p.value.sourceTitle), 1),
                    e("small", null, "扫描前 " + d(p.value.sourceVideos.length) + " 条候选视频", 1)
                  ]),
                  e("div", Eo, [
                    (s(!0), i(j, null, Y(p.value.sourceVideos, (F) => (s(), i("div", {
                      key: F.bvid,
                      class: A(["sim-video-card", { picked: F.bvid === p.value.bvid }]),
                      "data-peek-target": F.bvid === p.value.bvid ? "video-card" : void 0
                    }, [
                      e("div", Lo, [
                        F.cover ? (s(), i("img", {
                          key: 0,
                          src: F.cover,
                          alt: ""
                        }, null, 8, Bo)) : b("", !0),
                        e("span", zo, d(z(F.duration)), 1)
                      ]),
                      e("div", {
                        class: "sim-v-title",
                        title: F.title
                      }, d(F.title), 9, Po),
                      e("div", Ro, d(F.author), 1)
                    ], 10, xo))), 128))
                  ])
                ], 64)) : (s(), i(j, { key: 1 }, [
                  e("div", Ao, [
                    p.value.activeVideo.cover ? (s(), i("img", {
                      key: 0,
                      class: "sim-banner-cover",
                      src: p.value.activeVideo.cover,
                      alt: ""
                    }, null, 8, No)) : b("", !0),
                    e("div", To, [
                      e("h4", null, d(p.value.activeVideo.title), 1),
                      e("div", Vo, [
                        e("span", null, "UP：" + d(p.value.activeVideo.author), 1),
                        p.value.activeVideo.tname ? (s(), i("span", Oo, d(p.value.activeVideo.tname), 1)) : b("", !0),
                        e("span", null, d(p.value.activeVideo.bvid), 1)
                      ]),
                      p.value.activeVideo.stat ? (s(), i("div", Uo, [
                        e("span", null, "播放 " + d(K(p.value.activeVideo.stat.view)), 1),
                        e("span", null, "点赞 " + d(K(p.value.activeVideo.stat.like)), 1),
                        e("span", null, "投币 " + d(K(p.value.activeVideo.stat.coin)), 1),
                        e("span", null, "收藏 " + d(K(p.value.activeVideo.stat.favorite)), 1)
                      ])) : b("", !0)
                    ])
                  ]),
                  e("div", Go, [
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
                      p.value.activeVideo.pages?.length ? (s(), i("div", Ko, [
                        (s(!0), i(j, null, Y(p.value.activeVideo.pages, (F) => (s(), i("span", {
                          key: F.page,
                          class: "sim-page-pill"
                        }, " P" + d(F.page) + " " + d(F.part || "正片"), 1))), 128))
                      ])) : b("", !0),
                      e("p", Wo, d(p.value.activeVideo.desc || (p.value.activeVideo.descStatus === "loading" ? "正在获取视频简介内容…" : p.value.activeVideo.descStatus === "unavailable" ? "暂时无法获取视频简介。" : "该视频暂无简介。")), 1)
                    ])) : u.value === "comments" ? (s(), i("div", qo, [
                      p.value.comments?.length ? b("", !0) : (s(), i("div", Ho, "正在拉取 UP 主置顶与高赞评论…")),
                      (s(!0), i(j, null, Y(p.value.comments, (F, V) => (s(), i("div", {
                        key: V,
                        class: A(["sim-comment-row", { pinned: F.isTop }])
                      }, [
                        e("div", Jo, [
                          F.isTop ? (s(), i("span", Qo, "📌 置顶")) : b("", !0),
                          e("strong", null, d(F.author), 1),
                          e("span", Yo, "👍 " + d(F.likes), 1)
                        ]),
                        e("p", null, d(F.message), 1)
                      ], 2))), 128))
                    ])) : (s(), i("div", Xo, [
                      p.value.subtitleLines?.length ? b("", !0) : (s(), i("div", Zo, "正在加载 WBI 字幕轨道…")),
                      (s(!0), i(j, null, Y(p.value.subtitleLines, (F, V) => (s(), i("div", {
                        key: V,
                        class: "sim-sub-line"
                      }, d(F), 1))), 128))
                    ]))
                  ]),
                  p.value.verdict ? (s(), i("div", ea, [
                    e("strong", null, d(p.value.verdict.category) + " · " + d(Math.round(p.value.verdict.score * 100)) + "分", 1),
                    e("span", null, d(p.value.verdict.reason), 1)
                  ])) : b("", !0)
                ], 64))
              ])
            ]),
            q.value.visible ? (s(), i("div", {
              key: 0,
              class: "peek-cursor",
              style: Be({ transform: `translate3d(${q.value.x}px, ${q.value.y}px, 0)` })
            }, [
              (s(), i("span", {
                key: R.value,
                class: "peek-cursor-ripple"
              })),
              k[15] || (k[15] = e("svg", {
                class: "peek-cursor-arrow",
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                e("path", {
                  d: "M4.5 3.5l14.5 7.2-6.2 1.8-3.1 5.9L4.5 3.5z",
                  fill: "var(--window-focus-color, #0ea5e9)",
                  stroke: "#ffffff",
                  "stroke-width": "1.6",
                  "stroke-linejoin": "round"
                })
              ], -1)),
              e("span", ta, d(p.value.cursorLabel), 1)
            ], 4)) : b("", !0)
          ], 512),
          e("aside", oa, [
            k[17] || (k[17] = e("div", { class: "peek-tl-head" }, "AI 行为时间轴", -1)),
            v.mode === "replay" && v.replayFrames?.length ? (s(), i("div", aa, [
              (s(!0), i(j, null, Y(v.replayFrames, (F, V) => (s(), i("button", {
                key: V,
                type: "button",
                class: A(["peek-tl-item", { active: V === M.value, done: V < M.value }]),
                onClick: (ne) => {
                  M.value = V, U.value = !1;
                }
              }, [
                e("span", na, d(V + 1), 1),
                e("span", sa, d(F.cursorLabel), 1)
              ], 10, la))), 128))
            ])) : (s(), i("div", ia, [
              (s(!0), i(j, null, Y(B.value, (F, V) => (s(), i("div", {
                key: `tl-${V}`,
                class: A(["peek-tl-item", V === B.value.length - 1 ? "active" : "done"])
              }, [
                e("span", ra, d(V === B.value.length - 1 && p.value.active ? "•" : V + 1), 1),
                e("span", da, d(F), 1)
              ], 2))), 128)),
              (s(!0), i(j, null, Y(p.value.toolHistory, (F, V) => (s(), i("div", {
                key: V,
                class: "peek-tl-item done"
              }, [
                k[16] || (k[16] = e("span", { class: "peek-tl-idx" }, "✓", -1)),
                e("span", ua, d(F.summary), 1)
              ]))), 128))
            ]))
          ])
        ])) : (s(), i("div", go, [
          k[7] || (k[7] = e("h3", null, "暂无可展示的窥屏实况", -1)),
          k[8] || (k[8] = e("p", null, "请点击下方「立即试跑 1 条」或开启后台巡检，员工读取收藏夹、视频简介、评论区与字幕的每一步动作都会在这里实时呈现。", -1)),
          v.mode === "live" && v.employeeId ? (s(), i("button", {
            key: 0,
            type: "button",
            class: "peek-ctl-btn",
            style: { "margin-top": "12px" },
            disabled: v.running,
            onClick: k[3] || (k[3] = (F) => $("runNow", v.employeeId))
          }, d(v.running ? "执行中…" : "▶ 立即试跑 1 条"), 9, bo)) : b("", !0)
        ]))
      ], 6)
    ]));
  }
}), va = /* @__PURE__ */ it(ca, [["__scopeId", "data-v-97ebf42c"]]), pa = (v) => v === "rename_folder" || v === "remove_folder" || v === "merge_folders";
function ma(v, w, m) {
  const h = w ? m(w) : void 0;
  if (w && !h) throw new Error("找不到目标文件夹。");
  const $ = /* @__PURE__ */ new Set([v]);
  for (let C = w; C; C = m(C)?.parentId) {
    if ($.has(C)) throw new Error("不能合并到自身或子文件夹。");
    $.add(C);
  }
  return h;
}
function Rt(v) {
  try {
    const w = new URL(String(v || ""));
    return /^https?:$/.test(w.protocol) && !w.username && !w.password ? w.href : "";
  } catch {
    return "";
  }
}
function Fe(v, w, m = !1) {
  const h = { ...v.params };
  for (const [$, C] of Object.entries(v.refs || {})) {
    const L = w.find((M) => M.id === C);
    if (!L || m && L.status !== "applied" || L.status === "skipped" || L.status === "undone") throw new Error(`前置步骤尚未生效，请先执行 #${L?.order || "?"}。`);
    const N = m ? L.result?.bookmarkFolderId : L.result?.bookmarkFolderId || `new:${L.id}`;
    if (!N) throw new Error("找不到新建的书签目录。");
    $ === "bookmarkParent" ? h.parentBookmarkId = N : h.targetFolder = N;
  }
  if (m) {
    const $ = w.find((C) => v.dependsOn?.includes(C.id) && C.status !== "applied");
    if ($) throw new Error(`请先执行 #${$.order}。`);
  }
  return h;
}
function fa(v) {
  for (const w of v) {
    let m = w.params;
    try {
      m = Fe(w, v);
    } catch {
    }
    switch (w.type) {
      case "rename_folder":
      case "rename_link":
        w.title = `将「${m.sourceLabel}」改名为「${m.newName}」`;
        break;
      case "remove_folder":
        w.title = `移除「${m.sourceLabel}」，内容移到上一级`;
        break;
      case "merge_folders":
        w.title = `将「${m.sourceLabel}」合并到「${m.targetBookmarkPath || m.targetFolder}」`;
        break;
      case "create_bookmark_folder": {
        const h = v.find(($) => $.id === w.refs?.bookmarkParent);
        w.title = `在书签目录「${h?.params.folderName || m.parentBookmarkPath || m.parentBookmarkId}」下新建「${m.folderName}」`;
        break;
      }
      case "move_bookmark": {
        const h = v.find(($) => $.id === w.refs?.bookmarkTarget);
        w.title = `将书签「${m.bookmarkTitle}」移至「${h?.params.folderName || m.targetBookmarkPath || m.targetFolder}」`;
        break;
      }
    }
  }
}
function At(v, w, m, h = "proposal") {
  const $ = v.bookmarkFolders.map((g) => ({ ...g, badge: void 0 })), C = v.bookmarks.map((g) => ({ ...g, badge: void 0 })), L = /* @__PURE__ */ new Set(), N = (g) => {
    L.has(g) || (L.add(g), w.find((q) => q.id === g)?.dependsOn?.forEach(N));
  };
  m && N(m);
  const M = /* @__PURE__ */ new Set(), U = [];
  for (const g of w) {
    const q = g.status === "applied";
    if (!q && (h === "actual" || !["pending", "error"].includes(g.status) || m && !L.has(g.id)) || g.dependsOn?.some((B) => !M.has(B))) continue;
    let R;
    try {
      R = Fe(g, w);
    } catch {
      U.push(`#${g.order}：前置步骤未生效或已跳过。`);
      continue;
    }
    const p = q ? "applied" : "new";
    if (g.type === "rename_link") {
      const B = C.find((u) => u.id === R.bookmarkId);
      B && R.newName && (B.title = R.newName);
    } else if (pa(g.type) && R.sourceFolder)
      try {
        const B = $.findIndex((z) => z.id === R.sourceFolder), u = $[B];
        if (!u) continue;
        if (g.type === "rename_folder" && R.newName) u.title = R.newName;
        else {
          const z = ma(u.id, g.type === "merge_folders" ? R.targetFolder : u.parentId, (K) => $.find((P) => P.id === K));
          if (!z) continue;
          for (const K of [...$, ...C]) K.parentId === u.id && (K.parentId = z.id);
          $.splice(B, 1);
        }
      } catch (B) {
        U.push(`#${g.order}：${B.message}`);
        continue;
      }
    else if (g.type === "create_bookmark_folder" && R.folderName) {
      const B = $.find((u) => u.id === R.parentBookmarkId);
      if (!B) {
        U.push(`#${g.order}：书签父目录不存在。`);
        continue;
      }
      $.push({ id: g.result?.bookmarkFolderId || `new:${g.id}`, title: R.folderName, parentId: B.id, path: `${B.path} / ${R.folderName}`, childCount: 0, badge: p });
    } else if (g.type === "move_bookmark") {
      const B = $.find((z) => z.id === R.targetFolder), u = C.find((z) => z.id === R.bookmarkId);
      if (!B || !u) {
        U.push(`#${g.order}：书签目标不存在，保留原位置。`);
        continue;
      }
      Object.assign(u, { parentId: B.id, folderPath: B.path, badge: q ? "applied" : "moved" });
    }
    M.add(g.id);
  }
  const G = (g) => {
    const q = [g.title], R = /* @__PURE__ */ new Set([g.id]);
    let p = $.find((B) => B.id === g.parentId);
    for (; p && !R.has(p.id); )
      q.unshift(p.title), R.add(p.id), p = $.find((B) => B.id === p?.parentId);
    return q.join(" / ");
  };
  return { bookmarkFolders: $.map((g) => ({ ...g, path: G(g), items: C.filter((q) => q.parentId === g.id) })), warnings: U };
}
const ka = ["aria-label"], ya = { class: "org-head-left" }, ga = { key: 0 }, ba = { key: 1 }, ha = { class: "org-head-actions" }, _a = ["disabled"], wa = ["disabled"], $a = { class: "org-body" }, Ia = { class: "org-stage-bar" }, Ca = { class: "org-stage-right" }, Sa = {
  class: "org-view-tabs org-mode-tabs",
  role: "tablist",
  "aria-label": "预览视角"
}, Fa = ["aria-selected"], Ma = ["aria-selected"], Ea = ["aria-selected"], xa = ["data-mode"], La = {
  key: 0,
  class: "org-stage-empty"
}, Ba = ["disabled"], za = {
  key: 1,
  class: "org-desktop-preview org-bookmarks-preview",
  "data-peek-target": "org-folders"
}, Pa = { class: "part-tabs" }, Ra = ["data-peek-bm-folder", "data-peek-bm-id", "onClick"], Aa = { key: 0 }, Na = { key: 1 }, Ta = {
  key: 0,
  class: "part-canvas",
  "data-peek-target": "org-links"
}, Va = {
  key: 0,
  class: "launcher-items launcher-site-items org-preview-grid"
}, Oa = ["data-peek-bm-folder", "data-peek-bm-id", "title", "onClick", "onKeydown"], Ua = ["href", "data-peek-bm-item", "title"], Ga = {
  key: 0,
  class: "peek-corner-badge moved"
}, ja = {
  key: 1,
  class: "peek-corner-badge moved"
}, Da = {
  key: 1,
  class: "mini-empty"
}, Ka = {
  key: 2,
  class: "org-flow-svg",
  "aria-hidden": "true"
}, Wa = ["d"], qa = ["d", "marker-end"], Ha = ["cx", "cy"], Ja = {
  key: 0,
  class: "org-folder-drawer",
  "aria-label": "书签文件夹展开预览"
}, Qa = { class: "org-folder-drawer-head" }, Ya = { class: "org-folder-drawer-title" }, Xa = {
  key: 1,
  class: "drawer-state-pill new"
}, Za = {
  key: 2,
  class: "drawer-state-pill applied"
}, el = { class: "org-folder-drawer-actions" }, tl = { class: "org-folder-drawer-body" }, ol = {
  key: 0,
  class: "launcher-items launcher-site-items org-preview-grid"
}, al = ["data-peek-bm-folder", "data-peek-bm-id", "onClick", "onKeydown"], ll = ["href", "data-peek-bm-item", "title"], nl = {
  key: 0,
  class: "peek-corner-badge moved"
}, sl = {
  key: 1,
  class: "mini-empty"
}, il = { class: "peek-cursor-tag" }, rl = {
  class: "org-checklist",
  "data-peek-target": "org-approval"
}, dl = { class: "checklist-head" }, ul = ["disabled"], cl = {
  key: 0,
  class: "step-toast confirm-box"
}, vl = { class: "confirm-btns" }, pl = {
  key: 1,
  class: "step-toast err",
  role: "alert"
}, ml = {
  key: 2,
  class: "step-toast ok",
  role: "status"
}, fl = {
  key: 3,
  class: "step-toast err",
  role: "alert"
}, kl = {
  key: 4,
  class: "live-steps"
}, yl = {
  key: 5,
  class: "todo-list"
}, gl = ["onMouseenter"], bl = ["disabled", "title", "onClick"], hl = { key: 0 }, _l = { key: 1 }, wl = ["onClick"], $l = { class: "todo-top" }, Il = { class: "step-num" }, Cl = {
  key: 0,
  class: "status-tag applied"
}, Sl = {
  key: 1,
  class: "status-tag skipped"
}, Fl = {
  key: 2,
  class: "status-tag skipped"
}, Ml = {
  key: 3,
  class: "status-tag skipped"
}, El = { class: "todo-title" }, xl = {
  key: 0,
  class: "todo-dep"
}, Ll = {
  key: 1,
  class: "todo-reason"
}, Bl = {
  key: 2,
  class: "todo-err"
}, zl = {
  key: 3,
  class: "todo-edit-row"
}, Pl = { class: "todo-ops" }, Rl = ["disabled", "onClick"], Al = ["disabled", "onClick"], Nl = ["disabled", "onClick"], Tl = ["disabled", "onClick"], Vl = {
  key: 6,
  class: "todo-empty"
}, Ol = /* @__PURE__ */ at({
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
    const m = st({ role: "modal", active: !0, radius: 16 }), h = v, $ = w, C = S(null), L = S(null), N = O(() => L.value?.id === h.latestRun?.id ? L.value : h.latestRun);
    ge(
      () => h.latestRun,
      (o, l) => {
        o?.id !== l?.id ? (L.value = null, E.value = "", K.value = void 0, U.value = !1) : o && (o.organizerRevision || 0) >= (L.value?.organizerRevision || 0) && (L.value = o);
      }
    );
    const M = S("step");
    ge(
      () => h.employeeId,
      () => {
        C.value = null, K.value = void 0;
      }
    );
    const U = S(!1), { panelRef: G, headerRef: g, initialStyle: q, onHeaderPointerDown: R } = Vt({
      windowId: "organizer-approval",
      managed: !1,
      defaultWidth: 1140,
      defaultHeight: 740,
      minWidth: 360,
      minHeight: 320
    }), p = S(null), B = S(null), u = S(""), z = S(""), K = S(void 0), P = S(""), W = S(!1), X = S(""), H = S(""), E = S(""), T = S(""), y = S({ x: 110, y: 90, visible: !1 }), te = S(0);
    let J = null;
    const f = O(
      () => !!h.running || !N.value && !!(C.value?.active && C.value?.employeeId === h.employeeId)
    ), k = O(() => N.value?.organizerSnapshot && !f.value ? N.value.organizerSnapshot : C.value?.employeeId === h.employeeId && C.value.organizerSnapshot || null), F = O(() => f.value ? C.value?.employeeId === h.employeeId ? C.value.organizerSteps || [] : [] : N.value ? N.value.planSteps || [] : C.value?.organizerSteps || []), V = O(() => {
      const o = JSON.parse(JSON.stringify(F.value)), l = o.find((t) => t.id === E.value);
      return l && (l.params.folderName = T.value), fa(o), o;
    }), ne = O(
      () => K.value || P.value || void 0
    ), ce = O(() => ne.value && V.value.find((o) => o.id === ne.value) || null), he = O(() => M.value === "actual" ? /* @__PURE__ */ new Set() : M.value === "step" && ce.value ? ["pending", "error"].includes(ce.value.status) ? /* @__PURE__ */ new Set([ce.value.id]) : /* @__PURE__ */ new Set() : new Set(V.value.filter((o) => ["pending", "error"].includes(o.status)).map((o) => o.id))), rt = O(() => {
      const o = ce.value;
      return M.value === "step" && o && ["pending", "error"].includes(o.status) && (o.type === "remove_folder" || o.type === "merge_folders") ? V.value.map((l) => l.id === o.id ? { ...l, status: "skipped" } : l) : V.value;
    }), le = O(() => k.value ? At(
      k.value,
      rt.value,
      M.value === "step" ? ne.value : void 0,
      M.value === "actual" ? "actual" : "proposal"
    ) : { bookmarkFolders: [], warnings: [] }), dt = O(() => k.value ? At(k.value, V.value, void 0, "actual") : { bookmarkFolders: [], warnings: [] }), De = O(() => F.value.some((o) => o.status === "applying" || o.status === "undoing")), me = O(() => {
      const o = le.value.bookmarkFolders, l = new Set(o.map((c) => c.id)), t = o.filter((c) => !c.parentId || c.parentId === "0" || !l.has(c.parentId));
      return t.length ? t : o.slice(0, 1);
    });
    ge(
      me,
      (o) => {
        o.length && (!u.value || !o.some((l) => l.id === u.value)) && (u.value = o[0].id);
      },
      { immediate: !0 }
    );
    const pe = O(
      () => me.value.find((o) => o.id === u.value) || me.value[0] || null
    );
    ge(
      [() => u.value, () => M.value],
      () => {
        z.value && !le.value.bookmarkFolders.some((o) => o.id === z.value) && (z.value = "");
      }
    );
    const se = O(() => {
      const o = pe.value;
      return o ? le.value.bookmarkFolders.filter((l) => l.parentId === o.id) : [];
    });
    function Me(o, l) {
      const t = le.value.bookmarkFolders;
      let c = t.find((_) => _.id === o || _.title === o);
      const I = /* @__PURE__ */ new Set();
      for (; c && c.parentId && c.parentId !== l && !I.has(c.id); ) {
        I.add(c.id);
        const _ = t.find((x) => x.id === c.parentId);
        if (!_) break;
        c = _;
      }
      return c && c.parentId === l ? c.id : "";
    }
    function ze(o) {
      const l = le.value.bookmarkFolders, t = new Set(me.value.map((_) => _.id));
      let c = l.find((_) => _.id === o || _.title === o);
      const I = /* @__PURE__ */ new Set();
      for (; c && !t.has(c.id) && c.parentId && !I.has(c.id); )
        I.add(c.id), c = l.find((_) => _.id === c.parentId);
      return c && t.has(c.id) ? c.id : "";
    }
    const _e = O(() => {
      const o = pe.value;
      if (!o) return [];
      const l = le.value.bookmarkFolders, t = dt.value.bookmarkFolders.find((D) => D.id === o.id), c = /* @__PURE__ */ new Map(), I = he.value;
      for (const D of V.value) {
        if (D.type !== "move_bookmark" || !I.has(D.id)) continue;
        let Q = D.params;
        try {
          Q = Fe(D, V.value);
        } catch {
          continue;
        }
        if (!Q.bookmarkId || !Q.targetFolder) continue;
        const Z = l.find((Ce) => Ce.id === Q.targetFolder || Ce.title === Q.targetFolder);
        if (!Z) continue;
        const re = Me(Z.id, o.id);
        re && c.set(Q.bookmarkId, {
          targetFolderTitle: Z.title,
          rootFolderId: re,
          stepId: D.id
        });
      }
      const _ = [], x = /* @__PURE__ */ new Set();
      for (const D of t?.items || []) {
        const Q = c.get(D.id);
        if (Q)
          _.push({
            id: D.id,
            title: D.title,
            url: D.url,
            badge: "moved",
            pendingTargetFolder: Q.targetFolderTitle,
            pendingRootFolderId: Q.rootFolderId,
            stepId: Q.stepId
          }), x.add(D.id);
        else {
          const Z = o.items.find((re) => re.id === D.id);
          Z && (_.push({ id: Z.id, title: Z.title, url: Z.url, badge: Z.badge }), x.add(D.id));
        }
      }
      for (const D of o.items)
        x.has(D.id) || (_.push({ id: D.id, title: D.title, url: D.url, badge: D.badge }), x.add(D.id));
      return _;
    });
    function Ke(o) {
      const t = le.value.bookmarkFolders.filter((I) => I.parentId === o.id), c = [...o.items];
      for (const I of t)
        for (const _ of I.items) {
          if (c.length >= 9) break;
          c.push(_);
        }
      return {
        title: o.title,
        preview: c.slice(0, 9),
        count: o.items.length + t.length
      };
    }
    const ie = O(
      () => z.value && le.value.bookmarkFolders.find((o) => o.id === z.value) || null
    ), We = O(
      () => ie.value ? le.value.bookmarkFolders.filter((o) => o.parentId === ie.value?.id) : []
    );
    function we(o) {
      u.value = o, z.value = "";
    }
    function Pe(o) {
      z.value = z.value === o ? "" : o;
    }
    function ut() {
      const o = ie.value?.parentId;
      !o || o === pe.value?.id || o === "0" ? z.value = "" : z.value = o;
    }
    const ke = S([]);
    function qe(o, l, t, c, I) {
      const _ = l.getBoundingClientRect(), x = t.getBoundingClientRect();
      if (_.width <= 0 || x.width <= 0) return null;
      const D = _.left - c.left + _.width * 0.5, Q = _.top - c.top + Math.min(_.height * 0.36, 30), Z = x.left - c.left + x.width * 0.5, re = x.top - c.top + Math.min(x.height * 0.38, t.classList.contains("size-large") ? 68 : 30), Ce = Z - D, Se = re - Q, Ye = Math.hypot(Ce, Se);
      if (Ye < 10) return null;
      const jt = (D + Z) * 0.5, Dt = Math.max(18, Math.min(46, Ye * 0.22)), kt = jt + (Se > 20 ? -12 : Se < -20 ? 12 : 0), yt = Math.max(6, Math.min(Q, re) - Dt), wt = kt - D, $t = yt - Q, It = Math.hypot(wt, $t) || 1, Ct = Math.min(18, Ye * 0.22), St = D + wt / It * Ct, Ft = Q + $t / It * Ct, Mt = Z - kt, Et = re - yt, xt = Math.hypot(Mt, Et) || 1, Kt = t.classList.contains("size-large"), Lt = Math.min(Kt ? 42 : 25, Ye * 0.32), Bt = Z - Mt / xt * Lt, zt = re - Et / xt * Lt;
      return {
        id: o,
        path: `M ${St.toFixed(1)} ${Ft.toFixed(1)} Q ${kt.toFixed(1)} ${yt.toFixed(1)} ${Bt.toFixed(1)} ${zt.toFixed(1)}`,
        sx: Number(St.toFixed(1)),
        sy: Number(Ft.toFixed(1)),
        ex: Number(Bt.toFixed(1)),
        ey: Number(zt.toFixed(1)),
        focused: I
      };
    }
    function Re() {
      const o = B.value;
      if (!o) {
        ke.value = [];
        return;
      }
      const l = o.getBoundingClientRect();
      if (l.width <= 0 || l.height <= 0) {
        ke.value = [];
        return;
      }
      const t = [], c = he.value;
      for (const _ of _e.value) {
        if (!_.pendingRootFolderId) continue;
        const x = Array.from(o.querySelectorAll("[data-peek-bm-item]")).find((re) => re.dataset.peekBmItem === _.id), D = Array.from(o.querySelectorAll("[data-peek-bm-id]")).find((re) => re.dataset.peekBmId === _.pendingRootFolderId);
        if (!x || !D) continue;
        const Q = !!(ne.value && ne.value === _.stepId) || xe.value?.bookmarkId === _.id, Z = qe(`bm:${_.id}->${_.pendingRootFolderId}`, x, D, l, Q);
        Z && t.push(Z);
      }
      const I = pe.value?.id;
      for (const _ of V.value) {
        if (_.type !== "merge_folders" || !c.has(_.id) || !I) continue;
        let x = _.params;
        try {
          x = Fe(_, V.value);
        } catch {
          continue;
        }
        if (!x.sourceFolder || !x.targetFolder) continue;
        const D = Me(x.targetFolder, I) || x.targetFolder, Q = Array.from(o.querySelectorAll("[data-peek-bm-id]")).find((Se) => Se.dataset.peekBmId === x.sourceFolder), Z = Array.from(o.querySelectorAll("[data-peek-bm-id]")).find((Se) => Se.dataset.peekBmId === D);
        if (!Q || !Z || Q === Z) continue;
        const re = ne.value === _.id, Ce = qe(`bm-merge:${x.sourceFolder}->${x.targetFolder}`, Q, Z, l, re);
        Ce && t.push(Ce);
      }
      ke.value = t;
    }
    const Ee = O(() => F.value.filter((o) => o.status === "pending" || o.status === "error").length), ct = O(() => F.value.filter((o) => o.status === "applied").length), $e = O(() => C.value?.employeeId === h.employeeId && C.value?.timelineSteps?.length ? C.value.timelineSteps : []), fe = O(() => ce.value), Ie = O(() => f.value && C.value?.cursorLabel ? C.value.cursorLabel : fe.value ? fe.value.title : "");
    function vt(o) {
      switch (o.type) {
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
    const ye = O(() => {
      const o = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map(), t = he.value;
      for (const c of V.value) {
        if (!t.has(c.id)) continue;
        let I = c.params;
        try {
          I = Fe(c, V.value);
        } catch {
          continue;
        }
        if (c.type === "rename_folder" && I.sourceFolder) {
          const _ = I.newName || "";
          _ && o.set(I.sourceFolder, { text: `→ ${_}`, kind: "rename" });
        } else if (c.type === "remove_folder" && I.sourceFolder)
          o.set(I.sourceFolder, { text: "× 待移除", kind: "remove" });
        else if (c.type === "merge_folders" && I.sourceFolder) {
          const _ = le.value.bookmarkFolders.find((x) => x.id === I.targetFolder || x.title === I.targetFolder);
          o.set(I.sourceFolder, { text: `→ 并入「${_?.title || I.targetBookmarkPath || ""}」`, kind: "merge" });
        } else if (c.type === "rename_link" && I.newName && I.bookmarkId)
          l.set(I.bookmarkId, `✎ ${I.newName}`);
        else if (c.type === "move_bookmark" && I.bookmarkId && I.targetFolder) {
          const _ = le.value.bookmarkFolders.find((x) => x.id === I.targetFolder || x.title === I.targetFolder);
          _ && l.set(I.bookmarkId, `→ ${_.title}`);
        }
      }
      return { bookmarkFolders: o, bookmarkLinks: l };
    }), xe = O(() => {
      if (!fe.value) return null;
      try {
        return Fe(fe.value, V.value);
      } catch {
        return fe.value.params;
      }
    });
    function He(o, l) {
      const t = xe.value;
      return t ? t.targetFolder === o || t.targetFolder === l || t.folderName === l || t.parentBookmarkId === o || t.sourceFolder === o || t.sourceFolder === l : !1;
    }
    function Le(o) {
      const l = xe.value;
      return l ? !!l.bookmarkId && l.bookmarkId === o : !1;
    }
    function pt() {
      const o = p.value;
      if (!o) return null;
      if (!f.value && fe.value) {
        const t = fe.value, c = xe.value || t.params;
        if (t.type === "rename_link" && c.bookmarkId) {
          const _ = Array.from(o.querySelectorAll("[data-peek-bm-item]")).find((x) => x.dataset.peekBmItem === c.bookmarkId);
          if (_) return _;
        }
        if (t.type === "move_bookmark" && c.bookmarkId) {
          const _ = Array.from(o.querySelectorAll("[data-peek-bm-item]")).find((x) => x.dataset.peekBmItem === c.bookmarkId);
          if (_) return _;
        }
        const I = t.type === "create_bookmark_folder" ? `new:${t.id}` : c.sourceFolder || c.targetFolder || c.folderName;
        if (I) {
          const _ = Array.from(o.querySelectorAll("[data-peek-bm-id]")).find((x) => x.dataset.peekBmId === I || x.dataset.peekBmFolder === I);
          if (_) return _;
        }
        if (c.folderName) {
          const _ = Array.from(o.querySelectorAll("[data-peek-bm-folder]")).find((x) => x.dataset.peekBmFolder === c.folderName);
          if (_) return _;
        }
        if (c.parentBookmarkId) {
          const _ = Array.from(o.querySelectorAll("[data-peek-bm-id]")).find((x) => x.dataset.peekBmId === c.parentBookmarkId);
          if (_) return _;
        }
        return o.querySelector('[data-peek-target="org-bookmarks"]');
      }
      const l = C.value?.cursorTarget;
      return l && l !== "org-approval" ? o.querySelector(`[data-peek-target="${l}"]`) : null;
    }
    async function Ae() {
      await Nt(), Re();
      const o = p.value;
      if (!o || !k.value && !f.value) {
        y.value.visible = !1;
        return;
      }
      const l = o.getBoundingClientRect();
      if (l.width <= 0 || l.height <= 0) return;
      if (f.value && C.value?.cursorTarget === "org-approval") {
        y.value = {
          x: Math.max(24, Math.round(l.width - 190)),
          y: 78,
          visible: !!Ie.value
        }, te.value++;
        return;
      }
      const t = pt();
      if (!t) {
        y.value = {
          x: Math.round(l.width * 0.42),
          y: Math.round(l.height * 0.36),
          visible: !!Ie.value
        };
        return;
      }
      const c = t.getBoundingClientRect(), I = Math.max(18, Math.min(l.width - 170, c.left - l.left + Math.min(c.width * 0.48, 72))), _ = Math.max(46, Math.min(l.height - 42, c.top - l.top + Math.min(c.height * 0.52, 42)));
      y.value = { x: Math.round(I), y: Math.round(_), visible: !0 }, te.value++;
    }
    ge(
      [
        pe,
        z,
        M,
        ne,
        V,
        f,
        () => C.value?.cursorTarget,
        () => C.value?.cursorLabel
      ],
      () => {
        Ae();
      },
      { immediate: !0 }
    );
    function Ne(o) {
      K.value = o.id;
      let l = o.params;
      try {
        l = Fe(o, V.value);
      } catch {
      }
      const t = k.value?.bookmarks.find((x) => x.id === l.bookmarkId), c = l.sourceFolder || l.targetFolder || l.folderName || l.parentBookmarkId || t?.parentId, I = c ? ze(c) : t?.parentId ? ze(t.parentId) : "";
      I && u.value !== I && we(I);
      const _ = le.value.bookmarkFolders;
      if (o.type === "rename_link" && t?.parentId && t.parentId !== I && t.parentId !== "0")
        z.value = t.parentId;
      else if (o.type === "move_bookmark" && l.targetFolder) {
        const x = _.find((Q) => Q.id === l.targetFolder || Q.title === l.targetFolder);
        !(!t || !t.parentId || t.parentId === I || t.parentId === "0") || x && x.parentId !== I ? z.value = x?.id || "" : z.value = "";
      } else if (o.type === "create_bookmark_folder" && l.parentBookmarkId && l.parentBookmarkId !== I && l.parentBookmarkId !== "0")
        z.value = l.parentBookmarkId;
      else if (l.sourceFolder) {
        const x = _.find((D) => D.id === l.sourceFolder);
        z.value = x && x.parentId && x.parentId !== I && x.parentId !== "0" ? x.parentId : "";
      } else
        z.value = "";
    }
    function mt(o) {
      if (["pending", "error"].includes(o.status)) {
        if (E.value === o.id) {
          E.value = "";
          return;
        }
        E.value = o.id, T.value = o.params.folderName || "";
      }
    }
    async function Je(o) {
      if (!(!N.value?.id || P.value || W.value || f.value || !["pending", "error"].includes(o.status))) {
        P.value = o.id, H.value = "", X.value = "";
        try {
          const l = E.value === o.id && o.type === "create_bookmark_folder" ? { folderName: T.value } : void 0, t = await ue(
            typeof chrome > "u" ? null : chrome.runtime,
            "apply-plan-step",
            {
              runId: N.value.id,
              stepId: o.id,
              ...l ? { patch: l } : {}
            }
          );
          L.value = t.run, E.value = "", X.value = t?.note || `已生效：${o.title}`, $("updated");
        } catch (l) {
          H.value = l instanceof Error ? l.message : "执行步骤失败。", await Ve();
        } finally {
          P.value = "";
        }
      }
    }
    async function ft(o) {
      if (!(!N.value?.id || P.value || W.value || f.value || !["pending", "error", "skipped"].includes(o.status))) {
        P.value = o.id, H.value = "";
        try {
          const l = await ue(
            typeof chrome > "u" ? null : chrome.runtime,
            "skip-plan-step",
            { runId: N.value.id, stepId: o.id }
          );
          L.value = l.run, E.value === o.id && (E.value = ""), X.value = l.note, $("updated");
        } catch (l) {
          H.value = l instanceof Error ? l.message : "更新状态失败。";
        } finally {
          P.value = "";
        }
      }
    }
    async function Te() {
      if (!N.value?.id || W.value || P.value || f.value || De.value || E.value) return;
      if (!U.value) {
        U.value = !0;
        return;
      }
      U.value = !1;
      const o = N.value.id, l = F.value.filter((c) => c.status === "pending" || c.status === "error");
      if (!l.length) return;
      W.value = !0, H.value = "", X.value = "";
      let t = 0;
      try {
        for (const c of l) {
          P.value = c.id, Ne(c);
          try {
            const I = await ue(
              typeof chrome > "u" ? null : chrome.runtime,
              "apply-plan-step",
              { runId: o, stepId: c.id }
            );
            L.value = I.run, t++;
          } catch (I) {
            H.value = `已生效 ${t} 步，第 #${c.order} 步停止：${I instanceof Error ? I.message : "失败"}`, await Ve();
            break;
          }
        }
        $("updated"), t > 0 && !H.value && (X.value = `已依次生效全部 ${t} 步，新标签页与书签已同步更新！`);
      } finally {
        P.value = "", W.value = !1;
      }
    }
    async function Ve() {
      try {
        const l = (await ue(typeof chrome > "u" ? null : chrome.runtime, "list", {})).runs.find((t) => t.id === N.value?.id);
        l && (L.value = l);
      } catch {
      }
      $("updated");
    }
    async function Qe(o) {
      if (!(!N.value || P.value || W.value || f.value)) {
        P.value = o.id, H.value = "";
        try {
          const l = await ue(
            typeof chrome > "u" ? null : chrome.runtime,
            "undo-plan-step",
            { runId: N.value.id, stepId: o.id }
          );
          L.value = l.run, X.value = l.note, $("updated");
        } catch (l) {
          H.value = l instanceof Error ? l.message : "撤销失败。", await Ve();
        } finally {
          P.value = "";
        }
      }
    }
    function Oe(o) {
      G.value && !o.composedPath().includes(G.value) && !P.value && !W.value && $("close");
    }
    function r(o) {
      o.key === "Escape" && !P.value && !W.value && $("close");
    }
    async function a() {
      if (!(typeof chrome > "u" || !chrome.storage?.local))
        try {
          const l = (await chrome.storage.local.get(be))?.[be];
          l && l.employeeId === h.employeeId && l.mode === "organizer" && (C.value = l);
        } catch {
        }
    }
    function n(o, l) {
      if (l === "local" && o[be]?.newValue) {
        const t = o[be].newValue;
        t.employeeId === h.employeeId && t.mode === "organizer" && (C.value = t);
      }
    }
    return lt(() => {
      document.addEventListener("pointerdown", Oe), document.addEventListener("keydown", r), window.addEventListener("resize", Re), a(), typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.addListener(n), J = setInterval(() => {
        h.running && !document.hidden && a();
      }, 450);
    }), nt(() => {
      document.removeEventListener("pointerdown", Oe), document.removeEventListener("keydown", r), window.removeEventListener("resize", Re), typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.removeListener(n), J && clearInterval(J);
    }), (o, l) => (s(), Ge(Tt, { to: "body" }, [
      e("section", {
        ref_key: "panelRef",
        ref: G,
        class: A(["org-modal", ee(m).class]),
        style: Be([ee(m).style, ee(q)]),
        role: "dialog",
        "aria-modal": "false",
        "aria-label": `${v.employeeName} 预览与审批`
      }, [
        e("header", {
          ref_key: "headerRef",
          ref: g,
          class: "org-head",
          onPointerdown: l[3] || (l[3] = //@ts-ignore
          (...t) => ee(R) && ee(R)(...t))
        }, [
          e("div", ya, [
            e("span", {
              class: A(["org-dot", { live: f.value }])
            }, null, 2),
            e("div", null, [
              e("strong", null, d(v.employeeName) + " · 整理窥屏与逐条审批", 1),
              N.value?.planSummary ? (s(), i("small", ga, d(N.value.planSummary), 1)) : (s(), i("small", ba, "只读生成建议：左侧实时预演整理效果，右侧每点击 1 步才真正写入那 1 步。"))
            ])
          ]),
          e("div", ha, [
            v.backendStale ? (s(), i("button", {
              key: 0,
              type: "button",
              class: "org-btn warn",
              onClick: l[0] || (l[0] = (t) => $("reloadExtension"))
            }, " 🔄 热重载扩展 ")) : b("", !0),
            e("button", {
              type: "button",
              class: "org-btn primary",
              disabled: f.value || !!P.value || W.value,
              onClick: l[1] || (l[1] = (t) => $("runNow", v.employeeId))
            }, d(f.value ? "盘点规划中…" : "↻ 重新盘点提案"), 9, _a),
            e("button", {
              type: "button",
              class: "org-btn subtle",
              disabled: !!P.value || W.value,
              "aria-label": "关闭审批窗",
              onClick: l[2] || (l[2] = (t) => $("close"))
            }, "✕", 8, wa)
          ])
        ], 544),
        e("div", $a, [
          e("div", {
            ref_key: "stageRef",
            ref: p,
            class: "org-stage"
          }, [
            e("div", Ia, [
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
              e("div", Ca, [
                e("div", Sa, [
                  e("button", {
                    type: "button",
                    role: "tab",
                    "aria-selected": M.value === "step",
                    class: A({ active: M.value === "step" }),
                    title: "悬停或执行某一步时，仅隔离展示这一步及其前置效果",
                    onClick: l[4] || (l[4] = (t) => M.value = "step")
                  }, " 跟随单步 ", 10, Fa),
                  e("button", {
                    type: "button",
                    role: "tab",
                    "aria-selected": M.value === "proposal",
                    class: A({ active: M.value === "proposal" }),
                    title: "预览全部待生效步骤叠加后的最终状态",
                    onClick: l[5] || (l[5] = (t) => M.value = "proposal")
                  }, " 全案终态 ", 10, Ma),
                  e("button", {
                    type: "button",
                    role: "tab",
                    "aria-selected": M.value === "actual",
                    class: A({ active: M.value === "actual" }),
                    title: "仅展示目前已写入 Chrome 的真实状态",
                    onClick: l[6] || (l[6] = (t) => M.value = "actual")
                  }, " 当前真实 ", 10, Ea)
                ]),
                e("span", {
                  class: "org-flow-hint",
                  "data-mode": M.value === "step" ? "step" : "flow"
                }, [
                  l[13] || (l[13] = e("i", {
                    class: "hint-dash",
                    "aria-hidden": "true"
                  }, null, -1)),
                  e("span", null, d(M.value === "actual" ? "当前已生效现状" : "虚线指向待操作目标"), 1)
                ], 8, xa)
              ])
            ]),
            e("div", {
              class: "stage-scroll",
              onScroll: l[9] || (l[9] = (t) => {
                Ae();
              })
            }, [
              (s(!0), i(j, null, Y(le.value.warnings, (t) => (s(), i("p", {
                key: t,
                class: "step-toast err"
              }, d(t), 1))), 128)),
              k.value ? (s(), i("div", za, [
                e("div", Pa, [
                  (s(!0), i(j, null, Y(me.value, (t) => (s(), i("button", {
                    key: t.id,
                    type: "button",
                    class: A(["part-tab", { active: pe.value?.id === t.id, isNew: t.badge === "new", isApplied: t.badge === "applied" }]),
                    "data-peek-bm-folder": t.title,
                    "data-peek-bm-id": t.id,
                    onClick: (c) => we(t.id)
                  }, [
                    e("span", null, d(t.title), 1),
                    t.badge === "new" ? (s(), i("em", Aa, "+待建")) : t.badge === "applied" ? (s(), i("em", Na, "✓已生效")) : b("", !0)
                  ], 10, Ra))), 128))
                ]),
                pe.value ? (s(), i("div", Ta, [
                  e("div", {
                    ref_key: "gridWrapRef",
                    ref: B,
                    class: "grid-stage-wrap"
                  }, [
                    se.value.length || _e.value.length ? (s(), i("div", Va, [
                      (s(!0), i(j, null, Y(se.value, (t) => (s(), i("div", {
                        key: t.id,
                        class: A(["launcher-folder size-small", [
                          t.badge ? `peek-${t.badge}` : "",
                          He(t.id, t.title) ? "peek-focus" : "",
                          z.value === t.id ? "is-open" : ""
                        ]]),
                        "data-peek-bm-folder": t.title,
                        "data-peek-bm-id": t.id,
                        title: `${t.path || t.title}（点击在下方展开文件夹）`,
                        role: "button",
                        tabindex: "0",
                        onClick: (c) => Pe(t.id),
                        onKeydown: Pt(je((c) => Pe(t.id), ["prevent"]), ["enter"])
                      }, [
                        ve(Ze, {
                          folder: Ke(t),
                          size: "small"
                        }, {
                          default: Xe(() => [
                            ye.value.bookmarkFolders.get(t.id) ? (s(), i("span", {
                              key: 0,
                              class: A(["peek-corner-badge", ye.value.bookmarkFolders.get(t.id).kind])
                            }, d(ye.value.bookmarkFolders.get(t.id).text), 3)) : t.badge ? (s(), i("span", {
                              key: 1,
                              class: A(["peek-corner-badge", t.badge])
                            }, d(t.badge === "applied" ? "✓已建" : "+待建"), 3)) : b("", !0)
                          ]),
                          _: 2
                        }, 1032, ["folder"])
                      ], 42, Oa))), 128)),
                      (s(!0), i(j, null, Y(_e.value, (t) => (s(), i("a", {
                        href: ee(Rt)(t.url) || void 0,
                        target: "_blank",
                        rel: "noreferrer",
                        key: t.id,
                        class: A(["launcher-link", [
                          t.pendingTargetFolder ? "peek-moving-out" : t.badge ? `peek-${t.badge}` : "",
                          Le(t.id) ? "peek-focus" : ""
                        ]]),
                        "data-peek-bm-item": t.id,
                        title: t.pendingTargetFolder ? `${t.title} → 待移入「${t.pendingTargetFolder}」
${t.url}` : `${t.title}
${t.url}`
                      }, [
                        ve(Ze, { link: t }, {
                          default: Xe(() => [
                            ye.value.bookmarkLinks.get(t.id) ? (s(), i("span", Ga, d(ye.value.bookmarkLinks.get(t.id)), 1)) : t.pendingTargetFolder ? (s(), i("span", ja, " → " + d(t.pendingTargetFolder), 1)) : t.badge ? (s(), i("span", {
                              key: 2,
                              class: A(["peek-corner-badge", t.badge])
                            }, d(t.badge === "applied" ? "✓" : "移入"), 3)) : b("", !0)
                          ]),
                          _: 2
                        }, 1032, ["link"])
                      ], 10, Ua))), 128))
                    ])) : (s(), i("p", Da, " 该书签栏板块下暂无目录或书签。 ")),
                    ke.value.length ? (s(), i("svg", Ka, [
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
                      (s(!0), i(j, null, Y(ke.value, (t) => (s(), i("g", {
                        key: t.id,
                        class: A({ focused: t.focused })
                      }, [
                        e("path", {
                          d: t.path,
                          class: "org-flow-halo"
                        }, null, 8, Wa),
                        e("path", {
                          d: t.path,
                          class: "org-flow-path",
                          "marker-end": t.focused ? "url(#org-bm-flow-arrow-focus)" : "url(#org-bm-flow-arrow)"
                        }, null, 8, qa),
                        e("circle", {
                          cx: t.sx,
                          cy: t.sy,
                          r: "2.8",
                          class: "org-flow-dot"
                        }, null, 8, Ha)
                      ], 2))), 128))
                    ])) : b("", !0)
                  ], 512),
                  ie.value ? (s(), i("section", Ja, [
                    e("header", Qa, [
                      e("div", Ya, [
                        ie.value.parentId && ie.value.parentId !== pe.value.id && ie.value.parentId !== "0" ? (s(), i("button", {
                          key: 0,
                          type: "button",
                          class: "org-folder-icon-btn back",
                          title: "返回上一级文件夹",
                          onClick: ut
                        }, " ‹ ")) : b("", !0),
                        e("h3", null, d(ie.value.title), 1),
                        ie.value.badge === "new" ? (s(), i("span", Xa, "+待建")) : ie.value.badge === "applied" ? (s(), i("span", Za, "✓已建")) : b("", !0)
                      ]),
                      e("div", el, [
                        l[19] || (l[19] = e("span", {
                          class: "org-folder-icon-btn plus",
                          "aria-hidden": "true"
                        }, "+", -1)),
                        e("button", {
                          type: "button",
                          class: "org-folder-icon-btn close",
                          title: "关闭文件夹",
                          "aria-label": "关闭文件夹",
                          onClick: l[8] || (l[8] = (t) => z.value = "")
                        }, " × ")
                      ])
                    ]),
                    e("div", tl, [
                      We.value.length || ie.value.items.length ? (s(), i("div", ol, [
                        (s(!0), i(j, null, Y(We.value, (t) => (s(), i("div", {
                          key: t.id,
                          class: A(["launcher-folder size-small", [t.badge ? `peek-${t.badge}` : "", He(t.id, t.title) ? "peek-focus" : ""]]),
                          "data-peek-bm-folder": t.title,
                          "data-peek-bm-id": t.id,
                          role: "button",
                          tabindex: "0",
                          onClick: (c) => z.value = t.id,
                          onKeydown: Pt(je((c) => z.value = t.id, ["prevent"]), ["enter"])
                        }, [
                          ve(Ze, {
                            folder: Ke(t),
                            size: "small"
                          }, {
                            default: Xe(() => [
                              t.badge ? (s(), i("span", {
                                key: 0,
                                class: A(["peek-corner-badge", t.badge])
                              }, d(t.badge === "applied" ? "✓已建" : "+待建"), 3)) : b("", !0)
                            ]),
                            _: 2
                          }, 1032, ["folder"])
                        ], 42, al))), 128)),
                        (s(!0), i(j, null, Y(ie.value.items, (t) => (s(), i("a", {
                          href: ee(Rt)(t.url) || void 0,
                          target: "_blank",
                          rel: "noreferrer",
                          key: t.id,
                          class: A(["launcher-link", [t.badge ? `peek-${t.badge}` : "", Le(t.id) ? "peek-focus" : ""]]),
                          "data-peek-bm-item": t.id,
                          title: `${t.title}
${t.url}`
                        }, [
                          ve(Ze, { link: t }, {
                            default: Xe(() => [
                              ye.value.bookmarkLinks.get(t.id) ? (s(), i("span", nl, d(ye.value.bookmarkLinks.get(t.id)), 1)) : t.badge ? (s(), i("span", {
                                key: 1,
                                class: A(["peek-corner-badge", t.badge])
                              }, d(t.badge === "applied" ? "✓" : "移入"), 3)) : b("", !0)
                            ]),
                            _: 2
                          }, 1032, ["link"])
                        ], 10, ll))), 128))
                      ])) : (s(), i("p", sl, "暂无书签，审批移入后将在此处显示"))
                    ])
                  ])) : b("", !0)
                ])) : b("", !0)
              ])) : (s(), i("div", La, [
                l[15] || (l[15] = e("div", { class: "empty-icon" }, "🧭", -1)),
                l[16] || (l[16] = e("h4", null, "准备就绪 · 点击右上角开始盘点", -1)),
                l[17] || (l[17] = e("p", null, "专员会只读读取你的浏览器书签树，并在右侧生成类似 Todoist 的待审批列表。", -1)),
                e("button", {
                  type: "button",
                  class: "org-btn primary",
                  disabled: f.value,
                  onClick: l[7] || (l[7] = (t) => $("runNow", v.employeeId))
                }, d(f.value ? "盘点中…" : "▶ 开始生成整理提案"), 9, Ba)
              ]))
            ], 32),
            y.value.visible && Ie.value ? (s(), i("div", {
              key: 0,
              class: "peek-cursor",
              style: Be({ transform: `translate3d(${y.value.x}px, ${y.value.y}px, 0)` })
            }, [
              (s(), i("span", {
                key: te.value,
                class: "peek-cursor-ripple"
              })),
              l[20] || (l[20] = e("svg", {
                class: "peek-cursor-arrow",
                viewBox: "0 0 24 24",
                "aria-hidden": "true"
              }, [
                e("path", {
                  d: "M4.5 3.5l14.5 7.2-6.2 1.8-3.1 5.9L4.5 3.5z",
                  fill: "var(--window-focus-color, #0ea5e9)",
                  stroke: "#ffffff",
                  "stroke-width": "1.6",
                  "stroke-linejoin": "round"
                })
              ], -1)),
              e("span", il, d(Ie.value), 1)
            ], 4)) : b("", !0)
          ], 512),
          e("aside", rl, [
            e("div", dl, [
              e("div", null, [
                l[21] || (l[21] = e("strong", null, "整理待办清单", -1)),
                e("small", null, "点击圆圈才生效 · 待批 " + d(Ee.value) + " · 已生效 " + d(ct.value), 1)
              ]),
              Ee.value > 0 && !f.value ? (s(), i("button", {
                key: 0,
                type: "button",
                class: "apply-all-btn",
                disabled: W.value || !!P.value || De.value || !!E.value,
                onClick: Te
              }, d(W.value ? "执行中…" : `全部生效 (${Ee.value})`), 9, ul)) : b("", !0)
            ]),
            U.value ? (s(), i("div", cl, [
              e("span", null, "将按顺序执行剩余 " + d(Ee.value) + " 步（已跳过项不执行）。", 1),
              e("div", vl, [
                e("button", {
                  type: "button",
                  class: "org-btn primary",
                  onClick: Te
                }, "确认全部生效"),
                e("button", {
                  type: "button",
                  class: "org-btn subtle",
                  onClick: l[10] || (l[10] = (t) => U.value = !1)
                }, "取消")
              ])
            ])) : b("", !0),
            v.generationError ? (s(), i("p", pl, "提案生成失败：" + d(v.generationError), 1)) : b("", !0),
            X.value ? (s(), i("p", ml, d(X.value), 1)) : b("", !0),
            H.value ? (s(), i("p", fl, d(H.value), 1)) : b("", !0),
            f.value && $e.value.length ? (s(), i("div", kl, [
              (s(!0), i(j, null, Y($e.value, (t, c) => (s(), i("div", {
                key: c,
                class: "live-step-row"
              }, [
                l[22] || (l[22] = e("span", { class: "live-dot" }, null, -1)),
                e("span", null, d(t), 1)
              ]))), 128))
            ])) : b("", !0),
            F.value.length ? (s(), i("div", yl, [
              (s(!0), i(j, null, Y(V.value, (t) => (s(), i("article", {
                key: t.id,
                class: A(["todo-item", [t.status, { active: K.value === t.id }]]),
                onMouseenter: (c) => Ne(t),
                onMouseleave: l[12] || (l[12] = (c) => K.value = void 0)
              }, [
                e("button", {
                  type: "button",
                  class: "todo-check",
                  disabled: !!P.value || W.value || f.value || !["pending", "error"].includes(t.status),
                  title: t.status === "applied" ? "已写入生效" : "点击立即生效这一步",
                  onClick: (c) => Je(t)
                }, [
                  P.value === t.id ? (s(), i("span", hl, "…")) : t.status === "applied" ? (s(), i("span", _l, "✓")) : b("", !0)
                ], 8, bl),
                e("div", {
                  class: "todo-main",
                  onClick: (c) => Ne(t)
                }, [
                  e("div", $l, [
                    e("span", Il, "#" + d(t.order), 1),
                    e("span", {
                      class: A(["type-tag", t.type])
                    }, d(vt(t)), 3),
                    t.status === "applied" ? (s(), i("span", Cl, "✓ 已生效")) : t.status === "skipped" ? (s(), i("span", Sl, "已跳过")) : t.status === "undone" ? (s(), i("span", Fl, "已撤销")) : t.status === "applying" || t.status === "undoing" ? (s(), i("span", Ml, "未完成")) : b("", !0)
                  ]),
                  e("div", El, d(t.title), 1),
                  t.dependsOn?.length ? (s(), i("p", xl, " 前置步骤：" + d(t.dependsOn.map((c) => `#${F.value.find((I) => I.id === c)?.order || "?"}`).join("、")), 1)) : b("", !0),
                  t.reason ? (s(), i("p", Ll, d(t.reason), 1)) : b("", !0),
                  t.errorMessage && !H.value.includes(t.errorMessage) ? (s(), i("p", Bl, d(t.errorMessage), 1)) : b("", !0),
                  E.value === t.id ? (s(), i("div", zl, [
                    oe(e("input", {
                      "onUpdate:modelValue": l[11] || (l[11] = (c) => T.value = c),
                      type: "text",
                      maxlength: "40",
                      placeholder: "修改名称"
                    }, null, 512), [
                      [
                        de,
                        T.value,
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
                      disabled: !!P.value || W.value || f.value,
                      onClick: (c) => Qe(t)
                    }, " ↶ 撤销此步 ", 8, Rl)) : ["pending", "error", "skipped"].includes(t.status) ? (s(), i(j, { key: 1 }, [
                      e("button", {
                        type: "button",
                        class: "op-btn apply",
                        disabled: !!P.value || W.value || f.value || t.status === "skipped",
                        onClick: (c) => Je(t)
                      }, d(P.value === t.id ? "写入中…" : "点击生效"), 9, Al),
                      t.status !== "skipped" && t.type === "create_bookmark_folder" ? (s(), i("button", {
                        key: 0,
                        type: "button",
                        class: "op-btn",
                        disabled: !!P.value || W.value || f.value,
                        onClick: (c) => mt(t)
                      }, d(E.value === t.id ? "完成编辑" : "改名"), 9, Nl)) : b("", !0),
                      e("button", {
                        type: "button",
                        class: "op-btn subtle",
                        disabled: !!P.value || W.value || f.value,
                        onClick: (c) => ft(t)
                      }, d(t.status === "skipped" ? "恢复" : "跳过"), 9, Tl)
                    ], 64)) : b("", !0)
                  ])
                ], 8, wl)
              ], 42, gl))), 128))
            ])) : f.value ? b("", !0) : (s(), i("div", Vl, [...l[23] || (l[23] = [
              e("p", null, "暂无待审批建议", -1),
              e("small", null, "点右上角「↻ 重新盘点提案」生成整理步骤，或调整专员提示词后重试。", -1)
            ])]))
          ])
        ])
      ], 14, ka)
    ]));
  }
}), Ul = /* @__PURE__ */ it(Ol, [["__scopeId", "data-v-e5c2db1c"]]), Gl = ["aria-label"], jl = { class: "sf-head-left" }, Dl = { class: "sf-body" }, Kl = { class: "sf-search-card" }, Wl = { class: "sf-search-foot" }, ql = { class: "sf-examples" }, Hl = ["onClick"], Jl = ["disabled"], Ql = {
  key: 0,
  class: "sf-error",
  role: "alert"
}, Yl = {
  key: 1,
  class: "sf-history-strip"
}, Xl = ["onClick"], Zl = {
  key: 2,
  class: "sf-results"
}, en = { class: "sf-summary-bar" }, tn = {
  key: 0,
  class: "sf-section"
}, on = { class: "sf-grid" }, an = { class: "sf-card-top" }, ln = ["src"], nn = { class: "sf-card-title" }, sn = { class: "sf-reason" }, rn = { class: "sf-card-actions" }, dn = { class: "sf-url" }, un = ["href"], cn = {
  key: 1,
  class: "sf-section"
}, vn = { class: "sf-grid" }, pn = { class: "sf-card-top" }, mn = ["src"], fn = { class: "sf-card-title" }, kn = { class: "sf-reason" }, yn = { class: "sf-card-actions" }, gn = ["disabled", "onClick"], bn = ["href"], hn = {
  key: 3,
  class: "sf-empty"
}, _n = /* @__PURE__ */ at({
  __name: "SiteFinderModal",
  props: {
    employeeId: {},
    employeeName: {},
    recentRuns: {}
  },
  emits: ["close", "updated"],
  setup(v, { emit: w }) {
    const m = st({ role: "modal", active: !0, radius: 18 }), h = v, $ = w, { panelRef: C, headerRef: L, initialStyle: N, onHeaderPointerDown: M } = Vt({
      windowId: "site-finder-modal",
      managed: !1,
      defaultWidth: 860,
      defaultHeight: 620,
      minWidth: 360,
      minHeight: 320
    }), U = S(""), G = S(!1), g = S(""), q = S({}), R = S(null), p = S(""), B = O(
      () => h.recentRuns.filter((E) => E.employeeId === h.employeeId && E.kind === "site-finder" && E.siteFinderResult).slice(0, 8)
    );
    ge(
      B,
      (E) => {
        !R.value && E[0]?.siteFinderResult && (R.value = E[0].siteFinderResult, p.value = E[0].engine, !U.value && E[0].siteFinderQuery && (U.value = E[0].siteFinderQuery));
      },
      { immediate: !0 }
    );
    const u = [
      "之前存过一个免费生成 SVG 波浪背景的英文网站",
      "书签里有个看开源论文和 AI 模型排行榜的站",
      "书签里有个租算力或者跑机器人仿真的控制台"
    ];
    async function z(E) {
      const T = (E ?? U.value).trim();
      if (!(!T || G.value)) {
        E && (U.value = E), G.value = !0, g.value = "";
        try {
          const y = await ue(
            typeof chrome > "u" ? null : chrome.runtime,
            "run-site-finder",
            { employeeId: h.employeeId, query: T }
          );
          y?.record?.siteFinderResult && (R.value = y.record.siteFinderResult, p.value = y.record.engine), $("updated");
        } catch (y) {
          g.value = y instanceof Error ? y.message : "找站执行失败，请稍后重试。";
        } finally {
          G.value = !1;
        }
      }
    }
    async function K(E, T) {
      try {
        const y = await eo({ url: T, title: E });
        if (!y.ok) {
          g.value = y.error || "保存到书签失败。";
          return;
        }
        q.value = { ...q.value, [T]: !0 };
      } catch {
        g.value = "保存到书签失败。";
      }
    }
    function P(E) {
      try {
        const T = new URL(E).hostname;
        return typeof chrome < "u" && chrome.runtime?.getURL ? chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(E)}&size=32`) : `https://www.google.com/s2/favicons?domain=${encodeURIComponent(T)}&sz=32`;
      } catch {
        return "";
      }
    }
    function W(E) {
      E.siteFinderResult && (R.value = E.siteFinderResult, p.value = E.engine, E.siteFinderQuery && (U.value = E.siteFinderQuery));
    }
    function X(E) {
      E.key === "Escape" && !G.value && $("close");
    }
    function H(E) {
      C.value && !E.composedPath().includes(C.value) && !G.value && $("close");
    }
    return lt(() => {
      document.addEventListener("keydown", X), document.addEventListener("pointerdown", H);
    }), nt(() => {
      document.removeEventListener("keydown", X), document.removeEventListener("pointerdown", H);
    }), (E, T) => (s(), Ge(Tt, { to: "body" }, [
      e("section", {
        ref_key: "panelRef",
        ref: C,
        class: A(["sf-modal", ee(m).class]),
        style: Be([ee(m).style, ee(N)]),
        role: "dialog",
        "aria-modal": "false",
        "aria-label": `${v.employeeName} · 记忆找站`
      }, [
        e("header", {
          ref_key: "headerRef",
          ref: L,
          class: "sf-head",
          onPointerdown: T[1] || (T[1] = //@ts-ignore
          (...y) => ee(M) && ee(M)(...y))
        }, [
          e("div", jl, [
            T[6] || (T[6] = e("span", { class: "sf-badge" }, "🔍", -1)),
            e("div", null, [
              e("strong", null, d(v.employeeName), 1),
              T[5] || (T[5] = e("small", null, "先用本地多路关键词初筛，再由大模型推理找回收藏或推荐入口", -1))
            ])
          ]),
          e("button", {
            type: "button",
            class: "sf-close",
            "aria-label": "关闭找站窗口",
            onClick: T[0] || (T[0] = (y) => $("close"))
          }, "✕")
        ], 544),
        e("div", Dl, [
          e("div", Kl, [
            oe(e("textarea", {
              "onUpdate:modelValue": T[2] || (T[2] = (y) => U.value = y),
              rows: "2",
              placeholder: "描述你隐约记得的网站特征，例如：用途、英文关键词、颜色风格、之前大概存放在哪个分区或书签里…",
              onKeydown: T[3] || (T[3] = (y) => ee(Zt)(y, () => z(), { requireCtrlOrMeta: !0 }))
            }, null, 544), [
              [de, U.value]
            ]),
            e("div", Wl, [
              e("div", ql, [
                (s(), i(j, null, Y(u, (y) => e("button", {
                  key: y,
                  type: "button",
                  onClick: (te) => z(y)
                }, d(y), 9, Hl)), 64))
              ]),
              e("button", {
                type: "button",
                class: "sf-submit",
                disabled: !U.value.trim() || G.value,
                onClick: T[4] || (T[4] = (y) => z())
              }, d(G.value ? "正在回忆检索…" : "🔍 帮我找回"), 9, Jl)
            ])
          ]),
          g.value ? (s(), i("p", Ql, d(g.value), 1)) : b("", !0),
          B.value.length ? (s(), i("div", Yl, [
            T[7] || (T[7] = e("span", null, "最近找站：", -1)),
            (s(!0), i(j, null, Y(B.value, (y) => (s(), i("button", {
              key: y.id,
              type: "button",
              class: A({ active: R.value?.query === y.siteFinderQuery }),
              onClick: (te) => W(y)
            }, d(y.siteFinderQuery), 11, Xl))), 128))
          ])) : b("", !0),
          R.value ? (s(), i("div", Zl, [
            e("div", en, [
              e("p", null, d(R.value.summary), 1),
              e("small", null, [
                ot(" 扫描 " + d(R.value.searchedCount) + " 项 · 初筛 " + d(R.value.shortlistCount) + " 条 ", 1),
                p.value ? (s(), i(j, { key: 0 }, [
                  ot(" · " + d(p.value === "heuristic" ? "本地规则" : p.value), 1)
                ], 64)) : b("", !0)
              ])
            ]),
            R.value.matches.length ? (s(), i("section", tn, [
              T[8] || (T[8] = e("h4", null, "✨ 从你的书签与桌面分类中找回", -1)),
              e("div", on, [
                (s(!0), i(j, null, Y(R.value.matches, (y) => (s(), i("article", {
                  key: y.id,
                  class: "sf-card match"
                }, [
                  e("div", an, [
                    P(y.url) ? (s(), i("img", {
                      key: 0,
                      src: P(y.url),
                      alt: "",
                      class: "sf-fav"
                    }, null, 8, ln)) : b("", !0),
                    e("div", nn, [
                      e("strong", null, d(y.title), 1),
                      e("small", null, d(y.location), 1)
                    ]),
                    e("span", {
                      class: A(["sf-conf", y.confidence])
                    }, d(y.confidence === "high" ? "高匹配" : "可能相关"), 3)
                  ]),
                  e("p", sn, d(y.reason), 1),
                  e("div", rn, [
                    e("span", dn, d(y.url), 1),
                    e("a", {
                      href: y.url,
                      target: "_blank",
                      rel: "noopener noreferrer",
                      class: "sf-open-btn"
                    }, "打开 ↗", 8, un)
                  ])
                ]))), 128))
              ])
            ])) : b("", !0),
            R.value.recommendations.length ? (s(), i("section", cn, [
              e("h4", null, "🧭 " + d(R.value.matches.length ? "补充推荐相关入口" : "未在收藏中精确命中 · 为你推荐以下网站入口"), 1),
              e("div", vn, [
                (s(!0), i(j, null, Y(R.value.recommendations, (y) => (s(), i("article", {
                  key: y.url,
                  class: "sf-card rec"
                }, [
                  e("div", pn, [
                    P(y.url) ? (s(), i("img", {
                      key: 0,
                      src: P(y.url),
                      alt: "",
                      class: "sf-fav"
                    }, null, 8, mn)) : b("", !0),
                    e("div", fn, [
                      e("strong", null, d(y.title), 1),
                      e("small", null, d(y.description || y.url), 1)
                    ])
                  ]),
                  e("p", kn, d(y.reason), 1),
                  e("div", yn, [
                    e("button", {
                      type: "button",
                      class: "sf-save-btn",
                      disabled: !!q.value[y.url],
                      onClick: (te) => K(y.title, y.url)
                    }, d(q.value[y.url] ? "✓ 已收书签" : "+ 收进书签"), 9, gn),
                    e("a", {
                      href: y.url,
                      target: "_blank",
                      rel: "noopener noreferrer",
                      class: "sf-open-btn"
                    }, "打开 ↗", 8, bn)
                  ])
                ]))), 128))
              ])
            ])) : b("", !0)
          ])) : G.value ? b("", !0) : (s(), i("div", hn, [...T[9] || (T[9] = [
            e("p", null, "输入一段零碎印象（例如「记得以前存过一个做在线画图或者图标的网站」），专员会自动帮你翻找全部浏览器书签。", -1)
          ])]))
        ])
      ], 14, Gl)
    ]));
  }
}), wn = /* @__PURE__ */ it(_n, [["__scopeId", "data-v-7435a8fd"]]), $n = {
  class: "emp-shell",
  "aria-label": "数字员工工作台"
}, In = { class: "emp-header" }, Cn = { class: "emp-title-group" }, Sn = { class: "emp-stats-pill" }, Fn = ["role", "title"], Mn = { class: "emp-head-toast-text" }, En = { class: "emp-head-actions" }, xn = { class: "emp-body" }, Ln = { class: "emp-main" }, Bn = {
  key: 0,
  class: "emp-banner stale",
  role: "alert"
}, zn = {
  key: 1,
  class: "emp-empty"
}, Pn = {
  key: 2,
  class: "emp-empty"
}, Rn = {
  key: 3,
  class: "emp-grid"
}, An = ["onClick"], Nn = { class: "emp-card-top" }, Tn = { class: "emp-card-name-wrap" }, Vn = ["title"], On = { class: "emp-card-role" }, Un = ["aria-checked", "aria-label", "title", "disabled", "onClick"], Gn = { class: "emp-card-desc" }, jn = { class: "emp-card-chips" }, Dn = { class: "emp-chip sky" }, Kn = ["title"], Wn = { class: "emp-chip neutral" }, qn = ["title"], Hn = { class: "emp-card-stat" }, Jn = { key: 0 }, Qn = { key: 1 }, Yn = { key: 2 }, Xn = { class: "emp-card-btns" }, Zn = ["onClick"], es = ["disabled", "title", "onClick"], ts = ["title", "onClick"], os = ["onClick"], as = ["onClick"], ls = { class: "emp-drawer-head" }, ns = { class: "emp-drawer-title-wrap" }, ss = {
  class: "emp-drawer-tabs",
  role: "tablist"
}, is = { class: "emp-drawer-body" }, rs = { class: "emp-field" }, ds = { class: "emp-field" }, us = { class: "emp-field" }, cs = { class: "emp-row-2" }, vs = { class: "emp-field" }, ps = { class: "emp-field" }, ms = {
  key: 0,
  class: "emp-field"
}, fs = { class: "emp-label-inline" }, ks = ["disabled"], ys = { class: "emp-field" }, gs = { class: "emp-label-inline" }, bs = ["disabled"], hs = ["value", "placeholder"], _s = {
  key: 0,
  class: "emp-field"
}, ws = {
  key: 1,
  class: "emp-field"
}, $s = { class: "emp-row-3" }, Is = { class: "emp-field" }, Cs = { class: "emp-field" }, Ss = {
  key: 0,
  class: "emp-field"
}, Fs = { class: "emp-check-row" }, Ms = { class: "emp-field" }, Es = { class: "emp-label-inline" }, xs = { class: "emp-field" }, Ls = { class: "emp-field" }, Bs = { class: "emp-check-row" }, zs = { class: "emp-check-row" }, Ps = { class: "emp-field" }, Rs = { class: "emp-skill-list" }, As = ["checked", "onChange"], Ns = { class: "emp-field" }, Ts = { class: "emp-field" }, Vs = { class: "emp-field" }, Os = { class: "emp-logs-head" }, Us = { key: 0 }, Gs = { key: 1 }, js = {
  key: 0,
  class: "emp-sub-empty"
}, Ds = {
  key: 1,
  class: "emp-run-list"
}, Ks = { class: "emp-run-top" }, Ws = { class: "emp-run-cat" }, qs = { class: "emp-run-time" }, Hs = ["title"], Js = { class: "emp-run-reason" }, Qs = {
  key: 0,
  class: "emp-run-trace"
}, Ys = { class: "emp-run-foot" }, Xs = { class: "emp-run-links" }, Zs = ["onClick"], ei = ["href"], ti = { class: "emp-drawer-foot" }, oi = { class: "emp-drawer-foot-right" }, ai = ["disabled"], li = /* @__PURE__ */ at({
  __name: "EmployeesPanel",
  props: {
    active: { type: Boolean }
  },
  emits: ["openLibrary"],
  setup(v, { emit: w }) {
    const m = v, h = w, $ = st({ role: "drawer", active: !0, radius: 0 }), C = S([]), L = S([]), N = S(!0), M = S(""), U = S(!1), G = S(""), g = S(""), q = S(!1), R = S(null), p = S(!1), B = S("runtime"), u = S(null), z = S(""), K = S(""), P = S([]), W = S(!1), X = S(null), H = S([]), E = S([]), T = S(""), y = S(!1), te = S(!1), J = S({ open: !1, mode: "live" }), f = S(""), k = S({ open: !1, employeeId: "", employeeName: "" }), F = S({ open: !1, employeeId: "", employeeName: "" });
    function V(r) {
      F.value = { open: !0, employeeId: r.id, employeeName: r.name };
    }
    const ne = O(() => {
      if (!k.value.open || !k.value.employeeId) return null;
      if (k.value.runId) {
        const r = L.value.find((a) => a.id === k.value.runId);
        if (r) return r;
      }
      return L.value.find((r) => r.employeeId === k.value.employeeId && r.kind === "organizer") || null;
    });
    function ce(r, a) {
      k.value.employeeId !== r.id && (f.value = ""), k.value = {
        open: !0,
        employeeId: r.id,
        employeeName: r.name,
        runId: a
      };
    }
    function he(r) {
      if (r.source.kind === "workspace-organizer") {
        ce(r);
        return;
      }
      J.value = {
        open: !0,
        mode: "live",
        employeeId: r.id,
        employeeName: r.name
      };
    }
    function rt(r, a) {
      if (r.kind === "organizer") {
        ce({ id: r.employeeId, name: a || "整理专员" }, r.id);
        return;
      }
      J.value = {
        open: !0,
        mode: "replay",
        employeeId: r.employeeId,
        employeeName: a,
        replayFrames: r.peekFrames || []
      };
    }
    const le = O(() => ht()), dt = O(() => C.value.filter((r) => r.enabled).length), De = O(
      () => L.value.filter((r) => r.status !== "error" && ht(r.createdAt) === le.value).length
    );
    function me(r) {
      return L.value.filter((a) => a.employeeId === r);
    }
    function pe(r) {
      let a = 0, n = 0;
      const o = le.value;
      for (const l of L.value)
        l.employeeId !== r || ht(l.createdAt) !== o || (l.status === "analyzed" ? a++ : (l.status === "skipped-gate" || l.status === "skipped-no-sub") && n++);
      return { analyzed: a, skipped: n };
    }
    async function se() {
      N.value = !0, g.value = "";
      try {
        const r = await ue(
          typeof chrome > "u" ? null : chrome.runtime,
          "list"
        );
        C.value = Array.isArray(r?.employees) ? r.employees : [], L.value = Array.isArray(r?.runs) ? r.runs : [], q.value = typeof chrome < "u" && r?.workerStamp !== ao;
      } catch (r) {
        g.value = r instanceof Error ? r.message : "读取数字员工失败。";
      } finally {
        N.value = !1;
      }
    }
    function Me() {
      typeof chrome < "u" && chrome.runtime?.reload && chrome.runtime.reload();
    }
    async function ze() {
      if (!W.value) {
        W.value = !0;
        try {
          const r = await Wt.getCreatedFolders();
          P.value = (r || []).map((a) => ({
            id: String(a.id),
            title: String(a.title || "未命名收藏夹"),
            count: Number(a.media_count || 0)
          }));
        } catch {
          P.value = [];
        } finally {
          W.value = !1;
        }
      }
    }
    async function _e(r = !1) {
      if (!y.value) {
        y.value = !0;
        try {
          const [a, n, o] = await Promise.all([
            qt().catch(() => null),
            Qt().catch(() => null),
            Yt().catch(() => null)
          ]);
          X.value = a, T.value = n?.piModel || "";
          const l = /* @__PURE__ */ new Set();
          if (a?.model && l.add(a.model), Array.isArray(a?.models))
            for (const c of a.models) c && l.add(c);
          if (a?.presetId) {
            const c = Ht(a.presetId);
            c.defaultModel && l.add(c.defaultModel);
          }
          if (a?.configured && (r || l.size <= 1))
            try {
              const c = await Jt(a);
              for (const I of c) I && l.add(I);
            } catch {
            }
          H.value = Array.from(l);
          const t = !!(o?.piAvailable || o?.agents?.some((c) => c.id === "pi" && c.installed));
          o?.ok && t ? E.value = await Xt().catch(() => []) : E.value = [];
        } finally {
          y.value = !1;
        }
      }
    }
    const Ke = O(() => X.value?.label || "API 模型服务"), ie = O(() => {
      if (!u.value) return [];
      if (u.value.runtime.analyzer === "native-pi") {
        const r = [], a = /* @__PURE__ */ new Set();
        for (const n of E.value) {
          const o = n.provider && !n.id.includes("/") ? `${n.provider}/${n.id}` : n.id;
          if (!o || a.has(o)) continue;
          a.add(o);
          const l = n.model || (o.includes("/") ? o.split("/").slice(1).join("/") : o);
          r.push({ value: o, label: n.provider ? `${n.provider} · ${l}` : l });
        }
        return r;
      }
      return H.value.map((r) => ({ value: r, label: r }));
    }), We = O(() => u.value ? u.value.runtime.analyzer === "native-pi" ? T.value || "本机 Pi 默认" : X.value?.model || "全局 API 默认" : "全局默认"), we = O(() => u.value ? tt(u.value.runtime) : ""), Pe = O(
      () => te.value || !!we.value && !ie.value.some((r) => r.value === we.value)
    ), ut = O(() => Pe.value ? "__custom__" : we.value);
    function ke(r) {
      u.value && (u.value.runtime.model = r, u.value.runtime.piModel = u.value.runtime.analyzer === "native-pi" ? r : "");
    }
    function qe() {
      te.value = !1, ke("");
    }
    function Re(r) {
      const a = String(r);
      if (a === "__custom__") {
        te.value = !0;
        return;
      }
      te.value = !1, ke(a);
    }
    function Ee(r) {
      ke(r.target.value);
    }
    function ct(r) {
      const a = tt(r.runtime), n = a ? a.includes("/") ? a.split("/").slice(1).join("/") : a : "", o = r.runtime.analyzer === "native-pi" ? "本机 Pi" : X.value?.label || "API 模型";
      return n ? `${o} · ${n}` : o;
    }
    function $e(r, a = "runtime") {
      const n = JSON.parse(JSON.stringify(r));
      n.runtime.model = tt(n.runtime), u.value = n, te.value = !1, z.value = r.decisionGate.categories.join(", "), K.value = r.decisionGate.skipCategories.join(", "), B.value = a, p.value = !0, P.value.length || ze(), !H.value.length && !E.value.length && _e(!1);
    }
    function fe() {
      const r = Ut();
      r.id = `emp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, r.name = `数字员工 #${C.value.length + 1}`, $e(r, "runtime");
    }
    function Ie() {
      p.value = !1, u.value = null;
    }
    function vt(r) {
      if (!u.value) return;
      const a = u.value.skills.indexOf(r);
      a >= 0 ? u.value.skills.splice(a, 1) : u.value.skills.push(r);
    }
    function ye(r) {
      if (!u.value) return;
      r !== void 0 && (u.value.source.folderId = String(r));
      const a = P.value.find((n) => n.id === u.value?.source.folderId);
      a && (u.value.source.folderTitle = a.title);
    }
    async function xe() {
      if (!(!u.value || U.value)) {
        U.value = !0, g.value = "", G.value = "";
        try {
          const r = z.value.split(/[,，\n]+/).map((l) => l.trim()).filter(Boolean), a = K.value.split(/[,，\n]+/).map((l) => l.trim()).filter(Boolean);
          u.value.decisionGate.categories = r.length ? r : ["AI 与 Agent", "工程与效率", "行业洞察", "娱乐/低信息跳过"], u.value.decisionGate.skipCategories = a.filter((l) => u.value.decisionGate.categories.includes(l));
          const n = Gt(u.value), o = await ue(
            typeof chrome > "u" ? null : chrome.runtime,
            "save",
            { employee: n }
          );
          u.value = JSON.parse(JSON.stringify(o)), G.value = `已保存员工「${o.name}」配置。`, await se();
        } catch (r) {
          g.value = r instanceof Error ? r.message : "保存员工配置失败。";
        } finally {
          U.value = !1;
        }
      }
    }
    async function He(r) {
      if (!M.value) {
        M.value = r.id, g.value = "", G.value = "";
        try {
          const a = !r.enabled;
          await ue(typeof chrome > "u" ? null : chrome.runtime, "toggle", {
            id: r.id,
            enabled: a
          }), G.value = a ? `已开启「${r.name}」后台自动巡检。` : `已暂停「${r.name}」后台巡检。`, await se();
        } catch (a) {
          g.value = a instanceof Error ? a.message : "切换状态失败。";
        } finally {
          M.value = "";
        }
      }
    }
    async function Le(r) {
      if (r.source.kind === "site-finder") {
        V(r);
        return;
      }
      if (M.value) return;
      const a = r.source.kind === "workspace-organizer";
      M.value = r.id, g.value = "", a && (f.value = ""), G.value = a ? `「${r.name}」正在盘点桌面分类与书签，生成待审批提案…` : `「${r.name}」正在抓取并分拣 1 条视频…`, a && ce(r);
      try {
        const n = await ue(
          typeof chrome > "u" ? null : chrome.runtime,
          "run-one",
          { id: r.id, organizerConsent: !0 }
        );
        if (G.value = n?.message || "试跑完成。", await se(), a && n?.record?.id && k.value.open && k.value.employeeId === r.id && ce(r, n.record.id), p.value && u.value?.id === r.id) {
          const o = C.value.find((l) => l.id === r.id);
          o && (u.value = JSON.parse(JSON.stringify(o)));
        }
      } catch (n) {
        g.value = n instanceof Error ? n.message : "试跑执行失败。", a && (f.value = g.value), G.value = "", await se();
      } finally {
        M.value = "";
      }
    }
    async function pt(r) {
      if (window.confirm(`确定删除数字员工「${r.name}」及其运行记录吗？资料库已沉淀的文章不会被删除。`))
        try {
          await ue(typeof chrome > "u" ? null : chrome.runtime, "delete", { id: r.id }), u.value?.id === r.id && Ie(), G.value = `已删除员工「${r.name}」。`, await se();
        } catch (a) {
          g.value = a instanceof Error ? a.message : "删除失败。";
        }
    }
    function Ae(r) {
      const a = ro(r), n = new Blob([JSON.stringify(a, null, 2)], { type: "application/json;charset=utf-8" }), o = URL.createObjectURL(n), l = document.createElement("a"), t = r.name.replace(/[^\w\u4e00-\u9fa5-]+/g, "_") || "employee";
      l.href = o, l.download = `${t}.tab-agent.json`, document.body.appendChild(l), l.click(), document.body.removeChild(l), URL.revokeObjectURL(o), G.value = `已导出分享包「${t}.tab-agent.json」（已自动脱敏私人收藏夹 ID 与反馈记忆）。`;
    }
    function Ne() {
      R.value?.click();
    }
    function mt(r) {
      const a = r.target, n = a.files?.[0];
      if (!n) return;
      const o = new FileReader();
      o.onload = async (l) => {
        try {
          const t = String(l.target?.result || ""), c = uo(t);
          await ue(typeof chrome > "u" ? null : chrome.runtime, "save", {
            employee: c
          }), await se(), $e(c, "runtime"), G.value = `已导入员工「${c.name}」，请确认数据源与模型后开启巡检。`;
        } catch (t) {
          g.value = t instanceof Error ? t.message : "导入失败，请检查文件格式。";
        } finally {
          a.value = "";
        }
      }, o.readAsText(n);
    }
    async function Je(r) {
      try {
        await ue(typeof chrome > "u" ? null : chrome.runtime, "clear-history", { id: r }), await se(), G.value = "已清空该员工的去重与运行历史。";
      } catch (a) {
        g.value = a instanceof Error ? a.message : "清空失败。";
      }
    }
    function ft(r) {
      return r.source.kind === "workspace-organizer" ? "桌面分类 + 书签" : r.source.kind === "site-finder" ? "记忆找站 · 书签检索" : r.source.kind === "bili-history" ? "播放历史" : r.source.kind === "bili-fav" ? r.source.folderTitle || "指定收藏夹" : "稍后再看";
    }
    function Te(r) {
      const n = L.value.find((o) => o.employeeId === r && o.kind === "organizer")?.planSteps || [];
      return {
        pending: n.filter((o) => o.status === "pending").length,
        applied: n.filter((o) => o.status === "applied").length
      };
    }
    function Ve(r, a) {
      return a === "organizer" ? "整理提案" : r === "analyzed" ? "已精读" : r === "skipped-gate" ? "快筛跳过" : r === "skipped-no-sub" ? "无字幕" : "异常";
    }
    function Qe(r) {
      return r ? new Date(r).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "尚未运行";
    }
    function Oe(r, a) {
      a === "local" && (r[to] || r[oo]) && se();
    }
    return ge(
      () => m.active,
      (r) => {
        r && se();
      }
    ), lt(() => {
      se(), _e(!1), typeof chrome < "u" && chrome.storage?.onChanged?.addListener && chrome.storage.onChanged.addListener(Oe);
    }), nt(() => {
      typeof chrome < "u" && chrome.storage?.onChanged?.removeListener && chrome.storage.onChanged.removeListener(Oe);
    }), (r, a) => (s(), i("section", $n, [
      e("header", In, [
        e("div", Cn, [
          a[36] || (a[36] = e("h2", null, "数字员工", -1)),
          e("span", Sn, "巡检中 " + d(dt.value) + " / " + d(C.value.length) + " · 今日处理 " + d(De.value) + " 条", 1),
          g.value || G.value ? (s(), i("div", {
            key: 0,
            class: A(["emp-head-toast", g.value ? "error" : "notice"]),
            role: g.value ? "alert" : "status",
            title: g.value || G.value
          }, [
            e("span", Mn, d(g.value || G.value), 1),
            e("button", {
              type: "button",
              class: "emp-head-toast-close",
              "aria-label": "关闭提醒",
              onClick: a[0] || (a[0] = (n) => {
                g.value = "", G.value = "";
              })
            }, [
              ve(bt, {
                name: "close",
                size: 12
              })
            ])
          ], 10, Fn)) : b("", !0)
        ]),
        e("div", En, [
          e("button", {
            type: "button",
            class: "emp-pill-btn subtle",
            onClick: Ne
          }, [
            ve(bt, {
              name: "upload",
              size: 14
            }),
            a[37] || (a[37] = e("span", null, "导入员工", -1))
          ]),
          e("input", {
            ref_key: "importFileInput",
            ref: R,
            type: "file",
            accept: ".json",
            style: { display: "none" },
            onChange: mt
          }, null, 544),
          e("button", {
            type: "button",
            class: "emp-pill-btn primary",
            onClick: fe
          }, [
            ve(bt, {
              name: "plus",
              size: 14
            }),
            a[38] || (a[38] = e("span", null, "新建员工", -1))
          ])
        ])
      ]),
      e("div", xn, [
        e("div", Ln, [
          q.value ? (s(), i("div", Bn, [
            a[39] || (a[39] = e("span", null, "检测到扩展后台服务脚本尚未更新（仅刷新了页面），实况窥屏与自动重试需重启后台服务后生效。", -1)),
            e("button", {
              type: "button",
              class: "emp-mini-btn",
              onClick: Me
            }, "🔄 立即热重载扩展")
          ])) : b("", !0),
          N.value && !C.value.length ? (s(), i("div", zn, "正在加载数字员工…")) : C.value.length ? (s(), i("div", Rn, [
            (s(!0), i(j, null, Y(C.value, (n) => (s(), i("article", {
              key: n.id,
              class: A(["emp-card", { active: p.value && u.value?.id === n.id, running: M.value === n.id }]),
              onClick: (o) => $e(n, "runtime")
            }, [
              e("div", Nn, [
                e("div", Tn, [
                  e("h3", {
                    class: "emp-card-name",
                    title: n.name
                  }, d(n.name), 9, Vn),
                  e("span", On, d(n.role), 1)
                ]),
                e("button", {
                  type: "button",
                  class: A(["emp-switch", { on: n.enabled }]),
                  role: "switch",
                  "aria-checked": n.enabled,
                  "aria-label": `${n.name}后台巡检`,
                  title: n.enabled ? "已启用后台巡检（点击暂停）" : n.source.kind === "workspace-organizer" ? "开启后台巡检：按间隔将网站和书签样本交给配置的模型生成待审批提案" : "已暂停（点击开启后台自动巡检）",
                  disabled: M.value === n.id,
                  onClick: je((o) => He(n), ["stop"])
                }, [...a[42] || (a[42] = [
                  e("span", { class: "emp-switch-knob" }, null, -1)
                ])], 10, Un)
              ]),
              e("p", Gn, d(n.description || "按自定义规则与 Skills 自动分拣处理数据。"), 1),
              e("div", jn, [
                e("span", Dn, d(ft(n)), 1),
                e("span", {
                  class: "emp-chip neutral",
                  title: ee(tt)(n.runtime) || void 0
                }, d(ct(n)), 9, Kn),
                e("span", Wn, d(n.skills.length) + " Skills", 1)
              ]),
              n.lastError ? (s(), i("div", {
                key: 0,
                class: "emp-card-err",
                title: n.lastError
              }, "异常：" + d(n.lastError), 9, qn)) : b("", !0),
              e("div", {
                class: "emp-card-foot",
                onClick: a[1] || (a[1] = je(() => {
                }, ["stop"]))
              }, [
                e("div", Hn, [
                  e("i", {
                    class: A(["emp-dot", { on: n.enabled, err: !!n.lastError }])
                  }, null, 2),
                  n.source.kind === "workspace-organizer" ? (s(), i("span", Jn, " 提案 " + d(Te(n.id).pending) + " 待批 / " + d(Te(n.id).applied) + " 已生效 ", 1)) : n.source.kind === "site-finder" ? (s(), i("span", Qn, " 累计找站 " + d(L.value.filter((o) => o.employeeId === n.id && o.kind === "site-finder").length) + " 次 ", 1)) : (s(), i("span", Yn, "今日 " + d(pe(n.id).analyzed) + " 精读 / " + d(pe(n.id).skipped) + " 跳过", 1))
                ]),
                e("div", Xn, [
                  n.source.kind === "site-finder" ? (s(), i("button", {
                    key: 0,
                    type: "button",
                    class: "emp-mini-btn",
                    onClick: (o) => V(n)
                  }, " 🔍 输入描述找站 ", 8, Zn)) : (s(), i(j, { key: 1 }, [
                    e("button", {
                      type: "button",
                      class: "emp-mini-btn",
                      disabled: !!M.value,
                      title: n.source.kind === "workspace-organizer" ? "只读盘点桌面分类与书签并生成提案" : "立即抓取 1 条未处理视频试跑",
                      onClick: (o) => Le(n)
                    }, d(M.value === n.id ? "运行中…" : n.source.kind === "workspace-organizer" ? "生成提案" : "试跑 1 条"), 9, es),
                    e("button", {
                      type: "button",
                      class: "emp-mini-btn ghost",
                      title: n.source.kind === "workspace-organizer" ? "打开整理预览与逐条审批清单" : "打开仿真实况窥屏窗口",
                      onClick: (o) => he(n)
                    }, d(n.source.kind === "workspace-organizer" ? "预览审批" : "窥屏"), 9, ts)
                  ], 64)),
                  e("button", {
                    type: "button",
                    class: "emp-mini-btn ghost",
                    title: "导出脱敏员工包分享给别人",
                    onClick: (o) => Ae(n)
                  }, "导出", 8, os),
                  e("button", {
                    type: "button",
                    class: "emp-mini-btn ghost",
                    title: "编辑配置与查看运行记录",
                    onClick: (o) => $e(n, "runtime")
                  }, "配置", 8, as)
                ])
              ])
            ], 10, An))), 128))
          ])) : (s(), i("div", Pn, [
            a[40] || (a[40] = e("h3", null, "还没有数字员工", -1)),
            a[41] || (a[41] = e("p", null, [
              ot("创建一个驻留后台的员工，或导入他人分享的 "),
              e("code", null, ".tab-agent.json"),
              ot(" 员工包。")
            ], -1)),
            e("button", {
              type: "button",
              class: "emp-pill-btn primary",
              onClick: fe
            }, "新建第一个员工")
          ]))
        ]),
        p.value && u.value ? (s(), i("aside", {
          key: 0,
          class: A(["emp-drawer", ee($).class]),
          style: Be(ee($).style),
          "aria-label": "编辑数字员工"
        }, [
          e("header", ls, [
            e("div", ns, [
              e("h3", null, d(u.value.name || "未命名员工"), 1),
              e("small", null, "最近运行：" + d(Qe(u.value.lastRunAt)), 1)
            ]),
            e("button", {
              type: "button",
              class: "emp-close-btn",
              "aria-label": "关闭抽屉",
              onClick: Ie
            }, "×")
          ]),
          e("nav", ss, [
            e("button", {
              type: "button",
              class: A({ active: B.value === "runtime" }),
              onClick: a[2] || (a[2] = (n) => B.value = "runtime")
            }, "基础与来源", 2),
            e("button", {
              type: "button",
              class: A({ active: B.value === "skills" }),
              onClick: a[3] || (a[3] = (n) => B.value = "skills")
            }, "规则与 Skills", 2),
            e("button", {
              type: "button",
              class: A({ active: B.value === "prompts" }),
              onClick: a[4] || (a[4] = (n) => B.value = "prompts")
            }, "提示词设置", 2),
            e("button", {
              type: "button",
              class: A({ active: B.value === "logs" }),
              onClick: a[5] || (a[5] = (n) => B.value = "logs")
            }, "运行记录 (" + d(me(u.value.id).length) + ")", 3)
          ]),
          e("div", is, [
            B.value === "runtime" ? (s(), i(j, { key: 0 }, [
              e("div", rs, [
                a[43] || (a[43] = e("label", null, "员工名称", -1)),
                oe(e("input", {
                  "onUpdate:modelValue": a[6] || (a[6] = (n) => u.value.name = n),
                  type: "text",
                  maxlength: "48",
                  placeholder: "例如：B站分拣研究员"
                }, null, 512), [
                  [de, u.value.name]
                ])
              ]),
              e("div", ds, [
                a[44] || (a[44] = e("label", null, "定位标签", -1)),
                oe(e("input", {
                  "onUpdate:modelValue": a[7] || (a[7] = (n) => u.value.role = n),
                  type: "text",
                  maxlength: "64",
                  placeholder: "例如：后台静默分拣 · 精读沉淀"
                }, null, 512), [
                  [de, u.value.role]
                ])
              ]),
              e("div", us, [
                a[45] || (a[45] = e("label", null, "职责简述", -1)),
                oe(e("textarea", {
                  "onUpdate:modelValue": a[8] || (a[8] = (n) => u.value.description = n),
                  rows: "2",
                  maxlength: "240"
                }, null, 512), [
                  [de, u.value.description]
                ])
              ]),
              e("div", cs, [
                e("div", vs, [
                  a[46] || (a[46] = e("label", null, "工作数据源", -1)),
                  ve(Ue, {
                    modelValue: u.value.source.kind,
                    "onUpdate:modelValue": a[9] || (a[9] = (n) => u.value.source.kind = n),
                    options: [
                      { value: "workspace-organizer", label: "桌面分类 + 浏览器书签（整理审批）" },
                      { value: "site-finder", label: "记忆找站（模糊检索书签与分类 + 推荐入口）" },
                      { value: "bili-toview", label: "稍后再看" },
                      { value: "bili-fav", label: "指定 B 站收藏夹" },
                      { value: "bili-history", label: "播放历史" }
                    ]
                  }, null, 8, ["modelValue"])
                ]),
                e("div", ps, [
                  a[47] || (a[47] = e("label", null, "精读分析引擎", -1)),
                  ve(Ue, {
                    modelValue: u.value.runtime.analyzer,
                    "onUpdate:modelValue": a[10] || (a[10] = (n) => u.value.runtime.analyzer = n),
                    options: [
                      { value: "deepseek", label: X.value?.configured ? `${Ke.value} (API)` : "API 模型服务" },
                      { value: "native-pi", label: "本机 Pi Agent" }
                    ],
                    onChange: qe
                  }, null, 8, ["modelValue", "options"])
                ])
              ]),
              u.value.source.kind === "bili-fav" ? (s(), i("div", ms, [
                e("div", fs, [
                  a[48] || (a[48] = e("label", null, "选择收藏夹（导出分享时自动脱敏）", -1)),
                  e("button", {
                    type: "button",
                    class: "emp-link-btn",
                    disabled: W.value,
                    onClick: ze
                  }, d(W.value ? "读取中…" : "刷新收藏夹"), 9, ks)
                ]),
                ve(Ue, {
                  "model-value": u.value.source.folderId || "",
                  options: [
                    { value: "", label: "请选择收藏夹…" },
                    ...P.value.map((n) => ({ value: n.id, label: `${n.title} (${n.count})` }))
                  ],
                  "onUpdate:modelValue": ye
                }, null, 8, ["model-value", "options"])
              ])) : b("", !0),
              e("div", {
                class: A(u.value.runtime.analyzer === "native-pi" ? "emp-row-model" : "emp-field")
              }, [
                e("div", ys, [
                  e("div", gs, [
                    a[49] || (a[49] = e("label", { title: "留空则跟随当前引擎默认模型" }, "指定模型（可选）", -1)),
                    e("button", {
                      type: "button",
                      class: "emp-link-btn",
                      disabled: y.value,
                      onClick: a[11] || (a[11] = (n) => _e(!0))
                    }, d(y.value ? "读取中…" : "刷新模型"), 9, bs)
                  ]),
                  ve(Ue, {
                    "model-value": ut.value,
                    options: [
                      { value: "", label: `跟随默认（${We.value}）` },
                      ...ie.value,
                      { value: "__custom__", label: "手动输入模型 ID…" }
                    ],
                    onChange: Re
                  }, null, 8, ["model-value", "options"]),
                  Pe.value ? (s(), i("input", {
                    key: 0,
                    value: we.value,
                    type: "text",
                    style: { "margin-top": "6px" },
                    placeholder: u.value.runtime.analyzer === "native-pi" ? "如 openai-codex/gpt-5 或 anthropic/claude-sonnet-4" : "如 deepseek-chat 或 gpt-4o-mini",
                    onInput: Ee
                  }, null, 40, hs)) : b("", !0)
                ]),
                u.value.runtime.analyzer === "native-pi" ? (s(), i("div", _s, [
                  a[50] || (a[50] = e("label", { class: "emp-label-line" }, "思考强度", -1)),
                  ve(Ue, {
                    "model-value": u.value.runtime.piThinking || "medium",
                    options: [
                      { value: "off", label: "关闭" },
                      { value: "low", label: "低" },
                      { value: "medium", label: "中" },
                      { value: "high", label: "高" }
                    ],
                    "onUpdate:modelValue": a[12] || (a[12] = (n) => {
                      u.value && (u.value.runtime.piThinking = String(n));
                    })
                  }, null, 8, ["model-value"])
                ])) : b("", !0)
              ], 2),
              u.value.source.kind === "workspace-organizer" ? (s(), i("p", ws, "整理专员采用「提案 preview + 右侧逐条点击生效」模式，不自动改动任何数据。")) : b("", !0),
              e("div", $s, [
                e("div", Is, [
                  a[51] || (a[51] = e("label", null, "巡检间隔 (分)", -1)),
                  oe(e("input", {
                    "onUpdate:modelValue": a[13] || (a[13] = (n) => u.value.schedulePolicy.intervalMinutes = n),
                    type: "number",
                    min: "5",
                    max: "1440"
                  }, null, 512), [
                    [
                      de,
                      u.value.schedulePolicy.intervalMinutes,
                      void 0,
                      { number: !0 }
                    ]
                  ])
                ]),
                e("div", Cs, [
                  e("label", null, d(u.value.source.kind === "workspace-organizer" ? "每日提案上限" : "每日上限 (条)"), 1),
                  oe(e("input", {
                    "onUpdate:modelValue": a[14] || (a[14] = (n) => u.value.schedulePolicy.dailyLimit = n),
                    type: "number",
                    min: "1",
                    max: "50"
                  }, null, 512), [
                    [
                      de,
                      u.value.schedulePolicy.dailyLimit,
                      void 0,
                      { number: !0 }
                    ]
                  ])
                ]),
                u.value.source.kind !== "workspace-organizer" ? (s(), i("div", Ss, [
                  a[52] || (a[52] = e("label", null, "每次扫前 N 条", -1)),
                  oe(e("input", {
                    "onUpdate:modelValue": a[15] || (a[15] = (n) => u.value.schedulePolicy.maxFetchItems = n),
                    type: "number",
                    min: "1",
                    max: "40"
                  }, null, 512), [
                    [
                      de,
                      u.value.schedulePolicy.maxFetchItems,
                      void 0,
                      { number: !0 }
                    ]
                  ])
                ])) : b("", !0)
              ]),
              e("label", Fs, [
                oe(e("input", {
                  "onUpdate:modelValue": a[16] || (a[16] = (n) => u.value.enabled = n),
                  type: "checkbox"
                }, null, 512), [
                  [gt, u.value.enabled]
                ]),
                e("span", null, d(u.value.source.kind === "workspace-organizer" ? "启用后台巡检（用配置的模型生成提案，审批后才修改）" : "启用后台自动巡检（每次仅温柔处理 1 条未读视频，不主动弹窗打扰）"), 1)
              ])
            ], 64)) : B.value === "skills" ? (s(), i(j, { key: 1 }, [
              e("div", Ms, [
                e("div", Es, [
                  e("label", null, "精读最低分阈值（≥ " + d(u.value.decisionGate.minScore.toFixed(2)) + "）", 1)
                ]),
                oe(e("input", {
                  "onUpdate:modelValue": a[17] || (a[17] = (n) => u.value.decisionGate.minScore = n),
                  type: "range",
                  min: "0",
                  max: "1",
                  step: "0.05"
                }, null, 512), [
                  [
                    de,
                    u.value.decisionGate.minScore,
                    void 0,
                    { number: !0 }
                  ]
                ])
              ]),
              e("div", xs, [
                a[53] || (a[53] = e("label", null, "分类标签选项（逗号隔开，同时作为资料库文章分类）", -1)),
                oe(e("input", {
                  "onUpdate:modelValue": a[18] || (a[18] = (n) => z.value = n),
                  type: "text",
                  placeholder: "AI 与 Agent, 工程与效率, 行业洞察, 娱乐/低信息跳过"
                }, null, 512), [
                  [de, z.value]
                ])
              ]),
              e("div", Ls, [
                a[54] || (a[54] = e("label", null, "命中后直接跳过的分类（逗号隔开）", -1)),
                oe(e("input", {
                  "onUpdate:modelValue": a[19] || (a[19] = (n) => K.value = n),
                  type: "text",
                  placeholder: "娱乐/低信息跳过"
                }, null, 512), [
                  [de, K.value]
                ])
              ]),
              e("label", Bs, [
                oe(e("input", {
                  "onUpdate:modelValue": a[20] || (a[20] = (n) => u.value.decisionGate.skipWithoutSubtitle = n),
                  type: "checkbox"
                }, null, 512), [
                  [gt, u.value.decisionGate.skipWithoutSubtitle]
                ]),
                a[55] || (a[55] = e("span", null, "无字幕视频自动跳过（避免无根据编造内容，节省 Token）", -1))
              ]),
              e("label", zs, [
                oe(e("input", {
                  "onUpdate:modelValue": a[21] || (a[21] = (n) => u.value.decisionGate.retryOnSkip = n),
                  type: "checkbox"
                }, null, 512), [
                  [gt, u.value.decisionGate.retryOnSkip]
                ]),
                a[56] || (a[56] = e("span", null, "跳过的任务自动重来一轮（继续抓取下一条候选视频，默认打开）", -1))
              ]),
              e("div", Ps, [
                a[57] || (a[57] = e("label", null, "员工挂载 Skills 能力权限", -1)),
                e("div", Rs, [
                  (s(!0), i(j, null, Y(ee(lo), (n) => (s(), i("label", {
                    key: n.id,
                    class: "emp-skill-item"
                  }, [
                    e("input", {
                      type: "checkbox",
                      checked: u.value.skills.includes(n.id),
                      onChange: (o) => vt(n.id)
                    }, null, 40, As),
                    e("div", null, [
                      e("strong", null, d(n.name), 1),
                      e("small", null, d(n.description), 1)
                    ])
                  ]))), 128))
                ])
              ]),
              e("div", Ns, [
                a[58] || (a[58] = e("label", null, "自定义 Skill 补充规则（随员工包导出分享）", -1)),
                oe(e("textarea", {
                  "onUpdate:modelValue": a[22] || (a[22] = (n) => u.value.customSkillInstructions = n),
                  rows: "3",
                  placeholder: "例如：如果视频提到 GitHub 开源项目，必须在总结末尾单独列出仓库要点。"
                }, null, 512), [
                  [de, u.value.customSkillInstructions]
                ])
              ])
            ], 64)) : B.value === "prompts" ? (s(), i(j, { key: 2 }, [
              e("div", Ts, [
                a[59] || (a[59] = e("label", null, "员工核心提示词 (System Prompt)", -1)),
                oe(e("textarea", {
                  "onUpdate:modelValue": a[23] || (a[23] = (n) => u.value.prompt.systemPrompt = n),
                  rows: "6"
                }, null, 512), [
                  [de, u.value.prompt.systemPrompt]
                ])
              ]),
              e("div", Vs, [
                a[60] || (a[60] = e("label", null, "沉淀笔记输出模板 (Markdown)", -1)),
                oe(e("textarea", {
                  "onUpdate:modelValue": a[24] || (a[24] = (n) => u.value.prompt.reportTemplate = n),
                  rows: "6",
                  class: "mono"
                }, null, 512), [
                  [de, u.value.prompt.reportTemplate]
                ])
              ])
            ], 64)) : (s(), i(j, { key: 3 }, [
              e("div", Os, [
                u.value.source.kind === "workspace-organizer" ? (s(), i("span", Us, "记录包含审批与撤销凭据；清空或被历史上限淘汰后无法从此处撤销。")) : (s(), i("span", Gs, "仅展示最近执行轨迹，已分析/跳过的 BV 号不会重复处理。")),
                me(u.value.id).length ? (s(), i("button", {
                  key: 2,
                  type: "button",
                  class: "emp-link-btn",
                  onClick: a[25] || (a[25] = (n) => Je(u.value.id))
                }, " 清空记录 ")) : b("", !0)
              ]),
              me(u.value.id).length ? (s(), i("div", Ds, [
                (s(!0), i(j, null, Y(me(u.value.id), (n) => (s(), i("article", {
                  key: n.id,
                  class: "emp-run-card"
                }, [
                  e("div", Ks, [
                    e("span", {
                      class: A(["emp-run-badge", n.status])
                    }, d(Ve(n.status, n.kind)), 3),
                    e("span", Ws, d(n.category) + " · " + d(Math.round(n.score * 100)) + "分", 1),
                    e("span", qs, d(Qe(n.createdAt)), 1)
                  ]),
                  e("div", {
                    class: "emp-run-title",
                    title: n.title
                  }, d(n.title), 9, Hs),
                  e("p", Js, d(n.reason), 1),
                  n.toolTrace?.length ? (s(), i("div", Qs, [
                    (s(!0), i(j, null, Y(n.toolTrace, (o, l) => (s(), i("span", {
                      key: l,
                      class: A(["emp-trace-pill", { fail: !o.ok }])
                    }, d(o.summary), 3))), 128))
                  ])) : b("", !0),
                  e("div", Ys, [
                    e("div", Xs, [
                      n.kind === "organizer" || n.peekFrames?.length ? (s(), i("button", {
                        key: 0,
                        type: "button",
                        class: "emp-link-btn",
                        onClick: (o) => rt(n, u.value.name)
                      }, d(n.kind === "organizer" ? "👀 预览与逐条审批" : "▶ 回放窥屏"), 9, Zs)) : b("", !0),
                      n.url ? (s(), i("a", {
                        key: 1,
                        href: n.url,
                        target: "_blank",
                        rel: "noreferrer"
                      }, "原视频 ↗", 8, ei)) : b("", !0),
                      n.articleId ? (s(), i("button", {
                        key: 2,
                        type: "button",
                        class: "emp-link-btn",
                        onClick: a[26] || (a[26] = (o) => h("openLibrary"))
                      }, "去资料库看笔记 →")) : b("", !0)
                    ])
                  ])
                ]))), 128))
              ])) : (s(), i("div", js, d(u.value.source.kind === "workspace-organizer" ? "还没有整理提案。点击卡片上的「生成提案」或「预览审批」即可开始。" : "还没有运行流水。你可以点击卡片上的「试跑 1 条」立刻体验，或开启巡检开关。"), 1))
            ], 64))
          ]),
          e("footer", ti, [
            e("button", {
              type: "button",
              class: "emp-pill-btn danger-text",
              onClick: a[27] || (a[27] = (n) => pt(u.value))
            }, "删除"),
            e("div", oi, [
              e("button", {
                type: "button",
                class: "emp-pill-btn subtle",
                onClick: a[28] || (a[28] = (n) => Ae(u.value))
              }, "导出分享"),
              e("button", {
                type: "button",
                class: "emp-pill-btn primary",
                disabled: U.value,
                onClick: xe
              }, d(U.value ? "保存中…" : "保存配置"), 9, ai)
            ])
          ])
        ], 6)) : b("", !0)
      ]),
      J.value.open ? (s(), Ge(va, {
        key: 0,
        mode: J.value.mode,
        "employee-id": J.value.employeeId,
        "employee-name": J.value.employeeName,
        "replay-frames": J.value.replayFrames,
        running: !!M.value,
        "backend-stale": q.value,
        onClose: a[29] || (a[29] = (n) => J.value.open = !1),
        onRunNow: a[30] || (a[30] = (n) => {
          const o = C.value.find((l) => l.id === n);
          o && Le(o);
        }),
        onReloadExtension: Me
      }, null, 8, ["mode", "employee-id", "employee-name", "replay-frames", "running", "backend-stale"])) : b("", !0),
      k.value.open ? (s(), Ge(Ul, {
        key: 1,
        "employee-id": k.value.employeeId,
        "employee-name": k.value.employeeName,
        "latest-run": ne.value,
        running: M.value === k.value.employeeId,
        "generation-error": f.value,
        "backend-stale": q.value,
        onClose: a[31] || (a[31] = (n) => k.value.open = !1),
        onRunNow: a[32] || (a[32] = (n) => {
          const o = C.value.find((l) => l.id === n);
          o && Le(o);
        }),
        onUpdated: a[33] || (a[33] = (n) => {
          se();
        }),
        onReloadExtension: Me
      }, null, 8, ["employee-id", "employee-name", "latest-run", "running", "generation-error", "backend-stale"])) : b("", !0),
      F.value.open ? (s(), Ge(wn, {
        key: 2,
        "employee-id": F.value.employeeId,
        "employee-name": F.value.employeeName,
        "recent-runs": L.value,
        onClose: a[34] || (a[34] = (n) => F.value.open = !1),
        onUpdated: a[35] || (a[35] = (n) => {
          se();
        })
      }, null, 8, ["employee-id", "employee-name", "recent-runs"])) : b("", !0)
    ]));
  }
}), bi = /* @__PURE__ */ it(li, [["__scopeId", "data-v-2f564333"]]);
export {
  bi as default
};
