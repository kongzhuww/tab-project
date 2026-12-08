<script setup lang="ts">
import { computed, ref, watch } from "vue";
import LauncherMoveMenu from "../launcher/LauncherMoveMenu.vue";
import { useContextMenu } from "../sdk/interactions";
import { clockState } from "../clock/store";
import { safeHref } from "./dawn-launcher-utils";
import { useDawnLauncherSession } from "./useDawnLauncherBoard";

const {
  labels,
  capabilities,
  getLinkMoveDestinations,
  moveLinkToDestination,
  board,
  activeSource,
  topCategories,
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

const flyout = ref(false);
const moveItems = computed(() =>
  capabilities.supportsLinkMoveMenu && ctxTarget.value?.kind === "link"
    ? getLinkMoveDestinations(ctxTarget.value.link)
    : []
);

const { menuRef: ctxMenuRef, style: ctxMenuStyle } = useContextMenu({
  visible: () => Boolean(ctxTarget.value),
  anchor: () => ctxTarget.value || { x: 0, y: 0 },
  dismiss: dismissCtxMenu,
});

watch(ctxTarget, () => {
  flyout.value = false;
});

async function handleMoveLink(destId: string) {
  if (ctxTarget.value?.kind !== "link") return;
  const link = ctxTarget.value.link;
  dismissCtxMenu();
  await moveLinkToDestination(link, destId);
}
</script>

<template>
  <!-- 右键上下文菜单（无遮罩，使用 SDK useContextMenu 自动避让边缘） -->
  <div
    v-if="ctxTarget"
    ref="ctxMenuRef"
    class="folder-menu dl-ctx-menu"
    role="menu"
    :style="[
      ctxMenuStyle,
      {
        fontFamily: clockState.bottom.fontFamily,
        overflowX: flyout ? 'visible' : 'hidden',
        overflowY: flyout ? 'visible' : 'auto',
      },
    ]"
    @pointerdown.stop
    @contextmenu.prevent.stop
  >
    <template v-if="ctxTarget.kind === 'link'">
      <LauncherMoveMenu
        v-if="capabilities.supportsLinkMoveMenu"
        v-model:open="flyout"
        :visible="true"
        :disabled="!moveItems.length"
        label="移动到分区"
        :items="moveItems"
        :x="Number.parseFloat(String(ctxMenuStyle.left || 0))"
        :y="Number.parseFloat(String(ctxMenuStyle.top || 0))"
        :vertical-budget="260"
        empty-text="暂无可移动分区"
        @select="handleMoveLink"
      />
      <a
        class="dl-ctx-item"
        :href="safeHref(ctxTarget.link.url)"
        target="_blank"
        rel="noopener noreferrer"
        @click="dismissCtxMenu"
      >
        {{ labels.openLinkText }}
      </a>
      <button
        v-if="!capabilities.isLooseRoot(ctxTarget.link.parentId)"
        type="button"
        class="dl-ctx-item danger"
        :class="{ 'is-confirming': ctxConfirmDelete }"
        @click="confirmAndDeleteLink(ctxTarget.link)"
      >
        {{ ctxConfirmDelete ? labels.deleteLinkConfirmText : labels.deleteLinkText }}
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
        v-if="(ctxTarget.group.isRootGroup ? (currentViewFolder || activeTopCategory) : (board.folders.get(ctxTarget.group.id) || currentViewFolder || activeTopCategory)) && !capabilities.isImmutableRoot((ctxTarget.group.isRootGroup ? (currentViewFolder || activeTopCategory) : (board.folders.get(ctxTarget.group.id) || currentViewFolder || activeTopCategory))!.id) && !capabilities.isLooseRoot((ctxTarget.group.isRootGroup ? (currentViewFolder || activeTopCategory) : (board.folders.get(ctxTarget.group.id) || currentViewFolder || activeTopCategory))!.id)"
        type="button"
        class="dl-ctx-item"
        @click="startCreateSubCategory(ctxTarget.group.isRootGroup ? (currentViewFolder || activeTopCategory) : (board.folders.get(ctxTarget.group.id) || currentViewFolder || activeTopCategory))"
      >
        创建文件夹
      </button>
      <template v-if="!ctxTarget.group.isRootGroup && board.folders.get(ctxTarget.group.id) && !capabilities.isLooseRoot(ctxTarget.group.id)">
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
        v-if="(currentViewFolder || activeTopCategory) && !capabilities.isImmutableRoot((currentViewFolder || activeTopCategory)!.id) && !capabilities.isLooseRoot((currentViewFolder || activeTopCategory)!.id)"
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
        {{ labels.createChildActionText }}
      </button>
      <button
        v-if="!ctxTarget.isLooseRoot"
        type="button"
        class="dl-ctx-item"
        @click="startRenameFolder(ctxTarget.folder, 'sidebar')"
      >
        {{ labels.renameCategoryActionText }}
      </button>
      <button
        v-if="!ctxTarget.isLooseRoot && capabilities.canDeleteCategory(ctxTarget.folder, topCategories)"
        type="button"
        class="dl-ctx-item danger"
        @click="requestDeleteFolder(ctxTarget.folder)"
      >
        {{ labels.deleteCategoryActionText }}
      </button>
    </template>

    <template v-else-if="ctxTarget.kind === 'sidebar-blank'">
      <button type="button" class="dl-ctx-item" @click="startCreateRootCategory()">
        {{ labels.rootCreateTitle }}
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
