<template>
  <ContextMenuSurface
    v-if="state.visible"
    teleport
    :anchor="state"
    placement="below"
    align="start"
    :gap="2"
    :radius="12"
    :min-width="204"
    :z-index="100020"
    aria-label="评论图片操作菜单"
    class="bili-comment-img-menu"
    @close="closeBiliCommentImageMenu"
  >
    <div class="bili-comment-img-menu-head">
      <span class="bili-comment-img-menu-title" :title="state.name || '评论图片'">
        {{ state.name || "评论图片" }}
      </span>
    </div>

    <ContextMoveSubmenu
      :visible="state.visible"
      :disabled="state.loadingFolders || Boolean(state.savingFolderId)"
      :nodes="folderMoveNodes"
      :label="state.loadingFolders ? '正在读取文件夹…' : state.savingFolderId ? '正在保存…' : '保存到文件夹'"
      button-class="bili-comment-img-menu-item"
      @select="saveBiliCommentImageToFolder"
    >
      <template #icon>
        <span class="bili-comment-img-menu-icon" aria-hidden="true"><AppIcon name="folder" :size="13" /></span>
      </template>
    </ContextMoveSubmenu>

    <div class="bili-comment-img-menu-divider" />

    <button
      type="button"
      class="bili-comment-img-menu-item"
      role="menuitem"
      :disabled="state.copying"
      @click.stop="copyBiliCommentImage()"
    >
      <span class="bili-comment-img-menu-icon" aria-hidden="true"><AppIcon name="copy" :size="13" /></span>
      <span class="bili-comment-img-menu-label">{{ state.copying ? "正在复制…" : "复制图片" }}</span>
    </button>

    <button
      type="button"
      class="bili-comment-img-menu-item"
      role="menuitem"
      @click.stop="previewBiliCommentImage()"
    >
      <span class="bili-comment-img-menu-icon" aria-hidden="true"><AppIcon name="search" :size="13" /></span>
      <span class="bili-comment-img-menu-label">查看大图</span>
    </button>
  </ContextMenuSurface>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { AppIcon, ContextMenuSurface } from "../sdk/ui";
import ContextMoveSubmenu from "../launcher/ContextMoveSubmenu.vue";
import { buildFolderMoveTree, type MoveFolderItem } from "../launcher/move-tree";
import {
  biliCommentImageMenuState as state,
  closeBiliCommentImageMenu,
  copyBiliCommentImage,
  previewBiliCommentImage,
  saveBiliCommentImageToFolder,
} from "./comment-image-menu";

const folderMoveNodes = computed(() => {
  const stack: Array<{ id: string; depth: number }> = [];
  const items: MoveFolderItem[] = state.folders.map((folder) => {
    while (stack.length > 0 && stack[stack.length - 1].depth >= folder.depth) {
      stack.pop();
    }
    const parentId = stack.length > 0 ? stack[stack.length - 1].id : undefined;
    stack.push({ id: folder.id, depth: folder.depth });
    return { id: folder.id, name: folder.name, parentId };
  });
  return buildFolderMoveTree(items);
});
</script>

<style scoped>
.bili-comment-img-menu {
  max-width: 268px;
  padding: 6px;
}

.bili-comment-img-menu-head {
  padding: 4px 10px 6px;
  border-bottom: 1px solid var(--border, rgba(15, 23, 42, 0.08));
  margin-bottom: 2px;
}

.bili-comment-img-menu-title {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: var(--heading, var(--text));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bili-comment-img-menu :deep(.bili-comment-img-menu-item),
.bili-comment-img-menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--text, #1f2937);
  font-size: 13px;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.14s ease, color 0.14s ease;
}

.bili-comment-img-menu :deep(.bili-comment-img-menu-item:hover:not(:disabled)),
.bili-comment-img-menu :deep(.bili-comment-img-menu-item.is-open:not(:disabled)),
.bili-comment-img-menu-item:hover:not(:disabled) {
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.12));
  color: var(--brand-accent, #0284c7);
}

.bili-comment-img-menu :deep(.bili-comment-img-menu-item:disabled),
.bili-comment-img-menu-item:disabled {
  opacity: 0.6;
  cursor: default;
}

.bili-comment-img-menu-icon {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
  font-size: 13px;
  line-height: 1;
}

.bili-comment-img-menu-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bili-comment-img-menu-busy {
  flex-shrink: 0;
  font-size: 11px;
  color: var(--brand-accent, #0284c7);
}

.bili-comment-img-menu-divider {
  height: 1px;
  margin: 4px 6px;
  background: var(--border, rgba(15, 23, 42, 0.08));
}
</style>
