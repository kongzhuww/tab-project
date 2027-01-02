<script setup lang="ts">
import { computed } from "vue";
import { dragReference } from "../layout/hanging-rail";
import { InlineTitleInput } from "../sdk/interactions";
import { AppIcon } from "../sdk/ui";
import { VirtualGrid, useVirtualDrag } from "../sdk/virtual";
import {
  hasBookmarkHoverPreview,
  hideBookmarkHoverBubble,
  scheduleBookmarkHoverBubble,
} from "./bookmark-hover-bubble";
import LauncherFavicon from "../launcher/LauncherFavicon.vue";
import { getFolderPreviewLinks, safeHref, type TileSize } from "./bookmark-board-utils";
import type { BookmarkSectionGroup } from "./launcher-manager";
import { useLauncherSession } from "./useBookmarkBoard";

const props = defineProps<{
  group: BookmarkSectionGroup;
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
} = useLauncherSession();

type BookmarkSectionFolder = BookmarkSectionGroup["nestedFolders"][number];
type BookmarkSectionLink = BookmarkSectionGroup["links"][number];

type GridTileEntry =
  | { kind: "folder"; key: string; folder: BookmarkSectionFolder }
  | { kind: "link"; key: string; link: BookmarkSectionLink };

const gridEntries = computed<GridTileEntry[]>(() => [
  ...props.group.nestedFolders.map((folder) => ({
    kind: "folder" as const,
    key: `folder:${folder.id}`,
    folder,
  })),
  ...props.group.links.map((link) => ({
    kind: "link" as const,
    key: `link:${link.id}`,
    link,
  })),
]);

const gridMetrics = computed(() => {
  if (props.tileSize === "sm") return { minColumnWidth: 74, itemHeight: 90 };
  if (props.tileSize === "lg") return { minColumnWidth: 104, itemHeight: 106 };
  return { minColumnWidth: 88, itemHeight: 98 };
});

const { pinnedDragKeys, beginDrag, endDrag } = useVirtualDrag();

function handleLinkDragStart(link: BookmarkSectionLink, event: DragEvent) {
  beginDrag(`link:${link.id}`);
  hideBookmarkHoverBubble(link.id);
  onTileDragStart(link, event);
  if (/^\d+$/.test(link.id)) dragReference(event, {kind:'bookmarks', id:link.id, title:link.title}, '书签');
}

function handleLinkDragEnd() {
  endDrag();
  onTileDragEnd();
}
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
      <InlineTitleInput
        v-if="inlineRenameScope === 'section' && inlineRenameId === group.id"
        v-model="inlineRenameDraft"
        class="dl-inline-title-input"
        maxlength="100"
        aria-label="重命名文件夹标题"
        :busy="saving"
        @click.stop
        @commit="void submitInlineRename()"
        @cancel="cancelInlineRename"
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
      v-if="gridEntries.length"
      class="dl-grid-wrap"
      :class="`size-${tileSize}`"
    >
      <VirtualGrid
        :items="gridEntries"
        :item-key="(entry) => entry.key"
        :min-column-width="gridMetrics.minColumnWidth"
        :item-height="gridMetrics.itemHeight"
        :gap="6"
        :row-gap="8"
        :overscan-rows="2"
        :pinned-keys="pinnedDragKeys"
        :scroll-key="`bookmark-section:${group.id}`"
      >
        <template #default="{ item: entry }">
          <!-- 嵌套子文件夹（若存在 3 级文件夹，保持可直接点入、支持右键菜单，并以 2x2 网格预览内部网站图标） -->
          <button
            v-if="entry.kind === 'folder'"
            type="button"
            class="dl-tile dl-folder-tile"
            :title="entry.folder.title"
            @click="inlineRenameScope === 'tile' && inlineRenameId === entry.folder.id ? undefined : drillIntoFolder(entry.folder)"
            @contextmenu.prevent.stop="openFolderCtxMenu(entry.folder, $event)"
            @dragover="onDropTargetOver(entry.folder.id, $event)"
            @drop="onDropTargetDrop(entry.folder.id, $event)"
          >
            <div class="dl-tile-icon dl-folder-preview" aria-hidden="true">
              <template v-if="entry.folder.preview.length">
                <LauncherFavicon
                  v-for="item in getFolderPreviewLinks(entry.folder)"
                  :key="item.id"
                  :link="item"
                  :mini="true"
                />
                <span v-if="entry.folder.count > 4" class="dl-folder-more">+{{ entry.folder.count - 3 }}</span>
              </template>
              <AppIcon v-else class="dl-folder-empty" name="folder" :size="20" />
            </div>
            <InlineTitleInput
              v-if="inlineRenameScope === 'tile' && inlineRenameId === entry.folder.id"
              v-model="inlineRenameDraft"
              class="dl-inline-title-input dl-tile-inline-input"
              maxlength="100"
              aria-label="重命名文件夹"
              :busy="saving"
              @click.stop
              @commit="void submitInlineRename()"
              @cancel="cancelInlineRename"
            />
            <span v-else class="dl-tile-label">{{ entry.folder.title }}</span>
          </button>

          <!-- 网站图标项 -->
          <a
            v-else
            class="dl-tile"
            :href="safeHref(entry.link.url)"
            target="_blank"
            rel="noopener noreferrer"
            :title="hasBookmarkHoverPreview(entry.link) ? undefined : `${entry.link.title}\n${entry.link.url}`"
            draggable="true"
            @dragstart="handleLinkDragStart(entry.link, $event)"
            @dragend="handleLinkDragEnd"
            @pointerenter="scheduleBookmarkHoverBubble('launcher', entry.link, $event.currentTarget as HTMLElement)"
            @pointerleave="hideBookmarkHoverBubble(entry.link.id)"
            @pointerdown="hideBookmarkHoverBubble(entry.link.id)"
            @click="hideBookmarkHoverBubble(entry.link.id)"
            @contextmenu="hideBookmarkHoverBubble(entry.link.id); openLinkCtxMenu(entry.link, $event)"
          >
            <div class="dl-tile-icon">
              <LauncherFavicon :link="entry.link" />
            </div>
            <span class="dl-tile-label">{{ entry.link.title }}</span>
          </a>
        </template>
      </VirtualGrid>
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

.dl-grid-wrap {
  width: 100%;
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
  transition: none;
}
@media (prefers-reduced-motion: no-preference) {
  .dl-tile:hover { transition: transform .16s ease; }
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
.dl-grid-wrap.size-sm .dl-tile-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
}
.dl-grid-wrap.size-lg .dl-tile-icon {
  width: 52px;
  height: 52px;
  border-radius: 12px;
}

.dl-tile-icon :deep(img){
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
.dl-grid-wrap.size-sm .dl-folder-preview {
  padding: 3px;
  gap: 2px;
}
.dl-grid-wrap.size-lg .dl-folder-preview {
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
.dl-grid-wrap.size-sm .dl-folder-preview :deep(.launcher-folder-mini .launcher-fallback) {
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
.dl-grid-wrap.size-sm .dl-folder-more {
  font-size: 7.5px;
}
.dl-grid-wrap.size-lg .dl-folder-more {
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
