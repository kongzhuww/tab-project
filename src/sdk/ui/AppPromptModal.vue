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
              :title="t('common.closeEsc')"
              :aria-label="t('common.close')"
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
                :placeholder="state.placeholder || t('common.inputPlaceholder')"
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
              {{ state.cancelText || t('common.cancel') }}
            </button>
            <button
              type="button"
              class="app-dialog-btn confirm"
              :class="{ danger: state.danger }"
              :disabled="state.busy"
              @click="confirm"
            >
              {{ state.confirmText || t('common.confirm') }}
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
import { t } from "../../i18n";
import { onImeEnter } from "../../core/ime-keyboard";
import { appDialog, appDialogState, type AppDialogState } from "../../core/app-dialog.store";
import type { CreationPromptState } from "./creation-prompt";
import { getGlassSurfaceProps } from "../../toolkit";

const modalGlass = getGlassSurfaceProps({ role: "modal", active: true });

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
  border-radius: var(--lw-glass-radius, var(--tp-surface-modal-radius));
  border: 1px solid var(--tp-surface-overlay-border);
  background: var(--tp-surface-overlay-bg);
  color: var(--text);
  box-shadow: var(--tp-surface-modal-shadow);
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
  padding: 14px var(--tp-surface-prompt-pad-x) 8px;
}

.app-dialog-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--heading);
}

.app-dialog-close {
  background: transparent;
  border: 0;
  color: var(--muted);
  font-size: 14px;
  cursor: pointer;
  padding: 4px;
  border-radius: 6px;
  transition: all var(--tp-transition-fast);
}

.app-dialog-close:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.app-dialog-body {
  padding: 6px var(--tp-surface-prompt-pad-x) 14px;
}

.app-dialog-msg {
  margin: 0 0 12px;
  font-size: var(--tp-text-body);
  line-height: var(--tp-leading-body);
  color: var(--muted);
  white-space: pre-wrap;
  word-break: break-word;
}

.app-dialog-input {
  width: 100%;
  box-sizing: border-box;
  padding: var(--tp-surface-input-pad);
  border-radius: var(--tp-control-radius-sm);
  border: 1px solid var(--tp-surface-overlay-border);
  background: var(--surface);
  color: var(--text);
  font-size: 13.5px;
  outline: none;
  transition:
    border-color var(--tp-transition-fast),
    box-shadow var(--tp-transition-fast);
}

.app-dialog-input:focus {
  border-color: var(--tp-control-accent);
  box-shadow: 0 0 0 2px var(--tp-control-focus-ring);
}

.app-dialog-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 10px var(--tp-surface-prompt-pad-x) 14px;
  background: var(--tp-surface-header-bg);
  border-top: 1px solid var(--tp-surface-overlay-border);
}

.app-dialog-btn {
  padding: 7px 16px;
  border-radius: var(--tp-control-radius-sm);
  font-size: var(--tp-control-md);
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all var(--tp-transition-fast);
}

.app-dialog-btn.cancel {
  background: transparent;
  border-color: var(--tp-surface-overlay-border);
  color: var(--muted);
}

.app-dialog-btn.cancel:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.app-dialog-btn.confirm {
  background: var(--tp-control-accent);
  color: var(--tp-control-accent-text);
  box-shadow: var(--tp-control-shadow-accent);
}

.app-dialog-btn.confirm:hover {
  background: var(--tp-control-accent-hover);
  box-shadow: var(--tp-control-shadow-accent-hover);
}

.app-dialog-btn.confirm.danger {
  background: var(--tp-surface-danger);
  box-shadow: var(--tp-surface-danger-shadow);
}

.app-dialog-btn.confirm.danger:hover {
  background: var(--tp-surface-danger-hover);
  box-shadow: var(--tp-surface-danger-shadow-hover);
}

.app-dialog-backdrop.managed-create { pointer-events: auto; z-index: 2147483601; }
.app-dialog-fields { margin-top: 12px; }
.app-dialog-status { margin: 8px 0 0; color: var(--muted); font-size: 12px; }
.app-dialog-status.is-error { color: var(--danger, #b91c1c); }
.app-dialog-card button:disabled { opacity: var(--tp-control-disabled-opacity); cursor: default; }
</style>
