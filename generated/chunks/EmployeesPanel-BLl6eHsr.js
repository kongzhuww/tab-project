import { d as ot, w as ke, o as at, B as nt, b as s, e as i, p as Ve, f as e, n as N, t as d, m as b, F as O, l as q, j as et, x as C, g as V, i as zt, y as Te, D as Rt, u as ce, A as Lt, k as He, z as Je, q as X, v as ie, s as tt, S as Qe, G as Gt, M as kt } from "./vendor-vue-F3c1IavX.js";
import { b as Dt } from "./bilibili.service-lHBSZER6.js";
import { l as Kt, o as Wt, n as qt } from "./byok.service-CHrbFSQM.js";
import { l as Ht, p as Jt, b as Qt } from "./native-bridge.service-C9gVKPWe.js";
import { _ as lt, o as Yt } from "./_plugin-vue_export-helper-BHnenOGm.js";
import { u as At } from "./useWindowDraggable-CBFYSnOU.js";
import "./api-client-CwOtWpkb.js";
/* empty css                                                                        */
/* empty css                                                                             */
import { L as Ye } from "./LauncherTileContent-DoQioNCx.js";
import { s as Xt } from "./save-bookmark-DZJZHqIS.js";
const Zt = "digitalEmployeesV1", eo = "digitalEmployeeRunsV1", ye = "digitalEmployeeLivePeekV1", Nt = "tab-project-employee-v1", to = "organizer-no-jev-v7", oo = [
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
function no(v = Date.now()) {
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
const lo = /* @__PURE__ */ new Set([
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
function Xe(v, _, p, w) {
  const y = Number(v);
  return Number.isFinite(y) ? Math.max(_, Math.min(p, y)) : w;
}
function te(v, _, p = "") {
  return typeof v != "string" ? p : v.trim().slice(0, _);
}
function Ze(v) {
  if (!v) return "";
  const _ = te(v.model, 120);
  return _ || (v.analyzer === "native-pi" ? te(v.piModel, 120) : "");
}
function Vt(v, _ = Date.now()) {
  if (!v || typeof v != "object")
    throw new Error("员工配置格式无效。");
  const p = v, w = p.source?.kind === "workspace-organizer" ? ao(_) : p.source?.kind === "site-finder" ? no(_) : Tt(_), y = te(p.name, 48);
  if (!y) throw new Error("请输入员工名称。");
  const B = p.source && typeof p.source == "object" ? p.source : {}, L = B.kind === "bili-fav" || B.kind === "bili-history" || B.kind === "workspace-organizer" || B.kind === "site-finder" ? B.kind : "bili-toview", I = p.runtime && typeof p.runtime == "object" ? p.runtime : {}, T = I.analyzer === "native-pi" ? "native-pi" : "deepseek", R = te(I.piModel, 120), U = te(I.model, 120) || (T === "native-pi" ? R : ""), M = "llm-fast", j = "", m = p.prompt && typeof p.prompt == "object" ? p.prompt : {}, D = te(m.systemPrompt, 4e3, w.prompt.systemPrompt), u = te(m.reportTemplate, 2500, w.prompt.reportTemplate), P = Array.isArray(p.skills) ? p.skills : w.skills, W = Array.from(new Set(P.filter((f) => lo.has(f))));
  W.length || (L === "workspace-organizer" || L === "site-finder" ? W.push(...w.skills) : W.push("bili.source", "bili.subtitle"));
  const S = p.decisionGate && typeof p.decisionGate == "object" ? p.decisionGate : {}, K = Array.isArray(S.categories) ? S.categories.map((f) => te(f, 32)).filter(Boolean).slice(0, 12) : [], J = K.length ? Array.from(new Set(K)) : [...w.decisionGate.categories], Q = Array.isArray(S.skipCategories) ? S.skipCategories.map((f) => te(f, 32)).filter((f) => J.includes(f)) : w.decisionGate.skipCategories.filter((f) => J.includes(f)), x = p.schedulePolicy && typeof p.schedulePolicy == "object" ? p.schedulePolicy : {}, z = [], g = te(p.id, 64) || `emp-${_}-${Math.random().toString(36).slice(2, 7)}`, Z = te(p.lastError, 240), ee = /\bjev\b/i.test(Z);
  return {
    id: g,
    name: y,
    role: te(p.role, 64, "后台智能助手"),
    description: te(p.description, 240),
    accentColor: /^#[0-9a-fA-F]{6}$/.test(String(p.accentColor || "")) ? String(p.accentColor) : "#6366f1",
    enabled: !!p.enabled,
    source: {
      kind: L,
      folderId: L === "bili-fav" ? te(B.folderId, 64) : "",
      folderTitle: L === "bili-fav" ? te(B.folderTitle, 64) : L === "bili-history" ? "播放历史" : L === "workspace-organizer" ? "本地书签分类 + 浏览器书签" : L === "site-finder" ? "记忆找站" : "稍后再看"
    },
    runtime: {
      analyzer: T,
      model: U,
      piModel: T === "native-pi" ? U : "",
      piThinking: ["off", "minimal", "low", "medium", "high", "xhigh", "max"].includes(I.piThinking) ? I.piThinking : "medium",
      decisionMode: M,
      jevEndpoint: j
    },
    prompt: {
      systemPrompt: D,
      reportTemplate: u
    },
    skills: W,
    customSkillInstructions: te(p.customSkillInstructions, 4e3),
    decisionGate: {
      worthQuestion: te(S.worthQuestion, 400, w.decisionGate.worthQuestion),
      minScore: Math.round(Xe(S.minScore, 0, 1, w.decisionGate.minScore) * 100) / 100,
      categories: J,
      skipCategories: Q,
      skipWithoutSubtitle: !!S.skipWithoutSubtitle,
      retryOnSkip: S.retryOnSkip !== void 0 ? !!S.retryOnSkip : !0
    },
    schedulePolicy: {
      intervalMinutes: Math.round(Xe(x.intervalMinutes, 5, 1440, 20)),
      dailyLimit: Math.round(Xe(x.dailyLimit, 1, 50, 8)),
      maxFetchItems: Math.round(Xe(x.maxFetchItems, 1, 40, 15))
    },
    ownerFeedback: z,
    createdAt: Number.isFinite(p.createdAt) ? p.createdAt : _,
    updatedAt: _,
    lastRunAt: Number.isFinite(p.lastRunAt) ? p.lastRunAt : void 0,
    lastError: (ee ? "" : Z) || void 0,
    nextEligibleAt: ee ? void 0 : Number.isFinite(p.nextEligibleAt) ? p.nextEligibleAt : void 0
  };
}
function so(v, _ = {}) {
  return {
    format: Nt,
    exportedAt: _.now ?? Date.now(),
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
function io(v, _ = Date.now()) {
  let p;
  try {
    p = JSON.parse(v);
  } catch {
    throw new Error("员工包文件不是有效的 JSON。");
  }
  if (!p || typeof p != "object")
    throw new Error("员工包内容格式无效。");
  const w = p.format === Nt && p.blueprint ? p.blueprint : p, y = Vt(
    {
      ...w,
      id: `emp-${_}-${Math.random().toString(36).slice(2, 7)}`,
      enabled: !1,
      lastRunAt: void 0,
      lastError: void 0,
      nextEligibleAt: void 0
    },
    _
  );
  return y.source.kind === "bili-fav" && !y.source.folderId && (y.source.kind = "bili-toview", y.source.folderTitle = "稍后再看"), y;
}
function yt(v = Date.now()) {
  const _ = new Date(v), p = (w) => String(w).padStart(2, "0");
  return `${_.getFullYear()}-${p(_.getMonth() + 1)}-${p(_.getDate())}`;
}
class gt extends Error {
  constructor(_ = "扩展后台服务暂不可用，请刷新扩展页面后重试。") {
    super(_), this.name = "EmployeeBackendUnavailable";
  }
}
async function re(v, _, p = {}) {
  if (!v?.sendMessage)
    throw new gt();
  let w;
  try {
    w = await v.sendMessage({ type: `employee:${_}`, ...p });
  } catch {
    throw new gt();
  }
  if (!w || typeof w != "object")
    throw new gt();
  if (!w.ok)
    throw new Error(typeof w.error == "string" && w.error ? w.error : "后台数字员工操作未确认。");
  return w.result;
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
}, Uo = { class: "sim-tabs" }, jo = { class: "sim-tab-panel" }, Go = {
  key: 0,
  class: "sim-info-panel",
  "data-peek-target": "info-desc"
}, Do = {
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
}, aa = ["onClick"], na = { class: "peek-tl-idx" }, la = { class: "peek-tl-label" }, sa = {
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
  setup(v, { emit: _ }) {
    const p = v, w = _, y = C(null), B = C(null), L = C([]), I = C(0), T = C(!0);
    let R = null, U = null;
    const M = C({ x: 80, y: 80, visible: !1 }), j = C(0), m = V(() => {
      if (p.mode === "replay") {
        const f = p.replayFrames || [];
        return f.length ? f[Math.min(I.value, f.length - 1)] || f[0] : null;
      }
      return B.value;
    }), D = V(() => {
      const f = m.value?.timelineSteps;
      return Array.isArray(f) && f.length ? f : L.value.length ? L.value : m.value?.cursorLabel ? [m.value.cursorLabel] : [];
    }), u = V(() => {
      const f = m.value?.phase;
      return f === "comments" ? "comments" : f === "subtitle" ? "subtitle" : "info";
    });
    function P(f) {
      const k = Math.max(0, Math.floor(Number(f || 0))), F = Math.floor(k / 60), A = k % 60;
      return `${F}:${String(A).padStart(2, "0")}`;
    }
    function W(f) {
      const k = Number(f || 0);
      return k >= 1e4 ? `${(k / 1e4).toFixed(1)}万` : String(k);
    }
    async function S() {
      await zt();
      const f = y.value, k = m.value;
      if (!f || !k) {
        M.value.visible = !1;
        return;
      }
      const F = f.getBoundingClientRect(), A = f.querySelector(`[data-peek-target="${k.cursorTarget}"]`);
      if (!A) {
        M.value = { x: Math.round(F.width * 0.45), y: Math.round(F.height * 0.42), visible: !0 };
        return;
      }
      const ae = A.getBoundingClientRect(), de = Math.max(16, Math.min(F.width - 140, ae.left - F.left + Math.min(ae.width * 0.42, 110))), ge = Math.max(16, Math.min(F.height - 36, ae.top - F.top + Math.min(ae.height * 0.48, 52)));
      M.value = { x: Math.round(de), y: Math.round(ge), visible: !0 }, j.value++;
    }
    ke(m, () => {
      S();
    }, { immediate: !0, deep: !0 });
    function K() {
      R && (clearInterval(R), R = null);
    }
    function J() {
      if (K(), p.mode !== "replay") return;
      const f = p.replayFrames || [];
      f.length <= 1 || (R = setInterval(() => {
        T.value && (I.value < f.length - 1 ? I.value++ : T.value = !1);
      }, 1500));
    }
    function Q() {
      const f = p.replayFrames || [];
      f.length && (!T.value && I.value >= f.length - 1 && (I.value = 0), T.value = !T.value);
    }
    function x(f) {
      if (!f || p.employeeId && f.employeeId !== p.employeeId) return;
      const k = B.value;
      k && k.updatedAt === f.updatedAt && k.bvid === f.bvid && k.cursorTarget === f.cursorTarget && k.cursorLabel === f.cursorLabel && k.active === f.active && k.activeVideo?.desc === f.activeVideo?.desc && k.activeVideo?.descStatus === f.activeVideo?.descStatus && (k.toolHistory?.length || 0) === (f.toolHistory?.length || 0) && (k.timelineSteps?.length || 0) === (f.timelineSteps?.length || 0) || (f.phase === "source" && f.cursorTarget === "folder" ? L.value = f.cursorLabel ? [f.cursorLabel] : [] : f.cursorLabel && L.value[L.value.length - 1] !== f.cursorLabel && (L.value = [...L.value.slice(-19), f.cursorLabel]), B.value = f);
    }
    async function z() {
      if (!(p.mode !== "live" || typeof chrome > "u" || !chrome.storage?.local))
        try {
          const f = await chrome.storage.local.get(ye);
          x(f?.[ye]);
        } catch {
        }
    }
    function g(f, k) {
      p.mode !== "live" || k !== "local" || !f[ye] || x(f[ye].newValue);
    }
    function Z(f) {
      f.key === "Escape" && (f.stopPropagation(), w("close"));
    }
    function ee() {
      !document.hidden && p.mode === "live" && z();
    }
    return at(() => {
      document.addEventListener("keydown", Z), document.addEventListener("visibilitychange", ee), window.addEventListener("resize", S), p.mode === "live" ? (z(), typeof chrome < "u" && chrome.storage?.onChanged?.addListener ? chrome.storage.onChanged.addListener(g) : U = setInterval(() => {
        document.hidden || z();
      }, 1500)) : (I.value = 0, T.value = !0, J()), S();
    }), nt(() => {
      K(), U && (clearInterval(U), U = null), document.removeEventListener("keydown", Z), document.removeEventListener("visibilitychange", ee), window.removeEventListener("resize", S), typeof chrome < "u" && chrome.storage?.onChanged?.removeListener && chrome.storage.onChanged.removeListener(g);
    }), (f, k) => (s(), i("div", {
      class: "peek-overlay",
      onClick: k[4] || (k[4] = Ve((F) => w("close"), ["self"]))
    }, [
      e("section", ro, [
        e("header", uo, [
          e("div", co, [
            e("span", {
              class: N(["peek-status-badge", { live: v.mode === "live" && m.value?.active }])
            }, [
              k[5] || (k[5] = e("i", { class: "peek-status-dot" }, null, -1)),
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
              onClick: k[0] || (k[0] = (F) => w("runNow", v.employeeId))
            }, d(v.running || m.value?.active ? "执行中…" : "▶ 立即试跑 1 条"), 9, mo)) : b("", !0),
            v.mode === "replay" && (v.replayFrames?.length || 0) > 1 ? (s(), i(O, { key: 1 }, [
              e("button", {
                type: "button",
                class: "peek-ctl-btn",
                onClick: Q
              }, d(T.value ? "暂停" : I.value >= (v.replayFrames?.length || 1) - 1 ? "重播" : "继续"), 1),
              e("span", fo, d(I.value + 1) + " / " + d(v.replayFrames?.length), 1)
            ], 64)) : b("", !0),
            e("button", {
              type: "button",
              class: "peek-close-btn",
              "aria-label": "关闭监视器",
              onClick: k[1] || (k[1] = (F) => w("close"))
            }, "×")
          ])
        ]),
        v.mode === "live" && v.backendStale ? (s(), i("div", ko, [
          k[6] || (k[6] = e("span", null, "检测到扩展后台 `background.js` 尚未重载，当前不会推送实时窥屏画面。", -1)),
          e("button", {
            type: "button",
            class: "peek-ctl-btn",
            onClick: k[2] || (k[2] = (F) => w("reloadExtension"))
          }, "🔄 立即热重载扩展")
        ])) : b("", !0),
        m.value ? (s(), i("div", bo, [
          e("div", {
            ref_key: "stageRef",
            ref: y,
            class: "peek-stage"
          }, [
            e("div", ho, [
              k[9] || (k[9] = e("span", { class: "sim-lock" }, "Bilibili · 插件视野仿真", -1)),
              e("span", _o, d(m.value.bvid ? `bilibili.com/video/${m.value.bvid}` : `bilibili.com · ${m.value.sourceTitle}`), 1)
            ]),
            e("div", wo, [
              e("aside", $o, [
                k[13] || (k[13] = e("div", { class: "sim-side-label" }, "数据源", -1)),
                e("div", {
                  class: N(["sim-folder-item", { active: m.value.phase === "source" }]),
                  "data-peek-target": "folder"
                }, [
                  k[10] || (k[10] = e("span", { class: "sim-folder-dot" }, null, -1)),
                  e("span", null, d(m.value.sourceTitle), 1)
                ], 2),
                k[14] || (k[14] = e("div", {
                  class: "sim-side-label",
                  style: { "margin-top": "10px" }
                }, "工作状态", -1)),
                e("div", Io, [
                  m.value.verdict ? (s(), i(O, { key: 0 }, [
                    e("strong", {
                      class: N({ ok: m.value.verdict.worth, skip: !m.value.verdict.worth })
                    }, d(m.value.verdict.worth ? "推荐沉淀" : "判定跳过"), 3),
                    e("span", null, d(m.value.verdict.category) + " · " + d(Math.round(m.value.verdict.score * 100)) + "分", 1)
                  ], 64)) : (s(), i(O, { key: 1 }, [
                    k[11] || (k[11] = e("strong", null, "自主探索中", -1)),
                    k[12] || (k[12] = e("span", null, "按需调用工具研判", -1))
                  ], 64))
                ]),
                m.value.phase === "done" || m.value.cursorTarget === "library-save" ? (s(), i("div", Co, " ✓ 已写入资料库 ")) : b("", !0)
              ]),
              e("main", So, [
                m.value.phase === "source" || !m.value.activeVideo ? (s(), i(O, { key: 0 }, [
                  e("div", Fo, [
                    e("strong", null, d(m.value.sourceTitle), 1),
                    e("small", null, "扫描前 " + d(m.value.sourceVideos.length) + " 条候选视频", 1)
                  ]),
                  e("div", Mo, [
                    (s(!0), i(O, null, q(m.value.sourceVideos, (F) => (s(), i("div", {
                      key: F.bvid,
                      class: N(["sim-video-card", { picked: F.bvid === m.value.bvid }]),
                      "data-peek-target": F.bvid === m.value.bvid ? "video-card" : void 0
                    }, [
                      e("div", Eo, [
                        F.cover ? (s(), i("img", {
                          key: 0,
                          src: F.cover,
                          alt: ""
                        }, null, 8, Lo)) : b("", !0),
                        e("span", Bo, d(P(F.duration)), 1)
                      ]),
                      e("div", {
                        class: "sim-v-title",
                        title: F.title
                      }, d(F.title), 9, Po),
                      e("div", zo, d(F.author), 1)
                    ], 10, xo))), 128))
                  ])
                ], 64)) : (s(), i(O, { key: 1 }, [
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
                      class: N(["sim-tab", { active: u.value === "info" }]),
                      "data-peek-target": "tab-info"
                    }, "简介与分P", 2),
                    e("span", {
                      class: N(["sim-tab", { active: u.value === "comments" }]),
                      "data-peek-target": "tab-comments"
                    }, "评论区", 2),
                    e("span", {
                      class: N(["sim-tab", { active: u.value === "subtitle" }]),
                      "data-peek-target": "tab-subtitle"
                    }, "字幕正文", 2)
                  ]),
                  e("div", jo, [
                    u.value === "info" ? (s(), i("div", Go, [
                      m.value.activeVideo.pages?.length ? (s(), i("div", Do, [
                        (s(!0), i(O, null, q(m.value.activeVideo.pages, (F) => (s(), i("span", {
                          key: F.page,
                          class: "sim-page-pill"
                        }, " P" + d(F.page) + " " + d(F.part || "正片"), 1))), 128))
                      ])) : b("", !0),
                      e("p", Ko, d(m.value.activeVideo.desc || (m.value.activeVideo.descStatus === "loading" ? "正在获取视频简介内容…" : m.value.activeVideo.descStatus === "unavailable" ? "暂时无法获取视频简介。" : "该视频暂无简介。")), 1)
                    ])) : u.value === "comments" ? (s(), i("div", Wo, [
                      m.value.comments?.length ? b("", !0) : (s(), i("div", qo, "正在拉取 UP 主置顶与高赞评论…")),
                      (s(!0), i(O, null, q(m.value.comments, (F, A) => (s(), i("div", {
                        key: A,
                        class: N(["sim-comment-row", { pinned: F.isTop }])
                      }, [
                        e("div", Ho, [
                          F.isTop ? (s(), i("span", Jo, "📌 置顶")) : b("", !0),
                          e("strong", null, d(F.author), 1),
                          e("span", Qo, "👍 " + d(F.likes), 1)
                        ]),
                        e("p", null, d(F.message), 1)
                      ], 2))), 128))
                    ])) : (s(), i("div", Yo, [
                      m.value.subtitleLines?.length ? b("", !0) : (s(), i("div", Xo, "正在加载 WBI 字幕轨道…")),
                      (s(!0), i(O, null, q(m.value.subtitleLines, (F, A) => (s(), i("div", {
                        key: A,
                        class: "sim-sub-line"
                      }, d(F), 1))), 128))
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
                key: j.value,
                class: "peek-cursor-ripple"
              })),
              k[15] || (k[15] = e("svg", {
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
            k[17] || (k[17] = e("div", { class: "peek-tl-head" }, "AI 行为时间轴", -1)),
            v.mode === "replay" && v.replayFrames?.length ? (s(), i("div", oa, [
              (s(!0), i(O, null, q(v.replayFrames, (F, A) => (s(), i("button", {
                key: A,
                type: "button",
                class: N(["peek-tl-item", { active: A === I.value, done: A < I.value }]),
                onClick: (ae) => {
                  I.value = A, T.value = !1;
                }
              }, [
                e("span", na, d(A + 1), 1),
                e("span", la, d(F.cursorLabel), 1)
              ], 10, aa))), 128))
            ])) : (s(), i("div", sa, [
              (s(!0), i(O, null, q(D.value, (F, A) => (s(), i("div", {
                key: `tl-${A}`,
                class: N(["peek-tl-item", A === D.value.length - 1 ? "active" : "done"])
              }, [
                e("span", ia, d(A === D.value.length - 1 && m.value.active ? "•" : A + 1), 1),
                e("span", ra, d(F), 1)
              ], 2))), 128)),
              (s(!0), i(O, null, q(m.value.toolHistory, (F, A) => (s(), i("div", {
                key: A,
                class: "peek-tl-item done"
              }, [
                k[16] || (k[16] = e("span", { class: "peek-tl-idx" }, "✓", -1)),
                e("span", da, d(F.summary), 1)
              ]))), 128))
            ]))
          ])
        ])) : (s(), i("div", yo, [
          k[7] || (k[7] = e("h3", null, "暂无可展示的窥屏实况", -1)),
          k[8] || (k[8] = e("p", null, "请点击下方「立即试跑 1 条」或开启后台巡检，员工读取收藏夹、视频简介、评论区与字幕的每一步动作都会在这里实时呈现。", -1)),
          v.mode === "live" && v.employeeId ? (s(), i("button", {
            key: 0,
            type: "button",
            class: "peek-ctl-btn",
            style: { "margin-top": "12px" },
            disabled: v.running,
            onClick: k[3] || (k[3] = (F) => w("runNow", v.employeeId))
          }, d(v.running ? "执行中…" : "▶ 立即试跑 1 条"), 9, go)) : b("", !0)
        ]))
      ])
    ]));
  }
}), ca = /* @__PURE__ */ lt(ua, [["__scopeId", "data-v-455a963b"]]), va = (v) => v === "rename_folder" || v === "remove_folder" || v === "merge_folders";
function pa(v, _, p) {
  const w = _ ? p(_) : void 0;
  if (_ && !w) throw new Error("找不到目标文件夹。");
  const y = /* @__PURE__ */ new Set([v]);
  for (let B = _; B; B = p(B)?.parentId) {
    if (y.has(B)) throw new Error("不能合并到自身或子文件夹。");
    y.add(B);
  }
  return w;
}
function Bt(v) {
  try {
    const _ = new URL(String(v || ""));
    return /^https?:$/.test(_.protocol) && !_.username && !_.password ? _.href : "";
  } catch {
    return "";
  }
}
function Ce(v, _, p = !1) {
  const w = { ...v.params };
  for (const [y, B] of Object.entries(v.refs || {})) {
    const L = _.find((T) => T.id === B);
    if (!L || p && L.status !== "applied" || L.status === "skipped" || L.status === "undone") throw new Error(`前置步骤尚未生效，请先执行 #${L?.order || "?"}。`);
    const I = p ? L.result?.bookmarkFolderId : L.result?.bookmarkFolderId || `new:${L.id}`;
    if (!I) throw new Error("找不到新建的书签目录。");
    y === "bookmarkParent" ? w.parentBookmarkId = I : w.targetFolder = I;
  }
  if (p) {
    const y = _.find((B) => v.dependsOn?.includes(B.id) && B.status !== "applied");
    if (y) throw new Error(`请先执行 #${y.order}。`);
  }
  return w;
}
function ma(v) {
  for (const _ of v) {
    let p = _.params;
    try {
      p = Ce(_, v);
    } catch {
    }
    switch (_.type) {
      case "rename_folder":
      case "rename_link":
        _.title = `将「${p.sourceLabel}」改名为「${p.newName}」`;
        break;
      case "remove_folder":
        _.title = `移除「${p.sourceLabel}」，内容移到上一级`;
        break;
      case "merge_folders":
        _.title = `将「${p.sourceLabel}」合并到「${p.targetBookmarkPath || p.targetFolder}」`;
        break;
      case "create_bookmark_folder": {
        const w = v.find((y) => y.id === _.refs?.bookmarkParent);
        _.title = `在书签目录「${w?.params.folderName || p.parentBookmarkPath || p.parentBookmarkId}」下新建「${p.folderName}」`;
        break;
      }
      case "move_bookmark": {
        const w = v.find((y) => y.id === _.refs?.bookmarkTarget);
        _.title = `将书签「${p.bookmarkTitle}」移至「${w?.params.folderName || p.targetBookmarkPath || p.targetFolder}」`;
        break;
      }
    }
  }
}
function Pt(v, _, p, w = "proposal") {
  const y = v.bookmarkFolders.map((M) => ({ ...M, badge: void 0 })), B = v.bookmarks.map((M) => ({ ...M, badge: void 0 })), L = /* @__PURE__ */ new Set(), I = (M) => {
    L.has(M) || (L.add(M), _.find((j) => j.id === M)?.dependsOn?.forEach(I));
  };
  p && I(p);
  const T = /* @__PURE__ */ new Set(), R = [];
  for (const M of _) {
    const j = M.status === "applied";
    if (!j && (w === "actual" || !["pending", "error"].includes(M.status) || p && !L.has(M.id)) || M.dependsOn?.some((u) => !T.has(u))) continue;
    let m;
    try {
      m = Ce(M, _);
    } catch {
      R.push(`#${M.order}：前置步骤未生效或已跳过。`);
      continue;
    }
    const D = j ? "applied" : "new";
    if (M.type === "rename_link") {
      const u = B.find((P) => P.id === m.bookmarkId);
      u && m.newName && (u.title = m.newName);
    } else if (va(M.type) && m.sourceFolder)
      try {
        const u = y.findIndex((W) => W.id === m.sourceFolder), P = y[u];
        if (!P) continue;
        if (M.type === "rename_folder" && m.newName) P.title = m.newName;
        else {
          const W = pa(P.id, M.type === "merge_folders" ? m.targetFolder : P.parentId, (S) => y.find((K) => K.id === S));
          if (!W) continue;
          for (const S of [...y, ...B]) S.parentId === P.id && (S.parentId = W.id);
          y.splice(u, 1);
        }
      } catch (u) {
        R.push(`#${M.order}：${u.message}`);
        continue;
      }
    else if (M.type === "create_bookmark_folder" && m.folderName) {
      const u = y.find((P) => P.id === m.parentBookmarkId);
      if (!u) {
        R.push(`#${M.order}：书签父目录不存在。`);
        continue;
      }
      y.push({ id: M.result?.bookmarkFolderId || `new:${M.id}`, title: m.folderName, parentId: u.id, path: `${u.path} / ${m.folderName}`, childCount: 0, badge: D });
    } else if (M.type === "move_bookmark") {
      const u = y.find((W) => W.id === m.targetFolder), P = B.find((W) => W.id === m.bookmarkId);
      if (!u || !P) {
        R.push(`#${M.order}：书签目标不存在，保留原位置。`);
        continue;
      }
      Object.assign(P, { parentId: u.id, folderPath: u.path, badge: j ? "applied" : "moved" });
    }
    T.add(M.id);
  }
  const U = (M) => {
    const j = [M.title], m = /* @__PURE__ */ new Set([M.id]);
    let D = y.find((u) => u.id === M.parentId);
    for (; D && !m.has(D.id); )
      j.unshift(D.title), m.add(D.id), D = y.find((u) => u.id === D?.parentId);
    return j.join(" / ");
  };
  return { bookmarkFolders: y.map((M) => ({ ...M, path: U(M), items: B.filter((j) => j.parentId === M.id) })), warnings: R };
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
}, Ga = {
  key: 1,
  class: "mini-empty"
}, Da = {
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
}, Za = { class: "org-folder-drawer-actions" }, en = { class: "org-folder-drawer-body" }, tn = {
  key: 0,
  class: "launcher-items launcher-site-items org-preview-grid"
}, on = ["data-peek-bm-folder", "data-peek-bm-id", "onClick", "onKeydown"], an = ["href", "data-peek-bm-item", "title"], nn = {
  key: 0,
  class: "peek-corner-badge moved"
}, ln = {
  key: 1,
  class: "mini-empty"
}, sn = { class: "peek-cursor-tag" }, rn = {
  class: "org-checklist",
  "data-peek-target": "org-approval"
}, dn = { class: "checklist-head" }, un = ["disabled"], cn = {
  key: 0,
  class: "step-toast confirm-box"
}, vn = { class: "confirm-btns" }, pn = {
  key: 1,
  class: "step-toast err",
  role: "alert"
}, mn = {
  key: 2,
  class: "step-toast ok",
  role: "status"
}, fn = {
  key: 3,
  class: "step-toast err",
  role: "alert"
}, kn = {
  key: 4,
  class: "live-steps"
}, yn = {
  key: 5,
  class: "todo-list"
}, gn = ["onMouseenter"], bn = ["disabled", "title", "onClick"], hn = { key: 0 }, _n = { key: 1 }, wn = ["onClick"], $n = { class: "todo-top" }, In = { class: "step-num" }, Cn = {
  key: 0,
  class: "status-tag applied"
}, Sn = {
  key: 1,
  class: "status-tag skipped"
}, Fn = {
  key: 2,
  class: "status-tag skipped"
}, Mn = {
  key: 3,
  class: "status-tag skipped"
}, xn = { class: "todo-title" }, En = {
  key: 0,
  class: "todo-dep"
}, Ln = {
  key: 1,
  class: "todo-reason"
}, Bn = {
  key: 2,
  class: "todo-err"
}, Pn = {
  key: 3,
  class: "todo-edit-row"
}, zn = { class: "todo-ops" }, Rn = ["disabled", "onClick"], An = ["disabled", "onClick"], Nn = ["disabled", "onClick"], Tn = ["disabled", "onClick"], Vn = {
  key: 6,
  class: "todo-empty"
}, On = /* @__PURE__ */ ot({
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
  setup(v, { emit: _ }) {
    const p = v, w = _, y = C(null), B = C(null), L = V(() => B.value?.id === p.latestRun?.id ? B.value : p.latestRun);
    ke(
      () => p.latestRun,
      (a, n) => {
        a?.id !== n?.id ? (B.value = null, x.value = "", W.value = void 0, T.value = !1) : a && (a.organizerRevision || 0) >= (B.value?.organizerRevision || 0) && (B.value = a);
      }
    );
    const I = C("step");
    ke(
      () => p.employeeId,
      () => {
        y.value = null, W.value = void 0;
      }
    );
    const T = C(!1), { panelRef: R, headerRef: U, initialStyle: M, onHeaderPointerDown: j } = At({
      windowId: "organizer-approval",
      managed: !1,
      defaultWidth: 1140,
      defaultHeight: 740,
      minWidth: 360,
      minHeight: 320
    }), m = C(null), D = C(null), u = C(""), P = C(""), W = C(void 0), S = C(""), K = C(!1), J = C(""), Q = C(""), x = C(""), z = C(""), g = C({ x: 110, y: 90, visible: !1 }), Z = C(0);
    let ee = null;
    const f = V(
      () => !!p.running || !L.value && !!(y.value?.active && y.value?.employeeId === p.employeeId)
    ), k = V(() => L.value?.organizerSnapshot && !f.value ? L.value.organizerSnapshot : y.value?.employeeId === p.employeeId && y.value.organizerSnapshot || null), F = V(() => f.value ? y.value?.employeeId === p.employeeId ? y.value.organizerSteps || [] : [] : L.value ? L.value.planSteps || [] : y.value?.organizerSteps || []), A = V(() => {
      const a = JSON.parse(JSON.stringify(F.value)), n = a.find((t) => t.id === x.value);
      return n && (n.params.folderName = z.value), ma(a), a;
    }), ae = V(
      () => W.value || S.value || void 0
    ), de = V(() => ae.value && A.value.find((a) => a.id === ae.value) || null), ge = V(() => I.value === "actual" ? /* @__PURE__ */ new Set() : I.value === "step" && de.value ? ["pending", "error"].includes(de.value.status) ? /* @__PURE__ */ new Set([de.value.id]) : /* @__PURE__ */ new Set() : new Set(A.value.filter((a) => ["pending", "error"].includes(a.status)).map((a) => a.id))), st = V(() => {
      const a = de.value;
      return I.value === "step" && a && ["pending", "error"].includes(a.status) && (a.type === "remove_folder" || a.type === "merge_folders") ? A.value.map((n) => n.id === a.id ? { ...n, status: "skipped" } : n) : A.value;
    }), oe = V(() => k.value ? Pt(
      k.value,
      st.value,
      I.value === "step" ? ae.value : void 0,
      I.value === "actual" ? "actual" : "proposal"
    ) : { bookmarkFolders: [], warnings: [] }), it = V(() => k.value ? Pt(k.value, A.value, void 0, "actual") : { bookmarkFolders: [], warnings: [] }), Oe = V(() => F.value.some((a) => a.status === "applying" || a.status === "undoing")), ve = V(() => {
      const a = oe.value.bookmarkFolders, n = new Set(a.map((c) => c.id)), t = a.filter((c) => !c.parentId || c.parentId === "0" || !n.has(c.parentId));
      return t.length ? t : a.slice(0, 1);
    });
    ke(
      ve,
      (a) => {
        a.length && (!u.value || !a.some((n) => n.id === u.value)) && (u.value = a[0].id);
      },
      { immediate: !0 }
    );
    const ue = V(
      () => ve.value.find((a) => a.id === u.value) || ve.value[0] || null
    );
    ke(
      [() => u.value, () => I.value],
      () => {
        P.value && !oe.value.bookmarkFolders.some((a) => a.id === P.value) && (P.value = "");
      }
    );
    const ne = V(() => {
      const a = ue.value;
      return a ? oe.value.bookmarkFolders.filter((n) => n.parentId === a.id) : [];
    });
    function Se(a, n) {
      const t = oe.value.bookmarkFolders;
      let c = t.find((h) => h.id === a || h.title === a);
      const $ = /* @__PURE__ */ new Set();
      for (; c && c.parentId && c.parentId !== n && !$.has(c.id); ) {
        $.add(c.id);
        const h = t.find((E) => E.id === c.parentId);
        if (!h) break;
        c = h;
      }
      return c && c.parentId === n ? c.id : "";
    }
    function Ee(a) {
      const n = oe.value.bookmarkFolders, t = new Set(ve.value.map((h) => h.id));
      let c = n.find((h) => h.id === a || h.title === a);
      const $ = /* @__PURE__ */ new Set();
      for (; c && !t.has(c.id) && c.parentId && !$.has(c.id); )
        $.add(c.id), c = n.find((h) => h.id === c.parentId);
      return c && t.has(c.id) ? c.id : "";
    }
    const be = V(() => {
      const a = ue.value;
      if (!a) return [];
      const n = oe.value.bookmarkFolders, t = it.value.bookmarkFolders.find((G) => G.id === a.id), c = /* @__PURE__ */ new Map(), $ = ge.value;
      for (const G of A.value) {
        if (G.type !== "move_bookmark" || !$.has(G.id)) continue;
        let H = G.params;
        try {
          H = Ce(G, A.value);
        } catch {
          continue;
        }
        if (!H.bookmarkId || !H.targetFolder) continue;
        const Y = n.find(($e) => $e.id === H.targetFolder || $e.title === H.targetFolder);
        if (!Y) continue;
        const se = Se(Y.id, a.id);
        se && c.set(H.bookmarkId, {
          targetFolderTitle: Y.title,
          rootFolderId: se,
          stepId: G.id
        });
      }
      const h = [], E = /* @__PURE__ */ new Set();
      for (const G of t?.items || []) {
        const H = c.get(G.id);
        if (H)
          h.push({
            id: G.id,
            title: G.title,
            url: G.url,
            badge: "moved",
            pendingTargetFolder: H.targetFolderTitle,
            pendingRootFolderId: H.rootFolderId,
            stepId: H.stepId
          }), E.add(G.id);
        else {
          const Y = a.items.find((se) => se.id === G.id);
          Y && (h.push({ id: Y.id, title: Y.title, url: Y.url, badge: Y.badge }), E.add(G.id));
        }
      }
      for (const G of a.items)
        E.has(G.id) || (h.push({ id: G.id, title: G.title, url: G.url, badge: G.badge }), E.add(G.id));
      return h;
    });
    function Ue(a) {
      const t = oe.value.bookmarkFolders.filter(($) => $.parentId === a.id), c = [...a.items];
      for (const $ of t)
        for (const h of $.items) {
          if (c.length >= 9) break;
          c.push(h);
        }
      return {
        title: a.title,
        preview: c.slice(0, 9),
        count: a.items.length + t.length
      };
    }
    const le = V(
      () => P.value && oe.value.bookmarkFolders.find((a) => a.id === P.value) || null
    ), je = V(
      () => le.value ? oe.value.bookmarkFolders.filter((a) => a.parentId === le.value?.id) : []
    );
    function he(a) {
      u.value = a, P.value = "";
    }
    function Le(a) {
      P.value = P.value === a ? "" : a;
    }
    function rt() {
      const a = le.value?.parentId;
      !a || a === ue.value?.id || a === "0" ? P.value = "" : P.value = a;
    }
    const me = C([]);
    function Ge(a, n, t, c, $) {
      const h = n.getBoundingClientRect(), E = t.getBoundingClientRect();
      if (h.width <= 0 || E.width <= 0) return null;
      const G = h.left - c.left + h.width * 0.5, H = h.top - c.top + Math.min(h.height * 0.36, 30), Y = E.left - c.left + E.width * 0.5, se = E.top - c.top + Math.min(E.height * 0.38, t.classList.contains("size-large") ? 68 : 30), $e = Y - G, Ie = se - H, qe = Math.hypot($e, Ie);
      if (qe < 10) return null;
      const Ot = (G + Y) * 0.5, Ut = Math.max(18, Math.min(46, qe * 0.22)), mt = Ot + (Ie > 20 ? -12 : Ie < -20 ? 12 : 0), ft = Math.max(6, Math.min(H, se) - Ut), bt = mt - G, ht = ft - H, _t = Math.hypot(bt, ht) || 1, wt = Math.min(18, qe * 0.22), $t = G + bt / _t * wt, It = H + ht / _t * wt, Ct = Y - mt, St = se - ft, Ft = Math.hypot(Ct, St) || 1, jt = t.classList.contains("size-large"), Mt = Math.min(jt ? 42 : 25, qe * 0.32), xt = Y - Ct / Ft * Mt, Et = se - St / Ft * Mt;
      return {
        id: a,
        path: `M ${$t.toFixed(1)} ${It.toFixed(1)} Q ${mt.toFixed(1)} ${ft.toFixed(1)} ${xt.toFixed(1)} ${Et.toFixed(1)}`,
        sx: Number($t.toFixed(1)),
        sy: Number(It.toFixed(1)),
        ex: Number(xt.toFixed(1)),
        ey: Number(Et.toFixed(1)),
        focused: $
      };
    }
    function Be() {
      const a = D.value;
      if (!a) {
        me.value = [];
        return;
      }
      const n = a.getBoundingClientRect();
      if (n.width <= 0 || n.height <= 0) {
        me.value = [];
        return;
      }
      const t = [], c = ge.value;
      for (const h of be.value) {
        if (!h.pendingRootFolderId) continue;
        const E = Array.from(a.querySelectorAll("[data-peek-bm-item]")).find((se) => se.dataset.peekBmItem === h.id), G = Array.from(a.querySelectorAll("[data-peek-bm-id]")).find((se) => se.dataset.peekBmId === h.pendingRootFolderId);
        if (!E || !G) continue;
        const H = !!(ae.value && ae.value === h.stepId) || Me.value?.bookmarkId === h.id, Y = Ge(`bm:${h.id}->${h.pendingRootFolderId}`, E, G, n, H);
        Y && t.push(Y);
      }
      const $ = ue.value?.id;
      for (const h of A.value) {
        if (h.type !== "merge_folders" || !c.has(h.id) || !$) continue;
        let E = h.params;
        try {
          E = Ce(h, A.value);
        } catch {
          continue;
        }
        if (!E.sourceFolder || !E.targetFolder) continue;
        const G = Se(E.targetFolder, $) || E.targetFolder, H = Array.from(a.querySelectorAll("[data-peek-bm-id]")).find((Ie) => Ie.dataset.peekBmId === E.sourceFolder), Y = Array.from(a.querySelectorAll("[data-peek-bm-id]")).find((Ie) => Ie.dataset.peekBmId === G);
        if (!H || !Y || H === Y) continue;
        const se = ae.value === h.id, $e = Ge(`bm-merge:${E.sourceFolder}->${E.targetFolder}`, H, Y, n, se);
        $e && t.push($e);
      }
      me.value = t;
    }
    const Fe = V(() => F.value.filter((a) => a.status === "pending" || a.status === "error").length), dt = V(() => F.value.filter((a) => a.status === "applied").length), _e = V(() => y.value?.employeeId === p.employeeId && y.value?.timelineSteps?.length ? y.value.timelineSteps : []), pe = V(() => de.value), we = V(() => f.value && y.value?.cursorLabel ? y.value.cursorLabel : pe.value ? pe.value.title : "");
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
    const fe = V(() => {
      const a = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), t = ge.value;
      for (const c of A.value) {
        if (!t.has(c.id)) continue;
        let $ = c.params;
        try {
          $ = Ce(c, A.value);
        } catch {
          continue;
        }
        if (c.type === "rename_folder" && $.sourceFolder) {
          const h = $.newName || "";
          h && a.set($.sourceFolder, { text: `→ ${h}`, kind: "rename" });
        } else if (c.type === "remove_folder" && $.sourceFolder)
          a.set($.sourceFolder, { text: "× 待移除", kind: "remove" });
        else if (c.type === "merge_folders" && $.sourceFolder) {
          const h = oe.value.bookmarkFolders.find((E) => E.id === $.targetFolder || E.title === $.targetFolder);
          a.set($.sourceFolder, { text: `→ 并入「${h?.title || $.targetBookmarkPath || ""}」`, kind: "merge" });
        } else if (c.type === "rename_link" && $.newName && $.bookmarkId)
          n.set($.bookmarkId, `✎ ${$.newName}`);
        else if (c.type === "move_bookmark" && $.bookmarkId && $.targetFolder) {
          const h = oe.value.bookmarkFolders.find((E) => E.id === $.targetFolder || E.title === $.targetFolder);
          h && n.set($.bookmarkId, `→ ${h.title}`);
        }
      }
      return { bookmarkFolders: a, bookmarkLinks: n };
    }), Me = V(() => {
      if (!pe.value) return null;
      try {
        return Ce(pe.value, A.value);
      } catch {
        return pe.value.params;
      }
    });
    function De(a, n) {
      const t = Me.value;
      return t ? t.targetFolder === a || t.targetFolder === n || t.folderName === n || t.parentBookmarkId === a || t.sourceFolder === a || t.sourceFolder === n : !1;
    }
    function xe(a) {
      const n = Me.value;
      return n ? !!n.bookmarkId && n.bookmarkId === a : !1;
    }
    function ct() {
      const a = m.value;
      if (!a) return null;
      if (!f.value && pe.value) {
        const t = pe.value, c = Me.value || t.params;
        if (t.type === "rename_link" && c.bookmarkId) {
          const h = Array.from(a.querySelectorAll("[data-peek-bm-item]")).find((E) => E.dataset.peekBmItem === c.bookmarkId);
          if (h) return h;
        }
        if (t.type === "move_bookmark" && c.bookmarkId) {
          const h = Array.from(a.querySelectorAll("[data-peek-bm-item]")).find((E) => E.dataset.peekBmItem === c.bookmarkId);
          if (h) return h;
        }
        const $ = t.type === "create_bookmark_folder" ? `new:${t.id}` : c.sourceFolder || c.targetFolder || c.folderName;
        if ($) {
          const h = Array.from(a.querySelectorAll("[data-peek-bm-id]")).find((E) => E.dataset.peekBmId === $ || E.dataset.peekBmFolder === $);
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
      const n = y.value?.cursorTarget;
      return n && n !== "org-approval" ? a.querySelector(`[data-peek-target="${n}"]`) : null;
    }
    async function Pe() {
      await zt(), Be();
      const a = m.value;
      if (!a || !k.value && !f.value) {
        g.value.visible = !1;
        return;
      }
      const n = a.getBoundingClientRect();
      if (n.width <= 0 || n.height <= 0) return;
      if (f.value && y.value?.cursorTarget === "org-approval") {
        g.value = {
          x: Math.max(24, Math.round(n.width - 190)),
          y: 78,
          visible: !!we.value
        }, Z.value++;
        return;
      }
      const t = ct();
      if (!t) {
        g.value = {
          x: Math.round(n.width * 0.42),
          y: Math.round(n.height * 0.36),
          visible: !!we.value
        };
        return;
      }
      const c = t.getBoundingClientRect(), $ = Math.max(18, Math.min(n.width - 170, c.left - n.left + Math.min(c.width * 0.48, 72))), h = Math.max(46, Math.min(n.height - 42, c.top - n.top + Math.min(c.height * 0.52, 42)));
      g.value = { x: Math.round($), y: Math.round(h), visible: !0 }, Z.value++;
    }
    ke(
      [
        ue,
        P,
        I,
        ae,
        A,
        f,
        () => y.value?.cursorTarget,
        () => y.value?.cursorLabel
      ],
      () => {
        Pe();
      },
      { immediate: !0 }
    );
    function ze(a) {
      W.value = a.id;
      let n = a.params;
      try {
        n = Ce(a, A.value);
      } catch {
      }
      const t = k.value?.bookmarks.find((E) => E.id === n.bookmarkId), c = n.sourceFolder || n.targetFolder || n.folderName || n.parentBookmarkId || t?.parentId, $ = c ? Ee(c) : t?.parentId ? Ee(t.parentId) : "";
      $ && u.value !== $ && he($);
      const h = oe.value.bookmarkFolders;
      if (a.type === "rename_link" && t?.parentId && t.parentId !== $ && t.parentId !== "0")
        P.value = t.parentId;
      else if (a.type === "move_bookmark" && n.targetFolder) {
        const E = h.find((H) => H.id === n.targetFolder || H.title === n.targetFolder);
        !(!t || !t.parentId || t.parentId === $ || t.parentId === "0") || E && E.parentId !== $ ? P.value = E?.id || "" : P.value = "";
      } else if (a.type === "create_bookmark_folder" && n.parentBookmarkId && n.parentBookmarkId !== $ && n.parentBookmarkId !== "0")
        P.value = n.parentBookmarkId;
      else if (n.sourceFolder) {
        const E = h.find((G) => G.id === n.sourceFolder);
        P.value = E && E.parentId && E.parentId !== $ && E.parentId !== "0" ? E.parentId : "";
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
      if (!(!L.value?.id || S.value || K.value || f.value || !["pending", "error"].includes(a.status))) {
        S.value = a.id, Q.value = "", J.value = "";
        try {
          const n = x.value === a.id && a.type === "create_bookmark_folder" ? { folderName: z.value } : void 0, t = await re(
            typeof chrome > "u" ? null : chrome.runtime,
            "apply-plan-step",
            {
              runId: L.value.id,
              stepId: a.id,
              ...n ? { patch: n } : {}
            }
          );
          B.value = t.run, x.value = "", J.value = t?.note || `已生效：${a.title}`, w("updated");
        } catch (n) {
          Q.value = n instanceof Error ? n.message : "执行步骤失败。", await Ae();
        } finally {
          S.value = "";
        }
      }
    }
    async function pt(a) {
      if (!(!L.value?.id || S.value || K.value || f.value || !["pending", "error", "skipped"].includes(a.status))) {
        S.value = a.id, Q.value = "";
        try {
          const n = await re(
            typeof chrome > "u" ? null : chrome.runtime,
            "skip-plan-step",
            { runId: L.value.id, stepId: a.id }
          );
          B.value = n.run, x.value === a.id && (x.value = ""), J.value = n.note, w("updated");
        } catch (n) {
          Q.value = n instanceof Error ? n.message : "更新状态失败。";
        } finally {
          S.value = "";
        }
      }
    }
    async function Re() {
      if (!L.value?.id || K.value || S.value || f.value || Oe.value || x.value) return;
      if (!T.value) {
        T.value = !0;
        return;
      }
      T.value = !1;
      const a = L.value.id, n = F.value.filter((c) => c.status === "pending" || c.status === "error");
      if (!n.length) return;
      K.value = !0, Q.value = "", J.value = "";
      let t = 0;
      try {
        for (const c of n) {
          S.value = c.id, ze(c);
          try {
            const $ = await re(
              typeof chrome > "u" ? null : chrome.runtime,
              "apply-plan-step",
              { runId: a, stepId: c.id }
            );
            B.value = $.run, t++;
          } catch ($) {
            Q.value = `已生效 ${t} 步，第 #${c.order} 步停止：${$ instanceof Error ? $.message : "失败"}`, await Ae();
            break;
          }
        }
        w("updated"), t > 0 && !Q.value && (J.value = `已依次生效全部 ${t} 步，新标签页与书签已同步更新！`);
      } finally {
        S.value = "", K.value = !1;
      }
    }
    async function Ae() {
      try {
        const n = (await re(typeof chrome > "u" ? null : chrome.runtime, "list", {})).runs.find((t) => t.id === L.value?.id);
        n && (B.value = n);
      } catch {
      }
      w("updated");
    }
    async function We(a) {
      if (!(!L.value || S.value || K.value || f.value)) {
        S.value = a.id, Q.value = "";
        try {
          const n = await re(
            typeof chrome > "u" ? null : chrome.runtime,
            "undo-plan-step",
            { runId: L.value.id, stepId: a.id }
          );
          B.value = n.run, J.value = n.note, w("updated");
        } catch (n) {
          Q.value = n instanceof Error ? n.message : "撤销失败。", await Ae();
        } finally {
          S.value = "";
        }
      }
    }
    function Ne(a) {
      R.value && !a.composedPath().includes(R.value) && !S.value && !K.value && w("close");
    }
    function r(a) {
      a.key === "Escape" && !S.value && !K.value && w("close");
    }
    async function o() {
      if (!(typeof chrome > "u" || !chrome.storage?.local))
        try {
          const n = (await chrome.storage.local.get(ye))?.[ye];
          n && n.employeeId === p.employeeId && n.mode === "organizer" && (y.value = n);
        } catch {
        }
    }
    function l(a, n) {
      if (n === "local" && a[ye]?.newValue) {
        const t = a[ye].newValue;
        t.employeeId === p.employeeId && t.mode === "organizer" && (y.value = t);
      }
    }
    return at(() => {
      document.addEventListener("pointerdown", Ne), document.addEventListener("keydown", r), window.addEventListener("resize", Be), o(), typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.addListener(l), ee = setInterval(() => {
        p.running && !document.hidden && o();
      }, 450);
    }), nt(() => {
      document.removeEventListener("pointerdown", Ne), document.removeEventListener("keydown", r), window.removeEventListener("resize", Be), typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.removeListener(l), ee && clearInterval(ee);
    }), (a, n) => (s(), Te(Rt, { to: "body" }, [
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
          ref: U,
          class: "org-head",
          onPointerdown: n[3] || (n[3] = //@ts-ignore
          (...t) => ce(j) && ce(j)(...t))
        }, [
          e("div", ka, [
            e("span", {
              class: N(["org-dot", { live: f.value }])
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
              onClick: n[0] || (n[0] = (t) => w("reloadExtension"))
            }, " 🔄 热重载扩展 ")) : b("", !0),
            e("button", {
              type: "button",
              class: "org-btn primary",
              disabled: f.value || !!S.value || K.value,
              onClick: n[1] || (n[1] = (t) => w("runNow", v.employeeId))
            }, d(f.value ? "盘点规划中…" : "↻ 重新盘点提案"), 9, ha),
            e("button", {
              type: "button",
              class: "org-btn subtle",
              disabled: !!S.value || K.value,
              "aria-label": "关闭审批窗",
              onClick: n[2] || (n[2] = (t) => w("close"))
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
              n[14] || (n[14] = e("div", {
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
                    "aria-selected": I.value === "step",
                    class: N({ active: I.value === "step" }),
                    title: "悬停或执行某一步时，仅隔离展示这一步及其前置效果",
                    onClick: n[4] || (n[4] = (t) => I.value = "step")
                  }, " 跟随单步 ", 10, Sa),
                  e("button", {
                    type: "button",
                    role: "tab",
                    "aria-selected": I.value === "proposal",
                    class: N({ active: I.value === "proposal" }),
                    title: "预览全部待生效步骤叠加后的最终状态",
                    onClick: n[5] || (n[5] = (t) => I.value = "proposal")
                  }, " 全案终态 ", 10, Fa),
                  e("button", {
                    type: "button",
                    role: "tab",
                    "aria-selected": I.value === "actual",
                    class: N({ active: I.value === "actual" }),
                    title: "仅展示目前已写入 Chrome 的真实状态",
                    onClick: n[6] || (n[6] = (t) => I.value = "actual")
                  }, " 当前真实 ", 10, Ma)
                ]),
                e("span", {
                  class: "org-flow-hint",
                  "data-mode": I.value === "step" ? "step" : "flow"
                }, [
                  n[13] || (n[13] = e("i", {
                    class: "hint-dash",
                    "aria-hidden": "true"
                  }, null, -1)),
                  e("span", null, d(I.value === "actual" ? "当前已生效现状" : "虚线指向待操作目标"), 1)
                ], 8, xa)
              ])
            ]),
            e("div", {
              class: "stage-scroll",
              onScroll: n[9] || (n[9] = (t) => {
                Pe();
              })
            }, [
              (s(!0), i(O, null, q(oe.value.warnings, (t) => (s(), i("p", {
                key: t,
                class: "step-toast err"
              }, d(t), 1))), 128)),
              k.value ? (s(), i("div", Ba, [
                e("div", Pa, [
                  (s(!0), i(O, null, q(ve.value, (t) => (s(), i("button", {
                    key: t.id,
                    type: "button",
                    class: N(["part-tab", { active: ue.value?.id === t.id, isNew: t.badge === "new", isApplied: t.badge === "applied" }]),
                    "data-peek-bm-folder": t.title,
                    "data-peek-bm-id": t.id,
                    onClick: (c) => he(t.id)
                  }, [
                    e("span", null, d(t.title), 1),
                    t.badge === "new" ? (s(), i("em", Ra, "+待建")) : t.badge === "applied" ? (s(), i("em", Aa, "✓已生效")) : b("", !0)
                  ], 10, za))), 128))
                ]),
                ue.value ? (s(), i("div", Na, [
                  e("div", {
                    ref_key: "gridWrapRef",
                    ref: D,
                    class: "grid-stage-wrap"
                  }, [
                    ne.value.length || be.value.length ? (s(), i("div", Ta, [
                      (s(!0), i(O, null, q(ne.value, (t) => (s(), i("div", {
                        key: t.id,
                        class: N(["launcher-folder size-small", [
                          t.badge ? `peek-${t.badge}` : "",
                          De(t.id, t.title) ? "peek-focus" : "",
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
                              class: N(["peek-corner-badge", fe.value.bookmarkFolders.get(t.id).kind])
                            }, d(fe.value.bookmarkFolders.get(t.id).text), 3)) : t.badge ? (s(), i("span", {
                              key: 1,
                              class: N(["peek-corner-badge", t.badge])
                            }, d(t.badge === "applied" ? "✓已建" : "+待建"), 3)) : b("", !0)
                          ]),
                          _: 2
                        }, 1032, ["folder"])
                      ], 42, Va))), 128)),
                      (s(!0), i(O, null, q(be.value, (t) => (s(), i("a", {
                        href: ce(Bt)(t.url) || void 0,
                        target: "_blank",
                        rel: "noreferrer",
                        key: t.id,
                        class: N(["launcher-link", [
                          t.pendingTargetFolder ? "peek-moving-out" : t.badge ? `peek-${t.badge}` : "",
                          xe(t.id) ? "peek-focus" : ""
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
                              class: N(["peek-corner-badge", t.badge])
                            }, d(t.badge === "applied" ? "✓" : "移入"), 3)) : b("", !0)
                          ]),
                          _: 2
                        }, 1032, ["link"])
                      ], 10, Oa))), 128))
                    ])) : (s(), i("p", Ga, " 该书签栏板块下暂无目录或书签。 ")),
                    me.value.length ? (s(), i("svg", Da, [
                      n[18] || (n[18] = e("defs", null, [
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
                      (s(!0), i(O, null, q(me.value, (t) => (s(), i("g", {
                        key: t.id,
                        class: N({ focused: t.focused })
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
                        n[19] || (n[19] = e("span", {
                          class: "org-folder-icon-btn plus",
                          "aria-hidden": "true"
                        }, "+", -1)),
                        e("button", {
                          type: "button",
                          class: "org-folder-icon-btn close",
                          title: "关闭文件夹",
                          "aria-label": "关闭文件夹",
                          onClick: n[8] || (n[8] = (t) => P.value = "")
                        }, " × ")
                      ])
                    ]),
                    e("div", en, [
                      je.value.length || le.value.items.length ? (s(), i("div", tn, [
                        (s(!0), i(O, null, q(je.value, (t) => (s(), i("div", {
                          key: t.id,
                          class: N(["launcher-folder size-small", [t.badge ? `peek-${t.badge}` : "", De(t.id, t.title) ? "peek-focus" : ""]]),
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
                                class: N(["peek-corner-badge", t.badge])
                              }, d(t.badge === "applied" ? "✓已建" : "+待建"), 3)) : b("", !0)
                            ]),
                            _: 2
                          }, 1032, ["folder"])
                        ], 42, on))), 128)),
                        (s(!0), i(O, null, q(le.value.items, (t) => (s(), i("a", {
                          href: ce(Bt)(t.url) || void 0,
                          target: "_blank",
                          rel: "noreferrer",
                          key: t.id,
                          class: N(["launcher-link", [t.badge ? `peek-${t.badge}` : "", xe(t.id) ? "peek-focus" : ""]]),
                          "data-peek-bm-item": t.id,
                          title: `${t.title}
${t.url}`
                        }, [
                          He(Ye, { link: t }, {
                            default: Je(() => [
                              fe.value.bookmarkLinks.get(t.id) ? (s(), i("span", nn, d(fe.value.bookmarkLinks.get(t.id)), 1)) : t.badge ? (s(), i("span", {
                                key: 1,
                                class: N(["peek-corner-badge", t.badge])
                              }, d(t.badge === "applied" ? "✓" : "移入"), 3)) : b("", !0)
                            ]),
                            _: 2
                          }, 1032, ["link"])
                        ], 10, an))), 128))
                      ])) : (s(), i("p", ln, "暂无书签，审批移入后将在此处显示"))
                    ])
                  ])) : b("", !0)
                ])) : b("", !0)
              ])) : (s(), i("div", Ea, [
                n[15] || (n[15] = e("div", { class: "empty-icon" }, "🧭", -1)),
                n[16] || (n[16] = e("h4", null, "准备就绪 · 点击右上角开始盘点", -1)),
                n[17] || (n[17] = e("p", null, "专员会只读读取你的浏览器书签树，并在右侧生成类似 Todoist 的待审批列表。", -1)),
                e("button", {
                  type: "button",
                  class: "org-btn primary",
                  disabled: f.value,
                  onClick: n[7] || (n[7] = (t) => w("runNow", v.employeeId))
                }, d(f.value ? "盘点中…" : "▶ 开始生成整理提案"), 9, La)
              ]))
            ], 32),
            g.value.visible && we.value ? (s(), i("div", {
              key: 0,
              class: "peek-cursor",
              style: et({ transform: `translate3d(${g.value.x}px, ${g.value.y}px, 0)` })
            }, [
              (s(), i("span", {
                key: Z.value,
                class: "peek-cursor-ripple"
              })),
              n[20] || (n[20] = e("svg", {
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
              e("span", sn, d(we.value), 1)
            ], 4)) : b("", !0)
          ], 512),
          e("aside", rn, [
            e("div", dn, [
              e("div", null, [
                n[21] || (n[21] = e("strong", null, "整理待办清单", -1)),
                e("small", null, "点击圆圈才生效 · 待批 " + d(Fe.value) + " · 已生效 " + d(dt.value), 1)
              ]),
              Fe.value > 0 && !f.value ? (s(), i("button", {
                key: 0,
                type: "button",
                class: "apply-all-btn",
                disabled: K.value || !!S.value || Oe.value || !!x.value,
                onClick: Re
              }, d(K.value ? "执行中…" : `全部生效 (${Fe.value})`), 9, un)) : b("", !0)
            ]),
            T.value ? (s(), i("div", cn, [
              e("span", null, "将按顺序执行剩余 " + d(Fe.value) + " 步（已跳过项不执行）。", 1),
              e("div", vn, [
                e("button", {
                  type: "button",
                  class: "org-btn primary",
                  onClick: Re
                }, "确认全部生效"),
                e("button", {
                  type: "button",
                  class: "org-btn subtle",
                  onClick: n[10] || (n[10] = (t) => T.value = !1)
                }, "取消")
              ])
            ])) : b("", !0),
            v.generationError ? (s(), i("p", pn, "提案生成失败：" + d(v.generationError), 1)) : b("", !0),
            J.value ? (s(), i("p", mn, d(J.value), 1)) : b("", !0),
            Q.value ? (s(), i("p", fn, d(Q.value), 1)) : b("", !0),
            f.value && _e.value.length ? (s(), i("div", kn, [
              (s(!0), i(O, null, q(_e.value, (t, c) => (s(), i("div", {
                key: c,
                class: "live-step-row"
              }, [
                n[22] || (n[22] = e("span", { class: "live-dot" }, null, -1)),
                e("span", null, d(t), 1)
              ]))), 128))
            ])) : b("", !0),
            F.value.length ? (s(), i("div", yn, [
              (s(!0), i(O, null, q(A.value, (t) => (s(), i("article", {
                key: t.id,
                class: N(["todo-item", [t.status, { active: W.value === t.id }]]),
                onMouseenter: (c) => ze(t),
                onMouseleave: n[12] || (n[12] = (c) => W.value = void 0)
              }, [
                e("button", {
                  type: "button",
                  class: "todo-check",
                  disabled: !!S.value || K.value || f.value || !["pending", "error"].includes(t.status),
                  title: t.status === "applied" ? "已写入生效" : "点击立即生效这一步",
                  onClick: (c) => Ke(t)
                }, [
                  S.value === t.id ? (s(), i("span", hn, "…")) : t.status === "applied" ? (s(), i("span", _n, "✓")) : b("", !0)
                ], 8, bn),
                e("div", {
                  class: "todo-main",
                  onClick: (c) => ze(t)
                }, [
                  e("div", $n, [
                    e("span", In, "#" + d(t.order), 1),
                    e("span", {
                      class: N(["type-tag", t.type])
                    }, d(ut(t)), 3),
                    t.status === "applied" ? (s(), i("span", Cn, "✓ 已生效")) : t.status === "skipped" ? (s(), i("span", Sn, "已跳过")) : t.status === "undone" ? (s(), i("span", Fn, "已撤销")) : t.status === "applying" || t.status === "undoing" ? (s(), i("span", Mn, "未完成")) : b("", !0)
                  ]),
                  e("div", xn, d(t.title), 1),
                  t.dependsOn?.length ? (s(), i("p", En, " 前置步骤：" + d(t.dependsOn.map((c) => `#${F.value.find(($) => $.id === c)?.order || "?"}`).join("、")), 1)) : b("", !0),
                  t.reason ? (s(), i("p", Ln, d(t.reason), 1)) : b("", !0),
                  t.errorMessage && !Q.value.includes(t.errorMessage) ? (s(), i("p", Bn, d(t.errorMessage), 1)) : b("", !0),
                  x.value === t.id ? (s(), i("div", Pn, [
                    X(e("input", {
                      "onUpdate:modelValue": n[11] || (n[11] = (c) => z.value = c),
                      type: "text",
                      maxlength: "40",
                      placeholder: "修改名称"
                    }, null, 512), [
                      [
                        ie,
                        z.value,
                        void 0,
                        { trim: !0 }
                      ]
                    ])
                  ])) : b("", !0),
                  e("div", zn, [
                    t.status === "applied" && t.undo ? (s(), i("button", {
                      key: 0,
                      type: "button",
                      class: "op-btn subtle",
                      disabled: !!S.value || K.value || f.value,
                      onClick: (c) => We(t)
                    }, " ↶ 撤销此步 ", 8, Rn)) : ["pending", "error", "skipped"].includes(t.status) ? (s(), i(O, { key: 1 }, [
                      e("button", {
                        type: "button",
                        class: "op-btn apply",
                        disabled: !!S.value || K.value || f.value || t.status === "skipped",
                        onClick: (c) => Ke(t)
                      }, d(S.value === t.id ? "写入中…" : "点击生效"), 9, An),
                      t.status !== "skipped" && t.type === "create_bookmark_folder" ? (s(), i("button", {
                        key: 0,
                        type: "button",
                        class: "op-btn",
                        disabled: !!S.value || K.value || f.value,
                        onClick: (c) => vt(t)
                      }, d(x.value === t.id ? "完成编辑" : "改名"), 9, Nn)) : b("", !0),
                      e("button", {
                        type: "button",
                        class: "op-btn subtle",
                        disabled: !!S.value || K.value || f.value,
                        onClick: (c) => pt(t)
                      }, d(t.status === "skipped" ? "恢复" : "跳过"), 9, Tn)
                    ], 64)) : b("", !0)
                  ])
                ], 8, wn)
              ], 42, gn))), 128))
            ])) : f.value ? b("", !0) : (s(), i("div", Vn, [...n[23] || (n[23] = [
              e("p", null, "暂无待审批建议", -1),
              e("small", null, "点右上角「↻ 重新盘点提案」生成整理步骤，或调整专员提示词后重试。", -1)
            ])]))
          ])
        ])
      ], 12, fa)
    ]));
  }
}), Un = /* @__PURE__ */ lt(On, [["__scopeId", "data-v-5d30fc90"]]), jn = ["aria-label"], Gn = { class: "sf-head-left" }, Dn = { class: "sf-body" }, Kn = { class: "sf-search-card" }, Wn = { class: "sf-search-foot" }, qn = { class: "sf-examples" }, Hn = ["onClick"], Jn = ["disabled"], Qn = {
  key: 0,
  class: "sf-error",
  role: "alert"
}, Yn = {
  key: 1,
  class: "sf-history-strip"
}, Xn = ["onClick"], Zn = {
  key: 2,
  class: "sf-results"
}, el = { class: "sf-summary-bar" }, tl = {
  key: 0,
  class: "sf-section"
}, ol = { class: "sf-grid" }, al = { class: "sf-card-top" }, nl = ["src"], ll = { class: "sf-card-title" }, sl = { class: "sf-reason" }, il = { class: "sf-card-actions" }, rl = { class: "sf-url" }, dl = ["href"], ul = {
  key: 1,
  class: "sf-section"
}, cl = { class: "sf-grid" }, vl = { class: "sf-card-top" }, pl = ["src"], ml = { class: "sf-card-title" }, fl = { class: "sf-reason" }, kl = { class: "sf-card-actions" }, yl = ["disabled", "onClick"], gl = ["href"], bl = {
  key: 3,
  class: "sf-empty"
}, hl = /* @__PURE__ */ ot({
  __name: "SiteFinderModal",
  props: {
    employeeId: {},
    employeeName: {},
    recentRuns: {}
  },
  emits: ["close", "updated"],
  setup(v, { emit: _ }) {
    const p = v, w = _, { panelRef: y, headerRef: B, initialStyle: L, onHeaderPointerDown: I } = At({
      windowId: "site-finder-modal",
      managed: !1,
      defaultWidth: 860,
      defaultHeight: 620,
      minWidth: 360,
      minHeight: 320
    }), T = C(""), R = C(!1), U = C(""), M = C({}), j = C(null), m = C(""), D = V(
      () => p.recentRuns.filter((x) => x.employeeId === p.employeeId && x.kind === "site-finder" && x.siteFinderResult).slice(0, 8)
    );
    ke(
      D,
      (x) => {
        !j.value && x[0]?.siteFinderResult && (j.value = x[0].siteFinderResult, m.value = x[0].engine, !T.value && x[0].siteFinderQuery && (T.value = x[0].siteFinderQuery));
      },
      { immediate: !0 }
    );
    const u = [
      "之前存过一个免费生成 SVG 波浪背景的英文网站",
      "书签里有个看开源论文和 AI 模型排行榜的站",
      "书签里有个租算力或者跑机器人仿真的控制台"
    ];
    async function P(x) {
      const z = (x ?? T.value).trim();
      if (!(!z || R.value)) {
        x && (T.value = x), R.value = !0, U.value = "";
        try {
          const g = await re(
            typeof chrome > "u" ? null : chrome.runtime,
            "run-site-finder",
            { employeeId: p.employeeId, query: z }
          );
          g?.record?.siteFinderResult && (j.value = g.record.siteFinderResult, m.value = g.record.engine), w("updated");
        } catch (g) {
          U.value = g instanceof Error ? g.message : "找站执行失败，请稍后重试。";
        } finally {
          R.value = !1;
        }
      }
    }
    async function W(x, z) {
      try {
        const g = await Xt({ url: z, title: x });
        if (!g.ok) {
          U.value = g.error || "保存到书签失败。";
          return;
        }
        M.value = { ...M.value, [z]: !0 };
      } catch {
        U.value = "保存到书签失败。";
      }
    }
    function S(x) {
      try {
        const z = new URL(x).hostname;
        return typeof chrome < "u" && chrome.runtime?.getURL ? chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(x)}&size=32`) : `https://www.google.com/s2/favicons?domain=${encodeURIComponent(z)}&sz=32`;
      } catch {
        return "";
      }
    }
    function K(x) {
      x.siteFinderResult && (j.value = x.siteFinderResult, m.value = x.engine, x.siteFinderQuery && (T.value = x.siteFinderQuery));
    }
    function J(x) {
      x.key === "Escape" && !R.value && w("close");
    }
    function Q(x) {
      y.value && !x.composedPath().includes(y.value) && !R.value && w("close");
    }
    return at(() => {
      document.addEventListener("keydown", J), document.addEventListener("pointerdown", Q);
    }), nt(() => {
      document.removeEventListener("keydown", J), document.removeEventListener("pointerdown", Q);
    }), (x, z) => (s(), Te(Rt, { to: "body" }, [
      e("section", {
        ref_key: "panelRef",
        ref: y,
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
          (...g) => ce(I) && ce(I)(...g))
        }, [
          e("div", Gn, [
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
            onClick: z[0] || (z[0] = (g) => w("close"))
          }, "✕")
        ], 544),
        e("div", Dn, [
          e("div", Kn, [
            X(e("textarea", {
              "onUpdate:modelValue": z[2] || (z[2] = (g) => T.value = g),
              rows: "2",
              placeholder: "描述你隐约记得的网站特征，例如：用途、英文关键词、颜色风格、之前大概存放在哪个分区或书签里…",
              onKeydown: z[3] || (z[3] = (g) => ce(Yt)(g, () => P(), { requireCtrlOrMeta: !0 }))
            }, null, 544), [
              [ie, T.value]
            ]),
            e("div", Wn, [
              e("div", qn, [
                (s(), i(O, null, q(u, (g) => e("button", {
                  key: g,
                  type: "button",
                  onClick: (Z) => P(g)
                }, d(g), 9, Hn)), 64))
              ]),
              e("button", {
                type: "button",
                class: "sf-submit",
                disabled: !T.value.trim() || R.value,
                onClick: z[4] || (z[4] = (g) => P())
              }, d(R.value ? "正在回忆检索…" : "🔍 帮我找回"), 9, Jn)
            ])
          ]),
          U.value ? (s(), i("p", Qn, d(U.value), 1)) : b("", !0),
          D.value.length ? (s(), i("div", Yn, [
            z[7] || (z[7] = e("span", null, "最近找站：", -1)),
            (s(!0), i(O, null, q(D.value, (g) => (s(), i("button", {
              key: g.id,
              type: "button",
              class: N({ active: j.value?.query === g.siteFinderQuery }),
              onClick: (Z) => K(g)
            }, d(g.siteFinderQuery), 11, Xn))), 128))
          ])) : b("", !0),
          j.value ? (s(), i("div", Zn, [
            e("div", el, [
              e("p", null, d(j.value.summary), 1),
              e("small", null, [
                tt(" 扫描 " + d(j.value.searchedCount) + " 项 · 初筛 " + d(j.value.shortlistCount) + " 条 ", 1),
                m.value ? (s(), i(O, { key: 0 }, [
                  tt(" · " + d(m.value === "heuristic" ? "本地规则" : m.value), 1)
                ], 64)) : b("", !0)
              ])
            ]),
            j.value.matches.length ? (s(), i("section", tl, [
              z[8] || (z[8] = e("h4", null, "✨ 从你的书签与桌面分类中找回", -1)),
              e("div", ol, [
                (s(!0), i(O, null, q(j.value.matches, (g) => (s(), i("article", {
                  key: g.id,
                  class: "sf-card match"
                }, [
                  e("div", al, [
                    S(g.url) ? (s(), i("img", {
                      key: 0,
                      src: S(g.url),
                      alt: "",
                      class: "sf-fav"
                    }, null, 8, nl)) : b("", !0),
                    e("div", ll, [
                      e("strong", null, d(g.title), 1),
                      e("small", null, d(g.location), 1)
                    ]),
                    e("span", {
                      class: N(["sf-conf", g.confidence])
                    }, d(g.confidence === "high" ? "高匹配" : "可能相关"), 3)
                  ]),
                  e("p", sl, d(g.reason), 1),
                  e("div", il, [
                    e("span", rl, d(g.url), 1),
                    e("a", {
                      href: g.url,
                      target: "_blank",
                      rel: "noopener noreferrer",
                      class: "sf-open-btn"
                    }, "打开 ↗", 8, dl)
                  ])
                ]))), 128))
              ])
            ])) : b("", !0),
            j.value.recommendations.length ? (s(), i("section", ul, [
              e("h4", null, "🧭 " + d(j.value.matches.length ? "补充推荐相关入口" : "未在收藏中精确命中 · 为你推荐以下网站入口"), 1),
              e("div", cl, [
                (s(!0), i(O, null, q(j.value.recommendations, (g) => (s(), i("article", {
                  key: g.url,
                  class: "sf-card rec"
                }, [
                  e("div", vl, [
                    S(g.url) ? (s(), i("img", {
                      key: 0,
                      src: S(g.url),
                      alt: "",
                      class: "sf-fav"
                    }, null, 8, pl)) : b("", !0),
                    e("div", ml, [
                      e("strong", null, d(g.title), 1),
                      e("small", null, d(g.description || g.url), 1)
                    ])
                  ]),
                  e("p", fl, d(g.reason), 1),
                  e("div", kl, [
                    e("button", {
                      type: "button",
                      class: "sf-save-btn",
                      disabled: !!M.value[g.url],
                      onClick: (Z) => W(g.title, g.url)
                    }, d(M.value[g.url] ? "✓ 已收书签" : "+ 收进书签"), 9, yl),
                    e("a", {
                      href: g.url,
                      target: "_blank",
                      rel: "noopener noreferrer",
                      class: "sf-open-btn"
                    }, "打开 ↗", 8, gl)
                  ])
                ]))), 128))
              ])
            ])) : b("", !0)
          ])) : R.value ? b("", !0) : (s(), i("div", bl, [...z[9] || (z[9] = [
            e("p", null, "输入一段零碎印象（例如「记得以前存过一个做在线画图或者图标的网站」），专员会自动帮你翻找全部浏览器书签。", -1)
          ])]))
        ])
      ], 12, jn)
    ]));
  }
}), _l = /* @__PURE__ */ lt(hl, [["__scopeId", "data-v-11e622a6"]]), wl = {
  class: "emp-shell",
  "aria-label": "数字员工工作台"
}, $l = { class: "emp-header" }, Il = { class: "emp-title-group" }, Cl = { class: "emp-stats-pill" }, Sl = ["role", "title"], Fl = { class: "emp-head-toast-text" }, Ml = { class: "emp-head-actions" }, xl = { class: "emp-body" }, El = { class: "emp-main" }, Ll = {
  key: 0,
  class: "emp-banner stale",
  role: "alert"
}, Bl = {
  key: 1,
  class: "emp-empty"
}, Pl = {
  key: 2,
  class: "emp-empty"
}, zl = {
  key: 3,
  class: "emp-grid"
}, Rl = ["onClick"], Al = { class: "emp-card-top" }, Nl = { class: "emp-card-name-wrap" }, Tl = ["title"], Vl = { class: "emp-card-role" }, Ol = ["aria-checked", "aria-label", "title", "disabled", "onClick"], Ul = { class: "emp-card-desc" }, jl = { class: "emp-card-chips" }, Gl = { class: "emp-chip sky" }, Dl = ["title"], Kl = { class: "emp-chip neutral" }, Wl = ["title"], ql = { class: "emp-card-stat" }, Hl = { key: 0 }, Jl = { key: 1 }, Ql = { key: 2 }, Yl = { class: "emp-card-btns" }, Xl = ["onClick"], Zl = ["disabled", "title", "onClick"], es = ["title", "onClick"], ts = ["onClick"], os = ["onClick"], as = {
  key: 0,
  class: "emp-drawer",
  "aria-label": "编辑数字员工"
}, ns = { class: "emp-drawer-head" }, ls = { class: "emp-drawer-title-wrap" }, ss = {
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
}, Bs = { class: "emp-check-row" }, Ps = { class: "emp-field" }, zs = { class: "emp-label-inline" }, Rs = { class: "emp-field" }, As = { class: "emp-field" }, Ns = { class: "emp-check-row" }, Ts = { class: "emp-check-row" }, Vs = { class: "emp-field" }, Os = { class: "emp-skill-list" }, Us = ["checked", "onChange"], js = { class: "emp-field" }, Gs = { class: "emp-field" }, Ds = { class: "emp-field" }, Ks = { class: "emp-logs-head" }, Ws = { key: 0 }, qs = { key: 1 }, Hs = {
  key: 0,
  class: "emp-sub-empty"
}, Js = {
  key: 1,
  class: "emp-run-list"
}, Qs = { class: "emp-run-top" }, Ys = { class: "emp-run-cat" }, Xs = { class: "emp-run-time" }, Zs = ["title"], ei = { class: "emp-run-reason" }, ti = {
  key: 0,
  class: "emp-run-trace"
}, oi = { class: "emp-run-foot" }, ai = { class: "emp-run-links" }, ni = ["onClick"], li = ["href"], si = { class: "emp-drawer-foot" }, ii = { class: "emp-drawer-foot-right" }, ri = ["disabled"], di = /* @__PURE__ */ ot({
  __name: "EmployeesPanel",
  props: {
    active: { type: Boolean }
  },
  emits: ["openLibrary"],
  setup(v, { emit: _ }) {
    const p = v, w = _, y = C([]), B = C([]), L = C(!0), I = C(""), T = C(!1), R = C(""), U = C(""), M = C(!1), j = C(null), m = C(!1), D = C("runtime"), u = C(null), P = C(""), W = C(""), S = C([]), K = C(!1), J = C(null), Q = C([]), x = C([]), z = C(""), g = C(!1), Z = C(!1), ee = C({ open: !1, mode: "live" }), f = C(""), k = C({ open: !1, employeeId: "", employeeName: "" }), F = C({ open: !1, employeeId: "", employeeName: "" });
    function A(r) {
      F.value = { open: !0, employeeId: r.id, employeeName: r.name };
    }
    const ae = V(() => {
      if (!k.value.open || !k.value.employeeId) return null;
      if (k.value.runId) {
        const r = B.value.find((o) => o.id === k.value.runId);
        if (r) return r;
      }
      return B.value.find((r) => r.employeeId === k.value.employeeId && r.kind === "organizer") || null;
    });
    function de(r, o) {
      k.value.employeeId !== r.id && (f.value = ""), k.value = {
        open: !0,
        employeeId: r.id,
        employeeName: r.name,
        runId: o
      };
    }
    function ge(r) {
      if (r.source.kind === "workspace-organizer") {
        de(r);
        return;
      }
      ee.value = {
        open: !0,
        mode: "live",
        employeeId: r.id,
        employeeName: r.name
      };
    }
    function st(r, o) {
      if (r.kind === "organizer") {
        de({ id: r.employeeId, name: o || "整理专员" }, r.id);
        return;
      }
      ee.value = {
        open: !0,
        mode: "replay",
        employeeId: r.employeeId,
        employeeName: o,
        replayFrames: r.peekFrames || []
      };
    }
    const oe = V(() => yt()), it = V(() => y.value.filter((r) => r.enabled).length), Oe = V(
      () => B.value.filter((r) => r.status !== "error" && yt(r.createdAt) === oe.value).length
    );
    function ve(r) {
      return B.value.filter((o) => o.employeeId === r);
    }
    function ue(r) {
      let o = 0, l = 0;
      const a = oe.value;
      for (const n of B.value)
        n.employeeId !== r || yt(n.createdAt) !== a || (n.status === "analyzed" ? o++ : (n.status === "skipped-gate" || n.status === "skipped-no-sub") && l++);
      return { analyzed: o, skipped: l };
    }
    async function ne() {
      L.value = !0, U.value = "";
      try {
        const r = await re(
          typeof chrome > "u" ? null : chrome.runtime,
          "list"
        );
        y.value = Array.isArray(r?.employees) ? r.employees : [], B.value = Array.isArray(r?.runs) ? r.runs : [], M.value = typeof chrome < "u" && r?.workerStamp !== to;
      } catch (r) {
        U.value = r instanceof Error ? r.message : "读取数字员工失败。";
      } finally {
        L.value = !1;
      }
    }
    function Se() {
      typeof chrome < "u" && chrome.runtime?.reload && chrome.runtime.reload();
    }
    async function Ee() {
      if (!K.value) {
        K.value = !0;
        try {
          const r = await Dt.getCreatedFolders();
          S.value = (r || []).map((o) => ({
            id: String(o.id),
            title: String(o.title || "未命名收藏夹"),
            count: Number(o.media_count || 0)
          }));
        } catch {
          S.value = [];
        } finally {
          K.value = !1;
        }
      }
    }
    async function be(r = !1) {
      if (!g.value) {
        g.value = !0;
        try {
          const [o, l, a] = await Promise.all([
            Kt().catch(() => null),
            Ht().catch(() => null),
            Jt().catch(() => null)
          ]);
          J.value = o, z.value = l?.piModel || "";
          const n = /* @__PURE__ */ new Set();
          if (o?.model && n.add(o.model), Array.isArray(o?.models))
            for (const c of o.models) c && n.add(c);
          if (o?.presetId) {
            const c = Wt(o.presetId);
            c.defaultModel && n.add(c.defaultModel);
          }
          if (o?.configured && (r || n.size <= 1))
            try {
              const c = await qt(o);
              for (const $ of c) $ && n.add($);
            } catch {
            }
          Q.value = Array.from(n);
          const t = !!(a?.piAvailable || a?.agents?.some((c) => c.id === "pi" && c.installed));
          a?.ok && t ? x.value = await Qt().catch(() => []) : x.value = [];
        } finally {
          g.value = !1;
        }
      }
    }
    const Ue = V(() => J.value?.label || "API 模型服务"), le = V(() => {
      if (!u.value) return [];
      if (u.value.runtime.analyzer === "native-pi") {
        const r = [], o = /* @__PURE__ */ new Set();
        for (const l of x.value) {
          const a = l.provider && !l.id.includes("/") ? `${l.provider}/${l.id}` : l.id;
          if (!a || o.has(a)) continue;
          o.add(a);
          const n = l.model || (a.includes("/") ? a.split("/").slice(1).join("/") : a);
          r.push({ value: a, label: l.provider ? `${l.provider} · ${n}` : n });
        }
        return r;
      }
      return Q.value.map((r) => ({ value: r, label: r }));
    }), je = V(() => u.value ? u.value.runtime.analyzer === "native-pi" ? z.value || "本机 Pi 默认" : J.value?.model || "全局 API 默认" : "全局默认"), he = V(() => u.value ? Ze(u.value.runtime) : ""), Le = V(
      () => Z.value || !!he.value && !le.value.some((r) => r.value === he.value)
    ), rt = V(() => Le.value ? "__custom__" : he.value);
    function me(r) {
      u.value && (u.value.runtime.model = r, u.value.runtime.piModel = u.value.runtime.analyzer === "native-pi" ? r : "");
    }
    function Ge() {
      Z.value = !1, me("");
    }
    function Be(r) {
      const o = r.target.value;
      if (o === "__custom__") {
        Z.value = !0;
        return;
      }
      Z.value = !1, me(o);
    }
    function Fe(r) {
      me(r.target.value);
    }
    function dt(r) {
      const o = Ze(r.runtime), l = o ? o.includes("/") ? o.split("/").slice(1).join("/") : o : "", a = r.runtime.analyzer === "native-pi" ? "本机 Pi" : J.value?.label || "API 模型";
      return l ? `${a} · ${l}` : a;
    }
    function _e(r, o = "runtime") {
      const l = JSON.parse(JSON.stringify(r));
      l.runtime.model = Ze(l.runtime), u.value = l, Z.value = !1, P.value = r.decisionGate.categories.join(", "), W.value = r.decisionGate.skipCategories.join(", "), D.value = o, m.value = !0, S.value.length || Ee(), !Q.value.length && !x.value.length && be(!1);
    }
    function pe() {
      const r = Tt();
      r.id = `emp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, r.name = `数字员工 #${y.value.length + 1}`, _e(r, "runtime");
    }
    function we() {
      m.value = !1, u.value = null;
    }
    function ut(r) {
      if (!u.value) return;
      const o = u.value.skills.indexOf(r);
      o >= 0 ? u.value.skills.splice(o, 1) : u.value.skills.push(r);
    }
    function fe() {
      if (!u.value) return;
      const r = S.value.find((o) => o.id === u.value?.source.folderId);
      r && (u.value.source.folderTitle = r.title);
    }
    async function Me() {
      if (!(!u.value || T.value)) {
        T.value = !0, U.value = "", R.value = "";
        try {
          const r = P.value.split(/[,，\n]+/).map((n) => n.trim()).filter(Boolean), o = W.value.split(/[,，\n]+/).map((n) => n.trim()).filter(Boolean);
          u.value.decisionGate.categories = r.length ? r : ["AI 与 Agent", "工程与效率", "行业洞察", "娱乐/低信息跳过"], u.value.decisionGate.skipCategories = o.filter((n) => u.value.decisionGate.categories.includes(n));
          const l = Vt(u.value), a = await re(
            typeof chrome > "u" ? null : chrome.runtime,
            "save",
            { employee: l }
          );
          u.value = JSON.parse(JSON.stringify(a)), R.value = `已保存员工「${a.name}」配置。`, await ne();
        } catch (r) {
          U.value = r instanceof Error ? r.message : "保存员工配置失败。";
        } finally {
          T.value = !1;
        }
      }
    }
    async function De(r) {
      if (!I.value) {
        I.value = r.id, U.value = "", R.value = "";
        try {
          const o = !r.enabled;
          await re(typeof chrome > "u" ? null : chrome.runtime, "toggle", {
            id: r.id,
            enabled: o
          }), R.value = o ? `已开启「${r.name}」后台自动巡检。` : `已暂停「${r.name}」后台巡检。`, await ne();
        } catch (o) {
          U.value = o instanceof Error ? o.message : "切换状态失败。";
        } finally {
          I.value = "";
        }
      }
    }
    async function xe(r) {
      if (r.source.kind === "site-finder") {
        A(r);
        return;
      }
      if (I.value) return;
      const o = r.source.kind === "workspace-organizer";
      I.value = r.id, U.value = "", o && (f.value = ""), R.value = o ? `「${r.name}」正在盘点桌面分类与书签，生成待审批提案…` : `「${r.name}」正在抓取并分拣 1 条视频…`, o && de(r);
      try {
        const l = await re(
          typeof chrome > "u" ? null : chrome.runtime,
          "run-one",
          { id: r.id, organizerConsent: !0 }
        );
        if (R.value = l?.message || "试跑完成。", await ne(), o && l?.record?.id && k.value.open && k.value.employeeId === r.id && de(r, l.record.id), m.value && u.value?.id === r.id) {
          const a = y.value.find((n) => n.id === r.id);
          a && (u.value = JSON.parse(JSON.stringify(a)));
        }
      } catch (l) {
        U.value = l instanceof Error ? l.message : "试跑执行失败。", o && (f.value = U.value), R.value = "", await ne();
      } finally {
        I.value = "";
      }
    }
    async function ct(r) {
      if (window.confirm(`确定删除数字员工「${r.name}」及其运行记录吗？资料库已沉淀的文章不会被删除。`))
        try {
          await re(typeof chrome > "u" ? null : chrome.runtime, "delete", { id: r.id }), u.value?.id === r.id && we(), R.value = `已删除员工「${r.name}」。`, await ne();
        } catch (o) {
          U.value = o instanceof Error ? o.message : "删除失败。";
        }
    }
    function Pe(r) {
      const o = so(r), l = new Blob([JSON.stringify(o, null, 2)], { type: "application/json;charset=utf-8" }), a = URL.createObjectURL(l), n = document.createElement("a"), t = r.name.replace(/[^\w\u4e00-\u9fa5-]+/g, "_") || "employee";
      n.href = a, n.download = `${t}.tab-agent.json`, document.body.appendChild(n), n.click(), document.body.removeChild(n), URL.revokeObjectURL(a), R.value = `已导出分享包「${t}.tab-agent.json」（已自动脱敏私人收藏夹 ID 与反馈记忆）。`;
    }
    function ze() {
      j.value?.click();
    }
    function vt(r) {
      const o = r.target, l = o.files?.[0];
      if (!l) return;
      const a = new FileReader();
      a.onload = async (n) => {
        try {
          const t = String(n.target?.result || ""), c = io(t);
          await re(typeof chrome > "u" ? null : chrome.runtime, "save", {
            employee: c
          }), await ne(), _e(c, "runtime"), R.value = `已导入员工「${c.name}」，请确认数据源与模型后开启巡检。`;
        } catch (t) {
          U.value = t instanceof Error ? t.message : "导入失败，请检查文件格式。";
        } finally {
          o.value = "";
        }
      }, a.readAsText(l);
    }
    async function Ke(r) {
      try {
        await re(typeof chrome > "u" ? null : chrome.runtime, "clear-history", { id: r }), await ne(), R.value = "已清空该员工的去重与运行历史。";
      } catch (o) {
        U.value = o instanceof Error ? o.message : "清空失败。";
      }
    }
    function pt(r) {
      return r.source.kind === "workspace-organizer" ? "桌面分类 + 书签" : r.source.kind === "site-finder" ? "记忆找站 · 书签检索" : r.source.kind === "bili-history" ? "播放历史" : r.source.kind === "bili-fav" ? r.source.folderTitle || "指定收藏夹" : "稍后再看";
    }
    function Re(r) {
      const l = B.value.find((a) => a.employeeId === r && a.kind === "organizer")?.planSteps || [];
      return {
        pending: l.filter((a) => a.status === "pending").length,
        applied: l.filter((a) => a.status === "applied").length
      };
    }
    function Ae(r, o) {
      return o === "organizer" ? "整理提案" : r === "analyzed" ? "已精读" : r === "skipped-gate" ? "快筛跳过" : r === "skipped-no-sub" ? "无字幕" : "异常";
    }
    function We(r) {
      return r ? new Date(r).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "尚未运行";
    }
    function Ne(r, o) {
      o === "local" && (r[Zt] || r[eo]) && ne();
    }
    return ke(
      () => p.active,
      (r) => {
        r && ne();
      }
    ), at(() => {
      ne(), be(!1), typeof chrome < "u" && chrome.storage?.onChanged?.addListener && chrome.storage.onChanged.addListener(Ne);
    }), nt(() => {
      typeof chrome < "u" && chrome.storage?.onChanged?.removeListener && chrome.storage.onChanged.removeListener(Ne);
    }), (r, o) => (s(), i("section", wl, [
      e("header", $l, [
        e("div", Il, [
          o[37] || (o[37] = e("h2", null, "数字员工", -1)),
          e("span", Cl, "巡检中 " + d(it.value) + " / " + d(y.value.length) + " · 今日处理 " + d(Oe.value) + " 条", 1),
          U.value || R.value ? (s(), i("div", {
            key: 0,
            class: N(["emp-head-toast", U.value ? "error" : "notice"]),
            role: U.value ? "alert" : "status",
            title: U.value || R.value
          }, [
            e("span", Fl, d(U.value || R.value), 1),
            e("button", {
              type: "button",
              class: "emp-head-toast-close",
              "aria-label": "关闭提醒",
              onClick: o[0] || (o[0] = (l) => {
                U.value = "", R.value = "";
              })
            }, " × ")
          ], 10, Sl)) : b("", !0)
        ]),
        e("div", Ml, [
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
            ref: j,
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
      e("div", xl, [
        e("div", El, [
          M.value ? (s(), i("div", Ll, [
            o[40] || (o[40] = e("span", null, "检测到扩展后台服务脚本尚未更新（仅刷新了页面），实况窥屏与自动重试需重启后台服务后生效。", -1)),
            e("button", {
              type: "button",
              class: "emp-mini-btn",
              onClick: Se
            }, "🔄 立即热重载扩展")
          ])) : b("", !0),
          L.value && !y.value.length ? (s(), i("div", Bl, "正在加载数字员工…")) : y.value.length ? (s(), i("div", zl, [
            (s(!0), i(O, null, q(y.value, (l) => (s(), i("article", {
              key: l.id,
              class: N(["emp-card", { active: m.value && u.value?.id === l.id, running: I.value === l.id }]),
              onClick: (a) => _e(l, "runtime")
            }, [
              e("div", Al, [
                e("div", Nl, [
                  e("h3", {
                    class: "emp-card-name",
                    title: l.name
                  }, d(l.name), 9, Tl),
                  e("span", Vl, d(l.role), 1)
                ]),
                e("button", {
                  type: "button",
                  class: N(["emp-switch", { on: l.enabled }]),
                  role: "switch",
                  "aria-checked": l.enabled,
                  "aria-label": `${l.name}后台巡检`,
                  title: l.enabled ? "已启用后台巡检（点击暂停）" : l.source.kind === "workspace-organizer" ? "开启后台巡检：按间隔将网站和书签样本交给配置的模型生成待审批提案" : "已暂停（点击开启后台自动巡检）",
                  disabled: I.value === l.id,
                  onClick: Ve((a) => De(l), ["stop"])
                }, [...o[43] || (o[43] = [
                  e("span", { class: "emp-switch-knob" }, null, -1)
                ])], 10, Ol)
              ]),
              e("p", Ul, d(l.description || "按自定义规则与 Skills 自动分拣处理数据。"), 1),
              e("div", jl, [
                e("span", Gl, d(pt(l)), 1),
                e("span", {
                  class: "emp-chip neutral",
                  title: ce(Ze)(l.runtime) || void 0
                }, d(dt(l)), 9, Dl),
                e("span", Kl, d(l.skills.length) + " Skills", 1)
              ]),
              l.lastError ? (s(), i("div", {
                key: 0,
                class: "emp-card-err",
                title: l.lastError
              }, "异常：" + d(l.lastError), 9, Wl)) : b("", !0),
              e("div", {
                class: "emp-card-foot",
                onClick: o[1] || (o[1] = Ve(() => {
                }, ["stop"]))
              }, [
                e("div", ql, [
                  e("i", {
                    class: N(["emp-dot", { on: l.enabled, err: !!l.lastError }])
                  }, null, 2),
                  l.source.kind === "workspace-organizer" ? (s(), i("span", Hl, " 提案 " + d(Re(l.id).pending) + " 待批 / " + d(Re(l.id).applied) + " 已生效 ", 1)) : l.source.kind === "site-finder" ? (s(), i("span", Jl, " 累计找站 " + d(B.value.filter((a) => a.employeeId === l.id && a.kind === "site-finder").length) + " 次 ", 1)) : (s(), i("span", Ql, "今日 " + d(ue(l.id).analyzed) + " 精读 / " + d(ue(l.id).skipped) + " 跳过", 1))
                ]),
                e("div", Yl, [
                  l.source.kind === "site-finder" ? (s(), i("button", {
                    key: 0,
                    type: "button",
                    class: "emp-mini-btn",
                    onClick: (a) => A(l)
                  }, " 🔍 输入描述找站 ", 8, Xl)) : (s(), i(O, { key: 1 }, [
                    e("button", {
                      type: "button",
                      class: "emp-mini-btn",
                      disabled: !!I.value,
                      title: l.source.kind === "workspace-organizer" ? "只读盘点桌面分类与书签并生成提案" : "立即抓取 1 条未处理视频试跑",
                      onClick: (a) => xe(l)
                    }, d(I.value === l.id ? "运行中…" : l.source.kind === "workspace-organizer" ? "生成提案" : "试跑 1 条"), 9, Zl),
                    e("button", {
                      type: "button",
                      class: "emp-mini-btn ghost",
                      title: l.source.kind === "workspace-organizer" ? "打开整理预览与逐条审批清单" : "打开仿真实况窥屏窗口",
                      onClick: (a) => ge(l)
                    }, d(l.source.kind === "workspace-organizer" ? "预览审批" : "窥屏"), 9, es)
                  ], 64)),
                  e("button", {
                    type: "button",
                    class: "emp-mini-btn ghost",
                    title: "导出脱敏员工包分享给别人",
                    onClick: (a) => Pe(l)
                  }, "导出", 8, ts),
                  e("button", {
                    type: "button",
                    class: "emp-mini-btn ghost",
                    title: "编辑配置与查看运行记录",
                    onClick: (a) => _e(l, "runtime")
                  }, "配置", 8, os)
                ])
              ])
            ], 10, Rl))), 128))
          ])) : (s(), i("div", Pl, [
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
          e("header", ns, [
            e("div", ls, [
              e("h3", null, d(u.value.name || "未命名员工"), 1),
              e("small", null, "最近运行：" + d(We(u.value.lastRunAt)), 1)
            ]),
            e("button", {
              type: "button",
              class: "emp-close-btn",
              "aria-label": "关闭抽屉",
              onClick: we
            }, "×")
          ]),
          e("nav", ss, [
            e("button", {
              type: "button",
              class: N({ active: D.value === "runtime" }),
              onClick: o[2] || (o[2] = (l) => D.value = "runtime")
            }, "基础与来源", 2),
            e("button", {
              type: "button",
              class: N({ active: D.value === "skills" }),
              onClick: o[3] || (o[3] = (l) => D.value = "skills")
            }, "规则与 Skills", 2),
            e("button", {
              type: "button",
              class: N({ active: D.value === "prompts" }),
              onClick: o[4] || (o[4] = (l) => D.value = "prompts")
            }, "提示词设置", 2),
            e("button", {
              type: "button",
              class: N({ active: D.value === "logs" }),
              onClick: o[5] || (o[5] = (l) => D.value = "logs")
            }, "运行记录 (" + d(ve(u.value.id).length) + ")", 3)
          ]),
          e("div", is, [
            D.value === "runtime" ? (s(), i(O, { key: 0 }, [
              e("div", rs, [
                o[44] || (o[44] = e("label", null, "员工名称", -1)),
                X(e("input", {
                  "onUpdate:modelValue": o[6] || (o[6] = (l) => u.value.name = l),
                  type: "text",
                  maxlength: "48",
                  placeholder: "例如：B站分拣研究员"
                }, null, 512), [
                  [ie, u.value.name]
                ])
              ]),
              e("div", ds, [
                o[45] || (o[45] = e("label", null, "定位标签", -1)),
                X(e("input", {
                  "onUpdate:modelValue": o[7] || (o[7] = (l) => u.value.role = l),
                  type: "text",
                  maxlength: "64",
                  placeholder: "例如：后台静默分拣 · 精读沉淀"
                }, null, 512), [
                  [ie, u.value.role]
                ])
              ]),
              e("div", us, [
                o[46] || (o[46] = e("label", null, "职责简述", -1)),
                X(e("textarea", {
                  "onUpdate:modelValue": o[8] || (o[8] = (l) => u.value.description = l),
                  rows: "2",
                  maxlength: "240"
                }, null, 512), [
                  [ie, u.value.description]
                ])
              ]),
              e("div", cs, [
                e("div", vs, [
                  o[48] || (o[48] = e("label", null, "工作数据源", -1)),
                  X(e("select", {
                    "onUpdate:modelValue": o[9] || (o[9] = (l) => u.value.source.kind = l)
                  }, [...o[47] || (o[47] = [
                    Gt('<option value="workspace-organizer" data-v-60cf1204>桌面分类 + 浏览器书签（整理审批）</option><option value="site-finder" data-v-60cf1204>记忆找站（模糊检索书签与分类 + 推荐入口）</option><option value="bili-toview" data-v-60cf1204>稍后再看</option><option value="bili-fav" data-v-60cf1204>指定 B 站收藏夹</option><option value="bili-history" data-v-60cf1204>播放历史</option>', 5)
                  ])], 512), [
                    [Qe, u.value.source.kind]
                  ])
                ]),
                e("div", ps, [
                  o[50] || (o[50] = e("label", null, "精读分析引擎", -1)),
                  X(e("select", {
                    "onUpdate:modelValue": o[10] || (o[10] = (l) => u.value.runtime.analyzer = l),
                    onChange: Ge
                  }, [
                    e("option", ms, d(J.value?.configured ? `${Ue.value} (API)` : "API 模型服务"), 1),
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
                X(e("select", {
                  "onUpdate:modelValue": o[11] || (o[11] = (l) => u.value.source.folderId = l),
                  onChange: fe
                }, [
                  o[52] || (o[52] = e("option", { value: "" }, "请选择收藏夹…", -1)),
                  (s(!0), i(O, null, q(S.value, (l) => (s(), i("option", {
                    key: l.id,
                    value: l.id
                  }, d(l.title) + " (" + d(l.count) + ")", 9, gs))), 128))
                ], 544), [
                  [Qe, u.value.source.folderId]
                ])
              ])) : b("", !0),
              e("div", {
                class: N(u.value.runtime.analyzer === "native-pi" ? "emp-row-model" : "emp-field")
              }, [
                e("div", bs, [
                  e("div", hs, [
                    o[53] || (o[53] = e("label", { title: "留空则跟随当前引擎默认模型" }, "指定模型（可选）", -1)),
                    e("button", {
                      type: "button",
                      class: "emp-link-btn",
                      disabled: g.value,
                      onClick: o[12] || (o[12] = (l) => be(!0))
                    }, d(g.value ? "读取中…" : "刷新模型"), 9, _s)
                  ]),
                  e("select", {
                    value: rt.value,
                    onChange: Be
                  }, [
                    e("option", $s, "跟随默认（" + d(je.value) + "）", 1),
                    (s(!0), i(O, null, q(le.value, (l) => (s(), i("option", {
                      key: l.value,
                      value: l.value
                    }, d(l.label), 9, Is))), 128)),
                    o[54] || (o[54] = e("option", { value: "__custom__" }, "手动输入模型 ID…", -1))
                  ], 40, ws),
                  Le.value ? (s(), i("input", {
                    key: 0,
                    value: he.value,
                    type: "text",
                    style: { "margin-top": "6px" },
                    placeholder: u.value.runtime.analyzer === "native-pi" ? "如 openai-codex/gpt-5 或 anthropic/claude-sonnet-4" : "如 deepseek-chat 或 gpt-4o-mini",
                    onInput: Fe
                  }, null, 40, Cs)) : b("", !0)
                ]),
                u.value.runtime.analyzer === "native-pi" ? (s(), i("div", Ss, [
                  o[56] || (o[56] = e("label", { class: "emp-label-line" }, "思考强度", -1)),
                  X(e("select", {
                    "onUpdate:modelValue": o[13] || (o[13] = (l) => u.value.runtime.piThinking = l)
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
                  X(e("input", {
                    "onUpdate:modelValue": o[14] || (o[14] = (l) => u.value.schedulePolicy.intervalMinutes = l),
                    type: "number",
                    min: "5",
                    max: "1440"
                  }, null, 512), [
                    [
                      ie,
                      u.value.schedulePolicy.intervalMinutes,
                      void 0,
                      { number: !0 }
                    ]
                  ])
                ]),
                e("div", Es, [
                  e("label", null, d(u.value.source.kind === "workspace-organizer" ? "每日提案上限" : "每日上限 (条)"), 1),
                  X(e("input", {
                    "onUpdate:modelValue": o[15] || (o[15] = (l) => u.value.schedulePolicy.dailyLimit = l),
                    type: "number",
                    min: "1",
                    max: "50"
                  }, null, 512), [
                    [
                      ie,
                      u.value.schedulePolicy.dailyLimit,
                      void 0,
                      { number: !0 }
                    ]
                  ])
                ]),
                u.value.source.kind !== "workspace-organizer" ? (s(), i("div", Ls, [
                  o[58] || (o[58] = e("label", null, "每次扫前 N 条", -1)),
                  X(e("input", {
                    "onUpdate:modelValue": o[16] || (o[16] = (l) => u.value.schedulePolicy.maxFetchItems = l),
                    type: "number",
                    min: "1",
                    max: "40"
                  }, null, 512), [
                    [
                      ie,
                      u.value.schedulePolicy.maxFetchItems,
                      void 0,
                      { number: !0 }
                    ]
                  ])
                ])) : b("", !0)
              ]),
              e("label", Bs, [
                X(e("input", {
                  "onUpdate:modelValue": o[17] || (o[17] = (l) => u.value.enabled = l),
                  type: "checkbox"
                }, null, 512), [
                  [kt, u.value.enabled]
                ]),
                e("span", null, d(u.value.source.kind === "workspace-organizer" ? "启用后台巡检（用配置的模型生成提案，审批后才修改）" : "启用后台自动巡检（每次仅温柔处理 1 条未读视频，不主动弹窗打扰）"), 1)
              ])
            ], 64)) : D.value === "skills" ? (s(), i(O, { key: 1 }, [
              e("div", Ps, [
                e("div", zs, [
                  e("label", null, "精读最低分阈值（≥ " + d(u.value.decisionGate.minScore.toFixed(2)) + "）", 1)
                ]),
                X(e("input", {
                  "onUpdate:modelValue": o[18] || (o[18] = (l) => u.value.decisionGate.minScore = l),
                  type: "range",
                  min: "0",
                  max: "1",
                  step: "0.05"
                }, null, 512), [
                  [
                    ie,
                    u.value.decisionGate.minScore,
                    void 0,
                    { number: !0 }
                  ]
                ])
              ]),
              e("div", Rs, [
                o[59] || (o[59] = e("label", null, "分类标签选项（逗号隔开，同时作为资料库文章分类）", -1)),
                X(e("input", {
                  "onUpdate:modelValue": o[19] || (o[19] = (l) => P.value = l),
                  type: "text",
                  placeholder: "AI 与 Agent, 工程与效率, 行业洞察, 娱乐/低信息跳过"
                }, null, 512), [
                  [ie, P.value]
                ])
              ]),
              e("div", As, [
                o[60] || (o[60] = e("label", null, "命中后直接跳过的分类（逗号隔开）", -1)),
                X(e("input", {
                  "onUpdate:modelValue": o[20] || (o[20] = (l) => W.value = l),
                  type: "text",
                  placeholder: "娱乐/低信息跳过"
                }, null, 512), [
                  [ie, W.value]
                ])
              ]),
              e("label", Ns, [
                X(e("input", {
                  "onUpdate:modelValue": o[21] || (o[21] = (l) => u.value.decisionGate.skipWithoutSubtitle = l),
                  type: "checkbox"
                }, null, 512), [
                  [kt, u.value.decisionGate.skipWithoutSubtitle]
                ]),
                o[61] || (o[61] = e("span", null, "无字幕视频自动跳过（避免无根据编造内容，节省 Token）", -1))
              ]),
              e("label", Ts, [
                X(e("input", {
                  "onUpdate:modelValue": o[22] || (o[22] = (l) => u.value.decisionGate.retryOnSkip = l),
                  type: "checkbox"
                }, null, 512), [
                  [kt, u.value.decisionGate.retryOnSkip]
                ]),
                o[62] || (o[62] = e("span", null, "跳过的任务自动重来一轮（继续抓取下一条候选视频，默认打开）", -1))
              ]),
              e("div", Vs, [
                o[63] || (o[63] = e("label", null, "员工挂载 Skills 能力权限", -1)),
                e("div", Os, [
                  (s(!0), i(O, null, q(ce(oo), (l) => (s(), i("label", {
                    key: l.id,
                    class: "emp-skill-item"
                  }, [
                    e("input", {
                      type: "checkbox",
                      checked: u.value.skills.includes(l.id),
                      onChange: (a) => ut(l.id)
                    }, null, 40, Us),
                    e("div", null, [
                      e("strong", null, d(l.name), 1),
                      e("small", null, d(l.description), 1)
                    ])
                  ]))), 128))
                ])
              ]),
              e("div", js, [
                o[64] || (o[64] = e("label", null, "自定义 Skill 补充规则（随员工包导出分享）", -1)),
                X(e("textarea", {
                  "onUpdate:modelValue": o[23] || (o[23] = (l) => u.value.customSkillInstructions = l),
                  rows: "3",
                  placeholder: "例如：如果视频提到 GitHub 开源项目，必须在总结末尾单独列出仓库要点。"
                }, null, 512), [
                  [ie, u.value.customSkillInstructions]
                ])
              ])
            ], 64)) : D.value === "prompts" ? (s(), i(O, { key: 2 }, [
              e("div", Gs, [
                o[65] || (o[65] = e("label", null, "员工核心提示词 (System Prompt)", -1)),
                X(e("textarea", {
                  "onUpdate:modelValue": o[24] || (o[24] = (l) => u.value.prompt.systemPrompt = l),
                  rows: "6"
                }, null, 512), [
                  [ie, u.value.prompt.systemPrompt]
                ])
              ]),
              e("div", Ds, [
                o[66] || (o[66] = e("label", null, "沉淀笔记输出模板 (Markdown)", -1)),
                X(e("textarea", {
                  "onUpdate:modelValue": o[25] || (o[25] = (l) => u.value.prompt.reportTemplate = l),
                  rows: "6",
                  class: "mono"
                }, null, 512), [
                  [ie, u.value.prompt.reportTemplate]
                ])
              ])
            ], 64)) : (s(), i(O, { key: 3 }, [
              e("div", Ks, [
                u.value.source.kind === "workspace-organizer" ? (s(), i("span", Ws, "记录包含审批与撤销凭据；清空或被历史上限淘汰后无法从此处撤销。")) : (s(), i("span", qs, "仅展示最近执行轨迹，已分析/跳过的 BV 号不会重复处理。")),
                ve(u.value.id).length ? (s(), i("button", {
                  key: 2,
                  type: "button",
                  class: "emp-link-btn",
                  onClick: o[26] || (o[26] = (l) => Ke(u.value.id))
                }, " 清空记录 ")) : b("", !0)
              ]),
              ve(u.value.id).length ? (s(), i("div", Js, [
                (s(!0), i(O, null, q(ve(u.value.id), (l) => (s(), i("article", {
                  key: l.id,
                  class: "emp-run-card"
                }, [
                  e("div", Qs, [
                    e("span", {
                      class: N(["emp-run-badge", l.status])
                    }, d(Ae(l.status, l.kind)), 3),
                    e("span", Ys, d(l.category) + " · " + d(Math.round(l.score * 100)) + "分", 1),
                    e("span", Xs, d(We(l.createdAt)), 1)
                  ]),
                  e("div", {
                    class: "emp-run-title",
                    title: l.title
                  }, d(l.title), 9, Zs),
                  e("p", ei, d(l.reason), 1),
                  l.toolTrace?.length ? (s(), i("div", ti, [
                    (s(!0), i(O, null, q(l.toolTrace, (a, n) => (s(), i("span", {
                      key: n,
                      class: N(["emp-trace-pill", { fail: !a.ok }])
                    }, d(a.summary), 3))), 128))
                  ])) : b("", !0),
                  e("div", oi, [
                    e("div", ai, [
                      l.kind === "organizer" || l.peekFrames?.length ? (s(), i("button", {
                        key: 0,
                        type: "button",
                        class: "emp-link-btn",
                        onClick: (a) => st(l, u.value.name)
                      }, d(l.kind === "organizer" ? "👀 预览与逐条审批" : "▶ 回放窥屏"), 9, ni)) : b("", !0),
                      l.url ? (s(), i("a", {
                        key: 1,
                        href: l.url,
                        target: "_blank",
                        rel: "noreferrer"
                      }, "原视频 ↗", 8, li)) : b("", !0),
                      l.articleId ? (s(), i("button", {
                        key: 2,
                        type: "button",
                        class: "emp-link-btn",
                        onClick: o[27] || (o[27] = (a) => w("openLibrary"))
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
              onClick: o[28] || (o[28] = (l) => ct(u.value))
            }, "删除"),
            e("div", ii, [
              e("button", {
                type: "button",
                class: "emp-pill-btn subtle",
                onClick: o[29] || (o[29] = (l) => Pe(u.value))
              }, "导出分享"),
              e("button", {
                type: "button",
                class: "emp-pill-btn primary",
                disabled: T.value,
                onClick: Me
              }, d(T.value ? "保存中…" : "保存配置"), 9, ri)
            ])
          ])
        ])) : b("", !0)
      ]),
      ee.value.open ? (s(), Te(ca, {
        key: 0,
        mode: ee.value.mode,
        "employee-id": ee.value.employeeId,
        "employee-name": ee.value.employeeName,
        "replay-frames": ee.value.replayFrames,
        running: !!I.value,
        "backend-stale": M.value,
        onClose: o[30] || (o[30] = (l) => ee.value.open = !1),
        onRunNow: o[31] || (o[31] = (l) => {
          const a = y.value.find((n) => n.id === l);
          a && xe(a);
        }),
        onReloadExtension: Se
      }, null, 8, ["mode", "employee-id", "employee-name", "replay-frames", "running", "backend-stale"])) : b("", !0),
      k.value.open ? (s(), Te(Un, {
        key: 1,
        "employee-id": k.value.employeeId,
        "employee-name": k.value.employeeName,
        "latest-run": ae.value,
        running: I.value === k.value.employeeId,
        "generation-error": f.value,
        "backend-stale": M.value,
        onClose: o[32] || (o[32] = (l) => k.value.open = !1),
        onRunNow: o[33] || (o[33] = (l) => {
          const a = y.value.find((n) => n.id === l);
          a && xe(a);
        }),
        onUpdated: o[34] || (o[34] = (l) => {
          ne();
        }),
        onReloadExtension: Se
      }, null, 8, ["employee-id", "employee-name", "latest-run", "running", "generation-error", "backend-stale"])) : b("", !0),
      F.value.open ? (s(), Te(_l, {
        key: 2,
        "employee-id": F.value.employeeId,
        "employee-name": F.value.employeeName,
        "recent-runs": B.value,
        onClose: o[35] || (o[35] = (l) => F.value.open = !1),
        onUpdated: o[36] || (o[36] = (l) => {
          ne();
        })
      }, null, 8, ["employee-id", "employee-name", "recent-runs"])) : b("", !0)
    ]));
  }
}), _i = /* @__PURE__ */ lt(di, [["__scopeId", "data-v-60cf1204"]]);
export {
  _i as default
};
