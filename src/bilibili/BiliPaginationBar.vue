<template>
  <nav class="fo-bili-pagination">
    <div class="fo-bili-page-list">
      <button
        v-if="currentPage > 1"
        type="button"
        class="fo-bili-page-btn fo-bili-page-nav"
        :disabled="loading"
        @click="$emit('page', currentPage - 1)"
      >上一页</button>
      <template v-for="(item, idx) in paginationItems" :key="`${item}-${idx}`">
        <span
          v-if="item === 'ellipsis-left' || item === 'ellipsis-right'"
          class="fo-bili-page-ellipsis"
          aria-hidden="true"
        >...</span>
        <button
          v-else
          type="button"
          class="fo-bili-page-btn"
          :class="{ active: item === currentPage }"
          :aria-current="item === currentPage ? 'page' : undefined"
          :disabled="loading"
          @click="$emit('page', item)"
        >{{ item }}</button>
      </template>
      <button
        v-if="canGoNext"
        type="button"
        class="fo-bili-page-btn fo-bili-page-nav"
        :disabled="loading"
        @click="$emit('page', currentPage + 1)"
      >下一页</button>
    </div>
    <div v-if="showJumper" class="fo-bili-page-jumper">
      <span>{{ jumperPrefix }}</span>
      <input
        v-model="jumpInput"
        type="text"
        inputmode="numeric"
        class="fo-bili-page-input"
        :disabled="loading"
        :aria-label="jumperAriaLabel"
        @keydown="onImeEnter($event, submitJumpPage)"
      />
      <span>{{ jumperSuffix }}</span>
    </div>
    <div v-else-if="summaryText" class="fo-bili-page-jumper">
      <span>{{ summaryText }}</span>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onImeEnter } from "../core/ime-keyboard";
import { buildBiliPaginationItems, parseBiliJumpPage } from "./pagination";

const props = withDefaults(
  defineProps<{
    currentPage: number;
    totalPages: number;
    loading?: boolean;
    hasNext?: boolean | null;
    showJumper?: boolean;
    maxJumpPage?: number;
    jumperPrefix?: string;
    jumperSuffix?: string;
    jumperAriaLabel?: string;
    summaryText?: string;
  }>(),
  {
    loading: false,
    hasNext: null,
    showJumper: false,
    maxJumpPage: 0,
    jumperPrefix: "跳至",
    jumperSuffix: "页",
    jumperAriaLabel: "跳转页码",
    summaryText: "",
  }
);

const emit = defineEmits<{
  page: [target: number];
}>();

const jumpInput = ref("");

const paginationItems = computed(() =>
  buildBiliPaginationItems(props.currentPage, props.totalPages)
);

const canGoNext = computed(() =>
  props.hasNext !== null ? props.hasNext : props.currentPage < props.totalPages
);

function submitJumpPage(): void {
  const cap = props.maxJumpPage > 0 ? props.maxJumpPage : props.totalPages;
  const target = parseBiliJumpPage(jumpInput.value, cap);
  jumpInput.value = "";
  if (target !== null && target !== props.currentPage && !props.loading) {
    emit("page", target);
  }
}
</script>

<style scoped>
.fo-bili-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 16px;
  padding: 6px 4px 2px;
  user-select: none;
}
.fo-bili-page-list {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.fo-bili-page-btn,
.fo-bili-page-ellipsis {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 34px;
  padding: 0 8px;
  border-radius: 7px;
  border: 1px solid var(--border, rgba(15, 23, 42, 0.12));
  background: var(--panel, #ffffff);
  color: var(--heading, #1e293b);
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  box-sizing: border-box;
  transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}
.fo-bili-page-btn {
  cursor: pointer;
}
.fo-bili-page-btn.fo-bili-page-nav {
  padding: 0 18px;
  min-width: auto;
}
.fo-bili-page-btn:hover:not(:disabled):not(.active) {
  background: var(--surface-hover, #e5e7eb);
  border-color: var(--border-strong, rgba(15, 23, 42, 0.22));
}
.fo-bili-page-btn.active {
  background: #00aeec;
  border-color: #00aeec;
  color: #ffffff;
  font-weight: 600;
}
.fo-bili-page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.fo-bili-page-ellipsis {
  color: var(--muted, #64748b);
  cursor: default;
}
.fo-bili-page-jumper {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  color: var(--muted, #64748b);
}
.fo-bili-page-input {
  width: 48px;
  height: 32px;
  padding: 0 6px;
  border-radius: 7px;
  border: 1px solid var(--border, rgba(15, 23, 42, 0.15));
  background: var(--panel, #ffffff);
  color: var(--heading, #0f172a);
  font: inherit;
  font-size: 13px;
  text-align: center;
  outline: none;
  box-sizing: border-box;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.fo-bili-page-input:focus {
  border-color: var(--window-focus-color, #00aeec);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--window-focus-color, #00aeec) 20%, transparent);
}
:global(html[data-theme="dark"]) .fo-bili-page-btn,
:global(html[data-theme="dark"]) .fo-bili-page-ellipsis {
  background: var(--surface, rgba(255, 255, 255, 0.04));
  border-color: var(--border, rgba(255, 255, 255, 0.1));
  color: var(--text, #dbe4ee);
}
:global(html[data-theme="dark"]) .fo-bili-page-btn.active {
  background: #00aeec;
  border-color: #00aeec;
  color: #ffffff;
}
:global(html[data-theme="dark"]) .fo-bili-page-input {
  background: var(--surface, rgba(255, 255, 255, 0.05));
  border-color: var(--border, rgba(255, 255, 255, 0.14));
  color: var(--heading, #ffffff);
}
</style>
