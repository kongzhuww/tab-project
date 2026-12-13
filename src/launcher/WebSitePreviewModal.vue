<template>
  <AppModalShell
    ref="shellRef"
    :open="Boolean(state.isOpen && target)"
    window-id="web-site-preview"
    storage-key="webSitePreviewPositionV1"
    :aria-label="'网站预览 - ' + (target?.title || target?.url || '')"
    :default-width="defaultWidth"
    :default-height="defaultHeight"
    :default-left="defaultLeft"
    :default-top="48"
    :min-width="520"
    :min-height="380"
    :resizable="true"
    :radius="14"
    :z-index="10025"
    :close-on-esc="!editingNote"
    :no-body-padding="true"
    shell-class="web-preview-window"
    header-class="wp-header"
    close-title="关闭预览 (Esc)"
    @close="controller.close"
  >
    <template #header-left>
      <div v-if="target" class="wp-title-group">
        <img
          v-if="target.icon && !iconFailed"
          :src="target.icon"
          alt=""
          class="wp-favicon"
          @error="iconFailed = true"
        />
        <span v-else class="wp-favicon-fallback">🌐</span>
        <div class="wp-title-meta">
          <strong class="wp-title" :title="target.title || target.url">{{ target.title || hostname || target.url }}</strong>
          <span class="wp-badge">{{ target.category || (target.source === "bookmark" ? "书签" : "常用网站") }}</span>
        </div>
      </div>
    </template>

    <template #header-center>
      <div v-if="target" class="wp-address-bar no-drag">
        <span class="wp-lock-icon" aria-hidden="true">{{ isHttps ? "🔒" : "🔗" }}</span>
        <button
          type="button"
          class="wp-url-copy-btn"
          :title="copyTip || `点击复制链接：${target.url}`"
          @click="copyUrl"
        >
          {{ copyTip || target.url }}
        </button>
        <button
          type="button"
          class="wp-icon-btn"
          title="刷新预览"
          aria-label="刷新预览"
          @click="reloadPreview"
        ><AppIcon name="refresh" :size="13" /></button>
      </div>
    </template>

    <template #header-actions>
      <div class="wp-actions no-drag">
        <SegmentedTabs
          v-model="viewMode"
          :options="viewModeOptions"
          size="xs"
          aria-label="预览模式"
        />

        <SegmentedTabs
          v-if="viewMode === 'live'"
          v-model="viewportMode"
          :options="viewportModeOptions"
          size="xs"
          aria-label="视口宽度"
        />

        <AppButton
          variant="secondary"
          size="xs"
          :active="showDetails"
          title="展开或收起右侧站点详情"
          @click="showDetails = !showDetails"
        >ⓘ 详情</AppButton>

        <AppButton
          variant="primary"
          size="xs"
          title="在浏览器新标签页打开"
          @click="openInNewTab"
        >↗ 打开</AppButton>
      </div>
    </template>

    <template #default="{ isDragging, isResizing }">
      <!-- 主内容区：左侧预览舞台 + 右侧详情栏 -->
      <div v-if="target" class="wp-body">
        <div class="wp-stage" :class="{ 'is-mobile': viewMode === 'live' && viewportMode === 'mobile' }">
            <EmptyState
              v-if="!safeUrl"
              icon-name="link"
              title="无法预览此链接"
              description="仅支持预览 HTTP / HTTPS 协议的网站地址。"
            />

          <!-- 实时网页模式 -->
          <template v-else-if="viewMode === 'live'">
            <div v-if="frameLoading" class="wp-progress-bar" aria-hidden="true"><span></span></div>

            <div v-if="frameSlowHint || frameError" class="wp-notice-banner" role="status">
              <span>
                {{ frameError ? "该网站未能完成内嵌加载，可切换「站点名片」或直接在新标签页打开。" : "页面加载较慢或被站点脚本限制内嵌？可随时切到「站点名片」或新标签页查看。" }}
              </span>
              <div class="wp-notice-actions">
                <button type="button" @click="viewMode = 'card'">查看站点名片</button>
                <button type="button" @click="openInNewTab">新标签页打开 ↗</button>
              </div>
            </div>

            <div class="wp-frame-shell" :class="{ mobile: viewportMode === 'mobile' }">
              <iframe
                :key="`${safeUrl}#${frameKey}`"
                :src="safeUrl"
                class="wp-iframe"
                :style="{ pointerEvents: isDragging || isResizing ? 'none' : 'auto' }"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                referrerpolicy="no-referrer"
                @load="onFrameLoad"
                @error="onFrameError"
              />
            </div>
          </template>

          <!-- 站点名片模式（参考 Linkit 视觉名片） -->
          <template v-else>
            <div class="wp-card-stage">
              <article class="wp-site-card">
                <div class="wp-browser-chrome">
                  <span class="dot red"></span>
                  <span class="dot yellow"></span>
                  <span class="dot green"></span>
                  <span class="chrome-url">{{ hostname || safeUrl }}</span>
                </div>

                <div class="wp-card-hero" :class="{ 'has-image': Boolean(meta?.imageUrl && !coverFailed) }">
                  <img
                    v-if="meta?.imageUrl && !coverFailed"
                    :src="meta.imageUrl"
                    alt=""
                    class="wp-card-cover"
                    referrerpolicy="no-referrer"
                    @error="coverFailed = true"
                  />
                  <div v-else class="wp-card-gradient">
                    <img
                      v-if="target.icon && !iconFailed"
                      :src="target.icon"
                      alt=""
                      class="wp-card-hero-icon"
                      @error="iconFailed = true"
                    />
                    <span v-else class="wp-card-hero-globe">🌐</span>
                    <div class="wp-card-hero-title">{{ meta?.title || target.title || hostname }}</div>
                    <small>{{ hostname }}</small>
                  </div>
                </div>

                <div class="wp-card-content">
                  <div class="wp-card-meta-row">
                    <span v-if="meta?.siteName" class="wp-site-pill">{{ meta.siteName }}</span>
                    <span class="wp-site-host">{{ hostname }}</span>
                  </div>
                  <h3>{{ meta?.title || target.title || hostname }}</h3>
                  <p class="wp-card-desc">
                    {{ metaLoading ? "正在读取网站摘要与封面信息…" : (meta?.description || meta?.error || "该站点未提供公开摘要信息。") }}
                  </p>
                  <div class="wp-card-footer-btns">
                    <AppButton variant="secondary" size="sm" @click="viewMode = 'live'">🌐 尝试实时网页预览</AppButton>
                    <AppButton variant="primary" size="sm" @click="openInNewTab">↗ 在新标签页打开</AppButton>
                  </div>
                </div>
              </article>
            </div>
          </template>
        </div>

        <!-- 右侧站点详情面板 -->
        <aside v-if="showDetails" class="wp-sidebar">
          <div class="wp-side-section wp-side-head">
            <img
              v-if="target.icon && !iconFailed"
              :src="target.icon"
              alt=""
              class="wp-side-icon"
              @error="iconFailed = true"
            />
            <span v-else class="wp-side-icon-fallback">🌐</span>
            <div class="wp-side-head-text">
              <h4>{{ target.title || hostname || "未命名网站" }}</h4>
              <a :href="safeUrl || target.url" target="_blank" rel="noreferrer" class="wp-side-link">{{ target.url }}</a>
            </div>
          </div>

          <!-- 迷你网站卡片预览 -->
          <div class="wp-side-section">
            <div class="wp-side-label-row">
              <span>站点名片</span>
              <button type="button" class="wp-mini-link" :disabled="metaLoading" @click="controller.refreshMeta()">
                <AppIcon name="refresh" :size="11" :spin="metaLoading" />
                <span>{{ metaLoading ? "读取中…" : "更新" }}</span>
              </button>
            </div>
            <button type="button" class="wp-mini-browser" title="切换站点名片视图" @click="viewMode = viewMode === 'live' ? 'card' : 'live'">
              <div class="wp-browser-chrome compact">
                <span class="dot red"></span>
                <span class="dot yellow"></span>
                <span class="dot green"></span>
                <span class="chrome-url">{{ hostname }}</span>
              </div>
              <div class="wp-mini-preview-box">
                <img
                  v-if="meta?.imageUrl && !coverFailed"
                  :src="meta.imageUrl"
                  alt=""
                  referrerpolicy="no-referrer"
                  @error="coverFailed = true"
                />
                <div v-else class="wp-mini-placeholder">
                  <span>{{ meta?.title || target.title || hostname }}</span>
                </div>
              </div>
            </button>
          </div>

          <!-- 站点简介 -->
          <div class="wp-side-section">
            <div class="wp-side-label-row">
              <span>网站简介</span>
              <span v-if="meta?.siteName" class="wp-site-tag">{{ meta.siteName }}</span>
            </div>
            <p class="wp-side-desc">
              {{ metaLoading ? "正在读取页面元信息…" : (meta?.description || meta?.error || "暂无公开描述。") }}
            </p>
          </div>

          <!-- 个人备注（可直接编辑保存） -->
          <div class="wp-side-section">
            <div class="wp-side-label-row">
              <span>网站备注</span>
              <button
                v-if="canEditNote && !editingNote"
                type="button"
                class="wp-mini-link"
                @click="startEditNote"
              ><AppIcon name="edit" :size="11" /><span>编辑</span></button>
            </div>

            <div v-if="editingNote" class="wp-note-editor">
              <textarea
                v-model="noteDraft"
                rows="3"
                placeholder="输入网站备注…"
                :disabled="noteSaving"
                @keydown="onNoteKeydown"
              />
              <div class="wp-note-actions">
                <AppButton variant="secondary" size="xs" :disabled="noteSaving" @click="editingNote = false">取消</AppButton>
                <AppButton variant="primary" size="xs" :loading="noteSaving" @click="saveNote">
                  {{ noteSaving ? "保存中…" : "保存" }}
                </AppButton>
              </div>
              <p v-if="noteError" class="wp-note-error">{{ noteError }}</p>
            </div>
            <p v-else class="wp-side-note" :class="{ empty: !sharedNote }">
              {{ sharedNote || (canEditNote ? "暂无备注，点击右上角编辑添加" : "暂无备注") }}
            </p>
            <details v-if="legacyNote && legacyNote !== sharedNote" class="wp-legacy-note">
              <summary>旧版预览备注（已保留）</summary>
              <p class="wp-side-note">{{ legacyNote }}</p>
              <button type="button" class="wp-mini-link" :disabled="noteSaving" @click="appendLegacyNote">追加到当前备注草稿</button>
            </details>
          </div>

          <div class="wp-side-section wp-screenshot-section" tabindex="0" aria-label="网站截图，可粘贴图片" @paste="onScreenshotPaste">
            <div class="wp-side-label-row">
              <span>网站截图</span>
              <div class="wp-screenshot-actions">
                <button type="button" class="wp-mini-link" :disabled="screenshotSaving" @click="chooseScreenshot"><AppIcon name="upload" :size="11" /><span>{{ screenshotSaving ? '保存中…' : sharedImage ? '替换' : '添加' }}</span></button>
                <button v-if="sharedImage" type="button" class="wp-mini-link" :disabled="screenshotSaving" @click="removeScreenshot">移除</button>
              </div>
            </div>
            <input ref="screenshotInput" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp" hidden @change="onScreenshotSelected" />
            <button v-if="sharedImage" type="button" class="wp-screenshot-preview" title="查看截图原图" @click="openScreenshot">
              <img :src="sharedImage" :alt="`${target.title || hostname}的网站截图`" />
            </button>
            <button v-else type="button" class="wp-screenshot-empty" :disabled="screenshotSaving" @click="chooseScreenshot">选择截图，或在此区域粘贴图片</button>
            <p class="wp-screenshot-hint">与书籍和悬浮预览共用同一张截图。支持粘贴或上传，单张不超过 10 MB。</p>
            <p v-if="screenshotError" class="wp-note-error" role="status">{{ screenshotError }}</p>
          </div>

          <!-- 底部快捷操作 -->
          <div class="wp-side-footer">
            <AppButton variant="secondary" size="xs" @click="copyUrl"><AppIcon :name="copyTip ? 'check' : 'copy'" :size="12" /><span>{{ copyTip || "复制网址" }}</span></AppButton>
            <AppButton variant="secondary" size="xs" @click="openTaskModal"><AppIcon name="check" :size="12" /><span>创建任务</span></AppButton>
          </div>
        </aside>
      </div>
    </template>
  </AppModalShell>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from "vue";
import { AppButton, AppIcon, AppModalShell, EmptyState, SegmentedTabs, type SegmentedTabOption } from "../sdk/ui";
import { isImeComposing, onImeEnter } from "../core/ime-keyboard";
import { webSiteTaskController } from "./web-task-store";
import { getSiteAssets, getLegacySiteNote, initBookmarkBooksStore, saveSiteAssets } from '../bookmarks/bookmark-books';
import { readSiteScreenshot } from '../services/site-screenshot';
import { images } from '../sdk/images';
import {
  normalizePreviewUrl,
  webSitePreviewController,
  webSitePreviewState
} from "./web-preview-store";

const state = webSitePreviewState;
const controller = webSitePreviewController;
const target = computed(() => state.target);
const meta = computed(() => state.meta);
const metaLoading = computed(() => state.metaLoading);
const sharedAssets = computed(() => getSiteAssets({ id: target.value?.id, url: target.value?.url }));
const sharedNote = computed(() => sharedAssets.value.note);
const sharedImage = computed(() => sharedAssets.value.image);
const legacyNote = computed(() => getLegacySiteNote(target.value?.url));

const safeUrl = computed(() => normalizePreviewUrl(target.value?.url || ""));
const hostname = computed(() => {
  try {
    return safeUrl.value ? new URL(safeUrl.value).hostname : "";
  } catch {
    return "";
  }
});
const isHttps = computed(() => safeUrl.value.startsWith("https://"));

const viewMode = ref<"live" | "card">("live");
const viewportMode = ref<"desktop" | "mobile">("desktop");
const viewModeOptions: SegmentedTabOption[] = [
  { value: "live", icon: "🌐", label: "实时网页" },
  { value: "card", icon: "🪪", label: "站点名片" },
];
const viewportModeOptions: SegmentedTabOption[] = [
  { value: "desktop", label: "🖥", title: "桌面视口" },
  { value: "mobile", label: "📱", title: "手机视口 (390px)" },
];
const showDetails = ref(true);
const frameKey = ref(0);
const frameLoading = ref(false);
const frameSlowHint = ref(false);
const frameError = ref(false);
const iconFailed = ref(false);
const coverFailed = ref(false);
const copyTip = ref("");

const canEditNote = computed(() => Boolean(target.value?.url));
const editingNote = ref(false);
const noteDraft = ref("");
const noteSaving = ref(false);
const noteError = ref("");
const noteOriginal = ref('');
const screenshotInput = ref<HTMLInputElement | null>(null);
const screenshotSaving = ref(false);
const screenshotError = ref('');
let previewSession = 0;
let filePickerTarget: { target: { id?: string; url: string }; session: number } | null = null;

let slowTimer: ReturnType<typeof setTimeout> | undefined;
let copyTimer: ReturnType<typeof setTimeout> | undefined;

const shellRef = ref<InstanceType<typeof AppModalShell> | null>(null);
const defaultWidth = typeof window !== "undefined" ? Math.min(1120, Math.max(680, window.innerWidth - 120)) : 1040;
const defaultHeight = typeof window !== "undefined" ? Math.min(720, Math.max(460, window.innerHeight - 100)) : 660;
const defaultLeft = typeof window !== "undefined" ? Math.max(40, Math.floor((window.innerWidth - defaultWidth) / 2)) : 120;
const stopInteractions = () => shellRef.value?.stopInteractions();
const bringToFront = () => shellRef.value?.bringToFront();

function startFrameLoadWatch() {
  clearTimeout(slowTimer);
  frameLoading.value = Boolean(safeUrl.value);
  frameSlowHint.value = false;
  frameError.value = false;
  if (!safeUrl.value) return;
  slowTimer = setTimeout(() => {
    if (frameLoading.value) {
      frameSlowHint.value = true;
      frameLoading.value = false;
    }
  }, 6000);
}

watch(
  () => [state.isOpen, safeUrl.value, target.value?.id, target.value?.source] as const,
  ([open, url]) => {
    previewSession++;
    noteSaving.value = false;
    screenshotSaving.value = false;
    screenshotError.value = '';
    filePickerTarget = null;
    if (!open) {
      clearTimeout(slowTimer);
      stopInteractions();
      editingNote.value = false;
      noteError.value = "";
      return;
    }
    void initBookmarkBooksStore();
    iconFailed.value = false;
    coverFailed.value = false;
    editingNote.value = false;
    noteError.value = "";
    viewMode.value = url ? "live" : "card";
    frameKey.value++;
    startFrameLoadWatch();
    bringToFront();
  },
  { immediate: true }
);

watch(() => meta.value?.imageUrl, () => {
  coverFailed.value = false;
});

function reloadPreview() {
  frameKey.value++;
  startFrameLoadWatch();
  controller.refreshMeta();
}

function onFrameLoad() {
  clearTimeout(slowTimer);
  frameLoading.value = false;
  frameSlowHint.value = false;
  frameError.value = false;
}

function onFrameError() {
  clearTimeout(slowTimer);
  frameLoading.value = false;
  frameError.value = true;
}

async function copyUrl() {
  const url = safeUrl.value || target.value?.url || "";
  if (!url) return;
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(url);
    copyTip.value = "已复制链接 ✓";
  } catch {
    copyTip.value = "复制失败";
  }
  copyTimer = setTimeout(() => { copyTip.value = ""; }, 1800);
}

function openInNewTab() {
  const url = safeUrl.value;
  if (!url) return;
  window.open(url, "_blank", "noopener,noreferrer");
}

function openTaskModal() {
  if (!target.value) return;
  webSiteTaskController.open({
    id: target.value.id,
    title: target.value.title,
    url: safeUrl.value || target.value.url,
    icon: target.value.icon,
    note: sharedNote.value,
    category: target.value.category,
    source: target.value.source
  });
}

function startEditNote() {
  noteOriginal.value = sharedNote.value;
  noteDraft.value = sharedNote.value;
  noteError.value = "";
  editingNote.value = true;
}

async function saveNote() {
  const url = target.value?.url;
  if (!url || noteSaving.value) return;
  const capturedTarget = { id: target.value?.id, url };
  const session = previewSession;
  const note = noteDraft.value.trim() ? noteDraft.value : '';
  noteSaving.value = true;
  noteError.value = "";
  try {
    await saveSiteAssets(capturedTarget, { note }, { expected: { note: noteOriginal.value } });
    if (session === previewSession) editingNote.value = false;
  } catch (err: any) {
    if (session === previewSession) noteError.value = err?.message || "备注保存失败";
  } finally {
    if (session === previewSession) noteSaving.value = false;
  }
}

function appendLegacyNote() {
  startEditNote();
  noteDraft.value = [sharedNote.value, legacyNote.value].filter(Boolean).join('\n\n');
}

function captureScreenshotTarget(): { target: { id?: string; url: string }; session: number } | null {
  return target.value?.url ? { target: { id: target.value.id, url: target.value.url }, session: previewSession } : null;
}
function chooseScreenshot() {
  if (screenshotSaving.value) return;
  filePickerTarget = captureScreenshotTarget();
  if (filePickerTarget) screenshotInput.value?.click();
}
async function saveScreenshotFile(file: Blob, captured = captureScreenshotTarget()) {
  if (!captured || captured.session !== previewSession || screenshotSaving.value) return;
  const expected = getSiteAssets(captured.target).image;
  screenshotSaving.value = true;
  screenshotError.value = '';
  try {
    const image = await readSiteScreenshot(file);
    if (captured.session !== previewSession) return;
    await saveSiteAssets(captured.target, { image }, { expected: { image: expected } });
  } catch (error) {
    if (captured.session === previewSession) screenshotError.value = error instanceof Error ? error.message : '截图保存失败';
  } finally {
    if (captured.session === previewSession) screenshotSaving.value = false;
  }
}
function onScreenshotSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  const captured = filePickerTarget;
  filePickerTarget = null;
  input.value = '';
  if (file && captured) void saveScreenshotFile(file, captured);
}
function onScreenshotPaste(event: ClipboardEvent) {
  const image = Array.from(event.clipboardData?.items || []).find(item => item.type.startsWith('image/'))?.getAsFile();
  if (!image) return;
  event.preventDefault();
  event.stopPropagation();
  void saveScreenshotFile(image);
}
async function removeScreenshot() {
  const captured = captureScreenshotTarget();
  if (!captured || screenshotSaving.value) return;
  const expected = sharedImage.value;
  screenshotSaving.value = true;
  screenshotError.value = '';
  try { await saveSiteAssets(captured.target, { image: '' }, { expected: { image: expected } }); }
  catch (error) { if (captured.session === previewSession) screenshotError.value = error instanceof Error ? error.message : '截图移除失败'; }
  finally { if (captured.session === previewSession) screenshotSaving.value = false; }
}
function openScreenshot() {
  if (sharedImage.value) images.open({ source: sharedImage.value, title: target.value?.title || '网站截图' });
}

function onNoteKeydown(event: KeyboardEvent) {
  if (isImeComposing(event)) return;
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    editingNote.value = false;
    return;
  }
  onImeEnter(event, () => { void saveNote(); });
}

onUnmounted(() => {
  previewSession++;
  clearTimeout(slowTimer);
  clearTimeout(copyTimer);
  stopInteractions();
});
</script>

<style scoped>
.web-preview-window {
  position: fixed;
  z-index: 10025;
  display: flex;
  flex-direction: column;
  background: var(--panel, #ffffff);
  color: var(--text, #1e293b);
  border: 1px solid var(--border, rgba(15, 23, 42, 0.12));
  border-radius: 14px;
  box-shadow: 0 22px 54px rgba(15, 23, 42, 0.24);
  overflow: hidden;
}

.wp-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-bottom: 1px solid var(--border, rgba(15, 23, 42, 0.08));
  background: color-mix(in srgb, var(--surface, #f8fafc) 92%, transparent);
  cursor: move;
  user-select: none;
  flex-shrink: 0;
}

.wp-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 240px;
}

.wp-favicon {
  width: 20px;
  height: 20px;
  border-radius: 5px;
  object-fit: cover;
  flex-shrink: 0;
}

.wp-favicon-fallback {
  width: 20px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  flex-shrink: 0;
}

.wp-title-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.wp-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--heading, #0f172a);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wp-badge {
  flex-shrink: 0;
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--brand-accent, #0284c7) 12%, transparent);
  color: var(--brand-accent, #0284c7);
  font-weight: 600;
}

.wp-address-bar {
  flex: 1;
  min-width: 140px;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 6px 0 10px;
  border-radius: 8px;
  border: 1px solid var(--border, rgba(15, 23, 42, 0.1));
  background: var(--panel, #ffffff);
  cursor: default;
}

.wp-lock-icon {
  font-size: 11px;
  opacity: 0.75;
  flex-shrink: 0;
}

.wp-url-copy-btn {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--muted, #64748b);
  font-size: 11.5px;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  padding: 0;
}

.wp-url-copy-btn:hover {
  color: var(--text, #0f172a);
}

.wp-icon-btn {
  border: 0;
  background: transparent;
  color: var(--muted, #64748b);
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 6px;
  font-size: 13px;
  line-height: 1;
}

.wp-icon-btn:hover {
  background: var(--surface, rgba(15, 23, 42, 0.06));
  color: var(--heading, #0f172a);
}

.wp-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  cursor: default;
}

.wp-tool-btn {
  border: 1px solid var(--border, rgba(15, 23, 42, 0.12));
  background: var(--panel, #ffffff);
  color: var(--text, #334155);
  border-radius: 8px;
  padding: 5px 10px;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.14s ease;
}

.wp-tool-btn:hover {
  border-color: var(--brand-accent, #0284c7);
  color: var(--brand-accent, #0284c7);
}

.wp-tool-btn.active {
  background: color-mix(in srgb, var(--brand-accent, #0284c7) 12%, transparent);
  border-color: var(--brand-accent, #0284c7);
  color: var(--brand-accent, #0284c7);
}

.wp-tool-btn.primary {
  background: var(--brand-accent, #0284c7);
  border-color: var(--brand-accent, #0284c7);
  color: #ffffff;
}

.wp-tool-btn.primary:hover {
  filter: brightness(1.06);
  color: #ffffff;
}

.wp-close-btn {
  border: 0;
  background: transparent;
  color: var(--muted, #64748b);
  width: 28px;
  height: 28px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.wp-close-btn:hover {
  background: rgba(239, 68, 68, 0.12);
  color: #ef4444;
}

.wp-body {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.wp-stage {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--background, #f1f5f9);
  overflow: hidden;
}

.wp-stage.is-mobile {
  padding: 16px;
  align-items: center;
  justify-content: center;
  overflow: auto;
}

.wp-progress-bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: transparent;
  z-index: 3;
  overflow: hidden;
}

.wp-progress-bar span {
  display: block;
  width: 35%;
  height: 100%;
  background: linear-gradient(90deg, #0284c7, #38bdf8);
  animation: wp-slide 1.2s ease-in-out infinite;
}

@keyframes wp-slide {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(350%); }
}

.wp-notice-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 12px;
  font-size: 11.5px;
  background: color-mix(in srgb, #f59e0b 12%, var(--panel, #ffffff));
  border-bottom: 1px solid color-mix(in srgb, #f59e0b 30%, transparent);
  color: var(--text, #334155);
  flex-shrink: 0;
}

.wp-notice-actions {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}

.wp-notice-actions button {
  border: 1px solid var(--border, rgba(15, 23, 42, 0.14));
  background: var(--panel, #ffffff);
  color: var(--heading, #0f172a);
  border-radius: 6px;
  padding: 3px 8px;
  font-size: 11px;
  cursor: pointer;
}

.wp-frame-shell {
  flex: 1;
  width: 100%;
  height: 100%;
  min-height: 0;
  background: #ffffff;
}

.wp-frame-shell.mobile {
  width: 390px;
  max-width: 100%;
  height: 100%;
  border-radius: 22px;
  border: 8px solid #1e293b;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.25);
  overflow: hidden;
}

.wp-iframe {
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
  background: #ffffff;
}

.wp-card-stage {
  flex: 1;
  overflow: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px;
}

.wp-site-card {
  width: 100%;
  max-width: 660px;
  border-radius: 14px;
  overflow: hidden;
  background: var(--panel, #ffffff);
  border: 1px solid var(--border, rgba(15, 23, 42, 0.1));
  box-shadow: 0 16px 38px rgba(15, 23, 42, 0.12);
}

.wp-browser-chrome {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: var(--surface, #f8fafc);
  border-bottom: 1px solid var(--border, rgba(15, 23, 42, 0.08));
}

.wp-browser-chrome.compact {
  padding: 6px 8px;
}

.wp-browser-chrome .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.wp-browser-chrome .dot.red { background: #ef4444; }
.wp-browser-chrome .dot.yellow { background: #f59e0b; }
.wp-browser-chrome .dot.green { background: #22c55e; }

.wp-browser-chrome .chrome-url {
  margin-left: 6px;
  font-size: 11px;
  color: var(--muted, #64748b);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wp-card-hero {
  position: relative;
  height: 260px;
  background: linear-gradient(135deg, #0f172a, #1e293b 55%, #0369a1);
  overflow: hidden;
}

.wp-card-cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.wp-card-gradient {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 24px;
  text-align: center;
  color: #f8fafc;
}

.wp-card-hero-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.14);
  padding: 6px;
}

.wp-card-hero-globe {
  font-size: 38px;
}

.wp-card-hero-title {
  font-size: 18px;
  font-weight: 700;
  max-width: 90%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wp-card-gradient small {
  opacity: 0.78;
  font-size: 12px;
}

.wp-card-content {
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.wp-card-meta-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
}

.wp-site-pill {
  padding: 2px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--brand-accent, #0284c7) 12%, transparent);
  color: var(--brand-accent, #0284c7);
  font-weight: 600;
}

.wp-site-host {
  color: var(--muted, #64748b);
}

.wp-card-content h3 {
  margin: 0;
  font-size: 17px;
  color: var(--heading, #0f172a);
}

.wp-card-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--muted, #64748b);
}

.wp-card-footer-btns {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}

.wp-sidebar {
  width: 296px;
  flex-shrink: 0;
  border-left: 1px solid var(--border, rgba(15, 23, 42, 0.08));
  background: var(--panel, #ffffff);
  display: flex;
  flex-direction: column;
  padding: 14px;
  gap: 14px;
  overflow-y: auto;
}

.wp-side-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.wp-side-head {
  flex-direction: row;
  align-items: flex-start;
  gap: 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border, rgba(15, 23, 42, 0.08));
}

.wp-side-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  flex-shrink: 0;
}

.wp-side-icon-fallback {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--surface, #f1f5f9);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
}

.wp-side-head-text {
  min-width: 0;
  flex: 1;
}

.wp-side-head-text h4 {
  margin: 0 0 3px;
  font-size: 13.5px;
  color: var(--heading, #0f172a);
  word-break: break-word;
}

.wp-side-link {
  font-size: 11px;
  color: var(--brand-accent, #0284c7);
  word-break: break-all;
  text-decoration: none;
}

.wp-side-link:hover {
  text-decoration: underline;
}

.wp-side-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted, #64748b);
}

.wp-mini-link {
  border: 0;
  background: transparent;
  color: var(--brand-accent, #0284c7);
  font-size: 11px;
  cursor: pointer;
  padding: 0;
}

.wp-mini-browser {
  border: 1px solid var(--border, rgba(15, 23, 42, 0.1));
  border-radius: 10px;
  overflow: hidden;
  background: var(--surface, #f8fafc);
  padding: 0;
  cursor: pointer;
  text-align: left;
  width: 100%;
}

.wp-mini-preview-box {
  height: 116px;
  background: linear-gradient(135deg, #1e293b, #0f172a);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.wp-mini-preview-box img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.wp-mini-placeholder {
  padding: 12px;
  color: #e2e8f0;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
}

.wp-site-tag {
  font-size: 10.5px;
  font-weight: 500;
  padding: 1px 6px;
  border-radius: 6px;
  background: var(--surface, #f1f5f9);
}

.wp-side-desc,
.wp-side-note {
  margin: 0;
  font-size: 12px;
  line-height: 1.55;
  color: var(--text, #334155);
  white-space: pre-wrap;
  word-break: break-word;
}

.wp-side-note.empty {
  color: var(--muted, #94a3b8);
}

.wp-note-editor textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--border, rgba(15, 23, 42, 0.16));
  border-radius: 8px;
  padding: 7px 9px;
  font-size: 12px;
  background: var(--surface, #f8fafc);
  color: var(--text, #0f172a);
  resize: vertical;
}

.wp-note-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 6px;
}

.wp-screenshot-actions { display: flex; gap: 10px; }
.wp-screenshot-section:focus-visible { outline: 2px solid var(--brand-accent, #0284c7); outline-offset: 4px; border-radius: 8px; }
.wp-screenshot-preview { width: 100%; padding: 0; border: 1px solid var(--border); border-radius: 8px; overflow: hidden; background: var(--surface); cursor: zoom-in; }
.wp-screenshot-preview img { display: block; width: 100%; max-height: 220px; object-fit: contain; }
.wp-screenshot-empty { padding: 20px 12px; border: 1px dashed var(--border); border-radius: 8px; background: var(--surface); color: var(--muted); cursor: pointer; font: inherit; font-size: 12px; }
.wp-screenshot-hint { margin: 0; color: var(--muted); font-size: 11px; line-height: 1.5; }
.wp-legacy-note { color: var(--muted); font-size: 11px; }
.wp-legacy-note summary { cursor: pointer; margin-bottom: 6px; }

.wp-note-error {
  margin: 4px 0 0;
  font-size: 11px;
  color: #ef4444;
}

.wp-side-footer {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--border, rgba(15, 23, 42, 0.08));
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.wp-resize-handle {
  position: absolute;
  z-index: 5;
}

.wp-resize-handle.n { top: 0; left: 10px; right: 10px; height: 5px; cursor: ns-resize; }
.wp-resize-handle.s { bottom: 0; left: 10px; right: 10px; height: 5px; cursor: ns-resize; }
.wp-resize-handle.e { top: 10px; bottom: 10px; right: 0; width: 5px; cursor: ew-resize; }
.wp-resize-handle.w { top: 10px; bottom: 10px; left: 0; width: 5px; cursor: ew-resize; }
</style>
