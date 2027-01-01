<template>
  <div class="fo-bili-toolbar">
    <div class="fo-bili-sort"><span class="fo-vue-feed-label">搜索结果：{{ searchPageKeyword }}</span></div>
    <div class="fo-bili-actions"><button type="button" @click="closeSearchPage">返回个性推荐</button></div>
  </div>
  <div v-if="searchPageLoading && !searchPageResults.length" class="fo-bili-loading" role="status"><i></i><span>正在搜索 B站视频…</span></div>
  <EmptyState
    v-else-if="searchPageError && !searchPageResults.length"
    class="fo-bili-empty"
    variant="error"
    compact
    :description="searchPageError"
    action-label="重试"
    @action="loadSearchPage(searchPageKeyword, searchPageNumber)"
  />
  <template v-else>
    <div v-if="searchPageLoading" class="fo-bili-loading" role="status"><i></i><span>正在刷新搜索结果…</span></div>
    <EmptyState
      v-else-if="searchPageError"
      class="fo-bili-empty"
      variant="error"
      compact
      :description="searchPageError"
      action-label="重试"
      @action="loadSearchPage(searchPageKeyword, searchPageNumber)"
    />
    <div class="fo-bili-grid">
      <EmptyState
        v-if="!searchPageResults.length"
        class="fo-bili-empty"
        compact
        icon-name="search"
        description="没有找到相关视频，换个关键词试试。"
      />
      <article v-for="item in searchPageResults" :key="item.bvid || item.aid" class="fo-bili-card" draggable="true" @dragstart="dragVideo($event, item)" @contextmenu.prevent.stop="openSuggestContextMenu($event, item)">
        <div class="fo-bili-thumb">
          <a class="fo-cover-link" :href="`https://www.bilibili.com/video/${item.bvid || `av${item.aid}`}`" @click.prevent="openVideoItem(item)"><img loading="lazy" decoding="async" referrerpolicy="no-referrer" :src="item.cover" alt="" /></a>
          <span class="fo-bili-count">▣ {{ item.playText }}</span><span class="fo-bili-duration">{{ item.durationText }}</span>
        </div>
        <div class="fo-bili-title-row"><a class="fo-bili-title" :href="`https://www.bilibili.com/video/${item.bvid || `av${item.aid}`}`" @click.prevent="openVideoItem(item)">{{ item.title }}</a></div>
        <div class="fo-bili-meta"><span>{{ item.upper }}</span></div>
      </article>
    </div>
    <PaginationBar
      v-if="searchPageNumber > 1 || searchPageHasNext"
      class="sdk-pagination"
      aria-label="搜索结果分页"
      :current-page="searchPageNumber"
      :total-pages="searchTotalPages"
      :loading="searchPageLoading"
      :has-next="searchPageHasNext"
      :summary-text="searchPageTotal ? `共 ${searchPageTotal} 页` : ''"
      @page="scrollOrganizerTop(); loadSearchPage(searchPageKeyword, $event)"
    />
  </template>
</template>

<script setup lang="ts">
import { dragVideo } from '../layout/hanging-rail';
import { EmptyState, PaginationBar } from "../sdk/ui";
import { useBiliWorkspaceSession } from "./bili-workspace-session";

const { scrollOrganizerTop, search } = useBiliWorkspaceSession();
const {
  searchPageKeyword,
  searchPageNumber,
  searchPageTotal,
  searchPageHasNext,
  searchPageLoading,
  searchPageError,
  searchPageResults,
  searchTotalPages,
  openVideoItem,
  openSuggestContextMenu,
  loadSearchPage,
  closeSearchPage,
} = search;
</script>
