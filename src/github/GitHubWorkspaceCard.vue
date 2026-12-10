<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount, defineAsyncComponent } from "vue";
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
import GitHubSidebarUncat from "./GitHubSidebarUncat.vue";
import GitHubSidebarFolders from "./GitHubSidebarFolders.vue";
import { REPOSITORY_DRAG_TYPE, readRepositoryDrag } from "./repository-drag";
import GitHubHero from "./GitHubHero.vue";
import GitHubTrending from "./GitHubTrending.vue";
import GitHubAwesome from "./GitHubAwesome.vue";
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

type GitHubChannel = "dashboard" | "stars" | "trending" | "awesome" | "repos" | "search";
const GITHUB_CHANNEL_SESSION_KEY = "lw-github-active-channel";
function readSavedGitHubChannel(): GitHubChannel {
  try {
    const saved = sessionStorage.getItem(GITHUB_CHANNEL_SESSION_KEY);
    if (saved === "dashboard" || saved === "stars" || saved === "trending" || saved === "awesome" || saved === "repos") {
      return saved;
    }
  } catch {}
  return "dashboard";
}
const activeChannel = ref<GitHubChannel>(readSavedGitHubChannel());
if (activeChannel.value === "trending") {
  gitHubTrendingController.switchTab("trending");
}
watch(() => active.value && activeChannel.value === "stars", visible => gitHubService.setAiViewActive(visible), { immediate: true, flush: "sync" });
const isChannelsCollapsed = ref(false);
const sidebarTab = ref<"folders" | "uncat">("folders");
const isUncatTabDropActive = ref(false);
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

const uncatCount = computed(() =>
  starBoardData.repos.filter(
    (repo) => (starBoardData.repoListNames.get(repo.full_name.toLowerCase()) || []).length === 0
  ).length
);

const totalFolderCount = computed(() => starBoardData.lists.length);

function onUncatTabDragOver(event: DragEvent): void {
  if (!active.value) return;
  if (!Array.from(event.dataTransfer?.types || []).includes(REPOSITORY_DRAG_TYPE)) return;
  event.preventDefault();
  event.stopPropagation();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  isUncatTabDropActive.value = true;
}

function onUncatTabDragLeave(): void {
  isUncatTabDropActive.value = false;
}

async function onUncatTabDrop(event: DragEvent): Promise<void> {
  isUncatTabDropActive.value = false;
  if (!active.value) return;
  const fullName = readRepositoryDrag(event.dataTransfer);
  if (!fullName) return;
  event.preventDefault();
  event.stopPropagation();
  await gitHubService.dropRepositoryIntoFolder(fullName, gitHubService.UNCAT);
}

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
  return t("github.searchLocalPlaceholder", { rule: activeRuleMeta.value.name });
});

function switchTab(tab: "stars" | "trending") {
  switchChannel(tab);
}

function updateLocalSearch(): void {
  clearTimeout(searchTimer);
  if (!active.value || searchScope.value !== "local") return;
  searchTimer = window.setTimeout(() => gitHubService.setSearchQuery(searchText.value.trim().toLowerCase()), 180);
}

function toggleSearchScope(): void {
  searchScope.value = searchScope.value === "local" ? "global" : "local";
  if (searchScope.value === "local") updateLocalSearch();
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
      <div class="gh-bili-layout" :style="githubWallpaperStyle" :class="{ 'has-workspace-wallpaper': !!githubWallpaperStyle }">
        <WorkspaceWallpaperLayer :media="githubWallpaperMedia" />
        <aside class="gh-bili-sidebar fo-bili-sidebar" id="gh-bili-sidebar">
          <!-- 1. B站同款快捷频道区域 -->
          <div
            class="fo-sidebar-toggle-bar"
            :class="{ 'is-collapsed': isChannelsCollapsed }"
            :title="isChannelsCollapsed ? t('github.channel.toggleExpand') : t('github.channel.toggleCollapse')"
            @click="isChannelsCollapsed = !isChannelsCollapsed"
          >
            <div class="fo-sidebar-toggle-title">
              <span class="fo-sidebar-toggle-icon">⚡</span>
              <span>{{ t('github.channel.channels') }}</span>
              <span v-if="isChannelsCollapsed" class="fo-sidebar-toggle-pill">5</span>
            </div>
            <button
              type="button"
              class="fo-sidebar-toggle-action"
              :aria-expanded="!isChannelsCollapsed"
              :title="isChannelsCollapsed ? t('github.expand') : t('github.collapse')"
            >
              <span>{{ isChannelsCollapsed ? t('github.expand') : t('github.collapse') }}</span>
              <span class="fo-sidebar-toggle-chevron">{{ isChannelsCollapsed ? "▾" : "▴" }}</span>
            </button>
          </div>

          <div v-if="!isChannelsCollapsed" class="fo-sidebar-features-wrap">
            <div class="fo-sidebar-sub-wrap">
              <button id="gh-sidebar-dashboard-btn" type="button" class="fo-sidebar-sub-btn" :class="{ on: activeChannel === 'dashboard' }" title="GitHub 首页" @click="switchChannel('dashboard')">
                <div class="fo-sidebar-sub-main"><span class="fo-sidebar-sub-icon">⌂</span><div class="fo-sidebar-sub-text"><strong>首页</strong><small>工作区概览</small></div></div>
                <span class="fo-sidebar-sub-badge" style="background:var(--surface-hover);color:var(--muted);">HOME</span>
              </button>
            </div>
            <!-- 频道 1: Star 收藏 -->
            <div class="fo-sidebar-sub-wrap">
              <button
                id="gh-sidebar-stars-btn"
                type="button"
                class="fo-sidebar-sub-btn"
                :class="{ on: activeChannel === 'stars' }"
                :title="t('github.channel.starsTitle')"
                @click="switchChannel('stars')"
              >
                <div class="fo-sidebar-sub-main">
                  <span class="fo-sidebar-sub-icon">⭐</span>
                  <div class="fo-sidebar-sub-text">
                    <strong>{{ t('github.channel.stars') }}</strong>
                    <small>{{ t('github.channel.starsSub') }}</small>
                  </div>
                </div>
                <span class="fo-sidebar-sub-badge" style="background: linear-gradient(135deg, #f59e0b, #d97706);">STAR</span>
              </button>
            </div>

            <!-- 频道 2: 趋势榜单 -->
            <div class="fo-sidebar-sub-wrap fo-sidebar-following-wrap">
              <button
                id="gh-sidebar-trending-btn"
                type="button"
                class="fo-sidebar-sub-btn"
                :class="{ on: activeChannel === 'trending' }"
                :title="t('github.channel.trendingTitle')"
                @click="switchChannel('trending')"
              >
                <div class="fo-sidebar-sub-main">
                  <span class="fo-sidebar-sub-icon">🔥</span>
                  <div class="fo-sidebar-sub-text">
                    <strong>{{ t('github.channel.trending') }}</strong>
                    <small>{{ t('github.channel.trendingSub') }}</small>
                  </div>
                </div>
                <span class="fo-sidebar-sub-badge" style="background: linear-gradient(135deg, #ef4444, #f97316);">HOT</span>
              </button>
            </div>

            <!-- 频道 3: Awesome 专区 -->
            <div class="fo-sidebar-sub-wrap fo-sidebar-cache-wrap">
              <button
                id="gh-sidebar-awesome-btn"
                type="button"
                class="fo-sidebar-sub-btn"
                :class="{ on: activeChannel === 'awesome' }"
                :title="t('github.channel.awesomeTitle')"
                @click="switchChannel('awesome')"
              >
                <div class="fo-sidebar-sub-main">
                  <span class="fo-sidebar-sub-icon">🌟</span>
                  <div class="fo-sidebar-sub-text">
                    <strong>{{ t('github.channel.awesome') }}</strong>
                    <small>{{ t('github.channel.awesomeSub') }}</small>
                  </div>
                </div>
                <span class="fo-sidebar-sub-badge" style="background: linear-gradient(135deg, #0284c7, #0ea5e9);">AWESOME</span>
              </button>
            </div>

            <!-- 频道 4: 我的仓库 -->
            <div class="fo-sidebar-sub-wrap fo-sidebar-repos-wrap">
              <button
                id="gh-sidebar-repos-btn"
                type="button"
                class="fo-sidebar-sub-btn"
                :class="{ on: activeChannel === 'repos' }"
                :title="t('github.channel.reposTitle')"
                @click="switchChannel('repos')"
              >
                <div class="fo-sidebar-sub-main">
                  <span class="fo-sidebar-sub-icon">📦</span>
                  <div class="fo-sidebar-sub-text">
                    <strong>{{ t('github.channel.repos') }}</strong>
                    <small>{{ t('github.channel.reposSub') }}</small>
                  </div>
                </div>
                <span class="fo-sidebar-sub-badge" style="background: linear-gradient(135deg, #0284c7, #0ea5e9);">REPOS</span>
              </button>
            </div>
          </div>

          <!-- 2. 左侧边栏：文件夹树 / 未分组 双视图切换 -->
          <header class="gh-bili-sidebar-head gh-sidebar-mode-head">
            <div class="gh-sidebar-mode-tabs" role="tablist" aria-label="侧边栏视图切换">
              <button
                type="button"
                role="tab"
                class="gh-sidebar-mode-tab"
                :class="{ active: sidebarTab === 'folders' }"
                :aria-selected="sidebarTab === 'folders'"
                title="按文件夹树快速切换分组"
                @click="sidebarTab = 'folders'"
              >
                <span>文件夹</span>
                <span class="gh-sidebar-mode-badge">{{ totalFolderCount }}</span>
              </button>
              <button
                type="button"
                role="tab"
                class="gh-sidebar-mode-tab"
                :class="{ active: sidebarTab === 'uncat', 'is-drop-active': isUncatTabDropActive }"
                :aria-selected="sidebarTab === 'uncat'"
                title="查看未分组仓库；拖拽仓库到此可取消分组"
                @click="sidebarTab = 'uncat'"
                @dragover="onUncatTabDragOver"
                @dragleave="onUncatTabDragLeave"
                @drop="onUncatTabDrop"
              >
                <span>未分组</span>
                <span class="gh-sidebar-mode-badge">{{ uncatCount }}</span>
              </button>
            </div>
            <button class="fo-sidebar-add" id="gh-folder-add-btn" type="button" :title="t('github.lists.new')" :aria-label="t('github.lists.new')" @click="gitHubService.promptCreateFolder()">＋</button>
          </header>
          <nav class="gh-bili-folder-list" id="gh-folder-list">
            <GitHubSidebarFolders
              v-if="sidebarTab === 'folders'"
              :active="active"
              @ensure-stars-channel="switchChannel('stars')"
            />
            <GitHubSidebarUncat v-else :active="active" />
          </nav>
        </aside>

        <!-- 3. 主视图容器：根据当前频道动态切换 -->
        <section class="gh-bili-main" id="gh-bili-main">
          <GitHubDashboard v-if="activeChannel === 'dashboard'" :active="active" :account-revision="accountRevision" :show-results="Boolean(dashboardSearchMode)" @channel="switchChannel" @settings="openAccountSettings" @notifications="gitHubNotificationsController.open()">
            <template #search>
              <div class="card-fullscreen-gh-search">
                <form class="gh-search-box" role="search" @submit.prevent="submitDashboardSearch">
                  <button type="button" class="gh-search-mode-toggle" :title="searchScope === 'local' ? t('github.searchScope.toGlobal') : t('github.searchScope.toLocal')" @click="toggleSearchScope">
                    <span class="gh-mode-icon">{{ searchScope === 'local' ? '⭐' : '🌐' }}</span>
                    <span class="gh-mode-text">{{ searchScope === 'local' ? t('github.searchScope.local') : t('github.searchScope.global') }}</span><span class="gh-mode-arrow">▾</span>
                  </button>
                  <input v-model="searchText" :placeholder="searchPlaceholder" aria-label="搜索 GitHub 仓库" autocomplete="off" />
                  <button v-if="searchScope === 'local'" type="button" class="gh-search-rule-btn" :class="`rule-${activeRuleMeta.id}`" :title="t('github.ruleHint', { rule: activeRuleMeta.name, desc: activeRuleMeta.desc })" @click.stop="cycleSearchRule"><span class="gh-search-rule-icon">{{ activeRuleMeta.icon }}</span><span class="gh-search-rule-text">{{ activeRuleMeta.name }}</span></button>
                  <button v-show="searchText" type="button" class="gh-search-clear-btn" :title="t('github.clearSearch')" @click="clearSearch"><AppIcon name="close" :size="12" /></button>
                  <button type="submit" title="搜索" aria-label="搜索">⌕</button>
                </form>
              </div>
            </template>
            <template #results>
              <GitHubGlobalSearch v-if="dashboardSearchMode === 'global'" embedded :query="globalSearchQuery" :request-id="globalSearchRequestId" :rule="globalSearchRule" @back="clearSearch" />
              <GitHubLocalSearch v-else-if="dashboardSearchMode === 'local'" @back="clearSearch" />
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
              <GitHubHero @open-ai-settings="openAiSettings" @open-guide="isGuideOpen = true">
                <template #search>
                  <div class="card-fullscreen-gh-search gh-hero-search-box-wrap" id="gh-head-search-wrap">
                    <form id="gh-search-form" class="gh-search-box" @submit.prevent="submitSearch">
                      <button type="button" id="gh-search-mode-toggle" class="gh-search-mode-toggle" :title="searchScope === 'local' ? t('github.searchScope.toGlobal') : t('github.searchScope.toLocal')" @click="toggleSearchScope">
                        <span id="gh-mode-icon" class="gh-mode-icon">{{ searchScope === 'local' ? '⭐' : '🌐' }}</span>
                        <span id="gh-mode-text" class="gh-mode-text">{{ searchScope === 'local' ? t('github.searchScope.local') : t('github.searchScope.global') }}</span>
                        <span class="gh-mode-arrow">▾</span>
                      </button>
                      <input id="gh-search-input" v-model="searchText" :placeholder="searchPlaceholder" autocomplete="off" @input="updateLocalSearch" />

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
                      <button type="submit" id="gh-search-submit-btn" title="搜索">⌕</button>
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
              <GitHubStarsBoard :active="active && activeChannel === 'stars'" />
            </div>
          </template>

          <!-- 视图 B: 趋势榜单 -->
          <template v-else-if="activeChannel === 'trending'">
            <GitHubTrending />
          </template>

          <!-- 视图 C: Awesome 专区 -->
          <template v-else-if="activeChannel === 'awesome'">
            <GitHubAwesome />
          </template>

          <!-- 视图 D: 我的仓库 (Topic 看板) -->
          <template v-else-if="activeChannel === 'repos'">
            <GitHubMyRepos :active="active && activeChannel === 'repos'" />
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

.gh-sidebar-mode-head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 6px 6px !important;
}

.gh-sidebar-mode-tabs {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 3px;
  padding: 3px;
  border-radius: 10px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.gh-sidebar-mode-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-width: 0;
  height: 26px;
  padding: 0 6px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}

.gh-sidebar-mode-tab:hover {
  color: var(--heading);
}

.gh-sidebar-mode-tab.active {
  background: var(--panel);
  color: var(--heading);
  border-color: var(--border);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.gh-sidebar-mode-tab.is-drop-active {
  border-color: var(--window-focus-color, #0ea5e9);
  border-style: dashed;
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 14%, var(--panel));
  color: var(--window-focus-color, #0ea5e9);
}

.gh-sidebar-mode-badge {
  font-size: 10px;
  font-weight: 600;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--surface-hover, rgba(128, 128, 128, 0.14));
  color: var(--muted);
}

.gh-sidebar-mode-tab.active .gh-sidebar-mode-badge {
  color: #0284c7;
  background: rgba(2, 132, 199, 0.12);
}
</style>
