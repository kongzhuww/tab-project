<script setup lang="ts">
import CollectContextButton from '../ai-workspace/CollectContextButton.vue';
import { computed, ref, watch } from "vue";
import LauncherMoveMenu from "../launcher/LauncherMoveMenu.vue";
import { ContextMenuSurface } from "../sdk/ui";
import { safeHref } from "./bookmark-board-utils";
import { useLauncherSession } from "./useBookmarkBoard";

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
} = useLauncherSession();

defineProps<{ windowId:string }>();
const flyout = ref(false);
const moveItems = computed(() =>
  capabilities.supportsLinkMoveMenu && ctxTarget.value?.kind === "link"
    ? getLinkMoveDestinations(ctxTarget.value.link)
    : []
);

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
  <!-- 右键上下文菜单（无遮罩，使用 SDK ContextMenuSurface 自动避让边缘） -->
  <ContextMenuSurface
    v-if="ctxTarget"
    :anchor="ctxTarget"
    :min-width="164"
    :z-index="999900"
    :overflow-visible="flyout"
    class="folder-menu dl-ctx-menu"
    @pointerdown.stop
    @close="dismissCtxMenu"
  >
    <template v-if="ctxTarget.kind === 'link'">
      <LauncherMoveMenu
        v-if="capabilities.supportsLinkMoveMenu"
        v-model:open="flyout"
        :visible="true"
        :disabled="!moveItems.length"
        label="移动到分区"
        :items="moveItems"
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
      <CollectContextButton v-if="windowId==='bookmark-launcher'" class="dl-ctx-item" @close="dismissCtxMenu"
        :item="{kind:'bookmarks',id:ctxTarget.link.id,title:ctxTarget.link.title}" />
      <CollectContextButton v-else-if="windowId==='github-stars-launcher'" class="dl-ctx-item" @close="dismissCtxMenu"
        :item="{kind:'github',repo:ctxTarget.link.url}" />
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
  </ContextMenuSurface>
</template>

<style scoped>
.dl-ctx-menu :is(button, a) {
  font-family: inherit;
}

/* 菜单实心材质、圆角、内距与阴影由 ContextMenuSurface 及 surfaces.css 统一提供 */
.dl-ctx-item {
  display: block;
  width: 100%;
  box-sizing: border-box;
  border: 0;
  border-radius: var(--tp-control-radius-xs);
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
.dl-ctx-item:focus-visible {
  outline: 2px solid var(--tp-control-focus-ring);
  outline-offset: -2px;
}
.dl-ctx-item.danger {
  color: var(--tp-surface-danger);
}
.dl-ctx-item.danger.is-confirming {
  background: var(--tp-surface-danger);
  color: var(--tp-control-accent-text);
}
</style>
