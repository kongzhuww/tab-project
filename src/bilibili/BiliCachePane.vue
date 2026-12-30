<template>
  <section id="fo-vue-cache-main" :ref="(el) => setOrganizerMain(el as HTMLElement | null)" class="fo-bili-main">
    <BiliCacheSettingsView v-if="cacheSettingsOpen" :active="recommendationHostActive" @back="cacheSettingsOpen = false" />
    <template v-else>
      <header class="fo-bili-hero fo-hero-persistent fo-cached-hero">
        <div class="fo-hero-left"><div class="fo-bili-cover">💾</div><div class="fo-hero-folder-info"><h3>缓存视频</h3><p>{{ organizer.cachedVideos.length }} 个缓存记录 · 点击缓存设置管理存放目录</p></div></div>
        <div class="fo-bili-actions"><button type="button" class="primary" @click="dispatch('organizer-open')">返回收藏夹</button><button type="button" @click="cacheSettingsOpen = true">缓存设置</button></div>
      </header>
      <div v-if="organizer.cacheLoading && !organizer.cachedVideos.length" class="fo-bili-loading"><i></i><span>正在读取本地缓存…</span></div>
      <div v-else :aria-busy="organizer.cacheLoading" class="fo-bili-grid fo-favorites-grid fo-cached-video-grid" :style="{ '--favorite-columns': gridColumns }">
        <EmptyState
          v-if="!organizer.cachedVideos.length"
          class="fo-bili-empty"
          compact
          icon-name="download"
          description="还没有缓存视频。可从视频卡片的“更多操作”中选择“缓存视频”。"
        />
        <article v-for="item in pagedCachedVideos" :key="item.id" class="fo-bili-card fo-cached-video-card">
          <div class="fo-bili-thumb"><button class="fo-cached-play" type="button" @click="dispatch('cache-play', item.id)"><img loading="lazy" referrerpolicy="no-referrer" :src="item.cover" alt="" /><span class="fo-cached-local-badge">LOCAL</span></button></div>
          <div class="fo-bili-title-row"><button class="fo-bili-title fo-cached-title" type="button" @click="dispatch('cache-play', item.id)">{{ item.title }}</button><button class="fo-card-more" type="button" aria-label="删除缓存" @click="dispatch('cache-delete', item.id)"><AppIcon name="close" :size="13" /></button></div>
          <div class="fo-bili-meta"><span>{{ item.sizeText }}</span><span>缓存于 {{ item.cachedDate }}</span></div>
        </article>
      </div>
      <PaginationBar
        v-if="cacheTotalPages > 1"
        class="fo-cache-pager"
        :current-page="cachePage"
        :total-pages="cacheTotalPages"
        compact
        aria-label="缓存视频分页"
        @page="cachePage = $event"
      />
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { AppIcon, EmptyState, PaginationBar } from "../sdk/ui";
import BiliCacheSettingsView from "./BiliCacheSettingsView.vue";
import { useBiliWorkspaceSession } from "./bili-workspace-session";

const {
  organizer,
  recommendationHostActive,
  gridColumns,
  gridPageSize,
  setOrganizerMain,
  dispatch,
} = useBiliWorkspaceSession();

const cacheSettingsOpen = ref(false);
const cachePage = ref(1);

const cacheTotalPages = computed(() =>
  Math.max(1, Math.ceil(organizer.value.cachedVideos.length / gridPageSize.value))
);
const pagedCachedVideos = computed(() =>
  organizer.value.cachedVideos.slice((cachePage.value - 1) * gridPageSize.value, cachePage.value * gridPageSize.value)
);

watch(cacheTotalPages, total => {
  cachePage.value = Math.min(cachePage.value, total);
});
watch(gridPageSize, () => {
  cachePage.value = Math.min(cachePage.value, cacheTotalPages.value);
});
watch(recommendationHostActive, active => {
  if (!active) cacheSettingsOpen.value = false;
});
</script>

<style scoped>
.fo-cached-play { display:block;width:100%;height:100%;padding:0;overflow:hidden;border:0;border-radius:8px;background:transparent;cursor:pointer; }
.fo-cached-title { width:100%;padding:0;border:0;background:transparent;text-align:left;cursor:pointer; }
.fo-cached-local-badge { position:absolute;left:6px;bottom:6px;padding:2px 6px;border-radius:4px;background:rgba(5,150,105,.88);color:#fff;font-size:8px;font-weight:800;letter-spacing:.6px;pointer-events:none; }
.fo-cached-hero .fo-bili-cover { color:#fff;font-size:25px;background:linear-gradient(145deg,var(--brand-success),#059669); }
.fo-cache-pager { margin-top: 14px; }
</style>
