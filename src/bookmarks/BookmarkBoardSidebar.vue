<script setup lang="ts">
import { AppPromptModal, type CreationPromptState } from "../sdk/ui";
import { InlineTitleInput } from "../sdk/interactions";
import { useLauncherSession } from "./useBookmarkBoard";

const {
  labels,
  saving,
  dropTargetId,
  topCategories,
  activeTopCategory,
  inlineRenameId,
  inlineRenameScope,
  inlineRenameDraft,
  cancelInlineRename,
  submitInlineRename,
  catFormMode,
  catFormTarget,
  catFormDraft,
  catFormError,
  cancelCatForm,
  submitCatForm,
  selectTopCategory,
  openCategoryCtxMenu,
  openSidebarBlankCtxMenu,
  startCreateRootCategory,
  onDropTargetOver,
  onDropTargetDrop,
} = useLauncherSession();
const creation: CreationPromptState = {
  get isOpen() { return Boolean(catFormMode.value); },
  type: "prompt", inputType: "text", danger: false, maxLength: 100, cancelText: "取消", placeholder: "输入名称",
  get title() { return catFormMode.value === "create-child" ? labels.childCreatePrefix : labels.rootCreateTitle; },
  get message() { return catFormMode.value === "create-child" && catFormTarget.value?.title ? "位置：" + catFormTarget.value.title : ""; },
  get busy() { return saving.value; },
  get status() { return catFormError.value; },
  get error() { return Boolean(catFormError.value); },
  get confirmText() { return saving.value ? "创建中…" : "创建"; },
  get value() { return catFormDraft.value; },
  set value(text) { catFormDraft.value = text; },
};
</script>

<template>
  <!-- 左侧：简洁文件夹导航栏 -->
  <aside
    class="dl-sidebar"
    aria-label="一级文件夹"
    @contextmenu="openSidebarBlankCtxMenu"
  >
    <div class="dl-cat-list">
      <template v-for="cat in topCategories" :key="cat.id">
        <div
          v-if="inlineRenameScope === 'sidebar' && inlineRenameId === cat.id"
          class="dl-cat-item is-editing"
          :class="{ active: activeTopCategory?.id === cat.id }"
        >
          <InlineTitleInput
            v-model="inlineRenameDraft"
            class="dl-inline-title-input dl-cat-inline-input"
            maxlength="100"
            aria-label="重命名文件夹"
            :busy="saving"
            @click.stop
            @commit="void submitInlineRename()"
            @cancel="cancelInlineRename"
          />
        </div>
        <button
          v-else
          type="button"
          class="dl-cat-item"
          :class="{
            active: activeTopCategory?.id === cat.id,
            'drop-hover': dropTargetId === cat.id,
          }"
          @click="selectTopCategory(cat.id)"
          @contextmenu="openCategoryCtxMenu(cat, $event)"
          @dragover="onDropTargetOver(cat.id, $event)"
          @dragleave="dropTargetId === cat.id && (dropTargetId = '')"
          @drop="onDropTargetDrop(cat.id, $event)"
        >
          <span class="dl-cat-label">{{ cat.title }}</span>
          <span class="dl-cat-chevron" aria-hidden="true">›</span>
        </button>
      </template>
    </div>

    <AppPromptModal :model="creation" @submit="submitCatForm" @cancel="cancelCatForm" />

    <button
      v-if="!catFormMode"
      type="button"
      class="dl-sidebar-add"
      :title="labels.rootCreateTitle"
      :disabled="saving"
      @click="startCreateRootCategory"
    >
      {{ labels.rootAddButton }}
    </button>
  </aside>
</template>

<style scoped>
.dl-sidebar :is(button, input) {
  font-family: inherit;
}

.dl-sidebar {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 10px 8px;
  border-right: 1px solid var(--border);
  background: var(--panel);
}
.dl-cat-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.dl-cat-item {
  width: 100%;
  height: 36px;
  padding: 0 10px 0 12px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  cursor: pointer;
  text-align: left;
  transition: background 0.14s ease, color 0.14s ease;
}
.dl-cat-item:hover {
  background: color-mix(in srgb, var(--text) 6%, transparent);
}
.dl-cat-item:focus-visible,
.dl-sidebar-add:focus-visible,
.dl-mini-btn:focus-visible {
  outline: 2px solid var(--tp-control-focus-ring);
  outline-offset: 1px;
}
.dl-cat-item.active {
  background: color-mix(in srgb, var(--text) 10%, var(--surface));
  color: var(--heading);
  font-weight: 600;
}
.dl-cat-item.drop-hover {
  border-color: var(--primary, #0284c7);
  background: color-mix(in srgb, var(--primary, #0284c7) 14%, var(--surface));
}
.dl-cat-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dl-cat-chevron {
  font-size: 15px;
  color: var(--muted);
  line-height: 1;
  flex: none;
}
.dl-sidebar-add {
  margin-top: 8px;
  height: 30px;
  border-radius: 8px;
  border: 1px dashed var(--border);
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}
.dl-sidebar-add:hover:not(:disabled) {
  border-color: var(--tp-control-accent);
  color: var(--heading);
}

.dl-cat-item.is-editing {
  cursor: default;
  padding: 0 6px;
}
.dl-cat-inline-input {
  width: 100%;
  height: 26px;
  font-size: 13px;
  font-weight: 600;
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
.dl-mini-btn.primary {
  background: var(--tp-control-accent);
  border-color: var(--tp-control-accent);
  color: var(--tp-control-accent-text);
}
</style>
