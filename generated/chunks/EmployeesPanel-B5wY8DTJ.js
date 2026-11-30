import { d as gt, w as $e, o as yt, G as bt, f as l, g as r, k as Be, h as e, q as R, t as u, j as h, F as j, i as X, n as ft, b as z, s as q, x as Ht, l as et, T as Jt, u as fe, I as ct, B as Ce, A as xe, p as ae, v as pe, N as Ze, m as kt, y as so, M as St } from "./vendor-vue-DVLQ1yru.js";
import { b as io } from "./bilibili.service-Brip_1AT.js";
import { l as uo, a as co, p as po, n as vo, m as mo, i as fo } from "./native-bridge.service-D_gN1aXG.js";
import { _ as ht, o as ko } from "./_plugin-vue_export-helper-DKoq6ovA.js";
import { u as Yt } from "./useWindowDraggable-9lgKNqxN.js";
import "./window-manager.store-6wO0iUxg.js";
/* empty css                                                                        */
/* empty css                                                                             */
import { L as Le } from "./LauncherTileContent-D4HGARlL.js";
const go = "digitalEmployeesV1", yo = "digitalEmployeeRunsV1", Me = "digitalEmployeeLivePeekV1", Qt = "tab-project-employee-v1", bo = "organizer-no-jev-v7", ho = [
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
function Xt(v = Date.now()) {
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
function _o(v = Date.now()) {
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
      folderTitle: "本地桌面网站 + 浏览器书签"
    },
    runtime: {
      analyzer: "deepseek",
      piThinking: "medium",
      decisionMode: "llm-fast",
      jevEndpoint: ""
    },
    prompt: {
      systemPrompt: [
        "你是主人的「桌面网站与浏览器书签整理专员」。必须先分清三类核心对象：",
        "1. 桌面分区（Partition / launcherPages）：新标签页顶部的场景分页（最多 12 个字，如「默认」「AI 工具」「开发工作」）。",
        "2. 桌面文件夹（Folder）：建在指定分区下，也可嵌套在已有文件夹（parentFolderName）里。只有两档尺寸：",
        "   - large（大文件夹）：2x2 展示区（可直览最多 9 个网站小图标），放高频常用组；",
        "   - small（小文件夹）：1x1 紧凑图标（内含 2x2 缩略图标），可放在分区根层或嵌套在父文件夹内部。",
        "3. 浏览器原生书签（Chrome Bookmarks）：适合长尾资料、参考文章与归档链接；仅把每天高频直达的优质书签推荐提升到桌面分区（promote_bookmark_to_launcher），其余散落书签在书签栏文件夹里归类（create_bookmark_folder / move_bookmark）。",
        "所有操作先提交提案。优先利用已有文件夹；允许改名、移除目录层和合并目录，保留其中的网站、书签和子文件夹。"
      ].join(`
`),
      reportTemplate: "先说明整体规划思路，再输出有序 JSON 步骤供主人在右侧待办清单逐一点击确认。"
    },
    skills: ["bookmarks.read", "launcher.read", "organizer.plan"],
    customSkillInstructions: "",
    decisionGate: {
      worthQuestion: "哪些散落网站和书签需要归类到清晰的新分区、大文件夹或小文件夹？",
      minScore: 0.5,
      categories: ["桌面分区", "桌面文件夹与层级", "常用网站归类", "书签归档"],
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
function wo(v = Date.now()) {
  return {
    id: "emp-site-finder-default",
    name: "记忆找站专员",
    role: "模糊描述找站 · 未果智能推荐",
    description: "根据你的零碎记忆描述，先用本地多路召回漏斗从常用网站与书签中快速筛出候选，再由大模型精准推理匹配；若未找到，主动推荐可靠的外部网站入口。",
    accentColor: "#8b5cf6",
    enabled: !1,
    source: {
      kind: "site-finder",
      folderId: "",
      folderTitle: "本地桌面网站 + 浏览器书签"
    },
    runtime: {
      analyzer: "deepseek",
      piThinking: "medium",
      decisionMode: "llm-fast",
      jevEndpoint: ""
    },
    prompt: {
      systemPrompt: [
        "你是主人的「记忆找站专员」。主人经常只记得一个网站的大致用途、外观特征、领域或零碎英文关键词，需要你帮他从已收藏的常用网站和浏览器书签里找回来。",
        "工作方式：",
        "1. 系统会先通过本地关键词多路召回漏斗初筛出最相关的候选清单；请你结合语义、域名联想和所在文件夹分类，找出 1~5 个最可能的站内命中（matches），说明匹配依据。",
        "2. 绝对不要编造站内原本不存在的 id 或链接。",
        "3. 如果站内候选都不太符合（foundInLibrary = false），或需要补充更顺手的替代工具，请在 recommendations 中推荐 2~4 个真实可靠的知名官方网站/工具入口（必须是明确可访问的 https 网址）。"
      ].join(`
`),
      reportTemplate: "输出严格 JSON，包含 summary、foundInLibrary、matches 与 recommendations。"
    },
    skills: ["bookmarks.read", "launcher.read", "site.recall"],
    customSkillInstructions: "",
    decisionGate: {
      worthQuestion: "哪些本地网站或书签最符合主人的模糊记忆描述？若没有，推荐哪些外部入口？",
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
const $o = /* @__PURE__ */ new Set([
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
function pt(v, C, p, F) {
  const $ = Number(v);
  return Number.isFinite($) ? Math.max(C, Math.min(p, $)) : F;
}
function se(v, C, p = "") {
  return typeof v != "string" ? p : v.trim().slice(0, C);
}
function vt(v) {
  if (!v) return "";
  const C = se(v.model, 120);
  return C || (v.analyzer === "native-pi" ? se(v.piModel, 120) : "");
}
function Zt(v, C = Date.now()) {
  if (!v || typeof v != "object")
    throw new Error("员工配置格式无效。");
  const p = v, F = p.source?.kind === "workspace-organizer" ? _o(C) : p.source?.kind === "site-finder" ? wo(C) : Xt(C), $ = se(p.name, 48);
  if (!$) throw new Error("请输入员工名称。");
  const A = p.source && typeof p.source == "object" ? p.source : {}, E = A.kind === "bili-fav" || A.kind === "bili-history" || A.kind === "workspace-organizer" || A.kind === "site-finder" ? A.kind : "bili-toview", _ = p.runtime && typeof p.runtime == "object" ? p.runtime : {}, O = _.analyzer === "native-pi" ? "native-pi" : "deepseek", G = se(_.piModel, 120), D = se(_.model, 120) || (O === "native-pi" ? G : ""), Y = "llm-fast", K = "", g = p.prompt && typeof p.prompt == "object" ? p.prompt : {}, ee = se(g.systemPrompt, 4e3, F.prompt.systemPrompt), i = se(g.reportTemplate, 2500, F.prompt.reportTemplate), W = Array.isArray(p.skills) ? p.skills : F.skills, y = Array.from(new Set(W.filter((b) => $o.has(b))));
  y.length || (E === "workspace-organizer" || E === "site-finder" ? y.push(...F.skills) : y.push("bili.source", "bili.subtitle"));
  const U = p.decisionGate && typeof p.decisionGate == "object" ? p.decisionGate : {}, L = Array.isArray(U.categories) ? U.categories.map((b) => se(b, 32)).filter(Boolean).slice(0, 12) : [], H = L.length ? Array.from(new Set(L)) : [...F.decisionGate.categories], T = Array.isArray(U.skipCategories) ? U.skipCategories.map((b) => se(b, 32)).filter((b) => H.includes(b)) : F.decisionGate.skipCategories.filter((b) => H.includes(b)), x = p.schedulePolicy && typeof p.schedulePolicy == "object" ? p.schedulePolicy : {}, V = [], I = se(p.id, 64) || `emp-${C}-${Math.random().toString(36).slice(2, 7)}`, Q = se(p.lastError, 240), w = /\bjev\b/i.test(Q);
  return {
    id: I,
    name: $,
    role: se(p.role, 64, "后台智能助手"),
    description: se(p.description, 240),
    accentColor: /^#[0-9a-fA-F]{6}$/.test(String(p.accentColor || "")) ? String(p.accentColor) : "#6366f1",
    enabled: !!p.enabled,
    source: {
      kind: E,
      folderId: E === "bili-fav" ? se(A.folderId, 64) : "",
      folderTitle: E === "bili-fav" ? se(A.folderTitle, 64) : E === "bili-history" ? "播放历史" : E === "workspace-organizer" ? "本地桌面网站 + 浏览器书签" : "稍后再看"
    },
    runtime: {
      analyzer: O,
      model: D,
      piModel: O === "native-pi" ? D : "",
      piThinking: ["off", "minimal", "low", "medium", "high", "xhigh", "max"].includes(_.piThinking) ? _.piThinking : "medium",
      decisionMode: Y,
      jevEndpoint: K
    },
    prompt: {
      systemPrompt: ee,
      reportTemplate: i
    },
    skills: y,
    customSkillInstructions: se(p.customSkillInstructions, 4e3),
    decisionGate: {
      worthQuestion: se(U.worthQuestion, 400, F.decisionGate.worthQuestion),
      minScore: Math.round(pt(U.minScore, 0, 1, F.decisionGate.minScore) * 100) / 100,
      categories: H,
      skipCategories: T,
      skipWithoutSubtitle: !!U.skipWithoutSubtitle,
      retryOnSkip: U.retryOnSkip !== void 0 ? !!U.retryOnSkip : !0
    },
    schedulePolicy: {
      intervalMinutes: Math.round(pt(x.intervalMinutes, 5, 1440, 20)),
      dailyLimit: Math.round(pt(x.dailyLimit, 1, 50, 8)),
      maxFetchItems: Math.round(pt(x.maxFetchItems, 1, 40, 15))
    },
    ownerFeedback: V,
    createdAt: Number.isFinite(p.createdAt) ? p.createdAt : C,
    updatedAt: C,
    lastRunAt: Number.isFinite(p.lastRunAt) ? p.lastRunAt : void 0,
    lastError: (w ? "" : Q) || void 0,
    nextEligibleAt: w ? void 0 : Number.isFinite(p.nextEligibleAt) ? p.nextEligibleAt : void 0
  };
}
function Fo(v, C = {}) {
  return {
    format: Qt,
    exportedAt: C.now ?? Date.now(),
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
function Io(v, C = Date.now()) {
  let p;
  try {
    p = JSON.parse(v);
  } catch {
    throw new Error("员工包文件不是有效的 JSON。");
  }
  if (!p || typeof p != "object")
    throw new Error("员工包内容格式无效。");
  const F = p.format === Qt && p.blueprint ? p.blueprint : p, $ = Zt(
    {
      ...F,
      id: `emp-${C}-${Math.random().toString(36).slice(2, 7)}`,
      enabled: !1,
      lastRunAt: void 0,
      lastError: void 0,
      nextEligibleAt: void 0
    },
    C
  );
  return $.source.kind === "bili-fav" && !$.source.folderId && ($.source.kind = "bili-toview", $.source.folderTitle = "稍后再看"), $;
}
function Ct(v = Date.now()) {
  const C = new Date(v), p = (F) => String(F).padStart(2, "0");
  return `${C.getFullYear()}-${p(C.getMonth() + 1)}-${p(C.getDate())}`;
}
class xt extends Error {
  constructor(C = "扩展后台服务暂不可用，请刷新扩展页面后重试。") {
    super(C), this.name = "EmployeeBackendUnavailable";
  }
}
async function ke(v, C, p = {}) {
  if (!v?.sendMessage)
    throw new xt();
  let F;
  try {
    F = await v.sendMessage({ type: `employee:${C}`, ...p });
  } catch {
    throw new xt();
  }
  if (!F || typeof F != "object")
    throw new xt();
  if (!F.ok)
    throw new Error(typeof F.error == "string" && F.error ? F.error : "后台数字员工操作未确认。");
  return F.result;
}
const So = {
  class: "peek-window",
  role: "dialog",
  "aria-modal": "true",
  "aria-label": "数字员工实时窥屏监视器"
}, Co = { class: "peek-win-bar" }, xo = { class: "peek-win-left" }, Lo = {
  key: 0,
  class: "peek-action-text"
}, Mo = { class: "peek-win-controls" }, Eo = ["disabled"], No = { class: "peek-step-count" }, zo = {
  key: 0,
  class: "peek-stale-bar",
  role: "alert"
}, Po = {
  key: 1,
  class: "peek-empty"
}, Ao = ["disabled"], Bo = {
  key: 2,
  class: "peek-workspace"
}, Ro = { class: "sim-address-bar" }, To = { class: "sim-url" }, Vo = { class: "sim-body" }, Oo = { class: "sim-sidebar" }, Uo = {
  class: "sim-state-box",
  "data-peek-target": "decision-badge"
}, qo = {
  key: 0,
  class: "sim-save-chip",
  "data-peek-target": "library-save"
}, jo = { class: "sim-canvas" }, Do = { class: "sim-section-head" }, Go = { class: "sim-video-grid" }, Ko = ["data-peek-target"], Wo = { class: "sim-cover-wrap" }, Ho = ["src"], Jo = { class: "sim-dur" }, Yo = ["title"], Qo = { class: "sim-v-up" }, Xo = { class: "sim-video-banner" }, Zo = ["src"], ea = { class: "sim-banner-info" }, ta = { class: "sim-banner-meta" }, oa = { key: 0 }, aa = {
  key: 0,
  class: "sim-banner-stats"
}, na = { class: "sim-tabs" }, la = { class: "sim-tab-panel" }, ra = {
  key: 0,
  class: "sim-info-panel",
  "data-peek-target": "info-desc"
}, sa = {
  key: 0,
  class: "sim-pages"
}, ia = { class: "sim-desc" }, da = {
  key: 1,
  class: "sim-comments-panel",
  "data-peek-target": "comments-list"
}, ua = {
  key: 0,
  class: "sim-loading-note"
}, ca = { class: "sim-comment-head" }, pa = {
  key: 0,
  class: "sim-top-tag"
}, va = { class: "sim-likes" }, ma = {
  key: 2,
  class: "sim-subtitle-panel",
  "data-peek-target": "subtitle-lines"
}, fa = {
  key: 0,
  class: "sim-loading-note"
}, ka = {
  key: 0,
  class: "sim-verdict-bar"
}, ga = { class: "peek-cursor-tag" }, ya = {
  class: "peek-timeline",
  "aria-label": "行为轨迹"
}, ba = {
  key: 0,
  class: "peek-tl-list"
}, ha = ["onClick"], _a = { class: "peek-tl-idx" }, wa = { class: "peek-tl-label" }, $a = {
  key: 1,
  class: "peek-tl-list"
}, Fa = { class: "peek-tl-idx" }, Ia = { class: "peek-tl-label" }, Sa = { class: "peek-tl-label" }, Ca = /* @__PURE__ */ gt({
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
  setup(v, { emit: C }) {
    const p = v, F = C, $ = z(null), A = z(null), E = z([]), _ = z(0), O = z(!0);
    let G = null, D = null;
    const Y = z({ x: 80, y: 80, visible: !1 }), K = z(0), g = q(() => {
      if (p.mode === "replay") {
        const w = p.replayFrames || [];
        return w.length ? w[Math.min(_.value, w.length - 1)] || w[0] : null;
      }
      return A.value;
    }), ee = q(() => {
      const w = g.value?.timelineSteps;
      return Array.isArray(w) && w.length ? w : E.value.length ? E.value : g.value?.cursorLabel ? [g.value.cursorLabel] : [];
    }), i = q(() => {
      const w = g.value?.phase;
      return w === "comments" ? "comments" : w === "subtitle" ? "subtitle" : "info";
    });
    function W(w) {
      const b = Math.max(0, Math.floor(Number(w || 0))), M = Math.floor(b / 60), Z = b % 60;
      return `${M}:${String(Z).padStart(2, "0")}`;
    }
    function y(w) {
      const b = Number(w || 0);
      return b >= 1e4 ? `${(b / 1e4).toFixed(1)}万` : String(b);
    }
    async function U() {
      await Ht();
      const w = $.value, b = g.value;
      if (!w || !b) {
        Y.value.visible = !1;
        return;
      }
      const M = w.getBoundingClientRect(), Z = w.querySelector(`[data-peek-target="${b.cursorTarget}"]`);
      if (!Z) {
        Y.value = { x: Math.round(M.width * 0.45), y: Math.round(M.height * 0.42), visible: !0 };
        return;
      }
      const ge = Z.getBoundingClientRect(), te = Math.max(16, Math.min(M.width - 140, ge.left - M.left + Math.min(ge.width * 0.42, 110))), re = Math.max(16, Math.min(M.height - 36, ge.top - M.top + Math.min(ge.height * 0.48, 52)));
      Y.value = { x: Math.round(te), y: Math.round(re), visible: !0 }, K.value++;
    }
    $e(g, () => {
      U();
    }, { immediate: !0, deep: !0 });
    function L() {
      G && (clearInterval(G), G = null);
    }
    function H() {
      if (L(), p.mode !== "replay") return;
      const w = p.replayFrames || [];
      w.length <= 1 || (G = setInterval(() => {
        O.value && (_.value < w.length - 1 ? _.value++ : O.value = !1);
      }, 1500));
    }
    function T() {
      const w = p.replayFrames || [];
      w.length && (!O.value && _.value >= w.length - 1 && (_.value = 0), O.value = !O.value);
    }
    function x(w) {
      if (!w || p.employeeId && w.employeeId !== p.employeeId) return;
      const b = A.value;
      b && b.updatedAt === w.updatedAt && b.bvid === w.bvid && b.cursorTarget === w.cursorTarget && b.cursorLabel === w.cursorLabel && b.active === w.active && b.activeVideo?.desc === w.activeVideo?.desc && b.activeVideo?.descStatus === w.activeVideo?.descStatus && (b.toolHistory?.length || 0) === (w.toolHistory?.length || 0) && (b.timelineSteps?.length || 0) === (w.timelineSteps?.length || 0) || (w.phase === "source" && w.cursorTarget === "folder" ? E.value = w.cursorLabel ? [w.cursorLabel] : [] : w.cursorLabel && E.value[E.value.length - 1] !== w.cursorLabel && (E.value = [...E.value.slice(-19), w.cursorLabel]), A.value = w);
    }
    async function V() {
      if (!(p.mode !== "live" || typeof chrome > "u" || !chrome.storage?.local))
        try {
          const w = await chrome.storage.local.get(Me);
          x(w?.[Me]);
        } catch {
        }
    }
    function I(w, b) {
      p.mode !== "live" || b !== "local" || !w[Me] || x(w[Me].newValue);
    }
    function Q(w) {
      w.key === "Escape" && (w.stopPropagation(), F("close"));
    }
    return yt(() => {
      document.addEventListener("keydown", Q), window.addEventListener("resize", U), p.mode === "live" ? (V(), typeof chrome < "u" && chrome.storage?.onChanged?.addListener && chrome.storage.onChanged.addListener(I), D = setInterval(() => {
        V();
      }, 400)) : (_.value = 0, O.value = !0, H()), U();
    }), bt(() => {
      L(), D && (clearInterval(D), D = null), document.removeEventListener("keydown", Q), window.removeEventListener("resize", U), typeof chrome < "u" && chrome.storage?.onChanged?.removeListener && chrome.storage.onChanged.removeListener(I);
    }), (w, b) => (l(), r("div", {
      class: "peek-overlay",
      onClick: b[4] || (b[4] = Be((M) => F("close"), ["self"]))
    }, [
      e("section", So, [
        e("header", Co, [
          e("div", xo, [
            e("span", {
              class: R(["peek-status-badge", { live: v.mode === "live" && g.value?.active }])
            }, [
              b[5] || (b[5] = e("i", { class: "peek-status-dot" }, null, -1)),
              e("span", null, u(v.mode === "live" ? g.value?.active ? "LIVE 实况窥屏" : "最近一次实况" : "历史轨迹回放"), 1)
            ], 2),
            e("strong", null, u(g.value?.employeeName || v.employeeName || "数字员工"), 1),
            g.value ? (l(), r("span", Lo, u(g.value.cursorLabel), 1)) : h("", !0)
          ]),
          e("div", Mo, [
            v.mode === "live" && v.employeeId ? (l(), r("button", {
              key: 0,
              type: "button",
              class: "peek-ctl-btn",
              disabled: v.running || !!g.value?.active,
              onClick: b[0] || (b[0] = (M) => F("runNow", v.employeeId))
            }, u(v.running || g.value?.active ? "执行中…" : "▶ 立即试跑 1 条"), 9, Eo)) : h("", !0),
            v.mode === "replay" && (v.replayFrames?.length || 0) > 1 ? (l(), r(j, { key: 1 }, [
              e("button", {
                type: "button",
                class: "peek-ctl-btn",
                onClick: T
              }, u(O.value ? "暂停" : _.value >= (v.replayFrames?.length || 1) - 1 ? "重播" : "继续"), 1),
              e("span", No, u(_.value + 1) + " / " + u(v.replayFrames?.length), 1)
            ], 64)) : h("", !0),
            e("button", {
              type: "button",
              class: "peek-close-btn",
              "aria-label": "关闭监视器",
              onClick: b[1] || (b[1] = (M) => F("close"))
            }, "×")
          ])
        ]),
        v.mode === "live" && v.backendStale ? (l(), r("div", zo, [
          b[6] || (b[6] = e("span", null, "检测到扩展后台 `background.js` 尚未重载，当前不会推送实时窥屏画面。", -1)),
          e("button", {
            type: "button",
            class: "peek-ctl-btn",
            onClick: b[2] || (b[2] = (M) => F("reloadExtension"))
          }, "🔄 立即热重载扩展")
        ])) : h("", !0),
        g.value ? (l(), r("div", Bo, [
          e("div", {
            ref_key: "stageRef",
            ref: $,
            class: "peek-stage"
          }, [
            e("div", Ro, [
              b[9] || (b[9] = e("span", { class: "sim-lock" }, "Bilibili · 插件视野仿真", -1)),
              e("span", To, u(g.value.bvid ? `bilibili.com/video/${g.value.bvid}` : `bilibili.com · ${g.value.sourceTitle}`), 1)
            ]),
            e("div", Vo, [
              e("aside", Oo, [
                b[13] || (b[13] = e("div", { class: "sim-side-label" }, "数据源", -1)),
                e("div", {
                  class: R(["sim-folder-item", { active: g.value.phase === "source" }]),
                  "data-peek-target": "folder"
                }, [
                  b[10] || (b[10] = e("span", { class: "sim-folder-dot" }, null, -1)),
                  e("span", null, u(g.value.sourceTitle), 1)
                ], 2),
                b[14] || (b[14] = e("div", {
                  class: "sim-side-label",
                  style: { "margin-top": "10px" }
                }, "工作状态", -1)),
                e("div", Uo, [
                  g.value.verdict ? (l(), r(j, { key: 0 }, [
                    e("strong", {
                      class: R({ ok: g.value.verdict.worth, skip: !g.value.verdict.worth })
                    }, u(g.value.verdict.worth ? "推荐沉淀" : "判定跳过"), 3),
                    e("span", null, u(g.value.verdict.category) + " · " + u(Math.round(g.value.verdict.score * 100)) + "分", 1)
                  ], 64)) : (l(), r(j, { key: 1 }, [
                    b[11] || (b[11] = e("strong", null, "自主探索中", -1)),
                    b[12] || (b[12] = e("span", null, "按需调用工具研判", -1))
                  ], 64))
                ]),
                g.value.phase === "done" || g.value.cursorTarget === "library-save" ? (l(), r("div", qo, " ✓ 已写入资料库 ")) : h("", !0)
              ]),
              e("main", jo, [
                g.value.phase === "source" || !g.value.activeVideo ? (l(), r(j, { key: 0 }, [
                  e("div", Do, [
                    e("strong", null, u(g.value.sourceTitle), 1),
                    e("small", null, "扫描前 " + u(g.value.sourceVideos.length) + " 条候选视频", 1)
                  ]),
                  e("div", Go, [
                    (l(!0), r(j, null, X(g.value.sourceVideos, (M) => (l(), r("div", {
                      key: M.bvid,
                      class: R(["sim-video-card", { picked: M.bvid === g.value.bvid }]),
                      "data-peek-target": M.bvid === g.value.bvid ? "video-card" : void 0
                    }, [
                      e("div", Wo, [
                        M.cover ? (l(), r("img", {
                          key: 0,
                          src: M.cover,
                          alt: ""
                        }, null, 8, Ho)) : h("", !0),
                        e("span", Jo, u(W(M.duration)), 1)
                      ]),
                      e("div", {
                        class: "sim-v-title",
                        title: M.title
                      }, u(M.title), 9, Yo),
                      e("div", Qo, u(M.author), 1)
                    ], 10, Ko))), 128))
                  ])
                ], 64)) : (l(), r(j, { key: 1 }, [
                  e("div", Xo, [
                    g.value.activeVideo.cover ? (l(), r("img", {
                      key: 0,
                      class: "sim-banner-cover",
                      src: g.value.activeVideo.cover,
                      alt: ""
                    }, null, 8, Zo)) : h("", !0),
                    e("div", ea, [
                      e("h4", null, u(g.value.activeVideo.title), 1),
                      e("div", ta, [
                        e("span", null, "UP：" + u(g.value.activeVideo.author), 1),
                        g.value.activeVideo.tname ? (l(), r("span", oa, u(g.value.activeVideo.tname), 1)) : h("", !0),
                        e("span", null, u(g.value.activeVideo.bvid), 1)
                      ]),
                      g.value.activeVideo.stat ? (l(), r("div", aa, [
                        e("span", null, "播放 " + u(y(g.value.activeVideo.stat.view)), 1),
                        e("span", null, "点赞 " + u(y(g.value.activeVideo.stat.like)), 1),
                        e("span", null, "投币 " + u(y(g.value.activeVideo.stat.coin)), 1),
                        e("span", null, "收藏 " + u(y(g.value.activeVideo.stat.favorite)), 1)
                      ])) : h("", !0)
                    ])
                  ]),
                  e("div", na, [
                    e("span", {
                      class: R(["sim-tab", { active: i.value === "info" }]),
                      "data-peek-target": "tab-info"
                    }, "简介与分P", 2),
                    e("span", {
                      class: R(["sim-tab", { active: i.value === "comments" }]),
                      "data-peek-target": "tab-comments"
                    }, "评论区", 2),
                    e("span", {
                      class: R(["sim-tab", { active: i.value === "subtitle" }]),
                      "data-peek-target": "tab-subtitle"
                    }, "字幕正文", 2)
                  ]),
                  e("div", la, [
                    i.value === "info" ? (l(), r("div", ra, [
                      g.value.activeVideo.pages?.length ? (l(), r("div", sa, [
                        (l(!0), r(j, null, X(g.value.activeVideo.pages, (M) => (l(), r("span", {
                          key: M.page,
                          class: "sim-page-pill"
                        }, " P" + u(M.page) + " " + u(M.part || "正片"), 1))), 128))
                      ])) : h("", !0),
                      e("p", ia, u(g.value.activeVideo.desc || (g.value.activeVideo.descStatus === "loading" ? "正在获取视频简介内容…" : g.value.activeVideo.descStatus === "unavailable" ? "暂时无法获取视频简介。" : "该视频暂无简介。")), 1)
                    ])) : i.value === "comments" ? (l(), r("div", da, [
                      g.value.comments?.length ? h("", !0) : (l(), r("div", ua, "正在拉取 UP 主置顶与高赞评论…")),
                      (l(!0), r(j, null, X(g.value.comments, (M, Z) => (l(), r("div", {
                        key: Z,
                        class: R(["sim-comment-row", { pinned: M.isTop }])
                      }, [
                        e("div", ca, [
                          M.isTop ? (l(), r("span", pa, "📌 置顶")) : h("", !0),
                          e("strong", null, u(M.author), 1),
                          e("span", va, "👍 " + u(M.likes), 1)
                        ]),
                        e("p", null, u(M.message), 1)
                      ], 2))), 128))
                    ])) : (l(), r("div", ma, [
                      g.value.subtitleLines?.length ? h("", !0) : (l(), r("div", fa, "正在加载 WBI 字幕轨道…")),
                      (l(!0), r(j, null, X(g.value.subtitleLines, (M, Z) => (l(), r("div", {
                        key: Z,
                        class: "sim-sub-line"
                      }, u(M), 1))), 128))
                    ]))
                  ]),
                  g.value.verdict ? (l(), r("div", ka, [
                    e("strong", null, u(g.value.verdict.category) + " · " + u(Math.round(g.value.verdict.score * 100)) + "分", 1),
                    e("span", null, u(g.value.verdict.reason), 1)
                  ])) : h("", !0)
                ], 64))
              ])
            ]),
            Y.value.visible ? (l(), r("div", {
              key: 0,
              class: "peek-cursor",
              style: ft({ transform: `translate3d(${Y.value.x}px, ${Y.value.y}px, 0)` })
            }, [
              (l(), r("span", {
                key: K.value,
                class: "peek-cursor-ripple"
              })),
              b[15] || (b[15] = e("svg", {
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
              e("span", ga, u(g.value.cursorLabel), 1)
            ], 4)) : h("", !0)
          ], 512),
          e("aside", ya, [
            b[17] || (b[17] = e("div", { class: "peek-tl-head" }, "AI 行为时间轴", -1)),
            v.mode === "replay" && v.replayFrames?.length ? (l(), r("div", ba, [
              (l(!0), r(j, null, X(v.replayFrames, (M, Z) => (l(), r("button", {
                key: Z,
                type: "button",
                class: R(["peek-tl-item", { active: Z === _.value, done: Z < _.value }]),
                onClick: (ge) => {
                  _.value = Z, O.value = !1;
                }
              }, [
                e("span", _a, u(Z + 1), 1),
                e("span", wa, u(M.cursorLabel), 1)
              ], 10, ha))), 128))
            ])) : (l(), r("div", $a, [
              (l(!0), r(j, null, X(ee.value, (M, Z) => (l(), r("div", {
                key: `tl-${Z}`,
                class: R(["peek-tl-item", Z === ee.value.length - 1 ? "active" : "done"])
              }, [
                e("span", Fa, u(Z === ee.value.length - 1 && g.value.active ? "•" : Z + 1), 1),
                e("span", Ia, u(M), 1)
              ], 2))), 128)),
              (l(!0), r(j, null, X(g.value.toolHistory, (M, Z) => (l(), r("div", {
                key: Z,
                class: "peek-tl-item done"
              }, [
                b[16] || (b[16] = e("span", { class: "peek-tl-idx" }, "✓", -1)),
                e("span", Sa, u(M.summary), 1)
              ]))), 128))
            ]))
          ])
        ])) : (l(), r("div", Po, [
          b[7] || (b[7] = e("h3", null, "暂无可展示的窥屏实况", -1)),
          b[8] || (b[8] = e("p", null, "请点击下方「立即试跑 1 条」或开启后台巡检，员工读取收藏夹、视频简介、评论区与字幕的每一步动作都会在这里实时呈现。", -1)),
          v.mode === "live" && v.employeeId ? (l(), r("button", {
            key: 0,
            type: "button",
            class: "peek-ctl-btn",
            style: { "margin-top": "12px" },
            disabled: v.running,
            onClick: b[3] || (b[3] = (M) => F("runNow", v.employeeId))
          }, u(v.running ? "执行中…" : "▶ 立即试跑 1 条"), 9, Ao)) : h("", !0)
        ]))
      ])
    ]));
  }
}), xa = /* @__PURE__ */ ht(Ca, [["__scopeId", "data-v-54fbbe37"]]), La = (v) => v === "rename_folder" || v === "remove_folder" || v === "merge_folders";
function eo(v, C, p) {
  const F = C ? p(C) : void 0;
  if (C && !F) throw new Error("找不到目标文件夹。");
  const $ = /* @__PURE__ */ new Set([v]);
  for (let A = C; A; A = p(A)?.parentId) {
    if ($.has(A)) throw new Error("不能合并到自身或子文件夹。");
    $.add(A);
  }
  return F;
}
function Ma(v, C, p, F, $, A) {
  const E = v.get(F);
  if (!E || F === A) throw new Error("找不到要整理的文件夹。");
  if (p === "rename_folder" && (!$ || $ === A || v.has($))) throw new Error("文件夹名称不可用。");
  const _ = p === "merge_folders" ? $ : E.parent;
  if (p === "merge_folders" && !_) throw new Error("请选择合并目标。");
  eo(F, _, (Y) => {
    const K = v.get(Y);
    return K && { parentId: K.parent };
  });
  const O = p === "rename_folder" ? $ : _, G = _ && v.get(_)?.page || E.page, D = /* @__PURE__ */ new Set([F]);
  for (let Y = !0; Y; ) {
    Y = !1;
    for (const [K, g] of v) g.parent && D.has(g.parent) && !D.has(K) && (D.add(K), Y = !0);
  }
  v.delete(F), p === "rename_folder" && O && v.set(O, { ...E, name: O });
  for (const [Y, K] of v) {
    if (!D.has(Y)) continue;
    const g = { ...K, page: G };
    K.parent === F && (O ? g.parent = O : delete g.parent), v.set(Y, g);
  }
  for (const Y of C)
    Y.group && D.has(Y.group) && (Y.page = G), Y.group === F && (Y.group = O || A);
}
const Ge = "常用网站";
function mt(v) {
  try {
    const C = new URL(String(v || ""));
    return /^https?:$/.test(C.protocol) && !C.username && !C.password ? C.href : "";
  } catch {
    return "";
  }
}
function Ie(v, C, p = !1) {
  const F = { ...v.params };
  for (const [$, A] of Object.entries(v.refs || {})) {
    const E = C.find((_) => _.id === A);
    if (!E || p && E.status !== "applied" || E.status === "skipped" || E.status === "undone") throw new Error(`前置步骤尚未生效，请先执行 #${E?.order || "?"}。`);
    if ($ === "partition")
      v.type === "create_launcher_folder" ? F.partitionName = E.params.partitionName : F.targetPartition = E.params.partitionName;
    else if ($ === "folder") F.targetFolder = E.params.folderName;
    else if ($ === "parentFolder") F.parentFolderName = E.params.folderName;
    else {
      const _ = p ? E.result?.bookmarkFolderId : E.result?.bookmarkFolderId || `new:${E.id}`;
      if (!_) throw new Error("找不到新建的书签目录。");
      $ === "bookmarkParent" ? F.parentBookmarkId = _ : F.targetFolder = _;
    }
  }
  if (p) {
    const $ = C.find((A) => v.dependsOn?.includes(A.id) && A.status !== "applied");
    if ($) throw new Error(`请先执行 #${$.order}。`);
  }
  return F;
}
function Ea(v) {
  for (const C of v) {
    let p = C.params;
    try {
      p = Ie(C, v);
    } catch {
    }
    switch (C.type) {
      case "rename_folder":
      case "rename_link":
        C.title = `将「${p.sourceLabel}」改名为「${p.newName}」`;
        break;
      case "remove_folder":
        C.title = `移除「${p.sourceLabel}」，内容移到上一级`;
        break;
      case "merge_folders":
        C.title = `将「${p.sourceLabel}」合并到「${p.targetBookmarkPath || p.targetFolder}」`;
        break;
      case "create_partition":
        C.title = `新建分区「${p.partitionName}」`;
        break;
      case "create_launcher_folder":
        C.title = `在「${p.partitionName}${p.parentFolderName ? ` / ${p.parentFolderName}` : ""}」新建${p.folderSize === "large" ? "大" : "小"}文件夹「${p.folderName}」`;
        break;
      case "move_quick_link":
        C.title = `将网站「${p.linkTitle}」移至「${p.targetPartition} / ${p.targetFolder || Ge}」`;
        break;
      case "promote_bookmark_to_launcher":
        C.title = `将书签「${p.bookmarkTitle}」添加到「${p.targetPartition} / ${p.targetFolder || Ge}」`;
        break;
      case "create_bookmark_folder": {
        const F = v.find(($) => $.id === C.refs?.bookmarkParent);
        C.title = `在书签目录「${F?.params.folderName || p.parentBookmarkPath || p.parentBookmarkId}」下新建「${p.folderName}」`;
        break;
      }
      case "move_bookmark": {
        const F = v.find(($) => $.id === C.refs?.bookmarkTarget);
        C.title = `将书签「${p.bookmarkTitle}」移至「${F?.params.folderName || p.targetBookmarkPath || p.targetFolder}」`;
        break;
      }
    }
  }
}
function Wt(v, C, p, F = "proposal") {
  const $ = new Map(v.partitions.map((i) => [i.id, { ...i }])), A = new Map(v.folders.map((i) => [i.name, { ...i, size: i.size === "large" ? "large" : "small", badge: void 0 }])), E = v.links.map((i) => ({ ...i, badge: void 0 })), _ = v.bookmarkFolders.map((i) => ({ ...i, badge: void 0 })), O = v.bookmarks.map((i) => ({ ...i, badge: void 0 })), G = /* @__PURE__ */ new Set(), D = (i) => {
    G.has(i) || (G.add(i), C.find((W) => W.id === i)?.dependsOn?.forEach(D));
  };
  p && D(p);
  const Y = /* @__PURE__ */ new Set(), K = [];
  for (const i of C) {
    const W = i.status === "applied";
    if (!W && (F === "actual" || !["pending", "error"].includes(i.status) || p && !G.has(i.id)) || i.dependsOn?.some((L) => !Y.has(L))) continue;
    let y;
    try {
      y = Ie(i, C);
    } catch {
      K.push(`#${i.order}：前置步骤未生效或已跳过。`);
      continue;
    }
    const U = W ? "applied" : "new";
    if (i.type === "rename_link") {
      const L = y.scope === "desktop" ? E.find((H) => H.id === y.linkId) : O.find((H) => H.id === y.bookmarkId);
      L && y.newName && (L.title = y.newName);
    } else if (La(i.type) && y.sourceFolder)
      try {
        if (y.scope === "desktop") Ma(A, E, i.type, y.sourceFolder, i.type === "rename_folder" ? y.newName : y.targetFolder, Ge);
        else {
          const L = _.findIndex((T) => T.id === y.sourceFolder), H = _[L];
          if (!H) continue;
          if (i.type === "rename_folder" && y.newName) H.title = y.newName;
          else {
            const T = eo(H.id, i.type === "merge_folders" ? y.targetFolder : H.parentId, (x) => _.find((V) => V.id === x));
            if (!T) continue;
            for (const x of [..._, ...O]) x.parentId === H.id && (x.parentId = T.id);
            _.splice(L, 1);
          }
        }
      } catch (L) {
        K.push(`#${i.order}：${L.message}`);
        continue;
      }
    else if (i.type === "create_partition" && y.partitionName) $.set(y.partitionName, { id: y.partitionName, label: y.partitionName, badge: U });
    else if (i.type === "create_launcher_folder" && y.folderName) {
      const L = y.parentFolderName ? A.get(y.parentFolderName)?.page : y.partitionName;
      if (!L || !$.has(L) || L !== y.partitionName || A.has(y.folderName)) {
        K.push(`#${i.order}：文件夹目标冲突。`);
        continue;
      }
      A.set(y.folderName, { name: y.folderName, page: L, size: y.folderSize === "large" ? "large" : "small", parent: y.parentFolderName, linkCount: 0, badge: U });
    } else if (i.type === "move_quick_link" || i.type === "promote_bookmark_to_launcher") {
      const L = y.targetFolder || Ge, H = L === Ge ? y.targetPartition : A.get(L)?.page;
      if (!H || !$.has(H) || H !== y.targetPartition) {
        K.push(`#${i.order}：目标不存在或分区冲突，保留原位置。`);
        continue;
      }
      const T = i.type === "move_quick_link" ? E.find((x) => x.id === y.linkId) : E.find((x) => x.url === y.bookmarkUrl);
      T ? Object.assign(T, { page: H, group: L, badge: W ? "applied" : "moved" }) : i.type === "promote_bookmark_to_launcher" && y.bookmarkUrl && E.push({ id: `preview:${i.id}`, title: y.bookmarkTitle || y.bookmarkUrl, url: y.bookmarkUrl, page: H, group: L, badge: W ? "applied" : "promoted" });
    } else if (i.type === "create_bookmark_folder" && y.folderName) {
      const L = _.find((H) => H.id === y.parentBookmarkId);
      if (!L) {
        K.push(`#${i.order}：书签父目录不存在。`);
        continue;
      }
      _.push({ id: i.result?.bookmarkFolderId || `new:${i.id}`, title: y.folderName, parentId: L.id, path: `${L.path} / ${y.folderName}`, childCount: 0, badge: U });
    } else if (i.type === "move_bookmark") {
      const L = _.find((T) => T.id === y.targetFolder), H = O.find((T) => T.id === y.bookmarkId);
      if (!L || !H) {
        K.push(`#${i.order}：书签目标不存在，保留原位置。`);
        continue;
      }
      Object.assign(H, { parentId: L.id, folderPath: L.path, badge: W ? "applied" : "moved" });
    }
    Y.add(i.id);
  }
  const g = [...$.values()].map((i) => ({
    ...i,
    folders: [...A.values()].filter((W) => W.page === i.id).map((W) => ({ ...W, links: E.filter((y) => y.page === i.id && y.group === W.name) })),
    looseLinks: E.filter((W) => W.page === i.id && (W.group === Ge || !A.has(W.group)))
  })), ee = (i) => {
    const W = [i.title], y = /* @__PURE__ */ new Set([i.id]);
    let U = _.find((L) => L.id === i.parentId);
    for (; U && !y.has(U.id); )
      W.unshift(U.title), y.add(U.id), U = _.find((L) => L.id === U?.parentId);
    return W.join(" / ");
  };
  return { partitions: g, bookmarkFolders: _.map((i) => ({ ...i, path: ee(i), items: O.filter((W) => W.parentId === i.id) })), warnings: K };
}
const Na = ["aria-label"], za = { class: "org-head-left" }, Pa = { key: 0 }, Aa = { key: 1 }, Ba = { class: "org-head-actions" }, Ra = ["disabled"], Ta = ["disabled"], Va = { class: "org-body" }, Oa = { class: "org-stage-bar" }, Ua = {
  class: "org-view-tabs",
  role: "tablist"
}, qa = ["aria-selected"], ja = ["aria-selected"], Da = { class: "org-stage-right" }, Ga = {
  class: "org-view-tabs org-mode-tabs",
  role: "tablist",
  "aria-label": "预览视角"
}, Ka = ["aria-selected"], Wa = ["aria-selected"], Ha = ["aria-selected"], Ja = ["data-mode"], Ya = {
  key: 0,
  class: "org-stage-empty"
}, Qa = ["disabled"], Xa = {
  key: 1,
  class: "org-desktop-preview",
  "data-peek-target": "org-folders"
}, Za = { class: "part-tabs" }, en = ["data-peek-part", "data-peek-part-label", "onClick"], tn = { key: 0 }, on = { key: 1 }, an = {
  key: 0,
  class: "part-canvas",
  "data-peek-target": "org-links"
}, nn = {
  key: 0,
  class: "launcher-items launcher-site-items org-preview-grid"
}, ln = ["data-peek-folder", "title", "onClick", "onKeydown"], rn = ["href", "data-peek-link", "title"], sn = {
  key: 0,
  class: "peek-corner-badge moved"
}, dn = {
  key: 1,
  class: "peek-corner-badge moved"
}, un = {
  key: 1,
  class: "mini-empty"
}, cn = {
  key: 2,
  class: "org-flow-svg",
  "aria-hidden": "true"
}, pn = ["d"], vn = ["d", "marker-end"], mn = ["cx", "cy"], fn = {
  key: 0,
  class: "org-folder-drawer",
  "aria-label": "文件夹展开预览"
}, kn = { class: "org-folder-drawer-head" }, gn = { class: "org-folder-drawer-title" }, yn = ["title"], bn = {
  key: 1,
  class: "drawer-state-pill new"
}, hn = {
  key: 2,
  class: "drawer-state-pill applied"
}, _n = { class: "org-folder-drawer-actions" }, wn = { class: "org-folder-drawer-body" }, $n = {
  key: 0,
  class: "launcher-items launcher-site-items org-preview-grid"
}, Fn = ["data-peek-folder", "onClick", "onKeydown"], In = ["href", "data-peek-link", "title"], Sn = {
  key: 0,
  class: "peek-corner-badge moved"
}, Cn = {
  key: 1,
  class: "mini-empty"
}, xn = {
  key: 2,
  class: "org-desktop-preview org-bookmarks-preview",
  "data-peek-target": "org-folders"
}, Ln = { class: "part-tabs" }, Mn = ["data-peek-bm-folder", "data-peek-bm-id", "onClick"], En = { key: 0 }, Nn = { key: 1 }, zn = {
  key: 0,
  class: "part-canvas",
  "data-peek-target": "org-links"
}, Pn = {
  key: 0,
  class: "launcher-items launcher-site-items org-preview-grid"
}, An = ["data-peek-bm-folder", "data-peek-bm-id", "title", "onClick", "onKeydown"], Bn = ["href", "data-peek-bm-item", "title"], Rn = {
  key: 0,
  class: "peek-corner-badge moved"
}, Tn = {
  key: 1,
  class: "peek-corner-badge moved"
}, Vn = {
  key: 1,
  class: "mini-empty"
}, On = {
  key: 2,
  class: "org-flow-svg",
  "aria-hidden": "true"
}, Un = ["d"], qn = ["d", "marker-end"], jn = ["cx", "cy"], Dn = {
  key: 0,
  class: "org-folder-drawer",
  "aria-label": "书签文件夹展开预览"
}, Gn = { class: "org-folder-drawer-head" }, Kn = { class: "org-folder-drawer-title" }, Wn = {
  key: 1,
  class: "drawer-state-pill new"
}, Hn = {
  key: 2,
  class: "drawer-state-pill applied"
}, Jn = { class: "org-folder-drawer-actions" }, Yn = { class: "org-folder-drawer-body" }, Qn = {
  key: 0,
  class: "launcher-items launcher-site-items org-preview-grid"
}, Xn = ["data-peek-bm-folder", "data-peek-bm-id", "onClick", "onKeydown"], Zn = ["href", "data-peek-bm-item", "title"], el = {
  key: 0,
  class: "peek-corner-badge moved"
}, tl = {
  key: 1,
  class: "mini-empty"
}, ol = { class: "peek-cursor-tag" }, al = {
  class: "org-checklist",
  "data-peek-target": "org-approval"
}, nl = { class: "checklist-head" }, ll = ["disabled"], rl = {
  key: 0,
  class: "step-toast confirm-box"
}, sl = { class: "confirm-btns" }, il = {
  key: 1,
  class: "step-toast err",
  role: "alert"
}, dl = {
  key: 2,
  class: "step-toast ok",
  role: "status"
}, ul = {
  key: 3,
  class: "step-toast err",
  role: "alert"
}, cl = {
  key: 4,
  class: "live-steps"
}, pl = {
  key: 5,
  class: "todo-list"
}, vl = ["onMouseenter"], ml = ["disabled", "title", "onClick"], fl = { key: 0 }, kl = { key: 1 }, gl = ["onClick"], yl = { class: "todo-top" }, bl = { class: "step-num" }, hl = {
  key: 0,
  class: "status-tag applied"
}, _l = {
  key: 1,
  class: "status-tag skipped"
}, wl = {
  key: 2,
  class: "status-tag skipped"
}, $l = {
  key: 3,
  class: "status-tag skipped"
}, Fl = { class: "todo-title" }, Il = {
  key: 0,
  class: "todo-dep"
}, Sl = {
  key: 1,
  class: "todo-reason"
}, Cl = {
  key: 2,
  class: "todo-err"
}, xl = {
  key: 3,
  class: "todo-edit-row"
}, Ll = ["maxlength"], Ml = { class: "todo-ops" }, El = ["disabled", "onClick"], Nl = ["disabled", "onClick"], zl = ["disabled", "onClick"], Pl = ["disabled", "onClick"], Al = {
  key: 6,
  class: "todo-empty"
}, Bl = /* @__PURE__ */ gt({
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
  setup(v, { emit: C }) {
    const p = v, F = C, $ = z(null), A = z(null), E = q(() => A.value?.id === p.latestRun?.id ? A.value : p.latestRun);
    $e(
      () => p.latestRun,
      (o, n) => {
        o?.id !== n?.id ? (A.value = null, Q.value = "", H.value = void 0, O.value = !1) : o && (o.organizerRevision || 0) >= (A.value?.organizerRevision || 0) && (A.value = o);
      }
    );
    const _ = z("step");
    $e(
      () => p.employeeId,
      () => {
        $.value = null, H.value = void 0;
      }
    );
    const O = z(!1), { panelRef: G, headerRef: D, initialStyle: Y, onHeaderPointerDown: K } = Yt({
      windowId: "organizer-approval",
      managed: !1,
      defaultWidth: 1140,
      defaultHeight: 740,
      minWidth: 360,
      minHeight: 320
    }), g = z(null), ee = z(null), i = z("desktop"), W = z(""), y = z(""), U = z(""), L = z(""), H = z(void 0), T = z(""), x = z(!1), V = z(""), I = z(""), Q = z(""), w = z(""), b = z("small"), M = z({ x: 110, y: 90, visible: !1 }), Z = z(0);
    let ge = null;
    const te = q(
      () => !!p.running || !E.value && !!($.value?.active && $.value?.employeeId === p.employeeId)
    ), re = q(() => E.value?.organizerSnapshot && !te.value ? E.value.organizerSnapshot : $.value?.employeeId === p.employeeId && $.value.organizerSnapshot || null), Fe = q(() => te.value ? $.value?.employeeId === p.employeeId ? $.value.organizerSteps || [] : [] : E.value ? E.value.planSteps || [] : $.value?.organizerSteps || []), ne = q(() => {
      const o = JSON.parse(JSON.stringify(Fe.value)), n = o.find((t) => t.id === Q.value);
      return n && (n.type === "create_partition" ? n.params.partitionName = w.value : n.params.folderName = w.value, n.type === "create_launcher_folder" && (n.params.folderSize = b.value)), Ea(o), o;
    }), ve = q(
      () => H.value || T.value || void 0
    ), Ee = q(() => ve.value && ne.value.find((o) => o.id === ve.value) || null), Re = q(() => _.value === "actual" ? /* @__PURE__ */ new Set() : _.value === "step" && Ee.value ? ["pending", "error"].includes(Ee.value.status) ? /* @__PURE__ */ new Set([Ee.value.id]) : /* @__PURE__ */ new Set() : new Set(ne.value.filter((o) => ["pending", "error"].includes(o.status)).map((o) => o.id))), Te = q(() => {
      const o = Ee.value;
      return _.value === "step" && o && ["pending", "error"].includes(o.status) && (o.type === "remove_folder" || o.type === "merge_folders") ? ne.value.map((n) => n.id === o.id ? { ...n, status: "skipped" } : n) : ne.value;
    }), le = q(() => re.value ? Wt(
      re.value,
      Te.value,
      _.value === "step" ? ve.value : void 0,
      _.value === "actual" ? "actual" : "proposal"
    ) : { partitions: [], bookmarkFolders: [], warnings: [] }), de = q(() => re.value ? Wt(re.value, ne.value, void 0, "actual") : { partitions: [], bookmarkFolders: [], warnings: [] }), Ve = q(() => Fe.value.some((o) => o.status === "applying" || o.status === "undoing"));
    $e(
      () => le.value.partitions,
      (o) => {
        o.length && (!W.value || !o.some((n) => n.id === W.value)) && (W.value = o[0].id);
      },
      { immediate: !0 }
    );
    const ue = q(
      () => le.value.partitions.find((o) => o.id === W.value) || le.value.partitions[0] || null
    );
    $e(
      [() => W.value, () => i.value, () => _.value],
      () => {
        y.value && !ue.value?.folders.some((o) => o.name === y.value) && (y.value = "");
      }
    );
    const Oe = q(
      () => (ue.value?.folders || []).filter((o) => !o.parent)
    ), me = q(
      () => y.value && ue.value?.folders.find((o) => o.name === y.value) || null
    ), Ke = q(
      () => me.value ? (ue.value?.folders || []).filter((o) => o.parent === me.value?.name) : []
    );
    function tt(o) {
      const n = ue.value?.folders || [];
      let t = n.find((P) => P.name === o);
      const c = /* @__PURE__ */ new Set();
      for (; t?.parent && !c.has(t.name); ) {
        c.add(t.name);
        const P = n.find((k) => k.name === t.parent);
        if (!P) break;
        t = P;
      }
      return t?.name || o;
    }
    const Se = q(() => {
      const o = ue.value;
      if (!o) return [];
      const n = de.value.partitions.find((m) => m.id === o.id), t = new Set(o.folders.map((m) => m.name)), c = /* @__PURE__ */ new Map(), P = Re.value;
      for (const m of ne.value) {
        if (!P.has(m.id)) continue;
        let S = m.params;
        try {
          S = Ie(m, ne.value);
        } catch {
          continue;
        }
        if ((m.type === "move_quick_link" || m.type === "promote_bookmark_to_launcher") && S.targetFolder && t.has(S.targetFolder)) {
          const B = m.type === "move_quick_link" ? S.linkId : `preview:${m.id}`;
          B && c.set(B, {
            targetFolder: S.targetFolder,
            rootFolder: tt(S.targetFolder),
            stepId: m.id
          });
        }
      }
      const k = [], f = /* @__PURE__ */ new Set();
      for (const m of n?.looseLinks || []) {
        const S = c.get(m.id);
        if (S)
          k.push({
            ...m,
            badge: "moved",
            pendingTargetFolder: S.targetFolder,
            pendingRootFolder: S.rootFolder,
            stepId: S.stepId
          }), f.add(m.id);
        else {
          const B = o.looseLinks.find((oe) => oe.id === m.id);
          B && (k.push({ ...B }), f.add(m.id));
        }
      }
      for (const m of o.looseLinks)
        f.has(m.id) || (k.push({ ...m }), f.add(m.id));
      return k;
    });
    function We(o) {
      const n = (ue.value?.folders || []).filter((c) => c.parent === o.name), t = [...o.links];
      for (const c of n)
        for (const P of c.links) {
          if (t.length >= 9) break;
          t.push(P);
        }
      return {
        title: o.name,
        preview: t.slice(0, 9),
        count: o.links.length + n.length
      };
    }
    function ot(o) {
      W.value = o, y.value = "";
    }
    function Ue(o) {
      y.value = y.value === o ? "" : o;
    }
    const Ne = q(() => {
      const o = le.value.bookmarkFolders, n = new Set(o.map((c) => c.id)), t = o.filter((c) => !c.parentId || c.parentId === "0" || !n.has(c.parentId));
      return t.length ? t : o.slice(0, 1);
    });
    $e(
      Ne,
      (o) => {
        o.length && (!U.value || !o.some((n) => n.id === U.value)) && (U.value = o[0].id);
      },
      { immediate: !0 }
    );
    const he = q(
      () => Ne.value.find((o) => o.id === U.value) || Ne.value[0] || null
    );
    $e(
      [() => U.value, () => i.value],
      () => {
        L.value && !le.value.bookmarkFolders.some((o) => o.id === L.value) && (L.value = "");
      }
    );
    const at = q(() => {
      const o = he.value;
      return o ? le.value.bookmarkFolders.filter((n) => n.parentId === o.id) : [];
    });
    function nt(o, n) {
      const t = le.value.bookmarkFolders;
      let c = t.find((k) => k.id === o || k.title === o);
      const P = /* @__PURE__ */ new Set();
      for (; c && c.parentId && c.parentId !== n && !P.has(c.id); ) {
        P.add(c.id);
        const k = t.find((f) => f.id === c.parentId);
        if (!k) break;
        c = k;
      }
      return c && c.parentId === n ? c.id : "";
    }
    function ze(o) {
      const n = le.value.bookmarkFolders, t = new Set(Ne.value.map((k) => k.id));
      let c = n.find((k) => k.id === o || k.title === o);
      const P = /* @__PURE__ */ new Set();
      for (; c && !t.has(c.id) && c.parentId && !P.has(c.id); )
        P.add(c.id), c = n.find((k) => k.id === c.parentId);
      return c && t.has(c.id) ? c.id : "";
    }
    const qe = q(() => {
      const o = he.value;
      if (!o) return [];
      const n = le.value.bookmarkFolders, t = de.value.bookmarkFolders.find((m) => m.id === o.id), c = /* @__PURE__ */ new Map(), P = Re.value;
      for (const m of ne.value) {
        if (m.type !== "move_bookmark" || !P.has(m.id)) continue;
        let S = m.params;
        try {
          S = Ie(m, ne.value);
        } catch {
          continue;
        }
        if (!S.bookmarkId || !S.targetFolder) continue;
        const B = n.find((we) => we.id === S.targetFolder || we.title === S.targetFolder);
        if (!B) continue;
        const oe = nt(B.id, o.id);
        oe && c.set(S.bookmarkId, {
          targetFolderTitle: B.title,
          rootFolderId: oe,
          stepId: m.id
        });
      }
      const k = [], f = /* @__PURE__ */ new Set();
      for (const m of t?.items || []) {
        const S = c.get(m.id);
        if (S)
          k.push({
            id: m.id,
            title: m.title,
            url: m.url,
            badge: "moved",
            pendingTargetFolder: S.targetFolderTitle,
            pendingRootFolderId: S.rootFolderId,
            stepId: S.stepId
          }), f.add(m.id);
        else {
          const B = o.items.find((oe) => oe.id === m.id);
          B && (k.push({ id: B.id, title: B.title, url: B.url, badge: B.badge }), f.add(m.id));
        }
      }
      for (const m of o.items)
        f.has(m.id) || (k.push({ id: m.id, title: m.title, url: m.url, badge: m.badge }), f.add(m.id));
      return k;
    });
    function He(o) {
      const t = le.value.bookmarkFolders.filter((P) => P.parentId === o.id), c = [...o.items];
      for (const P of t)
        for (const k of P.items) {
          if (c.length >= 9) break;
          c.push(k);
        }
      return {
        title: o.title,
        preview: c.slice(0, 9),
        count: o.items.length + t.length
      };
    }
    const ce = q(
      () => L.value && le.value.bookmarkFolders.find((o) => o.id === L.value) || null
    ), lt = q(
      () => ce.value ? le.value.bookmarkFolders.filter((o) => o.parentId === ce.value?.id) : []
    );
    function rt(o) {
      U.value = o, L.value = "";
    }
    function st(o) {
      L.value = L.value === o ? "" : o;
    }
    function Je() {
      const o = ce.value?.parentId;
      !o || o === he.value?.id || o === "0" ? L.value = "" : L.value = o;
    }
    function it(o) {
      return o === "applied" ? "✓" : o === "promoted" ? "上屏" : o === "moved" ? "移入" : "";
    }
    const _e = z([]);
    function je(o, n, t, c, P) {
      const k = n.getBoundingClientRect(), f = t.getBoundingClientRect();
      if (k.width <= 0 || f.width <= 0) return null;
      const m = k.left - c.left + k.width * 0.5, S = k.top - c.top + Math.min(k.height * 0.36, 30), B = f.left - c.left + f.width * 0.5, oe = f.top - c.top + Math.min(f.height * 0.38, t.classList.contains("size-large") ? 68 : 30), we = B - m, Ae = oe - S, ut = Math.hypot(we, Ae);
      if (ut < 10) return null;
      const no = (m + B) * 0.5, lo = Math.max(18, Math.min(46, ut * 0.22)), Ft = no + (Ae > 20 ? -12 : Ae < -20 ? 12 : 0), It = Math.max(6, Math.min(S, oe) - lo), At = Ft - m, Bt = It - S, Rt = Math.hypot(At, Bt) || 1, Tt = Math.min(18, ut * 0.22), Vt = m + At / Rt * Tt, Ot = S + Bt / Rt * Tt, Ut = B - Ft, qt = oe - It, jt = Math.hypot(Ut, qt) || 1, ro = t.classList.contains("size-large"), Dt = Math.min(ro ? 42 : 25, ut * 0.32), Gt = B - Ut / jt * Dt, Kt = oe - qt / jt * Dt;
      return {
        id: o,
        path: `M ${Vt.toFixed(1)} ${Ot.toFixed(1)} Q ${Ft.toFixed(1)} ${It.toFixed(1)} ${Gt.toFixed(1)} ${Kt.toFixed(1)}`,
        sx: Number(Vt.toFixed(1)),
        sy: Number(Ot.toFixed(1)),
        ex: Number(Gt.toFixed(1)),
        ey: Number(Kt.toFixed(1)),
        focused: P
      };
    }
    function Ye() {
      const o = ee.value;
      if (!o) {
        _e.value = [];
        return;
      }
      const n = o.getBoundingClientRect();
      if (n.width <= 0 || n.height <= 0) {
        _e.value = [];
        return;
      }
      const t = [], c = Re.value;
      if (i.value === "desktop") {
        for (const P of Se.value) {
          if (!P.pendingRootFolder) continue;
          const k = Array.from(o.querySelectorAll("[data-peek-link]")).find((B) => B.dataset.peekLink === P.id), f = Array.from(o.querySelectorAll("[data-peek-folder]")).find((B) => B.dataset.peekFolder === P.pendingRootFolder);
          if (!k || !f) continue;
          const m = !!(ve.value && ve.value === P.stepId) || N(P.id, P.url) || s(P.pendingTargetFolder || P.pendingRootFolder), S = je(`desk:${P.id}->${P.pendingRootFolder}`, k, f, n, m);
          S && t.push(S);
        }
        for (const P of ne.value) {
          if (P.type !== "merge_folders" || !c.has(P.id)) continue;
          let k = P.params;
          try {
            k = Ie(P, ne.value);
          } catch {
            continue;
          }
          if (k.scope !== "desktop" || !k.sourceFolder || !k.targetFolder) continue;
          const f = Array.from(o.querySelectorAll("[data-peek-folder]")).find((oe) => oe.dataset.peekFolder === k.sourceFolder), m = Array.from(o.querySelectorAll("[data-peek-folder]")).find((oe) => oe.dataset.peekFolder === tt(k.targetFolder));
          if (!f || !m || f === m) continue;
          const S = ve.value === P.id, B = je(`desk-merge:${k.sourceFolder}->${k.targetFolder}`, f, m, n, S);
          B && t.push(B);
        }
      } else {
        for (const k of qe.value) {
          if (!k.pendingRootFolderId) continue;
          const f = Array.from(o.querySelectorAll("[data-peek-bm-item]")).find((oe) => oe.dataset.peekBmItem === k.id), m = Array.from(o.querySelectorAll("[data-peek-bm-id]")).find((oe) => oe.dataset.peekBmId === k.pendingRootFolderId);
          if (!f || !m) continue;
          const S = !!(ve.value && ve.value === k.stepId) || a.value?.bookmarkId === k.id, B = je(`bm:${k.id}->${k.pendingRootFolderId}`, f, m, n, S);
          B && t.push(B);
        }
        const P = he.value?.id;
        for (const k of ne.value) {
          if (k.type !== "merge_folders" || !c.has(k.id) || !P) continue;
          let f = k.params;
          try {
            f = Ie(k, ne.value);
          } catch {
            continue;
          }
          if (f.scope !== "bookmarks" || !f.sourceFolder || !f.targetFolder) continue;
          const m = nt(f.targetFolder, P) || f.targetFolder, S = Array.from(o.querySelectorAll("[data-peek-bm-id]")).find((Ae) => Ae.dataset.peekBmId === f.sourceFolder), B = Array.from(o.querySelectorAll("[data-peek-bm-id]")).find((Ae) => Ae.dataset.peekBmId === m);
          if (!S || !B || S === B) continue;
          const oe = ve.value === k.id, we = je(`bm-merge:${f.sourceFolder}->${f.targetFolder}`, S, B, n, oe);
          we && t.push(we);
        }
      }
      _e.value = t;
    }
    const De = q(() => Fe.value.filter((o) => o.status === "pending" || o.status === "error").length), _t = q(() => Fe.value.filter((o) => o.status === "applied").length), Qe = q(() => $.value?.employeeId === p.employeeId && $.value?.timelineSteps?.length ? $.value.timelineSteps : []), be = q(() => Ee.value), Pe = q(() => te.value && $.value?.cursorLabel ? $.value.cursorLabel : be.value ? be.value.title : "");
    function dt(o) {
      switch (o.type) {
        case "create_partition":
          return "新建分区";
        case "create_launcher_folder":
          return o.params.folderSize === "large" ? "大文件夹" : "小文件夹";
        case "move_quick_link":
          return "网站归类";
        case "promote_bookmark_to_launcher":
          return "书签上桌面";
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
    const d = q(() => {
      const o = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), t = /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Map(), P = Re.value;
      for (const k of ne.value) {
        if (!P.has(k.id)) continue;
        let f = k.params;
        try {
          f = Ie(k, ne.value);
        } catch {
          continue;
        }
        if (k.type === "rename_folder") {
          const m = f.newName || "";
          if (!m) continue;
          if (f.scope === "desktop" && f.sourceFolder) {
            const S = _.value === "actual" ? f.sourceFolder : m;
            o.set(S, { text: `${f.sourceFolder} → ${m}`, kind: "rename" });
          } else f.scope === "bookmarks" && f.sourceFolder && t.set(f.sourceFolder, { text: `→ ${m}`, kind: "rename" });
        } else if (k.type === "remove_folder" && f.sourceFolder)
          f.scope === "desktop" ? o.set(f.sourceFolder, { text: "× 待移除", kind: "remove" }) : f.scope === "bookmarks" && t.set(f.sourceFolder, { text: "× 待移除", kind: "remove" });
        else if (k.type === "merge_folders" && f.sourceFolder) {
          if (f.scope === "desktop")
            o.set(f.sourceFolder, { text: `→ 并入「${f.targetFolder || ""}」`, kind: "merge" });
          else if (f.scope === "bookmarks") {
            const m = le.value.bookmarkFolders.find((S) => S.id === f.targetFolder || S.title === f.targetFolder);
            t.set(f.sourceFolder, { text: `→ 并入「${m?.title || f.targetBookmarkPath || ""}」`, kind: "merge" });
          }
        } else if (k.type === "rename_link" && f.newName)
          f.scope === "desktop" && f.linkId ? n.set(f.linkId, `✎ ${f.newName}`) : f.scope === "bookmarks" && f.bookmarkId && c.set(f.bookmarkId, `✎ ${f.newName}`);
        else if (k.type === "move_quick_link" && f.linkId && f.targetFolder)
          n.set(f.linkId, `→ ${f.targetFolder}`);
        else if (k.type === "move_bookmark" && f.bookmarkId && f.targetFolder) {
          const m = le.value.bookmarkFolders.find((S) => S.id === f.targetFolder || S.title === f.targetFolder);
          m && c.set(f.bookmarkId, `→ ${m.title}`);
        }
      }
      return { desktop: o, desktopLinks: n, bookmarkFolders: t, bookmarkLinks: c };
    }), a = q(() => {
      if (!be.value) return null;
      try {
        return Ie(be.value, ne.value);
      } catch {
        return be.value.params;
      }
    });
    function s(o) {
      const n = a.value;
      return n ? n.folderName === o || n.targetFolder === o || n.parentFolderName === o || n.sourceFolder === o || n.newName === o : !1;
    }
    function N(o, n) {
      const t = a.value;
      return t ? !!t.linkId && t.linkId === o || !!t.bookmarkUrl && t.bookmarkUrl === n || be.value?.type === "promote_bookmark_to_launcher" && o === `preview:${be.value.id}` : !1;
    }
    function J(o, n) {
      const t = a.value;
      return t ? t.targetFolder === o || t.targetFolder === n || t.folderName === n || t.parentBookmarkId === o || t.sourceFolder === o || t.sourceFolder === n : !1;
    }
    function ye(o) {
      const n = a.value;
      return n ? !!n.bookmarkId && n.bookmarkId === o : !1;
    }
    function ie() {
      const o = g.value;
      if (!o) return null;
      if (!te.value && be.value) {
        const t = be.value, c = a.value || t.params;
        if (t.type === "create_bookmark_folder" || t.type === "move_bookmark" || c.scope === "bookmarks") {
          if (t.type === "rename_link" && c.bookmarkId) {
            const m = Array.from(o.querySelectorAll("[data-peek-bm-item]")).find((S) => S.dataset.peekBmItem === c.bookmarkId);
            if (m) return m;
          }
          if (t.type === "move_bookmark" && c.bookmarkId) {
            const m = Array.from(o.querySelectorAll("[data-peek-bm-item]")).find((S) => S.dataset.peekBmItem === c.bookmarkId);
            if (m) return m;
          }
          const f = t.type === "create_bookmark_folder" ? `new:${t.id}` : c.sourceFolder || c.targetFolder || c.folderName;
          if (f) {
            const m = Array.from(o.querySelectorAll("[data-peek-bm-id]")).find((S) => S.dataset.peekBmId === f || S.dataset.peekBmFolder === f);
            if (m) return m;
          }
          if (c.folderName) {
            const m = Array.from(o.querySelectorAll("[data-peek-bm-folder]")).find((S) => S.dataset.peekBmFolder === c.folderName);
            if (m) return m;
          }
          if (c.parentBookmarkId) {
            const m = Array.from(o.querySelectorAll("[data-peek-bm-id]")).find((S) => S.dataset.peekBmId === c.parentBookmarkId);
            if (m) return m;
          }
          return o.querySelector('[data-peek-target="org-bookmarks"]');
        }
        if (t.type === "create_partition") {
          const f = c.partitionName;
          if (f) {
            const m = Array.from(o.querySelectorAll("[data-peek-part]")).find((S) => S.dataset.peekPart === f || S.dataset.peekPartLabel === f);
            if (m) return m;
          }
          return o.querySelector('[data-peek-target="org-partitions"]');
        }
        if (t.type === "rename_link" || t.type === "promote_bookmark_to_launcher") {
          const f = c.linkId || (t.type === "promote_bookmark_to_launcher" ? `preview:${t.id}` : "") || c.bookmarkUrl;
          if (f) {
            const m = Array.from(o.querySelectorAll("[data-peek-link]")).find((S) => S.dataset.peekLink === f);
            if (m) return m;
          }
        }
        const P = t.type === "rename_folder" ? [_.value === "actual" ? c.sourceFolder : c.newName, c.sourceFolder, c.newName] : [c.sourceFolder, c.targetFolder, c.folderName];
        for (const f of P) {
          if (!f) continue;
          const m = Array.from(o.querySelectorAll("[data-peek-folder]")).find((B) => B.dataset.peekFolder === f);
          if (m) return m;
          const S = c.parentFolderName || ue.value?.folders.find((B) => B.name === f)?.parent;
          if (S) {
            const B = Array.from(o.querySelectorAll("[data-peek-folder]")).find((oe) => oe.dataset.peekFolder === S);
            if (B) return B;
          }
        }
        const k = c.linkId || c.bookmarkUrl;
        if (k) {
          const f = Array.from(o.querySelectorAll("[data-peek-link]")).find((m) => m.dataset.peekLink === k);
          if (f) return f;
        }
        return o.querySelector('[data-peek-target="org-folders"]');
      }
      const n = $.value?.cursorTarget;
      return n && n !== "org-approval" ? o.querySelector(`[data-peek-target="${n}"]`) : null;
    }
    async function Xe() {
      await Ht(), Ye();
      const o = g.value;
      if (!o || !re.value && !te.value) {
        M.value.visible = !1;
        return;
      }
      const n = o.getBoundingClientRect();
      if (n.width <= 0 || n.height <= 0) return;
      if (te.value && $.value?.cursorTarget === "org-approval") {
        M.value = {
          x: Math.max(24, Math.round(n.width - 190)),
          y: 78,
          visible: !!Pe.value
        }, Z.value++;
        return;
      }
      const t = ie();
      if (!t) {
        M.value = {
          x: Math.round(n.width * 0.42),
          y: Math.round(n.height * 0.36),
          visible: !!Pe.value
        };
        return;
      }
      const c = t.getBoundingClientRect(), P = Math.max(18, Math.min(n.width - 170, c.left - n.left + Math.min(c.width * 0.48, 72))), k = Math.max(46, Math.min(n.height - 42, c.top - n.top + Math.min(c.height * 0.52, 42)));
      M.value = { x: Math.round(P), y: Math.round(k), visible: !0 }, Z.value++;
    }
    $e(
      [
        ue,
        he,
        y,
        L,
        i,
        _,
        ve,
        ne,
        te,
        () => $.value?.cursorTarget,
        () => $.value?.cursorLabel
      ],
      () => {
        Xe();
      },
      { immediate: !0 }
    );
    function wt(o) {
      H.value = o.id;
      let n = o.params;
      try {
        n = Ie(o, ne.value);
      } catch {
      }
      if (o.type === "create_bookmark_folder" || o.type === "move_bookmark" || n.scope === "bookmarks") {
        i.value = "bookmarks";
        const k = re.value?.bookmarks.find((B) => B.id === n.bookmarkId), f = n.sourceFolder || n.targetFolder || n.folderName || n.parentBookmarkId || k?.parentId, m = f ? ze(f) : k?.parentId ? ze(k.parentId) : "";
        m && U.value !== m && rt(m);
        const S = le.value.bookmarkFolders;
        if (o.type === "rename_link" && k?.parentId && k.parentId !== m && k.parentId !== "0")
          L.value = k.parentId;
        else if (o.type === "move_bookmark" && n.targetFolder) {
          const B = S.find((we) => we.id === n.targetFolder || we.title === n.targetFolder);
          !(!k || !k.parentId || k.parentId === m || k.parentId === "0") || B && B.parentId !== m ? L.value = B?.id || "" : L.value = "";
        } else if (o.type === "create_bookmark_folder" && n.parentBookmarkId && n.parentBookmarkId !== m && n.parentBookmarkId !== "0")
          L.value = n.parentBookmarkId;
        else if (n.sourceFolder) {
          const B = S.find((oe) => oe.id === n.sourceFolder);
          L.value = B && B.parentId && B.parentId !== m && B.parentId !== "0" ? B.parentId : "";
        } else
          L.value = "";
        return;
      }
      i.value = "desktop";
      const t = o.type === "rename_folder" ? n.newName || n.sourceFolder : n.targetFolder || n.sourceFolder || n.folderName, c = n.partitionName || n.targetPartition || re.value?.folders.find((k) => k.name === (n.sourceFolder || n.targetFolder))?.page || re.value?.links.find((k) => k.id === n.linkId)?.page;
      if (c) {
        const k = le.value.partitions.find(
          (f) => f.id === c || f.label.toLowerCase() === c.toLowerCase()
        );
        k && W.value !== k.id && ot(k.id);
      }
      const P = ue.value?.folders || [];
      if (o.type === "create_launcher_folder" && n.parentFolderName)
        y.value = n.parentFolderName;
      else if (o.type === "rename_link" && n.linkId) {
        const k = P.find((f) => f.links.some((m) => m.id === n.linkId));
        y.value = k?.name || "";
      } else if (o.type === "promote_bookmark_to_launcher" && n.targetFolder && n.targetFolder !== "常用网站")
        y.value = P.some((k) => k.name === n.targetFolder) ? n.targetFolder : "";
      else if (o.type === "move_quick_link" && n.linkId) {
        const k = re.value?.links.find((S) => S.id === n.linkId), f = k && k.group && k.group !== "常用网站" ? k.group : "", m = P.find((S) => S.name === n.targetFolder);
        f && f !== n.targetFolder ? y.value = m?.name || "" : m?.parent ? y.value = m.parent : y.value = "";
      } else if (t) {
        const k = P.find((f) => f.name === t);
        y.value = k?.parent || "";
      } else
        y.value = "";
    }
    function to(o) {
      if (["pending", "error"].includes(o.status)) {
        if (Q.value === o.id) {
          Q.value = "";
          return;
        }
        Q.value = o.id, w.value = o.params.folderName || o.params.partitionName || "", b.value = o.params.folderSize === "large" ? "large" : "small";
      }
    }
    async function Lt(o) {
      if (!(!E.value?.id || T.value || x.value || te.value || !["pending", "error"].includes(o.status))) {
        T.value = o.id, I.value = "", V.value = "";
        try {
          const n = Q.value === o.id ? {
            ...o.type === "create_partition" ? { partitionName: w.value } : {},
            ...o.type === "create_launcher_folder" || o.type === "create_bookmark_folder" ? { folderName: w.value } : {},
            ...o.type === "create_launcher_folder" ? { folderSize: b.value } : {}
          } : void 0, t = await ke(
            typeof chrome > "u" ? null : chrome.runtime,
            "apply-plan-step",
            {
              runId: E.value.id,
              stepId: o.id,
              ...n ? { patch: n } : {}
            }
          );
          A.value = t.run, Q.value = "", V.value = t?.note || `已生效：${o.title}`, F("updated");
        } catch (n) {
          I.value = n instanceof Error ? n.message : "执行步骤失败。", await $t();
        } finally {
          T.value = "";
        }
      }
    }
    async function oo(o) {
      if (!(!E.value?.id || T.value || x.value || te.value || !["pending", "error", "skipped"].includes(o.status))) {
        T.value = o.id, I.value = "";
        try {
          const n = await ke(
            typeof chrome > "u" ? null : chrome.runtime,
            "skip-plan-step",
            { runId: E.value.id, stepId: o.id }
          );
          A.value = n.run, Q.value === o.id && (Q.value = ""), V.value = n.note, F("updated");
        } catch (n) {
          I.value = n instanceof Error ? n.message : "更新状态失败。";
        } finally {
          T.value = "";
        }
      }
    }
    async function Mt() {
      if (!E.value?.id || x.value || T.value || te.value || Ve.value || Q.value) return;
      if (!O.value) {
        O.value = !0;
        return;
      }
      O.value = !1;
      const o = E.value.id, n = Fe.value.filter((c) => c.status === "pending" || c.status === "error");
      if (!n.length) return;
      x.value = !0, I.value = "", V.value = "";
      let t = 0;
      try {
        for (const c of n) {
          T.value = c.id, wt(c);
          try {
            const P = await ke(
              typeof chrome > "u" ? null : chrome.runtime,
              "apply-plan-step",
              { runId: o, stepId: c.id }
            );
            A.value = P.run, t++;
          } catch (P) {
            I.value = `已生效 ${t} 步，第 #${c.order} 步停止：${P instanceof Error ? P.message : "失败"}`, await $t();
            break;
          }
        }
        F("updated"), t > 0 && !I.value && (V.value = `已依次生效全部 ${t} 步，新标签页与书签已同步更新！`);
      } finally {
        T.value = "", x.value = !1;
      }
    }
    async function $t() {
      try {
        const n = (await ke(chrome.runtime, "list", {})).runs.find((t) => t.id === E.value?.id);
        n && (A.value = n);
      } catch {
      }
      F("updated");
    }
    async function ao(o) {
      if (!(!E.value || T.value || x.value || te.value)) {
        T.value = o.id, I.value = "";
        try {
          const n = await ke(
            chrome.runtime,
            "undo-plan-step",
            { runId: E.value.id, stepId: o.id }
          );
          A.value = n.run, V.value = n.note, F("updated");
        } catch (n) {
          I.value = n instanceof Error ? n.message : "撤销失败。", await $t();
        } finally {
          T.value = "";
        }
      }
    }
    function Et(o) {
      G.value && !o.composedPath().includes(G.value) && !T.value && !x.value && F("close");
    }
    function Nt(o) {
      o.key === "Escape" && !T.value && !x.value && F("close");
    }
    async function zt() {
      if (!(typeof chrome > "u" || !chrome.storage?.local))
        try {
          const n = (await chrome.storage.local.get(Me))?.[Me];
          n && n.employeeId === p.employeeId && n.mode === "organizer" && ($.value = n);
        } catch {
        }
    }
    function Pt(o, n) {
      if (n === "local" && o[Me]?.newValue) {
        const t = o[Me].newValue;
        t.employeeId === p.employeeId && t.mode === "organizer" && ($.value = t);
      }
    }
    return yt(() => {
      document.addEventListener("pointerdown", Et), document.addEventListener("keydown", Nt), window.addEventListener("resize", Ye), zt(), typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.addListener(Pt), ge = setInterval(() => {
        p.running && !document.hidden && zt();
      }, 450);
    }), bt(() => {
      document.removeEventListener("pointerdown", Et), document.removeEventListener("keydown", Nt), window.removeEventListener("resize", Ye), typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.removeListener(Pt), ge && clearInterval(ge);
    }), (o, n) => (l(), et(Jt, { to: "body" }, [
      e("section", {
        ref_key: "panelRef",
        ref: G,
        class: "org-modal",
        style: ft(fe(Y)),
        role: "dialog",
        "aria-modal": "false",
        "aria-label": `${v.employeeName} 预览与审批`
      }, [
        e("header", {
          ref_key: "headerRef",
          ref: D,
          class: "org-head",
          onPointerdown: n[3] || (n[3] = //@ts-ignore
          (...t) => fe(K) && fe(K)(...t))
        }, [
          e("div", za, [
            e("span", {
              class: R(["org-dot", { live: te.value }])
            }, null, 2),
            e("div", null, [
              e("strong", null, u(v.employeeName) + " · 整理窥屏与逐条审批", 1),
              E.value?.planSummary ? (l(), r("small", Pa, u(E.value.planSummary), 1)) : (l(), r("small", Aa, "只读生成建议：左侧实时预演整理效果，右侧每点击 1 步才真正写入那 1 步。"))
            ])
          ]),
          e("div", Ba, [
            v.backendStale ? (l(), r("button", {
              key: 0,
              type: "button",
              class: "org-btn warn",
              onClick: n[0] || (n[0] = (t) => F("reloadExtension"))
            }, " 🔄 热重载扩展 ")) : h("", !0),
            e("button", {
              type: "button",
              class: "org-btn primary",
              disabled: te.value || !!T.value || x.value,
              onClick: n[1] || (n[1] = (t) => F("runNow", v.employeeId))
            }, u(te.value ? "盘点规划中…" : "↻ 重新盘点提案"), 9, Ra),
            e("button", {
              type: "button",
              class: "org-btn subtle",
              disabled: !!T.value || x.value,
              "aria-label": "关闭审批窗",
              onClick: n[2] || (n[2] = (t) => F("close"))
            }, "✕", 8, Ta)
          ])
        ], 544),
        e("div", Va, [
          e("div", {
            ref_key: "stageRef",
            ref: g,
            class: "org-stage"
          }, [
            e("div", Oa, [
              e("div", Ua, [
                e("button", {
                  type: "button",
                  role: "tab",
                  "data-peek-target": "org-partitions",
                  "aria-selected": i.value === "desktop",
                  class: R({ active: i.value === "desktop" }),
                  onClick: n[4] || (n[4] = (t) => i.value = "desktop")
                }, " 🖥️ 新标签页桌面 ", 10, qa),
                e("button", {
                  type: "button",
                  role: "tab",
                  "data-peek-target": "org-bookmarks",
                  "aria-selected": i.value === "bookmarks",
                  class: R({ active: i.value === "bookmarks" }),
                  onClick: n[5] || (n[5] = (t) => i.value = "bookmarks")
                }, " 🔖 浏览器书签树 ", 10, ja)
              ]),
              e("div", Da, [
                e("div", Ga, [
                  e("button", {
                    type: "button",
                    role: "tab",
                    "aria-selected": _.value === "step",
                    class: R({ active: _.value === "step" }),
                    title: "悬停或执行某一步时，仅隔离展示这一步及其前置效果",
                    onClick: n[6] || (n[6] = (t) => _.value = "step")
                  }, " 跟随单步 ", 10, Ka),
                  e("button", {
                    type: "button",
                    role: "tab",
                    "aria-selected": _.value === "proposal",
                    class: R({ active: _.value === "proposal" }),
                    title: "预览全部待生效步骤叠加后的最终状态",
                    onClick: n[7] || (n[7] = (t) => _.value = "proposal")
                  }, " 全案终态 ", 10, Wa),
                  e("button", {
                    type: "button",
                    role: "tab",
                    "aria-selected": _.value === "actual",
                    class: R({ active: _.value === "actual" }),
                    title: "仅展示目前已写入 Chrome 的真实状态",
                    onClick: n[8] || (n[8] = (t) => _.value = "actual")
                  }, " 当前真实 ", 10, Ha)
                ]),
                e("span", {
                  class: "org-flow-hint",
                  "data-mode": _.value === "step" ? "step" : "flow"
                }, [
                  n[18] || (n[18] = e("i", {
                    class: "hint-dash",
                    "aria-hidden": "true"
                  }, null, -1)),
                  e("span", null, u(_.value === "actual" ? "当前已生效现状" : "虚线指向待操作目标"), 1)
                ], 8, Ja)
              ])
            ]),
            e("div", {
              class: "stage-scroll",
              onScroll: n[13] || (n[13] = (t) => {
                Xe();
              })
            }, [
              (l(!0), r(j, null, X(le.value.warnings, (t) => (l(), r("p", {
                key: t,
                class: "step-toast err"
              }, u(t), 1))), 128)),
              re.value ? i.value === "desktop" ? (l(), r("div", Xa, [
                e("div", Za, [
                  (l(!0), r(j, null, X(le.value.partitions, (t) => (l(), r("button", {
                    key: t.id,
                    type: "button",
                    class: R(["part-tab", { active: ue.value?.id === t.id, isNew: t.badge === "new", isApplied: t.badge === "applied" }]),
                    "data-peek-part": t.id,
                    "data-peek-part-label": t.label,
                    onClick: (c) => ot(t.id)
                  }, [
                    e("span", null, u(t.label), 1),
                    t.badge === "new" ? (l(), r("em", tn, "+待建")) : t.badge === "applied" ? (l(), r("em", on, "✓已生效")) : h("", !0)
                  ], 10, en))), 128))
                ]),
                ue.value ? (l(), r("div", an, [
                  e("div", {
                    ref_key: "gridWrapRef",
                    ref: ee,
                    class: "grid-stage-wrap"
                  }, [
                    Oe.value.length || Se.value.length ? (l(), r("div", nn, [
                      (l(!0), r(j, null, X(Oe.value, (t) => (l(), r("div", {
                        key: t.name,
                        class: R(["launcher-folder", [
                          `size-${t.size}`,
                          t.badge ? `peek-${t.badge}` : "",
                          s(t.name) ? "peek-focus" : "",
                          y.value === t.name ? "is-open" : ""
                        ]]),
                        "data-peek-folder": t.name,
                        title: `${t.name}（${t.size === "large" ? "大文件夹" : "小文件夹"}，点击在下方展开）`,
                        role: "button",
                        tabindex: "0",
                        onClick: (c) => Ue(t.name),
                        onKeydown: ct(Be((c) => Ue(t.name), ["prevent"]), ["enter"])
                      }, [
                        Ce(Le, {
                          folder: We(t),
                          size: t.size
                        }, {
                          default: xe(() => [
                            d.value.desktop.get(t.name) ? (l(), r("span", {
                              key: 0,
                              class: R(["peek-corner-badge", d.value.desktop.get(t.name).kind])
                            }, u(d.value.desktop.get(t.name).text), 3)) : t.badge ? (l(), r("span", {
                              key: 1,
                              class: R(["peek-corner-badge", t.badge])
                            }, u(t.badge === "applied" ? "✓已建" : "+待建"), 3)) : h("", !0)
                          ]),
                          _: 2
                        }, 1032, ["folder", "size"])
                      ], 42, ln))), 128)),
                      (l(!0), r(j, null, X(Se.value, (t) => (l(), r("a", {
                        href: fe(mt)(t.url) || void 0,
                        target: "_blank",
                        rel: "noreferrer",
                        key: t.id,
                        class: R(["launcher-link", [
                          t.pendingTargetFolder ? "peek-moving-out" : t.badge ? `peek-${t.badge}` : "",
                          N(t.id, t.url) ? "peek-focus" : ""
                        ]]),
                        "data-peek-link": t.id,
                        title: t.pendingTargetFolder ? `${t.title} → 待移入「${t.pendingTargetFolder}」
${t.url}` : `${t.title}
${t.url}`
                      }, [
                        Ce(Le, { link: t }, {
                          default: xe(() => [
                            d.value.desktopLinks.get(t.id) ? (l(), r("span", sn, u(d.value.desktopLinks.get(t.id)), 1)) : t.pendingTargetFolder ? (l(), r("span", dn, " → " + u(t.pendingTargetFolder), 1)) : t.badge ? (l(), r("span", {
                              key: 2,
                              class: R(["peek-corner-badge", t.badge])
                            }, u(it(t.badge)), 3)) : h("", !0)
                          ]),
                          _: 2
                        }, 1032, ["link"])
                      ], 10, rn))), 128))
                    ])) : (l(), r("p", un, " 该分区目前为空，可审批新建文件夹或移入网站。 ")),
                    _e.value.length ? (l(), r("svg", cn, [
                      n[22] || (n[22] = e("defs", null, [
                        e("marker", {
                          id: "org-flow-arrow",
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
                          id: "org-flow-arrow-focus",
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
                      (l(!0), r(j, null, X(_e.value, (t) => (l(), r("g", {
                        key: t.id,
                        class: R({ focused: t.focused })
                      }, [
                        e("path", {
                          d: t.path,
                          class: "org-flow-halo"
                        }, null, 8, pn),
                        e("path", {
                          d: t.path,
                          class: "org-flow-path",
                          "marker-end": t.focused ? "url(#org-flow-arrow-focus)" : "url(#org-flow-arrow)"
                        }, null, 8, vn),
                        e("circle", {
                          cx: t.sx,
                          cy: t.sy,
                          r: "2.8",
                          class: "org-flow-dot"
                        }, null, 8, mn)
                      ], 2))), 128))
                    ])) : h("", !0)
                  ], 512),
                  me.value ? (l(), r("section", fn, [
                    e("header", kn, [
                      e("div", gn, [
                        me.value.parent ? (l(), r("button", {
                          key: 0,
                          type: "button",
                          class: "org-folder-icon-btn back",
                          title: `返回上一级：${me.value.parent}`,
                          onClick: n[10] || (n[10] = (t) => y.value = me.value.parent)
                        }, " ‹ ", 8, yn)) : h("", !0),
                        e("h3", null, u(me.value.name), 1),
                        me.value.badge === "new" ? (l(), r("span", bn, "+待建")) : me.value.badge === "applied" ? (l(), r("span", hn, "✓已建")) : h("", !0)
                      ]),
                      e("div", _n, [
                        n[23] || (n[23] = e("span", {
                          class: "org-folder-icon-btn plus",
                          "aria-hidden": "true"
                        }, "+", -1)),
                        e("button", {
                          type: "button",
                          class: "org-folder-icon-btn close",
                          title: "关闭文件夹",
                          "aria-label": "关闭文件夹",
                          onClick: n[11] || (n[11] = (t) => y.value = "")
                        }, " × ")
                      ])
                    ]),
                    e("div", wn, [
                      Ke.value.length || me.value.links.length ? (l(), r("div", $n, [
                        (l(!0), r(j, null, X(Ke.value, (t) => (l(), r("div", {
                          key: t.name,
                          class: R(["launcher-folder", [`size-${t.size}`, t.badge ? `peek-${t.badge}` : "", s(t.name) ? "peek-focus" : ""]]),
                          "data-peek-folder": t.name,
                          role: "button",
                          tabindex: "0",
                          onClick: (c) => y.value = t.name,
                          onKeydown: ct(Be((c) => y.value = t.name, ["prevent"]), ["enter"])
                        }, [
                          Ce(Le, {
                            folder: We(t),
                            size: t.size
                          }, {
                            default: xe(() => [
                              t.badge ? (l(), r("span", {
                                key: 0,
                                class: R(["peek-corner-badge", t.badge])
                              }, u(t.badge === "applied" ? "✓已建" : "+待建"), 3)) : h("", !0)
                            ]),
                            _: 2
                          }, 1032, ["folder", "size"])
                        ], 42, Fn))), 128)),
                        (l(!0), r(j, null, X(me.value.links, (t) => (l(), r("a", {
                          href: fe(mt)(t.url) || void 0,
                          target: "_blank",
                          rel: "noreferrer",
                          key: t.id,
                          class: R(["launcher-link", [t.badge ? `peek-${t.badge}` : "", N(t.id, t.url) ? "peek-focus" : ""]]),
                          "data-peek-link": t.id,
                          title: `${t.title}
${t.url}`
                        }, [
                          Ce(Le, { link: t }, {
                            default: xe(() => [
                              d.value.desktopLinks.get(t.id) ? (l(), r("span", Sn, u(d.value.desktopLinks.get(t.id)), 1)) : t.badge ? (l(), r("span", {
                                key: 1,
                                class: R(["peek-corner-badge", t.badge])
                              }, u(it(t.badge)), 3)) : h("", !0)
                            ]),
                            _: 2
                          }, 1032, ["link"])
                        ], 10, In))), 128))
                      ])) : (l(), r("p", Cn, "暂无网站，审批移入后将在此处显示"))
                    ])
                  ])) : h("", !0)
                ])) : h("", !0)
              ])) : (l(), r("div", xn, [
                e("div", Ln, [
                  (l(!0), r(j, null, X(Ne.value, (t) => (l(), r("button", {
                    key: t.id,
                    type: "button",
                    class: R(["part-tab", { active: he.value?.id === t.id, isNew: t.badge === "new", isApplied: t.badge === "applied" }]),
                    "data-peek-bm-folder": t.title,
                    "data-peek-bm-id": t.id,
                    onClick: (c) => rt(t.id)
                  }, [
                    e("span", null, u(t.title), 1),
                    t.badge === "new" ? (l(), r("em", En, "+待建")) : t.badge === "applied" ? (l(), r("em", Nn, "✓已生效")) : h("", !0)
                  ], 10, Mn))), 128))
                ]),
                he.value ? (l(), r("div", zn, [
                  e("div", {
                    ref_key: "gridWrapRef",
                    ref: ee,
                    class: "grid-stage-wrap"
                  }, [
                    at.value.length || qe.value.length ? (l(), r("div", Pn, [
                      (l(!0), r(j, null, X(at.value, (t) => (l(), r("div", {
                        key: t.id,
                        class: R(["launcher-folder size-small", [
                          t.badge ? `peek-${t.badge}` : "",
                          J(t.id, t.title) ? "peek-focus" : "",
                          L.value === t.id ? "is-open" : ""
                        ]]),
                        "data-peek-bm-folder": t.title,
                        "data-peek-bm-id": t.id,
                        title: `${t.path || t.title}（点击在下方展开文件夹）`,
                        role: "button",
                        tabindex: "0",
                        onClick: (c) => st(t.id),
                        onKeydown: ct(Be((c) => st(t.id), ["prevent"]), ["enter"])
                      }, [
                        Ce(Le, {
                          folder: He(t),
                          size: "small"
                        }, {
                          default: xe(() => [
                            d.value.bookmarkFolders.get(t.id) ? (l(), r("span", {
                              key: 0,
                              class: R(["peek-corner-badge", d.value.bookmarkFolders.get(t.id).kind])
                            }, u(d.value.bookmarkFolders.get(t.id).text), 3)) : t.badge ? (l(), r("span", {
                              key: 1,
                              class: R(["peek-corner-badge", t.badge])
                            }, u(t.badge === "applied" ? "✓已建" : "+待建"), 3)) : h("", !0)
                          ]),
                          _: 2
                        }, 1032, ["folder"])
                      ], 42, An))), 128)),
                      (l(!0), r(j, null, X(qe.value, (t) => (l(), r("a", {
                        href: fe(mt)(t.url) || void 0,
                        target: "_blank",
                        rel: "noreferrer",
                        key: t.id,
                        class: R(["launcher-link", [
                          t.pendingTargetFolder ? "peek-moving-out" : t.badge ? `peek-${t.badge}` : "",
                          ye(t.id) ? "peek-focus" : ""
                        ]]),
                        "data-peek-bm-item": t.id,
                        title: t.pendingTargetFolder ? `${t.title} → 待移入「${t.pendingTargetFolder}」
${t.url}` : `${t.title}
${t.url}`
                      }, [
                        Ce(Le, { link: t }, {
                          default: xe(() => [
                            d.value.bookmarkLinks.get(t.id) ? (l(), r("span", Rn, u(d.value.bookmarkLinks.get(t.id)), 1)) : t.pendingTargetFolder ? (l(), r("span", Tn, " → " + u(t.pendingTargetFolder), 1)) : t.badge ? (l(), r("span", {
                              key: 2,
                              class: R(["peek-corner-badge", t.badge])
                            }, u(t.badge === "applied" ? "✓" : "移入"), 3)) : h("", !0)
                          ]),
                          _: 2
                        }, 1032, ["link"])
                      ], 10, Bn))), 128))
                    ])) : (l(), r("p", Vn, " 该书签栏板块下暂无目录或书签。 ")),
                    _e.value.length ? (l(), r("svg", On, [
                      n[24] || (n[24] = e("defs", null, [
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
                      (l(!0), r(j, null, X(_e.value, (t) => (l(), r("g", {
                        key: t.id,
                        class: R({ focused: t.focused })
                      }, [
                        e("path", {
                          d: t.path,
                          class: "org-flow-halo"
                        }, null, 8, Un),
                        e("path", {
                          d: t.path,
                          class: "org-flow-path",
                          "marker-end": t.focused ? "url(#org-bm-flow-arrow-focus)" : "url(#org-bm-flow-arrow)"
                        }, null, 8, qn),
                        e("circle", {
                          cx: t.sx,
                          cy: t.sy,
                          r: "2.8",
                          class: "org-flow-dot"
                        }, null, 8, jn)
                      ], 2))), 128))
                    ])) : h("", !0)
                  ], 512),
                  ce.value ? (l(), r("section", Dn, [
                    e("header", Gn, [
                      e("div", Kn, [
                        ce.value.parentId && ce.value.parentId !== he.value.id && ce.value.parentId !== "0" ? (l(), r("button", {
                          key: 0,
                          type: "button",
                          class: "org-folder-icon-btn back",
                          title: "返回上一级文件夹",
                          onClick: Je
                        }, " ‹ ")) : h("", !0),
                        e("h3", null, u(ce.value.title), 1),
                        ce.value.badge === "new" ? (l(), r("span", Wn, "+待建")) : ce.value.badge === "applied" ? (l(), r("span", Hn, "✓已建")) : h("", !0)
                      ]),
                      e("div", Jn, [
                        n[25] || (n[25] = e("span", {
                          class: "org-folder-icon-btn plus",
                          "aria-hidden": "true"
                        }, "+", -1)),
                        e("button", {
                          type: "button",
                          class: "org-folder-icon-btn close",
                          title: "关闭文件夹",
                          "aria-label": "关闭文件夹",
                          onClick: n[12] || (n[12] = (t) => L.value = "")
                        }, " × ")
                      ])
                    ]),
                    e("div", Yn, [
                      lt.value.length || ce.value.items.length ? (l(), r("div", Qn, [
                        (l(!0), r(j, null, X(lt.value, (t) => (l(), r("div", {
                          key: t.id,
                          class: R(["launcher-folder size-small", [t.badge ? `peek-${t.badge}` : "", J(t.id, t.title) ? "peek-focus" : ""]]),
                          "data-peek-bm-folder": t.title,
                          "data-peek-bm-id": t.id,
                          role: "button",
                          tabindex: "0",
                          onClick: (c) => L.value = t.id,
                          onKeydown: ct(Be((c) => L.value = t.id, ["prevent"]), ["enter"])
                        }, [
                          Ce(Le, {
                            folder: He(t),
                            size: "small"
                          }, {
                            default: xe(() => [
                              t.badge ? (l(), r("span", {
                                key: 0,
                                class: R(["peek-corner-badge", t.badge])
                              }, u(t.badge === "applied" ? "✓已建" : "+待建"), 3)) : h("", !0)
                            ]),
                            _: 2
                          }, 1032, ["folder"])
                        ], 42, Xn))), 128)),
                        (l(!0), r(j, null, X(ce.value.items, (t) => (l(), r("a", {
                          href: fe(mt)(t.url) || void 0,
                          target: "_blank",
                          rel: "noreferrer",
                          key: t.id,
                          class: R(["launcher-link", [t.badge ? `peek-${t.badge}` : "", ye(t.id) ? "peek-focus" : ""]]),
                          "data-peek-bm-item": t.id,
                          title: `${t.title}
${t.url}`
                        }, [
                          Ce(Le, { link: t }, {
                            default: xe(() => [
                              d.value.bookmarkLinks.get(t.id) ? (l(), r("span", el, u(d.value.bookmarkLinks.get(t.id)), 1)) : t.badge ? (l(), r("span", {
                                key: 1,
                                class: R(["peek-corner-badge", t.badge])
                              }, u(t.badge === "applied" ? "✓" : "移入"), 3)) : h("", !0)
                            ]),
                            _: 2
                          }, 1032, ["link"])
                        ], 10, Zn))), 128))
                      ])) : (l(), r("p", tl, "暂无书签，审批移入后将在此处显示"))
                    ])
                  ])) : h("", !0)
                ])) : h("", !0)
              ])) : (l(), r("div", Ya, [
                n[19] || (n[19] = e("div", { class: "empty-icon" }, "🧭", -1)),
                n[20] || (n[20] = e("h4", null, "准备就绪 · 点击右上角开始盘点", -1)),
                n[21] || (n[21] = e("p", null, "专员会只读读取你的桌面分区、大/小文件夹、常用网站与浏览器书签树，并在右侧生成类似 Todoist 的待审批列表。", -1)),
                e("button", {
                  type: "button",
                  class: "org-btn primary",
                  disabled: te.value,
                  onClick: n[9] || (n[9] = (t) => F("runNow", v.employeeId))
                }, u(te.value ? "盘点中…" : "▶ 开始生成整理提案"), 9, Qa)
              ]))
            ], 32),
            M.value.visible && Pe.value ? (l(), r("div", {
              key: 0,
              class: "peek-cursor",
              style: ft({ transform: `translate3d(${M.value.x}px, ${M.value.y}px, 0)` })
            }, [
              (l(), r("span", {
                key: Z.value,
                class: "peek-cursor-ripple"
              })),
              n[26] || (n[26] = e("svg", {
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
              e("span", ol, u(Pe.value), 1)
            ], 4)) : h("", !0)
          ], 512),
          e("aside", al, [
            e("div", nl, [
              e("div", null, [
                n[27] || (n[27] = e("strong", null, "整理待办清单", -1)),
                e("small", null, "点击圆圈才生效 · 待批 " + u(De.value) + " · 已生效 " + u(_t.value), 1)
              ]),
              De.value > 0 && !te.value ? (l(), r("button", {
                key: 0,
                type: "button",
                class: "apply-all-btn",
                disabled: x.value || !!T.value || Ve.value || !!Q.value,
                onClick: Mt
              }, u(x.value ? "执行中…" : `全部生效 (${De.value})`), 9, ll)) : h("", !0)
            ]),
            O.value ? (l(), r("div", rl, [
              e("span", null, "将按顺序执行剩余 " + u(De.value) + " 步（已跳过项不执行）。", 1),
              e("div", sl, [
                e("button", {
                  type: "button",
                  class: "org-btn primary",
                  onClick: Mt
                }, "确认全部生效"),
                e("button", {
                  type: "button",
                  class: "org-btn subtle",
                  onClick: n[14] || (n[14] = (t) => O.value = !1)
                }, "取消")
              ])
            ])) : h("", !0),
            v.generationError ? (l(), r("p", il, "提案生成失败：" + u(v.generationError), 1)) : h("", !0),
            V.value ? (l(), r("p", dl, u(V.value), 1)) : h("", !0),
            I.value ? (l(), r("p", ul, u(I.value), 1)) : h("", !0),
            te.value && Qe.value.length ? (l(), r("div", cl, [
              (l(!0), r(j, null, X(Qe.value, (t, c) => (l(), r("div", {
                key: c,
                class: "live-step-row"
              }, [
                n[28] || (n[28] = e("span", { class: "live-dot" }, null, -1)),
                e("span", null, u(t), 1)
              ]))), 128))
            ])) : h("", !0),
            Fe.value.length ? (l(), r("div", pl, [
              (l(!0), r(j, null, X(ne.value, (t) => (l(), r("article", {
                key: t.id,
                class: R(["todo-item", [t.status, { active: H.value === t.id }]]),
                onMouseenter: (c) => wt(t),
                onMouseleave: n[17] || (n[17] = (c) => H.value = void 0)
              }, [
                e("button", {
                  type: "button",
                  class: "todo-check",
                  disabled: !!T.value || x.value || te.value || !["pending", "error"].includes(t.status),
                  title: t.status === "applied" ? "已写入生效" : "点击立即生效这一步",
                  onClick: (c) => Lt(t)
                }, [
                  T.value === t.id ? (l(), r("span", fl, "…")) : t.status === "applied" ? (l(), r("span", kl, "✓")) : h("", !0)
                ], 8, ml),
                e("div", {
                  class: "todo-main",
                  onClick: (c) => wt(t)
                }, [
                  e("div", yl, [
                    e("span", bl, "#" + u(t.order), 1),
                    e("span", {
                      class: R(["type-tag", t.type])
                    }, u(dt(t)), 3),
                    t.status === "applied" ? (l(), r("span", hl, "✓ 已生效")) : t.status === "skipped" ? (l(), r("span", _l, "已跳过")) : t.status === "undone" ? (l(), r("span", wl, "已撤销")) : t.status === "applying" || t.status === "undoing" ? (l(), r("span", $l, "未完成")) : h("", !0)
                  ]),
                  e("div", Fl, u(t.title), 1),
                  t.dependsOn?.length ? (l(), r("p", Il, " 前置步骤：" + u(t.dependsOn.map((c) => `#${Fe.value.find((P) => P.id === c)?.order || "?"}`).join("、")), 1)) : h("", !0),
                  t.reason ? (l(), r("p", Sl, u(t.reason), 1)) : h("", !0),
                  t.errorMessage && !I.value.includes(t.errorMessage) ? (l(), r("p", Cl, u(t.errorMessage), 1)) : h("", !0),
                  Q.value === t.id ? (l(), r("div", xl, [
                    ae(e("input", {
                      "onUpdate:modelValue": n[15] || (n[15] = (c) => w.value = c),
                      type: "text",
                      maxlength: t.type === "create_partition" ? 12 : 20,
                      placeholder: "修改名称"
                    }, null, 8, Ll), [
                      [
                        pe,
                        w.value,
                        void 0,
                        { trim: !0 }
                      ]
                    ]),
                    t.type === "create_launcher_folder" ? ae((l(), r("select", {
                      key: 0,
                      "onUpdate:modelValue": n[16] || (n[16] = (c) => b.value = c)
                    }, [...n[29] || (n[29] = [
                      e("option", { value: "large" }, "大文件夹", -1),
                      e("option", { value: "small" }, "小文件夹", -1)
                    ])], 512)), [
                      [Ze, b.value]
                    ]) : h("", !0)
                  ])) : h("", !0),
                  e("div", Ml, [
                    t.status === "applied" && t.undo ? (l(), r("button", {
                      key: 0,
                      type: "button",
                      class: "op-btn subtle",
                      disabled: !!T.value || x.value || te.value,
                      onClick: (c) => ao(t)
                    }, " ↶ 撤销此步 ", 8, El)) : ["pending", "error", "skipped"].includes(t.status) ? (l(), r(j, { key: 1 }, [
                      e("button", {
                        type: "button",
                        class: "op-btn apply",
                        disabled: !!T.value || x.value || te.value || t.status === "skipped",
                        onClick: (c) => Lt(t)
                      }, u(T.value === t.id ? "写入中…" : "点击生效"), 9, Nl),
                      t.status !== "skipped" && (t.type === "create_partition" || t.type === "create_launcher_folder" || t.type === "create_bookmark_folder") ? (l(), r("button", {
                        key: 0,
                        type: "button",
                        class: "op-btn",
                        disabled: !!T.value || x.value || te.value,
                        onClick: (c) => to(t)
                      }, u(Q.value === t.id ? "完成编辑" : "改名/尺寸"), 9, zl)) : h("", !0),
                      e("button", {
                        type: "button",
                        class: "op-btn subtle",
                        disabled: !!T.value || x.value || te.value,
                        onClick: (c) => oo(t)
                      }, u(t.status === "skipped" ? "恢复" : "跳过"), 9, Pl)
                    ], 64)) : h("", !0)
                  ])
                ], 8, gl)
              ], 42, vl))), 128))
            ])) : te.value ? h("", !0) : (l(), r("div", Al, [...n[30] || (n[30] = [
              e("p", null, "暂无待审批建议", -1),
              e("small", null, "点右上角「↻ 重新盘点提案」生成整理步骤，或调整专员提示词后重试。", -1)
            ])]))
          ])
        ])
      ], 12, Na)
    ]));
  }
}), Rl = /* @__PURE__ */ ht(Bl, [["__scopeId", "data-v-a387b106"]]), Tl = ["aria-label"], Vl = { class: "sf-head-left" }, Ol = { class: "sf-body" }, Ul = { class: "sf-search-card" }, ql = { class: "sf-search-foot" }, jl = { class: "sf-examples" }, Dl = ["onClick"], Gl = ["disabled"], Kl = {
  key: 0,
  class: "sf-error",
  role: "alert"
}, Wl = {
  key: 1,
  class: "sf-history-strip"
}, Hl = ["onClick"], Jl = {
  key: 2,
  class: "sf-results"
}, Yl = { class: "sf-summary-bar" }, Ql = {
  key: 0,
  class: "sf-section"
}, Xl = { class: "sf-grid" }, Zl = { class: "sf-card-top" }, er = ["src"], tr = { class: "sf-card-title" }, or = { class: "sf-reason" }, ar = { class: "sf-card-actions" }, nr = { class: "sf-url" }, lr = ["href"], rr = {
  key: 1,
  class: "sf-section"
}, sr = { class: "sf-grid" }, ir = { class: "sf-card-top" }, dr = ["src"], ur = { class: "sf-card-title" }, cr = { class: "sf-reason" }, pr = { class: "sf-card-actions" }, vr = ["disabled", "onClick"], mr = ["href"], fr = {
  key: 3,
  class: "sf-empty"
}, kr = /* @__PURE__ */ gt({
  __name: "SiteFinderModal",
  props: {
    employeeId: {},
    employeeName: {},
    recentRuns: {}
  },
  emits: ["close", "updated"],
  setup(v, { emit: C }) {
    const p = v, F = C, { panelRef: $, headerRef: A, initialStyle: E, onHeaderPointerDown: _ } = Yt({
      windowId: "site-finder-modal",
      managed: !1,
      defaultWidth: 860,
      defaultHeight: 620,
      minWidth: 360,
      minHeight: 320
    }), O = z(""), G = z(!1), D = z(""), Y = z({}), K = z(null), g = z(""), ee = q(
      () => p.recentRuns.filter((x) => x.employeeId === p.employeeId && x.kind === "site-finder" && x.siteFinderResult).slice(0, 8)
    );
    $e(
      ee,
      (x) => {
        !K.value && x[0]?.siteFinderResult && (K.value = x[0].siteFinderResult, g.value = x[0].engine, !O.value && x[0].siteFinderQuery && (O.value = x[0].siteFinderQuery));
      },
      { immediate: !0 }
    );
    const i = [
      "之前存过一个免费生成 SVG 波浪背景的英文网站",
      "书签里有个看开源论文和 AI 模型排行榜的站",
      "常用网站里有个租算力或者跑机器人仿真的控制台"
    ];
    async function W(x) {
      const V = (x ?? O.value).trim();
      if (!(!V || G.value)) {
        x && (O.value = x), G.value = !0, D.value = "";
        try {
          const I = await ke(
            typeof chrome > "u" ? null : chrome.runtime,
            "run-site-finder",
            { employeeId: p.employeeId, query: V }
          );
          I?.record?.siteFinderResult && (K.value = I.record.siteFinderResult, g.value = I.record.engine), F("updated");
        } catch (I) {
          D.value = I instanceof Error ? I.message : "找站执行失败，请稍后重试。";
        } finally {
          G.value = !1;
        }
      }
    }
    async function y(x, V) {
      if (!(typeof chrome > "u" || !chrome.storage?.local))
        try {
          const I = await chrome.storage.local.get("quickLinks"), Q = Array.isArray(I?.quickLinks) ? I.quickLinks : [];
          Q.some((w) => w?.url === V) || (Q.push({
            id: `ql-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: x,
            url: V,
            page: "常用网站",
            group: "常用网站"
          }), await chrome.storage.local.set({ quickLinks: Q })), Y.value = { ...Y.value, [V]: !0 };
        } catch {
          D.value = "保存到常用网站失败。";
        }
    }
    function U(x) {
      try {
        const V = new URL(x).hostname;
        return typeof chrome < "u" && chrome.runtime?.getURL ? chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(x)}&size=32`) : `https://www.google.com/s2/favicons?domain=${encodeURIComponent(V)}&sz=32`;
      } catch {
        return "";
      }
    }
    function L(x) {
      x.siteFinderResult && (K.value = x.siteFinderResult, g.value = x.engine, x.siteFinderQuery && (O.value = x.siteFinderQuery));
    }
    function H(x) {
      x.key === "Escape" && !G.value && F("close");
    }
    function T(x) {
      $.value && !x.composedPath().includes($.value) && !G.value && F("close");
    }
    return yt(() => {
      document.addEventListener("keydown", H), document.addEventListener("pointerdown", T);
    }), bt(() => {
      document.removeEventListener("keydown", H), document.removeEventListener("pointerdown", T);
    }), (x, V) => (l(), et(Jt, { to: "body" }, [
      e("section", {
        ref_key: "panelRef",
        ref: $,
        class: "sf-modal",
        style: ft(fe(E)),
        role: "dialog",
        "aria-modal": "false",
        "aria-label": `${v.employeeName} · 记忆找站`
      }, [
        e("header", {
          ref_key: "headerRef",
          ref: A,
          class: "sf-head",
          onPointerdown: V[1] || (V[1] = //@ts-ignore
          (...I) => fe(_) && fe(_)(...I))
        }, [
          e("div", Vl, [
            V[6] || (V[6] = e("span", { class: "sf-badge" }, "🔍", -1)),
            e("div", null, [
              e("strong", null, u(v.employeeName), 1),
              V[5] || (V[5] = e("small", null, "先用本地多路关键词初筛，再由大模型推理找回收藏或推荐入口", -1))
            ])
          ]),
          e("button", {
            type: "button",
            class: "sf-close",
            "aria-label": "关闭找站窗口",
            onClick: V[0] || (V[0] = (I) => F("close"))
          }, "✕")
        ], 544),
        e("div", Ol, [
          e("div", Ul, [
            ae(e("textarea", {
              "onUpdate:modelValue": V[2] || (V[2] = (I) => O.value = I),
              rows: "2",
              placeholder: "描述你隐约记得的网站特征，例如：用途、英文关键词、颜色风格、之前大概存放在哪个分区或书签里…",
              onKeydown: V[3] || (V[3] = (I) => fe(ko)(I, () => W(), { requireCtrlOrMeta: !0 }))
            }, null, 544), [
              [pe, O.value]
            ]),
            e("div", ql, [
              e("div", jl, [
                (l(), r(j, null, X(i, (I) => e("button", {
                  key: I,
                  type: "button",
                  onClick: (Q) => W(I)
                }, u(I), 9, Dl)), 64))
              ]),
              e("button", {
                type: "button",
                class: "sf-submit",
                disabled: !O.value.trim() || G.value,
                onClick: V[4] || (V[4] = (I) => W())
              }, u(G.value ? "正在回忆检索…" : "🔍 帮我找回"), 9, Gl)
            ])
          ]),
          D.value ? (l(), r("p", Kl, u(D.value), 1)) : h("", !0),
          ee.value.length ? (l(), r("div", Wl, [
            V[7] || (V[7] = e("span", null, "最近找站：", -1)),
            (l(!0), r(j, null, X(ee.value, (I) => (l(), r("button", {
              key: I.id,
              type: "button",
              class: R({ active: K.value?.query === I.siteFinderQuery }),
              onClick: (Q) => L(I)
            }, u(I.siteFinderQuery), 11, Hl))), 128))
          ])) : h("", !0),
          K.value ? (l(), r("div", Jl, [
            e("div", Yl, [
              e("p", null, u(K.value.summary), 1),
              e("small", null, [
                kt(" 扫描 " + u(K.value.searchedCount) + " 项 · 初筛 " + u(K.value.shortlistCount) + " 条 ", 1),
                g.value ? (l(), r(j, { key: 0 }, [
                  kt(" · " + u(g.value === "heuristic" ? "本地规则" : g.value), 1)
                ], 64)) : h("", !0)
              ])
            ]),
            K.value.matches.length ? (l(), r("section", Ql, [
              V[8] || (V[8] = e("h4", null, "✨ 从你的常用网站与书签中找回", -1)),
              e("div", Xl, [
                (l(!0), r(j, null, X(K.value.matches, (I) => (l(), r("article", {
                  key: I.id,
                  class: "sf-card match"
                }, [
                  e("div", Zl, [
                    U(I.url) ? (l(), r("img", {
                      key: 0,
                      src: U(I.url),
                      alt: "",
                      class: "sf-fav"
                    }, null, 8, er)) : h("", !0),
                    e("div", tr, [
                      e("strong", null, u(I.title), 1),
                      e("small", null, u(I.location), 1)
                    ]),
                    e("span", {
                      class: R(["sf-conf", I.confidence])
                    }, u(I.confidence === "high" ? "高匹配" : "可能相关"), 3)
                  ]),
                  e("p", or, u(I.reason), 1),
                  e("div", ar, [
                    e("span", nr, u(I.url), 1),
                    e("a", {
                      href: I.url,
                      target: "_blank",
                      rel: "noopener noreferrer",
                      class: "sf-open-btn"
                    }, "打开 ↗", 8, lr)
                  ])
                ]))), 128))
              ])
            ])) : h("", !0),
            K.value.recommendations.length ? (l(), r("section", rr, [
              e("h4", null, "🧭 " + u(K.value.matches.length ? "补充推荐相关入口" : "未在收藏中精确命中 · 为你推荐以下网站入口"), 1),
              e("div", sr, [
                (l(!0), r(j, null, X(K.value.recommendations, (I) => (l(), r("article", {
                  key: I.url,
                  class: "sf-card rec"
                }, [
                  e("div", ir, [
                    U(I.url) ? (l(), r("img", {
                      key: 0,
                      src: U(I.url),
                      alt: "",
                      class: "sf-fav"
                    }, null, 8, dr)) : h("", !0),
                    e("div", ur, [
                      e("strong", null, u(I.title), 1),
                      e("small", null, u(I.description || I.url), 1)
                    ])
                  ]),
                  e("p", cr, u(I.reason), 1),
                  e("div", pr, [
                    e("button", {
                      type: "button",
                      class: "sf-save-btn",
                      disabled: !!Y.value[I.url],
                      onClick: (Q) => y(I.title, I.url)
                    }, u(Y.value[I.url] ? "✓ 已收桌面" : "+ 收进常用网站"), 9, vr),
                    e("a", {
                      href: I.url,
                      target: "_blank",
                      rel: "noopener noreferrer",
                      class: "sf-open-btn"
                    }, "打开 ↗", 8, mr)
                  ])
                ]))), 128))
              ])
            ])) : h("", !0)
          ])) : G.value ? h("", !0) : (l(), r("div", fr, [...V[9] || (V[9] = [
            e("p", null, "输入一段零碎印象（例如「记得以前存过一个做在线画图或者图标的网站」），专员会自动帮你翻找桌面网站与全部浏览器书签。", -1)
          ])]))
        ])
      ], 12, Tl)
    ]));
  }
}), gr = /* @__PURE__ */ ht(kr, [["__scopeId", "data-v-5f4341fa"]]), yr = {
  class: "emp-shell",
  "aria-label": "数字员工工作台"
}, br = { class: "emp-header" }, hr = { class: "emp-title-group" }, _r = { class: "emp-stats-pill" }, wr = ["role", "title"], $r = { class: "emp-head-toast-text" }, Fr = { class: "emp-head-actions" }, Ir = { class: "emp-body" }, Sr = { class: "emp-main" }, Cr = {
  key: 0,
  class: "emp-banner stale",
  role: "alert"
}, xr = {
  key: 1,
  class: "emp-empty"
}, Lr = {
  key: 2,
  class: "emp-empty"
}, Mr = {
  key: 3,
  class: "emp-grid"
}, Er = ["onClick"], Nr = { class: "emp-card-top" }, zr = { class: "emp-card-name-wrap" }, Pr = ["title"], Ar = { class: "emp-card-role" }, Br = ["aria-checked", "aria-label", "title", "disabled", "onClick"], Rr = { class: "emp-card-desc" }, Tr = { class: "emp-card-chips" }, Vr = { class: "emp-chip sky" }, Or = ["title"], Ur = { class: "emp-chip neutral" }, qr = ["title"], jr = { class: "emp-card-stat" }, Dr = { key: 0 }, Gr = { key: 1 }, Kr = { key: 2 }, Wr = { class: "emp-card-btns" }, Hr = ["onClick"], Jr = ["disabled", "title", "onClick"], Yr = ["title", "onClick"], Qr = ["onClick"], Xr = ["onClick"], Zr = {
  key: 0,
  class: "emp-drawer",
  "aria-label": "编辑数字员工"
}, es = { class: "emp-drawer-head" }, ts = { class: "emp-drawer-title-wrap" }, os = {
  class: "emp-drawer-tabs",
  role: "tablist"
}, as = { class: "emp-drawer-body" }, ns = { class: "emp-field" }, ls = { class: "emp-field" }, rs = { class: "emp-field" }, ss = { class: "emp-row-2" }, is = { class: "emp-field" }, ds = { class: "emp-field" }, us = { value: "deepseek" }, cs = {
  key: 0,
  class: "emp-field"
}, ps = { class: "emp-label-inline" }, vs = ["disabled"], ms = ["value"], fs = { class: "emp-field" }, ks = { class: "emp-label-inline" }, gs = ["disabled"], ys = ["value"], bs = { value: "" }, hs = ["value"], _s = ["value", "placeholder"], ws = {
  key: 0,
  class: "emp-field"
}, $s = {
  key: 1,
  class: "emp-field"
}, Fs = { class: "emp-row-3" }, Is = { class: "emp-field" }, Ss = { class: "emp-field" }, Cs = {
  key: 0,
  class: "emp-field"
}, xs = { class: "emp-check-row" }, Ls = { class: "emp-field" }, Ms = { class: "emp-label-inline" }, Es = { class: "emp-field" }, Ns = { class: "emp-field" }, zs = { class: "emp-check-row" }, Ps = { class: "emp-check-row" }, As = { class: "emp-field" }, Bs = { class: "emp-skill-list" }, Rs = ["checked", "onChange"], Ts = { class: "emp-field" }, Vs = { class: "emp-field" }, Os = { class: "emp-field" }, Us = { class: "emp-logs-head" }, qs = { key: 0 }, js = { key: 1 }, Ds = {
  key: 0,
  class: "emp-sub-empty"
}, Gs = {
  key: 1,
  class: "emp-run-list"
}, Ks = { class: "emp-run-top" }, Ws = { class: "emp-run-cat" }, Hs = { class: "emp-run-time" }, Js = ["title"], Ys = { class: "emp-run-reason" }, Qs = {
  key: 0,
  class: "emp-run-trace"
}, Xs = { class: "emp-run-foot" }, Zs = { class: "emp-run-links" }, ei = ["onClick"], ti = ["href"], oi = { class: "emp-drawer-foot" }, ai = { class: "emp-drawer-foot-right" }, ni = ["disabled"], li = /* @__PURE__ */ gt({
  __name: "EmployeesPanel",
  props: {
    active: { type: Boolean }
  },
  emits: ["openLibrary"],
  setup(v, { emit: C }) {
    const p = v, F = C, $ = z([]), A = z([]), E = z(!0), _ = z(""), O = z(!1), G = z(""), D = z(""), Y = z(!1), K = z(null), g = z(!1), ee = z("runtime"), i = z(null), W = z(""), y = z(""), U = z([]), L = z(!1), H = z(null), T = z([]), x = z([]), V = z(""), I = z(!1), Q = z(!1), w = z({ open: !1, mode: "live" }), b = z(""), M = z({ open: !1, employeeId: "", employeeName: "" }), Z = z({ open: !1, employeeId: "", employeeName: "" });
    function ge(d) {
      Z.value = { open: !0, employeeId: d.id, employeeName: d.name };
    }
    const te = q(() => {
      if (!M.value.open || !M.value.employeeId) return null;
      if (M.value.runId) {
        const d = A.value.find((a) => a.id === M.value.runId);
        if (d) return d;
      }
      return A.value.find((d) => d.employeeId === M.value.employeeId && d.kind === "organizer") || null;
    });
    function re(d, a) {
      M.value.employeeId !== d.id && (b.value = ""), M.value = {
        open: !0,
        employeeId: d.id,
        employeeName: d.name,
        runId: a
      };
    }
    function Fe(d) {
      if (d.source.kind === "workspace-organizer") {
        re(d);
        return;
      }
      w.value = {
        open: !0,
        mode: "live",
        employeeId: d.id,
        employeeName: d.name
      };
    }
    function ne(d, a) {
      if (d.kind === "organizer") {
        re({ id: d.employeeId, name: a || "整理专员" }, d.id);
        return;
      }
      w.value = {
        open: !0,
        mode: "replay",
        employeeId: d.employeeId,
        employeeName: a,
        replayFrames: d.peekFrames || []
      };
    }
    const ve = q(() => Ct()), Ee = q(() => $.value.filter((d) => d.enabled).length), Re = q(
      () => A.value.filter((d) => d.status !== "error" && Ct(d.createdAt) === ve.value).length
    );
    function Te(d) {
      return A.value.filter((a) => a.employeeId === d);
    }
    function le(d) {
      let a = 0, s = 0;
      const N = ve.value;
      for (const J of A.value)
        J.employeeId !== d || Ct(J.createdAt) !== N || (J.status === "analyzed" ? a++ : (J.status === "skipped-gate" || J.status === "skipped-no-sub") && s++);
      return { analyzed: a, skipped: s };
    }
    async function de() {
      E.value = !0, D.value = "";
      try {
        const d = await ke(
          typeof chrome > "u" ? null : chrome.runtime,
          "list"
        );
        $.value = Array.isArray(d?.employees) ? d.employees : [], A.value = Array.isArray(d?.runs) ? d.runs : [], Y.value = typeof chrome < "u" && d?.workerStamp !== bo;
      } catch (d) {
        D.value = d instanceof Error ? d.message : "读取数字员工失败。";
      } finally {
        E.value = !1;
      }
    }
    function Ve() {
      typeof chrome < "u" && chrome.runtime?.reload && chrome.runtime.reload();
    }
    async function ue() {
      if (!L.value) {
        L.value = !0;
        try {
          const d = await io.getCreatedFolders();
          U.value = (d || []).map((a) => ({
            id: String(a.id),
            title: String(a.title || "未命名收藏夹"),
            count: Number(a.media_count || 0)
          }));
        } catch {
          U.value = [];
        } finally {
          L.value = !1;
        }
      }
    }
    async function Oe(d = !1) {
      if (!I.value) {
        I.value = !0;
        try {
          const [a, s, N] = await Promise.all([
            uo().catch(() => null),
            co().catch(() => null),
            po().catch(() => null)
          ]);
          H.value = a, V.value = s?.piModel || "";
          const J = /* @__PURE__ */ new Set();
          if (a?.model && J.add(a.model), Array.isArray(a?.models))
            for (const ie of a.models) ie && J.add(ie);
          if (a?.presetId) {
            const ie = vo(a.presetId);
            ie.defaultModel && J.add(ie.defaultModel);
          }
          if (a?.configured && (d || J.size <= 1))
            try {
              const ie = await mo(a);
              for (const Xe of ie) Xe && J.add(Xe);
            } catch {
            }
          T.value = Array.from(J);
          const ye = !!(N?.piAvailable || N?.agents?.some((ie) => ie.id === "pi" && ie.installed));
          N?.ok && ye ? x.value = await fo().catch(() => []) : x.value = [];
        } finally {
          I.value = !1;
        }
      }
    }
    const me = q(() => H.value?.label || "API 模型服务"), Ke = q(() => {
      if (!i.value) return [];
      if (i.value.runtime.analyzer === "native-pi") {
        const d = [], a = /* @__PURE__ */ new Set();
        for (const s of x.value) {
          const N = s.provider && !s.id.includes("/") ? `${s.provider}/${s.id}` : s.id;
          if (!N || a.has(N)) continue;
          a.add(N);
          const J = s.model || (N.includes("/") ? N.split("/").slice(1).join("/") : N);
          d.push({ value: N, label: s.provider ? `${s.provider} · ${J}` : J });
        }
        return d;
      }
      return T.value.map((d) => ({ value: d, label: d }));
    }), tt = q(() => i.value ? i.value.runtime.analyzer === "native-pi" ? V.value || "本机 Pi 默认" : H.value?.model || "全局 API 默认" : "全局默认"), Se = q(() => i.value ? vt(i.value.runtime) : ""), We = q(
      () => Q.value || !!Se.value && !Ke.value.some((d) => d.value === Se.value)
    ), ot = q(() => We.value ? "__custom__" : Se.value);
    function Ue(d) {
      i.value && (i.value.runtime.model = d, i.value.runtime.piModel = i.value.runtime.analyzer === "native-pi" ? d : "");
    }
    function Ne() {
      Q.value = !1, Ue("");
    }
    function he(d) {
      const a = d.target.value;
      if (a === "__custom__") {
        Q.value = !0;
        return;
      }
      Q.value = !1, Ue(a);
    }
    function at(d) {
      Ue(d.target.value);
    }
    function nt(d) {
      const a = vt(d.runtime), s = a ? a.includes("/") ? a.split("/").slice(1).join("/") : a : "", N = d.runtime.analyzer === "native-pi" ? "本机 Pi" : H.value?.label || "API 模型";
      return s ? `${N} · ${s}` : N;
    }
    function ze(d, a = "runtime") {
      const s = JSON.parse(JSON.stringify(d));
      s.runtime.model = vt(s.runtime), i.value = s, Q.value = !1, W.value = d.decisionGate.categories.join(", "), y.value = d.decisionGate.skipCategories.join(", "), ee.value = a, g.value = !0, U.value.length || ue(), !T.value.length && !x.value.length && Oe(!1);
    }
    function qe() {
      const d = Xt();
      d.id = `emp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, d.name = `数字员工 #${$.value.length + 1}`, ze(d, "runtime");
    }
    function He() {
      g.value = !1, i.value = null;
    }
    function ce(d) {
      if (!i.value) return;
      const a = i.value.skills.indexOf(d);
      a >= 0 ? i.value.skills.splice(a, 1) : i.value.skills.push(d);
    }
    function lt() {
      if (!i.value) return;
      const d = U.value.find((a) => a.id === i.value?.source.folderId);
      d && (i.value.source.folderTitle = d.title);
    }
    async function rt() {
      if (!(!i.value || O.value)) {
        O.value = !0, D.value = "", G.value = "";
        try {
          const d = W.value.split(/[,，\n]+/).map((J) => J.trim()).filter(Boolean), a = y.value.split(/[,，\n]+/).map((J) => J.trim()).filter(Boolean);
          i.value.decisionGate.categories = d.length ? d : ["AI 与 Agent", "工程与效率", "行业洞察", "娱乐/低信息跳过"], i.value.decisionGate.skipCategories = a.filter((J) => i.value.decisionGate.categories.includes(J));
          const s = Zt(i.value), N = await ke(
            typeof chrome > "u" ? null : chrome.runtime,
            "save",
            { employee: s }
          );
          i.value = JSON.parse(JSON.stringify(N)), G.value = `已保存员工「${N.name}」配置。`, await de();
        } catch (d) {
          D.value = d instanceof Error ? d.message : "保存员工配置失败。";
        } finally {
          O.value = !1;
        }
      }
    }
    async function st(d) {
      if (!_.value) {
        _.value = d.id, D.value = "", G.value = "";
        try {
          const a = !d.enabled;
          await ke(typeof chrome > "u" ? null : chrome.runtime, "toggle", {
            id: d.id,
            enabled: a
          }), G.value = a ? `已开启「${d.name}」后台自动巡检。` : `已暂停「${d.name}」后台巡检。`, await de();
        } catch (a) {
          D.value = a instanceof Error ? a.message : "切换状态失败。";
        } finally {
          _.value = "";
        }
      }
    }
    async function Je(d) {
      if (d.source.kind === "site-finder") {
        ge(d);
        return;
      }
      if (_.value) return;
      const a = d.source.kind === "workspace-organizer";
      _.value = d.id, D.value = "", a && (b.value = ""), G.value = a ? `「${d.name}」正在盘点桌面网站与书签，生成待审批提案…` : `「${d.name}」正在抓取并分拣 1 条视频…`, a && re(d);
      try {
        const s = await ke(
          typeof chrome > "u" ? null : chrome.runtime,
          "run-one",
          { id: d.id, organizerConsent: !0 }
        );
        if (G.value = s?.message || "试跑完成。", await de(), a && s?.record?.id && M.value.open && M.value.employeeId === d.id && re(d, s.record.id), g.value && i.value?.id === d.id) {
          const N = $.value.find((J) => J.id === d.id);
          N && (i.value = JSON.parse(JSON.stringify(N)));
        }
      } catch (s) {
        D.value = s instanceof Error ? s.message : "试跑执行失败。", a && (b.value = D.value), G.value = "", await de();
      } finally {
        _.value = "";
      }
    }
    async function it(d) {
      if (window.confirm(`确定删除数字员工「${d.name}」及其运行记录吗？资料库已沉淀的文章不会被删除。`))
        try {
          await ke(typeof chrome > "u" ? null : chrome.runtime, "delete", { id: d.id }), i.value?.id === d.id && He(), G.value = `已删除员工「${d.name}」。`, await de();
        } catch (a) {
          D.value = a instanceof Error ? a.message : "删除失败。";
        }
    }
    function _e(d) {
      const a = Fo(d), s = new Blob([JSON.stringify(a, null, 2)], { type: "application/json;charset=utf-8" }), N = URL.createObjectURL(s), J = document.createElement("a"), ye = d.name.replace(/[^\w\u4e00-\u9fa5-]+/g, "_") || "employee";
      J.href = N, J.download = `${ye}.tab-agent.json`, document.body.appendChild(J), J.click(), document.body.removeChild(J), URL.revokeObjectURL(N), G.value = `已导出分享包「${ye}.tab-agent.json」（已自动脱敏私人收藏夹 ID 与反馈记忆）。`;
    }
    function je() {
      K.value?.click();
    }
    function Ye(d) {
      const a = d.target, s = a.files?.[0];
      if (!s) return;
      const N = new FileReader();
      N.onload = async (J) => {
        try {
          const ye = String(J.target?.result || ""), ie = Io(ye);
          await ke(typeof chrome > "u" ? null : chrome.runtime, "save", {
            employee: ie
          }), await de(), ze(ie, "runtime"), G.value = `已导入员工「${ie.name}」，请确认数据源与模型后开启巡检。`;
        } catch (ye) {
          D.value = ye instanceof Error ? ye.message : "导入失败，请检查文件格式。";
        } finally {
          a.value = "";
        }
      }, N.readAsText(s);
    }
    async function De(d) {
      try {
        await ke(typeof chrome > "u" ? null : chrome.runtime, "clear-history", { id: d }), await de(), G.value = "已清空该员工的去重与运行历史。";
      } catch (a) {
        D.value = a instanceof Error ? a.message : "清空失败。";
      }
    }
    function _t(d) {
      return d.source.kind === "workspace-organizer" ? "桌面网站 + 书签" : d.source.kind === "site-finder" ? "记忆找站 · 书签+桌面" : d.source.kind === "bili-history" ? "播放历史" : d.source.kind === "bili-fav" ? d.source.folderTitle || "指定收藏夹" : "稍后再看";
    }
    function Qe(d) {
      const s = A.value.find((N) => N.employeeId === d && N.kind === "organizer")?.planSteps || [];
      return {
        pending: s.filter((N) => N.status === "pending").length,
        applied: s.filter((N) => N.status === "applied").length
      };
    }
    function be(d, a) {
      return a === "organizer" ? "整理提案" : d === "analyzed" ? "已精读" : d === "skipped-gate" ? "快筛跳过" : d === "skipped-no-sub" ? "无字幕" : "异常";
    }
    function Pe(d) {
      return d ? new Date(d).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "尚未运行";
    }
    function dt(d, a) {
      a === "local" && (d[go] || d[yo]) && de();
    }
    return $e(
      () => p.active,
      (d) => {
        d && de();
      }
    ), yt(() => {
      de(), Oe(!1), typeof chrome < "u" && chrome.storage?.onChanged?.addListener && chrome.storage.onChanged.addListener(dt);
    }), bt(() => {
      typeof chrome < "u" && chrome.storage?.onChanged?.removeListener && chrome.storage.onChanged.removeListener(dt);
    }), (d, a) => (l(), r("section", yr, [
      e("header", br, [
        e("div", hr, [
          a[37] || (a[37] = e("h2", null, "数字员工", -1)),
          e("span", _r, "巡检中 " + u(Ee.value) + " / " + u($.value.length) + " · 今日处理 " + u(Re.value) + " 条", 1),
          D.value || G.value ? (l(), r("div", {
            key: 0,
            class: R(["emp-head-toast", D.value ? "error" : "notice"]),
            role: D.value ? "alert" : "status",
            title: D.value || G.value
          }, [
            e("span", $r, u(D.value || G.value), 1),
            e("button", {
              type: "button",
              class: "emp-head-toast-close",
              "aria-label": "关闭提醒",
              onClick: a[0] || (a[0] = (s) => {
                D.value = "", G.value = "";
              })
            }, " × ")
          ], 10, wr)) : h("", !0)
        ]),
        e("div", Fr, [
          e("button", {
            type: "button",
            class: "emp-pill-btn subtle",
            onClick: je
          }, [...a[38] || (a[38] = [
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
            ref: K,
            type: "file",
            accept: ".json",
            style: { display: "none" },
            onChange: Ye
          }, null, 544),
          e("button", {
            type: "button",
            class: "emp-pill-btn primary",
            onClick: qe
          }, [...a[39] || (a[39] = [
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
      e("div", Ir, [
        e("div", Sr, [
          Y.value ? (l(), r("div", Cr, [
            a[40] || (a[40] = e("span", null, "检测到扩展后台服务脚本尚未更新（仅刷新了页面），实况窥屏与自动重试需重启后台服务后生效。", -1)),
            e("button", {
              type: "button",
              class: "emp-mini-btn",
              onClick: Ve
            }, "🔄 立即热重载扩展")
          ])) : h("", !0),
          E.value && !$.value.length ? (l(), r("div", xr, "正在加载数字员工…")) : $.value.length ? (l(), r("div", Mr, [
            (l(!0), r(j, null, X($.value, (s) => (l(), r("article", {
              key: s.id,
              class: R(["emp-card", { active: g.value && i.value?.id === s.id, running: _.value === s.id }]),
              onClick: (N) => ze(s, "runtime")
            }, [
              e("div", Nr, [
                e("div", zr, [
                  e("h3", {
                    class: "emp-card-name",
                    title: s.name
                  }, u(s.name), 9, Pr),
                  e("span", Ar, u(s.role), 1)
                ]),
                e("button", {
                  type: "button",
                  class: R(["emp-switch", { on: s.enabled }]),
                  role: "switch",
                  "aria-checked": s.enabled,
                  "aria-label": `${s.name}后台巡检`,
                  title: s.enabled ? "已启用后台巡检（点击暂停）" : s.source.kind === "workspace-organizer" ? "开启后台巡检：按间隔将网站和书签样本交给配置的模型生成待审批提案" : "已暂停（点击开启后台自动巡检）",
                  disabled: _.value === s.id,
                  onClick: Be((N) => st(s), ["stop"])
                }, [...a[43] || (a[43] = [
                  e("span", { class: "emp-switch-knob" }, null, -1)
                ])], 10, Br)
              ]),
              e("p", Rr, u(s.description || "按自定义规则与 Skills 自动分拣处理数据。"), 1),
              e("div", Tr, [
                e("span", Vr, u(_t(s)), 1),
                e("span", {
                  class: "emp-chip neutral",
                  title: fe(vt)(s.runtime) || void 0
                }, u(nt(s)), 9, Or),
                e("span", Ur, u(s.skills.length) + " Skills", 1)
              ]),
              s.lastError ? (l(), r("div", {
                key: 0,
                class: "emp-card-err",
                title: s.lastError
              }, "异常：" + u(s.lastError), 9, qr)) : h("", !0),
              e("div", {
                class: "emp-card-foot",
                onClick: a[1] || (a[1] = Be(() => {
                }, ["stop"]))
              }, [
                e("div", jr, [
                  e("i", {
                    class: R(["emp-dot", { on: s.enabled, err: !!s.lastError }])
                  }, null, 2),
                  s.source.kind === "workspace-organizer" ? (l(), r("span", Dr, " 提案 " + u(Qe(s.id).pending) + " 待批 / " + u(Qe(s.id).applied) + " 已生效 ", 1)) : s.source.kind === "site-finder" ? (l(), r("span", Gr, " 累计找站 " + u(A.value.filter((N) => N.employeeId === s.id && N.kind === "site-finder").length) + " 次 ", 1)) : (l(), r("span", Kr, "今日 " + u(le(s.id).analyzed) + " 精读 / " + u(le(s.id).skipped) + " 跳过", 1))
                ]),
                e("div", Wr, [
                  s.source.kind === "site-finder" ? (l(), r("button", {
                    key: 0,
                    type: "button",
                    class: "emp-mini-btn",
                    onClick: (N) => ge(s)
                  }, " 🔍 输入描述找站 ", 8, Hr)) : (l(), r(j, { key: 1 }, [
                    e("button", {
                      type: "button",
                      class: "emp-mini-btn",
                      disabled: !!_.value,
                      title: s.source.kind === "workspace-organizer" ? "只读盘点桌面网站与书签并生成提案" : "立即抓取 1 条未处理视频试跑",
                      onClick: (N) => Je(s)
                    }, u(_.value === s.id ? "运行中…" : s.source.kind === "workspace-organizer" ? "生成提案" : "试跑 1 条"), 9, Jr),
                    e("button", {
                      type: "button",
                      class: "emp-mini-btn ghost",
                      title: s.source.kind === "workspace-organizer" ? "打开整理预览与逐条审批清单" : "打开仿真实况窥屏窗口",
                      onClick: (N) => Fe(s)
                    }, u(s.source.kind === "workspace-organizer" ? "预览审批" : "窥屏"), 9, Yr)
                  ], 64)),
                  e("button", {
                    type: "button",
                    class: "emp-mini-btn ghost",
                    title: "导出脱敏员工包分享给别人",
                    onClick: (N) => _e(s)
                  }, "导出", 8, Qr),
                  e("button", {
                    type: "button",
                    class: "emp-mini-btn ghost",
                    title: "编辑配置与查看运行记录",
                    onClick: (N) => ze(s, "runtime")
                  }, "配置", 8, Xr)
                ])
              ])
            ], 10, Er))), 128))
          ])) : (l(), r("div", Lr, [
            a[41] || (a[41] = e("h3", null, "还没有数字员工", -1)),
            a[42] || (a[42] = e("p", null, [
              kt("创建一个驻留后台的员工，或导入他人分享的 "),
              e("code", null, ".tab-agent.json"),
              kt(" 员工包。")
            ], -1)),
            e("button", {
              type: "button",
              class: "emp-pill-btn primary",
              onClick: qe
            }, "新建第一个员工")
          ]))
        ]),
        g.value && i.value ? (l(), r("aside", Zr, [
          e("header", es, [
            e("div", ts, [
              e("h3", null, u(i.value.name || "未命名员工"), 1),
              e("small", null, "最近运行：" + u(Pe(i.value.lastRunAt)), 1)
            ]),
            e("button", {
              type: "button",
              class: "emp-close-btn",
              "aria-label": "关闭抽屉",
              onClick: He
            }, "×")
          ]),
          e("nav", os, [
            e("button", {
              type: "button",
              class: R({ active: ee.value === "runtime" }),
              onClick: a[2] || (a[2] = (s) => ee.value = "runtime")
            }, "基础与来源", 2),
            e("button", {
              type: "button",
              class: R({ active: ee.value === "skills" }),
              onClick: a[3] || (a[3] = (s) => ee.value = "skills")
            }, "规则与 Skills", 2),
            e("button", {
              type: "button",
              class: R({ active: ee.value === "prompts" }),
              onClick: a[4] || (a[4] = (s) => ee.value = "prompts")
            }, "提示词设置", 2),
            e("button", {
              type: "button",
              class: R({ active: ee.value === "logs" }),
              onClick: a[5] || (a[5] = (s) => ee.value = "logs")
            }, "运行记录 (" + u(Te(i.value.id).length) + ")", 3)
          ]),
          e("div", as, [
            ee.value === "runtime" ? (l(), r(j, { key: 0 }, [
              e("div", ns, [
                a[44] || (a[44] = e("label", null, "员工名称", -1)),
                ae(e("input", {
                  "onUpdate:modelValue": a[6] || (a[6] = (s) => i.value.name = s),
                  type: "text",
                  maxlength: "48",
                  placeholder: "例如：B站分拣研究员"
                }, null, 512), [
                  [pe, i.value.name]
                ])
              ]),
              e("div", ls, [
                a[45] || (a[45] = e("label", null, "定位标签", -1)),
                ae(e("input", {
                  "onUpdate:modelValue": a[7] || (a[7] = (s) => i.value.role = s),
                  type: "text",
                  maxlength: "64",
                  placeholder: "例如：后台静默分拣 · 精读沉淀"
                }, null, 512), [
                  [pe, i.value.role]
                ])
              ]),
              e("div", rs, [
                a[46] || (a[46] = e("label", null, "职责简述", -1)),
                ae(e("textarea", {
                  "onUpdate:modelValue": a[8] || (a[8] = (s) => i.value.description = s),
                  rows: "2",
                  maxlength: "240"
                }, null, 512), [
                  [pe, i.value.description]
                ])
              ]),
              e("div", ss, [
                e("div", is, [
                  a[48] || (a[48] = e("label", null, "工作数据源", -1)),
                  ae(e("select", {
                    "onUpdate:modelValue": a[9] || (a[9] = (s) => i.value.source.kind = s)
                  }, [...a[47] || (a[47] = [
                    so('<option value="workspace-organizer" data-v-577bd111>桌面网站 + 浏览器书签（整理审批）</option><option value="site-finder" data-v-577bd111>记忆找站（模糊检索书签/桌面 + 推荐入口）</option><option value="bili-toview" data-v-577bd111>稍后再看</option><option value="bili-fav" data-v-577bd111>指定 B 站收藏夹</option><option value="bili-history" data-v-577bd111>播放历史</option>', 5)
                  ])], 512), [
                    [Ze, i.value.source.kind]
                  ])
                ]),
                e("div", ds, [
                  a[50] || (a[50] = e("label", null, "精读分析引擎", -1)),
                  ae(e("select", {
                    "onUpdate:modelValue": a[10] || (a[10] = (s) => i.value.runtime.analyzer = s),
                    onChange: Ne
                  }, [
                    e("option", us, u(H.value?.configured ? `${me.value} (API)` : "API 模型服务"), 1),
                    a[49] || (a[49] = e("option", { value: "native-pi" }, "本机 Pi Agent", -1))
                  ], 544), [
                    [Ze, i.value.runtime.analyzer]
                  ])
                ])
              ]),
              i.value.source.kind === "bili-fav" ? (l(), r("div", cs, [
                e("div", ps, [
                  a[51] || (a[51] = e("label", null, "选择收藏夹（导出分享时自动脱敏）", -1)),
                  e("button", {
                    type: "button",
                    class: "emp-link-btn",
                    disabled: L.value,
                    onClick: ue
                  }, u(L.value ? "读取中…" : "刷新收藏夹"), 9, vs)
                ]),
                ae(e("select", {
                  "onUpdate:modelValue": a[11] || (a[11] = (s) => i.value.source.folderId = s),
                  onChange: lt
                }, [
                  a[52] || (a[52] = e("option", { value: "" }, "请选择收藏夹…", -1)),
                  (l(!0), r(j, null, X(U.value, (s) => (l(), r("option", {
                    key: s.id,
                    value: s.id
                  }, u(s.title) + " (" + u(s.count) + ")", 9, ms))), 128))
                ], 544), [
                  [Ze, i.value.source.folderId]
                ])
              ])) : h("", !0),
              e("div", {
                class: R(i.value.runtime.analyzer === "native-pi" ? "emp-row-model" : "emp-field")
              }, [
                e("div", fs, [
                  e("div", ks, [
                    a[53] || (a[53] = e("label", { title: "留空则跟随当前引擎默认模型" }, "指定模型（可选）", -1)),
                    e("button", {
                      type: "button",
                      class: "emp-link-btn",
                      disabled: I.value,
                      onClick: a[12] || (a[12] = (s) => Oe(!0))
                    }, u(I.value ? "读取中…" : "刷新模型"), 9, gs)
                  ]),
                  e("select", {
                    value: ot.value,
                    onChange: he
                  }, [
                    e("option", bs, "跟随默认（" + u(tt.value) + "）", 1),
                    (l(!0), r(j, null, X(Ke.value, (s) => (l(), r("option", {
                      key: s.value,
                      value: s.value
                    }, u(s.label), 9, hs))), 128)),
                    a[54] || (a[54] = e("option", { value: "__custom__" }, "手动输入模型 ID…", -1))
                  ], 40, ys),
                  We.value ? (l(), r("input", {
                    key: 0,
                    value: Se.value,
                    type: "text",
                    style: { "margin-top": "6px" },
                    placeholder: i.value.runtime.analyzer === "native-pi" ? "如 openai-codex/gpt-5 或 anthropic/claude-sonnet-4" : "如 deepseek-chat 或 gpt-4o-mini",
                    onInput: at
                  }, null, 40, _s)) : h("", !0)
                ]),
                i.value.runtime.analyzer === "native-pi" ? (l(), r("div", ws, [
                  a[56] || (a[56] = e("label", { class: "emp-label-line" }, "思考强度", -1)),
                  ae(e("select", {
                    "onUpdate:modelValue": a[13] || (a[13] = (s) => i.value.runtime.piThinking = s)
                  }, [...a[55] || (a[55] = [
                    e("option", { value: "off" }, "关闭", -1),
                    e("option", { value: "low" }, "低", -1),
                    e("option", { value: "medium" }, "中", -1),
                    e("option", { value: "high" }, "高", -1)
                  ])], 512), [
                    [Ze, i.value.runtime.piThinking]
                  ])
                ])) : h("", !0)
              ], 2),
              i.value.source.kind === "workspace-organizer" ? (l(), r("p", $s, "整理专员采用「提案 preview + 右侧逐条点击生效」模式，不自动改动任何数据。")) : h("", !0),
              e("div", Fs, [
                e("div", Is, [
                  a[57] || (a[57] = e("label", null, "巡检间隔 (分)", -1)),
                  ae(e("input", {
                    "onUpdate:modelValue": a[14] || (a[14] = (s) => i.value.schedulePolicy.intervalMinutes = s),
                    type: "number",
                    min: "5",
                    max: "1440"
                  }, null, 512), [
                    [
                      pe,
                      i.value.schedulePolicy.intervalMinutes,
                      void 0,
                      { number: !0 }
                    ]
                  ])
                ]),
                e("div", Ss, [
                  e("label", null, u(i.value.source.kind === "workspace-organizer" ? "每日提案上限" : "每日上限 (条)"), 1),
                  ae(e("input", {
                    "onUpdate:modelValue": a[15] || (a[15] = (s) => i.value.schedulePolicy.dailyLimit = s),
                    type: "number",
                    min: "1",
                    max: "50"
                  }, null, 512), [
                    [
                      pe,
                      i.value.schedulePolicy.dailyLimit,
                      void 0,
                      { number: !0 }
                    ]
                  ])
                ]),
                i.value.source.kind !== "workspace-organizer" ? (l(), r("div", Cs, [
                  a[58] || (a[58] = e("label", null, "每次扫前 N 条", -1)),
                  ae(e("input", {
                    "onUpdate:modelValue": a[16] || (a[16] = (s) => i.value.schedulePolicy.maxFetchItems = s),
                    type: "number",
                    min: "1",
                    max: "40"
                  }, null, 512), [
                    [
                      pe,
                      i.value.schedulePolicy.maxFetchItems,
                      void 0,
                      { number: !0 }
                    ]
                  ])
                ])) : h("", !0)
              ]),
              e("label", xs, [
                ae(e("input", {
                  "onUpdate:modelValue": a[17] || (a[17] = (s) => i.value.enabled = s),
                  type: "checkbox"
                }, null, 512), [
                  [St, i.value.enabled]
                ]),
                e("span", null, u(i.value.source.kind === "workspace-organizer" ? "启用后台巡检（用配置的模型生成提案，审批后才修改）" : "启用后台自动巡检（每次仅温柔处理 1 条未读视频，不主动弹窗打扰）"), 1)
              ])
            ], 64)) : ee.value === "skills" ? (l(), r(j, { key: 1 }, [
              e("div", Ls, [
                e("div", Ms, [
                  e("label", null, "精读最低分阈值（≥ " + u(i.value.decisionGate.minScore.toFixed(2)) + "）", 1)
                ]),
                ae(e("input", {
                  "onUpdate:modelValue": a[18] || (a[18] = (s) => i.value.decisionGate.minScore = s),
                  type: "range",
                  min: "0",
                  max: "1",
                  step: "0.05"
                }, null, 512), [
                  [
                    pe,
                    i.value.decisionGate.minScore,
                    void 0,
                    { number: !0 }
                  ]
                ])
              ]),
              e("div", Es, [
                a[59] || (a[59] = e("label", null, "分类标签选项（逗号隔开，同时作为资料库文章分类）", -1)),
                ae(e("input", {
                  "onUpdate:modelValue": a[19] || (a[19] = (s) => W.value = s),
                  type: "text",
                  placeholder: "AI 与 Agent, 工程与效率, 行业洞察, 娱乐/低信息跳过"
                }, null, 512), [
                  [pe, W.value]
                ])
              ]),
              e("div", Ns, [
                a[60] || (a[60] = e("label", null, "命中后直接跳过的分类（逗号隔开）", -1)),
                ae(e("input", {
                  "onUpdate:modelValue": a[20] || (a[20] = (s) => y.value = s),
                  type: "text",
                  placeholder: "娱乐/低信息跳过"
                }, null, 512), [
                  [pe, y.value]
                ])
              ]),
              e("label", zs, [
                ae(e("input", {
                  "onUpdate:modelValue": a[21] || (a[21] = (s) => i.value.decisionGate.skipWithoutSubtitle = s),
                  type: "checkbox"
                }, null, 512), [
                  [St, i.value.decisionGate.skipWithoutSubtitle]
                ]),
                a[61] || (a[61] = e("span", null, "无字幕视频自动跳过（避免无根据编造内容，节省 Token）", -1))
              ]),
              e("label", Ps, [
                ae(e("input", {
                  "onUpdate:modelValue": a[22] || (a[22] = (s) => i.value.decisionGate.retryOnSkip = s),
                  type: "checkbox"
                }, null, 512), [
                  [St, i.value.decisionGate.retryOnSkip]
                ]),
                a[62] || (a[62] = e("span", null, "跳过的任务自动重来一轮（继续抓取下一条候选视频，默认打开）", -1))
              ]),
              e("div", As, [
                a[63] || (a[63] = e("label", null, "员工挂载 Skills 能力权限", -1)),
                e("div", Bs, [
                  (l(!0), r(j, null, X(fe(ho), (s) => (l(), r("label", {
                    key: s.id,
                    class: "emp-skill-item"
                  }, [
                    e("input", {
                      type: "checkbox",
                      checked: i.value.skills.includes(s.id),
                      onChange: (N) => ce(s.id)
                    }, null, 40, Rs),
                    e("div", null, [
                      e("strong", null, u(s.name), 1),
                      e("small", null, u(s.description), 1)
                    ])
                  ]))), 128))
                ])
              ]),
              e("div", Ts, [
                a[64] || (a[64] = e("label", null, "自定义 Skill 补充规则（随员工包导出分享）", -1)),
                ae(e("textarea", {
                  "onUpdate:modelValue": a[23] || (a[23] = (s) => i.value.customSkillInstructions = s),
                  rows: "3",
                  placeholder: "例如：如果视频提到 GitHub 开源项目，必须在总结末尾单独列出仓库要点。"
                }, null, 512), [
                  [pe, i.value.customSkillInstructions]
                ])
              ])
            ], 64)) : ee.value === "prompts" ? (l(), r(j, { key: 2 }, [
              e("div", Vs, [
                a[65] || (a[65] = e("label", null, "员工核心提示词 (System Prompt)", -1)),
                ae(e("textarea", {
                  "onUpdate:modelValue": a[24] || (a[24] = (s) => i.value.prompt.systemPrompt = s),
                  rows: "6"
                }, null, 512), [
                  [pe, i.value.prompt.systemPrompt]
                ])
              ]),
              e("div", Os, [
                a[66] || (a[66] = e("label", null, "沉淀笔记输出模板 (Markdown)", -1)),
                ae(e("textarea", {
                  "onUpdate:modelValue": a[25] || (a[25] = (s) => i.value.prompt.reportTemplate = s),
                  rows: "6",
                  class: "mono"
                }, null, 512), [
                  [pe, i.value.prompt.reportTemplate]
                ])
              ])
            ], 64)) : (l(), r(j, { key: 3 }, [
              e("div", Us, [
                i.value.source.kind === "workspace-organizer" ? (l(), r("span", qs, "记录包含审批与撤销凭据；清空或被历史上限淘汰后无法从此处撤销。")) : (l(), r("span", js, "仅展示最近执行轨迹，已分析/跳过的 BV 号不会重复处理。")),
                Te(i.value.id).length ? (l(), r("button", {
                  key: 2,
                  type: "button",
                  class: "emp-link-btn",
                  onClick: a[26] || (a[26] = (s) => De(i.value.id))
                }, " 清空记录 ")) : h("", !0)
              ]),
              Te(i.value.id).length ? (l(), r("div", Gs, [
                (l(!0), r(j, null, X(Te(i.value.id), (s) => (l(), r("article", {
                  key: s.id,
                  class: "emp-run-card"
                }, [
                  e("div", Ks, [
                    e("span", {
                      class: R(["emp-run-badge", s.status])
                    }, u(be(s.status, s.kind)), 3),
                    e("span", Ws, u(s.category) + " · " + u(Math.round(s.score * 100)) + "分", 1),
                    e("span", Hs, u(Pe(s.createdAt)), 1)
                  ]),
                  e("div", {
                    class: "emp-run-title",
                    title: s.title
                  }, u(s.title), 9, Js),
                  e("p", Ys, u(s.reason), 1),
                  s.toolTrace?.length ? (l(), r("div", Qs, [
                    (l(!0), r(j, null, X(s.toolTrace, (N, J) => (l(), r("span", {
                      key: J,
                      class: R(["emp-trace-pill", { fail: !N.ok }])
                    }, u(N.summary), 3))), 128))
                  ])) : h("", !0),
                  e("div", Xs, [
                    e("div", Zs, [
                      s.kind === "organizer" || s.peekFrames?.length ? (l(), r("button", {
                        key: 0,
                        type: "button",
                        class: "emp-link-btn",
                        onClick: (N) => ne(s, i.value.name)
                      }, u(s.kind === "organizer" ? "👀 预览与逐条审批" : "▶ 回放窥屏"), 9, ei)) : h("", !0),
                      s.url ? (l(), r("a", {
                        key: 1,
                        href: s.url,
                        target: "_blank",
                        rel: "noreferrer"
                      }, "原视频 ↗", 8, ti)) : h("", !0),
                      s.articleId ? (l(), r("button", {
                        key: 2,
                        type: "button",
                        class: "emp-link-btn",
                        onClick: a[27] || (a[27] = (N) => F("openLibrary"))
                      }, "去资料库看笔记 →")) : h("", !0)
                    ])
                  ])
                ]))), 128))
              ])) : (l(), r("div", Ds, u(i.value.source.kind === "workspace-organizer" ? "还没有整理提案。点击卡片上的「生成提案」或「预览审批」即可开始。" : "还没有运行流水。你可以点击卡片上的「试跑 1 条」立刻体验，或开启巡检开关。"), 1))
            ], 64))
          ]),
          e("footer", oi, [
            e("button", {
              type: "button",
              class: "emp-pill-btn danger-text",
              onClick: a[28] || (a[28] = (s) => it(i.value))
            }, "删除"),
            e("div", ai, [
              e("button", {
                type: "button",
                class: "emp-pill-btn subtle",
                onClick: a[29] || (a[29] = (s) => _e(i.value))
              }, "导出分享"),
              e("button", {
                type: "button",
                class: "emp-pill-btn primary",
                disabled: O.value,
                onClick: rt
              }, u(O.value ? "保存中…" : "保存配置"), 9, ni)
            ])
          ])
        ])) : h("", !0)
      ]),
      w.value.open ? (l(), et(xa, {
        key: 0,
        mode: w.value.mode,
        "employee-id": w.value.employeeId,
        "employee-name": w.value.employeeName,
        "replay-frames": w.value.replayFrames,
        running: !!_.value,
        "backend-stale": Y.value,
        onClose: a[30] || (a[30] = (s) => w.value.open = !1),
        onRunNow: a[31] || (a[31] = (s) => {
          const N = $.value.find((J) => J.id === s);
          N && Je(N);
        }),
        onReloadExtension: Ve
      }, null, 8, ["mode", "employee-id", "employee-name", "replay-frames", "running", "backend-stale"])) : h("", !0),
      M.value.open ? (l(), et(Rl, {
        key: 1,
        "employee-id": M.value.employeeId,
        "employee-name": M.value.employeeName,
        "latest-run": te.value,
        running: _.value === M.value.employeeId,
        "generation-error": b.value,
        "backend-stale": Y.value,
        onClose: a[32] || (a[32] = (s) => M.value.open = !1),
        onRunNow: a[33] || (a[33] = (s) => {
          const N = $.value.find((J) => J.id === s);
          N && Je(N);
        }),
        onUpdated: a[34] || (a[34] = (s) => {
          de();
        }),
        onReloadExtension: Ve
      }, null, 8, ["employee-id", "employee-name", "latest-run", "running", "generation-error", "backend-stale"])) : h("", !0),
      Z.value.open ? (l(), et(gr, {
        key: 2,
        "employee-id": Z.value.employeeId,
        "employee-name": Z.value.employeeName,
        "recent-runs": A.value,
        onClose: a[35] || (a[35] = (s) => Z.value.open = !1),
        onUpdated: a[36] || (a[36] = (s) => {
          de();
        })
      }, null, 8, ["employee-id", "employee-name", "recent-runs"])) : h("", !0)
    ]));
  }
}), fi = /* @__PURE__ */ ht(li, [["__scopeId", "data-v-577bd111"]]);
export {
  fi as default
};
