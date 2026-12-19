<script setup lang="ts">
import type { LibraryFolderNode } from "../backpack-helpers";
import type { ExplorerSection, StickerNavFolder } from "../types";

defineProps<{
  expandedNav: {
    libraryTree: boolean;
    prompts: boolean;
    articles: boolean;
    stickers: boolean;
  };
  activeSection: ExplorerSection;
  activePromptFolderId: string | null;
  activeArticleFolderId: string | null;
  stickerCurrentPath: string;
  stickerTotalCount: number | null;
  promptCount: number;
  articleCount: number;
  bookCount: number;
  promptFolderTree: LibraryFolderNode[];
  articleFolderTree: LibraryFolderNode[];
  stickerNavFolders: StickerNavFolder[];
  dragOverTargetKey: string | null;
}>();

const emit = defineEmits<{
  (e: "navigate-root"): void;
  (e: "navigate-prompts", folderId: string | null): void;
  (e: "navigate-articles", folderId: string | null): void;
  (e: "navigate-stickers", path: string): void;
  (e: "navigate-books"): void;
  (
    e: "open-folder-menu",
    kind: "prompt" | "article",
    folder: { id: string; name: string; isProtected: boolean },
    event: MouseEvent
  ): void;
  (e: "folder-drag-over", targetKey: string, kind: "prompt" | "article", event: DragEvent): void;
  (e: "folder-drag-leave", targetKey: string): void;
  (e: "drop-to-folder", kind: "prompt" | "article", folderId: string): void;
}>();
</script>

<template>
  <aside class="win-nav-pane" aria-label="资料库文件夹导航">
    <div class="win-nav-list">
      <div class="win-nav-tree-root">
        <div class="win-nav-branch-row">
          <button
            type="button"
            class="win-nav-chevron-btn"
            :aria-label="expandedNav.libraryTree ? '收起资料库目录' : '展开资料库目录'"
            @click.stop="expandedNav.libraryTree = !expandedNav.libraryTree"
          >
            <svg class="win-chevron-svg" :class="{ open: expandedNav.libraryTree }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6">
              <path d="M4.5 3 7.5 6 4.5 9" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            class="win-nav-item win-nav-tree-head"
            :class="{ active: activeSection === 'root' }"
            @click="emit('navigate-root')"
          >
            <span class="win-nav-ico-wrap is-root" aria-hidden="true">
              <svg class="win-nav-ico" viewBox="0 0 20 20" fill="none">
                <rect x="3" y="4" width="14" height="10" rx="1.8" stroke="#0284c7" stroke-width="1.45" fill="rgba(2, 132, 199, 0.14)" />
                <path d="M7.5 16.5h5M10 14v2.5" stroke="#0284c7" stroke-width="1.45" stroke-linecap="round" />
              </svg>
            </span>
            <span class="win-nav-label">资料库目录</span>
          </button>
        </div>

        <div v-show="expandedNav.libraryTree" class="win-nav-tree-body">
          <!-- 提示词子文件夹分支 -->
          <div class="win-nav-group">
            <div class="win-nav-branch-row win-nav-branch-indent">
              <button
                type="button"
                class="win-nav-chevron-btn"
                :aria-label="expandedNav.prompts ? '收起提示词子文件夹' : '展开提示词子文件夹'"
                @click.stop="expandedNav.prompts = !expandedNav.prompts"
              >
                <svg class="win-chevron-svg" :class="{ open: expandedNav.prompts }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6">
                  <path d="M4.5 3 7.5 6 4.5 9" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                class="win-nav-item win-nav-sub is-section-prompts"
                :class="{ active: activeSection === 'prompts' && !activePromptFolderId }"
                @click="emit('navigate-prompts', null)"
              >
                <svg class="win-nav-sub-ico" viewBox="0 0 20 20" fill="none">
                  <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.7 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="#0284c7" stroke-width="1.4" fill="rgba(56, 189, 248, 0.2)" />
                </svg>
                <span class="win-nav-label">提示词</span>
                <span class="win-nav-count">{{ promptCount }}</span>
              </button>
            </div>
            <div v-show="expandedNav.prompts" class="win-nav-children">
              <button
                v-for="folder in promptFolderTree"
                :key="`nav-p:${folder.id}`"
                type="button"
                class="win-nav-item win-nav-sub win-nav-leaf"
                :class="{
                  active: activeSection === 'prompts' && activePromptFolderId === folder.id,
                  'is-drop-target': dragOverTargetKey === `nav-p:${folder.id}`
                }"
                :style="{ paddingLeft: `${42 + Math.min(folder.depth, 4) * 14}px` }"
                :title="folder.name"
                @click="emit('navigate-prompts', folder.id)"
                @contextmenu.prevent.stop="emit('open-folder-menu', 'prompt', { id: folder.id, name: folder.name, isProtected: folder.isDefault }, $event)"
                @dragover.prevent="emit('folder-drag-over', `nav-p:${folder.id}`, 'prompt', $event)"
                @dragleave="emit('folder-drag-leave', `nav-p:${folder.id}`)"
                @drop.prevent="emit('drop-to-folder', 'prompt', folder.id)"
              >
                <svg class="win-nav-sub-ico" viewBox="0 0 20 20" fill="none">
                  <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.7 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="#ca8a04" stroke-width="1.3" fill="rgba(250, 204, 21, 0.34)" />
                </svg>
                <span class="win-nav-label">{{ folder.name }}</span>
                <span v-if="folder.totalCount > 0" class="win-nav-count">{{ folder.totalCount }}</span>
              </button>
            </div>
          </div>

          <!-- 文章子文件夹分支 -->
          <div class="win-nav-group">
            <div class="win-nav-branch-row win-nav-branch-indent">
              <button
                type="button"
                class="win-nav-chevron-btn"
                :aria-label="expandedNav.articles ? '收起文章子文件夹' : '展开文章子文件夹'"
                @click.stop="expandedNav.articles = !expandedNav.articles"
              >
                <svg class="win-chevron-svg" :class="{ open: expandedNav.articles }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6">
                  <path d="M4.5 3 7.5 6 4.5 9" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                class="win-nav-item win-nav-sub is-section-articles"
                :class="{ active: activeSection === 'articles' && !activeArticleFolderId }"
                @click="emit('navigate-articles', null)"
              >
                <svg class="win-nav-sub-ico" viewBox="0 0 20 20" fill="none">
                  <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.7 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="#059669" stroke-width="1.4" fill="rgba(52, 211, 153, 0.2)" />
                </svg>
                <span class="win-nav-label">文章</span>
                <span class="win-nav-count">{{ articleCount }}</span>
              </button>
            </div>
            <div v-show="expandedNav.articles" class="win-nav-children">
              <button
                v-for="folder in articleFolderTree"
                :key="`nav-a:${folder.id}`"
                type="button"
                class="win-nav-item win-nav-sub win-nav-leaf"
                :class="{
                  active: activeSection === 'articles' && activeArticleFolderId === folder.id,
                  'is-drop-target': dragOverTargetKey === `nav-a:${folder.id}`
                }"
                :style="{ paddingLeft: `${42 + Math.min(folder.depth, 4) * 14}px` }"
                :title="folder.name"
                @click="emit('navigate-articles', folder.id)"
                @contextmenu.prevent.stop="emit('open-folder-menu', 'article', { id: folder.id, name: folder.name, isProtected: folder.isDefault }, $event)"
                @dragover.prevent="emit('folder-drag-over', `nav-a:${folder.id}`, 'article', $event)"
                @dragleave="emit('folder-drag-leave', `nav-a:${folder.id}`)"
                @drop.prevent="emit('drop-to-folder', 'article', folder.id)"
              >
                <svg class="win-nav-sub-ico" viewBox="0 0 20 20" fill="none">
                  <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.7 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="#ca8a04" stroke-width="1.3" fill="rgba(250, 204, 21, 0.34)" />
                </svg>
                <span class="win-nav-label">{{ folder.name }}</span>
                <span v-if="folder.totalCount > 0" class="win-nav-count">{{ folder.totalCount }}</span>
              </button>
            </div>
          </div>

          <!-- 图片子文件夹分支 -->
          <div class="win-nav-group">
            <div class="win-nav-branch-row win-nav-branch-indent">
              <button
                type="button"
                class="win-nav-chevron-btn"
                :disabled="stickerNavFolders.length === 0"
                :aria-label="expandedNav.stickers ? '收起图片子文件夹' : '展开图片子文件夹'"
                @click.stop="expandedNav.stickers = !expandedNav.stickers"
              >
                <svg
                  v-if="stickerNavFolders.length > 0"
                  class="win-chevron-svg"
                  :class="{ open: expandedNav.stickers }"
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                >
                  <path d="M4.5 3 7.5 6 4.5 9" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                class="win-nav-item win-nav-sub is-section-stickers"
                :class="{ active: activeSection === 'stickers' && stickerCurrentPath === '' }"
                @click="emit('navigate-stickers', '')"
              >
                <svg class="win-nav-sub-ico" viewBox="0 0 20 20" fill="none">
                  <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.7 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="#6366f1" stroke-width="1.4" fill="rgba(129, 140, 248, 0.22)" />
                </svg>
                <span class="win-nav-label">图片</span>
                <span v-if="stickerTotalCount !== null" class="win-nav-count">{{ stickerTotalCount }}</span>
              </button>
            </div>
            <div v-show="expandedNav.stickers && stickerNavFolders.length > 0" class="win-nav-children">
              <button
                v-for="folder in stickerNavFolders"
                :key="`nav-s:${folder.path}`"
                type="button"
                class="win-nav-item win-nav-sub win-nav-leaf"
                :class="{ active: activeSection === 'stickers' && stickerCurrentPath === folder.path }"
                :style="{ paddingLeft: `${42 + Math.max(0, folder.depth - 1) * 14}px` }"
                :title="folder.path"
                @click="emit('navigate-stickers', folder.path)"
              >
                <svg class="win-nav-sub-ico" viewBox="0 0 20 20" fill="none">
                  <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.7 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="#ca8a04" stroke-width="1.3" fill="rgba(250, 204, 21, 0.34)" />
                </svg>
                <span class="win-nav-label">{{ folder.name }}</span>
                <span v-if="folder.itemCount > 0" class="win-nav-count">{{ folder.itemCount }}</span>
              </button>
            </div>
          </div>

          <!-- 书籍分支 -->
          <div class="win-nav-group">
            <div class="win-nav-branch-row win-nav-branch-indent">
              <span class="win-nav-chevron-btn is-spacer" aria-hidden="true" />
              <button
                type="button"
                class="win-nav-item win-nav-sub is-section-books"
                :class="{ active: activeSection === 'books' }"
                @click="emit('navigate-books')"
              >
                <svg class="win-nav-sub-ico" viewBox="0 0 20 20" fill="none">
                  <path d="M4 3.5h10.5A1.5 1.5 0 0 1 16 5v11.5H5.5A1.5 1.5 0 0 1 4 15V3.5Z" stroke="#d97706" stroke-width="1.4" fill="rgba(251, 191, 36, 0.24)" />
                  <path d="M7 3.5v13" stroke="#d97706" stroke-width="1.2" />
                </svg>
                <span class="win-nav-label">书籍</span>
                <span class="win-nav-count">{{ bookCount }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>
