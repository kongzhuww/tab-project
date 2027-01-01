<template>
  <section id="fo-vue-recommend-main" :ref="(el) => setOrganizerMain(el as HTMLElement | null)" class="fo-bili-main">
    <header class="fo-bili-hero">
      <div class="fo-bili-cover fo-vue-recommend-cover"><span><AppIcon name="sparkles" :size="22" /></span></div>
      <div class="fo-bili-heading"><div class="fo-feed-hero-title"><h3>{{ organizer.specialTitle }}</h3></div><p>{{ organizer.specialSubtitle }}</p></div>
      <BiliHeroSearchBar />
      <div class="fo-bili-actions"><button type="button" @click="dispatch('organizer-open')">返回收藏夹</button></div>
    </header>

    <BiliSearchResultsView v-if="search.searchPageOpen.value" />
    <template v-else>
      <div class="fo-bili-toolbar"><div class="fo-bili-sort"><span class="fo-vue-feed-label"><AppIcon name="flame" :size="13" /> 猜你喜欢与热门精选</span></div><div class="fo-feed-count-tag">本页共 {{ organizer.specialVideos.length }} 个视频</div></div>
      <div v-if="organizer.specialLoading && !organizer.specialVideos.length" class="fo-bili-loading"><i></i><span>正在加载个性化推荐视频…</span></div>
      <EmptyState
        v-else-if="organizer.specialError"
        class="fo-bili-empty"
        variant="error"
        compact
        :description="organizer.specialError"
      />
      <div v-else :aria-busy="organizer.specialLoading" class="fo-bili-grid fo-favorites-grid" :style="{ '--favorite-columns': gridColumns }">
        <EmptyState
          v-if="!organizer.specialVideos.length"
          class="fo-bili-empty"
          compact
          icon-name="sparkles"
          description="暂无推荐视频。"
        />
        <article v-for="video in organizer.specialVideos" :key="video.id" class="fo-bili-card" draggable="true" @dragstart="dragVideo($event, video)" @contextmenu.prevent.stop="openMenuId = video.id">
          <div class="fo-bili-thumb"><a class="fo-cover-link" draggable="false" :href="video.url" target="_blank" rel="noreferrer" @click.prevent="dispatch('special-play-video', video)"><img draggable="false" loading="lazy" decoding="async" referrerpolicy="no-referrer" :src="toHttpsUrl(video.cover)" alt="" /></a><span class="fo-bili-count">▣ {{ video.playCount }}</span><span class="fo-bili-duration">{{ video.duration }}</span></div>
          <div class="fo-bili-title-row">
            <a class="fo-bili-title" :href="video.url" target="_blank" rel="noreferrer" @click.prevent="dispatch('special-play-video', video)">{{ video.title }}</a>
            <button class="fo-card-more" type="button" aria-label="更多操作" :aria-expanded="openMenuId === video.id" @click.stop="toggleVideoMenu(video.id)"><AppIcon name="more-vertical" :size="14" /></button>
            <div v-if="openMenuId === video.id" class="fo-card-menu">
              <button type="button" @click="dispatch('special-video-action', { video, id: video.id, action: 'add-to-favorite' }); openMenuId = ''"><AppIcon name="star" :size="12" /> <span>添加到收藏夹</span></button>
              <button type="button" @click="dispatch('special-video-action', { id: video.id, action: 'play' }); openMenuId = ''">本地播放与评论</button>
              <button type="button" @click="dispatch('special-video-action', { id: video.id, action: 'subtitle' }); openMenuId = ''">字幕提取</button>
              <button type="button" @click="dispatch('special-video-action', { id: video.id, action: 'cache' }); openMenuId = ''">缓存视频</button>
              <button type="button" @click="dispatch('special-video-action', { id: video.id, action: 'open' }); openMenuId = ''">打开网页</button>
            </div>
          </div>
          <div class="fo-bili-meta">
            <span
              class="fo-bili-author clickable"
              title="点击查看 UP 主详情与近期投稿"
              @click.stop.prevent="openUpPreview($event, { mid: video.authorMid, name: video.author, face: video.authorFace })"
            >{{ video.author }}</span>
            <span>{{ video.favoriteDate }}</span>
          </div>
        </article>
      </div>
      <PaginationBar
        v-if="organizer.specialPage > 1 || organizer.specialVideos.length > 0"
        class="sdk-pagination"
        aria-label="个性推荐分页"
        :current-page="organizer.specialPage"
        :total-pages="recommendationTotalPages"
        :max-jump-page="Math.max(999, recommendationTotalPages)"
        :loading="organizer.specialLoading"
        :has-next="true"
        show-jumper
        :jumper-prefix="`第 ${organizer.specialPage} 页，跳至`"
        jumper-aria-label="跳转推荐页码"
        @page="scrollOrganizerTop(); dispatch('recommendations-page', $event)"
      />
    </template>
  </section>
</template>

<script setup lang="ts">
import { dragVideo } from '../layout/hanging-rail';
import { computed, ref, watch } from "vue";
import { AppIcon, EmptyState, PaginationBar } from "../sdk/ui";
import { toHttpsUrl } from "../core/url-utils";
import BiliHeroSearchBar from "./BiliHeroSearchBar.vue";
import BiliSearchResultsView from "./BiliSearchResultsView.vue";
import { useBiliWorkspaceSession } from "./bili-workspace-session";

const {
  organizer,
  gridColumns,
  openMenuId,
  setOrganizerMain,
  scrollOrganizerTop,
  dispatch,
  toggleVideoMenu,
  openUpPreview,
  search,
} = useBiliWorkspaceSession();

const recommendationMaxPage = ref(1);
watch(
  () => [organizer.value.mode, organizer.value.specialPage] as const,
  ([mode, sp]) => {
    if (mode === "recommendations") {
      recommendationMaxPage.value = Math.max(recommendationMaxPage.value, sp || 1);
    }
  },
  { immediate: true }
);
const recommendationTotalPages = computed(() =>
  Math.max(3, recommendationMaxPage.value, organizer.value.specialPage + 1)
);
</script>

<style scoped>
.fo-vue-recommend-cover {
  background: linear-gradient(145deg, #f472b6, #fb7185);
}
.fo-vue-recommend-cover span {
  font-size: 24px;
}
</style>
