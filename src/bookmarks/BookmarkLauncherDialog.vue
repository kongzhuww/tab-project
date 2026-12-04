<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from "vue";
import { AppWindowFrame } from "../sdk/ui";
import { useContextMenu } from "../sdk/interactions";
import { notifications } from "../sdk/notifications";
import LauncherFavicon from "../launchers/LauncherFavicon.vue";
import DawnItemDialog, { type DawnItemSavePayload } from "./DawnItemDialog.vue";
import {
  moveBoardNode,
  projectBookmarkBoard,
  readBookmarkBoardWithProgress,
  subscribeBookmarkBoard,
  type BookmarkBoardFolder,
  type BookmarkBoardLink,
  type BookmarkBoardProjection,
} from "./board-data";
import {
  cleanBookmarkTitle,
  createBookmarkFolder,
  createBookmarkLink,
  deleteBookmarkItem,
  saveBookmarkIcon,
  saveBookmarkText,
} from "./board-actions";
import { removeBookmarkIcon } from "./icon-storage";
import {
  buildCategoryTree,
  buildDawnSectionGroups,
  deriveTitleFromUrl,
  flattenCategoryOptions,
  groupSearchResultsAsSections,
  searchLauncherLinks,
  type DawnSectionGroup,
} from "./launcher-manager";

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  close: [];
}>();

const board = shallowRef<BookmarkBoardProjection>({ sources: [], folders: new Map() });
const sourceId = ref("");
const activeTopCategoryId = ref("");
const drilledFolderId = ref("");
const loading = ref(false);
const saving = ref(false);
const errorText = ref("");
const statusText = ref("");

// 搜索栏（点击放大镜图标展开，默认保持 Dawn 极简外观）
const showSearch = ref(false);
const searchQuery = ref("");
const searchScope = ref<"category" | "all">("all");
const searchInputRef = ref<HTMLInputElement | null>(null);

// 右上角菜单（☰）与图标尺寸
type TileSize = "sm" | "md" | "lg";
const tileSize = ref<TileSize>("md");
const showTopMenu = ref(false);

// 分类内联新建 / 重命名
const catFormMode = ref<"" | "create-root" | "create-child" | "rename">("");
const catFormParentId = ref("");
const catFormTarget = shallowRef<BookmarkBoardFolder | null>(null);
const catFormDraft = ref("");
const catFormError = ref("");
const catFormInputRef = ref<HTMLInputElement | null>(null);

// Dawn 添加 / 编辑项目弹窗（无遮罩非模态）
const itemDialogOpen = ref(false);
const itemDialogMode = ref<"add" | "edit">("add");
const itemDialogLink = shallowRef<BookmarkBoardLink | null>(null);
const itemDialogCategoryId = ref("");
const itemDialogPrefillUrl = ref("");
const itemDialogPrefillTitle = ref("");

// 统一轻量右键菜单（侧边栏分类 / 板块标题或空白 / 网站图标）
type ContextMenuTarget =
  | { kind: "category"; folder: BookmarkBoardFolder; isLooseRoot: boolean; x: number; y: number }
  | { kind: "section"; group: DawnSectionGroup; x: number; y: number }
  | { kind: "link"; link: BookmarkBoardLink; x: number; y: number }
  | { kind: "sidebar-blank"; x: number; y: number };

const ctxTarget = shallowRef<ContextMenuTarget | null>(null);
const ctxConfirmDelete = ref(false);

function dismissCtxMenu() {
  ctxTarget.value = null;
  ctxConfirmDelete.value = false;
}

const { menuRef: ctxMenuRef, style: ctxMenuStyle } = useContextMenu({
  visible: () => Boolean(ctxTarget.value),
  anchor: () => ctxTarget.value || { x: 0, y: 0 },
  dismiss: dismissCtxMenu,
});

// 拖拽（网站拖入左侧分类或另一个分区 / 浏览器外部拖入 URL）
const draggingLink = shallowRef<BookmarkBoardLink | null>(null);
const dropTargetId = ref("");

let generation = 0;
let mounted = true;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
let unsubscribe = () => {};

const activeSource = computed(
  () => board.value.sources.find((s) => s.id === sourceId.value) || board.value.sources[0]
);

const topCategories = computed(() => activeSource.value?.sections || []);

const activeTopCategory = computed<BookmarkBoardFolder | undefined>(() =>
  board.value.folders.get(activeTopCategoryId.value) || topCategories.value[0]
);

const currentViewFolder = computed<BookmarkBoardFolder | undefined>(() => {
  if (drilledFolderId.value) {
    const drilled = board.value.folders.get(drilledFolderId.value);
    if (drilled) return drilled;
  }
  return activeTopCategory.value;
});

const flatCategoryOptions = computed(() =>
  flattenCategoryOptions(buildCategoryTree(activeSource.value))
);

const sectionGroups = computed<DawnSectionGroup[]>(() => {
  const q = searchQuery.value.trim();
  if (q) {
    const results = searchLauncherLinks(
      activeSource.value,
      board.value.folders,
      activeTopCategoryId.value,
      q,
      searchScope.value
    );
    return groupSearchResultsAsSections(results);
  }
  return buildDawnSectionGroups(currentViewFolder.value);
});

const defaultAddCategoryId = computed(() => {
  const groups = sectionGroups.value;
  if (drilledFolderId.value && board.value.folders.has(drilledFolderId.value)) {
    return drilledFolderId.value;
  }
  const firstSub = groups.find((g) => !g.isRootGroup);
  return firstSub?.id || activeTopCategory.value?.id || "";
});

function selectTopCategory(id: string) {
  activeTopCategoryId.value = id;
  drilledFolderId.value = "";
  dismissCtxMenu();
  showTopMenu.value = false;
  if (searchQuery.value.trim() && searchScope.value === "all") {
    searchQuery.value = "";
  }
}

function drillIntoFolder(folder: BookmarkBoardFolder) {
  drilledFolderId.value = folder.id;
  dismissCtxMenu();
}

function exitDrilledFolder() {
  const parentId = currentViewFolder.value?.parentId;
  if (parentId && parentId !== activeTopCategory.value?.id && board.value.folders.has(parentId)) {
    drilledFolderId.value = parentId;
  } else {
    drilledFolderId.value = "";
  }
}

function switchSource(id: string) {
  sourceId.value = id;
  activeTopCategoryId.value = activeSource.value?.sections[0]?.id || "";
  drilledFolderId.value = "";
  showTopMenu.value = false;
}

async function refreshBoard() {
  if (!props.open) return;
  const version = ++generation;
  loading.value = true;
  errorText.value = "";
  try {
    const tree = await readBookmarkBoardWithProgress(
      undefined,
      () => !mounted || version !== generation
    );
    if (!mounted || version !== generation) return;
    board.value = projectBookmarkBoard(tree);
    if (!board.value.sources.some((s) => s.id === sourceId.value)) {
      sourceId.value =
        board.value.sources.find((s) => s.id === "1")?.id ||
        board.value.sources[0]?.id ||
        "";
    }
    if (!topCategories.value.some((s) => s.id === activeTopCategoryId.value)) {
      activeTopCategoryId.value = topCategories.value[0]?.id || "";
      drilledFolderId.value = "";
    }
    if (drilledFolderId.value && !board.value.folders.has(drilledFolderId.value)) {
      drilledFolderId.value = "";
    }
  } catch (err) {
    if (mounted && version === generation) {
      errorText.value = err instanceof Error ? err.message : "读取书签失败。";
    }
  } finally {
    if (mounted && version === generation) {
      loading.value = false;
    }
  }
}

function scheduleRefresh() {
  if (!props.open || saving.value) return;
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    void refreshBoard();
  }, 150);
}

async function runMutation<T>(fn: () => Promise<T>, tip?: string): Promise<T | undefined> {
  if (saving.value) return undefined;
  saving.value = true;
  errorText.value = "";
  statusText.value = "";
  try {
    const res = await fn();
    if (tip) statusText.value = tip;
    await refreshBoard();
    return res;
  } catch (err) {
    errorText.value = err instanceof Error ? err.message : "操作失败，请刷新核对。";
    return undefined;
  } finally {
    saving.value = false;
  }
}

// ---------- 打开 Dawn 添加 / 编辑项目弹窗 ----------
function openAddItemDialog(targetCatId?: string, prefillUrl = "", prefillTitle = "") {
  dismissCtxMenu();
  showTopMenu.value = false;
  itemDialogMode.value = "add";
  itemDialogLink.value = null;
  itemDialogCategoryId.value = targetCatId || defaultAddCategoryId.value;
  itemDialogPrefillUrl.value = prefillUrl;
  itemDialogPrefillTitle.value = prefillTitle;
  itemDialogOpen.value = true;
}

function openEditItemDialog(link: BookmarkBoardLink) {
  dismissCtxMenu();
  itemDialogMode.value = "edit";
  itemDialogLink.value = link;
  itemDialogCategoryId.value = link.parentId;
  itemDialogPrefillUrl.value = "";
  itemDialogPrefillTitle.value = "";
  itemDialogOpen.value = true;
}

async function handleItemDialogSubmit(payload: DawnItemSavePayload) {
  if (payload.mode === "add") {
    const created = await runMutation(async () => {
      const node = await createBookmarkLink(
        payload.targetCategoryId,
        payload.title,
        payload.url
      );
      if (payload.customIconAction === "set" && payload.customIconValue && node?.id) {
        const createdLink: BookmarkBoardLink = {
          kind: "link",
          id: node.id,
          parentId: payload.targetCategoryId,
          title: payload.title,
          url: payload.url,
        };
        await saveBookmarkIcon(createdLink, payload.customIconValue);
      }
      return node;
    }, `已添加「${payload.title}」`);

    if (created) {
      itemDialogOpen.value = false;
    }
    return;
  }

  const link = payload.link;
  if (!link) return;

  const ok = await runMutation(async () => {
    let workingLink = link;
    if (payload.title !== link.title) {
      await saveBookmarkText(workingLink, "title", payload.title);
      workingLink = { ...workingLink, title: payload.title };
    }
    if (payload.url !== link.url) {
      await saveBookmarkText(workingLink, "url", payload.url);
      workingLink = { ...workingLink, url: payload.url };
    }
    if (payload.customIconAction === "set" && payload.customIconValue) {
      await saveBookmarkIcon(workingLink, payload.customIconValue);
    } else if (payload.customIconAction === "clear") {
      removeBookmarkIcon(workingLink.id);
    }
    if (payload.targetCategoryId && payload.targetCategoryId !== link.parentId) {
      await moveBoardNode(link.id, payload.targetCategoryId, undefined, true, link.parentId);
    }
    return true;
  }, `已保存「${payload.title}」`);

  if (ok) {
    itemDialogOpen.value = false;
  }
}

// ---------- 分类新建 / 重命名 / 删除 ----------
function startCreateRootCategory() {
  dismissCtxMenu();
  showTopMenu.value = false;
  catFormMode.value = "create-root";
  catFormParentId.value = activeSource.value?.id || "1";
  catFormTarget.value = null;
  catFormDraft.value = "";
  catFormError.value = "";
  void nextTick(() => catFormInputRef.value?.focus());
}

function startCreateSubCategory(parentFolder?: BookmarkBoardFolder) {
  dismissCtxMenu();
  showTopMenu.value = false;
  const target = parentFolder || activeTopCategory.value;
  if (!target) return;
  catFormMode.value = "create-child";
  catFormParentId.value = target.id;
  catFormTarget.value = target;
  catFormDraft.value = "";
  catFormError.value = "";
  void nextTick(() => catFormInputRef.value?.focus());
}

function startRenameFolder(folder: BookmarkBoardFolder) {
  dismissCtxMenu();
  if (folder.id === activeSource.value?.id) return;
  catFormMode.value = "rename";
  catFormTarget.value = folder;
  catFormDraft.value = folder.title;
  catFormError.value = "";
  void nextTick(() => catFormInputRef.value?.focus());
}

function cancelCatForm() {
  catFormMode.value = "";
  catFormError.value = "";
  catFormDraft.value = "";
  catFormTarget.value = null;
}

async function submitCatForm() {
  catFormError.value = "";
  let title: string;
  try {
    title = cleanBookmarkTitle(catFormDraft.value);
  } catch (err) {
    catFormError.value = err instanceof Error ? err.message : "分类名称无效。";
    return;
  }

  if (catFormMode.value === "rename" && catFormTarget.value) {
    const folder = catFormTarget.value;
    const saved = await runMutation(
      () => saveBookmarkText(folder, "title", title),
      `已重命名为「${title}」`
    );
    if (saved) cancelCatForm();
    return;
  }

  const parentId = catFormParentId.value;
  if (!parentId) return;
  const created = await runMutation(
    () => createBookmarkFolder(parentId, title),
    `已创建分类「${title}」`
  );
  if (created?.id) {
    if (catFormMode.value === "create-root") {
      activeTopCategoryId.value = created.id;
      drilledFolderId.value = "";
    }
    cancelCatForm();
  }
}

async function confirmAndDeleteFolder(folder: BookmarkBoardFolder) {
  if (!ctxConfirmDelete.value) {
    ctxConfirmDelete.value = true;
    return;
  }
  dismissCtxMenu();
  await runMutation(async () => {
    await deleteBookmarkItem(folder);
    const cleanIcons = (f: BookmarkBoardFolder) => {
      for (const child of f.items) {
        if (child.kind === "link") removeBookmarkIcon(child.id);
        else cleanIcons(child);
      }
    };
    cleanIcons(folder);
  }, `已删除分类「${folder.title}」`);
}

async function confirmAndDeleteLink(link: BookmarkBoardLink) {
  if (!ctxConfirmDelete.value) {
    ctxConfirmDelete.value = true;
    return;
  }
  dismissCtxMenu();
  await runMutation(() => deleteBookmarkItem(link), `已删除「${link.title}」`);
}

// ---------- 右键菜单触发 ----------
function openCategoryCtxMenu(folder: BookmarkBoardFolder, event: MouseEvent) {
  event.preventDefault();
  event.stopPropagation();
  showTopMenu.value = false;
  ctxConfirmDelete.value = false;
  ctxTarget.value = {
    kind: "category",
    folder,
    isLooseRoot: folder.id === activeSource.value?.id,
    x: event.clientX,
    y: event.clientY,
  };
}

function openSidebarBlankCtxMenu(event: MouseEvent) {
  if ((event.target as HTMLElement).closest(".dl-cat-item, form, button")) return;
  event.preventDefault();
  event.stopPropagation();
  showTopMenu.value = false;
  ctxConfirmDelete.value = false;
  ctxTarget.value = { kind: "sidebar-blank", x: event.clientX, y: event.clientY };
}

function openSectionCtxMenu(group: DawnSectionGroup, event: MouseEvent) {
  event.preventDefault();
  event.stopPropagation();
  showTopMenu.value = false;
  ctxConfirmDelete.value = false;
  ctxTarget.value = { kind: "section", group, x: event.clientX, y: event.clientY };
}

function openMainBlankCtxMenu(event: MouseEvent) {
  if ((event.target as HTMLElement).closest(".dl-tile, .dl-section-head, button, input")) return;
  const fallbackGroup = sectionGroups.value[0];
  if (!fallbackGroup) return;
  openSectionCtxMenu(fallbackGroup, event);
}

function openLinkCtxMenu(link: BookmarkBoardLink, event: MouseEvent) {
  event.preventDefault();
  event.stopPropagation();
  showTopMenu.value = false;
  ctxConfirmDelete.value = false;
  ctxTarget.value = { kind: "link", link, x: event.clientX, y: event.clientY };
}

// ---------- 拖放 ----------
function onTileDragStart(link: BookmarkBoardLink, event: DragEvent) {
  draggingLink.value = link;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", link.url);
  }
}

function onTileDragEnd() {
  draggingLink.value = null;
  dropTargetId.value = "";
}

function onDropTargetOver(targetId: string, event: DragEvent) {
  if (
    !draggingLink.value &&
    !event.dataTransfer?.types?.includes("text/uri-list") &&
    !event.dataTransfer?.types?.includes("text/plain")
  ) {
    return;
  }
  event.preventDefault();
  dropTargetId.value = targetId;
}

async function onDropTargetDrop(targetId: string, event: DragEvent) {
  event.preventDefault();
  event.stopPropagation();
  dropTargetId.value = "";
  const link = draggingLink.value;
  draggingLink.value = null;
  if (link) {
    if (link.parentId !== targetId) {
      await runMutation(
        () => moveBoardNode(link.id, targetId, undefined, true, link.parentId),
        "已移动到目标分类"
      );
    }
    return;
  }
  const raw =
    event.dataTransfer?.getData("text/uri-list") ||
    event.dataTransfer?.getData("text/plain") ||
    "";
  const line = raw.split(/\r?\n/).find((s) => s.trim() && !s.startsWith("#"))?.trim() || "";
  if (/^https?:\/\//i.test(line)) {
    openAddItemDialog(targetId, line, deriveTitleFromUrl(line));
    notifications.show({
      appName: "Dawn Launcher",
      title: "已捕获拖入网址",
      message: "请核对名称与分类后点击确定添加。",
    });
  }
}

function safeHref(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    return ["http:", "https:", "ftp:", "file:"].includes(parsed.protocol) ? url : undefined;
  } catch {
    return undefined;
  }
}

function toggleSearchBar() {
  showSearch.value = !showSearch.value;
  showTopMenu.value = false;
  if (showSearch.value) {
    void nextTick(() => searchInputRef.value?.focus());
  } else {
    searchQuery.value = "";
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (!props.open || itemDialogOpen.value) return;
  if (event.isComposing || event.keyCode === 229) return;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    showSearch.value = true;
    void nextTick(() => searchInputRef.value?.focus());
    return;
  }
  if (event.key === "Escape") {
    if (ctxTarget.value) {
      event.preventDefault();
      dismissCtxMenu();
      return;
    }
    if (showTopMenu.value) {
      event.preventDefault();
      showTopMenu.value = false;
      return;
    }
    if (catFormMode.value) {
      event.preventDefault();
      cancelCatForm();
      return;
    }
    if (showSearch.value) {
      event.preventDefault();
      toggleSearchBar();
      return;
    }
    event.preventDefault();
    emit("close");
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      void refreshBoard();
    } else {
      dismissCtxMenu();
      showTopMenu.value = false;
      itemDialogOpen.value = false;
      catFormMode.value = "";
    }
  },
  { immediate: true }
);

onMounted(() => {
  unsubscribe = subscribeBookmarkBoard(scheduleRefresh);
  window.addEventListener("keydown", handleKeydown);
});

onUnmounted(() => {
  mounted = false;
  ++generation;
  clearTimeout(refreshTimer);
  unsubscribe();
  window.removeEventListener("keydown", handleKeydown);
});
</script>

<template>
  <Teleport to="body">
    <AppWindowFrame
      v-if="open"
      id="bookmark-launcher-workspace"
      window-id="bookmark-launcher"
      title="Dawn Launcher"
      :visible="open"
      :default-width="860"
      :default-height="580"
      :min-width="520"
      :min-height="380"
      :show-minimize="false"
      :show-maximize="false"
      custom-class="lw-dawn-launcher-window"
      @close="emit('close')"
    >
      <template #title>
        <span class="dl-window-title">Dawn Launcher</span>
      </template>

      <template #header-actions>
        <div class="dl-header-icons" @pointerdown.stop>
          <button
            type="button"
            class="dl-head-icon-btn"
            title="添加网站"
            aria-label="添加网站"
            :disabled="saving"
            @click="openAddItemDialog()"
          >
            <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
              <path d="M8 3.2v9.6M3.2 8h9.6" />
            </svg>
          </button>

          <button
            type="button"
            class="dl-head-icon-btn"
            :class="{ active: showSearch }"
            title="搜索网站 (Ctrl/⌘+K)"
            aria-label="搜索网站"
            @click="toggleSearchBar"
          >
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
              <circle cx="7" cy="7" r="4.5" />
              <path d="M10.4 10.4 13.5 13.5" />
            </svg>
          </button>

          <div class="dl-menu-anchor">
            <button
              type="button"
              class="dl-head-icon-btn"
              :class="{ active: showTopMenu }"
              title="菜单与视图设置"
              aria-label="菜单与视图设置"
              @click="showTopMenu = !showTopMenu"
            >
              <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
                <path d="M2.8 4.5h10.4M2.8 8h10.4M2.8 11.5h10.4" />
              </svg>
            </button>

            <div v-if="showTopMenu" class="dl-dropdown-menu" @click.stop>
              <button type="button" class="dl-drop-item" @click="openAddItemDialog()">
                + 添加网站
              </button>
              <button type="button" class="dl-drop-item" @click="startCreateRootCategory()">
                + 新建一级分类
              </button>
              <button
                v-if="activeTopCategory && activeTopCategory.id !== activeSource?.id"
                type="button"
                class="dl-drop-item"
                @click="startCreateSubCategory(activeTopCategory)"
              >
                + 新建子分类（到「{{ activeTopCategory.title }}」）
              </button>
              <div class="dl-drop-sep"></div>
              <div class="dl-drop-label">图标大小</div>
              <div class="dl-drop-sizes">
                <button
                  v-for="sz in (['sm', 'md', 'lg'] as const)"
                  :key="sz"
                  type="button"
                  class="dl-size-pill"
                  :class="{ active: tileSize === sz }"
                  @click="tileSize = sz"
                >
                  {{ sz === "sm" ? "小" : sz === "md" ? "中" : "大" }}
                </button>
              </div>
              <template v-if="board.sources.length > 1">
                <div class="dl-drop-sep"></div>
                <div class="dl-drop-label">书签来源</div>
                <button
                  v-for="src in board.sources"
                  :key="src.id"
                  type="button"
                  class="dl-drop-item"
                  :class="{ active: src.id === activeSource?.id }"
                  @click="switchSource(src.id)"
                >
                  {{ src.id === activeSource?.id ? "✓ " : "" }}{{ src.title }}
                </button>
              </template>
              <div class="dl-drop-sep"></div>
              <button type="button" class="dl-drop-item" @click="showTopMenu = false; refreshBoard()">
                ↻ 刷新浏览器书签
              </button>
            </div>
          </div>
        </div>
      </template>

      <div class="dl-body" @click="showTopMenu = false">
        <!-- 左侧：简洁分类导航栏 -->
        <aside
          class="dl-sidebar"
          aria-label="一级分类"
          @contextmenu="openSidebarBlankCtxMenu"
        >
          <div class="dl-cat-list">
            <button
              v-for="cat in topCategories"
              :key="cat.id"
              type="button"
              class="dl-cat-item"
              :class="{
                active: activeTopCategory?.id === cat.id,
                'drop-hover': dropTargetId === cat.id,
              }"
              @click="selectTopCategory(cat.id)"
              @contextmenu="openCategoryCtxMenu(cat, $event)"
              @dragover="onDropTargetOver(cat.id, $event)"
              @dragleave="dropTargetId === cat.id && (dropTargetId = '')"
              @drop="onDropTargetDrop(cat.id, $event)"
            >
              <span class="dl-cat-label">{{ cat.title }}</span>
              <span class="dl-cat-chevron" aria-hidden="true">›</span>
            </button>
          </div>

          <form
            v-if="catFormMode"
            class="dl-cat-form"
            @submit.prevent="submitCatForm"
          >
            <div class="dl-cat-form-hint">
              {{
                catFormMode === "rename"
                  ? `重命名「${catFormTarget?.title || ""}」`
                  : catFormMode === "create-child"
                    ? `新建子分类（${catFormTarget?.title || ""}）`
                    : "新建一级分类"
              }}
            </div>
            <input
              ref="catFormInputRef"
              v-model="catFormDraft"
              type="text"
              class="dl-cat-input"
              maxlength="100"
              placeholder="输入名称回车保存"
              :disabled="saving"
            />
            <p v-if="catFormError" class="dl-cat-err">{{ catFormError }}</p>
            <div class="dl-cat-form-btns">
              <button type="submit" class="dl-mini-btn primary" :disabled="saving">保存</button>
              <button type="button" class="dl-mini-btn" :disabled="saving" @click="cancelCatForm">
                取消
              </button>
            </div>
          </form>

          <button
            v-else
            type="button"
            class="dl-sidebar-add"
            title="新建一级分类"
            :disabled="saving"
            @click="startCreateRootCategory"
          >
            + 新建分类
          </button>
        </aside>

        <!-- 右侧：Dawn Launcher 风格分组网格工作区 -->
        <main class="dl-main" @contextmenu="openMainBlankCtxMenu">
          <!-- 展开的搜索栏 -->
          <div v-if="showSearch" class="dl-search-bar">
            <input
              ref="searchInputRef"
              v-model="searchQuery"
              type="search"
              class="dl-search-input"
              placeholder="搜索网站名称或网址…"
              aria-label="搜索网站"
            />
            <button
              type="button"
              class="dl-scope-btn"
              @click="searchScope = searchScope === 'all' ? 'category' : 'all'"
            >
              {{ searchScope === "all" ? "全部分类" : "当前分类" }}
            </button>
            <button type="button" class="dl-search-close" @click="toggleSearchBar">✕</button>
          </div>

          <!-- 深层子文件夹面包屑（仅钻取 3 级以下目录时显示） -->
          <div v-if="drilledFolderId && currentViewFolder" class="dl-drill-bar">
            <button type="button" class="dl-mini-btn" @click="exitDrilledFolder">
              ‹ 返回上级
            </button>
            <span class="dl-drill-path">{{ currentViewFolder.path }}</span>
          </div>

          <div v-if="errorText || statusText" class="dl-toast" :class="{ error: !!errorText }">
            <span>{{ errorText || statusText }}</span>
            <button type="button" class="dl-toast-close" @click="errorText = ''; statusText = ''">✕</button>
          </div>

          <div class="dl-scroll">
            <div v-if="loading && !board.sources.length" class="dl-empty">
              正在读取书签…
            </div>

            <template v-else-if="sectionGroups.length">
              <section
                v-for="group in sectionGroups"
                :key="group.id"
                class="dl-section"
                :class="{ 'drop-hover': dropTargetId === group.id }"
                @contextmenu="openSectionCtxMenu(group, $event)"
                @dragover="onDropTargetOver(group.id, $event)"
                @dragleave="dropTargetId === group.id && (dropTargetId = '')"
                @drop="onDropTargetDrop(group.id, $event)"
              >
                <header class="dl-section-head">
                  <h3 class="dl-section-title">{{ group.title }}</h3>
                  <div class="dl-section-hover-actions">
                    <button
                      type="button"
                      class="dl-sec-act"
                      :title="`添加网站到「${group.title}」`"
                      @click="openAddItemDialog(group.id)"
                    >
                      + 添加网站
                    </button>
                  </div>
                </header>

                <div
                  v-if="group.links.length || group.nestedFolders.length"
                  class="dl-grid"
                  :class="`size-${tileSize}`"
                >
                  <!-- 嵌套子文件夹（若存在 3 级文件夹，保持可直接点入） -->
                  <button
                    v-for="nested in group.nestedFolders"
                    :key="nested.id"
                    type="button"
                    class="dl-tile dl-folder-tile"
                    :title="nested.title"
                    @click="drillIntoFolder(nested)"
                    @dragover="onDropTargetOver(nested.id, $event)"
                    @drop="onDropTargetDrop(nested.id, $event)"
                  >
                    <div class="dl-tile-icon dl-folder-badge" aria-hidden="true">📁</div>
                    <span class="dl-tile-label">{{ nested.title }}</span>
                  </button>

                  <!-- 网站图标项 -->
                  <a
                    v-for="link in group.links"
                    :key="link.id"
                    class="dl-tile"
                    :href="safeHref(link.url)"
                    target="_blank"
                    rel="noopener noreferrer"
                    :title="`${link.title}\n${link.url}`"
                    draggable="true"
                    @dragstart="onTileDragStart(link, $event)"
                    @dragend="onTileDragEnd"
                    @contextmenu="openLinkCtxMenu(link, $event)"
                  >
                    <div class="dl-tile-icon">
                      <LauncherFavicon :link="link" />
                    </div>
                    <span class="dl-tile-label">{{ link.title }}</span>
                  </a>
                </div>

                <p v-else class="dl-section-empty">
                  暂无网站，
                  <button type="button" class="dl-link-btn" @click="openAddItemDialog(group.id)">
                    点击添加
                  </button>
                  或拖入网址
                </p>
              </section>
            </template>

            <div v-else class="dl-empty">
              <p v-if="searchQuery.trim()">未找到匹配「{{ searchQuery.trim() }}」的网站</p>
              <p v-else>暂无分类或网站，右键空白处或点击右上角「+」开始添加</p>
            </div>
          </div>
        </main>
      </div>
    </AppWindowFrame>

    <!-- 右键上下文菜单（无遮罩，使用 SDK useContextMenu 自动避让边缘） -->
    <div
      v-if="ctxTarget"
      ref="ctxMenuRef"
      class="folder-menu dl-ctx-menu"
      role="menu"
      :style="ctxMenuStyle"
      @pointerdown.stop
      @contextmenu.prevent.stop
    >
      <template v-if="ctxTarget.kind === 'link'">
        <a
          class="dl-ctx-item"
          :href="safeHref(ctxTarget.link.url)"
          target="_blank"
          rel="noopener noreferrer"
          @click="dismissCtxMenu"
        >
          打开网站
        </a>
        <button type="button" class="dl-ctx-item" @click="openEditItemDialog(ctxTarget.link)">
          编辑项目
        </button>
        <button
          type="button"
          class="dl-ctx-item danger"
          :class="{ 'is-confirming': ctxConfirmDelete }"
          @click="confirmAndDeleteLink(ctxTarget.link)"
        >
          {{ ctxConfirmDelete ? "确定删除此网站？" : "删除项目" }}
        </button>
      </template>

      <template v-else-if="ctxTarget.kind === 'section'">
        <button
          type="button"
          class="dl-ctx-item"
          @click="openAddItemDialog(ctxTarget.group.id)"
        >
          添加网站到「{{ ctxTarget.group.title }}」
        </button>
        <button
          v-if="activeTopCategory && activeTopCategory.id !== activeSource?.id"
          type="button"
          class="dl-ctx-item"
          @click="startCreateSubCategory(activeTopCategory)"
        >
          新建子分类
        </button>
        <template v-if="!ctxTarget.group.isRootGroup && board.folders.get(ctxTarget.group.id)">
          <button
            type="button"
            class="dl-ctx-item"
            @click="startRenameFolder(board.folders.get(ctxTarget.group.id)!)"
          >
            重命名「{{ ctxTarget.group.title }}」
          </button>
          <button
            type="button"
            class="dl-ctx-item danger"
            :class="{ 'is-confirming': ctxConfirmDelete }"
            @click="confirmAndDeleteFolder(board.folders.get(ctxTarget.group.id)!)"
          >
            {{ ctxConfirmDelete ? `确认删除及 ${board.folders.get(ctxTarget.group.id)!.count} 个书签？` : "删除此子分类" }}
          </button>
        </template>
      </template>

      <template v-else-if="ctxTarget.kind === 'category'">
        <button
          type="button"
          class="dl-ctx-item"
          @click="openAddItemDialog(ctxTarget.folder.id)"
        >
          添加网站到此分类
        </button>
        <button
          v-if="!ctxTarget.isLooseRoot"
          type="button"
          class="dl-ctx-item"
          @click="startCreateSubCategory(ctxTarget.folder)"
        >
          新建子分类
        </button>
        <button
          v-if="!ctxTarget.isLooseRoot"
          type="button"
          class="dl-ctx-item"
          @click="startRenameFolder(ctxTarget.folder)"
        >
          重命名分类
        </button>
        <button
          v-if="!ctxTarget.isLooseRoot"
          type="button"
          class="dl-ctx-item danger"
          :class="{ 'is-confirming': ctxConfirmDelete }"
          @click="confirmAndDeleteFolder(ctxTarget.folder)"
        >
          {{ ctxConfirmDelete ? `确认删除及 ${ctxTarget.folder.count} 个书签？` : "删除分类" }}
        </button>
      </template>

      <template v-else-if="ctxTarget.kind === 'sidebar-blank'">
        <button type="button" class="dl-ctx-item" @click="startCreateRootCategory()">
          新建分类
        </button>
      </template>
    </div>

    <!-- Dawn 风格添加 / 编辑项目窗口（无遮罩非模态） -->
    <DawnItemDialog
      :open="itemDialogOpen"
      :mode="itemDialogMode"
      :link="itemDialogLink"
      :default-category-id="itemDialogCategoryId"
      :prefill-url="itemDialogPrefillUrl"
      :prefill-title="itemDialogPrefillTitle"
      :categories="flatCategoryOptions"
      :saving="saving"
      @close="itemDialogOpen = false"
      @submit="handleItemDialogSubmit"
    />
  </Teleport>
</template>

<style scoped>
:global(.lw-dawn-launcher-window.lw-window-frame),
:global(.lw-dawn-launcher-window.lw-window-frame.is-active),
:global(.lw-dawn-launcher-window.lw-window-frame.workspace-focused) {
  border-color: var(--border) !important;
  box-shadow: 0 16px 42px rgba(0, 0, 0, 0.16), 0 0 0 1px var(--border) !important;
}

.dl-window-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--heading);
  letter-spacing: -0.01em;
}

.dl-header-icons {
  display: flex;
  align-items: center;
  gap: 4px;
}
.dl-head-icon-btn {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}
.dl-head-icon-btn:hover:not(:disabled),
.dl-head-icon-btn.active {
  background: color-mix(in srgb, var(--text) 8%, transparent);
  color: var(--heading);
}
.dl-head-icon-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.dl-menu-anchor {
  position: relative;
}
.dl-dropdown-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  width: 205px;
  padding: 6px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--panel);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 40;
}
.dl-drop-item {
  width: 100%;
  border: 0;
  border-radius: 7px;
  padding: 6px 9px;
  background: transparent;
  color: var(--text);
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.dl-drop-item:hover,
.dl-drop-item.active {
  background: color-mix(in srgb, var(--text) 7%, transparent);
  color: var(--heading);
}
.dl-drop-sep {
  height: 1px;
  background: var(--border);
  margin: 4px 2px;
}
.dl-drop-label {
  padding: 2px 9px;
  font-size: 11px;
  color: var(--muted);
}
.dl-drop-sizes {
  display: flex;
  gap: 4px;
  padding: 2px 8px 4px;
}
.dl-size-pill {
  flex: 1;
  height: 24px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 11px;
  cursor: pointer;
}
.dl-size-pill.active {
  background: var(--primary, #0284c7);
  border-color: var(--primary, #0284c7);
  color: #ffffff;
  font-weight: 600;
}

/* 主体布局：左窄分类栏 + 右分组图标工作区 */
.dl-body {
  display: grid;
  grid-template-columns: 158px minmax(0, 1fr);
  flex: 1;
  min-height: 0;
  background: var(--panel);
  color: var(--text);
}

.dl-sidebar {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 10px 8px;
  border-right: 1px solid var(--border);
  background: var(--panel);
}
.dl-cat-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.dl-cat-item {
  width: 100%;
  height: 36px;
  padding: 0 10px 0 12px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  cursor: pointer;
  text-align: left;
  transition: background 0.14s ease, color 0.14s ease;
}
.dl-cat-item:hover {
  background: color-mix(in srgb, var(--text) 6%, transparent);
}
.dl-cat-item.active {
  background: color-mix(in srgb, var(--text) 10%, var(--surface));
  color: var(--heading);
  font-weight: 600;
}
.dl-cat-item.drop-hover {
  border-color: var(--primary, #0284c7);
  background: color-mix(in srgb, var(--primary, #0284c7) 14%, var(--surface));
}
.dl-cat-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dl-cat-chevron {
  font-size: 15px;
  color: var(--muted);
  line-height: 1;
  flex: none;
}
.dl-sidebar-add {
  margin-top: 8px;
  height: 30px;
  border-radius: 8px;
  border: 1px dashed var(--border);
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}
.dl-sidebar-add:hover:not(:disabled) {
  border-color: var(--primary, #0284c7);
  color: var(--heading);
}

.dl-cat-form {
  margin-top: 8px;
  padding: 8px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dl-cat-form-hint {
  font-size: 11px;
  font-weight: 600;
  color: var(--heading);
}
.dl-cat-input {
  width: 100%;
  box-sizing: border-box;
  height: 28px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  font-size: 12px;
  outline: none;
}
.dl-cat-input:focus {
  border-color: var(--primary, #0284c7);
}
.dl-cat-err {
  margin: 0;
  font-size: 11px;
  color: #ef4444;
}
.dl-cat-form-btns {
  display: flex;
  gap: 4px;
}

/* 右侧工作区 */
.dl-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: 12px 18px;
  gap: 10px;
}

.dl-search-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
}
.dl-search-input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text);
  font-size: 12.5px;
}
.dl-scope-btn {
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: 2px 8px;
  background: var(--panel);
  color: var(--muted);
  font-size: 11px;
  cursor: pointer;
}
.dl-search-close {
  border: 0;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  font-size: 12px;
  padding: 2px 4px;
}

.dl-drill-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--muted);
}
.dl-drill-path {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dl-toast {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 12px;
  background: color-mix(in srgb, var(--primary, #0284c7) 10%, var(--surface));
  border: 1px solid color-mix(in srgb, var(--primary, #0284c7) 30%, var(--border));
  color: var(--heading);
}
.dl-toast.error {
  background: color-mix(in srgb, #ef4444 10%, var(--surface));
  border-color: color-mix(in srgb, #ef4444 38%, var(--border));
}
.dl-toast-close {
  border: 0;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  font-size: 12px;
}

.dl-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-right: 4px;
}

.dl-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
  border-radius: 10px;
  padding: 4px;
  transition: background 0.14s ease;
}
.dl-section.drop-hover {
  background: color-mix(in srgb, var(--primary, #0284c7) 8%, transparent);
}
.dl-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 4px;
}
.dl-section-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--heading);
}
.dl-section-hover-actions {
  opacity: 0;
  transition: opacity 0.14s ease;
}
.dl-section:hover .dl-section-hover-actions {
  opacity: 1;
}
.dl-sec-act {
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 2px 8px;
  background: var(--surface);
  color: var(--muted);
  font-size: 11px;
  cursor: pointer;
}
.dl-sec-act:hover {
  color: var(--heading);
  border-color: var(--primary, #0284c7);
}

/* Dawn Launcher 极简无边框图标网格 */
.dl-grid {
  display: grid;
  gap: 8px 6px;
}
.dl-grid.size-sm {
  grid-template-columns: repeat(auto-fill, minmax(74px, 1fr));
}
.dl-grid.size-md {
  grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
}
.dl-grid.size-lg {
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
}

.dl-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 8px 4px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--text);
  text-decoration: none;
  cursor: pointer;
  transition: background 0.14s ease, transform 0.14s ease;
}
.dl-tile:hover {
  background: color-mix(in srgb, var(--text) 7%, transparent);
}
.dl-tile:active {
  transform: scale(0.97);
}

.dl-tile-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  overflow: hidden;
  display: grid;
  place-items: center;
  flex: none;
}
.dl-grid.size-sm .dl-tile-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
}
.dl-grid.size-lg .dl-tile-icon {
  width: 52px;
  height: 52px;
  border-radius: 12px;
}
.dl-tile-icon :deep(img),
.dl-tile-icon :deep(.launcher-favicon-fallback) {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.dl-folder-badge {
  background: var(--surface);
  border: 1px solid var(--border);
  font-size: 22px;
}

.dl-tile-label {
  width: 100%;
  text-align: center;
  font-size: 12px;
  line-height: 1.3;
  color: var(--text);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}

.dl-section-empty {
  margin: 0;
  padding: 8px 6px;
  font-size: 12px;
  color: var(--muted);
}
.dl-link-btn {
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--primary, #0284c7);
  font-size: 12px;
  cursor: pointer;
  text-decoration: underline;
}

.dl-empty {
  min-height: 180px;
  display: grid;
  place-items: center;
  color: var(--muted);
  font-size: 12.5px;
  text-align: center;
}

.dl-mini-btn {
  flex: 1;
  height: 26px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  font-size: 11px;
  cursor: pointer;
}
.dl-mini-btn.primary {
  background: var(--primary, #0284c7);
  border-color: var(--primary, #0284c7);
  color: #ffffff;
}

/* 右键上下文菜单 */
.dl-ctx-menu {
  z-index: 200;
  min-width: 164px;
  padding: 5px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--panel);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.18);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dl-ctx-item {
  display: block;
  width: 100%;
  box-sizing: border-box;
  border: 0;
  border-radius: 7px;
  padding: 7px 10px;
  background: transparent;
  color: var(--text);
  font-size: 12px;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}
.dl-ctx-item:hover {
  background: color-mix(in srgb, var(--text) 7%, transparent);
  color: var(--heading);
}
.dl-ctx-item.danger {
  color: #ef4444;
}
.dl-ctx-item.danger.is-confirming {
  background: #ef4444;
  color: #ffffff;
}

@media (max-width: 640px) {
  .dl-body {
    grid-template-columns: 124px minmax(0, 1fr);
  }
  .dl-main {
    padding: 10px 12px;
  }
}
</style>
