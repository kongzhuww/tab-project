<script setup lang="ts">
import { computed, ref } from "vue";
import AppIcon from "../../components/AppIcon.vue";
import { onImeEnter } from "../../core/ime-keyboard";

const props = withDefaults(
  defineProps<{
    modelValue: string;
    placeholder?: string;
    ariaLabel?: string;
    size?: "xs" | "sm" | "md";
    pill?: boolean;
    clearable?: boolean;
    disabled?: boolean;
    inputId?: string;
    stopKeydown?: boolean;
    submitLabel?: string;
  }>(),
  {
    placeholder: "搜索…",
    ariaLabel: undefined,
    size: "sm",
    pill: false,
    clearable: true,
    disabled: false,
    inputId: undefined,
    stopKeydown: false,
  }
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
  enter: [value: string];
  clear: [];
  focus: [event: FocusEvent];
  blur: [event: FocusEvent];
}>();

const inputRef = ref<HTMLInputElement | null>(null);
const iconSize = computed(() => (props.size === "xs" ? 12 : props.size === "md" ? 15 : 13));

function onInput(event: Event) {
  const val = (event.target as HTMLInputElement).value;
  emit("update:modelValue", val);
}

function handleClear() {
  if (props.disabled) return;
  emit("update:modelValue", "");
  emit("clear");
  inputRef.value?.focus();
}

function onKeydown(event: KeyboardEvent) {
  if (props.stopKeydown) {
    event.stopPropagation();
  }
  if (event.key === "Escape" && !event.isComposing && event.keyCode !== 229 && props.modelValue) {
    event.preventDefault();
    event.stopPropagation();
    handleClear();
    return;
  }
  onImeEnter(event, () => {
    emit("enter", props.modelValue);
  });
}

function focus() {
  inputRef.value?.focus();
}

function blur() {
  inputRef.value?.blur();
}

function select() {
  inputRef.value?.select();
}

defineExpose({
  focus,
  blur,
  select,
  inputRef,
});
</script>

<template>
  <component
    :is="submitLabel ? 'div' : 'label'"
    :role="submitLabel ? 'search' : undefined"
    :aria-label="submitLabel"
    class="lw-search-input"
    :class="[`is-${size}`, { 'is-pill': pill, 'is-disabled': disabled, 'is-workspace': submitLabel }]"
  >
    <span v-if="!submitLabel" class="lw-search-icon" aria-hidden="true">
      <AppIcon name="search" :size="iconSize" />
    </span>
    <input
      :id="inputId"
      ref="inputRef"
      class="lw-search-field"
      type="search"
      :value="modelValue"
      :placeholder="placeholder"
      :aria-label="ariaLabel || placeholder"
      :disabled="disabled"
      autocomplete="off"
      spellcheck="false"
      @input="onInput"
      @keydown="onKeydown"
      @focus="emit('focus', $event)"
      @blur="emit('blur', $event)"
    />
    <button
      v-if="clearable && modelValue && !disabled"
      type="button"
      class="lw-search-clear"
      title="清除搜索"
      aria-label="清除搜索"
      @click.prevent.stop="handleClear"
    >
      <AppIcon name="close" :size="11" />
    </button>
    <slot name="actions" />
    <button v-if="submitLabel" type="button" class="lw-search-submit" :aria-label="submitLabel" :title="submitLabel"
      :disabled="disabled" @click="emit('enter', modelValue)"><AppIcon name="search" :size="14" /></button>
  </component>
</template>

<style>
/* Zero-specificity default width so caller classes (e.g. .fo-bili-search-bar, .myrepos-search-input) always win without !important */
:where(.lw-search-input) {
  width: 100%;
}
</style>

<style scoped>
.lw-search-input {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  border: 1px solid var(--border, rgba(15, 23, 42, 0.14));
  border-radius: 8px;
  background: var(--surface, #f8fafc);
  color: var(--text, #1e293b);
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
}

.lw-search-input.is-xs {
  height: 28px;
  padding: 0 7px 0 8px;
  font-size: 11.5px;
  border-radius: 7px;
}

.lw-search-input.is-sm {
  height: 32px;
  padding: 0 8px 0 10px;
  font-size: 12.5px;
}

.lw-search-input.is-md {
  height: 36px;
  padding: 0 10px 0 12px;
  font-size: 13px;
  border-radius: 10px;
}

.lw-search-input.is-pill {
  border-radius: 999px;
}

.lw-search-input:hover:not(.is-disabled) {
  border-color: var(--border-strong, rgba(15, 23, 42, 0.24));
}

.lw-search-input:focus-within:not(.is-disabled) {
  border-color: #0284c7;
  background: var(--panel, #ffffff);
  box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.16);
}

.lw-search-input.is-disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.lw-search-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--muted, #64748b);
  flex-shrink: 0;
  pointer-events: none;
}

.lw-search-field {
  flex: 1;
  min-width: 0;
  width: 100%;
  height: 100%;
  border: none;
  outline: none;
  background: transparent;
  color: inherit;
  font: inherit;
  padding: 0;
}

.lw-search-field::placeholder {
  color: var(--muted, #94a3b8);
}

.lw-search-field::-webkit-search-cancel-button,
.lw-search-field::-webkit-search-decoration {
  -webkit-appearance: none;
  appearance: none;
}

.lw-search-clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--muted, #64748b);
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.12s ease, color 0.12s ease;
}

.lw-search-clear:hover {
  background: var(--surface-hover, rgba(15, 23, 42, 0.08));
  color: var(--heading, #0f172a);
}
.lw-search-input.is-workspace {
  height: 44px; padding: 0; gap: 4px; border-radius: 10px; color: var(--heading);
  background: var(--panel); box-shadow: 0 2px 8px rgb(15 23 42 / 9%); font-size: 13.5px;
}
.is-workspace .lw-search-field { padding-inline: 14px 0; }
.lw-search-submit {
  display: grid; place-items: center; align-self: stretch; flex: 0 0 42px;
  padding: 0; border: 0; border-radius: 0 9px 9px 0; color: var(--heading); background: transparent; cursor: pointer;
}
.lw-search-submit:hover:not(:disabled) { background: var(--surface-hover); }
.lw-search-submit:focus-visible { outline: 2px solid var(--brand-accent, #0284c7); outline-offset: -3px; }
</style>
