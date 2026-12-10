<template>
  <AppModalShell
    :open="open"
    :window-id="windowId"
    :aria-label="dialogLabel"
    :default-width="448"
    :default-height="540"
    :min-width="360"
    :min-height="320"
    :radius="12"
    :z-index="99999"
    :glass="glass"
    :close-disabled="saving"
    :close-on-esc="!dateOpen"
    :close-on-outside="!dateOpen"
    :outside-ignore-selector="outsideIgnoreSelector"
    shell-class="ttm-window"
    header-class="ttm-header"
    body-class="ttm-body"
    close-title="关闭 (Esc)"
    @close="emit('close')"
  >
    <template #header-left>
      <div class="ttm-header-title">
        <span class="ttm-badge" :class="badgeVariant ? `is-${badgeVariant}` : ''">
          <AppIcon :name="badgeIcon" :size="14" />
          {{ badgeLabel }}
        </span>
        <small>{{ subtitle }}</small>
      </div>
    </template>

    <slot name="before-preview" />
    <slot name="preview" />

          <div class="ttm-destination-grid">
            <div class="ttm-selector-field">
              <span class="ttm-selector-title">目标项目</span>
              <CustomSelect
                :model-value="selectedProjectId"
                :options="projectOptions"
                :disabled="saving || loadingProjects"
                :placeholder="loadingProjects ? '正在加载项目…' : '选择项目'"
                @update:model-value="emit('update:selectedProjectId', String($event))"
                @change="emit('projectChange', $event)"
              />
            </div>

            <div class="ttm-selector-field">
              <span class="ttm-selector-title">目标分组</span>
              <CustomSelect
                :model-value="selectedSectionId"
                :options="sectionOptions"
                :disabled="saving || loadingSections"
                :placeholder="loadingSections ? '正在加载板块…' : '无分组（项目根）'"
                @update:model-value="emit('update:selectedSectionId', String($event))"
                @change="emit('sectionChange', $event)"
              />
            </div>
          </div>

          <p v-if="error" class="ttm-feedback" role="alert">{{ error }}</p>

          <slot v-if="hideForm" name="receipt" />

          <form v-else class="ttm-form" @submit.prevent="emit('submit')">
            <fieldset :disabled="saving || formDisabled">
              <label>
                任务名称
                <textarea
                  :value="content"
                  rows="2"
                  maxlength="500"
                  :placeholder="contentPlaceholder"
                  required
                  @input="emit('update:content', ($event.target as HTMLTextAreaElement).value)"
                />
              </label>

              <label>
                描述
                <textarea
                  :value="description"
                  rows="3"
                  maxlength="16000"
                  :placeholder="descriptionPlaceholder"
                  @input="emit('update:description', ($event.target as HTMLTextAreaElement).value)"
                />
              </label>

              <label>截止日期</label>
              <button
                ref="dateAnchor"
                type="button"
                class="ttm-date-button"
                @click="dateOpen = !dateOpen"
              >
                <AppIcon name="calendar" :size="14" />
                <span>{{ dueDate ? dueDate + (dueTime ? ' ' + dueTime : '') : '添加日期与时间' }}</span>
              </button>

              <TodoistDatePickerPopover
                v-if="dateOpen"
                :model-value="dueDate"
                :time-value="dueTime"
                :anchor-el="dateAnchor"
                @update:model-value="emit('update:dueDate', $event)"
                @update:time-value="emit('update:dueTime', $event)"
                @time-validity="onTimeValidity"
                @close="closeDatePicker"
              />

              <p v-if="localNote" class="ttm-local-note">{{ localNote }}</p>

              <AppButton
                type="submit"
                variant="primary"
                size="md"
                block
                class="ttm-submit-btn"
                :loading="saving"
                :disabled="!content.trim() || !selectedProjectId || !timeValid || loadingProjects || saving"
              >
                {{ saving ? submittingLabel : submitLabel }}
              </AppButton>
            </fieldset>
          </form>
  </AppModalShell>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";
import type { GlassSurfaceBindings } from "../toolkit";
import { AppButton, AppIcon, AppModalShell, CustomSelect, type CustomSelectOption } from "../sdk/ui";
import TodoistDatePickerPopover from "./TodoistDatePickerPopover.vue";

const props = withDefaults(defineProps<{
  open: boolean;
  windowId: string;
  dialogLabel: string;
  badgeIcon: "github" | "play" | "bookmark" | "link";
  badgeLabel: string;
  badgeVariant?: "default" | "bili" | "github" | "web";
  subtitle: string;
  saving?: boolean;
  error?: string;
  outsideIgnoreSelector?: string;
  glass?: GlassSurfaceBindings;
  selectedProjectId: string;
  selectedSectionId: string;
  projectOptions: CustomSelectOption[];
  sectionOptions: CustomSelectOption[];
  loadingProjects?: boolean;
  loadingSections?: boolean;
  hideForm?: boolean;
  formDisabled?: boolean;
  content: string;
  description: string;
  dueDate: string;
  dueTime: string;
  contentPlaceholder?: string;
  descriptionPlaceholder?: string;
  localNote?: string;
  submitLabel?: string;
  submittingLabel?: string;
}>(), {
  badgeVariant: "default",
  saving: false,
  error: "",
  outsideIgnoreSelector: "",
  loadingProjects: false,
  loadingSections: false,
  hideForm: false,
  formDisabled: false,
  contentPlaceholder: "输入任务名称",
  descriptionPlaceholder: "记录目标、步骤或想法（可选）",
  localNote: "",
  submitLabel: "创建任务",
  submittingLabel: "正在创建…"
});

const emit = defineEmits<{
  close: [];
  submit: [];
  projectChange: [id: string | number];
  sectionChange: [id: string | number];
  "update:selectedProjectId": [value: string];
  "update:selectedSectionId": [value: string];
  "update:content": [value: string];
  "update:description": [value: string];
  "update:dueDate": [value: string];
  "update:dueTime": [value: string];
  timeValidity: [valid: boolean];
}>();

const dateAnchor = ref<HTMLElement | null>(null);
const dateOpen = ref(false);
const timeValid = ref(true);

function onTimeValidity(valid: boolean) {
  timeValid.value = valid;
  emit("timeValidity", valid);
}

function closeDatePicker() {
  dateOpen.value = false;
  timeValid.value = true;
  emit("timeValidity", true);
}

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    dateOpen.value = false;
    timeValid.value = true;
  }
});

function handleDateEscape(e: KeyboardEvent) {
  if (e.key === "Escape" && props.open && dateOpen.value) {
    e.preventDefault();
    e.stopPropagation();
    dateOpen.value = false;
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleDateEscape, true);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleDateEscape, true);
});
</script>

<style scoped>
.ttm-overlay {
  position: fixed;
  inset: 0;
  z-index: 99999;
  background: transparent !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  pointer-events: none;
}

.ttm-window {
  position: fixed;
  pointer-events: auto;
  width: 448px;
  max-width: calc(100vw - 24px);
  max-height: 86vh;
  display: flex;
  flex-direction: column;
  background: var(--panel);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: 0 20px 54px rgba(15, 23, 42, 0.22), 0 4px 14px rgba(15, 23, 42, 0.08);
  overflow: hidden;
}

.ttm-window.is-dragging {
  user-select: none;
}

.ttm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  cursor: grab;
  user-select: none;
  flex-shrink: 0;
}

.ttm-header:active {
  cursor: grabbing;
}

.ttm-header-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.ttm-header-title small {
  color: var(--muted);
  font-size: 11.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ttm-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--brand-accent, #0284c7);
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.12));
  border: 1px solid color-mix(in srgb, var(--brand-accent, #0284c7) 26%, transparent);
  white-space: nowrap;
}

.ttm-badge.is-bili {
  color: #fb7299;
  background: rgba(251, 114, 153, 0.12);
  border-color: rgba(251, 114, 153, 0.28);
}

.ttm-close-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--muted);
  cursor: pointer;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}

.ttm-close-btn:hover:not(:disabled) {
  background: var(--surface-hover);
  color: var(--heading);
}

.ttm-close-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ttm-body {
  padding: 14px 16px 16px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ttm-destination-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.ttm-selector-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.ttm-selector-title {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted);
}

.ttm-feedback {
  margin: 0;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.26);
  color: #dc2626;
  font-size: 12px;
  line-height: 1.45;
}

.ttm-form fieldset {
  margin: 0;
  padding: 0;
  border: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ttm-form label {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 12px;
  font-weight: 600;
  color: var(--heading);
}

.ttm-form textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font: 13px/1.45 inherit;
  resize: vertical;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.ttm-form textarea:focus {
  outline: none;
  border-color: var(--brand-accent, #0284c7);
  box-shadow: 0 0 0 2px var(--brand-accent-soft, rgba(2, 132, 199, 0.16));
}

.ttm-date-button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  width: fit-content;
  min-height: 32px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}

.ttm-date-button:hover:not(:disabled) {
  border-color: var(--brand-accent, #0284c7);
  background: var(--surface-hover);
}

.ttm-local-note {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--muted);
}

.ttm-submit-btn {
  margin-top: 2px;
  height: 36px;
  padding: 0 16px;
  border: 0;
  border-radius: 9px;
  background: var(--brand-accent, #0284c7);
  color: #ffffff;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
  transition: background 0.15s, opacity 0.15s;
}

.ttm-submit-btn:hover:not(:disabled) {
  background: var(--brand-accent-hover, #0369a1);
}

.ttm-submit-btn:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}
</style>
