<script setup lang="ts">
import AppIcon from "../components/AppIcon.vue";
import { AppWindowFrame } from "../sdk/ui";
import { computed } from "vue";
import { getHomeWidgetFontFamily } from "../modules/widget-font-store";
import BookmarkDeleteFolderDialog from "./BookmarkDeleteFolderDialog.vue";
import BookmarkContextMenu from "./BookmarkContextMenu.vue";
import BookmarkBoardSection from "./BookmarkBoardSection.vue";
import BookmarkBoardSidebar from "./BookmarkBoardSidebar.vue";
import BookmarkHoverBubble from "./BookmarkHoverBubble.vue";
import { provideLauncherSession, type LauncherSession } from "./useBookmarkBoard";

const props = defineProps<{
  open: boolean;
  session: LauncherSession;
  windowId: string;
  workspaceId: string;
  title: string;
  loadingText: string;
  emptyText: string;
}>();

const emit = defineEmits<{
  close: [];
}>();

provideLauncherSession(props.session);
const launcherFont = computed(() => getHomeWidgetFontFamily(props.windowId === "github-stars-launcher" ? "home-github" : "home-sites"));

const {
  board,
  drilledFolderId,
  loading,
  saving,
  errorText,
  tileSize,
  showTopMenu,
  deleteConfirmFolder,
  currentViewFolder,
  sectionGroups,
  exitDrilledFolder,
  closeDeleteConfirm,
  executeDeleteFolder,
  openMainBlankCtxMenu,
} = props.session;
</script>

<template>
  <Teleport to="body">
    <AppWindowFrame
      v-if="open"
      :id="workspaceId"
      :window-id="windowId"
      :title="title"
      :visible="open"
      :default-width="860"
      :default-height="580"
      :min-width="520"
      :min-height="380"
      :show-minimize="false"
      :show-maximize="false"
      :style="{ fontFamily: launcherFont }"
      custom-class="lw-bookmark-board-window"
      @close="emit('close')"
    >
      <template #title>
        <span class="dl-window-title">{{ title }}</span>
      </template>

      <template #header-actions>
        <div class="dl-header-icons" @pointerdown.stop>
          <div class="dl-menu-anchor">
            <button
              type="button"
              class="dl-head-icon-btn"
              :class="{ active: showTopMenu }"
              title="图标大小设置"
              aria-label="图标大小设置"
              @click="showTopMenu = !showTopMenu"
            >
              <AppIcon name="menu" :size="15" />
            </button>

            <div v-if="showTopMenu" class="dl-dropdown-menu" @click.stop>
              <div class="dl-drop-label">图标大小</div>
              <div class="dl-drop-sizes">
                <button
                  v-for="sz in (['sm', 'md', 'lg'] as const)"
                  :key="sz"
                  type="button"
                  class="dl-size-pill"
                  :class="{ active: tileSize === sz }"
                  @click="tileSize = sz"
                >
                  {{ sz === "sm" ? "小" : sz === "md" ? "中" : "大" }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </template>

      <div class="dl-body" @click="showTopMenu = false">
        <BookmarkBoardSidebar />

        <!-- 右侧：书签分组网格工作区 -->
        <main class="dl-main" @contextmenu="openMainBlankCtxMenu">
          <!-- 深层子文件夹面包屑（仅钻取 3 级以下目录时显示） -->
          <div v-if="drilledFolderId && currentViewFolder" class="dl-drill-bar">
            <button type="button" class="dl-mini-btn" @click="exitDrilledFolder">
              ‹ 返回上级
            </button>
            <span class="dl-drill-path">{{ currentViewFolder.path }}</span>
          </div>

          <div v-if="errorText" class="dl-toast error">
            <span>{{ errorText }}</span>
            <button type="button" class="dl-toast-close" @click="errorText = ''"><AppIcon name="close" :size="12" /></button>
          </div>

          <div class="dl-scroll">
            <div v-if="loading && !board.sources.length" class="dl-empty">
              {{ loadingText }}
            </div>

            <template v-else-if="sectionGroups.length">
              <BookmarkBoardSection
                v-for="group in sectionGroups"
                :key="group.id"
                :group="group"
                :tile-size="tileSize"
              />
            </template>

            <div v-else class="dl-empty">
              <p>{{ emptyText }}</p>
            </div>
          </div>
        </main>
      </div>
    </AppWindowFrame>

    <BookmarkContextMenu :window-id="windowId" />
    <BookmarkHoverBubble owner="launcher" />

    <BookmarkDeleteFolderDialog
      :folder="deleteConfirmFolder"
      :saving="saving"
      :font-family="launcherFont"
      @close="closeDeleteConfirm"
      @confirm="executeDeleteFolder"
    />
  </Teleport>
</template>

<style scoped>
:global(.lw-bookmark-board-window.lw-window-frame) {
  border-color: var(--border);
}
:global(.lw-bookmark-board-window :is(button, input)) {
  font-family: inherit;
}

.dl-window-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--heading);
  letter-spacing: -0.01em;
}

.dl-header-icons {
  display: flex;
  align-items: center;
  gap: 4px;
}
.dl-head-icon-btn {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}
.dl-head-icon-btn:hover:not(:disabled),
.dl-head-icon-btn.active {
  background: color-mix(in srgb, var(--text) 8%, transparent);
  color: var(--heading);
}
.dl-head-icon-btn:focus-visible,
.dl-size-pill:focus-visible,
.dl-mini-btn:focus-visible {
  outline: 2px solid var(--tp-control-focus-ring);
  outline-offset: 1px;
}
.dl-head-icon-btn:disabled {
  opacity: var(--tp-control-disabled-opacity);
  cursor: not-allowed;
}

.dl-menu-anchor {
  position: relative;
}
.dl-dropdown-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  width: 176px;
  padding: var(--tp-surface-menu-pad);
  border-radius: var(--tp-surface-menu-radius);
  border: 1px solid var(--tp-surface-overlay-border);
  background: var(--tp-surface-overlay-bg);
  box-shadow: var(--tp-surface-menu-shadow);
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 40;
}
.dl-drop-label {
  padding: 2px 9px;
  font-size: 11px;
  color: var(--muted);
}
.dl-drop-sizes {
  display: flex;
  gap: 4px;
  padding: 2px 8px 4px;
}
.dl-size-pill {
  flex: 1;
  height: 24px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 11px;
  cursor: pointer;
}
.dl-size-pill.active {
  background: var(--tp-control-accent);
  border-color: var(--tp-control-accent);
  color: var(--tp-control-accent-text);
  font-weight: 600;
}

/* 主体布局：左窄分类栏 + 右分组图标工作区 */
.dl-body {
  display: grid;
  grid-template-columns: 158px minmax(0, 1fr);
  flex: 1;
  min-height: 0;
  background: var(--panel);
  color: var(--text);
}

/* 右侧工作区 */
.dl-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: 12px 18px;
  gap: 10px;
}

.dl-drill-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--muted);
}
.dl-drill-path {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dl-toast {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 12px;
  background: color-mix(in srgb, var(--tp-control-accent) 10%, var(--surface));
  border: 1px solid color-mix(in srgb, var(--tp-control-accent) 30%, var(--border));
  color: var(--heading);
}
.dl-toast.error {
  background: color-mix(in srgb, var(--tp-control-danger) 10%, var(--surface));
  border-color: color-mix(in srgb, var(--tp-control-danger) 38%, var(--border));
}
.dl-toast-close {
  border: 0;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  font-size: 12px;
}

.dl-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-right: 4px;
}

.dl-empty {
  min-height: 180px;
  display: grid;
  place-items: center;
  color: var(--muted);
  font-size: 12.5px;
  text-align: center;
}

.dl-mini-btn {
  flex: 1;
  height: 26px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  font-size: 11px;
  cursor: pointer;
}

@media (max-width: 640px) {
  .dl-body {
    grid-template-columns: 124px minmax(0, 1fr);
  }
  .dl-main {
    padding: 10px 12px;
  }
}
</style>
