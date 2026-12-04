<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { AppWindowFrame } from "../sdk/ui";
import LauncherFavicon from "../launchers/LauncherFavicon.vue";
import { cleanBookmarkIcon } from "./icon-storage";
import { cleanBookmarkTitle, cleanBookmarkUrl } from "./board-actions";
import {
  deriveTitleFromUrl,
  extractHtmlTitle,
  normalizeLauncherUrl,
} from "./launcher-manager";
import type { BookmarkBoardLink } from "./board-data";

declare const chrome: any;

export interface DawnCategoryOption {
  id: string;
  title: string;
  label: string;
  depth: number;
}

export interface DawnItemSavePayload {
  mode: "add" | "edit";
  link?: BookmarkBoardLink;
  title: string;
  url: string;
  targetCategoryId: string;
  customIconAction: "keep" | "set" | "clear";
  customIconValue: string;
}

const props = defineProps<{
  open: boolean;
  mode: "add" | "edit";
  link?: BookmarkBoardLink | null;
  defaultCategoryId: string;
  prefillUrl?: string;
  prefillTitle?: string;
  categories: DawnCategoryOption[];
  saving: boolean;
}>();

const emit = defineEmits<{
  close: [];
  submit: [payload: DawnItemSavePayload];
}>();

const titleInput = ref("");
const urlInput = ref("");
const targetCategoryId = ref("");
const customIconDraft = ref("");
const customIconAction = ref<"keep" | "set" | "clear">("keep");
const showIconUrlBox = ref(false);
const iconUrlInput = ref("");
const showTabsPicker = ref(false);
const loadingTabs = ref(false);
const openTabs = ref<Array<{ id: number; title: string; url: string }>>([]);
const fetchingInfo = ref(false);
const formError = ref("");
const hintText = ref("");

const urlInputRef = ref<HTMLInputElement | null>(null);
const titleInputRef = ref<HTMLInputElement | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);

const selectedCategoryName = computed(() => {
  const found = props.categories.find((c) => c.id === targetCategoryId.value);
  return found?.title || "未选择";
});

const previewLink = computed(() => {
  let validUrl = "https://example.com";
  try {
    if (urlInput.value.trim()) validUrl = normalizeLauncherUrl(urlInput.value);
    else if (props.link?.url) validUrl = props.link.url;
  } catch {}
  return {
    title: titleInput.value.trim() || props.link?.title || "网站",
    url: validUrl,
    customIcon:
      customIconAction.value === "clear"
        ? undefined
        : customIconAction.value === "set"
          ? customIconDraft.value
          : props.link?.customIcon,
  };
});

function initForm() {
  formError.value = "";
  hintText.value = "";
  showIconUrlBox.value = false;
  showTabsPicker.value = false;
  iconUrlInput.value = "";

  if (props.mode === "edit" && props.link) {
    titleInput.value = props.link.title;
    urlInput.value = props.link.url;
    targetCategoryId.value = props.link.parentId;
    customIconDraft.value = props.link.customIcon || "";
    customIconAction.value = "keep";
    void nextTick(() => titleInputRef.value?.focus());
  } else {
    urlInput.value = props.prefillUrl || "";
    titleInput.value = props.prefillTitle || "";
    targetCategoryId.value = props.defaultCategoryId || props.categories[0]?.id || "";
    customIconDraft.value = "";
    customIconAction.value = "keep";
    void nextTick(() => urlInputRef.value?.focus());
  }
}

watch(
  () => [props.open, props.mode, props.link?.id, props.defaultCategoryId, props.prefillUrl],
  ([isOpen]) => {
    if (isOpen) initForm();
  },
  { immediate: true }
);

function triggerFileUpload() {
  fileInputRef.value?.click();
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  if (file.size > 1.4 * 1024 * 1024) {
    formError.value = "图片文件过大，请选择小于 1.4MB 的图标。";
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const value = cleanBookmarkIcon(String(reader.result || ""));
      customIconDraft.value = value;
      customIconAction.value = "set";
      formError.value = "";
      hintText.value = "已加载自定义图标，点击确定后保存。";
    } catch (err) {
      formError.value = err instanceof Error ? err.message : "图标格式不受支持。";
    }
  };
  reader.readAsDataURL(file);
}

function applyIconUrl() {
  try {
    const value = cleanBookmarkIcon(iconUrlInput.value.trim());
    customIconDraft.value = value;
    customIconAction.value = "set";
    showIconUrlBox.value = false;
    formError.value = "";
    hintText.value = "已设置自定义图标地址。";
  } catch (err) {
    formError.value = err instanceof Error ? err.message : "图标链接格式不正确。";
  }
}

function resetCustomIcon() {
  customIconDraft.value = "";
  customIconAction.value = "clear";
  showIconUrlBox.value = false;
  formError.value = "";
  hintText.value = "已恢复使用网站默认图标。";
}

async function toggleOpenTabs() {
  showTabsPicker.value = !showTabsPicker.value;
  if (!showTabsPicker.value) return;
  loadingTabs.value = true;
  try {
    if (typeof chrome !== "undefined" && chrome.tabs?.query) {
      const tabs: any[] = await chrome.tabs.query({ currentWindow: true });
      openTabs.value = tabs
        .filter((t) => typeof t?.url === "string" && /^https?:\/\//i.test(t.url))
        .map((t) => ({
          id: Number(t.id),
          title: (t.title || deriveTitleFromUrl(t.url)).trim(),
          url: t.url,
        }));
    } else {
      openTabs.value = [];
    }
  } catch {
    openTabs.value = [];
  } finally {
    loadingTabs.value = false;
  }
}

function pickTab(tab: { title: string; url: string }) {
  urlInput.value = tab.url;
  titleInput.value = tab.title.slice(0, 100);
  showTabsPicker.value = false;
  formError.value = "";
  hintText.value = "已从打开的标签页填入网站名称与网址。";
}

async function fetchWebsiteInfo() {
  formError.value = "";
  hintText.value = "";
  let normalized: string;
  try {
    normalized = normalizeLauncherUrl(urlInput.value);
    urlInput.value = normalized;
  } catch (err) {
    formError.value = err instanceof Error ? err.message : "请先填写有效的网址。";
    return;
  }

  fetchingInfo.value = true;
  try {
    if (typeof chrome !== "undefined" && chrome.tabs?.query) {
      try {
        const tabs: any[] = await chrome.tabs.query({});
        const trimmedTarget = normalized.replace(/\/$/, "");
        const matched = tabs.find(
          (t) =>
            typeof t?.url === "string" &&
            (t.url === normalized || t.url.replace(/\/$/, "") === trimmedTarget)
        );
        if (matched?.title?.trim()) {
          titleInput.value = matched.title.trim().slice(0, 100);
          hintText.value = "已从打开的标签页自动获取网站名称。";
          return;
        }
      } catch {}
    }

    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3500);
      const resp = await fetch(normalized, { signal: ctrl.signal, mode: "cors" });
      clearTimeout(timer);
      if (resp.ok) {
        const extracted = extractHtmlTitle(await resp.text());
        if (extracted) {
          titleInput.value = extracted;
          hintText.value = "已自动获取网页标题。";
          return;
        }
      }
    } catch {}

    titleInput.value = deriveTitleFromUrl(normalized);
    hintText.value = "已根据网址自动填充名称，可自行修改。";
  } finally {
    fetchingInfo.value = false;
  }
}

function handleSubmit() {
  formError.value = "";
  let normalizedUrl: string;
  try {
    normalizedUrl = cleanBookmarkUrl(normalizeLauncherUrl(urlInput.value));
  } catch (err) {
    formError.value = err instanceof Error ? err.message : "请填写有效的 HTTP(S) 网址。";
    return;
  }

  let cleanTitle: string;
  try {
    cleanTitle = cleanBookmarkTitle(titleInput.value.trim() || deriveTitleFromUrl(normalizedUrl));
  } catch (err) {
    formError.value = err instanceof Error ? err.message : "网站名称无效。";
    return;
  }

  if (!targetCategoryId.value) {
    formError.value = "请选择所属分类。";
    return;
  }

  emit("submit", {
    mode: props.mode,
    link: props.link || undefined,
    title: cleanTitle,
    url: normalizedUrl,
    targetCategoryId: targetCategoryId.value,
    customIconAction: customIconAction.value,
    customIconValue: customIconDraft.value,
  });
}

function onKeydown(event: KeyboardEvent) {
  if (!props.open) return;
  if (event.isComposing || event.keyCode === 229) return;
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    emit("close");
  }
}

onMounted(() => window.addEventListener("keydown", onKeydown, true));
onUnmounted(() => window.removeEventListener("keydown", onKeydown, true));
</script>

<template>
  <Teleport to="body">
    <AppWindowFrame
      v-if="open"
      id="dawn-item-editor-window"
      window-id="dawn-item-editor"
      :title="mode === 'edit' ? '编辑项目' : '添加项目'"
      :visible="open"
      :default-width="540"
      :default-height="465"
      :min-width="400"
      :min-height="360"
      :resizable="false"
      :show-minimize="false"
      :show-maximize="false"
      custom-class="lw-dawn-item-dialog"
      @close="emit('close')"
    >
      <template #title>
        <div class="di-head-title">
          <span class="di-head-badge" aria-hidden="true">{{ mode === "edit" ? "✎" : "+" }}</span>
          <span class="di-head-text">{{ mode === "edit" ? "编辑项目" : "添加项目" }}</span>
          <span class="di-category-chip">分类：{{ selectedCategoryName }}</span>
        </div>
      </template>

      <form class="di-form" @submit.prevent="handleSubmit" @contextmenu.stop>
        <!-- 图标预览 + 名称 -->
        <div class="di-top-row">
          <div class="di-icon-preview" title="网站图标预览">
            <img
              v-if="previewLink.customIcon"
              :src="previewLink.customIcon"
              alt=""
              class="di-custom-img"
            />
            <LauncherFavicon v-else :link="previewLink" />
          </div>

          <div class="di-name-col">
            <label class="di-label" for="di-name-input">名称</label>
            <div class="di-input-wrap">
              <input
                id="di-name-input"
                ref="titleInputRef"
                v-model="titleInput"
                type="text"
                class="di-input"
                maxlength="100"
                placeholder="输入网站名称（留空则自动根据网址填充）"
                :disabled="saving"
              />
              <button
                v-if="titleInput"
                type="button"
                class="di-clear-btn"
                title="清空名称"
                aria-label="清空名称"
                @click="titleInput = ''"
              >
                ×
              </button>
            </div>
          </div>
        </div>

        <!-- 图标操作行（仿 Dawn Launcher 4 个方形按钮） -->
        <div class="di-section">
          <span class="di-label">图标</span>
          <div class="di-icon-btn-row">
            <button
              type="button"
              class="di-square-btn"
              title="从本地上传图片作为图标"
              :disabled="saving"
              @click="triggerFileUpload"
            >
              ↑
            </button>
            <button
              type="button"
              class="di-square-btn"
              :class="{ active: showIconUrlBox }"
              title="填入网络图片链接作为图标"
              :disabled="saving"
              @click="showIconUrlBox = !showIconUrlBox"
            >
              🔗
            </button>
            <button
              type="button"
              class="di-square-btn"
              title="自动获取网站名称与信息"
              :disabled="saving || fetchingInfo || !urlInput.trim()"
              @click="fetchWebsiteInfo"
            >
              ✨
            </button>
            <button
              type="button"
              class="di-square-btn"
              title="恢复默认网站图标"
              :disabled="saving"
              @click="resetCustomIcon"
            >
              ↺
            </button>
            <input
              ref="fileInputRef"
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
              hidden
              @change="onFileChange"
            />
          </div>

          <div v-if="showIconUrlBox" class="di-inline-subbox">
            <input
              v-model="iconUrlInput"
              type="text"
              class="di-input"
              placeholder="粘贴图标图片链接（https://...）"
              @keydown.enter.prevent="applyIconUrl"
            />
            <button type="button" class="di-pill-btn" @click="applyIconUrl">应用</button>
          </div>
        </div>

        <!-- 网址路径（对应 Dawn 的「路径」区块） -->
        <div class="di-section">
          <label class="di-label" for="di-url-input">网址</label>
          <div class="di-input-wrap">
            <input
              id="di-url-input"
              ref="urlInputRef"
              v-model="urlInput"
              type="text"
              class="di-input"
              placeholder="https://example.com 或直接输入域名如 github.com"
              :disabled="saving"
            />
            <button
              v-if="urlInput"
              type="button"
              class="di-clear-btn"
              title="清空网址"
              aria-label="清空网址"
              @click="urlInput = ''"
            >
              ×
            </button>
          </div>

          <div class="di-url-actions">
            <button
              type="button"
              class="di-pill-btn"
              :disabled="saving || loadingTabs"
              @click="toggleOpenTabs"
            >
              📂 {{ showTabsPicker ? "收起标签页" : "从已打开标签页选择" }}
            </button>
            <button
              type="button"
              class="di-pill-btn"
              :disabled="saving || fetchingInfo || !urlInput.trim()"
              @click="fetchWebsiteInfo"
            >
              ✨ {{ fetchingInfo ? "正在获取…" : "获取网页标题" }}
            </button>
          </div>

          <div v-if="showTabsPicker" class="di-tabs-box">
            <span v-if="loadingTabs" class="di-hint">正在读取当前窗口标签页…</span>
            <span v-else-if="!openTabs.length" class="di-hint">当前窗口暂无可选 HTTP(S) 标签页</span>
            <div v-else class="di-tabs-list">
              <button
                v-for="tab in openTabs"
                :key="tab.id"
                type="button"
                class="di-tab-item"
                :title="`${tab.title}\n${tab.url}`"
                @click="pickTab(tab)"
              >
                <span class="di-tab-title">{{ tab.title }}</span>
                <span class="di-tab-url">{{ tab.url }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 所属分类 -->
        <div class="di-section">
          <label class="di-label" for="di-cat-select">所属分类</label>
          <select id="di-cat-select" v-model="targetCategoryId" class="di-select" :disabled="saving">
            <option v-for="opt in categories" :key="opt.id" :value="opt.id">
              {{ opt.label }}
            </option>
          </select>
        </div>

        <p v-if="formError" class="di-error" role="alert">{{ formError }}</p>
        <p v-else-if="hintText" class="di-hint">{{ hintText }}</p>

        <footer class="di-footer">
          <button type="button" class="di-btn" :disabled="saving" @click="emit('close')">
            取消
          </button>
          <button type="submit" class="di-btn primary" :disabled="saving">
            {{ saving ? "保存中…" : "确定" }}
          </button>
        </footer>
      </form>
    </AppWindowFrame>
  </Teleport>
</template>

<style scoped>
:global(.lw-dawn-item-dialog.lw-window-frame),
:global(.lw-dawn-item-dialog.lw-window-frame.is-active),
:global(.lw-dawn-item-dialog.lw-window-frame.workspace-focused) {
  border-color: var(--border) !important;
  box-shadow: 0 16px 42px rgba(0, 0, 0, 0.16), 0 0 0 1px var(--border) !important;
}

.di-head-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.di-head-badge {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--surface);
  border: 1px solid var(--border);
  display: grid;
  place-items: center;
  font-size: 12px;
  color: var(--heading);
  flex: none;
}
.di-head-text {
  font-size: 14px;
  font-weight: 700;
  color: var(--heading);
}
.di-category-chip {
  font-size: 11px;
  color: var(--muted);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 2px 8px;
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.di-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 18px 14px;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  background: var(--panel);
  color: var(--text);
}

.di-top-row {
  display: flex;
  align-items: flex-end;
  gap: 12px;
}
.di-icon-preview {
  width: 52px;
  height: 52px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface);
  display: grid;
  place-items: center;
  overflow: hidden;
  flex: none;
}
.di-custom-img,
.di-icon-preview :deep(img),
.di-icon-preview :deep(.launcher-favicon-fallback) {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.di-name-col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.di-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.di-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--heading);
}

.di-input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}
.di-input,
.di-select {
  width: 100%;
  box-sizing: border-box;
  height: 34px;
  padding: 0 28px 0 10px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 12.5px;
  outline: none;
  transition: border-color 0.15s ease;
}
.di-select {
  padding-right: 10px;
}
.di-input:focus,
.di-select:focus {
  border-color: var(--primary, #0284c7);
}
.di-clear-btn {
  position: absolute;
  right: 6px;
  width: 18px;
  height: 18px;
  border: 0;
  border-radius: 50%;
  background: color-mix(in srgb, var(--muted) 22%, transparent);
  color: var(--text);
  font-size: 12px;
  line-height: 1;
  display: grid;
  place-items: center;
  cursor: pointer;
}
.di-clear-btn:hover {
  background: color-mix(in srgb, var(--muted) 38%, transparent);
}

.di-icon-btn-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.di-square-btn {
  width: 34px;
  height: 30px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.di-square-btn:hover:not(:disabled),
.di-square-btn.active {
  border-color: var(--primary, #0284c7);
  color: var(--primary, #0284c7);
}
.di-square-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.di-inline-subbox {
  display: flex;
  gap: 6px;
  align-items: center;
  margin-top: 2px;
}

.di-url-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.di-pill-btn {
  height: 28px;
  padding: 0 11px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 11.5px;
  cursor: pointer;
}
.di-pill-btn:hover:not(:disabled) {
  border-color: var(--primary, #0284c7);
  color: var(--heading);
}
.di-pill-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.di-tabs-box {
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  padding: 6px;
  max-height: 118px;
  overflow-y: auto;
}
.di-tabs-list {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.di-tab-item {
  border: 0;
  border-radius: 6px;
  padding: 5px 8px;
  background: transparent;
  color: var(--text);
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.di-tab-item:hover {
  background: color-mix(in srgb, var(--primary, #0284c7) 10%, var(--panel));
}
.di-tab-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.di-tab-url {
  font-size: 10.5px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.di-error {
  margin: 0;
  font-size: 12px;
  color: #ef4444;
}
.di-hint {
  margin: 0;
  font-size: 11.5px;
  color: var(--muted);
}

.di-footer {
  margin-top: auto;
  padding-top: 6px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.di-btn {
  min-width: 78px;
  height: 32px;
  padding: 0 16px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 12.5px;
  cursor: pointer;
}
.di-btn:hover:not(:disabled) {
  border-color: var(--primary, #0284c7);
}
.di-btn.primary {
  background: color-mix(in srgb, var(--primary, #0284c7) 16%, var(--surface));
  border-color: color-mix(in srgb, var(--primary, #0284c7) 45%, var(--border));
  color: var(--heading);
  font-weight: 600;
}
.di-btn.primary:hover:not(:disabled) {
  background: var(--primary, #0284c7);
  border-color: var(--primary, #0284c7);
  color: #ffffff;
}
</style>
