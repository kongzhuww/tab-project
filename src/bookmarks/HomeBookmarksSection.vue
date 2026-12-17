<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from "vue";
import AppIcon from "../components/AppIcon.vue";
import BookmarkBoard from "./BookmarkBoard.vue";
import LauncherAiHotCard from "../launcher/LauncherAiHotCard.vue";
import LauncherBookGuideDialog from "../launcher/LauncherBookGuideDialog.vue";
import {
  homePrefsState,
  type HomeBottomModuleId,
} from "../launcher/home-prefs-state";
import { getHeroComponentGridStyle, getHeroComponentSpan } from "../launcher/hero-placement-store";
import { pluginMarketController } from "../modules/market-store";
import { clockState } from "../clock/store";
import { getHomeWidgetFontFamily } from "../modules/widget-font-store";
import { getWidgetSkin } from "../modules/widget-skin-store";
import { getGlassSurfaceProps } from "../toolkit";

const sitesGlass = getGlassSurfaceProps({ active: true, blur: 10, saturate: 120, radius: 18 });
const sitesTypographyStyle = computed(() => ({
  ...sitesGlass.style,
  "--lw-glass-opacity-scale": "calc(var(--sites-opacity, 0.94) / 0.94)",
  ...(clockState.bottom.isCustomColor ? { color: clockState.bottom.colorHex } : {}),
}));

const BookmarkLauncherDialog = defineAsyncComponent(() => import("./BookmarkLauncherDialog.vue"));
const GitHubStarsLauncherDialog = defineAsyncComponent(() => import("../github/GitHubStarsLauncherDialog.vue"));
const HomeGitHubStarsBoard = defineAsyncComponent(() => import("../github/HomeGitHubStarsBoard.vue"));
const HomeGitHubSection = defineAsyncComponent(() => import("../github/HomeGitHubSection.vue"));
const HomeTodoistCard = defineAsyncComponent(() => import("../todoist/HomeTodoistCard.vue"));

const isOverlapMerged = computed(() =>
  Boolean(homePrefsState.allowSitesGithubOverlap && homePrefsState.showSites && homePrefsState.showHomeGitHub)
);
const showBottomGithub = computed(() => homePrefsState.showHomeGitHub && !isOverlapMerged.value);
const showBottomMedia = computed(() => pluginMarketController.isInstalled("daily-aihot") && homePrefsState.showHomeNews);
const showBottomTodo = computed(() => pluginMarketController.isInstalled("todoist") && homePrefsState.showTodo);

function matrixAttrs(id: HomeBottomModuleId) {
  const span = getHeroComponentSpan(id);
  return {
    style: getHeroComponentGridStyle(id),
    cols: span.cols,
    rows: span.rows,
  };
}

const sitesMatrix = computed(() => matrixAttrs("sites"));
const githubMatrix = computed(() => matrixAttrs("github"));
const mediaMatrix = computed(() => matrixAttrs("media"));
const todoMatrix = computed(() => matrixAttrs("todo"));

const sitesMergedStyle = computed(() => ({
  ...sitesTypographyStyle.value,
  ...sitesMatrix.value.style,
  fontFamily: getHomeWidgetFontFamily(effectiveBoardMode.value === "github" ? "home-github" : "home-sites"),
}));

const HOME_SITES_BOARD_MODE_KEY = "lw_home_sites_board_mode";
type HomeSitesBoardMode = "bookmarks" | "github";

function readInitialSitesBoardMode(): HomeSitesBoardMode {
  try {
    return localStorage.getItem(HOME_SITES_BOARD_MODE_KEY) === "github" ? "github" : "bookmarks";
  } catch {
    return "bookmarks";
  }
}

const sitesBoardMode = ref<HomeSitesBoardMode>(readInitialSitesBoardMode());
const effectiveBoardMode = computed<HomeSitesBoardMode>(() =>
  isOverlapMerged.value ? sitesBoardMode.value : "bookmarks"
);

function toggleSitesBoardMode() {
  const next: HomeSitesBoardMode = effectiveBoardMode.value === "github" ? "bookmarks" : "github";
  sitesBoardMode.value = next;
  try {
    localStorage.setItem(HOME_SITES_BOARD_MODE_KEY, next);
  } catch {}
}

const isGuideOpen = ref(false);
const isLauncherOpen = ref(false);
function openGuide() {
  isGuideOpen.value = true;
}
function closeGuide() {
  isGuideOpen.value = false;
}
function toggleLauncher() {
  isLauncherOpen.value = !isLauncherOpen.value;
}
function closeLauncher() {
  isLauncherOpen.value = false;
}
</script>

<template>
  <section
    class="launcher-group launcher-sites"
    data-hero-widget="sites"
    :data-widget-skin="getWidgetSkin(effectiveBoardMode === 'github' ? 'home-github' : 'home-sites')"
    :class="[sitesGlass.class, { 'home-module-hidden': !homePrefsState.showSites }]"
    :style="sitesMergedStyle"
    :data-matrix-cols="sitesMatrix.cols"
    :data-matrix-rows="sitesMatrix.rows"
    :aria-hidden="!homePrefsState.showSites"
    :inert="!homePrefsState.showSites"
  >
    <header class="launcher-group-head launcher-sites-head" @pointerdown.stop>
      <div id="bookmark-board-header" class="launcher-page-tabs"></div>

      <div class="launcher-sites-actions">
        <!-- 启用重叠切换时：在书签看板与星标看板之间切换 -->
        <button
          v-if="isOverlapMerged"
          class="launcher-page-switch"
          :class="{ active: effectiveBoardMode === 'github' }"
          type="button"
          :title="effectiveBoardMode === 'github' ? '切换回书签看板' : '切换到星标看板'"
          :aria-label="effectiveBoardMode === 'github' ? '切换回书签看板' : '切换到星标看板'"
          :aria-pressed="effectiveBoardMode === 'github'"
          @click="toggleSitesBoardMode"
        >
          <AppIcon name="github" :size="13" />
        </button>

        <!-- 问号左侧：Dawn 风格分类与网站添加启动台入口 -->
        <button
          class="launcher-page-launch"
          :class="{ active: isLauncherOpen }"
          type="button"
          :title="effectiveBoardMode === 'github' ? '星标启动台：分组管理与整理仓库' : '书签启动台：文件夹管理与添加网站'"
          :aria-label="effectiveBoardMode === 'github' ? '打开星标管理启动台' : '打开文件夹启动台'"
          :aria-expanded="isLauncherOpen"
          @click="toggleLauncher"
        >
          <AppIcon name="grid" :size="13" />
        </button>

        <!-- 固定吸附在最右侧的使用指南按钮 -->
        <button
          class="launcher-page-help"
          type="button"
          title="使用指南：如何创建文件夹与整理书签"
          aria-label="使用指南与技巧"
          @click="openGuide"
        >
          ?
        </button>
      </div>
    </header>

    <BookmarkBoard v-if="effectiveBoardMode === 'bookmarks'" header-target="#bookmark-board-header" />
    <HomeGitHubStarsBoard v-else header-target="#bookmark-board-header" />
  </section>

  <!-- 独立星标看板底部模块（未开启重叠时显示） -->
  <HomeGitHubSection
    v-if="showBottomGithub"
    :matrix-style="githubMatrix.style"
    :matrix-cols="githubMatrix.cols"
    :matrix-rows="githubMatrix.rows"
  />

  <!-- 媒体卡片宿主区 -->
  <div
    v-if="showBottomMedia"
    class="launcher-media-stack"
    data-hero-widget="media"
    :style="mediaMatrix.style"
    :data-matrix-cols="mediaMatrix.cols"
    :data-matrix-rows="mediaMatrix.rows"
  >
    <LauncherAiHotCard />
  </div>

  <!-- Todoist 主页底部模块（仅在插件启用且开关开启时显示） -->
  <HomeTodoistCard
    v-if="showBottomTodo"
    data-hero-widget="todo"
    :style="todoMatrix.style"
    :data-matrix-cols="todoMatrix.cols"
    :data-matrix-rows="todoMatrix.rows"
  />

  <!-- 书签看板使用手册（双页立体翻页书本） -->
  <LauncherBookGuideDialog :open="isGuideOpen" @close="closeGuide" />

  <!-- Dawn 风格分类启动台窗口（懒加载、无遮罩） -->
  <GitHubStarsLauncherDialog
    v-if="isLauncherOpen && effectiveBoardMode === 'github'"
    :open="isLauncherOpen"
    @close="closeLauncher"
  />
  <BookmarkLauncherDialog
    v-else-if="isLauncherOpen"
    :open="isLauncherOpen"
    @close="closeLauncher"
  />
</template>

<style scoped>
.launcher-sites-head { flex-wrap: wrap; border-color: var(--border); }
.launcher-sites-actions { margin-left: auto; display: flex; align-items: center; gap: 6px; flex: none; }
.launcher-sites-actions .launcher-page-help { margin-left: 0; }
.launcher-page-switch,
.launcher-page-launch {
  width: 26px;
  height: 26px;
  padding: 0;
  border-radius: 999px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.3));
  background: var(--surface, #ffffff);
  color: var(--muted, #64748b);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: all 0.15s ease;
  flex: none;
}
.launcher-page-switch:hover,
.launcher-page-switch.active,
.launcher-page-launch:hover,
.launcher-page-launch.active {
  background: var(--brand-accent, #0284c7);
  color: #ffffff;
  border-color: var(--brand-accent, #0284c7);
  box-shadow: 0 2px 6px rgba(2, 132, 199, 0.25);
  transform: translateY(-1px);
}
</style>
