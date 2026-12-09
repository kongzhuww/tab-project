<template>
  <Teleport to="body">
    <div
      v-if="state.visible"
      ref="menuRef"
      class="bili-comment-img-menu"
      :style="menuStyle"
      role="menu"
      aria-label="评论图片操作菜单"
      @contextmenu.prevent.stop
    >
      <div class="bili-comment-img-menu-head">
        <span class="bili-comment-img-menu-title" :title="state.name || '评论图片'">
          {{ state.name || "评论图片" }}
        </span>
      </div>

      <div class="bili-comment-img-menu-section-label">保存到文件夹</div>

      <div v-if="state.loadingFolders" class="bili-comment-img-menu-status">
        正在读取文件夹…
      </div>
      <div v-else class="bili-comment-img-menu-folders">
        <button
          v-for="folder in state.folders"
          :key="folder.id"
          type="button"
          class="bili-comment-img-menu-item"
          role="menuitem"
          :disabled="Boolean(state.savingFolderId)"
          :style="{ paddingLeft: `${10 + Math.min(folder.depth, 4) * 14}px` }"
          @click.stop="saveBiliCommentImageToFolder(folder.id)"
        >
          <span class="bili-comment-img-menu-icon" aria-hidden="true">{{ folder.depth > 0 ? "↳ 📁" : "📁" }}</span>
          <span class="bili-comment-img-menu-label">{{ folder.name }}</span>
          <span v-if="state.savingFolderId === folder.id" class="bili-comment-img-menu-busy">保存中…</span>
        </button>
      </div>

      <div class="bili-comment-img-menu-divider" />

      <button
        type="button"
        class="bili-comment-img-menu-item"
        role="menuitem"
        :disabled="state.copying"
        @click.stop="copyBiliCommentImage()"
      >
        <span class="bili-comment-img-menu-icon" aria-hidden="true">📋</span>
        <span class="bili-comment-img-menu-label">{{ state.copying ? "正在复制…" : "复制图片" }}</span>
      </button>

      <button
        type="button"
        class="bili-comment-img-menu-item"
        role="menuitem"
        @click.stop="previewBiliCommentImage()"
      >
        <span class="bili-comment-img-menu-icon" aria-hidden="true">🔍</span>
        <span class="bili-comment-img-menu-label">查看大图</span>
      </button>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { useContextMenu } from "../sdk/interactions";
import {
  biliCommentImageMenuState as state,
  closeBiliCommentImageMenu,
  copyBiliCommentImage,
  previewBiliCommentImage,
  saveBiliCommentImageToFolder,
} from "./comment-image-menu";

const { menuRef, style: menuStyle } = useContextMenu({
  visible: () => state.visible,
  anchor: () => ({ x: state.x, y: state.y }),
  placement: "below",
  align: "start",
  gap: 2,
  dismiss: closeBiliCommentImageMenu,
});
</script>

<style scoped>
.bili-comment-img-menu {
  z-index: 100020;
  min-width: 204px;
  max-width: 268px;
  padding: 6px;
  border-radius: 12px;
  background: var(--panel, #ffffff);
  color: var(--text, #1f2937);
  border: 1px solid var(--border, rgba(15, 23, 42, 0.12));
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.18);
  display: flex;
  flex-direction: column;
  gap: 2px;
  user-select: none;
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

.bili-comment-img-menu-section-label {
  padding: 4px 10px 2px;
  font-size: 11px;
  font-weight: 600;
  color: var(--muted, #64748b);
}

.bili-comment-img-menu-folders {
  max-height: 220px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.bili-comment-img-menu-status {
  padding: 8px 10px;
  font-size: 12px;
  color: var(--muted, #64748b);
}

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

.bili-comment-img-menu-item:hover:not(:disabled) {
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.12));
  color: var(--brand-accent, #0284c7);
}

.bili-comment-img-menu-item:disabled {
  opacity: 0.6;
  cursor: default;
}

.bili-comment-img-menu-icon {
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
