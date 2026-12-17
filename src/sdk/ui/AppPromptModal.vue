<template>
  <Teleport to="body">
    <transition name="app-dialog-fade">
      <div
        v-if="state.isOpen"
        class="app-dialog-backdrop"
        :class="{ 'managed-create': model }"
        @click.self="cancel"
      >
        <div
          class="app-dialog-card"
          :class="[modalGlass.class, { 'is-danger': state.danger }]"
          :style="modalGlass.style"
          role="dialog"
          aria-modal="true"
        >
          <header class="app-dialog-head">
            <h3 class="app-dialog-title">{{ state.title }}</h3>
            <button
              v-if="state.type !== 'alert'"
              type="button"
              class="app-dialog-close"
              title="关闭 (Esc)"
              aria-label="关闭"
              :disabled="state.busy"
              @click="cancel"
            >
              <AppIcon name="close" :size="14" />
            </button>
          </header>

          <div class="app-dialog-body">
            <p v-if="state.message" class="app-dialog-msg">{{ state.message }}</p>

            <div v-if="state.type === 'prompt'" class="app-dialog-input-wrap">
              <input
                ref="inputRef"
                v-model="state.value"
                :type="state.inputType"
                class="app-dialog-input"
                :placeholder="state.placeholder || '请输入…'"
                :aria-label="state.placeholder || state.title"
                :aria-invalid="state.error || undefined"
                :maxlength="state.maxLength"
                :disabled="state.busy"
                @keydown="onImeEnter($event, () => confirm())"
              />
            </div>
            <div v-if="$slots.fields" class="app-dialog-fields"><slot name="fields" /></div>
            <p v-if="state.status" role="status" :class="{ 'is-error': state.error }" class="app-dialog-status">{{ state.status }}</p>
          </div>

          <footer class="app-dialog-foot">
            <button
              v-if="state.type !== 'alert'"
              type="button"
              class="app-dialog-btn cancel"
              :disabled="state.busy"
              @click="cancel"
            >
              {{ state.cancelText || '取消' }}
            </button>
            <button
              type="button"
              class="app-dialog-btn confirm"
              :class="{ danger: state.danger }"
              :disabled="state.busy"
              @click="confirm"
            >
              {{ state.confirmText || '确定' }}
            </button>
          </footer>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from "vue";
import AppIcon from "../../components/AppIcon.vue";
import { onImeEnter } from "../../core/ime-keyboard";
import { appDialog, appDialogState, type AppDialogState } from "../../core/app-dialog.store";
import type { CreationPromptState } from "./creation-prompt";
import { getGlassSurfaceProps } from "../../toolkit";

const modalGlass = getGlassSurfaceProps({ role: "modal", active: true, radius: 14 });

const props = defineProps<{ model?: CreationPromptState; onSubmit?: () => unknown; onCancel?: () => unknown }>();
const state: AppDialogState & Partial<CreationPromptState> = props.model ?? appDialogState;
const managed = Boolean(props.model);
let returnFocus: HTMLElement | null = null;
function confirm() {
  if (!state.isOpen || state.busy) return;
  if (managed) props.onSubmit?.();
  else appDialog.handleConfirm();
}
function cancel() {
  if (!state.isOpen || state.busy || state.type === "alert") return;
  if (managed) props.onCancel?.();
  else appDialog.handleCancel();
}
const inputRef = ref<HTMLInputElement | null>(null);

function onGlobalKeyDown(event: KeyboardEvent) {
  if (event.key === "Escape" && !event.isComposing && state.isOpen && state.type !== "alert") {
    if (managed) event.stopImmediatePropagation();
    event.preventDefault();
    cancel();
  }
}

watch(
  () => state.isOpen,
  (open) => {
    if (typeof window !== "undefined") {
      if (open) window.addEventListener("keydown", onGlobalKeyDown, managed);
      else window.removeEventListener("keydown", onGlobalKeyDown, managed);
    }
    if (managed && typeof document !== "undefined") {
      if (open) returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      else void nextTick(() => { if (!state.isOpen && returnFocus?.isConnected) returnFocus.focus(); });
    }
    if (open && state.type === "prompt") {
      nextTick(() => {
        inputRef.value?.focus();
        inputRef.value?.select();
      });
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  if (typeof window !== "undefined") {
    window.removeEventListener("keydown", onGlobalKeyDown, managed);
  }
});
</script>

<style scoped>
.app-dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 999999;
  display: grid;
  place-items: center;
  background: transparent;
  pointer-events: none;
  padding: 16px;
}

.app-dialog-card {
  pointer-events: auto;
  width: 100%;
  max-width: 400px;
  color: var(--text, #1e293b);
  overflow: hidden;
  animation: appDialogPopIn 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes appDialogPopIn {
  from {
    opacity: 0;
    transform: scale(0.94) translateY(-10px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.app-dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px 8px;
}

.app-dialog-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--heading, #0f172a);
}

.app-dialog-close {
  background: transparent;
  border: 0;
  color: var(--muted, #94a3b8);
  font-size: 14px;
  cursor: pointer;
  padding: 4px;
  border-radius: 6px;
  transition: all 0.15s;
}

.app-dialog-close:hover {
  background: var(--surface-hover, rgba(0, 0, 0, 0.06));
  color: var(--text, #0f172a);
}

.app-dialog-body {
  padding: 6px 18px 14px;
}

.app-dialog-msg {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--muted, #64748b);
  white-space: pre-wrap;
  word-break: break-word;
}

.app-dialog-input {
  width: 100%;
  box-sizing: border-box;
  padding: 9px 12px;
  border-radius: 8px;
  border: 1px solid var(--border, #cbd5e1);
  background: var(--surface, #ffffff);
  color: var(--text, #0f172a);
  font-size: 13.5px;
  outline: none;
  transition: all 0.15s;
}

.app-dialog-input:focus {
  border-color: var(--window-focus-color, #0ea5e9);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--window-focus-color, #0ea5e9) 20%, transparent);
}

.app-dialog-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 10px 18px 14px;
  background: color-mix(in srgb, var(--surface, #f8fafc) 60%, transparent);
  border-top: 1px solid var(--border, rgba(0, 0, 0, 0.06));
}

.app-dialog-btn {
  padding: 7px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all 0.14s ease;
}

.app-dialog-btn.cancel {
  background: transparent;
  border-color: var(--border, #cbd5e1);
  color: var(--muted, #64748b);
}

.app-dialog-btn.cancel:hover {
  background: var(--surface-hover, rgba(0, 0, 0, 0.05));
  color: var(--text, #0f172a);
}

.app-dialog-btn.confirm {
  background: #0284c7;
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(2, 132, 199, 0.3);
}

.app-dialog-btn.confirm:hover {
  background: #0369a1;
  box-shadow: 0 3px 12px rgba(2, 132, 199, 0.42);
}

.app-dialog-btn.confirm.danger {
  background: #ef4444;
  box-shadow: 0 2px 8px rgba(239, 68, 68, 0.35);
}

.app-dialog-btn.confirm.danger:hover {
  background: #dc2626;
  box-shadow: 0 3px 12px rgba(239, 68, 68, 0.5);
}

.app-dialog-fade-enter-active,
.app-dialog-fade-leave-active {
  transition: opacity 0.15s ease;
}

.app-dialog-fade-enter-from,
.app-dialog-fade-leave-to {
  opacity: 0;
}

.app-dialog-backdrop.managed-create { pointer-events: auto; z-index: 2147483601; }
.app-dialog-fields { margin-top: 12px; }
.app-dialog-status { margin: 8px 0 0; color: var(--muted); font-size: 12px; }
.app-dialog-status.is-error { color: var(--danger, #b91c1c); }
.app-dialog-card button:disabled { opacity: .65; cursor: default; }
</style>
