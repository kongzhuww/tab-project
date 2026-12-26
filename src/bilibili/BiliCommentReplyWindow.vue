<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { AppIcon, AppModalShell } from "../sdk/ui";
import { bilibiliService } from "../services/bilibili.service";
import type { CommentEmote, CommentEmotePackage } from "./comment-emotes";
import {
  biliCommentReplyController as controller,
  biliCommentReplyState as state,
  COMMENT_REPLY_WINDOW_ID,
  serializeBiliReplyNodes
} from "./comment-reply-store";

const modalRef = ref<InstanceType<typeof AppModalShell> | null>(null);
const editorRef = ref<HTMLElement | null>(null);
const emoteTabsScrollRef = ref<HTMLElement | null>(null);
let savedRange: Range | null = null;
let savedCompactHeight: number | null = null;

const showEmotePicker = ref(false);
const loadingEmotes = ref(false);
const emotePackages = ref<CommentEmotePackage[]>([]);
const activeEmotePackIndex = ref(0);

const isTopLevelComment = computed(() =>
  !String(state.parentRpid || "").trim() && !String(state.rootRpid || "").trim() && !state.replyToUser.trim()
);

const headerTitle = computed(() =>
  isTopLevelComment.value ? "发表评论" : `回复 @${state.replyToUser || "评论"}`
);

const activeEmotePack = computed(() => {
  if (!emotePackages.value.length) return null;
  const idx = Math.min(Math.max(0, activeEmotePackIndex.value), emotePackages.value.length - 1);
  return emotePackages.value[idx] || null;
});

const isActivePackLarge = computed(() => {
  return Boolean(activeEmotePack.value?.emote.some((e) => e.isLarge && !e.textOnly));
});

const userInitial = computed(() => {
  const name = state.userName.trim();
  return name ? name.slice(0, 1).toUpperCase() : "我";
});

const placeholderText = computed(() => {
  if (state.replyToUser) {
    return `回复 @${state.replyToUser}：天青色等烟雨，评论区在等你`;
  }
  return "天青色等烟雨，评论区在等你";
});

const windowHeight = 192;
const emoteExpandedHeight = 468;

function captureCompactHeight() {
  const panel = modalRef.value?.panelRef as HTMLElement | null | undefined;
  if (!panel || savedCompactHeight !== null) return;
  const inlineH = parseFloat(panel.style.height);
  const measured = Number.isFinite(inlineH) && inlineH > 0
    ? inlineH
    : panel.getBoundingClientRect().height;
  savedCompactHeight = Math.round(measured) || windowHeight;
}

function syncShellHeightForEmotes(open: boolean) {
  const panel = modalRef.value?.panelRef as HTMLElement | null | undefined;
  if (!panel) return;
  if (open) {
    captureCompactHeight();
    const rect = panel.getBoundingClientRect();
    const maxAllowed = Math.max(windowHeight, window.innerHeight - 24);
    const targetHeight = Math.min(Math.max(emoteExpandedHeight, savedCompactHeight ?? windowHeight), maxAllowed);
    panel.style.height = `${targetHeight}px`;
    if (rect.top + targetHeight > window.innerHeight - 16) {
      panel.style.top = `${Math.max(12, window.innerHeight - targetHeight - 16)}px`;
    }
  } else {
    panel.style.height = `${savedCompactHeight ?? windowHeight}px`;
    savedCompactHeight = null;
  }
}

watch(showEmotePicker, (open) => {
  void nextTick(() => syncShellHeightForEmotes(open));
});

watch(
  () => [state.isOpen, state.openSeq] as const,
  async ([isOpen]) => {
    if (!isOpen) {
      showEmotePicker.value = false;
      savedCompactHeight = null;
      savedRange = null;
      return;
    }
    await nextTick();
    if (editorRef.value) {
      const currentSerialized = serializeBiliReplyNodes(editorRef.value.childNodes);
      if (currentSerialized !== state.draft) {
        editorRef.value.textContent = state.draft;
      }
      editorRef.value.focus({ preventScroll: true });
      moveCaretToEnd(editorRef.value);
      saveSelection();
    }
  },
  { immediate: true }
);

watch(
  () => state.draft,
  (val) => {
    if (!val && editorRef.value && editorRef.value.innerHTML !== "") {
      editorRef.value.innerHTML = "";
    }
  }
);

function saveSelection() {
  const editor = editorRef.value;
  if (!editor || typeof window === "undefined") return;
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  if (editor.contains(range.commonAncestorContainer)) {
    savedRange = range.cloneRange();
  }
}

function moveCaretToEnd(editor: HTMLElement) {
  if (typeof window === "undefined") return;
  const sel = window.getSelection();
  if (!sel) return;
  const range = document.createRange();
  range.selectNodeContents(editor);
  range.collapse(false);
  sel.removeAllRanges();
  sel.addRange(range);
}

function syncDraftFromEditor() {
  const editor = editorRef.value;
  if (!editor) return;
  const serialized = serializeBiliReplyNodes(editor.childNodes);
  state.draft = serialized.replace(/\u00a0/g, " ");
  if (!state.draft.trim() && !editor.querySelector("img")) {
    state.draft = "";
    if (editor.innerHTML === "<br>" || editor.innerHTML === "<div><br></div>") {
      editor.innerHTML = "";
    }
  }
}

function handleEditorPaste(event: ClipboardEvent) {
  event.preventDefault();
  const text = event.clipboardData?.getData("text/plain") || "";
  if (!text) return;
  document.execCommand("insertText", false, text);
  syncDraftFromEditor();
  saveSelection();
}

async function toggleEmotes() {
  const nextOpen = !showEmotePicker.value;
  if (nextOpen) captureCompactHeight();
  showEmotePicker.value = nextOpen;
  if (!nextOpen) return;
  if (emotePackages.value.length || loadingEmotes.value) return;
  loadingEmotes.value = true;
  try {
    emotePackages.value = await bilibiliService.getCommentEmotePackages();
    activeEmotePackIndex.value = 0;
  } finally {
    loadingEmotes.value = false;
  }
}

function stepEmotePack(delta: number) {
  if (!emotePackages.value.length) return;
  const next = Math.min(Math.max(0, activeEmotePackIndex.value + delta), emotePackages.value.length - 1);
  activeEmotePackIndex.value = next;
  nextTick(() => {
    const activeTab = emoteTabsScrollRef.value?.querySelectorAll(".bili-reply-emote-tab")[next] as HTMLElement | undefined;
    activeTab?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
  });
}

function insertEmote(em: CommentEmote) {
  const editor = editorRef.value;
  if (!editor) {
    state.draft += em.text;
    return;
  }

  editor.focus({ preventScroll: true });
  const sel = window.getSelection();
  if (sel) {
    sel.removeAllRanges();
    if (savedRange && editor.contains(savedRange.commonAncestorContainer)) {
      sel.addRange(savedRange);
    } else {
      moveCaretToEnd(editor);
    }
  }

  const range = sel && sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
  if (!range) {
    state.draft += em.text;
    return;
  }
  range.deleteContents();

  let insertedNode: Node;
  if (!em.textOnly && !em.failed && em.url) {
    const img = document.createElement("img");
    img.src = em.url;
    img.alt = em.text;
    img.title = em.text;
    img.className = "bili-reply-inline-emote";
    img.setAttribute("data-emote", em.text);
    img.setAttribute("contenteditable", "false");
    img.setAttribute("referrerpolicy", "no-referrer");
    insertedNode = img;
  } else {
    insertedNode = document.createTextNode(em.text);
  }

  range.insertNode(insertedNode);
  const after = document.createRange();
  after.setStartAfter(insertedNode);
  after.collapse(true);
  sel?.removeAllRanges();
  sel?.addRange(after);
  savedRange = after.cloneRange();

  syncDraftFromEditor();
}

function handleEditorKeydown(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return;
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    syncDraftFromEditor();
    void controller.submit();
  }
}
</script>

<template>
  <AppModalShell
    ref="modalRef"
    :open="state.isOpen"
    :window-id="COMMENT_REPLY_WINDOW_ID"
    :aria-label="headerTitle"
    :default-width="480"
    :default-height="windowHeight"
    :default-left="state.defaultLeft"
    :default-top="state.defaultTop"
    :min-width="360"
    :min-height="182"
    :resizable="true"
    :draggable="true"
    :close-on-outside="false"
    :z-index="100020"
    :no-body-padding="true"
    :shell-class="['bili-reply-win-shell', { 'is-emote-open': showEmotePicker }]"
    header-class="bili-reply-win-head"
    body-class="bili-reply-win-body"
    close-title="关闭回复窗口 (Esc)"
    @close="controller.close"
  >
    <template #header-left>
      <div class="bili-reply-win-header-info">
        <strong class="bili-reply-win-header-title">{{ headerTitle }}</strong>
        <p
          v-if="state.replyToMessage"
          class="bili-reply-win-header-quote"
          :title="state.replyToMessage"
        >
          {{ state.replyToMessage }}
        </p>
      </div>
    </template>

    <div class="bili-reply-win-content" :class="{ 'is-emote-open': showEmotePicker }">
      <div class="bili-reply-win-composer">
        <div class="bili-reply-win-avatar-wrap">
          <img
            v-if="state.userAvatar"
            :src="state.userAvatar"
            alt=""
            class="bili-reply-win-avatar"
            referrerpolicy="no-referrer"
          />
          <span v-else class="bili-reply-win-avatar-fallback">{{ userInitial }}</span>
        </div>

        <div class="bili-reply-win-editor-col">
          <div
            ref="editorRef"
            class="bili-reply-win-textarea allow-copy"
            :class="{ 'is-empty': !state.draft }"
            contenteditable="true"
            role="textbox"
            aria-multiline="true"
            :aria-label="placeholderText"
            :data-placeholder="placeholderText"
            @input="syncDraftFromEditor"
            @keyup="saveSelection"
            @mouseup="saveSelection"
            @paste="handleEditorPaste"
            @keydown="handleEditorKeydown"
          ></div>

          <div class="bili-reply-win-toolbar">
            <div class="bili-reply-win-tools-left">
              <button
                type="button"
                class="bili-reply-win-tool-btn"
                :class="{ active: showEmotePicker }"
                title="插入 B站表情"
                @click="toggleEmotes"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9.5" />
                  <path d="M8.5 14.5c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2" />
                  <circle cx="9" cy="10" r="1" fill="currentColor" stroke="none" />
                  <circle cx="15" cy="10" r="1" fill="currentColor" stroke="none" />
                </svg>
              </button>
              <span class="bili-reply-win-shortcut">Ctrl + Enter 发布</span>
            </div>

            <button
              type="button"
              class="bili-reply-win-publish-btn"
              :disabled="state.sending || !state.draft.trim()"
              @click="controller.submit"
            >
              {{ state.sending ? "发布中…" : "发布" }}
            </button>
          </div>
        </div>
      </div>

      <p v-if="state.error" class="bili-reply-win-error">{{ state.error }}</p>

      <div v-if="showEmotePicker" class="bili-reply-emote-panel">
        <div v-if="loadingEmotes" class="bili-reply-emote-status">正在加载 B站表情…</div>
        <div v-else-if="!emotePackages.length" class="bili-reply-emote-status">暂无可用表情（请确认已登录 B站）</div>
        <template v-else>
          <div class="bili-reply-emote-title">{{ activeEmotePack?.text || "B站表情" }}</div>
          <div class="bili-reply-emote-grid-wrap">
            <div class="bili-reply-emote-grid" :class="{ 'is-large-grid': isActivePackLarge }">
              <button
                v-for="em in activeEmotePack?.emote || []"
                :key="em.text"
                type="button"
                class="bili-reply-emote-btn"
                :class="{
                  'is-large': em.isLarge && !em.textOnly && !em.failed,
                  'is-text-only': em.textOnly || em.failed || !em.url
                }"
                :title="em.text"
                @click="insertEmote(em)"
              >
                <img
                  v-if="!em.textOnly && !em.failed && em.url"
                  :src="em.url"
                  :alt="em.text"
                  loading="lazy"
                  referrerpolicy="no-referrer"
                  @error="em.failed = true"
                />
                <span v-else>{{ em.text }}</span>
              </button>
            </div>
          </div>
          <div class="bili-reply-emote-tabs">
            <div ref="emoteTabsScrollRef" class="bili-reply-emote-tabs-list">
              <button
                v-for="(pack, pIdx) in emotePackages"
                :key="pack.text"
                type="button"
                class="bili-reply-emote-tab"
                :class="{ 'is-active': pIdx === activeEmotePackIndex }"
                :title="pack.text"
                @click="activeEmotePackIndex = pIdx"
              >
                <img
                  v-if="pack.iconUrl"
                  :src="pack.iconUrl"
                  :alt="pack.text"
                  loading="lazy"
                  referrerpolicy="no-referrer"
                />
                <span v-else>{{ pack.text.slice(0, 2) }}</span>
              </button>
            </div>
            <div class="bili-reply-emote-arrows">
              <button
                type="button"
                class="bili-reply-emote-arrow"
                title="上一组表情"
                :disabled="activeEmotePackIndex <= 0"
                @click="stepEmotePack(-1)"
              >
                <AppIcon name="chevron-left" :size="14" />
              </button>
              <button
                type="button"
                class="bili-reply-emote-arrow"
                title="下一组表情"
                :disabled="activeEmotePackIndex >= emotePackages.length - 1"
                @click="stepEmotePack(1)"
              >
                <AppIcon name="chevron-right" :size="14" />
              </button>
            </div>
          </div>
        </template>
      </div>
    </div>
  </AppModalShell>
</template>

<style scoped>
/* 防止 AppModalShell / useWindowDraggable 重绘时将展开的表情面板压回默认紧凑高度 */
:global(.bili-reply-win-shell.is-emote-open) {
  min-height: min(468px, calc(100vh - 24px));
}

:global(.bili-reply-win-shell .bili-reply-win-head) {
  padding: 10px 18px;
}

:global(.bili-reply-win-shell .bili-reply-win-body) {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  min-height: 0;
  overflow: hidden;
  background: var(--panel);
  color: var(--text);
}

.bili-reply-win-header-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1 1 0;
}

.bili-reply-win-header-title {
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bili-reply-win-header-quote {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.35;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding-left: 7px;
  border-left: 2px solid rgba(0, 174, 236, 0.45);
}

.bili-reply-win-content {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1 1 0;
  width: 100%;
  min-height: 0;
  padding: 14px 18px;
  box-sizing: border-box;
}

.bili-reply-win-composer {
  display: flex;
  align-items: stretch;
  gap: 12px;
  flex: 1 1 0;
  min-height: 0;
}

.bili-reply-win-content.is-emote-open .bili-reply-win-composer {
  flex: 0 0 auto;
}

.bili-reply-win-avatar-wrap {
  flex-shrink: 0;
  padding-top: 2px;
}

.bili-reply-win-avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  object-fit: cover;
  display: block;
  border: 1px solid var(--border);
}

.bili-reply-win-avatar-fallback {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 174, 236, 0.14);
  color: #00aeec;
  font-size: 14px;
  font-weight: 700;
}

.bili-reply-win-editor-col {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bili-reply-win-textarea {
  width: 100%;
  flex: 1 1 0;
  min-height: 66px;
  max-height: 150px;
  overflow-y: auto;
  padding: 9px 12px;
  box-sizing: border-box;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--heading);
  font-family: inherit;
  font-size: 12.5px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
  outline: none;
  cursor: text;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.bili-reply-win-textarea.is-empty::before {
  content: attr(data-placeholder);
  color: var(--dim);
  pointer-events: none;
}

:global(.bili-reply-win-shell .bili-reply-inline-emote) {
  display: inline-block;
  width: 22px;
  height: 22px;
  vertical-align: middle;
  object-fit: contain;
  margin: 0 2px;
  user-select: all;
}

.bili-reply-win-content.is-emote-open .bili-reply-win-textarea {
  flex: 0 0 auto;
  height: 72px;
}

.bili-reply-win-textarea:focus {
  background: var(--panel);
  border-color: #00aeec;
}

.bili-reply-win-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.bili-reply-win-tools-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bili-reply-win-tool-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 28px;
  padding: 0;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--muted);
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
}

.bili-reply-win-tool-btn:hover,
.bili-reply-win-tool-btn.active {
  color: #00aeec;
  border-color: #00aeec;
  background: rgba(0, 174, 236, 0.08);
}

.bili-reply-win-shortcut {
  font-size: 11px;
  color: var(--dim);
  user-select: none;
}

.bili-reply-win-publish-btn {
  min-width: 72px;
  height: 30px;
  padding: 0 16px;
  border: 0;
  border-radius: 6px;
  background: #00aeec;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, opacity 0.15s ease;
}

.bili-reply-win-publish-btn:hover:not(:disabled) {
  background: #00a1d6;
}

.bili-reply-win-publish-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.bili-reply-win-error {
  margin: 0;
  font-size: 11.5px;
  color: var(--tp-control-danger);
  flex-shrink: 0;
}

.bili-reply-emote-panel {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  min-height: 0;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  overflow: hidden;
}

.bili-reply-emote-status {
  padding: 20px 12px;
  text-align: center;
  font-size: 12px;
  color: var(--muted);
}

.bili-reply-emote-title {
  padding: 6px 10px 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
  flex-shrink: 0;
}

.bili-reply-emote-grid-wrap {
  flex: 1 1 0;
  min-height: 156px;
  overflow-y: auto;
  scrollbar-gutter: stable;
  padding: 8px 12px 12px;
}

.bili-reply-emote-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(40px, 1fr));
  gap: 8px;
}

.bili-reply-emote-grid.is-large-grid {
  grid-template-columns: repeat(auto-fill, minmax(66px, 1fr));
  gap: 10px 8px;
}

.bili-reply-emote-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  height: 36px;
  padding: 4px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  cursor: pointer;
}

.bili-reply-emote-btn:hover {
  background: rgba(0, 174, 236, 0.1);
  border-color: rgba(0, 174, 236, 0.35);
}

.bili-reply-emote-btn img {
  width: 26px;
  height: 26px;
  object-fit: contain;
}

.bili-reply-emote-btn.is-large {
  height: 60px;
}

.bili-reply-emote-btn.is-large img {
  width: 48px;
  height: 48px;
}

.bili-reply-emote-btn.is-text-only {
  width: auto;
  grid-column: span 2;
  padding: 4px 6px;
  font-size: 11px;
  white-space: nowrap;
}

.bili-reply-emote-tabs {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: 1px solid var(--border);
  background: var(--panel);
  padding: 6px 8px;
  gap: 8px;
  flex-shrink: 0;
}

.bili-reply-emote-tabs-list {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;
  flex: 1 1 0;
}

.bili-reply-emote-tabs-list::-webkit-scrollbar {
  display: none;
}

.bili-reply-emote-tab {
  width: 34px;
  height: 32px;
  padding: 3px;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--muted);
  font-size: 10.5px;
  cursor: pointer;
}

.bili-reply-emote-tab:hover {
  background: var(--surface-hover);
}

.bili-reply-emote-tab.is-active {
  background: rgba(0, 174, 236, 0.14);
  color: #00aeec;
}

.bili-reply-emote-tab img {
  width: 24px;
  height: 24px;
  object-fit: contain;
}

.bili-reply-emote-arrows {
  display: flex;
  align-items: center;
  gap: 4px;
  padding-left: 4px;
  border-left: 1px solid var(--border);
  flex-shrink: 0;
}

.bili-reply-emote-arrow {
  width: 26px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}

.bili-reply-emote-arrow:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
</style>
