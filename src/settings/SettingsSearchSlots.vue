<template>
  <div class="settings-subgroup">
    <div class="settings-subgroup-title">
      <span>搜索栏位与引擎管理</span>
    </div>
    <p class="hint" style="margin: 0 0 10px;">
      管理主搜索框可切换的搜索栏位。点击搜索框左侧图标可循环切换，支持自定义添加任意网站搜索直达（低代码免开发）。
    </p>

    <div class="search-slots-list">
      <div
        v-for="(slot, idx) in searchSlots"
        :key="slot.id"
        class="search-slot-row"
        :class="{ disabled: !slot.enabled }"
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
            @click="deleteSearchSlot(slot.id)"
          ><AppIcon name="close" :size="12" /></button>

          <label class="slot-switch-label" :title="slot.enabled ? '已启用，点击禁用' : '已禁用，点击启用'">
            <input
              type="checkbox"
              v-model="slot.enabled"
              @change="handleToggleSlot(slot.id)"
            />
            <i class="switch"></i>
          </label>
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
        @click="handleResetSlots"
      >
        恢复默认栏位
      </button>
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
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { appDialog } from "../core/app-dialog.store";
import { AppIcon } from "../sdk/ui";
import {
  searchSlots,
  SEARCH_SLOT_TEMPLATES,
  addSearchSlot,
  deleteSearchSlot,
  moveSearchSlot,
  resetSearchSlotsToDefault,
  persistSlots,
} from "../search/search-slots.store";
import { useSettingsSession } from "./settings-session";

const { notify } = useSettingsSession();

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
    notify("请填写栏位名称和搜索 URL 模板", true);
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
  notify(`已成功添加「${name}」搜索栏位`);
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

function handleToggleSlot(id: string) {
  const slot = searchSlots.value.find((s) => s.id === id);
  if (!slot) return;
  const enabledCount = searchSlots.value.filter((s) => s.enabled).length;
  if (!slot.enabled && enabledCount === 0) {
    slot.enabled = true;
    notify("至少需要保留一个启用的搜索栏位", true);
    return;
  }
  persistSlots();
}

async function handleResetSlots() {
  const confirmed = await appDialog.confirm({
    title: "恢复默认搜索栏位",
    message: "确定要恢复默认搜索栏位配置吗？自定义添加的栏位将被清空。",
    confirmText: "恢复默认",
    cancelText: "取消",
    danger: true,
  });
  if (confirmed) {
    resetSearchSlotsToDefault();
    notify("已恢复默认搜索栏位");
  }
}
</script>
