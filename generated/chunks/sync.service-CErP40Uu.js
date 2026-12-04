import { h as B, r as I, a as X, w as M, b as Z } from "./storage-repo-CeKQXDMh.js";
import { p as ee, P as oe, A as te } from "./revision-guard-5IS-EcTI.js";
const W = 2;
class m extends Error {
}
const re = /* @__PURE__ */ new Set([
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
  "showHomeMusicVisualizer"
]), se = /* @__PURE__ */ new Set([
  "searchIgnoredBookmarkFolders",
  "wereadSortIds",
  "foGroups",
  "foCollapsedGroupsV1",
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
]), ie = /* @__PURE__ */ new Set([
  "customShortcuts",
  "foTree",
  "ghRepoRemarksV1",
  "ghLocalStarGroupsV1",
  "lw_webdav_config",
  "googleCalendarSessionTokenV1",
  "gh_my_repo_groups_map_v2",
  "msFavoriteSongs"
]);
function w(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) return !1;
  const t = Object.getPrototypeOf(e);
  return t === Object.prototype || t === null;
}
function ae(e) {
  if (/^(?:https?|wss?):\/\//i.test(e.trim()))
    try {
      new URL(e.trim());
    } catch {
      throw new m("备份包含无效链接，请先修正；没有删除或截断数据");
    }
}
function $(e, t = 0) {
  if (t > 40) throw new m("备份数据嵌套过深或存在循环引用");
  if (typeof e == "string") {
    ae(e);
    return;
  }
  if (!(e === null || typeof e == "boolean") && !(typeof e == "number" && Number.isFinite(e))) {
    if (Array.isArray(e)) {
      e.forEach((o) => $(o, t + 1));
      return;
    }
    if (w(e)) {
      for (const [o, s] of Object.entries(e)) {
        if (["__proto__", "prototype", "constructor"].includes(o))
          throw new m("备份包含不安全的对象字段");
        $(s, t + 1);
      }
      return;
    }
    throw new m("备份包含无法完整保存为 JSON 的数据");
  }
}
function ne(e, t) {
  const o = (s) => {
    throw new m(`配置项 ${e} 格式无效${s ? ` (${s})` : ""}，操作已取消`);
  };
  e === "heroBackground" ? typeof t != "string" && !w(t) && o("非字符串或对象") : e === "foGroups" ? !Array.isArray(t) && !w(t) && o("非数组或字典") : re.has(e) ? typeof t != "boolean" && o("非布尔值") : se.has(e) ? Array.isArray(t) || o("非数组") : ie.has(e) ? w(t) || o("非对象") : typeof t != "string" && typeof t != "number" && typeof t != "boolean" && o("非基本类型"), e === "customShortcuts" && w(t) && !Object.values(t).every((s) => typeof s == "string" || typeof s == "number" || typeof s == "boolean") && o("字典属性值非基本类型"), $(t);
}
function P(e, t) {
  if (!w(e)) throw new m("备份配置必须是对象，操作已取消");
  const o = {};
  for (const r of t)
    if (!(!Object.hasOwn(e, r) || e[r] === void 0 || e[r] === null))
      try {
        $(e[r]);
        const i = JSON.parse(JSON.stringify(e[r]));
        ne(r, i), o[r] = i;
      } catch (i) {
        if (["logicweaver_prompt_backpack_v1", "logicweaver_prompt_backpack_categories_v1", "logicweaver_saved_articles_v1", "logicweaver_saved_article_categories_v1", "lw-rss-channels-v1", "msFavoriteSongs", "digitalEmployeesV1"].includes(r))
          throw new m(`收藏或背包数据 ${r} 格式无效；未生成不完整的备份`);
        console.warn(`[SyncPayload] 跳过格式不匹配的配置项 "${r}":`, i);
      }
  const s = JSON.stringify(o);
  return {
    sanitized: JSON.parse(s),
    count: Object.keys(o).length,
    byteLength: new TextEncoder().encode(s).length
  };
}
function U(e, t, o = {}) {
  if (typeof e == "string")
    try {
      e = JSON.parse(e);
    } catch {
    }
  if (!w(e)) throw new m("云端备份格式无效，未写入本地数据");
  if (Object.hasOwn(e, "formatVersion") && e.formatVersion !== 1 && e.formatVersion !== W)
    throw new m("不支持此备份版本，请先更新插件；未写入本地数据");
  if (e.credentialsIncluded === !0 && !o.allowCredentials)
    throw new m("备份中包含凭据信息，拒绝恢复到普通配置；未写入本地数据");
  const s = Object.hasOwn(e, "settings") && w(e.settings) ? e.settings : e, r = P(s, t);
  if (!r.count) throw new m("云端备份中未包含有效的设置数据");
  return {
    ...r,
    clientDevice: ["Windows", "macOS", "PC"].includes(String(e.clientDevice)) ? String(e.clientDevice) : "其他设备"
  };
}
const L = "lw_device_identity_v1";
function z() {
  if (typeof navigator > "u") return "Unknown";
  const e = navigator.userAgent;
  return /Macintosh|Mac OS X/i.test(e) ? "macOS" : /Windows/i.test(e) ? "Windows" : /Linux/i.test(e) ? "Linux" : "Unknown";
}
function ce(e) {
  const t = Math.random().toString(36).substring(2, 6).toUpperCase();
  return e === "macOS" ? `MacBook · ${t}` : e === "Windows" ? `Windows PC · ${t}` : e === "Linux" ? `Linux · ${t}` : `Device · ${t}`;
}
async function le() {
  const e = z();
  if (B())
    try {
      const r = (await I([L]))[L];
      if (r?.deviceId && r?.deviceName) return r;
    } catch {
    }
  const t = X(L);
  if (t && typeof t == "object" && t.deviceId && t.deviceName)
    return t;
  const o = {
    deviceId: `dev_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    deviceName: ce(e),
    os: e
  };
  return await pe(o), o;
}
async function pe(e) {
  const t = {
    deviceId: e.deviceId || `dev_${Date.now()}`,
    deviceName: (e.deviceName || "").trim() || "我的设备",
    os: e.os || z()
  };
  if (B())
    try {
      await M({ [L]: t });
    } catch {
    }
  Z(L, t);
}
const Ae = [
  ["ghUser", "ghToken"],
  ["todoistToken", "todoistActiveProjectIdV1"],
  ["googleCalendarSessionTokenV1"],
  ["lw_webdav_config"]
], T = /* @__PURE__ */ new Set([
  "ghToken",
  "todoistToken",
  "googleCalendarSessionTokenV1",
  "lw_webdav_config"
]), ge = [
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
  "showHomeMusicVisualizer",
  "sitesTransparency",
  "weatherTransparency",
  "newsTransparency",
  "playerTransparency",
  "dockPosition",
  "theme"
], D = [
  {
    id: "launcher",
    label: "快捷导航与书签设置",
    description: "自定义快捷键与书签搜索排除目录",
    keys: [
      "customShortcuts",
      "searchIgnoredBookmarkFolders",
      "foGroups",
      "foTree",
      "foCollapsedGroupsV1"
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
    description: "关注分组、自定义订阅频道与电台收藏夹系列",
    keys: [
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
      ...ge,
      "heroBackground",
      "heroBackgroundHistory",
      "customNewtabAvatar",
      "customAvatar",
      "wereadSortIds",
      "msFavoriteSongs"
    ],
    sensitive: !1
  },
  {
    id: "credentials",
    label: "账号连接与凭据（敏感）",
    description: "GitHub、Todoist、Google 日历与 WebDAV 连接配置（含明文 Token）",
    keys: [
      "ghUser",
      "ghToken",
      "todoistToken",
      "todoistActiveProjectIdV1",
      "googleCalendarSessionTokenV1",
      "lw_webdav_config"
    ],
    sensitive: !0
  }
], fe = Object.fromEntries(
  D.map((e) => [e.id, e])
), Oe = D.filter((e) => !e.sensitive).map((e) => e.id);
function x(e) {
  const t = /* @__PURE__ */ new Set(), o = [];
  for (const s of e) {
    const r = fe[s];
    if (r)
      for (const i of r.keys)
        t.has(i) || (t.add(i), o.push(i));
  }
  return o;
}
const Q = {
  enableQuickSearch: "极速搜索",
  theme: "界面主题",
  showWeather: "天气挂件",
  showSites: "书签看板",
  showHomeNews: "AI HOT 资讯",
  showHomePlayer: "音乐播放器",
  showBili: "B站卡片",
  showTodo: "待办卡片",
  showBookmarkPanel: "书签栏",
  singleNewTab: "极速搜索（旧设置）",
  city: "天气城市"
};
function F(e, t = 0) {
  if (t > 64 || e === null || typeof e != "object") return JSON.stringify(e) ?? "null";
  if (Array.isArray(e)) return `[${e.map((s) => F(s, t + 1)).join(",")}]`;
  const o = e;
  return `{${Object.keys(o).sort().filter((s) => o[s] !== void 0).map((s) => `${JSON.stringify(s)}:${F(o[s], t + 1)}`).join(",")}}`;
}
const C = (e) => {
  if (!e || typeof e != "object") return [];
  const t = /* @__PURE__ */ new Set();
  for (const [o, s] of Object.entries(e))
    if (o.startsWith("ghLocalStarGroupsV1:") && s && typeof s == "object") {
      const r = s.groups;
      Array.isArray(r) && r.forEach((i) => {
        i?.name && t.add(i.name);
      });
    }
  return Array.from(t);
};
function ye(e, t) {
  const o = [];
  if (!t) return o;
  const s = e || {}, r = new Set(C(s.ghLocalStarGroupsV1)), i = new Set(C(t.ghLocalStarGroupsV1)), l = Array.from(i).filter((u) => !r.has(u)), p = Array.from(r).filter((u) => !i.has(u));
  l.length > 0 && o.push({
    category: "star-groups",
    categoryLabel: "GitHub 收藏",
    action: "added",
    badge: { text: `+${l.length}`, type: "plus" },
    text: `新建了本地分组: ${l.join("、")}`
  }), p.length > 0 && o.push({
    category: "star-groups",
    categoryLabel: "GitHub 收藏",
    action: "removed",
    badge: { text: `-${p.length}`, type: "minus" },
    text: `移除了本地分组: ${p.join("、")}`
  });
  const f = Array.isArray(s.gh_my_repo_groups_v2) ? s.gh_my_repo_groups_v2 : [], c = Array.isArray(t.gh_my_repo_groups_v2) ? t.gh_my_repo_groups_v2 : [], n = c.filter((u) => !f.includes(u)), a = f.filter((u) => !c.includes(u));
  n.length > 0 && o.push({
    category: "my-repos",
    categoryLabel: "个人仓库",
    action: "added",
    badge: { text: `+${n.length}`, type: "plus" },
    text: `新建了个人仓库分组: ${n.join("、")}`
  }), a.length > 0 && o.push({
    category: "my-repos",
    categoryLabel: "个人仓库",
    action: "removed",
    badge: { text: `-${a.length}`, type: "minus" },
    text: `移除了个人仓库分组: ${a.join("、")}`
  });
  const g = {
    ...Q,
    ghUser: "GitHub 账号",
    todoistToken: "Todoist 授权"
  }, d = [];
  for (const [u, y] of Object.entries(g))
    t[u] !== void 0 && s[u] !== void 0 && JSON.stringify(t[u]) !== JSON.stringify(s[u]) && d.push(y);
  if (d.length > 0 && o.push({
    category: "settings",
    categoryLabel: "系统设置",
    action: "modified",
    badge: { text: `±${d.length}`, type: "diff" },
    text: `修改了配置项: ${d.join("、")}`
  }), o.length === 0) {
    const u = [], y = i.size, v = r.size;
    (y > 0 || v > 0) && u.push(`Star 分组 ${y} 个（原 ${v} 个）`), (c.length > 0 || f.length > 0) && u.push(`个人仓库分组 ${c.length} 个（原 ${f.length} 个）`);
    const S = u.length ? `数据概览: ${u.join("，")}` : "两端主要数据结构与配置已对齐";
    o.push({
      category: "other",
      categoryLabel: "对比概览",
      action: "modified",
      text: S
    });
  }
  return o;
}
function Ve(e, t) {
  const o = [], s = e || {}, r = t || {}, i = new Set(C(s.ghLocalStarGroupsV1)), l = new Set(C(r.ghLocalStarGroupsV1)), p = Array.from(l).filter((y) => !i.has(y)), f = Array.from(i).filter((y) => !l.has(y));
  p.length > 0 && o.push({
    category: "star-groups",
    categoryLabel: "GitHub 收藏",
    action: "added",
    badge: { text: `+${p.length} (云端可拉取)`, type: "plus" },
    text: `云端有新分组: ${p.join("、")}`
  }), f.length > 0 && o.push({
    category: "star-groups",
    categoryLabel: "GitHub 收藏",
    action: "modified",
    badge: { text: `待上传 ${f.length} 项`, type: "minus" },
    text: `本地新加分组 (尚未同步云端): ${f.join("、")}`
  });
  const c = Array.isArray(s.gh_my_repo_groups_v2) ? s.gh_my_repo_groups_v2 : [], n = Array.isArray(r.gh_my_repo_groups_v2) ? r.gh_my_repo_groups_v2 : [], a = n.filter((y) => !c.includes(y)), g = c.filter((y) => !n.includes(y));
  a.length > 0 && o.push({
    category: "my-repos",
    categoryLabel: "个人仓库",
    action: "added",
    badge: { text: `+${a.length} (云端可拉取)`, type: "plus" },
    text: `云端有新仓库分组: ${a.join("、")}`
  }), g.length > 0 && o.push({
    category: "my-repos",
    categoryLabel: "个人仓库",
    action: "modified",
    badge: { text: `待上传 ${g.length} 项`, type: "minus" },
    text: `本地新加仓库分组 (尚未同步云端): ${g.join("、")}`
  });
  const d = [];
  for (const [y, v] of Object.entries(Q))
    s[y] !== void 0 && r[y] !== void 0 && JSON.stringify(s[y]) !== JSON.stringify(r[y]) && d.push(`${v} (本地: ${JSON.stringify(s[y])} / 云端: ${JSON.stringify(r[y])})`);
  d.length > 0 && o.push({
    category: "settings",
    categoryLabel: "系统设置",
    action: "modified",
    badge: { text: `±${d.length}`, type: "diff" },
    text: `存在差异的配置项: ${d.join("；")}`
  });
  const u = (y, v, S) => {
    const O = Array.isArray(s[y]) ? s[y] : [], V = Array.isArray(r[y]) ? r[y] : [];
    if (JSON.stringify(O) === JSON.stringify(V)) return;
    const N = (_, b) => _ && typeof _ == "object" && _.id != null ? String(_.id) : `#${b}:${JSON.stringify(_)}`, h = new Map(O.map((_, b) => [N(_, b), JSON.stringify(_)])), j = new Map(V.map((_, b) => [N(_, b), JSON.stringify(_)]));
    let k = 0, E = 0, R = 0;
    for (const [_, b] of j)
      h.has(_) ? h.get(_) !== b && R++ : k++;
    for (const _ of h.keys())
      j.has(_) || E++;
    const A = [];
    k && A.push(`仅云端 ${k} ${S}`), E && A.push(`仅本地 ${E} ${S}`), R && A.push(`内容差异 ${R} ${S}`), A.length || A.push("排序或格式存在差异"), o.push({
      category: "backpack",
      categoryLabel: v,
      action: "modified",
      badge: { text: `本地 ${O.length} / 云端 ${V.length}`, type: "diff" },
      text: `${v}不一致（${A.join("，")}）`
    });
  };
  if (u("logicweaver_prompt_backpack_v1", "提示词背包", "条"), u("logicweaver_saved_articles_v1", "收藏文章", "篇"), o.length === 0) {
    const y = l.size;
    o.push({
      category: "other",
      categoryLabel: "对比结果",
      action: "modified",
      text: `本地与云端数据完全一致（Star 分组 ${y} 个）`
    });
  }
  return o;
}
function ue(e, t) {
  const o = e && typeof e == "object" ? e : {}, s = t && typeof t == "object" ? t : {}, r = { ...o, ...s };
  for (const i of ["logicweaver_prompt_backpack_v1", "logicweaver_prompt_backpack_categories_v1", "logicweaver_saved_articles_v1", "logicweaver_saved_article_categories_v1"])
    if (o[i] !== void 0 && s[i] !== void 0 && JSON.stringify(o[i]) !== JSON.stringify(s[i]))
      throw new Error("本机和云端背包内容不同；为避免覆盖或恢复已删除内容，未合并。请先分别导出备份。");
  for (const i of ["lw-rss-channels-v1", "msFavoriteSongs", "digitalEmployeesV1"])
    if (o[i] !== void 0 && s[i] !== void 0 && JSON.stringify(o[i]) !== JSON.stringify(s[i]))
      throw new Error("本机和云端的 RSS 订阅、音乐收藏或数字员工不同，请先选择要保留的数据。");
  for (const i of [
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
    "defaultSitesView"
  ])
    delete r[i];
  if (o.ghLocalStarGroupsV1 || s.ghLocalStarGroupsV1) {
    const i = typeof o.ghLocalStarGroupsV1 == "object" && o.ghLocalStarGroupsV1 && !Array.isArray(o.ghLocalStarGroupsV1) ? o.ghLocalStarGroupsV1 : {}, l = typeof s.ghLocalStarGroupsV1 == "object" && s.ghLocalStarGroupsV1 && !Array.isArray(s.ghLocalStarGroupsV1) ? s.ghLocalStarGroupsV1 : {}, p = { ...i, ...l }, f = /* @__PURE__ */ new Set([...Object.keys(i), ...Object.keys(l)]);
    for (const c of f) {
      const n = i[c], a = l[c];
      if (n && a && typeof n == "object" && typeof a == "object") {
        const g = /* @__PURE__ */ new Map(), d = Array.isArray(n.groups) ? n.groups : [], u = Array.isArray(a.groups) ? a.groups : [];
        d.forEach((h) => {
          h?.id && g.set(h.id, { ...h });
        }), u.forEach((h) => {
          h?.id && (g.has(h.id) ? g.set(h.id, { ...g.get(h.id), ...h }) : g.set(h.id, { ...h }));
        });
        const y = n.memberships && typeof n.memberships == "object" && !Array.isArray(n.memberships) ? n.memberships : {}, v = a.memberships && typeof a.memberships == "object" && !Array.isArray(a.memberships) ? a.memberships : {}, S = { ...y };
        for (const [h, j] of Object.entries(v)) {
          const k = Array.isArray(S[h]) ? S[h] : [], E = Array.isArray(j) ? j : [];
          k.length > 0 ? S[h] = k : S[h] = E;
        }
        const O = Array.isArray(n.sections) ? n.sections : [], V = Array.isArray(a.sections) ? a.sections : [], N = Array.from(/* @__PURE__ */ new Set([...O, ...V]));
        p[c] = {
          version: 1,
          owner: n.owner || a.owner,
          groups: Array.from(g.values()),
          memberships: S,
          sections: N.length ? N : ["默认"],
          activeSection: a.activeSection || n.activeSection || "默认"
        };
      }
    }
    r.ghLocalStarGroupsV1 = p;
  }
  if (o.gh_my_repo_groups_v2 || s.gh_my_repo_groups_v2) {
    const i = Array.isArray(o.gh_my_repo_groups_v2) ? o.gh_my_repo_groups_v2 : [], l = Array.isArray(s.gh_my_repo_groups_v2) ? s.gh_my_repo_groups_v2 : [];
    r.gh_my_repo_groups_v2 = Array.from(/* @__PURE__ */ new Set([...i, ...l]));
  }
  if (o.gh_my_repo_groups_map_v2 || s.gh_my_repo_groups_map_v2) {
    const i = typeof o.gh_my_repo_groups_map_v2 == "object" && o.gh_my_repo_groups_map_v2 && !Array.isArray(o.gh_my_repo_groups_map_v2) ? o.gh_my_repo_groups_map_v2 : {}, l = typeof s.gh_my_repo_groups_map_v2 == "object" && s.gh_my_repo_groups_map_v2 && !Array.isArray(s.gh_my_repo_groups_map_v2) ? s.gh_my_repo_groups_map_v2 : {}, p = { ...i };
    for (const [f, c] of Object.entries(l)) {
      const n = Array.isArray(p[f]) ? p[f] : [], a = Array.isArray(c) ? c : [];
      p[f] = Array.from(/* @__PURE__ */ new Set([...n, ...a]));
    }
    r.gh_my_repo_groups_map_v2 = p;
  }
  return r;
}
function J(e) {
  if (!Array.isArray(e) || e.some((t) => !w(t) || typeof t.id != "string"))
    throw new m("数字员工配置格式无效，未生成不完整的备份");
  return e.map((t) => {
    const { lastRunAt: o, nextEligibleAt: s, lastError: r, ...i } = t;
    return { ...i, enabled: !1 };
  });
}
function de(e, t) {
  const o = J(e), s = new Map((Array.isArray(t) ? t : []).filter(w).map((r) => [r.id, r]));
  return o.map((r) => {
    const i = s.get(r.id);
    if (!i) return r;
    const l = { ...r, enabled: i.enabled === !0 };
    for (const p of ["lastRunAt", "nextEligibleAt", "lastError"])
      Object.hasOwn(i, p) && (l[p] = i[p]);
    return l;
  });
}
const he = [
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
  "showHomeMusicVisualizer",
  "sitesTransparency",
  "weatherTransparency",
  "newsTransparency",
  "playerTransparency",
  "dockPosition",
  "theme"
], _e = "customShortcuts", me = "searchIgnoredBookmarkFolders", Se = "customNewtabAvatar", we = "customAvatar", G = [
  ...he,
  _e,
  me,
  "wereadSortIds",
  "foGroups",
  "foTree",
  "foCollapsedGroupsV1",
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
  "lw_webdav_config",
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
  Se,
  we
];
function ve(e) {
  return P(e, G);
}
const K = [
  "logicweaver_prompt_backpack_v1",
  "logicweaver_prompt_backpack_categories_v1",
  "logicweaver_saved_articles_v1",
  "logicweaver_saved_article_categories_v1"
];
async function q() {
  if (B()) {
    const t = await I(null), o = {};
    for (const r of G)
      t[r] !== void 0 && (o[r] = t[r]);
    const s = Object.keys(t).filter((r) => r.startsWith("ghLocalStarGroupsV1:"));
    if (s.length) {
      const r = {};
      for (const i of s) r[i] = t[i];
      o.ghLocalStarGroupsV1 = r;
    }
    if (o.digitalEmployeesV1 !== void 0 && (o.digitalEmployeesV1 = J(o.digitalEmployeesV1)), typeof localStorage < "u") {
      const r = ["ghUser", "ghToken", "todoistToken", "googleCalendarSessionTokenV1", "lw_webdav_config", "biliRadioSeriesV1", "gh_my_repo_groups_v2", "gh_my_repo_groups_map_v2", ...K];
      for (const l of r)
        if (o[l] === void 0) {
          const p = localStorage.getItem(l) ?? (l === "biliRadioSeriesV1" ? localStorage.getItem("lw_backup_bili_radio_series") : null);
          if (p !== null)
            try {
              o[l] = JSON.parse(p);
            } catch {
              o[l] = p;
            }
        }
      const i = Object.keys(localStorage).filter((l) => l.startsWith("ghLocalStarGroupsV1:"));
      if (i.length && !o.ghLocalStarGroupsV1) {
        const l = {};
        for (const p of i) {
          const f = localStorage.getItem(p);
          if (f)
            try {
              l[p] = JSON.parse(f);
            } catch {
              l[p] = f;
            }
        }
        Object.keys(l).length && (o.ghLocalStarGroupsV1 = l);
      }
      for (const l of ["lw-rss-channels-v1", "lw-rss-selected-v1"]) {
        const p = localStorage.getItem(l);
        if (p === null) {
          delete o[l];
          continue;
        }
        if (l === "lw-rss-selected-v1") o[l] = p;
        else
          try {
            o[l] = JSON.parse(p);
          } catch {
            throw new m("RSS 订阅数据格式无效，未生成备份");
          }
      }
    }
    return o;
  }
  if (typeof localStorage > "u") throw new Error("本地存储不可用");
  const e = {};
  for (const t of G) {
    const o = localStorage.getItem(t);
    if (o !== null)
      try {
        e[t] = JSON.parse(o);
      } catch {
        e[t] = o;
      }
  }
  return e.digitalEmployeesV1 !== void 0 && (e.digitalEmployeesV1 = J(e.digitalEmployeesV1)), e;
}
async function Ne(e, t = {}) {
  const o = t.modules?.length ? x(t.modules) : G, s = U(e, o, t);
  let r = { ...s.sanitized };
  if (t.merge) {
    const c = await q(), n = ue(c, r);
    r = Object.fromEntries(
      Object.keys(r).filter((a) => Object.hasOwn(n, a)).map((a) => [a, n[a]])
    );
  }
  const i = K.slice(0, 2).some((c) => Object.hasOwn(r, c)), l = K.slice(2).some((c) => Object.hasOwn(r, c)), p = [i && oe, l && te].filter((c) => !!c), f = p.map((c) => `tab-project:backpack:${c}`);
  if (B()) {
    const c = async () => {
      t.beforeCommit && await t.beforeCommit();
      const n = { ...r };
      if (Object.hasOwn(r, "digitalEmployeesV1")) {
        const a = await I("digitalEmployeesV1");
        n.digitalEmployeesV1 = de(r.digitalEmployeesV1, a.digitalEmployeesV1), n.digitalEmployeeOrganizerSeededV1 = !0;
      }
      if (p.length) {
        const a = await I(p);
        for (const g of p) {
          const d = ee(a[g]);
          if (d >= Number.MAX_SAFE_INTEGER) throw new m("背包版本号已耗尽，未恢复数据");
          n[g] = d + 1;
        }
      }
      await M(n);
    };
    if (f.length) {
      if (typeof navigator > "u" || !navigator.locks) throw new m("浏览器缺少背包写入锁或收藏写入锁，未恢复任何数据");
      const n = async (a) => {
        if (a >= f.length) return c();
        await navigator.locks.request(f[a], () => n(a + 1));
      };
      await n(0);
    } else await c();
    if (r.ghLocalStarGroupsV1 && typeof r.ghLocalStarGroupsV1 == "object") {
      const n = r.ghLocalStarGroupsV1, a = {};
      for (const [g, d] of Object.entries(n))
        if (g.startsWith("ghLocalStarGroupsV1:") && (a[g] = d, typeof localStorage < "u"))
          try {
            localStorage.setItem(g, JSON.stringify(d));
          } catch {
          }
      if (typeof n.owner == "string" && n.owner) {
        const g = `ghLocalStarGroupsV1:${n.owner}`;
        if (a[g] = n, typeof localStorage < "u")
          try {
            localStorage.setItem(g, JSON.stringify(n));
          } catch {
          }
      }
      Object.keys(a).length && await M(a).catch(() => {
      });
    }
    if (typeof localStorage < "u")
      for (const [n, a] of Object.entries(r))
        try {
          const g = JSON.stringify(a);
          localStorage.setItem(n, (n === "theme" || n === "lw-rss-selected-v1") && typeof a == "string" ? a : g);
        } catch {
        }
  } else {
    if (f.length) throw new m("当前环境无法安全恢复背包，未修改数据");
    if (t.beforeCommit && await t.beforeCommit(), typeof localStorage > "u") throw new Error("本地存储不可用");
    const c = Object.entries(r).map(([a, g]) => [
      a,
      (a === "theme" || a === "lw-rss-selected-v1") && typeof g == "string" ? g : JSON.stringify(g)
    ]), n = new Map(c.map(([a]) => [a, localStorage.getItem(a)]));
    try {
      for (const [a, g] of c) localStorage.setItem(a, g);
    } catch {
      let a = !0;
      for (const [g, d] of n)
        try {
          d === null ? localStorage.removeItem(g) : localStorage.setItem(g, d);
        } catch {
          a = !1;
        }
      throw new Error(a ? "恢复失败，已回滚本次写入；请检查本地存储空间" : "恢复失败且部分数据无法回滚，请勿继续编辑，先检查本地存储与备份");
    }
  }
  if (typeof localStorage < "u" && Object.hasOwn(r, "biliRadioSeriesV1"))
    try {
      const c = JSON.stringify(r.biliRadioSeriesV1);
      localStorage.setItem("biliRadioSeriesV1", c), localStorage.setItem("lw_backup_bili_radio_series", c);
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
async function je(e) {
  let t = null;
  if (typeof e == "string")
    try {
      const f = JSON.parse(e);
      f && typeof f == "object" && !Array.isArray(f) && (t = f);
    } catch {
    }
  else e && typeof e == "object" && !Array.isArray(e) && (t = e);
  const o = U(e, G, { allowCredentials: !0 }), s = o.sanitized, r = await q(), i = [];
  for (const f of D) {
    const c = f.keys.filter((n) => Object.hasOwn(s, n));
    c.length && i.push({
      id: f.id,
      label: f.label,
      description: f.description,
      keyCount: c.length,
      itemCount: H(c, s),
      existingItemCount: H(c, r),
      sensitive: f.sensitive
    });
  }
  const l = [...T].some((f) => Object.hasOwn(s, f));
  return {
    scope: t?.backupKind === "modules" || Array.isArray(t?.modules) ? "modules" : "full",
    clientDevice: o.clientDevice,
    deviceName: typeof t?.deviceName == "string" ? t.deviceName : void 0,
    exportedAt: typeof t?.exportedAt == "string" ? t.exportedAt : void 0,
    credentialsIncluded: t?.credentialsIncluded === !0 || l,
    totalKeys: o.count,
    byteLength: o.byteLength,
    modules: i
  };
}
const Y = "lw_last_synced_snapshot_v1";
async function Ee(e, t, o) {
  const s = t || await le(), r = o?.modules?.length ? [...o.modules] : void 0, i = r ? Object.fromEntries(
    x(r).filter((c) => Object.hasOwn(e, c)).map((c) => [c, e[c]])
  ) : e, l = r ? P(i, x(r)).sanitized : ve(i).sanitized;
  let p = [];
  if (!r) {
    let c = null;
    if (typeof localStorage < "u") {
      const g = localStorage.getItem(Y);
      if (g)
        try {
          c = JSON.parse(g);
        } catch {
        }
    }
    const n = Object.fromEntries(Object.entries(l).filter(([g]) => !T.has(g))), a = c && Object.fromEntries(Object.entries(c).filter(([g]) => !T.has(g)));
    if (p = ye(a, n), typeof localStorage < "u")
      try {
        localStorage.setItem(Y, JSON.stringify(n));
      } catch {
      }
  }
  const f = !!(r?.includes("credentials") && [...T].some((c) => Object.hasOwn(l, c)));
  return {
    formatVersion: W,
    clientDevice: s.os === "macOS" ? "macOS" : s.os === "Windows" ? "Windows" : "PC",
    deviceId: s.deviceId,
    deviceName: s.deviceName,
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    backupKind: r ? "modules" : "preferences",
    ...r ? { modules: r } : {},
    credentialsIncluded: f,
    ...r ? {} : { changeSummary: p },
    settings: l
  };
}
export {
  K as B,
  Oe as N,
  G as S,
  Ae as a,
  Ee as b,
  F as c,
  m as d,
  ve as e,
  Ne as f,
  D as g,
  Ve as h,
  w as i,
  je as j,
  ue as m,
  U as p,
  q as r
};
