<script setup lang="ts">
import { onImeEnter } from "../core/ime-keyboard";
import LauncherFavicon from "../launcher/LauncherFavicon.vue";
import { getFolderPreviewLinks, safeHref, type TileSize } from "./dawn-launcher-utils";
import type { DawnSectionGroup } from "./launcher-manager";
import { useDawnLauncherSession } from "./useDawnLauncherBoard";

defineProps<{
  group: DawnSectionGroup;
  tileSize: TileSize;
}>();

const {
  labels,
  board,
  saving,
  dropTargetId,
  inlineRenameId,
  inlineRenameScope,
  inlineRenameDraft,
  bindInlineRenameInput,
  startRenameFolder,
  cancelInlineRename,
  submitInlineRename,
  drillIntoFolder,
  openSectionCtxMenu,
  openFolderCtxMenu,
  openLinkCtxMenu,
  onTileDragStart,
  onTileDragEnd,
  onDropTargetOver,
  onDropTargetDrop,
} = useDawnLauncherSession();
</script>

<template>
  <section
    class="dl-section"
    :class="{ 'drop-hover': dropTargetId === group.id }"
    @contextmenu="openSectionCtxMenu(group, $event)"
    @dragover="onDropTargetOver(group.id, $event)"
    @dragleave="dropTargetId === group.id && (dropTargetId = '')"
    @drop="onDropTargetDrop(group.id, $event)"
  >
    <header class="dl-section-head">
      <input
        v-if="inlineRenameScope === 'section' && inlineRenameId === group.id"
        :ref="bindInlineRenameInput"
        v-model="inlineRenameDraft"
        type="text"
        class="dl-inline-title-input"
        maxlength="100"
        aria-label="重命名文件夹标题"
        :disabled="saving"
        @click.stop
        @keydown.esc.prevent.stop="cancelInlineRename"
        @keydown="(e) => onImeEnter(e, () => { void submitInlineRename(); })"
        @blur="void submitInlineRename()"
      />
      <h3
        v-else
        class="dl-section-title"
        :class="{ 'is-editable': !group.isRootGroup && Boolean(board.folders.get(group.id)) }"
        :title="!group.isRootGroup && board.folders.get(group.id) ? '右键或双击标题可重命名' : group.title"
        @dblclick.stop="
          !group.isRootGroup &&
          board.folders.get(group.id) &&
          startRenameFolder(board.folders.get(group.id)!, 'section')
        "
      >
        {{ group.title }}
      </h3>
    </header>

    <div
      v-if="group.links.length || group.nestedFolders.length"
      class="dl-grid"
      :class="`size-${tileSize}`"
    >
      <!-- 嵌套子文件夹（若存在 3 级文件夹，保持可直接点入、支持右键菜单，并以 2x2 网格预览内部网站图标） -->
      <button
        v-for="nested in group.nestedFolders"
        :key="nested.id"
        type="button"
        class="dl-tile dl-folder-tile"
        :title="nested.title"
        @click="inlineRenameScope === 'tile' && inlineRenameId === nested.id ? undefined : drillIntoFolder(nested)"
        @contextmenu.prevent.stop="openFolderCtxMenu(nested, $event)"
        @dragover="onDropTargetOver(nested.id, $event)"
        @drop="onDropTargetDrop(nested.id, $event)"
      >
        <div class="dl-tile-icon dl-folder-preview" aria-hidden="true">
          <template v-if="nested.preview.length">
            <LauncherFavicon
              v-for="item in getFolderPreviewLinks(nested)"
              :key="item.id"
              :link="item"
              :mini="true"
            />
            <span v-if="nested.count > 4" class="dl-folder-more">+{{ nested.count - 3 }}</span>
          </template>
          <span v-else class="dl-folder-empty">📁</span>
        </div>
        <input
          v-if="inlineRenameScope === 'tile' && inlineRenameId === nested.id"
          :ref="bindInlineRenameInput"
          v-model="inlineRenameDraft"
          type="text"
          class="dl-inline-title-input dl-tile-inline-input"
          maxlength="100"
          aria-label="重命名文件夹"
          :disabled="saving"
          @click.stop
          @keydown.esc.prevent.stop="cancelInlineRename"
          @keydown="(e) => onImeEnter(e, () => { void submitInlineRename(); })"
          @blur="void submitInlineRename()"
        />
        <span v-else class="dl-tile-label">{{ nested.title }}</span>
      </button>

      <!-- 网站图标项 -->
      <a
        v-for="link in group.links"
        :key="link.id"
        class="dl-tile"
        :href="safeHref(link.url)"
        target="_blank"
        rel="noopener noreferrer"
        :title="`${link.title}\n${link.url}`"
        draggable="true"
        @dragstart="onTileDragStart(link, $event)"
        @dragend="onTileDragEnd"
        @contextmenu="openLinkCtxMenu(link, $event)"
      >
        <div class="dl-tile-icon">
          <LauncherFavicon :link="link" />
        </div>
        <span class="dl-tile-label">{{ link.title }}</span>
      </a>
    </div>

    <p v-else class="dl-section-empty">
      {{ labels.sectionEmptyText }}
    </p>
  </section>
</template>

<style scoped>
.dl-section :is(button, input) {
  font-family: inherit;
}

.dl-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
  border-radius: 10px;
  padding: 4px;
  transition: background 0.14s ease;
}
.dl-section.drop-hover {
  background: color-mix(in srgb, var(--primary, #0284c7) 8%, transparent);
}
.dl-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 4px;
}
.dl-section-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--heading);
}
.dl-section-title.is-editable {
  cursor: text;
}
.dl-inline-title-input {
  width: min(240px, 100%);
  height: 26px;
  padding: 0 8px;
  box-sizing: border-box;
  border-radius: 6px;
  border: 1px solid var(--window-focus-color, #0ea5e9);
  background: var(--panel);
  color: var(--heading);
  font-size: 13.5px;
  font-weight: 700;
  font-family: inherit;
  outline: none;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--window-focus-color, #0ea5e9) 18%, transparent);
}

/* Dawn Launcher 极简无边框图标网格 */
.dl-grid {
  display: grid;
  gap: 8px 6px;
}
.dl-grid.size-sm {
  grid-template-columns: repeat(auto-fill, minmax(74px, 1fr));
}
.dl-grid.size-md {
  grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
}
.dl-grid.size-lg {
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
}

.dl-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 8px 4px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--text);
  text-decoration: none;
  cursor: pointer;
  transition: background 0.14s ease, transform 0.14s ease;
}
.dl-tile:hover {
  background: color-mix(in srgb, var(--text) 7%, transparent);
}
.dl-tile:active {
  transform: scale(0.97);
}

.dl-tile-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  overflow: hidden;
  display: grid;
  place-items: center;
  flex: none;
}
.dl-grid.size-sm .dl-tile-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
}
.dl-grid.size-lg .dl-tile-icon {
  width: 52px;
  height: 52px;
  border-radius: 12px;
}
.dl-tile-icon :deep(img),
.dl-tile-icon :deep(.launcher-favicon-fallback) {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.dl-folder-preview {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  place-content: center;
  padding: 4px;
  gap: 3px;
  box-sizing: border-box;
  background: var(--surface);
  border: 1px solid var(--border);
  transition: border-color 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
}
.dl-grid.size-sm .dl-folder-preview {
  padding: 3px;
  gap: 2px;
}
.dl-grid.size-lg .dl-folder-preview {
  padding: 5px;
  gap: 3px;
}
.dl-tile:hover .dl-folder-preview {
  border-color: var(--window-focus-color, #0ea5e9);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.08);
}
.dl-folder-preview :deep(.launcher-folder-mini) {
  border-radius: 4px;
  background: var(--panel) !important;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08) !important;
}
.dl-folder-preview :deep(.launcher-folder-mini img) {
  width: 74% !important;
  height: 74% !important;
  max-width: none !important;
  max-height: none !important;
}
.dl-folder-preview :deep(.launcher-folder-mini .launcher-fallback) {
  font-size: 9px;
}
.dl-grid.size-sm .dl-folder-preview :deep(.launcher-folder-mini .launcher-fallback) {
  font-size: 8px;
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
.dl-grid.size-sm .dl-folder-more {
  font-size: 7.5px;
}
.dl-grid.size-lg .dl-folder-more {
  font-size: 10px;
}
.dl-folder-empty {
  grid-column: 1 / -1;
  grid-row: 1 / -1;
  display: grid;
  place-items: center;
  font-size: 20px;
}

.dl-tile-label {
  width: 100%;
  text-align: center;
  font-size: 12px;
  line-height: 1.3;
  color: var(--text);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}

.dl-section-empty {
  margin: 0;
  padding: 8px 6px;
  font-size: 12px;
  color: var(--muted);
}
.dl-tile-inline-input {
  width: 100%;
  height: 24px;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
}
</style>
