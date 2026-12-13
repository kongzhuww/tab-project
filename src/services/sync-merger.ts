/**
 * 跨设备配置合并器 (Cross-Device Config Merger)
 * 纯函数：将远程备份配置（Remote）与本地当前配置（Local）进行语义化无损并集合并
 * 核心原则：
 * 1. Star 本地分组（ghLocalStarGroupsV1）：按账号字典合并，合并各端分组列表与仓库归属映射并集；
 * 2. 个人仓库分组（gh_my_repo_groups_v2）：数组去重并集；
 * 3. 普通单值设置：以远程或本地非空值为基准合并。
 */

export function mergeSyncSettings(
  local: Record<string, any> | null | undefined,
  remote: Record<string, any> | null | undefined
): Record<string, any> {
  const loc = (local && typeof local === "object") ? local : {};
  const rem = (remote && typeof remote === "object") ? remote : {};
  const merged: Record<string, any> = { ...loc, ...rem };

  // Backpack arrays cannot be merged by replacing one side: this could revive
  // deletions or discard newer prompts. Require explicit conflict handling.
  for (const key of ['logicweaver_prompt_backpack_v1', 'logicweaver_prompt_backpack_categories_v1', 'logicweaver_saved_articles_v1', 'logicweaver_saved_article_categories_v1', 'bookmarkBooksV1', 'imageLibraryV1', 'officeDocumentsV1']) {
    if (loc[key] !== undefined && rem[key] !== undefined && JSON.stringify(loc[key]) !== JSON.stringify(rem[key])) {
      throw new Error('本机和云端资料库内容不同；为避免覆盖或恢复已删除内容，未合并。请先分别备份，再在 WebDAV 分域同步中选择保留的数据。');
    }
  }

  for (const key of ['lw-rss-channels-v1', 'msFavoriteSongs', 'digitalEmployeesV1']) {
    if (loc[key] !== undefined && rem[key] !== undefined && JSON.stringify(loc[key]) !== JSON.stringify(rem[key])) {
      throw new Error('本机和云端的 RSS 订阅、音乐收藏或数字员工不同，请先选择要保留的数据。');
    }
  }

  // Discard data from removed modules even when merging legacy backups.
  for (const removedKey of [
    "youtubeFavoritesV1", "youtubeFavGroupsV1", "showYouTube",
    "quickLinks", "launcherPages", "launcherFolders", "launcherPageLabels",
    "quickLinkGroupSizes", "launcherFolderPositionV1", "launcherActivePage",
    "quickLinksReady", "launcherGroups", "defaultSitesView",
    "wereadSortIds", "foGroups", "foCollapsedGroupsV1", "lw_webdav_config"
  ]) {
    delete merged[removedKey];
  }

  // 2. Star 本地分组 (ghLocalStarGroupsV1) 智能合并
  if (loc.ghLocalStarGroupsV1 || rem.ghLocalStarGroupsV1) {
    const localStars = typeof loc.ghLocalStarGroupsV1 === "object" && loc.ghLocalStarGroupsV1 && !Array.isArray(loc.ghLocalStarGroupsV1) ? loc.ghLocalStarGroupsV1 : {};
    const remoteStars = typeof rem.ghLocalStarGroupsV1 === "object" && rem.ghLocalStarGroupsV1 && !Array.isArray(rem.ghLocalStarGroupsV1) ? rem.ghLocalStarGroupsV1 : {};
    const mergedStars: Record<string, any> = { ...localStars, ...remoteStars };

    // 对相同的账号前缀 key 做深度合并
    const allAccountKeys = new Set([...Object.keys(localStars), ...Object.keys(remoteStars)]);
    for (const accKey of allAccountKeys) {
      const lAcc = localStars[accKey];
      const rAcc = remoteStars[accKey];
      if (lAcc && rAcc && typeof lAcc === "object" && typeof rAcc === "object") {
        const groupsMap = new Map<string, any>();
        const lGroups = Array.isArray(lAcc.groups) ? lAcc.groups : [];
        const rGroups = Array.isArray(rAcc.groups) ? rAcc.groups : [];
        lGroups.forEach((g: any) => { if (g?.id) groupsMap.set(g.id, { ...g }); });
        rGroups.forEach((g: any) => {
          if (g?.id) {
            if (!groupsMap.has(g.id)) groupsMap.set(g.id, { ...g });
            else groupsMap.set(g.id, { ...groupsMap.get(g.id), ...g });
          }
        });

        // 仓库归属 memberships 合并：本地已分类优先保留本地，避免两端无脑并集导致仓库跨多文件夹漂移
        const lMemberships = (lAcc.memberships && typeof lAcc.memberships === "object" && !Array.isArray(lAcc.memberships)) ? lAcc.memberships : {};
        const rMemberships = (rAcc.memberships && typeof rAcc.memberships === "object" && !Array.isArray(rAcc.memberships)) ? rAcc.memberships : {};
        const memberships: Record<string, string[]> = { ...lMemberships };
        for (const [repoName, rList] of Object.entries(rMemberships)) {
          const lList = Array.isArray(memberships[repoName]) ? memberships[repoName] : [];
          const rListArr = Array.isArray(rList) ? rList : [];
          if (lList.length > 0) {
            memberships[repoName] = lList;
          } else {
            memberships[repoName] = rListArr;
          }
        }

        const lSections = Array.isArray(lAcc.sections) ? lAcc.sections : [];
        const rSections = Array.isArray(rAcc.sections) ? rAcc.sections : [];
        const sections = Array.from(new Set([...lSections, ...rSections]));
        const lCollapsed = Array.isArray(lAcc.collapsedIds) ? lAcc.collapsedIds : [];
        const rCollapsed = Array.isArray(rAcc.collapsedIds) ? rAcc.collapsedIds : [];
        const collapsedIds = Array.from(new Set([...lCollapsed, ...rCollapsed].filter((id: unknown): id is string => typeof id === "string")));
        const migratedSectionsV2 = Boolean(lAcc.migratedSectionsV2 || rAcc.migratedSectionsV2);

        const defaultFolderName =
          (typeof rAcc.defaultFolderName === "string" && rAcc.defaultFolderName.trim()) ||
          (typeof lAcc.defaultFolderName === "string" && lAcc.defaultFolderName.trim()) ||
          "";

        mergedStars[accKey] = migratedSectionsV2
          ? {
              version: 1,
              owner: lAcc.owner || rAcc.owner,
              groups: Array.from(groupsMap.values()),
              memberships,
              ...(defaultFolderName ? { defaultFolderName } : {}),
              ...(collapsedIds.length ? { collapsedIds } : {}),
              migratedSectionsV2: true
            }
          : {
              version: 1,
              owner: lAcc.owner || rAcc.owner,
              groups: Array.from(groupsMap.values()),
              memberships,
              sections: sections.length ? sections : ["默认"],
              activeSection: rAcc.activeSection || lAcc.activeSection || "默认"
            };
      }
    }
    merged.ghLocalStarGroupsV1 = mergedStars;
  }

  // 3. 个人仓库分组 (gh_my_repo_groups_v2) 智能合并
  if (loc.gh_my_repo_groups_v2 || rem.gh_my_repo_groups_v2) {
    const lGroups = Array.isArray(loc.gh_my_repo_groups_v2) ? loc.gh_my_repo_groups_v2 : [];
    const rGroups = Array.isArray(rem.gh_my_repo_groups_v2) ? rem.gh_my_repo_groups_v2 : [];
    merged.gh_my_repo_groups_v2 = Array.from(new Set([...lGroups, ...rGroups]));
  }

  // 4. 个人仓库分组映射 (gh_my_repo_groups_map_v2)
  if (loc.gh_my_repo_groups_map_v2 || rem.gh_my_repo_groups_map_v2) {
    const lMap = typeof loc.gh_my_repo_groups_map_v2 === "object" && loc.gh_my_repo_groups_map_v2 && !Array.isArray(loc.gh_my_repo_groups_map_v2) ? loc.gh_my_repo_groups_map_v2 : {};
    const rMap = typeof rem.gh_my_repo_groups_map_v2 === "object" && rem.gh_my_repo_groups_map_v2 && !Array.isArray(rem.gh_my_repo_groups_map_v2) ? rem.gh_my_repo_groups_map_v2 : {};
    const mergedRepoMap: Record<string, string[]> = { ...lMap };
    for (const [repo, rGroups] of Object.entries(rMap)) {
      const lList = Array.isArray(mergedRepoMap[repo]) ? mergedRepoMap[repo] : [];
      const rGroupsArr = Array.isArray(rGroups) ? rGroups : [];
      mergedRepoMap[repo] = Array.from(new Set([...lList, ...rGroupsArr]));
    }
    merged.gh_my_repo_groups_map_v2 = mergedRepoMap;
  }

  // 5. 书签大文件夹配置 (bookmarkFolderSizesV1) 并集合并
  if (loc.bookmarkFolderSizesV1 || rem.bookmarkFolderSizesV1) {
    const lSizes = typeof loc.bookmarkFolderSizesV1 === "object" && loc.bookmarkFolderSizesV1 && !Array.isArray(loc.bookmarkFolderSizesV1) ? loc.bookmarkFolderSizesV1 : {};
    const rSizes = typeof rem.bookmarkFolderSizesV1 === "object" && rem.bookmarkFolderSizesV1 && !Array.isArray(rem.bookmarkFolderSizesV1) ? rem.bookmarkFolderSizesV1 : {};
    const mergedSizes: Record<string, "large" | "small"> = {};
    for (const src of [lSizes, rSizes]) {
      for (const [pathKey, val] of Object.entries(src)) {
        if (pathKey && (val === "large" || val === "small")) mergedSizes[pathKey] = val;
      }
    }
    merged.bookmarkFolderSizesV1 = mergedSizes;
  }

  // 6. 外部网页插件 (tab_project_installed_web_plugins_v1) 按插件 ID 无损并集合并
  if (loc.tab_project_installed_web_plugins_v1 || rem.tab_project_installed_web_plugins_v1) {
    const lPlugins = Array.isArray(loc.tab_project_installed_web_plugins_v1) ? loc.tab_project_installed_web_plugins_v1 : [];
    const rPlugins = Array.isArray(rem.tab_project_installed_web_plugins_v1) ? rem.tab_project_installed_web_plugins_v1 : [];
    const pluginMap = new Map<string, any>();
    for (const item of [...lPlugins, ...rPlugins]) {
      const id = item?.manifest?.id;
      if (typeof id === "string" && id.trim()) {
        pluginMap.set(id, item);
      }
    }
    merged.tab_project_installed_web_plugins_v1 = Array.from(pluginMap.values());
  }

  // 7. 搜索引擎槽位 (tab_project_search_slots) 按槽位 ID 融合
  if (loc.tab_project_search_slots || rem.tab_project_search_slots) {
    const lSlots = Array.isArray(loc.tab_project_search_slots) ? loc.tab_project_search_slots : [];
    const rSlots = Array.isArray(rem.tab_project_search_slots) ? rem.tab_project_search_slots : [];
    const slotMap = new Map<string, any>();
    for (const item of [...lSlots, ...rSlots]) {
      if (item && typeof item === "object" && typeof item.id === "string" && item.id.trim()) {
        slotMap.set(item.id, item);
      }
    }
    merged.tab_project_search_slots = Array.from(slotMap.values());
  }

  // 8. 字典映射类补充合并（GitHub 排序/尺寸、Todoist 日期/日历关联/本地提醒）
  for (const mapKey of [
    "ghSidebarTileOrderV1",
    "ghFolderRepoOrderV1",
    "ghFolderSizesV1",
    "biliEmbeddedPlaybackPositionsV1",
    "todoist_task_start_dates",
    "googleTodoistCalendarLinksV1",
    "todoist_reminder_v2"
  ]) {
    if (loc[mapKey] || rem[mapKey]) {
      const lMap = loc[mapKey] && typeof loc[mapKey] === "object" && !Array.isArray(loc[mapKey]) ? loc[mapKey] : {};
      const rMap = rem[mapKey] && typeof rem[mapKey] === "object" && !Array.isArray(rem[mapKey]) ? rem[mapKey] : {};
      merged[mapKey] = { ...lMap, ...rMap };
    }
  }

  return merged;
}
