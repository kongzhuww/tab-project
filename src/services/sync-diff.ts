import { isPortableStarGroupKey, SENSITIVE_SYNC_KEYS, SYNC_ALL_FIELD_LABELS, SYNC_DIFF_SETTING_LABELS, canonicalJson } from "./sync-schema";
import type { PageTransitionStyle } from "../core/page-transition-style";
import { mergeThreeWay, type SyncConflictItem } from "./sync-three-way";
import { extractShardSettings, SYNC_SHARDS, type SyncShardId } from "./webdav-shards";

/**
 * 同步快照差异与两端比对分析器 (Sync Snapshot Diff & Comparison Analyzer)
 * 纯函数：比对两份配置字典，自动提取出人类易读的模块化改动日志或两端双向对比
 */

// Only "same" verifies contents. "indexed" compares local file digests with the cloud index.
export type SyncCheck = {
  state: 'same' | 'indexed' | 'different' | 'missingLocal' | 'missingCloud' | 'empty' | 'disabled' | 'failed' | 'unordered';
  count?: number;
};

export interface ChangeSummary {
  category:
    | "star-groups"
    | "my-repos"
    | "backpack"
    | "settings"
    | "bilibili"
    | "rss"
    | "plugins"
    | "employees"
    | "todoist"
    | "credentials"
    | "other";
  categoryLabel: string;
  action: "added" | "removed" | "modified";
  badge?: {
    text: string;
    type: "plus" | "minus" | "diff"; // plus -> 绿色 (+N), minus -> 红色 (-N), diff -> 橙/蓝色 (±N)
  };
  text: string;
}

const extractStarGroupNames = (obj: any): string[] => {
  if (!obj || typeof obj !== "object") return [];
  const names = new Set<string>();
  for (const [k, v] of Object.entries(obj)) {
    if (isPortableStarGroupKey(k) && v && typeof v === "object") {
      const groups = (v as any).groups;
      if (Array.isArray(groups)) {
        groups.forEach((g: any) => { if (g?.name) names.add(g.name); });
      }
    }
  }
  return Array.from(names);
};

/**
 * 计算一次备份本身的单向变更记录（上一次备份快照 -> 本次新备份快照）
 */
export function computeConfigDiff(
  previous: Record<string, any> | null | undefined,
  current: Record<string, any> | null | undefined
): ChangeSummary[] {
  const changes: ChangeSummary[] = [];
  if (!current) return changes;
  const prev = previous || {};

  // 1. Star 本地分组 (ghLocalStarGroupsV1)
  const prevStarGroups = new Set(extractStarGroupNames(prev.ghLocalStarGroupsV1));
  const currStarGroups = new Set(extractStarGroupNames(current.ghLocalStarGroupsV1));

  const addedStarGroups = Array.from(currStarGroups).filter(g => !prevStarGroups.has(g));
  const removedStarGroups = Array.from(prevStarGroups).filter(g => !currStarGroups.has(g));

  if (addedStarGroups.length > 0) {
    changes.push({
      category: "star-groups",
      categoryLabel: "GitHub 收藏",
      action: "added",
      badge: { text: `+${addedStarGroups.length}`, type: "plus" },
      text: `新建了本地分组: ${addedStarGroups.join("、")}`
    });
  }
  if (removedStarGroups.length > 0) {
    changes.push({
      category: "star-groups",
      categoryLabel: "GitHub 收藏",
      action: "removed",
      badge: { text: `-${removedStarGroups.length}`, type: "minus" },
      text: `移除了本地分组: ${removedStarGroups.join("、")}`
    });
  }

  // 3. 个人仓库分组 (gh_my_repo_groups_v2)
  const prevMyRepoGroups: string[] = Array.isArray(prev.gh_my_repo_groups_v2) ? prev.gh_my_repo_groups_v2 : [];
  const currMyRepoGroups: string[] = Array.isArray(current.gh_my_repo_groups_v2) ? current.gh_my_repo_groups_v2 : [];
  const addedMyGroups = currMyRepoGroups.filter(g => !prevMyRepoGroups.includes(g));
  const removedMyGroups = prevMyRepoGroups.filter(g => !currMyRepoGroups.includes(g));

  if (addedMyGroups.length > 0) {
    changes.push({
      category: "my-repos",
      categoryLabel: "个人仓库",
      action: "added",
      badge: { text: `+${addedMyGroups.length}`, type: "plus" },
      text: `新建了个人仓库分组: ${addedMyGroups.join("、")}`
    });
  }
  if (removedMyGroups.length > 0) {
    changes.push({
      category: "my-repos",
      categoryLabel: "个人仓库",
      action: "removed",
      badge: { text: `-${removedMyGroups.length}`, type: "minus" },
      text: `移除了个人仓库分组: ${removedMyGroups.join("、")}`
    });
  }

  // 4. 基础设置与模块开关变化
  const basicKeys: Record<string, string> = {
    ...SYNC_DIFF_SETTING_LABELS,
    ghUser: "GitHub 账号",
    todoistToken: "Todoist 授权"
  };

  const modifiedSettings: string[] = [];
  for (const [key, label] of Object.entries(basicKeys)) {
    if (current[key] !== undefined && prev[key] !== undefined && JSON.stringify(current[key]) !== JSON.stringify(prev[key])) {
      modifiedSettings.push(label);
    }
  }

  if (modifiedSettings.length > 0) {
    changes.push({
      category: "settings",
      categoryLabel: "系统设置",
      action: "modified",
      badge: { text: `±${modifiedSettings.length}`, type: "diff" },
      text: `修改了配置项: ${modifiedSettings.join("、")}`
    });
  }

  // 5. 兜底统计概览
  if (changes.length === 0) {
    const details: string[] = [];
    const currStarCount = currStarGroups.size;
    const prevStarCount = prevStarGroups.size;
    if (currStarCount > 0 || prevStarCount > 0) {
      details.push(`Star 分组 ${currStarCount} 个（原 ${prevStarCount} 个）`);
    }
    if (currMyRepoGroups.length > 0 || prevMyRepoGroups.length > 0) {
      details.push(`个人仓库分组 ${currMyRepoGroups.length} 个（原 ${prevMyRepoGroups.length} 个）`);
    }

    const summaryDetail = details.length ? `数据概览: ${details.join("，")}` : "两端主要数据结构与配置已对齐";
    changes.push({
      category: "other",
      categoryLabel: "对比概览",
      action: "modified",
      text: summaryDetail
    });
  }

  return changes;
}

/**
 * 现场双向比对：比对当前本地状态与云端状态的客观真实差异
 * 统一站在【当前这台设备（本地）】的角度：
 * - 🟩 绿色 [+N 云端新增项]：云端独有，拉取后本地将补入这些新内容
 * - 🟥 红色 [待上传 N 项]：本地独有，云端还没有，点击“上传到云端”后将同步上去
 */
export function compareLocalAndRemote(
  local: Record<string, any> | null | undefined,
  remote: Record<string, any> | null | undefined
): ChangeSummary[] {
  const summaries: ChangeSummary[] = [];
  const loc = local || {};
  const rem = remote || {};

  // 1. Star 分组差异
  const localStarGroups = new Set(extractStarGroupNames(loc.ghLocalStarGroupsV1));
  const remoteStarGroups = new Set(extractStarGroupNames(rem.ghLocalStarGroupsV1));

  const onlyRemoteStars = Array.from(remoteStarGroups).filter(g => !localStarGroups.has(g));
  const onlyLocalStars = Array.from(localStarGroups).filter(g => !remoteStarGroups.has(g));

  if (onlyRemoteStars.length > 0) {
    summaries.push({
      category: "star-groups",
      categoryLabel: "GitHub 收藏",
      action: "added",
      badge: { text: `+${onlyRemoteStars.length} (云端可拉取)`, type: "plus" },
      text: `云端有新分组: ${onlyRemoteStars.join("、")}`
    });
  }
  if (onlyLocalStars.length > 0) {
    summaries.push({
      category: "star-groups",
      categoryLabel: "GitHub 收藏",
      action: "modified",
      badge: { text: `待上传 ${onlyLocalStars.length} 项`, type: "minus" },
      text: `本地新加分组 (尚未同步云端): ${onlyLocalStars.join("、")}`
    });
  }

  // 3. 个人仓库分组
  const localMyGroups: string[] = Array.isArray(loc.gh_my_repo_groups_v2) ? loc.gh_my_repo_groups_v2 : [];
  const remoteMyGroups: string[] = Array.isArray(rem.gh_my_repo_groups_v2) ? rem.gh_my_repo_groups_v2 : [];
  const onlyRemoteMy = remoteMyGroups.filter(g => !localMyGroups.includes(g));
  const onlyLocalMy = localMyGroups.filter(g => !remoteMyGroups.includes(g));

  if (onlyRemoteMy.length > 0) {
    summaries.push({
      category: "my-repos",
      categoryLabel: "个人仓库",
      action: "added",
      badge: { text: `+${onlyRemoteMy.length} (云端可拉取)`, type: "plus" },
      text: `云端有新仓库分组: ${onlyRemoteMy.join("、")}`
    });
  }
  if (onlyLocalMy.length > 0) {
    summaries.push({
      category: "my-repos",
      categoryLabel: "个人仓库",
      action: "modified",
      badge: { text: `待上传 ${onlyLocalMy.length} 项`, type: "minus" },
      text: `本地新加仓库分组 (尚未同步云端): ${onlyLocalMy.join("、")}`
    });
  }

  // 4. 设置项差异
  const diffSettings: string[] = [];
  const onlyLocalDefaults: string[] = [];
  const onlyRemoteDefaults: string[] = [];
  for (const [key, label] of Object.entries(SYNC_DIFF_SETTING_LABELS)) {
    const hasLoc = loc[key] !== undefined;
    const hasRem = rem[key] !== undefined;
    if ((hasLoc || hasRem) && canonicalJson(loc[key] ?? null) !== canonicalJson(rem[key] ?? null)) {
      if (hasLoc && hasRem) {
        diffSettings.push(`${label} (本地: ${JSON.stringify(loc[key])} / 云端: ${JSON.stringify(rem[key])})`);
      } else if (hasLoc) {
        onlyLocalDefaults.push(label);
      } else {
        onlyRemoteDefaults.push(label);
      }
    }
  }
  if (onlyLocalDefaults.length > 0) {
    diffSettings.push(
      onlyLocalDefaults.length <= 3
        ? `仅本地新增: ${onlyLocalDefaults.join("、")}`
        : `仅本地新增 ${onlyLocalDefaults.length} 项配置（${onlyLocalDefaults.slice(0, 2).join("、")}等）`
    );
  }
  if (onlyRemoteDefaults.length > 0) {
    diffSettings.push(
      onlyRemoteDefaults.length <= 3
        ? `仅云端新增: ${onlyRemoteDefaults.join("、")}`
        : `仅云端新增 ${onlyRemoteDefaults.length} 项配置（${onlyRemoteDefaults.slice(0, 2).join("、")}等）`
    );
  }

  if (diffSettings.length > 0) {
    summaries.push({
      category: "settings",
      categoryLabel: "系统设置",
      action: "modified",
      badge: { text: `±${diffSettings.length}`, type: "diff" },
      text: `存在差异的配置项: ${diffSettings.join("；")}`
    });
  }

  // 4.5 背包内容（提示词 & 收藏文章）双向差异
  const compareCollectionByKey = (
    key: string,
    category: ChangeSummary["category"],
    label: string,
    unit: string,
    getId: (item: any, idx: number) => string
  ) => {
    if (loc[key] === undefined && rem[key] === undefined) return;
    const lArr = Array.isArray(loc[key]) ? loc[key] : [];
    const rArr = Array.isArray(rem[key]) ? rem[key] : [];
    if (canonicalJson(lArr) === canonicalJson(rArr)) return;
    const lMap = new Map(lArr.map((it: any, idx: number) => [getId(it, idx), canonicalJson(it)]));
    const rMap = new Map(rArr.map((it: any, idx: number) => [getId(it, idx), canonicalJson(it)]));
    let onlyRemote = 0;
    let onlyLocal = 0;
    let edited = 0;
    for (const [id, rJson] of rMap) {
      if (!lMap.has(id)) onlyRemote++;
      else if (lMap.get(id) !== rJson) edited++;
    }
    for (const id of lMap.keys()) {
      if (!rMap.has(id)) onlyLocal++;
    }
    const parts: string[] = [];
    if (onlyRemote) parts.push(`仅云端 ${onlyRemote} ${unit}`);
    if (onlyLocal) parts.push(`仅本地 ${onlyLocal} ${unit}`);
    if (edited) parts.push(`内容差异 ${edited} ${unit}`);
    if (!parts.length) parts.push("排序或格式存在差异");
    summaries.push({
      category,
      categoryLabel: label,
      action: "modified",
      badge: { text: `本地 ${lArr.length} / 云端 ${rArr.length}`, type: "diff" },
      text: `${label}不一致（${parts.join("，")}）`
    });
  };

  const defaultId = (item: any, idx: number) =>
    item && typeof item === "object" && item.id != null ? String(item.id) : `#${idx}:${canonicalJson(item)}`;

  compareCollectionByKey("logicweaver_prompt_backpack_v1", "backpack", "提示词背包", "条", defaultId);
  compareCollectionByKey("logicweaver_saved_articles_v1", "backpack", "收藏文章", "篇", defaultId);
  compareCollectionByKey(
    "lw-rss-channels-v1",
    "rss",
    "RSS 订阅频道",
    "个",
    (item, idx) => (item && typeof item === "object" && item.url ? String(item.url) : defaultId(item, idx))
  );
  compareCollectionByKey(
    "tab_project_installed_web_plugins_v1",
    "plugins",
    "外部网页插件",
    "个",
    (item, idx) => (item?.manifest?.id ? String(item.manifest.id) : defaultId(item, idx))
  );
  compareCollectionByKey("digitalEmployeesV1", "employees", "数字员工", "个", defaultId);
  compareCollectionByKey("tab_project_search_slots", "settings", "搜索引擎槽位", "个", defaultId);

  const checkModuleKeysDiff = (
    category: ChangeSummary["category"],
    categoryLabel: string,
    entries: readonly [string, string][]
  ) => {
    const changed = entries
      .filter(([key]) => (loc[key] !== undefined || rem[key] !== undefined) && canonicalJson(loc[key] ?? null) !== canonicalJson(rem[key] ?? null))
      .map(([, label]) => label);
    if (!changed.length) return;
    summaries.push({
      category,
      categoryLabel,
      action: "modified",
      badge: { text: `±${changed.length}`, type: "diff" },
      text: `${categoryLabel}存在差异: ${changed.join("、")}`
    });
  };

  checkModuleKeysDiff("star-groups", "GitHub 扩展", [
    ["ghRepoRemarksV1", "仓库备注"],
    ["gh_my_repo_groups_map_v2", "个人仓库归属"],
    ["ghSidebarTileOrderV1", "侧栏排序"],
    ["ghFolderRepoOrderV1", "分组仓库排序"],
    ["ghFolderSizesV1", "分组卡片尺寸"]
  ]);
  checkModuleKeysDiff("bilibili", "B 站工作台", [
    ["foTree", "收藏夹目录树"],
    ["biliFollowingGroupsV1", "关注分组"],
    ["biliSubCustomChannelsV1", "自定义订阅频道"],
    ["biliRadioSeriesV1", "电台系列"]
  ]);
  checkModuleKeysDiff("todoist", "Todoist 扩展配置", [
    ["todoist_task_start_dates", "任务开始日期"],
    ["todoist_github_task_target_v1", "GitHub 投递目标"],
    ["googleTodoistCalendarLinksV1", "Google 日历关联"],
    ["todoist_reminder_v2", "本地任务提醒"]
  ]);
  checkModuleKeysDiff("settings", "快捷导航与外观", [
    ["customShortcuts", "自定义快捷键"],
    ["searchIgnoredBookmarkFolders", "搜索排除目录"],
    ["bookmarkFolderSizesV1", "书签文件夹尺寸"],
    ["logicweaver_installed_dock_modules", "Dock 启用模块"],
    ["logicweaver_dock_custom_order", "Dock 自定义排序"],
    ["heroCustomMottoV1", "自定义标语"],
    ["heroBackground", "当前壁纸"],
    ["byokProviderPrefsV1", "AI 模型偏好"],
    ["msFavoriteSongs", "音乐收藏"]
  ]);

  const credChanged = [...SENSITIVE_SYNC_KEYS].filter(
    (key) => (loc[key] !== undefined || rem[key] !== undefined) && canonicalJson(loc[key] ?? null) !== canonicalJson(rem[key] ?? null)
  );
  if (credChanged.length > 0 || ((loc.ghUser !== undefined || rem.ghUser !== undefined) && canonicalJson(loc.ghUser ?? null) !== canonicalJson(rem.ghUser ?? null))) {
    summaries.push({
      category: "credentials",
      categoryLabel: "账号与凭据",
      action: "modified",
      badge: { text: "有变更", type: "diff" },
      text: "账号连接或 API 凭据存在差异（为保护隐私不展示明文内容）"
    });
  }

  // 5. 兜底概览
  if (summaries.length === 0) {
    const totalStars = remoteStarGroups.size;
    summaries.push({
      category: "other",
      categoryLabel: "对比结果",
      action: "modified",
      text: `本地与云端已纳入同步的所有模块数据完全一致（Star 分组 ${totalStars} 个）`
    });
  }

  return summaries;
}

export type ShardSyncState = "aligned" | "local-ahead" | "remote-ahead" | "both-changed" | "conflict";

export interface FriendlyConflictItem {
  title: string;
  detail: string;
}

export interface ShardSyncStatusRow {
  shardId: SyncShardId;
  label: string;
  state: ShardSyncState;
  summary: string;
  localItemCount: number;
  remoteItemCount: number;
  conflicts: SyncConflictItem[];
  conflictItems: FriendlyConflictItem[];
}

const SHORTCUT_SUB_LABELS: Record<string, string> = {
  bookmarks: "书签面板",
  todoist: "Todoist 待办",
  bilibili: "B 站",
  github: "GitHub",
  ai: "AI 助手",
  search: "极速搜索",
  settings: "设置",
  music: "音乐播放器",
  siren: "塞壬唱片",
  wallpaper: "壁纸管理",
  stickers: "表情包",
  sync: "同步设置"
};

const VALUE_HUMAN_MAP: Record<string, Record<string, string>> = {
  theme: { light: "浅色", dark: "深色", auto: "跟随系统", obsidian: "深邃黑" },
  app_language: { zh: "简体中文", en: "English" },
  dockPosition: { bottom: "底部", left: "左侧", right: "右侧", top: "顶部" },
  bili_radio_mode: { order: "顺序播放", one: "单曲循环", shuffle: "随机播放" },
  startupAnimationStyle: { endfield: "终末地风格", rhinelab: "莱茵生命", astra: "孤星 · Ad Astra", minimal: "极简风格", none: "无" },
  pageTransitionStyle: { fade: "淡入", rise: "上浮", slide: "滑入", zoom: "缩放" } satisfies Record<PageTransitionStyle, string>
};

function formatHumanValue(key: string, val: unknown): string {
  if (val === undefined || val === null || val === "") return "未设置";
  if (typeof val === "boolean") return val ? "开启" : "关闭";
  if (typeof val === "number") return String(val);
  if (typeof val === "string") {
    const mapped = VALUE_HUMAN_MAP[key]?.[val];
    if (mapped) return mapped;
    if (val.startsWith("data:") || val.length > 36) return "已自定义内容";
    if (val === "assets/newtab-mountains.avif" || val === "assets/newtab-mountains.png") return "默认雪山壁纸";
    return val;
  }
  if (Array.isArray(val)) return `共 ${val.length} 项`;
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if (key === "heroBackground") {
      if (obj.type === "none") return "纯色/无壁纸";
      if (typeof obj.name === "string" && obj.name) return obj.name;
      if (typeof obj.title === "string" && obj.title) return obj.title;
      return "自定义壁纸";
    }
    if (typeof obj.title === "string" && obj.title) return obj.title;
    if (typeof obj.name === "string" && obj.name) return obj.name;
    return `共 ${Object.keys(obj).length} 项`;
  }
  return String(val);
}

export function describeConflictForUser(conflict: SyncConflictItem): FriendlyConflictItem {
  const rootKey = conflict.key.split(":")[0];
  let title = SYNC_ALL_FIELD_LABELS[conflict.key] || SYNC_ALL_FIELD_LABELS[rootKey] || conflict.key;

  if (conflict.key === "customShortcuts" && conflict.itemId) {
    title = `${title}（${SHORTCUT_SUB_LABELS[conflict.itemId] || conflict.itemId}）`;
  } else if (conflict.itemId) {
    const lv = conflict.localValue as Record<string, unknown> | undefined;
    const rv = conflict.remoteValue as Record<string, unknown> | undefined;
    const itemTitle =
      (typeof lv?.title === "string" && lv.title) ||
      (typeof rv?.title === "string" && rv.title) ||
      (typeof lv?.name === "string" && lv.name) ||
      (typeof rv?.name === "string" && rv.name) ||
      conflict.itemId;
    title = `${title} · ${itemTitle}`;
  }

  if (conflict.reason === "connection-mismatch") {
    return { title, detail: "这台电脑和云端绑定了不同的账号" };
  }
  if (conflict.reason === "delete-vs-modify") {
    if (conflict.localValue === undefined) {
      return { title, detail: "这台电脑已删除，但云端有新改动" };
    }
    return { title, detail: "云端已删除，但这台电脑有新改动" };
  }
  if (SENSITIVE_SYNC_KEYS.has(rootKey)) {
    return { title, detail: "这台电脑与云端的凭据内容不同" };
  }
  const lText = formatHumanValue(rootKey, conflict.localValue);
  const rText = formatHumanValue(rootKey, conflict.remoteValue);
  if (lText === rText) {
    return { title, detail: "这台电脑与云端的内容不同" };
  }
  return { title, detail: `本机「${lText}」 / 云端「${rText}」` };
}

function countShardEntries(obj: Record<string, unknown>): number {
  let total = 0;
  for (const val of Object.values(obj)) {
    if (Array.isArray(val)) total += val.length;
    else if (val && typeof val === "object") total += Object.keys(val).length || 1;
    else total += 1;
  }
  return total;
}

/**
 * 按模块/分域生成直观的用户态同步状态行，便于直接单独上传、单独拉取或解决冲突
 */
export function compareShardsForUi(
  baseSettings: Record<string, unknown> | null | undefined,
  localSettings: Record<string, unknown> | null | undefined,
  remoteSettings: Record<string, unknown> | null | undefined,
  localHasExtraCredential = false,
  remoteHasExtraCredential = false,
  options: { includeCredentials?: boolean } = {}
): ShardSyncStatusRow[] {
  const loc = localSettings || {};
  const rem = remoteSettings || {};
  const rows: ShardSyncStatusRow[] = [];
  const includeCredentials = options.includeCredentials ?? true;

  for (const shard of SYNC_SHARDS) {
    if (shard.id === "credentials" && !includeCredentials) {
      rows.push({
        shardId: shard.id,
        label: shard.label,
        state: "aligned",
        summary: "仅保存在本机「账号与连接」，不参与云端同步",
        localItemCount: 0,
        remoteItemCount: 0,
        conflicts: [],
        conflictItems: []
      });
      continue;
    }
    const locShard = extractShardSettings(loc, shard.id);
    const remShard = extractShardSettings(rem, shard.id);
    const baseShard = baseSettings ? extractShardSettings(baseSettings, shard.id) : null;
    const localItemCount = countShardEntries(locShard) + (shard.id === "credentials" && localHasExtraCredential ? 1 : 0);
    const remoteItemCount = countShardEntries(remShard) + (shard.id === "credentials" && remoteHasExtraCredential ? 1 : 0);

    if (canonicalJson(locShard) === canonicalJson(remShard) && (shard.id !== "credentials" || localHasExtraCredential === remoteHasExtraCredential)) {
      rows.push({
        shardId: shard.id,
        label: shard.label,
        state: "aligned",
        summary: localItemCount ? `已和云端同步（${localItemCount} 项）` : "暂无内容",
        localItemCount,
        remoteItemCount,
        conflicts: [],
        conflictItems: []
      });
      continue;
    }

    if (baseShard) {
      const locChanged = canonicalJson(locShard) !== canonicalJson(baseShard);
      const remChanged = canonicalJson(remShard) !== canonicalJson(baseShard);
      if (locChanged && !remChanged) {
        rows.push({
          shardId: shard.id,
          label: shard.label,
          state: "local-ahead",
          summary: "这台电脑有新改动，还没上传到云端",
          localItemCount,
          remoteItemCount,
          conflicts: [],
          conflictItems: []
        });
        continue;
      }
      if (!locChanged && remChanged) {
        rows.push({
          shardId: shard.id,
          label: shard.label,
          state: "remote-ahead",
          summary: "云端有新版本，可以下载同步到这台电脑",
          localItemCount,
          remoteItemCount,
          conflicts: [],
          conflictItems: []
        });
        continue;
      }
    } else {
      if (localItemCount > 0 && remoteItemCount === 0) {
        rows.push({
          shardId: shard.id,
          label: shard.label,
          state: "local-ahead",
          summary: `这台电脑有 ${localItemCount} 项内容，云端还没有，可直接上传`,
          localItemCount,
          remoteItemCount,
          conflicts: [],
          conflictItems: []
        });
        continue;
      }
      if (localItemCount === 0 && remoteItemCount > 0) {
        rows.push({
          shardId: shard.id,
          label: shard.label,
          state: "remote-ahead",
          summary: `云端有 ${remoteItemCount} 项内容，可以直接下载到这台电脑`,
          localItemCount,
          remoteItemCount,
          conflicts: [],
          conflictItems: []
        });
        continue;
      }
    }

    const probeMerge = mergeThreeWay(baseShard || {}, locShard, remShard, {
      prefer: "local",
      protectConnections: false
    });
    const realConflicts = probeMerge.conflicts;
    if (realConflicts.length > 0) {
      rows.push({
        shardId: shard.id,
        label: shard.label,
        state: "conflict",
        summary: shard.id === "credentials"
          ? "这台电脑和云端登录了不同账号，请选择保留哪边："
          : baseShard
            ? `这台电脑和云端都改过以下 ${realConflicts.length} 项，请选择以哪边为准：`
            : `这台电脑和云端的以下 ${realConflicts.length} 项不一样，请选择用哪边：`,
        localItemCount,
        remoteItemCount,
        conflicts: realConflicts,
        conflictItems: realConflicts.map(describeConflictForUser)
      });
    } else {
      rows.push({
        shardId: shard.id,
        label: shard.label,
        state: "both-changed",
        summary: "两边改了不同的内容，可直接合并，不会互相覆盖",
        localItemCount,
        remoteItemCount,
        conflicts: [],
        conflictItems: []
      });
    }
  }

  return rows;
}
