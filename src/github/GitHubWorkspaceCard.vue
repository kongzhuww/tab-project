<script setup lang="ts">
import { resolveGitHubGroupParentMap } from "./local-star-groups";
import { normalizeRepoName, returnToStarSearch } from "./locate-star";
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick, defineAsyncComponent } from "vue";
import { AppIcon } from "../sdk/ui";
import { useCardActivity } from "../core/useCardActivity";
import { useRetainedMount } from "../core/useRetainedMount";
import { documentViewerState } from "../viewers/document-viewer-store";
import { ensureDocumentViewerBridges } from "../viewers/document-bridges";
import { imageViewerState } from "../viewers/image-viewer-store";
import { loadGitHubAccountSettings } from "./settings";
import GitHubStatus from "./GitHubStatus.vue";
import AccountSetupGuide from "../core/AccountSetupGuide.vue";
import { githubStatusState } from "./store";
import { WorkspaceChannels, SearchInput, type WorkspaceChannelItem } from "../sdk/ui";
import GitHubSidebarFolders from "./GitHubSidebarFolders.vue";
import GitHubHero from "./GitHubHero.vue";
import GitHubTrending from "./GitHubTrending.vue";
import GitHubMyRepos from "./GitHubMyRepos.vue";
import GitHubStarsBoard from "./GitHubStarsBoard.vue";
import GitHubGlobalSearch from "./GitHubGlobalSearch.vue";
import GitHubLocalSearch from "./GitHubLocalSearch.vue";
import GitHubDashboard from "./GitHubDashboard.vue";
import { workspaceSearchRequests, consumeWorkspaceSearch } from "../search/workspace-search";
import GitHubNotificationPanel from "./GitHubNotificationPanel.vue";
import GitHubNotificationDetailDrawer from "./GitHubNotificationDetailDrawer.vue";
import {
  gitHubNotificationsState,
  gitHubNotificationsController
} from "./github-notifications-store";
import { gitHubService, type GitHubSearchRule } from "../services/github.service";
import { starBoardData } from "./stars-board-data";
import { starBoardState, starBoardController, UNGROUPED_FOLDER_KEY, type StarBoardSortMode } from "./stars-board-store";
import { fullscreenCardState } from "../core/fullscreen-card-state";
import { useWorkspaceWallpaper } from "../wallpaper/workspace-wallpaper";
import WorkspaceWallpaperLayer from "../wallpaper/WorkspaceWallpaperLayer.vue";
const { style: githubWallpaperStyle, media: githubWallpaperMedia } = useWorkspaceWallpaper('github');
import { gitHubTrendingController } from "./trending-store";
import { t } from "../i18n";
import { settingsController } from "../settings/store";


const { active, standalone } = useCardActivity("card-github", "/github.html");
if (standalone) ensureDocumentViewerBridges();
const FloatingDocumentViewer = defineAsyncComponent(() => import("../viewers/FloatingDocumentViewer.vue"));
const FloatingImageViewer = defineAsyncComponent(() => import("../viewers/FloatingImageViewer.vue"));
const StageManagerRail = defineAsyncComponent(() => import("../core/StageManagerRail.vue"));
const mountStandaloneDocumentViewer = useRetainedMount(() => standalone && documentViewerState.isOpen);
const mountStandaloneImageViewer = useRetainedMount(() => standalone && imageViewerState.isOpen);

const starSortOptions: Array<{ value: StarBoardSortMode; label: string }> = [
  { value: "updated", label: "最近更新" },
  { value: "stars", label: "最多 Star" },
  { value: "name", label: "名称" }
];

function handleStarSortChange(mode: StarBoardSortMode): void {
  starBoardController.setSortMode(mode);
}
let initialVersion = 0, initialized = false;
let repositoryReadScope: AbortController | undefined;
const initialError = ref("");

type GitHubChannel = "dashboard" | "stars" | "trending" | "repos" | "search";
const GITHUB_CHANNEL_SESSION_KEY = "lw-github-active-channel";
function readSavedGitHubChannel(): GitHubChannel {
  try {
    const saved = sessionStorage.getItem(GITHUB_CHANNEL_SESSION_KEY);
    if (saved === "dashboard" || saved === "stars" || saved === "trending" || saved === "repos") {
      return saved;
    }
  } catch {}
  return "dashboard";
}
const activeChannel = ref<GitHubChannel>(readSavedGitHubChannel());

const starBoardView = ref<{ locateRepo: (repo: string) => Promise<boolean> } | null>(null);
const showSearchReturn = typeof location !== "undefined" && new URLSearchParams(location.search).has("locateReturnToken");
const requestedStar = ref(typeof location === "undefined" ? null : normalizeRepoName(new URLSearchParams(location.search).get("locateStar")));
async function locateWorkspaceStar(name: string) {
  const repo = normalizeRepoName(name);
  if (!repo) return;
  clearSearch();
  switchChannel("stars");
  await gitHubService.ensureAllStarsLoaded({ silent: true });
  const folders = starBoardData.repoListNames.get(repo) || [];
  const group = starBoardData.lists.find(row => folders.includes(row.name));
  if (group) {
    const parents = resolveGitHubGroupParentMap(starBoardData.lists);
    let parent = parents.get(group.id);
    while (parent) {
      if (starBoardData.collapsedIds.has(parent)) await gitHubService.toggleCollapsedFolder(parent);
      parent = parents.get(parent);
    }
  }
  starBoardController.selectFolder(group?.name || UNGROUPED_FOLDER_KEY);
  await nextTick();
  await starBoardView.value?.locateRepo(repo);
}
watch([active, () => starBoardData.ownerKey, () => starBoardData.loading, requestedStar], ([visible, owner, busy, repo]) => {
  if (!visible || !owner || busy || !repo) return;
  requestedStar.value = null;
  void locateWorkspaceStar(repo);
}, { immediate: true, flush: "post" });

const myReposView = ref<{ openCreate: () => void } | null>(null);
const myReposSearchText = ref("");
const myReposHeroTitle = ref("默认");
const channelItems = computed<WorkspaceChannelItem[]>(() => ([
  ["dashboard", "cache", "🏠", "HOME", "首页", "工作区概览", "GitHub 首页"],
  ["stars", "following", "⭐", "STAR", t("github.channel.stars"), t("github.channel.starsSub"), t("github.channel.starsTitle")],
  ["trending", "recommend", "🔥", "HOT", t("github.channel.trending"), t("github.channel.trendingSub"), t("github.channel.trendingTitle")],
] as const).map(([channel, tone, icon, badge, label, detail, tip]) => ({
  id: "gh-sidebar-" + channel + "-btn", tone, icon, badge, label, detail, tip,
  active: activeChannel.value === channel, select: () => switchChannel(channel),
})));
if (activeChannel.value === "trending") {
  gitHubTrendingController.switchTab("trending");
}
watch(() => active.value && activeChannel.value === "stars", visible => gitHubService.setAiViewActive(visible), { immediate: true, flush: "sync" });
const isChannelsCollapsed = ref(false);
const globalSearchText = ref("");
const searchText = ref("");
const hasStarCollection = computed(() => githubStatusState.accountConfigured !== false);
const globalSearchQuery = ref("");
const globalSearchRequestId = ref(0);
const globalSearchRule = ref<GitHubSearchRule>("fuzzy");
const dashboardSearchMode = ref<"local" | "global" | null>(null);
const accountRevision = ref(0);
function openAccountSettings(): void {
  settingsController.open("accounts");
}
let searchTimer = 0;

function switchChannel(channel: GitHubChannel) {
  if (channel === "dashboard") dashboardSearchMode.value = null;
  activeChannel.value = channel;
  if (channel !== "search") {
    try { sessionStorage.setItem(GITHUB_CHANNEL_SESSION_KEY, channel); } catch {}
  }
  if (channel === "trending") {
    gitHubTrendingController.switchTab("trending");
  } else {
    gitHubTrendingController.switchTab("stars");
  }
}

watch(
  () => starBoardState.isTargetPickMode,
  (picking) => {
    if (picking && activeChannel.value !== "stars") {
      switchChannel("stars");
    }
  }
);

watch(activeChannel, (channel) => {
  if (channel !== "stars") {
    starBoardController.cancelTargetPickMode(true);
  }
});

const SEARCH_RULES = computed(() => [
  { id: "exact", icon: "🎯", name: t("search.rule.exact"), desc: t("search.rule.exactDesc") },
  { id: "fuzzy", icon: "🔍", name: t("search.rule.fuzzy"), desc: t("search.rule.fuzzyDesc") },
  { id: "topic", icon: "🏷️", name: t("search.rule.topic"), desc: t("search.rule.topicDesc") },
  { id: "smart", icon: "✨", name: t("search.rule.smart"), desc: t("search.rule.smartDesc") }
] as const);

const currentRule = ref<GitHubSearchRule>(gitHubService.searchRule || "exact");

const activeRuleMeta = computed(() => {
  return SEARCH_RULES.value.find((r) => r.id === currentRule.value) || SEARCH_RULES.value[0];
});

function cycleSearchRule(): void {
  const next = gitHubService.cycleSearchRule();
  currentRule.value = next;
}

function updateLocalSearch(): void {
  clearTimeout(searchTimer);
  if (!active.value) return;
  searchTimer = window.setTimeout(() => gitHubService.setSearchQuery(searchText.value.trim().toLowerCase()), 180);
}

function clearSearch(): void {
  dashboardSearchMode.value = null;
  searchText.value = "";
  clearTimeout(searchTimer);
  gitHubService.resetLocalSearch();
}

function openGlobalSearch(query: string, rule: GitHubSearchRule): void {
  const q = query.trim();
  if (!q) return;
  clearTimeout(searchTimer);
  globalSearchQuery.value = q;
  globalSearchRule.value = rule;
  globalSearchRequestId.value++;
  globalSearchText.value = q;
  switchChannel("dashboard");
  dashboardSearchMode.value = "global";
}

function submitStarSearch(): void {
  clearTimeout(searchTimer);
  gitHubService.setSearchQuery(searchText.value.trim().toLowerCase());
}

function submitGlobalSearch(): void {
  const query = globalSearchText.value.trim();
  if (!query) return;
  globalSearchQuery.value = query;
  globalSearchRule.value = "fuzzy";
  globalSearchRequestId.value++;
  switchChannel("search");
}
watch(() => [active.value, workspaceSearchRequests.github?.id] as const, ([visible, id]) => {
  if (!visible || !id) return;
  const request = consumeWorkspaceSearch("github");
  if (request) openGlobalSearch(request.keyword, gitHubService.searchRule || "exact");
}, { immediate: true });

watch(() => starBoardData.ownerKey, () => {
  ++accountRevision.value;
});
watch(active, async visible => {
  clearTimeout(searchTimer);
  if (!visible) return;
  const version = ++initialVersion;
  // The mounted workspace, not its visibility, owns repository reads.
  if (!repositoryReadScope || repositoryReadScope.signal.aborted) {
    repositoryReadScope = new AbortController();
    gitHubService.setRepositoryViewSignal(repositoryReadScope.signal);
  }
  if (initialized) { await gitHubService.resumeRepositoryReads(); return; }
  if (gitHubService.repos.length || gitHubService.loadingAllStars || gitHubService.loadingPage) { initialized = true; return; }
  try {
    const account = await loadGitHubAccountSettings();
    if (version !== initialVersion || repositoryReadScope.signal.aborted) return;
    initialized = true;
    await gitHubService.loadGitHub(account.ghUser, account.ghToken);
  } catch {
    if (version !== initialVersion || repositoryReadScope?.signal.aborted) return;
    initialized = false;
    initialError.value = t("github.initError");
  }
}, { immediate: true, flush: "sync" });
let autoFullLoadKey = "";
watch(
  () => [active.value, activeChannel.value, starBoardData.loading, starBoardData.ownerKey, accountRevision.value] as const,
  ([visible, channel, loading, ownerKey, rev]) => {
    if (!visible || channel !== "stars" || loading || !ownerKey) return;
    if (gitHubService.allStarsLoaded || !gitHubService.baseUrl || !gitHubService.total) return;
    const key = `${ownerKey}:${rev}`;
    if (autoFullLoadKey === key) return;
    autoFullLoadKey = key;
    void gitHubService.ensurePrefetchedNextPage();
  },
  { immediate: true }
);
onBeforeUnmount(() => { gitHubService.setAiViewActive(false); ++initialVersion; repositoryReadScope?.abort(); clearTimeout(searchTimer); });
</script>

<template>
  <!-- GitHub 综合仪表盘（纯血 Vue 3 统一卡片工作台） -->
  <section class="card wide" id="card-github" :inert="!active" :class="{ 'card-fullscreen': fullscreenCardState.activeId === 'card-github' }">
    <header class="card-head">
      <span class="bar" style="background: linear-gradient(180deg,#22c55e,#06b6d4)"></span>
      <h2>GitHub</h2>
      <span id="gh-user" class="muted small" style="margin-left: 8px;"></span>
    </header>

    <p v-if="initialError" class="muted small" role="status">{{ initialError }}</p>
    <!-- 纯血 B站同款全景侧边栏与主工作台 -->
    <div class="gh-main-pane" id="gh-pane-main">
      <div class="gh-bili-layout" :style="githubWallpaperStyle" :class="{ 'has-workspace-wallpaper': !!githubWallpaperStyle, 'fo-picking-move-target': starBoardState.isTargetPickMode }">
        <WorkspaceWallpaperLayer :media="githubWallpaperMedia" />
        <aside class="gh-bili-sidebar fo-bili-sidebar" id="gh-bili-sidebar">
          <WorkspaceChannels :collapsed="isChannelsCollapsed" :items="channelItems" equal-icons
            :title="t('github.channel.channels')"
            :action="isChannelsCollapsed ? t('github.expand') : t('github.collapse')"
            :tip="isChannelsCollapsed ? t('github.channel.toggleExpand') : t('github.channel.toggleCollapse')"
            @toggle="isChannelsCollapsed = !isChannelsCollapsed" />

          <!-- 2. B站同款极简左侧收藏夹树 -->
          <nav class="gh-bili-folder-list" id="gh-folder-list" aria-label="GitHub 分组">
            <template v-if="activeChannel === 'repos'">
              <div class="gh-owned-section">
                <span>我的仓库分组</span>
                <div class="gh-owned-section-actions">
                  <button type="button" class="gh-collection-icon-btn gh-collection-switch-btn" title="切换到 Star 收藏" aria-label="切换到 Star 收藏" @click="switchChannel('stars')"><AppIcon name="repeat" :size="12" /></button>
                  <button type="button" class="gh-collection-icon-btn" title="新建分组" aria-label="新建分组" @click="myReposView?.openCreate()"><AppIcon name="plus" :size="12" /></button>
                </div>
              </div>
              <div id="gh-owned-folders"></div>
            </template>
            <GitHubSidebarFolders v-else :active="active"
              @ensure-stars-channel="switchChannel('stars')" @switch-to-my-repos="switchChannel('repos')" />
          </nav>
        </aside>

        <!-- 3. 主视图容器：根据当前频道动态切换 -->
        <section class="gh-bili-main" id="gh-bili-main">
          <GitHubDashboard v-if="activeChannel === 'dashboard'" :active="active" :account-revision="accountRevision" :show-results="Boolean(dashboardSearchMode)" @channel="switchChannel" @settings="openAccountSettings" @notifications="gitHubNotificationsController.open()">
            <template #results>
              <GitHubGlobalSearch v-if="dashboardSearchMode === 'global'" embedded :query="globalSearchQuery" :request-id="globalSearchRequestId" :rule="globalSearchRule" @back="clearSearch" />
              <GitHubLocalSearch v-else-if="dashboardSearchMode === 'local'" @back="clearSearch" @locate="locateWorkspaceStar" />
            </template>
          </GitHubDashboard>
          <!-- 全站搜索不依赖已配置的 Star 账号。 -->
          <GitHubGlobalSearch v-else-if="activeChannel === 'search'" :query="globalSearchQuery" :request-id="globalSearchRequestId" :rule="globalSearchRule" @back="switchChannel('stars')" />
          <!-- 视图 A / D: Star 收藏 与 我的仓库 共用完全统一的 Hero 与工具栏 -->
          <template v-else-if="activeChannel === 'stars' || activeChannel === 'repos'">
            <header class="gh-bili-hero" :class="{ 'gh-hero-global-only': activeChannel === 'stars' && !hasStarCollection }" :id="(activeChannel === 'repos' || hasStarCollection) ? 'gh-hero' : undefined">
              <button v-if="activeChannel === 'stars' && hasStarCollection && showSearchReturn" type="button" class="gh-search-return" @click="returnToStarSearch()">‹ 返回搜索结果</button>
              <GitHubHero
                :has-collection="activeChannel === 'repos' || hasStarCollection"
                :title-override="activeChannel === 'repos' ? myReposHeroTitle : undefined"
                :batch-disabled="activeChannel === 'repos'"
                batch-disabled-title="我的仓库暂不支持批量操作"
              >
                <template #search>
                  <SearchInput
                    class="gh-global-search-top"
                    v-model="globalSearchText"
                    input-id="gh-global-top-search-input"
                    :placeholder="t('github.searchGlobalPlaceholder')"
                    :aria-label="t('github.searchGlobalLabel')"
                    :submit-label="t('github.searchGlobalLabel')"
                    @enter="submitGlobalSearch"
                  />
                </template>

                <template #actions-prefix>
                  <!-- 🔔 GitHub 消息通知按钮（与 B站 消息按钮完全对齐） -->
                  <button
                    id="gh-header-msg-center-btn"
                    class="gh-header-msg-btn"
                    type="button"
                    :class="{ 'has-unread': gitHubNotificationsState.unreadCount > 0, 'is-active': gitHubNotificationsState.isOpen }"
                    :title="gitHubNotificationsState.unreadCount > 0 ? t('github.header.msgUnread', { count: gitHubNotificationsState.unreadCount }) : t('github.header.msgCenter')"
                    @click="gitHubNotificationsController.toggle()"
                  >
                    <span class="gh-header-msg-icon"><AppIcon name="bell" :size="14" /></span>
                    <span class="gh-header-msg-label">{{ t('github.header.msg') }}</span>
                    <span v-if="gitHubNotificationsState.unreadCount > 0" class="gh-header-msg-badge">
                      {{ gitHubNotificationsState.unreadCount > 99 ? '99+' : gitHubNotificationsState.unreadCount }}
                    </span>
                  </button>
                </template>
              </GitHubHero>
            </header>
            <div v-if="activeChannel === 'repos' || hasStarCollection" class="gh-star-search-row">
              <div class="gh-bili-sort" role="group" :aria-label="activeChannel === 'repos' ? '我的仓库排序' : 'Star 仓库排序'">
                <button
                  v-for="item in starSortOptions"
                  :key="item.value"
                  type="button"
                  :class="{ on: starBoardState.sortMode === item.value }"
                  @click="handleStarSortChange(item.value)"
                >{{ item.label }}</button>
              </div>
              <SearchInput
                v-if="activeChannel === 'stars'"
                class="gh-star-search-input"
                v-model="searchText"
                input-id="gh-search-input"
                size="sm"
                placeholder="请输入关键词"
                :aria-label="t('github.starSearchLabel')"
                @update:model-value="updateLocalSearch"
                @enter="submitStarSearch"
                @clear="submitStarSearch"
              />
              <SearchInput
                v-else
                class="gh-star-search-input"
                v-model="myReposSearchText"
                input-id="gh-my-repos-search-input"
                size="sm"
                placeholder="请输入关键词"
                aria-label="筛选我的仓库"
                @clear="myReposSearchText = ''"
              />
            </div>
            <template v-if="activeChannel === 'stars'">
              <AccountSetupGuide
                v-if="!hasStarCollection"
                icon="⭐"
                title="尚未配置 GitHub 账号"
                description="填写 GitHub 用户名即可查看 Star 收藏；Token 可选，用于提高访问额度及管理 Star。"
                @configure="openAccountSettings()"
              />
              <div v-else id="vue-github-repositories-root" style="flex: 1; min-height: 0; display: flex; flex-direction: column;">
                <GitHubLocalSearch v-if="starBoardData.searchQuery" @back="clearSearch" @locate="locateWorkspaceStar" />
                <GitHubStarsBoard v-else ref="starBoardView" :active="active && activeChannel === 'stars'" />
              </div>
            </template>
            <GitHubMyRepos
              v-else
              ref="myReposView"
              sidebar-target="#gh-owned-folders"
              :active="active && activeChannel === 'repos'"
              :external-search="myReposSearchText"
              :sort-mode="starBoardState.sortMode"
              @title-change="myReposHeroTitle = $event"
            />
          </template>

          <!-- 视图 B: 趋势榜单 -->
          <template v-else-if="activeChannel === 'trending'">
            <GitHubTrending />
          </template>
        </section>
      </div>
    </div>
    <!-- GitHub 消息与通知中心弹窗 -->
    <GitHubNotificationPanel />
    <!-- GitHub 消息通知详情抽屉 -->
    <GitHubNotificationDetailDrawer />
    <!-- 独立 GitHub 页面模式下挂载统一多标签记事本、看图浮窗与最小化侧边栏 -->
    <FloatingDocumentViewer v-if="mountStandaloneDocumentViewer" />
    <FloatingImageViewer v-if="mountStandaloneImageViewer" />
    <StageManagerRail v-if="standalone" />
  </section>
</template>

<style scoped>
/* 🔔 GitHub 顶栏消息通知按钮（契合系统主题变量，对标 B站 消息按钮） */
.gh-header-msg-btn {
  position: relative !important;
  margin: 0 !important;
  height: 32px !important;
  padding: 0 12px !important;
  white-space: nowrap !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  border-radius: 8px !important;
  cursor: pointer !important;
  background: var(--surface, rgba(255, 255, 255, 0.08)) !important;
  border: 1px solid var(--border, rgba(0, 0, 0, 0.12)) !important;
  color: var(--text, #334155) !important;
  font-size: 12px !important;
  font-weight: 500 !important;
  transition: all 0.15s cubic-bezier(0.16, 1, 0.3, 1) !important;
  flex-shrink: 0 !important;
}

.gh-header-msg-btn:hover {
  background: var(--surface-hover, rgba(0, 0, 0, 0.05)) !important;
  color: var(--heading, #0f172a) !important;
  border-color: rgba(2, 132, 199, 0.45) !important;
}

.gh-header-msg-btn.is-active {
  background: rgba(2, 132, 199, 0.12) !important;
  border-color: #0284c7 !important;
  color: #0284c7 !important;
}

.gh-header-msg-icon {
  font-size: 12px;
}


.gh-header-msg-label {
  letter-spacing: 0.02em;
}

.gh-header-msg-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 15px;
  height: 15px;
  padding: 0 3px;
  border-radius: 10px;
  background: #ef4444;
  color: #fff;
  font-size: 8.5px;
  font-weight: 750;
  box-shadow: 0 1px 3px rgba(239, 68, 68, 0.35);
}

.fo-picking-move-target .gh-bili-sidebar {
  box-shadow: inset 0 0 0 2px #00aeec;
  border-radius: 14px 0 0 14px;
}
.gh-owned-section{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 4px 6px 8px;font-size:11px;font-weight:700;color:var(--heading)}
.gh-owned-section span{margin-inline-end:auto}
.gh-owned-section-actions{display:inline-flex;align-items:center;gap:4px}
.gh-search-return{grid-area:return;justify-self:start;padding:2px 5px;border:1px solid var(--border);border-radius:6px;background:var(--surface);color:var(--text);font-size:10px;cursor:pointer;white-space:nowrap}
.gh-hero-global-only {
  grid-template: "search" auto / minmax(0, 1fr);
  padding-bottom: 4px;
  border-bottom: 0;
}
.gh-hero-global-only :deep(.gh-hero-search-area) { justify-self: end; }
.gh-star-search-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  min-width: 0;
  padding-block: 4px 6px;
}
.gh-bili-sort {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.gh-bili-sort button {
  padding: 8px 13px;
  border: 0;
  border-radius: 7px;
  background: var(--surface);
  color: var(--muted);
  cursor: pointer;
  font-size: 11px;
  white-space: nowrap;
  flex-shrink: 0;
  line-height: 1.2;
  transition: background-color 0.15s ease, color 0.15s ease;
}
.gh-bili-sort button:hover:not(.on) {
  background: var(--surface-hover);
  color: var(--text);
}
.gh-bili-sort button.on {
  background: #00aeec;
  color: #fff;
  font-weight: 700;
}
.gh-star-search-row .gh-star-search-input {
  width: min(210px, 100%);
  min-width: 0;
}
</style>
