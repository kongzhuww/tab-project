<script setup lang="ts">
import { useContextMenu } from "../sdk/interactions";
import { clockState } from "../clock/store";
import { safeHref } from "./dawn-launcher-utils";
import { useDawnLauncherSession } from "./useDawnLauncherBoard";

const {
  board,
  activeSource,
  activeTopCategory,
  currentViewFolder,
  ctxTarget,
  ctxConfirmDelete,
  dismissCtxMenu,
  confirmAndDeleteLink,
  drillIntoFolder,
  startRenameFolder,
  requestDeleteFolder,
  startCreateSubCategory,
  startCreateRootCategory,
} = useDawnLauncherSession();

const { menuRef: ctxMenuRef, style: ctxMenuStyle } = useContextMenu({
  visible: () => Boolean(ctxTarget.value),
  anchor: () => ctxTarget.value || { x: 0, y: 0 },
  dismiss: dismissCtxMenu,
});
</script>

<template>
  <!-- 右键上下文菜单（无遮罩，使用 SDK useContextMenu 自动避让边缘） -->
  <div
    v-if="ctxTarget"
    ref="ctxMenuRef"
    class="folder-menu dl-ctx-menu"
    role="menu"
    :style="[ctxMenuStyle, { fontFamily: clockState.bottom.fontFamily }]"
    @pointerdown.stop
    @contextmenu.prevent.stop
  >
    <template v-if="ctxTarget.kind === 'link'">
      <a
        class="dl-ctx-item"
        :href="safeHref(ctxTarget.link.url)"
        target="_blank"
        rel="noopener noreferrer"
        @click="dismissCtxMenu"
      >
        打开网站
      </a>
      <button
        type="button"
        class="dl-ctx-item danger"
        :class="{ 'is-confirming': ctxConfirmDelete }"
        @click="confirmAndDeleteLink(ctxTarget.link)"
      >
        {{ ctxConfirmDelete ? "确定删除此网站？" : "删除网站" }}
      </button>
    </template>

    <template v-else-if="ctxTarget.kind === 'folder'">
      <button
        type="button"
        class="dl-ctx-item"
        @click="drillIntoFolder(ctxTarget.folder); dismissCtxMenu()"
      >
        打开「{{ ctxTarget.folder.title }}」
      </button>
      <button
        type="button"
        class="dl-ctx-item"
        @click="startRenameFolder(ctxTarget.folder, 'tile')"
      >
        重命名「{{ ctxTarget.folder.title }}」
      </button>
      <button
        type="button"
        class="dl-ctx-item danger"
        @click="requestDeleteFolder(ctxTarget.folder)"
      >
        删除文件夹「{{ ctxTarget.folder.title }}」
      </button>
    </template>

    <template v-else-if="ctxTarget.kind === 'section'">
      <button
        v-if="(ctxTarget.group.isRootGroup ? (currentViewFolder || activeTopCategory) : (board.folders.get(ctxTarget.group.id) || currentViewFolder || activeTopCategory)) && (ctxTarget.group.isRootGroup ? (currentViewFolder || activeTopCategory) : (board.folders.get(ctxTarget.group.id) || currentViewFolder || activeTopCategory))!.id !== activeSource?.id"
        type="button"
        class="dl-ctx-item"
        @click="startCreateSubCategory(ctxTarget.group.isRootGroup ? (currentViewFolder || activeTopCategory) : (board.folders.get(ctxTarget.group.id) || currentViewFolder || activeTopCategory))"
      >
        创建文件夹
      </button>
      <template v-if="!ctxTarget.group.isRootGroup && board.folders.get(ctxTarget.group.id)">
        <button
          type="button"
          class="dl-ctx-item"
          @click="startRenameFolder(board.folders.get(ctxTarget.group.id)!, 'section')"
        >
          重命名「{{ ctxTarget.group.title }}」
        </button>
        <button
          type="button"
          class="dl-ctx-item danger"
          @click="requestDeleteFolder(board.folders.get(ctxTarget.group.id)!)"
        >
          删除「{{ ctxTarget.group.title }}」
        </button>
      </template>
    </template>

    <template v-else-if="ctxTarget.kind === 'main-blank'">
      <button
        v-if="(currentViewFolder || activeTopCategory) && (currentViewFolder || activeTopCategory)!.id !== activeSource?.id"
        type="button"
        class="dl-ctx-item"
        @click="startCreateSubCategory(currentViewFolder || activeTopCategory)"
      >
        创建文件夹
      </button>
    </template>

    <template v-else-if="ctxTarget.kind === 'category'">
      <button
        v-if="!ctxTarget.isLooseRoot"
        type="button"
        class="dl-ctx-item"
        @click="startCreateSubCategory(ctxTarget.folder)"
      >
        创建文件夹
      </button>
      <button
        v-if="!ctxTarget.isLooseRoot"
        type="button"
        class="dl-ctx-item"
        @click="startRenameFolder(ctxTarget.folder, 'sidebar')"
      >
        重命名文件夹
      </button>
      <button
        v-if="!ctxTarget.isLooseRoot"
        type="button"
        class="dl-ctx-item danger"
        @click="requestDeleteFolder(ctxTarget.folder)"
      >
        删除文件夹
      </button>
    </template>

    <template v-else-if="ctxTarget.kind === 'sidebar-blank'">
      <button type="button" class="dl-ctx-item" @click="startCreateRootCategory()">
        创建文件夹
      </button>
    </template>
  </div>
</template>

<style scoped>
.dl-ctx-menu :is(button, a) {
  font-family: inherit;
}

.dl-ctx-menu {
  z-index: 999900;
  min-width: 164px;
  padding: 5px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--panel);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.18);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dl-ctx-item {
  display: block;
  width: 100%;
  box-sizing: border-box;
  border: 0;
  border-radius: 7px;
  padding: 7px 10px;
  background: transparent;
  color: var(--text);
  font-size: 12px;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}
.dl-ctx-item:hover {
  background: color-mix(in srgb, var(--text) 7%, transparent);
  color: var(--heading);
}
.dl-ctx-item.danger {
  color: #ef4444;
}
.dl-ctx-item.danger.is-confirming {
  background: #ef4444;
  color: #ffffff;
}
</style>
