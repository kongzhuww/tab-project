<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from "vue";
import { useCardActivity } from "../core/useCardActivity";

import {
  aihotFeedState,
  aihotFeedController,
  type AiHotFeedArticle
} from "./aihot-feed-store";
import { aihotViewerController } from "../viewers/store";
import { aiHotService } from "../services/aihot.service";
import { fullscreenCardState } from "../core/fullscreen-card-state";
import { t, currentLanguage } from "../i18n";
import RssChannels from "./RssChannels.vue";
import AiHotArticleContextMenu from "./AiHotArticleContextMenu.vue";
import { EmptyState, PaginationBar, SegmentedTabs, WorkspaceChannels, type WorkspaceChannelItem } from "../sdk/ui";
import { hasExtensionLocalStorage, readExtensionStorage, syncMirroredValue, writeExtensionStorage } from "../core/storage-repo";

const state = aihotFeedState;
const FEED_PAGE_SIZE = 20;
const feedPage = ref(1);
const aihotBodyRef = ref<HTMLElement | null>(null);

const active = useCardActivity("daily-aihot", "/aihot.html").active;
const articleMenu = ref<{
  article: AiHotFeedArticle;
  title: string;
  url: string;
  x: number;
  y: number;
} | null>(null);
function openArticleMenu(article: AiHotFeedArticle, event: MouseEvent) {
  if (!article.url) return;
  articleMenu.value = {
    article,
    title: getArticleTitle(article),
    url: article.url,
    x: event.clientX,
    y: event.clientY,
  };
}
const owner = Symbol("aihot-feed-view");
const rssActive = ref(false);
const CHANNELS_COLLAPSED_KEY = "aihot_sidebar_channels_collapsed";
function readChannelsCollapsed(): boolean {
  try { return localStorage.getItem(CHANNELS_COLLAPSED_KEY) === "true"; }
  catch { return false; }
}
const channelsCollapsed = ref(readChannelsCollapsed());
function toggleChannels(): void {
  channelsCollapsed.value = !channelsCollapsed.value;
  try { localStorage.setItem(CHANNELS_COLLAPSED_KEY, String(channelsCollapsed.value)); } catch {}
}
const channelItems = computed<WorkspaceChannelItem[]>(() => [{
  id: "aihot-sidebar-feed-btn",
  tone: "cache",
  icon: "✦",
  label: t("aihot.nav.feed"),
  detail: t("aihot.nav.feedDesc"),
  badge: "NEWS",
  tip: t("aihot.nav.feed"),
  active: !rssActive.value,
  select: handleSelectAiHotFeed,
}]);
let initialized = false;
watch(active, visible => {
  if (!visible) { articleMenu.value = null; aiHotService.pause(owner); return; }
  if (!initialized) {
    initialized = true;
    state.currentView = "feed";
    state.feedCategory = "";
    try {
      if (localStorage.getItem("lw-aihot-feed-window") === "7d") state.feedWindow = "7d";
    } catch {}
    if (hasExtensionLocalStorage()) {
      void readExtensionStorage(["lw-aihot-feed-window"]).then((stored) => {
        const extWin = stored["lw-aihot-feed-window"];
        if (extWin === "24h" || extWin === "7d") state.feedWindow = extWin;
        else void writeExtensionStorage({ "lw-aihot-feed-window": state.feedWindow });
      }).catch(() => {});
    }
  }
  if (!rssActive.value) aiHotService.activate(owner);
}, { immediate: true, flush: "sync" });
onBeforeUnmount(() => {
  aiHotService.pause(owner);
});
const viewTitle = computed(() => t("aihot.view.feed"));

const displayStatusMessage = computed(() => {
  if (state.statusMessage === "已获取来源数据。") return t("aihot.status.dataFetched");
  if (state.statusMessage === "正在显示缓存，检查更新中…") return t("aihot.status.showingCache");
  if (state.statusMessage === "保留当前已读取的数据；没有数据时显示空列表。") return t("aihot.status.retainedData");
  return state.statusMessage;
});

// 筛选与排序：英文模式下若有 originalTitle 则优先展示，并把具备英文原生标题的内容排在前面
const displayedFeedArticles = computed(() => {
  const base = state.feedArticles;
  if (currentLanguage.value !== "en") return base;
  return [...base].sort((a, b) => {
    const aEn = Boolean(a.originalTitle && /[a-zA-Z]{3,}/.test(a.originalTitle));
    const bEn = Boolean(b.originalTitle && /[a-zA-Z]{3,}/.test(b.originalTitle));
    if (aEn && !bEn) return -1;
    if (!aEn && bEn) return 1;
    return 0;
  });
});

function getArticleTitle(article: AiHotFeedArticle): string {
  if (currentLanguage.value === "en" && article.originalTitle) {
    return article.originalTitle;
  }
  return article.title;
}

function getArticleSourceName(article: AiHotFeedArticle): string {
  const name = article.sourceName || "AI HOT";
  if (currentLanguage.value === "en" && name.includes("：")) {
    return name.split("：")[0].trim();
  }
  return name;
}

const hasContent = computed(() => displayedFeedArticles.value.length > 0);
const feedTotalCount = computed(() => displayedFeedArticles.value.length);
const feedTotalPages = computed(() => Math.max(1, Math.ceil(feedTotalCount.value / FEED_PAGE_SIZE)));
const currentFeedPage = computed(() => Math.min(feedPage.value, feedTotalPages.value));
const pagedFeedArticles = computed(() => {
  const start = (currentFeedPage.value - 1) * FEED_PAGE_SIZE;
  return displayedFeedArticles.value.slice(start, start + FEED_PAGE_SIZE);
});

async function goToFeedPage(targetPage: number) {
  const nextPage = Math.max(1, Math.floor(targetPage));
  if (nextPage > feedTotalPages.value && state.feedHasMore) {
    const loaded = await aiHotService.loadMoreFeed();
    if (!loaded) return;
  }
  feedPage.value = Math.min(nextPage, feedTotalPages.value);
  const mainEl = aihotBodyRef.value?.closest(".aihot-main") as HTMLElement | null;
  if (mainEl) {
    mainEl.scrollTop = 0;
  }
}

const rssChannelsRef = ref<InstanceType<typeof RssChannels> | null>(null);
function handleSelectAiHotFeed() {
  rssChannelsRef.value?.clearSelection();
  handleRssSelected(false);
}

function handleRssSelected(selected: boolean) {
  rssActive.value = selected;
  if (!active.value) return;
  if (selected) aiHotService.pause(owner);
  else aiHotService.activate(owner);
}

function handleOpenFeedArticle(article: AiHotFeedArticle) {
  const win = window as any;
  if (typeof win.openAiHotArticle === "function") {
    win.openAiHotArticle(article.raw || article, article.url);
    return;
  }
  aihotViewerController.openArticle(
    {
      id: article.id,
      title: article.title,
      summary: article.summary,
      sourceName: article.sourceName,
      published: article.published,
      url: article.url
    },
    ""
  );
  aihotFeedController.dispatch("select-article", article);
}

const feedWindowOptions = computed(() => [
  { value: "24h", label: t("aihot.window.24h") },
  { value: "7d", label: t("aihot.window.7d") },
]);

function handleSelectWindow(win: "24h" | "7d") {
  feedPage.value = 1;
  state.feedWindow = win;
  aihotFeedController.dispatch("change-window", win);
  void syncMirroredValue("lw-aihot-feed-window", win, { rawString: true });
}
</script>

<template>
  <div class="vue-aihot-wrapper" :inert="!active">
    <section id="daily-aihot" class="card wide" :class="{ 'card-fullscreen': fullscreenCardState.activeId === 'daily-aihot' }">
      <div class="aihot-workspace">
      <nav id="aihot-tabs" class="aihot-tabs" :aria-label="t('aihot.nav.label')">
        <WorkspaceChannels
          :collapsed="channelsCollapsed"
          :items="channelItems"
          :title="t('workspace.channels.title')"
          :action="channelsCollapsed ? t('workspace.channels.expand') : t('workspace.channels.collapse')"
          :tip="channelsCollapsed ? t('workspace.channels.expand') : t('workspace.channels.collapse')"
          @toggle="toggleChannels"
        />
      </nav>
      <main class="aihot-main">
        <header class="card-head">
          <span class="bar" style="background: linear-gradient(180deg,#34d399,#38bdf8)"></span>
          <h2 id="aihot-title">{{ viewTitle }}</h2>
          <SegmentedTabs
            v-if="!rssActive"
            id="aihot-window-pills"
            class="aihot-head-window-pills"
            size="xs"
            :model-value="state.feedWindow"
            :options="feedWindowOptions"
            aria-label="资讯时间窗口"
            @change="(val) => handleSelectWindow(val as '24h' | '7d')"
          />
        </header>
        <RssChannels ref="rssChannelsRef" :active="active" @custom-selected="handleRssSelected" />

      <!-- 核心内容展示区 -->
      <p v-if="!rssActive && state.statusMessage" class="muted small" role="status">{{ displayStatusMessage }}</p>
      <p v-if="!rssActive && state.errorMessage && hasContent" class="notice" role="status">{{ state.errorMessage }}</p>
      <div v-if="!rssActive" id="aihot-body" ref="aihotBodyRef">
        <!-- 错误提示（无可用内容时呈现） -->
        <EmptyState
          v-if="state.errorMessage && !hasContent"
          variant="error"
          compact
          :title="state.errorMessage"
        />

        <!-- 加载中状态（无可用内容时呈现） -->
        <EmptyState
          v-else-if="state.isLoading && !hasContent"
          variant="loading"
          compact
          :title="t('aihot.loading')"
        />

        <!-- 视图：✦ 精选资讯 (feed) -->
        <div class="aihot-grid" v-else>
          <a
            v-for="(item, itemIdx) in pagedFeedArticles"
            :key="item.id || item.title + itemIdx"
            :href="item.url"
            target="_blank"
            rel="noreferrer"
            class="aihot-item"
            @click.prevent="handleOpenFeedArticle(item)"
            @contextmenu.prevent.stop="openArticleMenu(item, $event)"
          >
            <span class="aihot-rank" :class="{ top: (currentFeedPage - 1) * FEED_PAGE_SIZE + itemIdx < 3 }">
              {{ (currentFeedPage - 1) * FEED_PAGE_SIZE + itemIdx + 1 }}
            </span>
            <div style="min-width:0;flex:1">
              <div class="aihot-t">{{ getArticleTitle(item) }}</div>
              <p class="aihot-s" v-if="item.summary">{{ item.summary }}</p>
              <div class="aihot-m">
                <span>
                  <span
                    class="aihot-tag"
                    style="margin-right:6px"
                    v-if="item.category"
                  >
                    {{ item.category }}
                  </span>
                  {{ getArticleSourceName(item) }}
                </span>
                <time>{{ item.published }}</time>
              </div>
            </div>
          </a>
          <EmptyState
            v-if="!pagedFeedArticles.length"
            compact
            icon-name="book"
            :title="t('aihot.emptyFeed')"
          />
        </div>

        <footer v-if="feedTotalPages > 1 || state.feedHasMore" class="aihot-pagination-foot">
          <PaginationBar
            aria-label="AI HOT 精选资讯分页"
            :current-page="currentFeedPage"
            :total-pages="feedTotalPages"
            :loading="state.isLoading || state.feedLoadingMore"
            :has-next="currentFeedPage < feedTotalPages || state.feedHasMore"
            show-jumper
            :jumper-prefix="`共 ${feedTotalPages} 页 / ${feedTotalCount}${state.feedHasMore ? '+' : ''} 条，跳至`"
            jumper-aria-label="跳转页码"
            @page="goToFeedPage"
          />
        </footer>
      </div>
      </main>
      </div>
      <AiHotArticleContextMenu
        v-if="articleMenu"
        :key="`${articleMenu.url}:${articleMenu.x}:${articleMenu.y}`"
        :target="{
          title: articleMenu.title,
          url: articleMenu.url,
          x: articleMenu.x,
          y: articleMenu.y,
          hasViewer: true,
        }"
        @open-viewer="handleOpenFeedArticle(articleMenu.article)"
        @close="articleMenu = null"
      />
    </section>
  </div>

</template>

<style scoped>
.aihot-head-window-pills {
  margin-left: auto;
}
.aihot-pagination-foot {
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid var(--border);
}
</style>
