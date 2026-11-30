import { h as K, r as x, a as ie, w as D, b as ne } from "./storage-repo-CeKQXDMh.js";
import { p as ae, P as ce, A as le } from "./revision-guard-5IS-EcTI.js";
const ee = 2;
class b extends Error {
}
const ge = /* @__PURE__ */ new Set([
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
]), pe = /* @__PURE__ */ new Set([
  "searchIgnoredBookmarkFolders",
  "wereadSortIds",
  "foGroups",
  "launcherGroups",
  "quickLinks",
  "launcherPages",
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
]), ue = /* @__PURE__ */ new Set([
  "customShortcuts",
  "launcherFolders",
  "quickLinkGroupSizes",
  "launcherPageLabels",
  "launcherFolderPositionV1",
  "foTree",
  "ghRepoRemarksV1",
  "ghLocalStarGroupsV1",
  "lw_webdav_config",
  "googleCalendarSessionTokenV1",
  "gh_my_repo_groups_map_v2",
  "msFavoriteSongs"
]);
function O(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) return !1;
  const o = Object.getPrototypeOf(e);
  return o === Object.prototype || o === null;
}
function fe(e) {
  if (/^(?:https?|wss?):\/\//i.test(e.trim()))
    try {
      new URL(e.trim());
    } catch {
      throw new b("备份包含无效链接，请先修正；没有删除或截断数据");
    }
}
function R(e, o = 0) {
  if (o > 40) throw new b("备份数据嵌套过深或存在循环引用");
  if (typeof e == "string") {
    fe(e);
    return;
  }
  if (!(e === null || typeof e == "boolean") && !(typeof e == "number" && Number.isFinite(e))) {
    if (Array.isArray(e)) {
      e.forEach((t) => R(t, o + 1));
      return;
    }
    if (O(e)) {
      for (const [t, s] of Object.entries(e)) {
        if (["__proto__", "prototype", "constructor"].includes(t))
          throw new b("备份包含不安全的对象字段");
        R(s, o + 1);
      }
      return;
    }
    throw new b("备份包含无法完整保存为 JSON 的数据");
  }
}
function ye(e, o) {
  const t = (s) => {
    throw new b(`配置项 ${e} 格式无效${s ? ` (${s})` : ""}，操作已取消`);
  };
  if (e === "heroBackground" ? typeof o != "string" && !O(o) && t("非字符串或对象") : ["foGroups", "launcherGroups"].includes(e) ? !Array.isArray(o) && !O(o) && t("非数组或字典") : ge.has(e) ? typeof o != "boolean" && t("非布尔值") : pe.has(e) ? Array.isArray(o) || t("非数组") : ue.has(e) ? O(o) || t("非对象") : typeof o != "string" && typeof o != "number" && typeof o != "boolean" && t("非基本类型"), e === "quickLinks" && Array.isArray(o))
    for (const s of o)
      (!O(s) || typeof s.url != "string" || !s.url.trim()) && t("网站链接为空"), typeof s.title != "string" && (s.title = s.url);
  e === "launcherPages" && Array.isArray(o) && !o.every((s) => typeof s == "string") && t("launcherPages元素非字符串"), ["customShortcuts", "launcherPageLabels", "quickLinkGroupSizes"].includes(e) && O(o) && !Object.values(o).every((s) => typeof s == "string" || typeof s == "number" || typeof s == "boolean") && t("字典属性值非基本类型"), R(o);
}
function z(e, o) {
  if (!O(e)) throw new b("备份配置必须是对象，操作已取消");
  const t = {};
  for (const r of o)
    if (!(!Object.hasOwn(e, r) || e[r] === void 0 || e[r] === null))
      try {
        R(e[r]);
        const u = JSON.parse(JSON.stringify(e[r]));
        ye(r, u), t[r] = u;
      } catch (u) {
        if (["logicweaver_prompt_backpack_v1", "logicweaver_prompt_backpack_categories_v1", "logicweaver_saved_articles_v1", "logicweaver_saved_article_categories_v1", "lw-rss-channels-v1", "msFavoriteSongs", "digitalEmployeesV1"].includes(r))
          throw new b(`收藏或背包数据 ${r} 格式无效；未生成不完整的备份`);
        console.warn(`[SyncPayload] 跳过格式不匹配的配置项 "${r}":`, u);
      }
  const s = JSON.stringify(t);
  return {
    sanitized: JSON.parse(s),
    count: Object.keys(t).length,
    byteLength: new TextEncoder().encode(s).length
  };
}
function te(e, o, t = {}) {
  if (typeof e == "string")
    try {
      e = JSON.parse(e);
    } catch {
    }
  if (!O(e)) throw new b("云端备份格式无效，未写入本地数据");
  if (Object.hasOwn(e, "formatVersion") && e.formatVersion !== 1 && e.formatVersion !== ee)
    throw new b("不支持此备份版本，请先更新插件；未写入本地数据");
  if (e.credentialsIncluded === !0 && !t.allowCredentials)
    throw new b("备份中包含凭据信息，拒绝恢复到普通配置；未写入本地数据");
  const s = Object.hasOwn(e, "settings") && O(e.settings) ? e.settings : e, r = z(s, o);
  if (!r.count) throw new b("云端备份中未包含有效的设置数据");
  return {
    ...r,
    clientDevice: ["Windows", "macOS", "PC"].includes(String(e.clientDevice)) ? String(e.clientDevice) : "其他设备"
  };
}
const C = "lw_device_identity_v1";
function oe() {
  if (typeof navigator > "u") return "Unknown";
  const e = navigator.userAgent;
  return /Macintosh|Mac OS X/i.test(e) ? "macOS" : /Windows/i.test(e) ? "Windows" : /Linux/i.test(e) ? "Linux" : "Unknown";
}
function he(e) {
  const o = Math.random().toString(36).substring(2, 6).toUpperCase();
  return e === "macOS" ? `MacBook · ${o}` : e === "Windows" ? `Windows PC · ${o}` : e === "Linux" ? `Linux · ${o}` : `Device · ${o}`;
}
async function de() {
  const e = oe();
  if (K())
    try {
      const r = (await x([C]))[C];
      if (r?.deviceId && r?.deviceName) return r;
    } catch {
    }
  const o = ie(C);
  if (o && typeof o == "object" && o.deviceId && o.deviceName)
    return o;
  const t = {
    deviceId: `dev_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    deviceName: he(e),
    os: e
  };
  return await me(t), t;
}
async function me(e) {
  const o = {
    deviceId: e.deviceId || `dev_${Date.now()}`,
    deviceName: (e.deviceName || "").trim() || "我的设备",
    os: e.os || oe()
  };
  if (K())
    try {
      await D({ [C]: o });
    } catch {
    }
  ne(C, o);
}
const Ge = [
  ["ghUser", "ghToken"],
  ["todoistToken", "todoistActiveProjectIdV1"],
  ["googleCalendarSessionTokenV1"],
  ["lw_webdav_config"]
], P = /* @__PURE__ */ new Set([
  "ghToken",
  "todoistToken",
  "googleCalendarSessionTokenV1",
  "lw_webdav_config"
]), _e = [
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
  "defaultSitesView",
  "sitesTransparency",
  "weatherTransparency",
  "newsTransparency",
  "playerTransparency",
  "searchEngine",
  "dockPosition",
  "theme"
], W = [
  {
    id: "launcher",
    label: "常用网站与书签",
    description: "常用网站、分组、2×2 文件夹、分页与书签忽略目录",
    keys: [
      "quickLinks",
      "launcherGroups",
      "launcherFolders",
      "quickLinkGroupSizes",
      "launcherPages",
      "launcherPageLabels",
      "launcherActivePage",
      "launcherFolderPositionV1",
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
      ..._e,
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
], Se = Object.fromEntries(
  W.map((e) => [e.id, e])
), $e = W.filter((e) => !e.sensitive).map((e) => e.id);
function H(e) {
  const o = /* @__PURE__ */ new Set(), t = [];
  for (const s of e) {
    const r = Se[s];
    if (r)
      for (const u of r.keys)
        o.has(u) || (o.add(u), t.push(u));
  }
  return t;
}
const re = {
  enableQuickSearch: "极速搜索",
  theme: "界面主题",
  showWeather: "天气挂件",
  showSites: "常用网站和书签",
  showHomeNews: "AI HOT 资讯",
  showHomePlayer: "音乐播放器",
  showBili: "B站卡片",
  showTodo: "待办卡片",
  showBookmarkPanel: "书签栏",
  singleNewTab: "极速搜索（旧设置）",
  city: "天气城市"
};
function Q(e, o = 0) {
  if (o > 64 || e === null || typeof e != "object") return JSON.stringify(e) ?? "null";
  if (Array.isArray(e)) return `[${e.map((s) => Q(s, o + 1)).join(",")}]`;
  const t = e;
  return `{${Object.keys(t).sort().filter((s) => t[s] !== void 0).map((s) => `${JSON.stringify(s)}:${Q(t[s], o + 1)}`).join(",")}}`;
}
const B = (e) => {
  if (!e || typeof e != "object") return [];
  const o = /* @__PURE__ */ new Set();
  for (const [t, s] of Object.entries(e))
    if (t.startsWith("ghLocalStarGroupsV1:") && s && typeof s == "object") {
      const r = s.groups;
      Array.isArray(r) && r.forEach((u) => {
        u?.name && o.add(u.name);
      });
    }
  return Array.from(o);
};
function we(e, o) {
  const t = [];
  if (!o) return t;
  const s = e || {}, r = Array.isArray(s.quickLinks) ? s.quickLinks : [], u = Array.isArray(o.quickLinks) ? o.quickLinks : [], g = new Map(r.map((p) => [p.url || "", p.title || p.url || ""])), y = new Map(u.map((p) => [p.url || "", p.title || p.url || ""])), f = [], c = [];
  for (const [p, l] of y)
    p && !g.has(p) && f.push(l);
  for (const [p, l] of g)
    p && !y.has(p) && c.push(l);
  if (f.length > 0) {
    const p = f.slice(0, 3).join("、"), l = f.length > 3 ? ` 等共 ${f.length} 个` : "";
    t.push({
      category: "sites",
      categoryLabel: "常用网站",
      action: "added",
      badge: { text: `+${f.length}`, type: "plus" },
      text: `新增了常用网站: ${p}${l}`
    });
  }
  if (c.length > 0) {
    const p = c.slice(0, 3).join("、"), l = c.length > 3 ? ` 等共 ${c.length} 个` : "";
    t.push({
      category: "sites",
      categoryLabel: "常用网站",
      action: "removed",
      badge: { text: `-${c.length}`, type: "minus" },
      text: `移除了常用网站: ${p}${l}`
    });
  }
  const i = new Set(B(s.ghLocalStarGroupsV1)), n = new Set(B(o.ghLocalStarGroupsV1)), a = Array.from(n).filter((p) => !i.has(p)), h = Array.from(i).filter((p) => !n.has(p));
  a.length > 0 && t.push({
    category: "star-groups",
    categoryLabel: "GitHub 收藏",
    action: "added",
    badge: { text: `+${a.length}`, type: "plus" },
    text: `新建了本地分组: ${a.join("、")}`
  }), h.length > 0 && t.push({
    category: "star-groups",
    categoryLabel: "GitHub 收藏",
    action: "removed",
    badge: { text: `-${h.length}`, type: "minus" },
    text: `移除了本地分组: ${h.join("、")}`
  });
  const v = Array.isArray(s.gh_my_repo_groups_v2) ? s.gh_my_repo_groups_v2 : [], m = Array.isArray(o.gh_my_repo_groups_v2) ? o.gh_my_repo_groups_v2 : [], _ = m.filter((p) => !v.includes(p)), k = v.filter((p) => !m.includes(p));
  _.length > 0 && t.push({
    category: "my-repos",
    categoryLabel: "个人仓库",
    action: "added",
    badge: { text: `+${_.length}`, type: "plus" },
    text: `新建了个人仓库分组: ${_.join("、")}`
  }), k.length > 0 && t.push({
    category: "my-repos",
    categoryLabel: "个人仓库",
    action: "removed",
    badge: { text: `-${k.length}`, type: "minus" },
    text: `移除了个人仓库分组: ${k.join("、")}`
  });
  const L = {
    ...re,
    ghUser: "GitHub 账号",
    todoistToken: "Todoist 授权"
  }, A = [];
  for (const [p, l] of Object.entries(L))
    o[p] !== void 0 && s[p] !== void 0 && JSON.stringify(o[p]) !== JSON.stringify(s[p]) && A.push(l);
  if (A.length > 0 && t.push({
    category: "settings",
    categoryLabel: "系统设置",
    action: "modified",
    badge: { text: `±${A.length}`, type: "diff" },
    text: `修改了配置项: ${A.join("、")}`
  }), t.length === 0) {
    const p = [];
    (u.length > 0 || r.length > 0) && p.push(`常用网站 ${u.length} 个（原 ${r.length} 个）`);
    const l = n.size, d = i.size;
    (l > 0 || d > 0) && p.push(`Star 分组 ${l} 个（原 ${d} 个）`), (m.length > 0 || v.length > 0) && p.push(`个人仓库分组 ${m.length} 个（原 ${v.length} 个）`);
    const V = p.length ? `数据概览: ${p.join("，")}` : "两端主要数据结构与配置已对齐";
    t.push({
      category: "other",
      categoryLabel: "对比概览",
      action: "modified",
      text: V
    });
  }
  return t;
}
function Ie(e, o) {
  const t = [], s = e || {}, r = o || {}, u = Array.isArray(s.quickLinks) ? s.quickLinks : [], g = Array.isArray(r.quickLinks) ? r.quickLinks : [], y = new Map(u.map((l) => [l.url || "", l.title || l.url || ""])), f = new Map(g.map((l) => [l.url || "", l.title || l.url || ""])), c = [], i = [];
  for (const [l, d] of f)
    l && !y.has(l) && c.push(d);
  for (const [l, d] of y)
    l && !f.has(l) && i.push(d);
  if (c.length > 0) {
    const l = c.slice(0, 3).join("、"), d = c.length > 3 ? ` 等共 ${c.length} 个` : "";
    t.push({
      category: "sites",
      categoryLabel: "常用网站",
      action: "added",
      badge: { text: `+${c.length} (云端可拉取)`, type: "plus" },
      text: `云端有新网站: ${l}${d}`
    });
  }
  if (i.length > 0) {
    const l = i.slice(0, 3).join("、"), d = i.length > 3 ? ` 等共 ${i.length} 个` : "";
    t.push({
      category: "sites",
      categoryLabel: "常用网站",
      action: "modified",
      badge: { text: `待上传 ${i.length} 项`, type: "minus" },
      text: `本地新加网站 (尚未同步云端): ${l}${d}`
    });
  }
  const n = new Set(B(s.ghLocalStarGroupsV1)), a = new Set(B(r.ghLocalStarGroupsV1)), h = Array.from(a).filter((l) => !n.has(l)), v = Array.from(n).filter((l) => !a.has(l));
  h.length > 0 && t.push({
    category: "star-groups",
    categoryLabel: "GitHub 收藏",
    action: "added",
    badge: { text: `+${h.length} (云端可拉取)`, type: "plus" },
    text: `云端有新分组: ${h.join("、")}`
  }), v.length > 0 && t.push({
    category: "star-groups",
    categoryLabel: "GitHub 收藏",
    action: "modified",
    badge: { text: `待上传 ${v.length} 项`, type: "minus" },
    text: `本地新加分组 (尚未同步云端): ${v.join("、")}`
  });
  const m = Array.isArray(s.gh_my_repo_groups_v2) ? s.gh_my_repo_groups_v2 : [], _ = Array.isArray(r.gh_my_repo_groups_v2) ? r.gh_my_repo_groups_v2 : [], k = _.filter((l) => !m.includes(l)), L = m.filter((l) => !_.includes(l));
  k.length > 0 && t.push({
    category: "my-repos",
    categoryLabel: "个人仓库",
    action: "added",
    badge: { text: `+${k.length} (云端可拉取)`, type: "plus" },
    text: `云端有新仓库分组: ${k.join("、")}`
  }), L.length > 0 && t.push({
    category: "my-repos",
    categoryLabel: "个人仓库",
    action: "modified",
    badge: { text: `待上传 ${L.length} 项`, type: "minus" },
    text: `本地新加仓库分组 (尚未同步云端): ${L.join("、")}`
  });
  const A = [];
  for (const [l, d] of Object.entries(re))
    s[l] !== void 0 && r[l] !== void 0 && JSON.stringify(s[l]) !== JSON.stringify(r[l]) && A.push(`${d} (本地: ${JSON.stringify(s[l])} / 云端: ${JSON.stringify(r[l])})`);
  A.length > 0 && t.push({
    category: "settings",
    categoryLabel: "系统设置",
    action: "modified",
    badge: { text: `±${A.length}`, type: "diff" },
    text: `存在差异的配置项: ${A.join("；")}`
  });
  const p = (l, d, V) => {
    const I = Array.isArray(s[l]) ? s[l] : [], N = Array.isArray(r[l]) ? r[l] : [];
    if (JSON.stringify(I) === JSON.stringify(N)) return;
    const S = (w, j) => w && typeof w == "object" && w.id != null ? String(w.id) : `#${j}:${JSON.stringify(w)}`, E = new Map(I.map((w, j) => [S(w, j), JSON.stringify(w)])), T = new Map(N.map((w, j) => [S(w, j), JSON.stringify(w)]));
    let M = 0, F = 0, q = 0;
    for (const [w, j] of T)
      E.has(w) ? E.get(w) !== j && q++ : M++;
    for (const w of E.keys())
      T.has(w) || F++;
    const G = [];
    M && G.push(`仅云端 ${M} ${V}`), F && G.push(`仅本地 ${F} ${V}`), q && G.push(`内容差异 ${q} ${V}`), G.length || G.push("排序或格式存在差异"), t.push({
      category: "backpack",
      categoryLabel: d,
      action: "modified",
      badge: { text: `本地 ${I.length} / 云端 ${N.length}`, type: "diff" },
      text: `${d}不一致（${G.join("，")}）`
    });
  };
  if (p("logicweaver_prompt_backpack_v1", "提示词背包", "条"), p("logicweaver_saved_articles_v1", "收藏文章", "篇"), t.length === 0) {
    const l = g.length, d = a.size;
    t.push({
      category: "other",
      categoryLabel: "对比结果",
      action: "modified",
      text: `本地与云端数据完全一致（常用网站 ${l} 个，Star 分组 ${d} 个）`
    });
  }
  return t;
}
function be(e, o) {
  const t = e && typeof e == "object" ? e : {}, s = o && typeof o == "object" ? o : {}, r = { ...t, ...s };
  for (const i of ["logicweaver_prompt_backpack_v1", "logicweaver_prompt_backpack_categories_v1", "logicweaver_saved_articles_v1", "logicweaver_saved_article_categories_v1"])
    if (t[i] !== void 0 && s[i] !== void 0 && JSON.stringify(t[i]) !== JSON.stringify(s[i]))
      throw new Error("本机和云端背包内容不同；为避免覆盖或恢复已删除内容，未合并。请先分别导出备份。");
  for (const i of ["lw-rss-channels-v1", "msFavoriteSongs", "digitalEmployeesV1"])
    if (t[i] !== void 0 && s[i] !== void 0 && JSON.stringify(t[i]) !== JSON.stringify(s[i]))
      throw new Error("本机和云端的 RSS 订阅、音乐收藏或数字员工不同，请先选择要保留的数据。");
  delete r.youtubeFavoritesV1, delete r.youtubeFavGroupsV1, delete r.showYouTube;
  const u = Array.isArray(t.quickLinks) ? t.quickLinks : [], g = Array.isArray(s.quickLinks) ? s.quickLinks : [];
  for (const i of ["launcherFolders", "launcherPageLabels", "quickLinkGroupSizes", "launcherFolderPositionV1"]) {
    const n = (a) => a && typeof a == "object" && !Array.isArray(a) ? a : {};
    (t[i] !== void 0 || s[i] !== void 0) && (r[i] = { ...n(t[i]), ...n(s[i]) });
  }
  const y = (i) => {
    const n = i.page || "常用网站", a = r.launcherPageLabels?.[n] || n;
    return JSON.stringify([i.url, a === "默认" ? "常用网站" : a, i.group || "常用网站"]);
  }, f = /* @__PURE__ */ new Map();
  for (const i of [...u, ...g]) {
    if (!i?.url || typeof i.url != "string") continue;
    const n = y(i), a = f.get(n);
    f.set(n, a ? { ...a, ...i, id: a.id || i.id } : { ...i });
  }
  const c = /* @__PURE__ */ new Set();
  if (r.quickLinks = Array.from(f.values()).map((i) => {
    const n = String(i.id || "sync-link");
    let a = n;
    for (let h = 2; c.has(a); h++) a = `${n}-sync-${h}`;
    return c.add(a), { ...i, id: a };
  }), (t.launcherPages !== void 0 || s.launcherPages !== void 0 || r.quickLinks.length) && (r.launcherPages = Array.from(/* @__PURE__ */ new Set([
    ...Array.isArray(t.launcherPages) ? t.launcherPages : [],
    ...Array.isArray(s.launcherPages) ? s.launcherPages : [],
    ...r.quickLinks.map((i) => i.page || "常用网站"),
    ...Object.values(r.launcherFolders || {}).map((i) => i?.page || "常用网站")
  ]))), t.ghLocalStarGroupsV1 || s.ghLocalStarGroupsV1) {
    const i = typeof t.ghLocalStarGroupsV1 == "object" && t.ghLocalStarGroupsV1 && !Array.isArray(t.ghLocalStarGroupsV1) ? t.ghLocalStarGroupsV1 : {}, n = typeof s.ghLocalStarGroupsV1 == "object" && s.ghLocalStarGroupsV1 && !Array.isArray(s.ghLocalStarGroupsV1) ? s.ghLocalStarGroupsV1 : {}, a = { ...i, ...n }, h = /* @__PURE__ */ new Set([...Object.keys(i), ...Object.keys(n)]);
    for (const v of h) {
      const m = i[v], _ = n[v];
      if (m && _ && typeof m == "object" && typeof _ == "object") {
        const k = /* @__PURE__ */ new Map(), L = Array.isArray(m.groups) ? m.groups : [], A = Array.isArray(_.groups) ? _.groups : [];
        L.forEach((S) => {
          S?.id && k.set(S.id, { ...S });
        }), A.forEach((S) => {
          S?.id && (k.has(S.id) ? k.set(S.id, { ...k.get(S.id), ...S }) : k.set(S.id, { ...S }));
        });
        const p = m.memberships && typeof m.memberships == "object" && !Array.isArray(m.memberships) ? m.memberships : {}, l = _.memberships && typeof _.memberships == "object" && !Array.isArray(_.memberships) ? _.memberships : {}, d = { ...p };
        for (const [S, E] of Object.entries(l)) {
          const T = Array.isArray(d[S]) ? d[S] : [], M = Array.isArray(E) ? E : [];
          T.length > 0 ? d[S] = T : d[S] = M;
        }
        const V = Array.isArray(m.sections) ? m.sections : [], I = Array.isArray(_.sections) ? _.sections : [], N = Array.from(/* @__PURE__ */ new Set([...V, ...I]));
        a[v] = {
          version: 1,
          owner: m.owner || _.owner,
          groups: Array.from(k.values()),
          memberships: d,
          sections: N.length ? N : ["默认"],
          activeSection: _.activeSection || m.activeSection || "默认"
        };
      }
    }
    r.ghLocalStarGroupsV1 = a;
  }
  if (t.gh_my_repo_groups_v2 || s.gh_my_repo_groups_v2) {
    const i = Array.isArray(t.gh_my_repo_groups_v2) ? t.gh_my_repo_groups_v2 : [], n = Array.isArray(s.gh_my_repo_groups_v2) ? s.gh_my_repo_groups_v2 : [];
    r.gh_my_repo_groups_v2 = Array.from(/* @__PURE__ */ new Set([...i, ...n]));
  }
  if (t.gh_my_repo_groups_map_v2 || s.gh_my_repo_groups_map_v2) {
    const i = typeof t.gh_my_repo_groups_map_v2 == "object" && t.gh_my_repo_groups_map_v2 && !Array.isArray(t.gh_my_repo_groups_map_v2) ? t.gh_my_repo_groups_map_v2 : {}, n = typeof s.gh_my_repo_groups_map_v2 == "object" && s.gh_my_repo_groups_map_v2 && !Array.isArray(s.gh_my_repo_groups_map_v2) ? s.gh_my_repo_groups_map_v2 : {}, a = { ...i };
    for (const [h, v] of Object.entries(n)) {
      const m = Array.isArray(a[h]) ? a[h] : [], _ = Array.isArray(v) ? v : [];
      a[h] = Array.from(/* @__PURE__ */ new Set([...m, ..._]));
    }
    r.gh_my_repo_groups_map_v2 = a;
  }
  return r;
}
function Y(e) {
  if (!Array.isArray(e) || e.some((o) => !O(o) || typeof o.id != "string"))
    throw new b("数字员工配置格式无效，未生成不完整的备份");
  return e.map((o) => {
    const { lastRunAt: t, nextEligibleAt: s, lastError: r, ...u } = o;
    return { ...u, enabled: !1 };
  });
}
function ve(e, o) {
  const t = Y(e), s = new Map((Array.isArray(o) ? o : []).filter(O).map((r) => [r.id, r]));
  return t.map((r) => {
    const u = s.get(r.id);
    if (!u) return r;
    const g = { ...r, enabled: u.enabled === !0 };
    for (const y of ["lastRunAt", "nextEligibleAt", "lastError"])
      Object.hasOwn(u, y) && (g[y] = u[y]);
    return g;
  });
}
const ke = [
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
  "defaultSitesView",
  "sitesTransparency",
  "weatherTransparency",
  "newsTransparency",
  "playerTransparency",
  "searchEngine",
  "dockPosition",
  "theme"
], Ae = "customShortcuts", Oe = "searchIgnoredBookmarkFolders", Le = "customNewtabAvatar", Ve = "customAvatar", $ = [
  ...ke,
  Ae,
  Oe,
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
  "launcherGroups",
  "launcherFolders",
  "quickLinks",
  "quickLinkGroupSizes",
  "launcherPages",
  "launcherPageLabels",
  "launcherActivePage",
  "launcherFolderPositionV1",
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
  Le,
  Ve
];
function je(e) {
  return z(e, $);
}
const U = [
  "logicweaver_prompt_backpack_v1",
  "logicweaver_prompt_backpack_categories_v1",
  "logicweaver_saved_articles_v1",
  "logicweaver_saved_article_categories_v1"
], J = /* @__PURE__ */ new Set([
  "quickLinks",
  "quickLinkGroupSizes",
  "launcherFolders",
  "launcherPages",
  "launcherPageLabels",
  "launcherActivePage",
  "quickLinksReady"
]);
async function se() {
  if (K()) {
    const o = await x(null), t = {};
    for (const r of $)
      o[r] !== void 0 && (t[r] = o[r]);
    const s = Object.keys(o).filter((r) => r.startsWith("ghLocalStarGroupsV1:"));
    if (s.length) {
      const r = {};
      for (const u of s) r[u] = o[u];
      t.ghLocalStarGroupsV1 = r;
    }
    if (t.digitalEmployeesV1 !== void 0 && (t.digitalEmployeesV1 = Y(t.digitalEmployeesV1)), typeof localStorage < "u") {
      const r = ["ghUser", "ghToken", "todoistToken", "googleCalendarSessionTokenV1", "lw_webdav_config", "biliRadioSeriesV1", "gh_my_repo_groups_v2", "gh_my_repo_groups_map_v2", ...U];
      for (const g of r)
        if (t[g] === void 0) {
          const y = localStorage.getItem(g) ?? (g === "biliRadioSeriesV1" ? localStorage.getItem("lw_backup_bili_radio_series") : null);
          if (y !== null)
            try {
              t[g] = JSON.parse(y);
            } catch {
              t[g] = y;
            }
        }
      const u = Object.keys(localStorage).filter((g) => g.startsWith("ghLocalStarGroupsV1:"));
      if (u.length && !t.ghLocalStarGroupsV1) {
        const g = {};
        for (const y of u) {
          const f = localStorage.getItem(y);
          if (f)
            try {
              g[y] = JSON.parse(f);
            } catch {
              g[y] = f;
            }
        }
        Object.keys(g).length && (t.ghLocalStarGroupsV1 = g);
      }
      for (const g of ["lw-rss-channels-v1", "lw-rss-selected-v1"]) {
        const y = localStorage.getItem(g);
        if (y === null) {
          delete t[g];
          continue;
        }
        if (g === "lw-rss-selected-v1") t[g] = y;
        else
          try {
            t[g] = JSON.parse(y);
          } catch {
            throw new b("RSS 订阅数据格式无效，未生成备份");
          }
      }
      for (const g of J) {
        if (!$.includes(g)) continue;
        if (t[g] === void 0) {
          const f = localStorage.getItem(`logicweaver:${g}`) ?? localStorage.getItem(g);
          if (f)
            try {
              const c = JSON.parse(f);
              c !== void 0 && (!Array.isArray(c) || c.length > 0) && (t[g] = c);
            } catch {
            }
        }
      }
    }
    return t;
  }
  if (typeof localStorage > "u") throw new Error("本地存储不可用");
  const e = {};
  for (const o of $) {
    const t = (J.has(o) ? localStorage.getItem(`logicweaver:${o}`) : null) ?? localStorage.getItem(o);
    if (t !== null)
      try {
        e[o] = JSON.parse(t);
      } catch {
        e[o] = t;
      }
  }
  return e.digitalEmployeesV1 !== void 0 && (e.digitalEmployeesV1 = Y(e.digitalEmployeesV1)), e;
}
async function Te(e, o = {}) {
  const t = o.modules?.length ? H(o.modules) : $, s = te(e, t, o);
  let r = { ...s.sanitized };
  if (o.merge) {
    const c = await se(), i = be(c, r);
    r = Object.fromEntries(
      Object.keys(r).filter((n) => Object.hasOwn(i, n)).map((n) => [n, i[n]])
    );
  }
  const u = U.slice(0, 2).some((c) => Object.hasOwn(r, c)), g = U.slice(2).some((c) => Object.hasOwn(r, c)), y = [u && ce, g && le].filter((c) => !!c), f = y.map((c) => `tab-project:backpack:${c}`);
  if (Object.hasOwn(r, "quickLinks") && (r.quickLinksReady = !0), K()) {
    const c = async () => {
      o.beforeCommit && await o.beforeCommit();
      const i = { ...r };
      if (Object.hasOwn(r, "digitalEmployeesV1")) {
        const n = await x("digitalEmployeesV1");
        i.digitalEmployeesV1 = ve(r.digitalEmployeesV1, n.digitalEmployeesV1), i.digitalEmployeeOrganizerSeededV1 = !0;
      }
      if (y.length) {
        const n = await x(y);
        for (const a of y) {
          const h = ae(n[a]);
          if (h >= Number.MAX_SAFE_INTEGER) throw new b("背包版本号已耗尽，未恢复数据");
          i[a] = h + 1;
        }
      }
      await D(i);
    };
    if (f.length) {
      if (typeof navigator > "u" || !navigator.locks) throw new b("浏览器缺少背包写入锁或收藏写入锁，未恢复任何数据");
      const i = async (n) => {
        if (n >= f.length) return c();
        await navigator.locks.request(f[n], () => i(n + 1));
      };
      await i(0);
    } else await c();
    if (r.ghLocalStarGroupsV1 && typeof r.ghLocalStarGroupsV1 == "object") {
      const i = r.ghLocalStarGroupsV1, n = {};
      for (const [a, h] of Object.entries(i))
        if (a.startsWith("ghLocalStarGroupsV1:") && (n[a] = h, typeof localStorage < "u"))
          try {
            localStorage.setItem(a, JSON.stringify(h));
          } catch {
          }
      if (typeof i.owner == "string" && i.owner) {
        const a = `ghLocalStarGroupsV1:${i.owner}`;
        if (n[a] = i, typeof localStorage < "u")
          try {
            localStorage.setItem(a, JSON.stringify(i));
          } catch {
          }
      }
      Object.keys(n).length && await D(n).catch(() => {
      });
    }
    if (typeof localStorage < "u")
      for (const [i, n] of Object.entries(r))
        try {
          const a = JSON.stringify(n);
          J.has(i) && localStorage.setItem(`logicweaver:${i}`, a), localStorage.setItem(i, (i === "theme" || i === "lw-rss-selected-v1") && typeof n == "string" ? n : a);
        } catch {
        }
  } else {
    if (f.length) throw new b("当前环境无法安全恢复背包，未修改数据");
    if (o.beforeCommit && await o.beforeCommit(), typeof localStorage > "u") throw new Error("本地存储不可用");
    const c = Object.entries(r).flatMap(([n, a]) => {
      const h = (n === "theme" || n === "lw-rss-selected-v1") && typeof a == "string" ? a : JSON.stringify(a);
      return J.has(n) ? [[n, h], [`logicweaver:${n}`, h]] : [[n, h]];
    }), i = new Map(c.map(([n]) => [n, localStorage.getItem(n)]));
    try {
      for (const [n, a] of c) localStorage.setItem(n, a);
    } catch {
      let n = !0;
      for (const [a, h] of i)
        try {
          h === null ? localStorage.removeItem(a) : localStorage.setItem(a, h);
        } catch {
          n = !1;
        }
      throw new Error(n ? "恢复失败，已回滚本次写入；请检查本地存储空间" : "恢复失败且部分数据无法回滚，请勿继续编辑，先检查本地存储与备份");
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
function X(e, o) {
  let t = 0;
  for (const s of e) {
    if (!Object.hasOwn(o, s)) continue;
    const r = o[s];
    Array.isArray(r) ? t += r.length : r && typeof r == "object" ? t += Object.keys(r).length || 1 : t += 1;
  }
  return t;
}
async function Me(e) {
  let o = null;
  if (typeof e == "string")
    try {
      const f = JSON.parse(e);
      f && typeof f == "object" && !Array.isArray(f) && (o = f);
    } catch {
    }
  else e && typeof e == "object" && !Array.isArray(e) && (o = e);
  const t = te(e, $, { allowCredentials: !0 }), s = t.sanitized, r = await se(), u = [];
  for (const f of W) {
    const c = f.keys.filter((i) => Object.hasOwn(s, i));
    c.length && u.push({
      id: f.id,
      label: f.label,
      description: f.description,
      keyCount: c.length,
      itemCount: X(c, s),
      existingItemCount: X(c, r),
      sensitive: f.sensitive
    });
  }
  const g = [...P].some((f) => Object.hasOwn(s, f));
  return {
    scope: o?.backupKind === "modules" || Array.isArray(o?.modules) ? "modules" : "full",
    clientDevice: t.clientDevice,
    deviceName: typeof o?.deviceName == "string" ? o.deviceName : void 0,
    exportedAt: typeof o?.exportedAt == "string" ? o.exportedAt : void 0,
    credentialsIncluded: o?.credentialsIncluded === !0 || g,
    totalKeys: t.count,
    byteLength: t.byteLength,
    modules: u
  };
}
const Z = "lw_last_synced_snapshot_v1";
async function Ce(e, o, t) {
  const s = o || await de(), r = t?.modules?.length ? [...t.modules] : void 0, u = r ? Object.fromEntries(
    H(r).filter((c) => Object.hasOwn(e, c)).map((c) => [c, e[c]])
  ) : e, g = r ? z(u, H(r)).sanitized : je(u).sanitized;
  let y = [];
  if (!r) {
    let c = null;
    if (typeof localStorage < "u") {
      const a = localStorage.getItem(Z);
      if (a)
        try {
          c = JSON.parse(a);
        } catch {
        }
    }
    const i = Object.fromEntries(Object.entries(g).filter(([a]) => !P.has(a))), n = c && Object.fromEntries(Object.entries(c).filter(([a]) => !P.has(a)));
    if (y = we(n, i), typeof localStorage < "u")
      try {
        localStorage.setItem(Z, JSON.stringify(i));
      } catch {
      }
  }
  const f = !!(r?.includes("credentials") && [...P].some((c) => Object.hasOwn(g, c)));
  return {
    formatVersion: ee,
    clientDevice: s.os === "macOS" ? "macOS" : s.os === "Windows" ? "Windows" : "PC",
    deviceId: s.deviceId,
    deviceName: s.deviceName,
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    backupKind: r ? "modules" : "preferences",
    ...r ? { modules: r } : {},
    credentialsIncluded: f,
    ...r ? {} : { changeSummary: y },
    settings: g
  };
}
export {
  U as B,
  $e as N,
  $ as S,
  Ge as a,
  Ce as b,
  Q as c,
  b as d,
  je as e,
  Te as f,
  W as g,
  Ie as h,
  O as i,
  Me as j,
  be as m,
  te as p,
  se as r
};
