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
import { WorkspaceChannels, CustomSelect, type WorkspaceChannelItem } from "../sdk/ui";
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
const GitHubBookGuide = defineAsyncComponent(() => import("../launcher/LauncherBookGuideDialog.vue"));
import { githubGuideSpreads } from "./guide-content";
import { gitHubService, type GitHubSearchRule } from "../services/github.service";
import { starBoardData } from "./stars-board-data";
import { starBoardState, starBoardController, UNGROUPED_FOLDER_KEY } from "./stars-board-store";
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
const mountStandaloneDocumentViewer = useRetainedMount(() => standalone && documentViewerState.isOpen);
const mountStandaloneImageViewer = useRetainedMount(() => standalone && imageViewerState.isOpen);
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
  searchScope.value = "local";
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
const searchScope = ref<"local" | "global">("local");
const searchText = ref("");
const globalSearchQuery = ref("");
const globalSearchRequestId = ref(0);
const globalSearchRule = ref<GitHubSearchRule>("fuzzy");
const dashboardSearchMode = ref<"local" | "global" | null>(null);
const isGuideOpen = ref(false);
watch(active, visible => { if (!visible) isGuideOpen.value = false; });
function openAiSettings() {
  if (!active.value) return;
  settingsController.open("accounts");
}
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

const searchPlaceholder = computed(() => {
  if (searchScope.value === "global") return t("github.searchGlobalPlaceholder");
  return "在全部 Star 仓库中" + activeRuleMeta.value.name + "搜索…";
});

function switchTab(tab: "stars" | "trending") {
  switchChannel(tab);
}

function updateLocalSearch(): void {
  clearTimeout(searchTimer);
  if (!active.value || searchScope.value !== "local") return;
  searchTimer = window.setTimeout(() => gitHubService.setSearchQuery(searchText.value.trim().toLowerCase()), 180);
}

function setSearchScope(value: string | number): void {
  if (value !== "local" && value !== "global") return;
  searchScope.value = value;
  if (value === "local") updateLocalSearch();
  else { clearTimeout(searchTimer); gitHubService.resetLocalSearch(); }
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
  searchScope.value = "global";
  searchText.value = q;
  switchChannel("dashboard");
  dashboardSearchMode.value = "global";
}

function submitSearch(): void {
  const query = searchText.value.trim();
  if (searchScope.value === "local") {
    clearTimeout(searchTimer);
    gitHubService.setSearchQuery(query.toLowerCase());
  } else if (query) {
    openGlobalSearch(query, "fuzzy");
  }
}

watch(() => [active.value, workspaceSearchRequests.github?.id] as const, ([visible, id]) => {
  if (!visible || !id) return;
  const request = consumeWorkspaceSearch("github");
  if (request) openGlobalSearch(request.keyword, gitHubService.searchRule || "exact");
}, { immediate: true });

function submitDashboardSearch(): void {
  if (!searchText.value.trim()) return;
  if (searchScope.value === "local") {
    clearTimeout(searchTimer);
    gitHubService.setSearchQuery(searchText.value.trim().toLowerCase());
    dashboardSearchMode.value = "local";
  } else {
    submitSearch();
  }
}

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
                <span>我创建的分组</span>
                <button type="button" class="gh-switch-collection" @click="switchChannel('stars')">⇄ Star 收藏</button>
                <button type="button" class="gh-switch-collection" aria-label="新建分组" @click="myReposView?.openCreate()">＋</button>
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
          <!-- 视图 A: Star 收藏 -->
          <AccountSetupGuide
            v-else-if="activeChannel === 'stars' && githubStatusState.accountConfigured === false"
            icon="⭐"
            title="尚未配置 GitHub 账号"
            description="填写 GitHub 用户名即可查看 Star 收藏；Token 可选，用于提高访问额度及管理 Star。"
            @configure="openAccountSettings()"
          />
          <template v-else-if="activeChannel === 'stars'">
            <header class="gh-bili-hero" id="gh-hero">
              <button v-if="showSearchReturn" type="button" class="gh-switch-collection" @click="returnToStarSearch()">‹ 返回搜索结果</button>
              <GitHubHero @open-ai-settings="openAiSettings" @open-guide="isGuideOpen = true">
                <template #search>
                  <div class="card-fullscreen-gh-search gh-hero-search-box-wrap" id="gh-head-search-wrap">
                    <form id="gh-search-form" class="gh-search-box" @submit.prevent="submitSearch">
                      <CustomSelect class="gh-star-scope" :model-value="searchScope" size="sm"
                        :options="[{ value: 'local', label: '全部 Star', icon: '☆' }, { value: 'global', label: 'GitHub 全站', icon: '◎' }]"
                        @update:model-value="setSearchScope" />
                      <input id="gh-search-input" v-model="searchText" :placeholder="searchPlaceholder" autocomplete="off" @input="updateLocalSearch" @keydown.esc.stop.prevent="clearSearch" />

                      <!-- 🌟 规则切换按钮：放置在右边，点击切换下一个匹配规则 -->
                      <button
                        v-if="searchScope === 'local'"
                        type="button"
                        class="gh-search-rule-btn"
                        :class="`rule-${activeRuleMeta.id}`"
                        :title="t('github.ruleHint', { rule: activeRuleMeta.name, desc: activeRuleMeta.desc })"
                        @click.stop="cycleSearchRule"
                      >
                        <span class="gh-search-rule-icon">{{ activeRuleMeta.icon }}</span>
                        <span class="gh-search-rule-text">{{ activeRuleMeta.name }}</span>
                      </button>

                      <button v-show="searchText" type="button" id="gh-search-clear-btn" class="gh-search-clear-btn" :title="t('github.clearSearch')" @click="clearSearch"><AppIcon name="close" :size="12" /></button>
                      <button type="submit" id="gh-search-submit-btn" title="搜索"><AppIcon name="search" :size="14" /></button>
                    </form>
                  </div>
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
                    <span class="gh-header-msg-icon">🔔</span>
                    <span class="gh-header-msg-label">{{ t('github.header.msg') }}</span>
                    <span v-if="gitHubNotificationsState.unreadCount > 0" class="gh-header-msg-badge">
                      {{ gitHubNotificationsState.unreadCount > 99 ? '99+' : gitHubNotificationsState.unreadCount }}
                    </span>
                  </button>
                </template>
              </GitHubHero>
            </header>
            <div id="vue-github-repositories-root" style="flex: 1; min-height: 0; display: flex; flex-direction: column;">
              <GitHubLocalSearch v-if="searchScope === 'local' && starBoardData.searchQuery" @back="clearSearch" @locate="locateWorkspaceStar" />
              <GitHubStarsBoard v-else ref="starBoardView" :active="active && activeChannel === 'stars'" />
            </div>
          </template>

          <!-- 视图 B: 趋势榜单 -->
          <template v-else-if="activeChannel === 'trending'">
            <GitHubTrending />
          </template>

          <!-- 视图 C: Awesome 专区 -->
          <!-- 视图 D: 我的仓库 (Topic 看板) -->
          <template v-else-if="activeChannel === 'repos'">
            <GitHubMyRepos ref="myReposView" sidebar-target="#gh-owned-folders" :active="active && activeChannel === 'repos'" />
          </template>
        </section>
      </div>
    </div>
    <GitHubBookGuide v-if="isGuideOpen" :open="isGuideOpen" title="GitHub 使用手册" :spreads="githubGuideSpreads" help-selector=".gh-github-help-btn" @close="isGuideOpen = false" />
    <!-- GitHub 消息与通知中心弹窗 -->
    <GitHubNotificationPanel />
    <!-- GitHub 消息通知详情抽屉 -->
    <GitHubNotificationDetailDrawer />
    <!-- 独立 GitHub 页面模式下挂载统一多标签记事本与看图浮窗 -->
    <FloatingDocumentViewer v-if="mountStandaloneDocumentViewer" />
    <FloatingImageViewer v-if="mountStandaloneImageViewer" />
  </section>
</template>

<style scoped>
/* 🔔 GitHub 顶栏消息通知按钮（契合系统主题变量，对标 B站 消息按钮） */
.gh-header-msg-btn {
  position: relative !important;
  margin: 0 !important;
  height: 32px !important;
  padding: 0 10px !important;
  white-space: nowrap !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
  border-radius: 8px !important;
  cursor: pointer !important;
  background: var(--surface, rgba(255, 255, 255, 0.08)) !important;
  border: 1px solid var(--border, rgba(0, 0, 0, 0.12)) !important;
  color: var(--text, #334155) !important;
  font-size: 11.5px !important;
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

.gh-hero-search-box-wrap {
  width: 100% !important;
  max-width: 100% !important;
  margin: 0 !important;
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
.gh-owned-section{display:flex;align-items:center;gap:4px;padding:6px 4px;font-size:11px;font-weight:700;color:var(--heading)}
.gh-owned-section span{margin-inline-end:auto}
.gh-switch-collection{padding:2px 5px;border:1px solid var(--border);border-radius:6px;background:var(--surface);color:var(--text);font-size:10px;cursor:pointer;white-space:nowrap}
.gh-search-box .gh-star-scope { flex:0 0 auto; width:auto; min-inline-size:110px; }
.gh-search-box input { flex:1; min-width:0; }
.gh-search-box .gh-star-scope :deep(.lw-select-trigger) { box-shadow:none; min-height:30px; height:30px; background:transparent; border:0; }
.gh-search-box .gh-star-scope :deep(.lw-select-dropdown) { min-inline-size:145px; }
</style>
