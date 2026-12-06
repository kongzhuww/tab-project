import { h as T, r as L, a as oe, w as B, b as te } from "./storage-repo-CeKQXDMh.js";
import { p as re, P as se, A as ie } from "./revision-guard-5IS-EcTI.js";
import { s as M } from "./byok.service-CHrbFSQM.js";
import { B as U } from "./main-DqqsUm3Z.js";
const W = 2;
class h extends Error {
}
const ae = /* @__PURE__ */ new Set([
  "showWeather",
  "showSites",
  "showHomeNews",
  "showHomePlayer",
  "showQuickSearchWallpaper",
  "showBili",
  "showTodo",
  "showLeftNavigation",
  "showNavBall",
  "showBookmarkPanel",
  "showBookmarkFoldersTop",
  "showStartupAnimation",
  "singleNewTab",
  "enableQuickSearch",
  "autoOpenSideDrawerOnAiNav",
  "showHomeMusicVisualizer",
  "experimentalHome"
]), ne = /* @__PURE__ */ new Set([
  "bottomOrder",
  "searchIgnoredBookmarkFolders",
  "biliFollowingGroupsV1",
  "biliSubCustomChannelsV1",
  "biliRadioSeriesV1",
  "gh_my_repo_groups_v2",
  "heroBackgroundHistory",
  "logicweaver_prompt_backpack_v1",
  "logicweaver_prompt_backpack_categories_v1",
  "logicweaver_saved_articles_v1",
  "logicweaver_saved_article_categories_v1",
  "lw-rss-channels-v1",
  "digitalEmployeesV1"
]), ce = /* @__PURE__ */ new Set([
  "customShortcuts",
  "bookmarkFolderSizesV1",
  "byokProviderPrefsV1",
  "foTree",
  "ghRepoRemarksV1",
  "ghLocalStarGroupsV1",
  "googleCalendarSessionTokenV1",
  "gh_my_repo_groups_map_v2",
  "msFavoriteSongs"
]);
function b(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) return !1;
  const t = Object.getPrototypeOf(e);
  return t === Object.prototype || t === null;
}
function le(e) {
  return /(?:token|password|passwd|secret|cookie|apikey|authorization|credentials?|signature|privatekey|secretkey|sessionid|jwt|bearer)$/.test(e.toLowerCase().replace(/[^a-z0-9]/g, ""));
}
function pe(e) {
  if (/^(?:https?|wss?):\/\//i.test(e.trim()))
    try {
      new URL(e.trim());
    } catch {
      throw new h("备份包含无效链接，请先修正；没有删除或截断数据");
    }
}
function P(e, t = 0) {
  if (t > 40) throw new h("备份数据嵌套过深或存在循环引用");
  if (typeof e == "string") {
    pe(e);
    return;
  }
  if (!(e === null || typeof e == "boolean") && !(typeof e == "number" && Number.isFinite(e))) {
    if (Array.isArray(e)) {
      e.forEach((o) => P(o, t + 1));
      return;
    }
    if (b(e)) {
      for (const [o, s] of Object.entries(e)) {
        if (["__proto__", "prototype", "constructor"].includes(o))
          throw new h("备份包含不安全的对象字段");
        P(s, t + 1);
      }
      return;
    }
    throw new h("备份包含无法完整保存为 JSON 的数据");
  }
}
function fe(e, t) {
  const o = (s) => {
    throw new h(`配置项 ${e} 格式无效${s ? ` (${s})` : ""}，操作已取消`);
  };
  if (e === "heroBackground" ? typeof t != "string" && !b(t) && o("非字符串或对象") : ae.has(e) ? typeof t != "boolean" && o("非布尔值") : ne.has(e) ? Array.isArray(t) || o("非数组") : ce.has(e) ? b(t) || o("非对象") : typeof t != "string" && typeof t != "number" && typeof t != "boolean" && o("非基本类型"), e === "customShortcuts" && b(t) && !Object.values(t).every((s) => typeof s == "string" || typeof s == "number" || typeof s == "boolean") && o("字典属性值非基本类型"), e === "bookmarkFolderSizesV1" && b(t) && !Object.values(t).every((s) => s === "large" || s === "small") && o("文件夹尺寸值必须为 large 或 small"), e === "byokProviderPrefsV1" && b(t)) {
    for (const s of Object.keys(t))
      if (le(s)) throw new h("AI 模型偏好配置中不允许包含密钥字段，操作已取消");
    t.presetId !== void 0 && typeof t.presetId != "string" && o("presetId 非字符串"), t.label !== void 0 && typeof t.label != "string" && o("label 非字符串"), t.baseUrl !== void 0 && typeof t.baseUrl != "string" && o("baseUrl 非字符串"), t.model !== void 0 && typeof t.model != "string" && o("model 非字符串"), t.models !== void 0 && (!Array.isArray(t.models) || !t.models.every((s) => typeof s == "string")) && o("models 必须为字符串数组");
  }
  P(t);
}
function J(e, t) {
  if (!b(e)) throw new h("备份配置必须是对象，操作已取消");
  const o = {};
  for (const r of t)
    if (!(!Object.hasOwn(e, r) || e[r] === void 0 || e[r] === null))
      try {
        P(e[r]);
        const a = JSON.parse(JSON.stringify(e[r]));
        fe(r, a), o[r] = a;
      } catch (a) {
        if (["logicweaver_prompt_backpack_v1", "logicweaver_prompt_backpack_categories_v1", "logicweaver_saved_articles_v1", "logicweaver_saved_article_categories_v1", "lw-rss-channels-v1", "msFavoriteSongs", "digitalEmployeesV1"].includes(r))
          throw new h(`收藏或背包数据 ${r} 格式无效；未生成不完整的备份`);
        console.warn(`[SyncPayload] 跳过格式不匹配的配置项 "${r}":`, a);
      }
  const s = JSON.stringify(o);
  return {
    sanitized: JSON.parse(s),
    count: Object.keys(o).length,
    byteLength: new TextEncoder().encode(s).length
  };
}
function Q(e, t, o = {}) {
  if (typeof e == "string")
    try {
      e = JSON.parse(e);
    } catch {
    }
  if (!b(e)) throw new h("云端备份格式无效，未写入本地数据");
  if (Object.hasOwn(e, "formatVersion") && e.formatVersion !== 1 && e.formatVersion !== W)
    throw new h("不支持此备份版本，请先更新插件；未写入本地数据");
  if (e.credentialsIncluded === !0 && !o.allowCredentials)
    throw new h("备份中包含凭据信息，拒绝恢复到普通配置；未写入本地数据");
  const s = Object.hasOwn(e, "settings") && b(e.settings) ? e.settings : e, r = J(s, t);
  if (!r.count) throw new h("云端备份中未包含有效的设置数据");
  return {
    ...r,
    clientDevice: ["Windows", "macOS", "PC"].includes(String(e.clientDevice)) ? String(e.clientDevice) : "其他设备"
  };
}
const G = "lw_device_identity_v1";
function q() {
  if (typeof navigator > "u") return "Unknown";
  const e = navigator.userAgent;
  return /Macintosh|Mac OS X/i.test(e) ? "macOS" : /Windows/i.test(e) ? "Windows" : /Linux/i.test(e) ? "Linux" : "Unknown";
}
function ge(e) {
  const t = Math.random().toString(36).substring(2, 6).toUpperCase();
  return e === "macOS" ? `MacBook · ${t}` : e === "Windows" ? `Windows PC · ${t}` : e === "Linux" ? `Linux · ${t}` : `Device · ${t}`;
}
async function de() {
  const e = q();
  if (T())
    try {
      const r = (await L([G]))[G];
      if (r?.deviceId && r?.deviceName) return r;
    } catch {
    }
  const t = oe(G);
  if (t && typeof t == "object" && t.deviceId && t.deviceName)
    return t;
  const o = {
    deviceId: `dev_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    deviceName: ge(e),
    os: e
  };
  return await ye(o), o;
}
async function ye(e) {
  const t = {
    deviceId: e.deviceId || `dev_${Date.now()}`,
    deviceName: (e.deviceName || "").trim() || "我的设备",
    os: e.os || q()
  };
  if (T())
    try {
      await B({ [G]: t });
    } catch {
    }
  te(G, t);
}
const Ne = [
  ["ghUser", "ghToken"],
  ["todoistToken", "todoistActiveProjectIdV1"],
  ["googleCalendarSessionTokenV1"]
], C = /* @__PURE__ */ new Set([
  "ghToken",
  "todoistToken",
  "googleCalendarSessionTokenV1"
]), X = [
  "displaySize",
  "city",
  "showWeather",
  "showSites",
  "showHomeNews",
  "showHomePlayer",
  "showQuickSearchWallpaper",
  "showBili",
  "showTodo",
  "showLeftNavigation",
  "showNavBall",
  "showBookmarkPanel",
  "showBookmarkFoldersTop",
  "showStartupAnimation",
  "startupAnimationStyle",
  "singleNewTab",
  "enableQuickSearch",
  "autoOpenSideDrawerOnAiNav",
  "showHomeMusicVisualizer",
  "sitesTransparency",
  "weatherTransparency",
  "newsTransparency",
  "playerTransparency",
  "dockPosition",
  "theme",
  "homeSkin",
  "experimentalHome",
  "bottomOrder",
  "windowFocusColor"
], z = [
  {
    id: "launcher",
    label: "快捷导航与书签设置",
    description: "自定义快捷键、书签搜索排除目录与大文件夹布局",
    keys: [
      "customShortcuts",
      "searchIgnoredBookmarkFolders",
      "bookmarkFolderSizesV1"
    ],
    sensitive: !1
  },
  {
    id: "ai",
    label: "AI 工作区配置",
    description: "自定义 AI 接口地址、预设与模型偏好（不含 API Key）",
    keys: [
      "byokProviderPrefsV1"
    ],
    sensitive: !1
  },
  {
    id: "backpack",
    label: "AI 资料库（提示词与文章）",
    description: "提示词背包、收藏文章及各自自定义分类",
    keys: [
      "logicweaver_prompt_backpack_v1",
      "logicweaver_prompt_backpack_categories_v1",
      "logicweaver_saved_articles_v1",
      "logicweaver_saved_article_categories_v1"
    ],
    sensitive: !1
  },
  {
    id: "github",
    label: "GitHub 工作区",
    description: "Star 仓库本地分组、仓库备注与我的仓库分组",
    keys: [
      "ghRepoRemarksV1",
      "ghLocalStarGroupsV1",
      "gh_my_repo_groups_v2",
      "gh_my_repo_groups_map_v2"
    ],
    sensitive: !1
  },
  {
    id: "bilibili",
    label: "B 站工作台与电台",
    description: "收藏夹目录树、关注分组、自定义订阅频道与电台系列",
    keys: [
      "foTree",
      "biliFollowingGroupsV1",
      "biliSubCustomChannelsV1",
      "biliRadioSeriesV1"
    ],
    sensitive: !1
  },
  {
    id: "rss",
    label: "RSS 订阅频道",
    description: "自定义 RSS / Atom 订阅列表与当前选中频道",
    keys: [
      "lw-rss-channels-v1",
      "lw-rss-selected-v1"
    ],
    sensitive: !1
  },
  {
    id: "employees",
    label: "数字员工",
    description: "数字员工配置（新设备恢复默认暂停）",
    keys: ["digitalEmployeesV1"],
    sensitive: !1
  },
  {
    id: "appearance",
    label: "界面外观与基础设置",
    description: "主题、壁纸、头像、卡片开关、透明度与播放器收藏",
    keys: [
      ...X,
      "heroBackground",
      "heroBackgroundHistory",
      "customNewtabAvatar",
      "customAvatar",
      "msFavoriteSongs"
    ],
    sensitive: !1
  },
  {
    id: "credentials",
    label: "账号连接与凭据（敏感）",
    description: "GitHub、Todoist 与 Google 日历连接配置（含明文 Token）",
    keys: [
      "ghUser",
      "ghToken",
      "todoistToken",
      "todoistActiveProjectIdV1",
      "googleCalendarSessionTokenV1"
    ],
    sensitive: !0
  }
], ue = Object.fromEntries(
  z.map((e) => [e.id, e])
), Ee = z.filter((e) => !e.sensitive).map((e) => e.id);
function x(e) {
  const t = /* @__PURE__ */ new Set(), o = [];
  for (const s of e) {
    const r = ue[s];
    if (r)
      for (const a of r.keys)
        t.has(a) || (t.add(a), o.push(a));
  }
  return o;
}
const Z = {
  enableQuickSearch: "极速搜索",
  theme: "界面主题",
  windowFocusColor: "窗口聚焦颜色",
  homeSkin: "主页皮肤",
  experimentalHome: "实验性主页",
  bottomOrder: "主页底部布局顺序",
  showWeather: "天气挂件",
  showSites: "书签看板",
  showHomeNews: "AI HOT 资讯",
  showHomePlayer: "音乐播放器",
  showBili: "B站卡片",
  showTodo: "待办卡片",
  showBookmarkPanel: "书签栏",
  singleNewTab: "极速搜索（旧设置）",
  autoOpenSideDrawerOnAiNav: "AI 跳转自动展开侧栏",
  city: "天气城市"
};
function D(e, t = 0) {
  if (t > 64 || e === null || typeof e != "object") return JSON.stringify(e) ?? "null";
  if (Array.isArray(e)) return `[${e.map((s) => D(s, t + 1)).join(",")}]`;
  const o = e;
  return `{${Object.keys(o).sort().filter((s) => o[s] !== void 0).map((s) => `${JSON.stringify(s)}:${D(o[s], t + 1)}`).join(",")}}`;
}
const $ = (e) => {
  if (!e || typeof e != "object") return [];
  const t = /* @__PURE__ */ new Set();
  for (const [o, s] of Object.entries(e))
    if (o.startsWith("ghLocalStarGroupsV1:") && s && typeof s == "object") {
      const r = s.groups;
      Array.isArray(r) && r.forEach((a) => {
        a?.name && t.add(a.name);
      });
    }
  return Array.from(t);
};
function me(e, t) {
  const o = [];
  if (!t) return o;
  const s = e || {}, r = new Set($(s.ghLocalStarGroupsV1)), a = new Set($(t.ghLocalStarGroupsV1)), l = Array.from(a).filter((y) => !r.has(y)), f = Array.from(r).filter((y) => !a.has(y));
  l.length > 0 && o.push({
    category: "star-groups",
    categoryLabel: "GitHub 收藏",
    action: "added",
    badge: { text: `+${l.length}`, type: "plus" },
    text: `新建了本地分组: ${l.join("、")}`
  }), f.length > 0 && o.push({
    category: "star-groups",
    categoryLabel: "GitHub 收藏",
    action: "removed",
    badge: { text: `-${f.length}`, type: "minus" },
    text: `移除了本地分组: ${f.join("、")}`
  });
  const g = Array.isArray(s.gh_my_repo_groups_v2) ? s.gh_my_repo_groups_v2 : [], c = Array.isArray(t.gh_my_repo_groups_v2) ? t.gh_my_repo_groups_v2 : [], n = c.filter((y) => !g.includes(y)), i = g.filter((y) => !c.includes(y));
  n.length > 0 && o.push({
    category: "my-repos",
    categoryLabel: "个人仓库",
    action: "added",
    badge: { text: `+${n.length}`, type: "plus" },
    text: `新建了个人仓库分组: ${n.join("、")}`
  }), i.length > 0 && o.push({
    category: "my-repos",
    categoryLabel: "个人仓库",
    action: "removed",
    badge: { text: `-${i.length}`, type: "minus" },
    text: `移除了个人仓库分组: ${i.join("、")}`
  });
  const p = {
    ...Z,
    ghUser: "GitHub 账号",
    todoistToken: "Todoist 授权"
  }, u = [];
  for (const [y, d] of Object.entries(p))
    t[y] !== void 0 && s[y] !== void 0 && JSON.stringify(t[y]) !== JSON.stringify(s[y]) && u.push(d);
  if (u.length > 0 && o.push({
    category: "settings",
    categoryLabel: "系统设置",
    action: "modified",
    badge: { text: `±${u.length}`, type: "diff" },
    text: `修改了配置项: ${u.join("、")}`
  }), o.length === 0) {
    const y = [], d = a.size, w = r.size;
    (d > 0 || w > 0) && y.push(`Star 分组 ${d} 个（原 ${w} 个）`), (c.length > 0 || g.length > 0) && y.push(`个人仓库分组 ${c.length} 个（原 ${g.length} 个）`);
    const S = y.length ? `数据概览: ${y.join("，")}` : "两端主要数据结构与配置已对齐";
    o.push({
      category: "other",
      categoryLabel: "对比概览",
      action: "modified",
      text: S
    });
  }
  return o;
}
function Le(e, t) {
  const o = [], s = e || {}, r = t || {}, a = new Set($(s.ghLocalStarGroupsV1)), l = new Set($(r.ghLocalStarGroupsV1)), f = Array.from(l).filter((d) => !a.has(d)), g = Array.from(a).filter((d) => !l.has(d));
  f.length > 0 && o.push({
    category: "star-groups",
    categoryLabel: "GitHub 收藏",
    action: "added",
    badge: { text: `+${f.length} (云端可拉取)`, type: "plus" },
    text: `云端有新分组: ${f.join("、")}`
  }), g.length > 0 && o.push({
    category: "star-groups",
    categoryLabel: "GitHub 收藏",
    action: "modified",
    badge: { text: `待上传 ${g.length} 项`, type: "minus" },
    text: `本地新加分组 (尚未同步云端): ${g.join("、")}`
  });
  const c = Array.isArray(s.gh_my_repo_groups_v2) ? s.gh_my_repo_groups_v2 : [], n = Array.isArray(r.gh_my_repo_groups_v2) ? r.gh_my_repo_groups_v2 : [], i = n.filter((d) => !c.includes(d)), p = c.filter((d) => !n.includes(d));
  i.length > 0 && o.push({
    category: "my-repos",
    categoryLabel: "个人仓库",
    action: "added",
    badge: { text: `+${i.length} (云端可拉取)`, type: "plus" },
    text: `云端有新仓库分组: ${i.join("、")}`
  }), p.length > 0 && o.push({
    category: "my-repos",
    categoryLabel: "个人仓库",
    action: "modified",
    badge: { text: `待上传 ${p.length} 项`, type: "minus" },
    text: `本地新加仓库分组 (尚未同步云端): ${p.join("、")}`
  });
  const u = [];
  for (const [d, w] of Object.entries(Z))
    s[d] !== void 0 && r[d] !== void 0 && JSON.stringify(s[d]) !== JSON.stringify(r[d]) && u.push(`${w} (本地: ${JSON.stringify(s[d])} / 云端: ${JSON.stringify(r[d])})`);
  u.length > 0 && o.push({
    category: "settings",
    categoryLabel: "系统设置",
    action: "modified",
    badge: { text: `±${u.length}`, type: "diff" },
    text: `存在差异的配置项: ${u.join("；")}`
  });
  const y = (d, w, S) => {
    const O = Array.isArray(s[d]) ? s[d] : [], V = Array.isArray(r[d]) ? r[d] : [];
    if (JSON.stringify(O) === JSON.stringify(V)) return;
    const j = (_, v) => _ && typeof _ == "object" && _.id != null ? String(_.id) : `#${v}:${JSON.stringify(_)}`, m = new Map(O.map((_, v) => [j(_, v), JSON.stringify(_)])), N = new Map(V.map((_, v) => [j(_, v), JSON.stringify(_)]));
    let k = 0, E = 0, R = 0;
    for (const [_, v] of N)
      m.has(_) ? m.get(_) !== v && R++ : k++;
    for (const _ of m.keys())
      N.has(_) || E++;
    const A = [];
    k && A.push(`仅云端 ${k} ${S}`), E && A.push(`仅本地 ${E} ${S}`), R && A.push(`内容差异 ${R} ${S}`), A.length || A.push("排序或格式存在差异"), o.push({
      category: "backpack",
      categoryLabel: w,
      action: "modified",
      badge: { text: `本地 ${O.length} / 云端 ${V.length}`, type: "diff" },
      text: `${w}不一致（${A.join("，")}）`
    });
  };
  if (y("logicweaver_prompt_backpack_v1", "提示词背包", "条"), y("logicweaver_saved_articles_v1", "收藏文章", "篇"), o.length === 0) {
    const d = l.size;
    o.push({
      category: "other",
      categoryLabel: "对比结果",
      action: "modified",
      text: `本地与云端数据完全一致（Star 分组 ${d} 个）`
    });
  }
  return o;
}
function he(e, t) {
  const o = e && typeof e == "object" ? e : {}, s = t && typeof t == "object" ? t : {}, r = { ...o, ...s };
  for (const a of ["logicweaver_prompt_backpack_v1", "logicweaver_prompt_backpack_categories_v1", "logicweaver_saved_articles_v1", "logicweaver_saved_article_categories_v1"])
    if (o[a] !== void 0 && s[a] !== void 0 && JSON.stringify(o[a]) !== JSON.stringify(s[a]))
      throw new Error("本机和云端背包内容不同；为避免覆盖或恢复已删除内容，未合并。请先分别导出备份。");
  for (const a of ["lw-rss-channels-v1", "msFavoriteSongs", "digitalEmployeesV1"])
    if (o[a] !== void 0 && s[a] !== void 0 && JSON.stringify(o[a]) !== JSON.stringify(s[a]))
      throw new Error("本机和云端的 RSS 订阅、音乐收藏或数字员工不同，请先选择要保留的数据。");
  for (const a of [
    "youtubeFavoritesV1",
    "youtubeFavGroupsV1",
    "showYouTube",
    "quickLinks",
    "launcherPages",
    "launcherFolders",
    "launcherPageLabels",
    "quickLinkGroupSizes",
    "launcherFolderPositionV1",
    "launcherActivePage",
    "quickLinksReady",
    "launcherGroups",
    "defaultSitesView",
    "wereadSortIds",
    "foGroups",
    "foCollapsedGroupsV1",
    "lw_webdav_config"
  ])
    delete r[a];
  if (o.ghLocalStarGroupsV1 || s.ghLocalStarGroupsV1) {
    const a = typeof o.ghLocalStarGroupsV1 == "object" && o.ghLocalStarGroupsV1 && !Array.isArray(o.ghLocalStarGroupsV1) ? o.ghLocalStarGroupsV1 : {}, l = typeof s.ghLocalStarGroupsV1 == "object" && s.ghLocalStarGroupsV1 && !Array.isArray(s.ghLocalStarGroupsV1) ? s.ghLocalStarGroupsV1 : {}, f = { ...a, ...l }, g = /* @__PURE__ */ new Set([...Object.keys(a), ...Object.keys(l)]);
    for (const c of g) {
      const n = a[c], i = l[c];
      if (n && i && typeof n == "object" && typeof i == "object") {
        const p = /* @__PURE__ */ new Map(), u = Array.isArray(n.groups) ? n.groups : [], y = Array.isArray(i.groups) ? i.groups : [];
        u.forEach((m) => {
          m?.id && p.set(m.id, { ...m });
        }), y.forEach((m) => {
          m?.id && (p.has(m.id) ? p.set(m.id, { ...p.get(m.id), ...m }) : p.set(m.id, { ...m }));
        });
        const d = n.memberships && typeof n.memberships == "object" && !Array.isArray(n.memberships) ? n.memberships : {}, w = i.memberships && typeof i.memberships == "object" && !Array.isArray(i.memberships) ? i.memberships : {}, S = { ...d };
        for (const [m, N] of Object.entries(w)) {
          const k = Array.isArray(S[m]) ? S[m] : [], E = Array.isArray(N) ? N : [];
          k.length > 0 ? S[m] = k : S[m] = E;
        }
        const O = Array.isArray(n.sections) ? n.sections : [], V = Array.isArray(i.sections) ? i.sections : [], j = Array.from(/* @__PURE__ */ new Set([...O, ...V]));
        f[c] = {
          version: 1,
          owner: n.owner || i.owner,
          groups: Array.from(p.values()),
          memberships: S,
          sections: j.length ? j : ["默认"],
          activeSection: i.activeSection || n.activeSection || "默认"
        };
      }
    }
    r.ghLocalStarGroupsV1 = f;
  }
  if (o.gh_my_repo_groups_v2 || s.gh_my_repo_groups_v2) {
    const a = Array.isArray(o.gh_my_repo_groups_v2) ? o.gh_my_repo_groups_v2 : [], l = Array.isArray(s.gh_my_repo_groups_v2) ? s.gh_my_repo_groups_v2 : [];
    r.gh_my_repo_groups_v2 = Array.from(/* @__PURE__ */ new Set([...a, ...l]));
  }
  if (o.gh_my_repo_groups_map_v2 || s.gh_my_repo_groups_map_v2) {
    const a = typeof o.gh_my_repo_groups_map_v2 == "object" && o.gh_my_repo_groups_map_v2 && !Array.isArray(o.gh_my_repo_groups_map_v2) ? o.gh_my_repo_groups_map_v2 : {}, l = typeof s.gh_my_repo_groups_map_v2 == "object" && s.gh_my_repo_groups_map_v2 && !Array.isArray(s.gh_my_repo_groups_map_v2) ? s.gh_my_repo_groups_map_v2 : {}, f = { ...a };
    for (const [g, c] of Object.entries(l)) {
      const n = Array.isArray(f[g]) ? f[g] : [], i = Array.isArray(c) ? c : [];
      f[g] = Array.from(/* @__PURE__ */ new Set([...n, ...i]));
    }
    r.gh_my_repo_groups_map_v2 = f;
  }
  if (o.bookmarkFolderSizesV1 || s.bookmarkFolderSizesV1) {
    const a = typeof o.bookmarkFolderSizesV1 == "object" && o.bookmarkFolderSizesV1 && !Array.isArray(o.bookmarkFolderSizesV1) ? o.bookmarkFolderSizesV1 : {}, l = typeof s.bookmarkFolderSizesV1 == "object" && s.bookmarkFolderSizesV1 && !Array.isArray(s.bookmarkFolderSizesV1) ? s.bookmarkFolderSizesV1 : {}, f = {};
    for (const g of [a, l])
      for (const [c, n] of Object.entries(g))
        c && (n === "large" || n === "small") && (f[c] = n);
    r.bookmarkFolderSizesV1 = f;
  }
  return r;
}
function F(e) {
  if (!Array.isArray(e) || e.some((t) => !b(t) || typeof t.id != "string"))
    throw new h("数字员工配置格式无效，未生成不完整的备份");
  return e.map((t) => {
    const { lastRunAt: o, nextEligibleAt: s, lastError: r, ...a } = t;
    return { ...a, enabled: !1 };
  });
}
function _e(e, t) {
  const o = F(e), s = new Map((Array.isArray(t) ? t : []).filter(b).map((r) => [r.id, r]));
  return o.map((r) => {
    const a = s.get(r.id);
    if (!a) return r;
    const l = { ...r, enabled: a.enabled === !0 };
    for (const f of ["lastRunAt", "nextEligibleAt", "lastError"])
      Object.hasOwn(a, f) && (l[f] = a[f]);
    return l;
  });
}
const Se = "customShortcuts", be = "searchIgnoredBookmarkFolders", we = "customNewtabAvatar", ve = "customAvatar", I = [
  ...X,
  Se,
  be,
  U,
  "byokProviderPrefsV1",
  "foTree",
  "biliFollowingGroupsV1",
  "biliSubCustomChannelsV1",
  "biliRadioSeriesV1",
  "ghRepoRemarksV1",
  "ghLocalStarGroupsV1",
  "gh_my_repo_groups_v2",
  "gh_my_repo_groups_map_v2",
  "ghUser",
  "ghToken",
  "todoistToken",
  "todoistActiveProjectIdV1",
  "googleCalendarSessionTokenV1",
  "heroBackground",
  "heroBackgroundHistory",
  "lw-rss-channels-v1",
  "lw-rss-selected-v1",
  "msFavoriteSongs",
  "digitalEmployeesV1",
  "logicweaver_prompt_backpack_v1",
  "logicweaver_prompt_backpack_categories_v1",
  "logicweaver_saved_articles_v1",
  "logicweaver_saved_article_categories_v1",
  we,
  ve
];
function ke(e) {
  return J(e, I);
}
const K = [
  "logicweaver_prompt_backpack_v1",
  "logicweaver_prompt_backpack_categories_v1",
  "logicweaver_saved_articles_v1",
  "logicweaver_saved_article_categories_v1"
];
async function ee() {
  if (T()) {
    const t = await L(null), o = {};
    for (const r of I)
      t[r] !== void 0 && (o[r] = t[r]);
    const s = Object.keys(t).filter((r) => r.startsWith("ghLocalStarGroupsV1:"));
    if (s.length) {
      const r = {};
      for (const a of s) r[a] = t[a];
      o.ghLocalStarGroupsV1 = r;
    }
    if (o.digitalEmployeesV1 !== void 0 && (o.digitalEmployeesV1 = F(o.digitalEmployeesV1)), o.byokProviderPrefsV1 === void 0) {
      const r = t.byokConfigV1?.openaiCompat;
      if (r) {
        const a = M(r);
        a && (o.byokProviderPrefsV1 = a);
      }
    }
    if (o.byokProviderPrefsV1 !== void 0) {
      const r = M(o.byokProviderPrefsV1);
      r ? o.byokProviderPrefsV1 = r : delete o.byokProviderPrefsV1;
    }
    if (typeof localStorage < "u") {
      const r = ["ghUser", "ghToken", "todoistToken", "googleCalendarSessionTokenV1", "biliRadioSeriesV1", "gh_my_repo_groups_v2", "gh_my_repo_groups_map_v2", ...K];
      for (const l of r)
        if (o[l] === void 0) {
          const f = localStorage.getItem(l) ?? (l === "biliRadioSeriesV1" ? localStorage.getItem("lw_backup_bili_radio_series") : null);
          if (f !== null)
            try {
              o[l] = JSON.parse(f);
            } catch {
              o[l] = f;
            }
        }
      const a = Object.keys(localStorage).filter((l) => l.startsWith("ghLocalStarGroupsV1:"));
      if (a.length && !o.ghLocalStarGroupsV1) {
        const l = {};
        for (const f of a) {
          const g = localStorage.getItem(f);
          if (g)
            try {
              l[f] = JSON.parse(g);
            } catch {
              l[f] = g;
            }
        }
        Object.keys(l).length && (o.ghLocalStarGroupsV1 = l);
      }
      for (const l of ["lw-rss-channels-v1", "lw-rss-selected-v1"]) {
        const f = localStorage.getItem(l);
        if (f === null) {
          delete o[l];
          continue;
        }
        if (l === "lw-rss-selected-v1") o[l] = f;
        else
          try {
            o[l] = JSON.parse(f);
          } catch {
            throw new h("RSS 订阅数据格式无效，未生成备份");
          }
      }
    }
    return o;
  }
  if (typeof localStorage > "u") throw new Error("本地存储不可用");
  const e = {};
  for (const t of I) {
    const o = localStorage.getItem(t);
    if (o !== null)
      try {
        e[t] = JSON.parse(o);
      } catch {
        e[t] = o;
      }
  }
  return e.digitalEmployeesV1 !== void 0 && (e.digitalEmployeesV1 = F(e.digitalEmployeesV1)), e;
}
async function Ge(e, t = {}) {
  const o = t.modules?.length ? x(t.modules) : I, s = Q(e, o, t);
  let r = { ...s.sanitized };
  if (t.merge) {
    const c = await ee(), n = he(c, r);
    r = Object.fromEntries(
      Object.keys(r).filter((i) => Object.hasOwn(n, i)).map((i) => [i, n[i]])
    );
  }
  const a = K.slice(0, 2).some((c) => Object.hasOwn(r, c)), l = K.slice(2).some((c) => Object.hasOwn(r, c)), f = [a && se, l && ie].filter((c) => !!c), g = f.map((c) => `tab-project:backpack:${c}`);
  if (T()) {
    const c = async () => {
      t.beforeCommit && await t.beforeCommit();
      const n = { ...r };
      if (Object.hasOwn(r, "digitalEmployeesV1")) {
        const i = await L("digitalEmployeesV1");
        n.digitalEmployeesV1 = _e(r.digitalEmployeesV1, i.digitalEmployeesV1), n.digitalEmployeeOrganizerSeededV1 = !0;
      }
      if (Object.hasOwn(r, "byokProviderPrefsV1")) {
        const i = M(r.byokProviderPrefsV1);
        if (i) {
          n.byokProviderPrefsV1 = i;
          const p = (await L("byokConfigV1")).byokConfigV1;
          p?.openaiCompat && p.openaiCompat.baseUrl === i.baseUrl && (n.byokConfigV1 = {
            ...p,
            openaiCompat: {
              ...p.openaiCompat,
              presetId: i.presetId,
              label: i.label,
              model: i.model,
              models: i.models
            }
          });
        } else
          delete n.byokProviderPrefsV1;
      }
      if (f.length) {
        const i = await L(f);
        for (const p of f) {
          const u = re(i[p]);
          if (u >= Number.MAX_SAFE_INTEGER) throw new h("背包版本号已耗尽，未恢复数据");
          n[p] = u + 1;
        }
      }
      await B(n);
    };
    if (g.length) {
      if (typeof navigator > "u" || !navigator.locks) throw new h("浏览器缺少背包写入锁或收藏写入锁，未恢复任何数据");
      const n = async (i) => {
        if (i >= g.length) return c();
        await navigator.locks.request(g[i], () => n(i + 1));
      };
      await n(0);
    } else await c();
    if (r.ghLocalStarGroupsV1 && typeof r.ghLocalStarGroupsV1 == "object") {
      const n = r.ghLocalStarGroupsV1, i = {};
      for (const [p, u] of Object.entries(n))
        if (p.startsWith("ghLocalStarGroupsV1:") && (i[p] = u, typeof localStorage < "u"))
          try {
            localStorage.setItem(p, JSON.stringify(u));
          } catch {
          }
      if (typeof n.owner == "string" && n.owner) {
        const p = `ghLocalStarGroupsV1:${n.owner}`;
        if (i[p] = n, typeof localStorage < "u")
          try {
            localStorage.setItem(p, JSON.stringify(n));
          } catch {
          }
      }
      Object.keys(i).length && await B(i).catch(() => {
      });
    }
    if (typeof localStorage < "u")
      for (const [n, i] of Object.entries(r))
        try {
          const p = JSON.stringify(i);
          localStorage.setItem(n, (n === "theme" || n === "lw-rss-selected-v1") && typeof i == "string" ? i : p);
        } catch {
        }
  } else {
    if (g.length) throw new h("当前环境无法安全恢复背包，未修改数据");
    if (t.beforeCommit && await t.beforeCommit(), typeof localStorage > "u") throw new Error("本地存储不可用");
    const c = Object.entries(r).map(([i, p]) => [
      i,
      (i === "theme" || i === "lw-rss-selected-v1") && typeof p == "string" ? p : JSON.stringify(p)
    ]), n = new Map(c.map(([i]) => [i, localStorage.getItem(i)]));
    try {
      for (const [i, p] of c) localStorage.setItem(i, p);
    } catch {
      let i = !0;
      for (const [p, u] of n)
        try {
          u === null ? localStorage.removeItem(p) : localStorage.setItem(p, u);
        } catch {
          i = !1;
        }
      throw new Error(i ? "恢复失败，已回滚本次写入；请检查本地存储空间" : "恢复失败且部分数据无法回滚，请勿继续编辑，先检查本地存储与备份");
    }
  }
  if (typeof localStorage < "u" && Object.hasOwn(r, "biliRadioSeriesV1"))
    try {
      const c = JSON.stringify(r.biliRadioSeriesV1);
      localStorage.setItem("biliRadioSeriesV1", c), localStorage.setItem("lw_backup_bili_radio_series", c);
    } catch {
    }
  if (typeof localStorage < "u" && !t.merge && Object.hasOwn(r, U))
    try {
      for (let c = localStorage.length - 1; c >= 0; c--) {
        const n = localStorage.key(c);
        n?.startsWith("bookmarkBoardFolderSize:") && localStorage.removeItem(n);
      }
    } catch {
    }
  if (typeof window < "u")
    try {
      window.dispatchEvent(new CustomEvent("logicweaver:sync-restored", { detail: r }));
    } catch {
    }
  return { restoredCount: s.count, clientDevice: s.clientDevice };
}
function H(e, t) {
  let o = 0;
  for (const s of e) {
    if (!Object.hasOwn(t, s)) continue;
    const r = t[s];
    Array.isArray(r) ? o += r.length : r && typeof r == "object" ? o += Object.keys(r).length || 1 : o += 1;
  }
  return o;
}
async function Ie(e) {
  let t = null;
  if (typeof e == "string")
    try {
      const g = JSON.parse(e);
      g && typeof g == "object" && !Array.isArray(g) && (t = g);
    } catch {
    }
  else e && typeof e == "object" && !Array.isArray(e) && (t = e);
  const o = Q(e, I, { allowCredentials: !0 }), s = o.sanitized, r = await ee(), a = [];
  for (const g of z) {
    const c = g.keys.filter((n) => Object.hasOwn(s, n));
    c.length && a.push({
      id: g.id,
      label: g.label,
      description: g.description,
      keyCount: c.length,
      itemCount: H(c, s),
      existingItemCount: H(c, r),
      sensitive: g.sensitive
    });
  }
  const l = [...C].some((g) => Object.hasOwn(s, g));
  return {
    scope: t?.backupKind === "modules" || Array.isArray(t?.modules) ? "modules" : "full",
    clientDevice: o.clientDevice,
    deviceName: typeof t?.deviceName == "string" ? t.deviceName : void 0,
    exportedAt: typeof t?.exportedAt == "string" ? t.exportedAt : void 0,
    credentialsIncluded: t?.credentialsIncluded === !0 || l,
    totalKeys: o.count,
    byteLength: o.byteLength,
    modules: a
  };
}
const Y = "lw_last_synced_snapshot_v1";
async function Ce(e, t, o) {
  const s = t || await de(), r = o?.modules?.length ? [...o.modules] : void 0, a = r ? Object.fromEntries(
    x(r).filter((c) => Object.hasOwn(e, c)).map((c) => [c, e[c]])
  ) : e, l = r ? J(a, x(r)).sanitized : ke(a).sanitized;
  let f = [];
  if (!r) {
    let c = null;
    if (typeof localStorage < "u") {
      const p = localStorage.getItem(Y);
      if (p)
        try {
          c = JSON.parse(p);
        } catch {
        }
    }
    const n = Object.fromEntries(Object.entries(l).filter(([p]) => !C.has(p))), i = c && Object.fromEntries(Object.entries(c).filter(([p]) => !C.has(p)));
    if (f = me(i, n), typeof localStorage < "u")
      try {
        localStorage.setItem(Y, JSON.stringify(n));
      } catch {
      }
  }
  const g = !!(r?.includes("credentials") && [...C].some((c) => Object.hasOwn(l, c)));
  return {
    formatVersion: W,
    clientDevice: s.os === "macOS" ? "macOS" : s.os === "Windows" ? "Windows" : "PC",
    deviceId: s.deviceId,
    deviceName: s.deviceName,
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    backupKind: r ? "modules" : "preferences",
    ...r ? { modules: r } : {},
    credentialsIncluded: g,
    ...r ? {} : { changeSummary: f },
    settings: l
  };
}
export {
  K as B,
  Ee as N,
  I as S,
  Ne as a,
  Ce as b,
  D as c,
  h as d,
  ke as e,
  Ge as f,
  z as g,
  Le as h,
  b as i,
  Ie as j,
  he as m,
  Q as p,
  ee as r
};
