<template>
  <details class="search-slots-settings ws-section">
    <summary>搜索引擎与栏位</summary>
    <p class="search-slots-hint">管理主搜索栏的引擎、顺序和自定义搜索网址。</p>
    <p v-if="feedback" class="search-slots-hint" role="status">{{ feedback }}</p>

    <div class="search-slots-list">
      <div
        v-for="(slot, idx) in searchSlots"
        :key="slot.id"
        class="search-slot-row"
        :class="{ disabled: !isSearchSlotEnabled(slot) }"
      >
        <div class="search-slot-order">
          <button
            type="button"
            class="btn-slot-move"
            :disabled="idx === 0"
            title="上移"
            @click="moveSearchSlot(slot.id, 'up')"
          >▲</button>
          <button
            type="button"
            class="btn-slot-move"
            :disabled="idx === searchSlots.length - 1"
            title="下移"
            @click="moveSearchSlot(slot.id, 'down')"
          >▼</button>
        </div>

        <div
          class="search-slot-badge-preview"
          :style="{ borderColor: slot.themeColor, color: slot.themeColor, backgroundColor: `color-mix(in srgb, ${slot.themeColor} 12%, transparent)` }"
        >
          <img v-if="slot.iconType === 'svg'" :src="slot.iconValue" alt="" style="width:16px;height:16px;" />
          <span v-else>{{ slot.iconValue || '⌕' }}</span>
        </div>

        <div class="search-slot-info">
          <div class="search-slot-title-row">
            <strong class="search-slot-name">{{ slot.name }}</strong>
            <span v-if="slot.isBuiltin" class="search-slot-tag builtin">默认内置</span>
            <span v-else class="search-slot-tag custom">自定义</span>
          </div>
          <small class="search-slot-url" :title="slot.searchUrl">{{ slot.placeholder || slot.searchUrl }}</small>
        </div>

        <div class="search-slot-actions">
          <button
            v-if="!slot.isBuiltin"
            type="button"
            class="btn-slot-del"
            title="删除此自定义栏位"
            @click="handleDeleteSlot(slot.id)"
          ><AppIcon name="close" :size="12" /></button>

          <AppSwitch
            :model-value="isSearchSlotEnabled(slot)"
            :aria-label="slot.name"
            size="sm"
            @update:model-value="handleToggleSlot(slot.id, $event)"
          />
        </div>
      </div>
    </div>

    <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 10px; gap: 8px;">
      <button
        type="button"
        class="btn-secondary"
        style="display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; font-size: 12px;"
        @click="showAddSlotForm = !showAddSlotForm"
      >
        <span>{{ showAddSlotForm ? "▲ 收起面板" : "+ 添加自定义搜索栏位" }}</span>
      </button>
      <button
        type="button"
        class="btn-ghost-small"
        style="font-size: 11px; opacity: 0.75;"
        title="重置所有搜索栏位为初始状态"
        @click="confirmReset = true"
      >
        恢复默认栏位
      </button>
    </div>

    <div v-if="confirmReset" class="slot-reset-confirm" role="group" aria-label="确认恢复默认栏位">
      <span>恢复默认会清除自定义栏位。</span>
      <button type="button" class="btn-secondary" @click="confirmReset = false">取消</button>
      <button type="button" class="btn-secondary" @click="handleResetSlots">恢复</button>
    </div>

    <div v-if="showAddSlotForm" class="search-slot-add-drawer">
      <div class="drawer-header">
        <strong>✨ 快速添加自定义搜索栏位</strong>
        <small>支持一键套用常用平台，或填入包含 {query} 的搜索网址</small>
      </div>

      <div class="template-chips-section">
        <span class="chips-label">一键套用预设：</span>
        <div class="template-chips">
          <button
            v-for="tmpl in SEARCH_SLOT_TEMPLATES"
            :key="tmpl.name"
            type="button"
            class="template-chip-btn"
            @click="applySlotTemplate(tmpl)"
          >
            <span>{{ tmpl.iconValue }}</span>
            <span>{{ tmpl.name }}</span>
          </button>
        </div>
      </div>

      <div class="slot-form-grid">
        <div class="slot-form-field">
          <label>栏位名称 <em>NAME</em></label>
          <input
            v-model="newSlotForm.name"
            type="text"
            placeholder="如：YouTube、小红书"
          />
        </div>

        <div class="slot-form-field">
          <label>图标 (Emoji) <em>ICON</em></label>
          <div style="display:flex;gap:6px;align-items:center;">
            <input
              v-model="newSlotForm.iconValue"
              type="text"
              placeholder="🎬"
              style="width: 50px; text-align: center; font-size: 15px;"
            />
            <div class="quick-emojis">
              <span
                v-for="emo in ['🎬', '📕', '💡', '🤖', '🔍', '🎓', '🛍️', '🎧', '💻', '📰']"
                :key="emo"
                class="quick-emo-item"
                @click="newSlotForm.iconValue = emo"
              >{{ emo }}</span>
            </div>
          </div>
        </div>

        <div class="slot-form-field full-width">
          <label>主题颜色 <em>THEME COLOR</em></label>
          <div style="display:flex;align-items:center;gap:8px;">
            <input
              v-model="newSlotForm.themeColor"
              type="color"
              style="width: 32px; height: 28px; padding: 0; border: 1px solid var(--border); border-radius: 6px; cursor: pointer; background: transparent;"
            />
            <div class="quick-color-palette">
              <span
                v-for="color in ['#38bdf8', '#f43f5e', '#ff2442', '#10b981', '#0084ff', '#8b5cf6', '#f59e0b', '#06b6d4']"
                :key="color"
                class="palette-dot"
                :style="{ backgroundColor: color }"
                :class="{ active: newSlotForm.themeColor === color }"
                @click="newSlotForm.themeColor = color"
              ></span>
            </div>
          </div>
        </div>

        <div class="slot-form-field full-width">
          <label>搜索直达 URL 模板 <em>SEARCH URL ({query})</em></label>
          <input
            v-model="newSlotForm.searchUrl"
            type="text"
            placeholder="如：https://www.youtube.com/results?search_query={query}"
          />
          <p class="field-hint">请使用 <code>{query}</code> 作为你的搜索词占位符，回车将自动拼接并打开。</p>
        </div>

        <div class="slot-form-field full-width">
          <label>占位提示文字 (选填) <em>PLACEHOLDER</em></label>
          <input
            v-model="newSlotForm.placeholder"
            type="text"
            placeholder="如：搜索 YouTube 精彩视频与博主…"
          />
        </div>
      </div>

      <div class="slot-form-actions">
        <button type="button" class="btn-secondary" @click="showAddSlotForm = false">取消</button>
        <button type="button" class="btn-save-green" @click="handleAddSlotSubmit">确认添加</button>
      </div>
    </div>
  </details>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { AppIcon, AppSwitch } from "../sdk/ui";
import {
  searchSlots,
  SEARCH_SLOT_TEMPLATES,
  addSearchSlot,
  deleteSearchSlot,
  moveSearchSlot,
  resetSearchSlotsToDefault,
  persistSlots,
  isSearchSlotEnabled, setSearchSlotEnabled,
} from "../search/search-slots.store";
const feedback = ref("");
const confirmReset = ref(false);

const showAddSlotForm = ref(false);
const newSlotForm = ref<{
  name: string;
  iconType: "text" | "svg" | "url";
  iconValue: string;
  themeColor: string;
  searchUrl: string;
  placeholder: string;
}>({
  name: "",
  iconType: "text",
  iconValue: "🎬",
  themeColor: "#38bdf8",
  searchUrl: "",
  placeholder: "",
});

function applySlotTemplate(tmpl: typeof SEARCH_SLOT_TEMPLATES[0]) {
  newSlotForm.value = {
    name: tmpl.name,
    iconType: tmpl.iconType,
    iconValue: tmpl.iconValue,
    themeColor: tmpl.themeColor,
    searchUrl: tmpl.searchUrl,
    placeholder: tmpl.placeholder,
  };
  showAddSlotForm.value = true;
}

function handleAddSlotSubmit() {
  const name = newSlotForm.value.name.trim();
  const url = newSlotForm.value.searchUrl.trim();
  if (!name || !url) {
    feedback.value = "请填写栏位名称和搜索 URL 模板";
    return;
  }
  addSearchSlot({
    name,
    placeholder: newSlotForm.value.placeholder.trim() || `在 ${name} 中搜索…`,
    iconType: newSlotForm.value.iconType,
    iconValue: newSlotForm.value.iconValue.trim() || "🔍",
    themeColor: newSlotForm.value.themeColor || "#38bdf8",
    searchUrl: url,
  });
  feedback.value = `已添加「${name}」搜索栏位`;
  showAddSlotForm.value = false;
  newSlotForm.value = {
    name: "",
    iconType: "text",
    iconValue: "🎬",
    themeColor: "#38bdf8",
    searchUrl: "",
    placeholder: "",
  };
}

function canRemoveEnabledSlot(id: string): boolean {
  const slot = searchSlots.value.find(item => item.id === id);
  if (slot && isSearchSlotEnabled(slot) && !searchSlots.value.some(item => item.id !== id && isSearchSlotEnabled(item))) {
    feedback.value = "至少保留一个启用的搜索栏位";
    return false;
  }
  feedback.value = "";
  return true;
}

function handleToggleSlot(id: string, enabled: boolean) {
  const slot = searchSlots.value.find(item => item.id === id);
  if (!slot || (!enabled && !canRemoveEnabledSlot(id))) return;
  setSearchSlotEnabled(id, enabled);
  feedback.value = "";
}

function handleDeleteSlot(id: string) {
  if (canRemoveEnabledSlot(id)) deleteSearchSlot(id);
}

function handleResetSlots() {
  resetSearchSlotsToDefault();
  confirmReset.value = false;
  feedback.value = "已恢复默认栏位";
}
</script>

<style scoped>


.search-slots-settings summary {
  color: var(--heading);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.search-slots-hint,
.slot-reset-confirm {
  color: var(--muted);
  font-size: 12px;
}

.slot-reset-confirm {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
}

.btn-secondary,
.btn-save-green {
  padding: 5px 8px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--panel);
  color: var(--text);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.btn-save-green {
  background: var(--brand-accent);
  border-color: var(--brand-accent);
  color: white;
}

/* 搜索栏位与引擎管理 */
.search-slots-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 6px;
}

.search-slot-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  transition: all 0.16s ease;
}

.search-slot-row:hover {
  background: var(--surface-hover, var(--surface));
  border-color: var(--border-strong, var(--border));
}

.search-slot-row.disabled {
  opacity: 0.55;
}

.search-slot-order {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.btn-slot-move {
  width: 18px;
  height: 14px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--border);
  border-radius: 3px;
  background: var(--panel);
  color: var(--muted);
  font-size: 8px;
  cursor: pointer;
  line-height: 1;
  transition: all 0.12s;
}

.btn-slot-move:hover:not(:disabled) {
  border-color: var(--brand-accent);
  color: var(--brand-accent);
  background: rgba(56, 189, 248, 0.1);
}

.btn-slot-move:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.search-slot-badge-preview {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1.5px solid;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
}

.search-slot-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.search-slot-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.search-slot-name {
  font-size: 13px;
  font-weight: 650;
  color: var(--heading);
}

.search-slot-tag {
  font-size: 9.5px;
  padding: 1px 5px;
  border-radius: 4px;
  font-weight: 600;
  line-height: 1.2;
}

.search-slot-tag.builtin {
  background: rgba(56, 189, 248, 0.12);
  color: var(--brand-accent);
  border: 1px solid rgba(56, 189, 248, 0.25);
}

.search-slot-tag.custom {
  background: rgba(16, 185, 129, 0.12);
  color: var(--tp-status-success-fg);
  border: 1px solid rgba(16, 185, 129, 0.25);
}

.search-slot-url {
  font-size: 11px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.search-slot-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.btn-slot-del {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.14s;
}

.btn-slot-del:hover {
  background: rgba(244, 63, 94, 0.12);
  border-color: var(--tp-status-rose);
  color: var(--tp-status-rose);
}

.search-slot-add-drawer {
  margin-top: 12px;
  padding: 14px 16px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: 12px;
  animation: slotDrawerSlide 0.15s ease-out;
}

@keyframes slotDrawerSlide {
  from { opacity: 0; transform: translateY(-6px); }
  to { opacity: 1; transform: translateY(0); }
}

.drawer-header {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.drawer-header strong {
  font-size: 13px;
  color: var(--heading);
}

.drawer-header small {
  font-size: 11px;
  color: var(--muted);
}

.template-chips-section {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.chips-label {
  font-size: 11px;
  color: var(--muted);
  font-weight: 600;
}

.template-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.template-chip-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  font-size: 11px;
  font-weight: 550;
  cursor: pointer;
  transition: all 0.12s;
}

.template-chip-btn:hover {
  border-color: var(--brand-accent);
  background: rgba(56, 189, 248, 0.08);
  color: var(--brand-accent);
  transform: translateY(-1px);
}

.slot-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.slot-form-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.slot-form-field.full-width {
  grid-column: 1 / -1;
}

.slot-form-field label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text);
  display: flex;
  align-items: center;
  gap: 4px;
}

.slot-form-field label em {
  font-style: normal;
  font-size: 9.5px;
  color: var(--muted);
}

.slot-form-field input[type="text"] {
  width: 100%;
  box-sizing: border-box;
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--panel);
  color: var(--text);
  font-size: 12px;
  outline: none;
  transition: border-color 0.14s;
}

.slot-form-field input[type="text"]:focus {
  border-color: var(--brand-accent);
}

.field-hint {
  margin: 3px 0 0;
  font-size: 10.5px;
  color: var(--muted);
}

.field-hint code {
  background: rgba(56, 189, 248, 0.12);
  color: var(--brand-accent);
  padding: 1px 4px;
  border-radius: 4px;
}

.quick-emojis {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.quick-emo-item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: transform 0.1s;
}

.quick-emo-item:hover {
  transform: scale(1.2);
  background: rgba(56, 189, 248, 0.15);
}

.quick-color-palette {
  display: flex;
  align-items: center;
  gap: 6px;
}

.palette-dot {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  cursor: pointer;
  border: 2px solid transparent;
  transition: all 0.12s;
}

.palette-dot:hover {
  transform: scale(1.15);
}

.palette-dot.active {
  border-color: var(--heading);
  transform: scale(1.15);
}

.slot-form-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}

.btn-ghost-small {
  border: 0;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: all 0.12s;
}

.btn-ghost-small:hover {
  color: var(--brand-accent);
  background: rgba(56, 189, 248, 0.08);
}

</style>
