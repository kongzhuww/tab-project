<script setup lang="ts">
import { onImeEnter } from "../core/ime-keyboard";
import { useDawnLauncherSession } from "./useDawnLauncherBoard";

const {
  labels,
  saving,
  dropTargetId,
  topCategories,
  activeTopCategory,
  inlineRenameId,
  inlineRenameScope,
  inlineRenameDraft,
  bindInlineRenameInput,
  cancelInlineRename,
  submitInlineRename,
  catFormMode,
  catFormTarget,
  catFormDraft,
  catFormError,
  bindCatFormInput,
  cancelCatForm,
  submitCatForm,
  selectTopCategory,
  openCategoryCtxMenu,
  openSidebarBlankCtxMenu,
  startCreateRootCategory,
  onDropTargetOver,
  onDropTargetDrop,
} = useDawnLauncherSession();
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
          <input
            :ref="bindInlineRenameInput"
            v-model="inlineRenameDraft"
            type="text"
            class="dl-inline-title-input dl-cat-inline-input"
            maxlength="100"
            aria-label="重命名文件夹"
            :disabled="saving"
            @click.stop
            @keydown.esc.prevent.stop="cancelInlineRename"
            @keydown="(e) => onImeEnter(e, () => { void submitInlineRename(); })"
            @blur="void submitInlineRename()"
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

    <form
      v-if="catFormMode"
      class="dl-cat-form"
      @submit.prevent="submitCatForm"
    >
      <div class="dl-cat-form-hint">
        {{
          catFormMode === "create-child"
            ? `${labels.childCreatePrefix}（${catFormTarget?.title || ""}）`
            : labels.rootCreateTitle
        }}
      </div>
      <input
        :ref="bindCatFormInput"
        v-model="catFormDraft"
        type="text"
        class="dl-cat-input"
        maxlength="100"
        placeholder="输入名称回车保存"
        :disabled="saving"
      />
      <p v-if="catFormError" class="dl-cat-err">{{ catFormError }}</p>
      <div class="dl-cat-form-btns">
        <button type="submit" class="dl-mini-btn primary" :disabled="saving">保存</button>
        <button type="button" class="dl-mini-btn" :disabled="saving" @click="cancelCatForm">
          取消
        </button>
      </div>
    </form>

    <button
      v-else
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
  border-color: var(--primary, #0284c7);
  color: var(--heading);
}

.dl-cat-form {
  margin-top: 8px;
  padding: 8px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dl-cat-form-hint {
  font-size: 11px;
  font-weight: 600;
  color: var(--heading);
}
.dl-cat-input {
  width: 100%;
  box-sizing: border-box;
  height: 28px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  font-size: 12px;
  outline: none;
}
.dl-cat-input:focus {
  border-color: var(--primary, #0284c7);
}
.dl-cat-err {
  margin: 0;
  font-size: 11px;
  color: #ef4444;
}
.dl-cat-form-btns {
  display: flex;
  gap: 4px;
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
  background: var(--primary, #0284c7);
  border-color: var(--primary, #0284c7);
  color: #ffffff;
}
</style>
