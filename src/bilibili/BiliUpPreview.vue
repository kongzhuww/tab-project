<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  AppIcon,
  AppModalShell,
  EmptyState,
  PaginationBar,
  SearchInput,
  SegmentedTabs,
  type SegmentedTabOption
} from "../sdk/ui";
import { getGlassSurfaceProps } from "../toolkit";
import { formatBiliCompactNumber } from "./channel-format";
import { biliMiniPlayerController } from "./mini-player-store";
import { biliMessagePanelController } from "./message-panel-store";
import { windowManagerController, windowManagerState } from "../core/window-manager.store";
import {
  biliUpPreviewController as controller,
  biliUpPreviewState as state,
  type BiliUpPreviewVideo
} from "./up-preview-store";
import type { BiliUpVideoOrder } from "./up-videos";

const previewGlass = getGlassSurfaceProps({ role: "menu", active: true, radius: 12 });
const fallbackAvatar =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2394a3b8'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E";

const SPACE_WINDOW_ID = "bili-up-space-modal";
const spaceModalRef = ref<InstanceType<typeof AppModalShell> | null>(null);
const spaceZIndex = ref(9980);
const spaceMinimized = ref(false);
const armUnfollow = ref(false);
const armBlock = ref(false);
const moreMenuOpen = ref(false);
const searchDraft = ref("");
const bannerBroken = ref(false);

const orderOptions: SegmentedTabOption[] = [
  { value: "pubdate", label: "最新发布" },
  { value: "click", label: "最多播放" },
  { value: "stow", label: "最多收藏" }
];

const spaceUrl = computed(() => (state.mid ? `https://space.bilibili.com/${state.mid}` : "https://www.bilibili.com"));
const totalPages = computed(() =>
  Math.max(1, Math.ceil((state.totalCount || state.spaceVideos.length) / Math.max(1, state.pageSize)))
);
const showBannerPhoto = computed(() => Boolean(state.topPhoto) && !bannerBroken.value);

const statItems = computed(() => [
  { label: "关注数", value: state.followingCount !== null ? formatBiliCompactNumber(state.followingCount) : "—" },
  { label: "粉丝数", value: state.followerCount !== null ? formatBiliCompactNumber(state.followerCount) : "—" },
  { label: "获赞数", value: state.likesCount !== null ? formatBiliCompactNumber(state.likesCount) : "—" },
  { label: "播放数", value: state.viewsCount !== null ? formatBiliCompactNumber(state.viewsCount) : "—" }
]);

function getSpaceElement(): HTMLElement | null {
  return (spaceModalRef.value?.panelRef as HTMLElement | null | undefined) || null;
}

function resolveSpaceTitle(): string {
  return state.name ? `${state.name} 的空间` : "UP 主空间";
}

function syncSpaceWindowMeta() {
  windowManagerController.update(SPACE_WINDOW_ID, {
    title: resolveSpaceTitle(),
    icon: "assets/bilibili.svg"
  });
}

watch(
  () => [state.open, state.mid, state.mode],
  ([open, , mode]) => {
    armUnfollow.value = false;
    armBlock.value = false;
    moreMenuOpen.value = false;
    searchDraft.value = state.keyword || "";
    bannerBroken.value = false;
    if (open && mode === "space") {
      spaceMinimized.value = false;
      const el = getSpaceElement();
      if (el) {
        el.hidden = false;
        el.style.display = "";
      }
      spaceZIndex.value = Math.max(windowManagerState.highestZ + 1, 9980);
      syncSpaceWindowMeta();
    } else if (!open) {
      spaceMinimized.value = false;
    }
  }
);

watch(
  () => state.name,
  () => {
    if (state.open && state.mode === "space") {
      syncSpaceWindowMeta();
    }
  }
);

watch(
  () => state.topPhoto,
  () => {
    bannerBroken.value = false;
  }
);

function handleWindowKeydown(event: KeyboardEvent) {
  if (!state.open || state.mode !== "popover") return;
  if (event.key === "Escape" && !event.defaultPrevented) {
    event.preventDefault();
    event.stopPropagation();
    handleClose();
  }
}

function handleDocumentPointerDown(event: PointerEvent) {
  if (!moreMenuOpen.value) return;
  const target = event.target as HTMLElement | null;
  if (!target?.closest(".up-space-more-wrap")) {
    moreMenuOpen.value = false;
    armBlock.value = false;
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleWindowKeydown);
  document.addEventListener("pointerdown", handleDocumentPointerDown, true);
  windowManagerController.register({
    id: SPACE_WINDOW_ID,
    title: resolveSpaceTitle(),
    icon: "assets/bilibili.svg",
    preserveZIndex: true,
    getElement: getSpaceElement,
    onActivate: () => {
      spaceMinimized.value = false;
      const el = getSpaceElement();
      if (el) {
        el.hidden = false;
        el.style.display = "";
      }
      spaceZIndex.value = Math.max(windowManagerState.highestZ + 1, 9980);
    },
    onMinimize: () => {
      spaceMinimized.value = true;
      const el = getSpaceElement();
      if (el) el.style.display = "none";
    },
    onClose: () => {
      spaceMinimized.value = false;
      armUnfollow.value = false;
      controller.close();
      return true;
    }
  });
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleWindowKeydown);
  document.removeEventListener("pointerdown", handleDocumentPointerDown, true);
  windowManagerController.unregister(SPACE_WINDOW_ID, getSpaceElement);
});

function handleHeroPointerDown(event: PointerEvent) {
  const target = event.target as HTMLElement | null;
  if (target?.closest("a, button, input, textarea, .up-space-more-menu")) return;
  spaceModalRef.value?.onHeaderPointerDown(event);
}

function handleHeroClickCapture(event: MouseEvent) {
  spaceModalRef.value?.onHeaderClickCapture(event);
}

function handleMessageClick() {
  void biliMessagePanelController.openPrivateChat({
    mid: state.mid,
    name: state.name,
    avatar: state.face
  });
  windowManagerController.bringToFront("bili-messages");
  if (spaceZIndex.value >= windowManagerState.highestZ) {
    spaceZIndex.value = Math.max(20, windowManagerState.highestZ - 1);
  }
}

function handleMinimizeClick() {
  if (!state.open || state.mode !== "space") return;
  syncSpaceWindowMeta();
  windowManagerController.minimize(SPACE_WINDOW_ID);
}

function toggleMoreMenu() {
  moreMenuOpen.value = !moreMenuOpen.value;
  if (!moreMenuOpen.value) armBlock.value = false;
}

function handleBlockClick() {
  if (state.blockSubmitting) return;
  if (!state.blocked && !armBlock.value) {
    armBlock.value = true;
    return;
  }
  armBlock.value = false;
  moreMenuOpen.value = false;
  void controller.toggleBlock();
}

function handleReportClick() {
  moreMenuOpen.value = false;
  armBlock.value = false;
  window.open(spaceUrl.value, "_blank", "noopener,noreferrer");
}

function handleFollowClick() {
  if (state.submitting) return;
  if (!state.followed) {
    armUnfollow.value = false;
    void controller.toggleFollow();
    return;
  }
  if (!armUnfollow.value) {
    armUnfollow.value = true;
    return;
  }
  armUnfollow.value = false;
  void controller.toggleFollow();
}

function handleClose() {
  armUnfollow.value = false;
  controller.close();
}

function handleOpenSpace() {
  armUnfollow.value = false;
  controller.openSpace();
}

function handleOrderChange(val: string | number) {
  const next = val === "click" || val === "stow" ? val : "pubdate";
  controller.setOrder(next as BiliUpVideoOrder);
}

function handleSearchSubmit(val: string) {
  controller.setKeyword(val);
}

function handleSearchClear() {
  searchDraft.value = "";
  if (state.keyword) controller.setKeyword("");
}

function handlePageChange(page: number) {
  controller.setPage(page);
}

function handleVideoClick(event: MouseEvent, video: BiliUpPreviewVideo) {
  if (event.ctrlKey || event.metaKey) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();

  if (video.bvid) {
    biliMiniPlayerController.openVideo({
      bvid: video.bvid,
      title: video.title,
      cover: video.cover,
      author: state.name,
      authorFace: state.face,
      mid: state.mid,
      url: video.url
    });
    if (state.mode === "popover") {
      handleClose();
    }
  } else if (video.url && video.url !== "#") {
    window.open(video.url, "_blank");
  }
}
</script>

<template>
  <!-- 1. 轻巧快速预览小窗（保留原交互与位置，内置跳转按钮直达完整空间） -->
  <div
    v-if="state.open && state.mode === 'popover'"
    class="fo-up-preview-backdrop"
    @pointerdown.self="handleClose"
  >
    <aside
      class="fo-up-preview-popover"
      :class="previewGlass.class"
      :style="[previewGlass.style, { left: `${state.left}px`, top: `${state.top}px` }]"
      @keydown.esc.stop.prevent="handleClose"
    >
      <div class="fo-up-preview-head">
        <img class="fo-up-preview-avatar" :src="state.face || fallbackAvatar" alt="" referrerpolicy="no-referrer" />
        <div class="fo-up-preview-meta">
          <div class="fo-up-preview-name-row">
            <a
              class="fo-up-preview-name"
              :href="spaceUrl"
              target="_blank"
              rel="noreferrer"
              title="在 B 站官网打开主页"
            >
              {{ state.name }}
            </a>
            <button
              type="button"
              :class="[
                state.followed ? 'fo-up-preview-unfollow' : 'fo-up-preview-follow',
                { 'is-armed': armUnfollow }
              ]"
              :disabled="state.submitting || state.blockSubmitting"
              @click="handleFollowClick"
            >
              {{ state.submitting ? '处理中…' : armUnfollow ? '确定取消？' : state.followed ? '取消关注' : '+ 关注' }}
            </button>
          </div>
          <p class="fo-up-preview-sign">{{ state.sign || '暂无个人简介' }}</p>
        </div>
        <button type="button" class="fo-up-preview-close" aria-label="关闭预览" @click="handleClose">
          <AppIcon name="close" :size="13" />
        </button>
      </div>

      <div class="fo-up-preview-title-row">
        <span class="fo-up-preview-title-tag">近期投稿视频（最新 2~3 个）</span>
      </div>

      <div class="fo-up-preview-videos">
        <div v-if="state.loading" class="fo-up-preview-loading">
          <span>正在读取近期投稿…</span>
        </div>
        <p v-else-if="state.error" class="fo-up-preview-empty">{{ state.error }}</p>
        <p v-else-if="!state.videos.length" class="fo-up-preview-empty">该 UP 主近期暂无视频动态</p>
        <article v-for="video in state.videos" v-else :key="video.bvid" class="fo-up-preview-video">
          <a
            class="fo-up-preview-thumb"
            :href="video.url"
            :title="`就地播放「${video.title}」（Ctrl+点击在网页打开）`"
            @click="handleVideoClick($event, video)"
          >
            <img :src="video.cover" alt="" loading="lazy" referrerpolicy="no-referrer" />
            <span v-if="video.duration" class="fo-up-preview-duration">{{ video.duration }}</span>
          </a>
          <div class="fo-up-preview-video-info">
            <a
              class="fo-up-preview-video-title"
              :href="video.url"
              :title="`就地播放「${video.title}」（Ctrl+点击在网页打开）`"
              @click="handleVideoClick($event, video)"
            >
              {{ video.title }}
            </a>
            <div class="fo-up-preview-video-meta">
              <span class="fo-up-preview-play">
                <AppIcon name="play" :size="10" />
                <span>{{ video.playCount }}</span>
              </span>
              <span>{{ video.published }}</span>
            </div>
          </div>
        </article>
      </div>

      <div class="fo-up-preview-footer">
        <button type="button" class="fo-up-open-space-btn" @click="handleOpenSpace">
          <AppIcon name="grid" :size="13" />
          <span>进入 TA 的空间 · 查看全部投稿</span>
          <AppIcon name="chevron-right" :size="13" />
        </button>
      </div>
    </aside>
  </div>

  <!-- 2. 完整 UP 主空间弹窗（由小窗内按钮一键展开） -->
  <AppModalShell
    ref="spaceModalRef"
    :open="state.open && state.mode === 'space'"
    window-id="bili-up-space-modal"
    storage-key="bili_up_space_window_v1"
    :aria-label="state.name ? `${state.name} 的投稿空间` : 'UP 主空间'"
    :default-width="980"
    :default-height="660"
    :min-width="640"
    :min-height="460"
    resizable
    draggable
    :show-header="false"
    :close-on-esc="!spaceMinimized"
    :close-on-outside="false"
    no-body-padding
    :z-index="spaceZIndex"
    shell-class="bili-up-space-shell"
    @close="handleClose"
  >
    <div class="up-space-layout">
      <!-- 顶部空间横幅与 UP 主名片（兼作拖拽区与关闭按钮所在区） -->
      <section
        class="up-space-hero"
        :class="{ 'has-banner': showBannerPhoto }"
        @pointerdown="handleHeroPointerDown"
        @click.capture="handleHeroClickCapture"
      >
        <div class="up-space-banner-bg" aria-hidden="true">
          <img
            v-if="showBannerPhoto"
            class="up-space-banner-img"
            :src="state.topPhoto"
            alt=""
            referrerpolicy="no-referrer"
            @error="bannerBroken = true"
          />
          <div class="up-space-banner-scrim" />
        </div>
        <div class="up-space-top-actions">
          <button
            type="button"
            class="up-space-corner-btn"
            title="最小化"
            aria-label="最小化空间"
            @click.stop="handleMinimizeClick"
          >
            <AppIcon name="minus" :size="14" />
          </button>
          <button
            type="button"
            class="up-space-corner-btn"
            title="关闭空间 (Esc)"
            aria-label="关闭空间"
            @click.stop="handleClose"
          >
            <AppIcon name="close" :size="14" />
          </button>
        </div>
        <div class="up-space-hero-inner">
          <img
            class="up-space-avatar"
            :src="state.face || fallbackAvatar"
            :alt="state.name"
            referrerpolicy="no-referrer"
          />
          <div class="up-space-identity">
            <div class="up-space-name-line">
              <a
                class="up-space-name"
                :href="spaceUrl"
                target="_blank"
                rel="noreferrer"
                :title="state.name"
              >
                {{ state.name || 'UP主' }}
              </a>
              <span v-if="state.level > 0" class="up-space-level" :class="`lv-${Math.min(6, state.level)}`">
                LV{{ state.level }}
              </span>
              <span v-if="state.officialTitle" class="up-space-official" :title="state.officialTitle">
                {{ state.officialTitle }}
              </span>
            </div>
            <p class="up-space-sign" :title="state.sign || '暂无个人简介'">
              {{ state.sign || '暂无个人简介' }}
            </p>
          </div>
          <div class="up-space-hero-actions">
            <button
              type="button"
              class="up-space-follow-btn"
              :class="{
                'is-followed': state.followed,
                'is-armed': armUnfollow
              }"
              :disabled="state.submitting || state.blockSubmitting"
              @click="handleFollowClick"
            >
              <AppIcon
                v-if="!state.submitting && !armUnfollow"
                :name="state.followed ? 'check' : 'plus'"
                :size="13"
              />
              <span>
                {{ state.submitting ? '处理中…' : armUnfollow ? '再次点击确认取关' : state.followed ? '已关注' : '关注' }}
              </span>
            </button>
            <button
              type="button"
              class="up-space-msg-btn"
              title="发送 B 站私信"
              @click="handleMessageClick"
            >
              发消息
            </button>
            <div class="up-space-more-wrap">
              <button
                type="button"
                class="up-space-more-btn"
                title="更多操作"
                aria-label="更多操作"
                @click.stop="toggleMoreMenu"
              >
                <AppIcon name="more-vertical" :size="15" />
              </button>
              <div v-if="moreMenuOpen" class="up-space-more-menu" role="menu">
                <button
                  type="button"
                  class="up-space-more-item"
                  :class="{ 'is-danger': !state.blocked && armBlock }"
                  :disabled="state.submitting || state.blockSubmitting"
                  @click.stop="handleBlockClick"
                >
                  {{ state.blockSubmitting ? '处理中…' : state.blocked ? '移出黑名单' : armBlock ? '确定加入黑名单？' : '加入黑名单' }}
                </button>
                <button
                  type="button"
                  class="up-space-more-item"
                  @click.stop="handleReportClick"
                >
                  举报
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 导航工具栏：投稿计数、排序切换、空间内检索、数据统计 -->
      <section class="up-space-toolbar">
        <div class="up-space-toolbar-left">
          <div class="up-space-section-heading">
            <span class="up-space-section-title">视频</span>
            <span class="up-space-section-count">{{ state.totalCount || state.spaceVideos.length }}</span>
          </div>
          <SegmentedTabs
            :model-value="state.order"
            :options="orderOptions"
            size="sm"
            aria-label="投稿排序方式"
            @update:model-value="handleOrderChange"
          />
          <div class="up-space-search-wrap">
            <SearchInput
              v-model="searchDraft"
              size="sm"
              placeholder="搜索投稿标题，回车检索…"
              aria-label="搜索该 UP 主投稿"
              @enter="handleSearchSubmit"
              @clear="handleSearchClear"
            />
          </div>
        </div>
        <div class="up-space-stats" aria-label="UP 主空间统计">
          <div v-for="item in statItems" :key="item.label" class="up-space-stat-item">
            <span class="up-space-stat-label">{{ item.label }}</span>
            <strong class="up-space-stat-value">{{ item.value }}</strong>
          </div>
        </div>
      </section>

      <div v-if="state.sourceNote" class="up-space-source-note">
        <span>{{ state.sourceNote }}</span>
      </div>

      <!-- 多列投稿网格 -->
      <section class="up-space-content">
        <EmptyState
          v-if="state.spaceLoading && !state.spaceVideos.length"
          variant="loading"
          title="正在读取 UP 主投稿…"
          description="请稍候，正在加载视频列表与空间资料"
        />

        <EmptyState
          v-else-if="state.spaceError && !state.spaceVideos.length"
          variant="error"
          title="投稿加载失败"
          :description="state.spaceError"
          action-label="重试加载"
          @action="controller.retry()"
        />

        <EmptyState
          v-else-if="!state.spaceVideos.length"
          variant="empty"
          icon-name="play"
          :title="state.keyword ? `未找到包含「${state.keyword}」的投稿` : '该 UP 主暂无公开视频投稿'"
          :description="state.keyword ? '试试更换关键词或清空搜索条件' : '可稍后重试或切换排序查看'"
          :action-label="state.keyword ? '清空搜索' : ''"
          @action="handleSearchClear"
        />

        <div v-else class="up-space-grid" :class="{ 'is-loading': state.spaceLoading }">
          <article
            v-for="video in state.spaceVideos"
            :key="video.bvid || video.url"
            class="up-space-card"
          >
            <a
              class="up-space-thumb"
              :href="video.url"
              :title="`点击就地播放「${video.title}」（Ctrl+点击在网页打开）`"
              @click="handleVideoClick($event, video)"
            >
              <img :src="video.cover" :alt="video.title" loading="lazy" referrerpolicy="no-referrer" />
              <span v-if="video.isNew" class="up-space-new-badge">最新</span>
              <div class="up-space-thumb-overlay">
                <div class="up-space-thumb-metrics">
                  <span class="up-space-metric">
                    <AppIcon name="play" :size="11" />
                    <span>{{ video.playCount }}</span>
                  </span>
                  <span v-if="video.danmaku" class="up-space-metric">
                    <AppIcon name="message-square" :size="11" />
                    <span>{{ video.danmaku }}</span>
                  </span>
                </div>
                <span v-if="video.duration" class="up-space-duration">{{ video.duration }}</span>
              </div>
            </a>
            <div class="up-space-card-body">
              <a
                class="up-space-card-title"
                :href="video.url"
                :title="`点击就地播放「${video.title}」（Ctrl+点击在网页打开）`"
                @click="handleVideoClick($event, video)"
              >
                {{ video.title }}
              </a>
              <div class="up-space-card-meta">
                <span>{{ video.published }}</span>
              </div>
            </div>
          </article>
        </div>
        <div v-if="totalPages > 1" class="up-space-inline-pagination">
          <PaginationBar
            :current-page="state.page"
            :total-pages="totalPages"
            :loading="state.spaceLoading"
            :show-jumper="totalPages > 3"
            compact
            @page="handlePageChange"
          />
        </div>
      </section>
    </div>
  </AppModalShell>
</template>

<style scoped>
/* ==================== 1. 轻巧快速预览小窗 ==================== */
.fo-up-preview-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483646;
}

.fo-up-preview-popover {
  position: fixed;
  margin: 0;
  z-index: 2147483647;
  width: 336px;
  max-width: calc(100vw - 24px);
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.24), 0 0 0 1px var(--border);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  user-select: none;
  pointer-events: auto;
  color: var(--text);
}

.fo-up-preview-head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border);
  position: relative;
  padding-right: 36px;
}

.fo-up-preview-avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  object-fit: cover;
  flex: none;
  margin-top: 2px;
  background: var(--surface);
}

.fo-up-preview-meta {
  flex: 1;
  min-width: 0;
}

.fo-up-preview-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
}

.fo-up-preview-name {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--heading);
  text-decoration: none;
  display: inline-block;
  max-width: calc(100% - 76px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

.fo-up-preview-name:hover {
  color: #00aeec;
}

.fo-up-preview-follow {
  flex: none;
  font-size: 11px;
  line-height: 1;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid rgba(0, 174, 236, 0.45);
  background: rgba(0, 174, 236, 0.12);
  color: var(--brand-accent);
  cursor: pointer;
  font-weight: 600;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.fo-up-preview-follow:hover:not(:disabled) {
  background: #00aeec;
  border-color: #00aeec;
  color: #ffffff;
}

.fo-up-preview-unfollow {
  flex: none;
  font-size: 11px;
  line-height: 1;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid rgba(244, 63, 94, 0.4);
  background: rgba(244, 63, 94, 0.1);
  color: #e11d48;
  cursor: pointer;
  font-weight: 600;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.fo-up-preview-unfollow:hover:not(:disabled) {
  background: var(--tp-status-rose);
  border-color: var(--tp-status-rose);
  color: #ffffff;
}

.fo-up-preview-unfollow.is-armed {
  background: var(--tp-surface-danger);
  border-color: var(--tp-surface-danger);
  color: #ffffff;
  font-weight: 700;
}

.fo-up-preview-sign {
  margin: 3px 0 0;
  font-size: 11px;
  color: var(--muted);
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}

.fo-up-preview-close {
  position: absolute;
  top: 0;
  right: 0;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.fo-up-preview-close:hover {
  background: rgba(244, 63, 94, 0.16);
  border-color: var(--tp-status-rose);
  color: var(--tp-status-rose);
}

.fo-up-preview-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.fo-up-preview-title-tag {
  font-size: 11px;
  color: var(--muted);
  font-weight: 600;
}

.fo-up-preview-videos {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.fo-up-preview-video {
  display: flex;
  gap: 9px;
  padding: 4px;
  border-radius: 7px;
  transition: background-color 0.12s ease;
}

.fo-up-preview-video:hover {
  background: var(--surface-hover);
}

.fo-up-preview-thumb {
  position: relative;
  width: 92px;
  height: 54px;
  border-radius: 6px;
  overflow: hidden;
  flex: none;
  background: var(--surface);
  cursor: pointer;
}

.fo-up-preview-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.2s ease;
}

.fo-up-preview-thumb:hover img {
  transform: scale(1.05);
}

.fo-up-preview-duration {
  position: absolute;
  right: 4px;
  bottom: 4px;
  padding: 1px 4px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.68);
  color: #ffffff;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}

.fo-up-preview-video-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.fo-up-preview-video-title {
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--heading);
  text-decoration: none;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.fo-up-preview-video-title:hover {
  color: #00aeec;
}

.fo-up-preview-video-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 10.5px;
  color: var(--muted);
}

.fo-up-preview-play {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.fo-up-preview-loading,
.fo-up-preview-empty {
  font-size: 11.5px;
  color: var(--muted);
  text-align: center;
  padding: 16px 0;
  margin: 0;
}

.fo-up-preview-footer {
  padding-top: 8px;
  border-top: 1px solid var(--border);
}

.fo-up-open-space-btn {
  width: 100%;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, #00aeec 45%, var(--border));
  background: color-mix(in srgb, #00aeec 12%, var(--surface));
  color: var(--brand-accent);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.fo-up-open-space-btn:hover {
  background: #00aeec;
  border-color: #00aeec;
  color: #ffffff;
}

/* ==================== 2. 完整 UP 主空间弹窗 ==================== */
.up-space-ext-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.up-space-ext-link:hover {
  background: color-mix(in srgb, #00aeec 12%, var(--surface));
  border-color: color-mix(in srgb, #00aeec 48%, var(--border));
  color: #00aeec;
}

.up-space-layout {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  scrollbar-width: none;
  -ms-overflow-style: none;
  background: var(--panel);
  color: var(--text);
}

.up-space-layout::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

.up-space-hero {
  position: relative;
  min-height: 118px;
  flex: none;
  display: flex;
  align-items: flex-end;
  overflow: visible;
  cursor: grab;
  background: linear-gradient(
    125deg,
    color-mix(in srgb, #00aeec 28%, var(--surface)) 0%,
    color-mix(in srgb, var(--brand-accent) 22%, var(--panel)) 52%,
    color-mix(in srgb, #ec4899 16%, var(--surface)) 100%
  );
  border-bottom: 1px solid var(--border);
}

.up-space-hero:active {
  cursor: grabbing;
}

.up-space-banner-bg {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.up-space-top-actions {
  position: absolute;
  top: 10px;
  right: 12px;
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.up-space-corner-btn {
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(15, 23, 42, 0.42);
  color: #ffffff;
  cursor: pointer;
  transition: background-color 0.15s ease, transform 0.15s ease;
}

.up-space-corner-btn:hover {
  background: rgba(15, 23, 42, 0.68);
}

.up-space-hero:not(.has-banner) .up-space-corner-btn {
  border-color: var(--border);
  background: color-mix(in srgb, var(--panel) 80%, transparent);
  color: var(--muted);
}

.up-space-hero:not(.has-banner) .up-space-corner-btn:hover {
  background: var(--surface-hover, rgba(0, 0, 0, 0.08));
  color: var(--heading);
}

.up-space-banner-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  pointer-events: none;
}

.up-space-banner-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to top,
    rgba(15, 23, 42, 0.72) 0%,
    rgba(15, 23, 42, 0.34) 55%,
    rgba(15, 23, 42, 0.12) 100%
  );
  pointer-events: none;
}

.up-space-hero:not(.has-banner) .up-space-banner-scrim {
  background: linear-gradient(
    to top,
    color-mix(in srgb, var(--panel) 84%, transparent) 0%,
    transparent 100%
  );
}

.up-space-hero-inner {
  position: relative;
  z-index: 1;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 20px 16px;
  box-sizing: border-box;
}

.up-space-avatar {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  border: 2px solid rgba(255, 255, 255, 0.85);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22);
  background: var(--surface);
}

.up-space-identity {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.up-space-name-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.up-space-name {
  font-size: 18px;
  font-weight: 800;
  color: var(--heading);
  text-decoration: none;
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.up-space-hero.has-banner .up-space-name {
  color: #ffffff;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
}

.up-space-name:hover {
  color: #00aeec;
}

.up-space-level {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border-radius: 4px;
  font-size: 10.5px;
  font-weight: 700;
  background: #00aeec;
  color: #ffffff;
  letter-spacing: 0.02em;
}

.up-space-level.lv-5,
.up-space-level.lv-6 {
  background: #f97316;
}

.up-space-official {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--tp-status-warning) 18%, var(--surface));
  color: var(--tp-control-warning-fg);
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.up-space-hero.has-banner .up-space-official {
  background: rgba(245, 158, 11, 0.24);
  color: #fde68a;
}

.up-space-sign {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.up-space-hero.has-banner .up-space-sign {
  color: rgba(255, 255, 255, 0.88);
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.45);
}

.up-space-hero-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  padding-right: 0;
  margin-top: 18px;
}

.up-space-msg-btn {
  height: 34px;
  padding: 0 14px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--surface) 88%, transparent);
  color: var(--heading);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.up-space-msg-btn:hover {
  background: var(--surface-hover, rgba(0, 0, 0, 0.08));
  border-color: rgba(0, 174, 236, 0.45);
  color: #00aeec;
}

.up-space-hero.has-banner .up-space-msg-btn {
  border-color: rgba(255, 255, 255, 0.42);
  background: rgba(15, 23, 42, 0.36);
  color: #ffffff;
}

.up-space-hero.has-banner .up-space-msg-btn:hover {
  background: rgba(15, 23, 42, 0.56);
  border-color: rgba(255, 255, 255, 0.72);
}

.up-space-more-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.up-space-more-btn {
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--surface) 88%, transparent);
  color: var(--muted);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.up-space-more-btn:hover {
  background: var(--surface-hover, rgba(0, 0, 0, 0.08));
  color: var(--heading);
}

.up-space-hero.has-banner .up-space-more-btn {
  border-color: rgba(255, 255, 255, 0.42);
  background: rgba(15, 23, 42, 0.36);
  color: #ffffff;
}

.up-space-more-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 20;
  min-width: 132px;
  padding: 5px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--panel, #ffffff);
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.22);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.up-space-more-item {
  width: 100%;
  padding: 7px 12px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font-size: 12.5px;
  font-weight: 500;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease;
}

.up-space-more-item:hover:not(:disabled) {
  background: var(--surface-hover, rgba(0, 0, 0, 0.06));
  color: var(--heading);
}

.up-space-more-item.is-danger {
  color: var(--tp-control-danger);
  background: rgba(239, 68, 68, 0.08);
}

.up-space-more-item:disabled {
  opacity: 0.55;
  cursor: wait;
}

.up-space-footer.is-end {
  justify-content: flex-end;
}

.up-space-follow-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 96px;
  height: 34px;
  padding: 0 16px;
  border-radius: 8px;
  border: 1px solid #00aeec;
  background: #00aeec;
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.up-space-follow-btn:hover:not(:disabled) {
  background: var(--brand-accent);
  border-color: var(--brand-accent);
}

.up-space-follow-btn.is-followed {
  background: color-mix(in srgb, var(--surface) 88%, transparent);
  border-color: var(--border);
  color: var(--text);
}

.up-space-follow-btn.is-followed:hover:not(:disabled) {
  border-color: rgba(244, 63, 94, 0.55);
  color: #e11d48;
}

.up-space-follow-btn.is-armed {
  background: var(--tp-surface-danger);
  border-color: var(--tp-surface-danger);
  color: #ffffff;
}

.up-space-follow-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.up-space-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 12px 20px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}

.up-space-toolbar-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  min-width: 0;
}

.up-space-section-heading {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  flex-shrink: 0;
}

.up-space-section-title {
  font-size: 16px;
  font-weight: 800;
  color: var(--heading);
}

.up-space-section-count {
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--panel);
  border: 1px solid var(--border);
}

.up-space-search-wrap {
  width: 210px;
  max-width: 100%;
}

.up-space-stats {
  display: flex;
  align-items: center;
  gap: 18px;
  flex-shrink: 0;
}

.up-space-stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-width: 44px;
}

.up-space-stat-label {
  font-size: 11px;
  color: var(--muted);
}

.up-space-stat-value {
  font-size: 13px;
  font-weight: 700;
  color: var(--heading);
  font-variant-numeric: tabular-nums;
}

.up-space-source-note {
  padding: 6px 20px;
  font-size: 11.5px;
  color: var(--muted);
  background: color-mix(in srgb, var(--tp-status-warning) 10%, var(--surface));
  border-bottom: 1px solid var(--border);
}

.up-space-content {
  padding: 16px 20px 22px;
  flex: 1 0 auto;
}

.up-space-inline-pagination {
  margin-top: 20px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: flex-end;
}

.up-space-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(196px, 1fr));
  gap: 16px 14px;
  transition: opacity 0.16s ease;
}

.up-space-grid.is-loading {
  opacity: 0.55;
  pointer-events: none;
}

.up-space-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.up-space-thumb {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: 8px;
  overflow: hidden;
  background: var(--surface);
  border: 1px solid color-mix(in srgb, var(--border) 75%, transparent);
  text-decoration: none;
}

.up-space-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.22s ease;
}

.up-space-thumb:hover img {
  transform: scale(1.04);
}

.up-space-new-badge {
  position: absolute;
  top: 6px;
  right: 6px;
  padding: 2px 6px;
  border-radius: 4px;
  background: #fb7299;
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.2;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.24);
}

.up-space-thumb-overlay {
  position: absolute;
  inset: auto 0 0 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 16px 8px 6px;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0) 100%);
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
}

.up-space-thumb-metrics {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.up-space-metric {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
}

.up-space-duration {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  flex-shrink: 0;
}

.up-space-card-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.up-space-card-title {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--heading);
  text-decoration: none;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 36px;
  word-break: break-word;
}

.up-space-card-title:hover {
  color: #00aeec;
}

.up-space-card-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: var(--muted);
}

.up-space-footer {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.up-space-footer-tip {
  font-size: 11.5px;
  color: var(--muted);
}
</style>
