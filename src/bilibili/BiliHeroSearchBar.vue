<template>
  <div class="card-fullscreen-bili-search fo-hero-bili-search" ref="searchHostRef">
    <form class="card-fullscreen-bili-searchbar" role="search" @submit.prevent="onSearchSubmit">
      <input
        v-model="biliSearchQuery"
        type="search"
        autocomplete="off"
        :placeholder="t('bili.workspace.searchPlaceholder')"
        :aria-label="t('bili.workspace.searchAria')"
        @focus="onSearchFocus"
        @input="onSearchInputChange"
      />
      <button type="submit" :title="t('bili.workspace.searchBtnTip')"><AppIcon name="search" :size="14" /></button>
    </form>

    <div
      v-if="isSearchSuggestVisible"
      class="card-fullscreen-bili-suggestions"
      role="listbox"
    >
      <div class="card-fullscreen-bili-suggest-head">
        <span>{{ searchSuggestHeadTitle }}</span>
        <small>{{ searchSuggestHeadSubtitle }}</small>
      </div>
      <p v-if="isSearchLoading" class="card-fullscreen-bili-suggest-status">正在获取推荐 / 搜索中…</p>
      <p v-else-if="!searchSuggestResults.length && !isSearchLoading" class="card-fullscreen-bili-suggest-status">暂无联想结果，按回车在插件内搜索</p>
      <template v-else>
        <button
          v-for="item in searchSuggestResults"
          :key="item.bvid || item.aid"
          type="button"
          class="card-fullscreen-bili-video-row"
          role="option"
          @click="openVideoItem(item)"
          @contextmenu.prevent="openSuggestContextMenu($event, item)"
        >
          <span class="card-fullscreen-bili-thumb">
            <img :src="item.cover" alt="" referrerpolicy="no-referrer" loading="lazy" />
            <i v-if="item.durationText">{{ item.durationText }}</i>
          </span>
          <span class="card-fullscreen-bili-video-copy">
            <strong>{{ item.title }}</strong>
            <small>{{ item.upper }} · {{ item.playText }}播放</small>
          </span>
        </button>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { AppIcon } from "../sdk/ui";
import { t } from "../i18n";
import { useBiliWorkspaceSession } from "./bili-workspace-session";

const searchHostRef = ref<HTMLElement | null>(null);
const { search } = useBiliWorkspaceSession();
const {
  biliSearchQuery,
  isSearchSuggestVisible,
  isSearchLoading,
  searchSuggestHeadTitle,
  searchSuggestHeadSubtitle,
  searchSuggestResults,
  registerSearchHost,
  unregisterSearchHost,
  onSearchFocus,
  onSearchInputChange,
  onSearchSubmit,
  openVideoItem,
  openSuggestContextMenu,
} = search;

onMounted(() => {
  registerSearchHost(searchHostRef.value);
});

onBeforeUnmount(() => {
  unregisterSearchHost(searchHostRef.value);
});
</script>
