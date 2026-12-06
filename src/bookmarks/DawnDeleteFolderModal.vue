<script setup lang="ts">
import { computed, shallowRef, watch } from "vue";
import { getGlassSurfaceProps } from "../toolkit";
import LauncherFavicon from "../launcher/LauncherFavicon.vue";
import type { BookmarkBoardFolder, BookmarkBoardLink } from "./board-data";
import { countFolderDescendants, getFolderPreviewLinks, safeHref } from "./dawn-launcher-utils";

const props = defineProps<{
  folder: BookmarkBoardFolder | null;
  saving: boolean;
  fontFamily: string;
}>();

const emit = defineEmits<{
  close: [];
  confirm: [];
}>();

// 删除文件夹可视化确认弹窗（展示文件夹内容与子目录，支持点击打开网站与下钻预览）
const deletePreviewTrail = shallowRef<BookmarkBoardFolder[]>([]);
const deleteModalGlass = getGlassSurfaceProps({ role: "modal", active: true, radius: 14 });

watch(
  () => props.folder,
  (target) => {
    deletePreviewTrail.value = target ? [target] : [];
  },
  { immediate: true }
);

const deletePreviewCurrent = computed<BookmarkBoardFolder | null>(() => {
  const trail = deletePreviewTrail.value;
  return trail.length ? trail[trail.length - 1] : props.folder;
});

const deletePreviewSubfolders = computed<BookmarkBoardFolder[]>(() =>
  (deletePreviewCurrent.value?.items || []).filter(
    (item): item is BookmarkBoardFolder => item.kind === "folder"
  )
);

const deletePreviewLinks = computed<BookmarkBoardLink[]>(() =>
  (deletePreviewCurrent.value?.items || []).filter(
    (item): item is BookmarkBoardLink => item.kind === "link"
  )
);

const deleteStats = computed(() => countFolderDescendants(props.folder));

function openDeletePreviewSubfolder(sub: BookmarkBoardFolder) {
  deletePreviewTrail.value = [...deletePreviewTrail.value, sub];
}

function stepBackDeletePreview(toIndex?: number) {
  const trail = deletePreviewTrail.value;
  if (typeof toIndex === "number") {
    if (toIndex >= 0 && toIndex < trail.length) {
      deletePreviewTrail.value = trail.slice(0, toIndex + 1);
    }
    return;
  }
  if (trail.length > 1) {
    deletePreviewTrail.value = trail.slice(0, -1);
  }
}
</script>

<template>
  <!-- 删除文件夹前可视化预览确认弹窗（展示并允许点击文件夹内网站与子文件夹） -->
  <div
    v-if="folder && deletePreviewCurrent"
    class="dl-delete-overlay"
    :style="{ fontFamily }"
    role="dialog"
    aria-modal="true"
    aria-labelledby="dl-delete-modal-title"
    @pointerdown.stop
    @contextmenu.prevent.stop
    @click.self="emit('close')"
  >
    <div
      class="dl-delete-modal"
      :class="deleteModalGlass.class"
      :style="deleteModalGlass.style"
    >
      <header class="dl-delete-head">
        <div class="dl-delete-title-wrap">
          <h3 id="dl-delete-modal-title" class="dl-delete-title">
            确认删除文件夹「{{ folder.title }}」
          </h3>
          <p class="dl-delete-subtitle">
            {{ deletePreviewCurrent.path }} · 共 {{ deleteStats.folderCount }} 个子文件夹，{{ deleteStats.linkCount }} 个网站书签（可点击下方内容查看）
          </p>
        </div>
        <button
          type="button"
          class="dl-head-icon-btn"
          title="关闭"
          aria-label="关闭删除确认窗口"
          :disabled="saving"
          @click="emit('close')"
        >
          ✕
        </button>
      </header>

      <div v-if="deletePreviewTrail.length > 1" class="dl-delete-nav">
        <button type="button" class="dl-del-back-btn" @click="stepBackDeletePreview()">
          ‹ 返回上级
        </button>
        <div class="dl-delete-crumbs">
          <template v-for="(crumb, idx) in deletePreviewTrail" :key="crumb.id">
            <span v-if="idx > 0" class="dl-crumb-sep">/</span>
            <button
              type="button"
              class="dl-crumb-btn"
              :class="{ current: idx === deletePreviewTrail.length - 1 }"
              @click="stepBackDeletePreview(idx)"
            >
              {{ crumb.title }}
            </button>
          </template>
        </div>
      </div>

      <div class="dl-delete-body">
        <template v-if="deletePreviewSubfolders.length || deletePreviewLinks.length">
          <div v-if="deletePreviewSubfolders.length" class="dl-delete-group">
            <div class="dl-delete-group-label">子文件夹（{{ deletePreviewSubfolders.length }}）</div>
            <div class="dl-delete-list">
              <button
                v-for="sub in deletePreviewSubfolders"
                :key="sub.id"
                type="button"
                class="dl-delete-item dl-delete-folder-row"
                @click="openDeletePreviewSubfolder(sub)"
              >
                <div class="dl-del-mini-folder" aria-hidden="true">
                  <template v-if="sub.preview.length">
                    <LauncherFavicon
                      v-for="item in getFolderPreviewLinks(sub)"
                      :key="item.id"
                      :link="item"
                      :mini="true"
                    />
                    <span v-if="sub.count > 4" class="dl-folder-more">+{{ sub.count - 3 }}</span>
                  </template>
                  <span v-else class="dl-folder-empty">📁</span>
                </div>
                <div class="dl-delete-item-meta">
                  <strong>{{ sub.title }}</strong>
                  <span>{{ sub.count }} 个网站书签 · 点击打开查看</span>
                </div>
                <span class="dl-delete-item-act">查看 ›</span>
              </button>
            </div>
          </div>

          <div v-if="deletePreviewLinks.length" class="dl-delete-group">
            <div class="dl-delete-group-label">文件夹内网站（{{ deletePreviewLinks.length }}）</div>
            <div class="dl-delete-list">
              <a
                v-for="link in deletePreviewLinks"
                :key="link.id"
                class="dl-delete-item dl-delete-link-row"
                :href="safeHref(link.url)"
                target="_blank"
                rel="noopener noreferrer"
                :title="`${link.title}\n${link.url}`"
              >
                <div class="dl-del-site-icon">
                  <LauncherFavicon :link="link" />
                </div>
                <div class="dl-delete-item-meta">
                  <strong>{{ link.title }}</strong>
                  <span>{{ link.url }}</span>
                </div>
                <span class="dl-delete-item-act">打开 ↗</span>
              </a>
            </div>
          </div>
        </template>
        <p v-else class="dl-delete-empty">该文件夹当前为空，不包含任何网站或子文件夹。</p>
      </div>

      <footer class="dl-delete-foot">
        <span class="dl-delete-warn">
          {{
            deleteStats.linkCount || deleteStats.folderCount
              ? `确认后将一并删除 ${deleteStats.folderCount} 个子文件夹和 ${deleteStats.linkCount} 个网站书签`
              : "确认后将移除此空文件夹"
          }}
        </span>
        <div class="dl-delete-actions">
          <button type="button" class="dl-del-btn" :disabled="saving" @click="emit('close')">
            取消
          </button>
          <button type="button" class="dl-del-btn danger" :disabled="saving" @click="emit('confirm')">
            {{ saving ? "正在删除…" : `确认删除「${folder.title}」` }}
          </button>
        </div>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.dl-delete-modal :is(button, input, a) {
  font-family: inherit;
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
.dl-head-icon-btn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--text) 8%, transparent);
  color: var(--heading);
}
.dl-head-icon-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* 删除文件夹可视化确认预览弹窗 */
.dl-delete-overlay {
  position: fixed;
  inset: 0;
  z-index: 999998;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(0, 0, 0, 0.36);
  backdrop-filter: blur(4px);
}
.dl-delete-modal {
  width: min(560px, 100%);
  max-height: min(620px, 84vh);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
}
.dl-delete-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px 12px;
  border-bottom: 1px solid var(--border);
}
.dl-delete-title-wrap {
  min-width: 0;
}
.dl-delete-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--heading);
}
.dl-delete-subtitle {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--muted);
  word-break: break-word;
}
.dl-delete-nav {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 18px;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}
.dl-del-back-btn {
  flex: none;
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 3px 9px;
  background: var(--panel);
  color: var(--text);
  font-size: 12px;
  cursor: pointer;
}
.dl-delete-crumbs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
  font-size: 12px;
}
.dl-crumb-sep {
  color: var(--muted);
}
.dl-crumb-btn {
  border: 0;
  padding: 2px 4px;
  border-radius: 4px;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}
.dl-crumb-btn.current {
  color: var(--heading);
  font-weight: 600;
}
.dl-delete-body {
  flex: 1;
  min-height: 160px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.dl-delete-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dl-delete-group-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted);
}
.dl-delete-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dl-delete-item {
  width: 100%;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  text-decoration: none;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;
}
.dl-delete-item:hover {
  border-color: var(--window-focus-color, #0ea5e9);
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 6%, var(--surface));
}
.dl-del-mini-folder {
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  padding: 3px;
  gap: 2px;
  box-sizing: border-box;
}
.dl-del-mini-folder :deep(.launcher-folder-mini) {
  border-radius: 3px;
}
.dl-del-mini-folder :deep(.launcher-folder-mini img) {
  width: 74% !important;
  height: 74% !important;
  max-width: none !important;
  max-height: none !important;
}
.dl-folder-more {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  border-radius: 4px;
  background: var(--muted);
  color: var(--panel);
  font-size: 9px;
  font-weight: 600;
  line-height: 1;
}
.dl-folder-empty {
  grid-column: 1 / -1;
  grid-row: 1 / -1;
  display: grid;
  place-items: center;
}
.dl-del-mini-folder .dl-folder-empty {
  font-size: 16px;
}
.dl-del-site-icon {
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: 8px;
  overflow: hidden;
  display: grid;
  place-items: center;
}
.dl-del-site-icon :deep(.launcher-favicon) {
  width: 32px;
  height: 32px;
  border-radius: 8px;
}
.dl-del-site-icon :deep(.launcher-favicon img) {
  width: 22px !important;
  height: 22px !important;
}
.dl-delete-item-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dl-delete-item-meta strong {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dl-delete-item-meta span {
  font-size: 11px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dl-delete-item-act {
  flex: none;
  font-size: 11px;
  color: var(--window-focus-color, #0ea5e9);
}
.dl-delete-empty {
  margin: 24px 0;
  text-align: center;
  font-size: 12.5px;
  color: var(--muted);
}
.dl-delete-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px 18px;
  border-top: 1px solid var(--border);
  background: var(--surface);
}
.dl-delete-warn {
  font-size: 11.5px;
  color: #ef4444;
  font-weight: 500;
}
.dl-delete-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}
.dl-del-btn {
  height: 32px;
  padding: 0 14px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}
.dl-del-btn.danger {
  border-color: #ef4444;
  background: #ef4444;
  color: #ffffff;
  font-weight: 600;
}
.dl-del-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
