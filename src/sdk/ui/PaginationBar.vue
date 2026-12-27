<template>
  <nav class="sdk-pagination" :class="{ 'is-compact': compact }">
    <div class="sdk-page-list">
      <button
        v-if="currentPage > 1"
        type="button"
        class="sdk-page-btn sdk-page-nav"
        :disabled="loading"
        @click="$emit('page', currentPage - 1)"
      >{{ t('pagination.prev') }}</button>
      <template v-for="(item, idx) in paginationItems" :key="`${item}-${idx}`">
        <span
          v-if="item === 'ellipsis-left' || item === 'ellipsis-right'"
          class="sdk-page-ellipsis"
          aria-hidden="true"
        >...</span>
        <button
          v-else
          type="button"
          class="sdk-page-btn"
          :class="{ active: item === currentPage }"
          :aria-current="item === currentPage ? 'page' : undefined"
          :disabled="loading"
          @click="$emit('page', item)"
        >{{ item }}</button>
      </template>
      <button
        v-if="canGoNext"
        type="button"
        class="sdk-page-btn sdk-page-nav"
        :disabled="loading"
        @click="$emit('page', currentPage + 1)"
      >{{ t('pagination.next') }}</button>
    </div>
    <div v-if="showJumper" class="sdk-page-jumper">
      <span>{{ jumperPrefix ?? t('pagination.jumpPrefix') }}</span>
      <input
        v-model="jumpInput"
        type="text"
        inputmode="numeric"
        class="sdk-page-input"
        :disabled="loading"
        :aria-label="jumperAriaLabel ?? t('pagination.jumpAriaLabel')"
        @keydown="onImeEnter($event, submitJumpPage)"
      />
      <span>{{ jumperSuffix ?? t('pagination.jumpSuffix') }}</span>
    </div>
    <div v-else-if="summaryText" class="sdk-page-jumper">
      <span>{{ summaryText }}</span>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { t } from "../../i18n";
import { onImeEnter } from "../../core/ime-keyboard";
import { buildPaginationItems, parseJumpPage } from "./pagination";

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
    compact?: boolean;
  }>(),
  {
    loading: false,
    hasNext: null,
    showJumper: false,
    maxJumpPage: 0,
    jumperPrefix: undefined,
    jumperSuffix: undefined,
    jumperAriaLabel: undefined,
    summaryText: "",
    compact: false,
  }
);

const emit = defineEmits<{
  page: [target: number];
}>();

const jumpInput = ref("");

const paginationItems = computed(() =>
  buildPaginationItems(props.currentPage, props.totalPages)
);

const canGoNext = computed(() =>
  props.hasNext !== null ? props.hasNext : props.currentPage < props.totalPages
);

function submitJumpPage(): void {
  const cap = props.maxJumpPage > 0 ? props.maxJumpPage : props.totalPages;
  const target = parseJumpPage(jumpInput.value, cap);
  jumpInput.value = "";
  if (target !== null && target !== props.currentPage && !props.loading) {
    emit("page", target);
  }
}
</script>

<style scoped>
.sdk-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 16px;
  padding: 6px 4px 2px;
  user-select: none;
}
.sdk-page-list {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--tp-control-gap-sm);
}
.sdk-page-btn,
.sdk-page-ellipsis {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 34px;
  padding: 0 8px;
  border-radius: var(--tp-control-radius-xs);
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--heading);
  font-family: inherit;
  font-size: var(--tp-control-md);
  font-weight: 500;
  line-height: 1;
  box-sizing: border-box;
  transition:
    background-color var(--tp-transition-base),
    border-color var(--tp-transition-base),
    color var(--tp-transition-base);
}
.sdk-page-btn {
  cursor: pointer;
}
.sdk-page-btn.sdk-page-nav {
  padding: 0 18px;
  min-width: auto;
}
.sdk-page-btn:hover:not(:disabled):not(.active) {
  background: var(--surface-hover);
  border-color: var(--border-strong);
}
.sdk-page-btn.active {
  background: #00aeec;
  border-color: #00aeec;
  color: var(--tp-control-accent-text);
  font-weight: 600;
}
.sdk-page-btn:disabled {
  opacity: var(--tp-control-disabled-opacity);
  cursor: not-allowed;
}
.sdk-page-ellipsis {
  color: var(--muted);
  cursor: default;
}
.sdk-page-jumper {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: var(--tp-control-md);
  color: var(--muted);
}
.sdk-page-input {
  width: 48px;
  height: var(--tp-control-height-sm);
  padding: 0 6px;
  border-radius: var(--tp-control-radius-xs);
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--heading);
  font: inherit;
  font-size: var(--tp-control-md);
  text-align: center;
  outline: none;
  box-sizing: border-box;
  transition:
    border-color var(--tp-transition-base),
    box-shadow var(--tp-transition-base);
}
.sdk-page-input:focus {
  border-color: #00aeec;
  box-shadow: 0 0 0 2px rgba(0, 174, 236, 0.2);
}
.sdk-pagination.is-compact {
  margin-top: 0;
  padding: 0;
  gap: var(--tp-control-gap-md);
}
.sdk-pagination.is-compact .sdk-page-list {
  gap: 4px;
}
.sdk-pagination.is-compact .sdk-page-btn,
.sdk-pagination.is-compact .sdk-page-ellipsis {
  min-width: 26px;
  height: 26px;
  padding: 0 6px;
  border-radius: 6px;
  font-size: 12px;
}
.sdk-pagination.is-compact .sdk-page-btn.sdk-page-nav {
  padding: 0 10px;
}
.sdk-pagination.is-compact .sdk-page-jumper {
  gap: 5px;
  font-size: 12px;
}
.sdk-pagination.is-compact .sdk-page-input {
  width: 42px;
  height: 26px;
  font-size: 12px;
}
</style>
