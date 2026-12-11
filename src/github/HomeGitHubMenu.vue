<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import BoardContextMenuShell from "../launcher/BoardContextMenuShell.vue";
import LauncherMoveMenu from "../launcher/LauncherMoveMenu.vue";
import type { MoveTreeNode } from "../launcher/move-tree";
import { BOOK_CREATE_NODE_ID, addExternalLinkToBook, buildBookMenuTree, createBookFromExternalLink, initBookmarkBooksStore } from "../bookmarks/bookmark-books";
import { InlineEditStatus, InlineTitleInput, useInlineTitleEdit } from "../sdk/interactions";
import { notifications } from "../sdk/notifications";
import { gitHubService, type GitHubRawRepo } from "../services/github.service";
import { githubRepoDetailController } from "./repo-detail-store";
import { parseFolderHierarchy } from "./github-stars-helpers";
import type { HomeGitHubFolderNode } from "./home-stars-tree";
import { UNGROUPED_SECTION_NAME } from "./local-star-groups";
import type { GitHubFolderSize } from "./star-order-store";

const props = withDefaults(
  defineProps<{
    target: {
      repo?: GitHubRawRepo;
      folder?: HomeGitHubFolderNode;
      sectionName?: string;
      blankSectionName?: string;
      blankParentTitle?: string;
      fromListId?: string;
      x: number;
      y: number;
    };
    destinations?: { id: string; name: string; disabled?: boolean }[];
    /** 仓库移动：分区 → 文件夹 → 子文件夹 */
    moveTree?: MoveTreeNode[];
    hasGroups?: boolean;
    folderSize?: GitHubFolderSize;
    canDeleteSection?: boolean;
  }>(),
  {
    destinations: () => [],
    moveTree: () => [],
    hasGroups: false,
    folderSize: "small",
    canDeleteSection: true,
  }
);

const emit = defineEmits<{
  close: [];
  toggleSize: [folderId: string];
  folderCreated: [folderId: string, size: GitHubFolderSize];
}>();

const flyout = ref(false);
const bookFlyout = ref(false);
const confirming = ref(false);
const busy = ref(false);
const actionError = ref("");
const bookNodes = computed(() => buildBookMenuTree());

watch(flyout, (open) => { if (open) bookFlyout.value = false; });
watch(bookFlyout, (open) => { if (open) flyout.value = false; });
onMounted(() => { void initBookmarkBooksStore(); });
const creationSize = ref<GitHubFolderSize>("small");
const shellRef = ref<{ canDismiss: boolean } | null>(null);
const liveSectionName = ref(props.target.sectionName || "");
const displayTitle = ref(
  props.target.folder?.title || props.target.sectionName || props.target.repo?.full_name || ""
);

const detachedError = (message: string) =>
  notifications.show({ appName: "GitHub 星标", title: "保存未完成", message });

const titleEdit = useInlineTitleEdit<{
  folder?: HomeGitHubFolderNode;
  sectionName?: string;
}>({
  save: async (target, draft) => {
    const trimmed = draft.trim();
    if (target.sectionName) {
      if (!trimmed || trimmed.length > 30 || ["全部", "未分类", UNGROUPED_SECTION_NAME].includes(trimmed)) {
        throw new Error("请输入 1-30 字的板块名称，不能使用系统保留名称。");
      }
      const res = await gitHubService.renameSectionDirect(target.sectionName, trimmed);
      if (!res.ok) throw new Error(res.error || "重命名板块失败。");
      return res.name || trimmed;
    }

    const folder = target.folder!;
    if (!trimmed || trimmed.length > 100 || ["全部", "未分类", UNGROUPED_SECTION_NAME].includes(trimmed)) {
      throw new Error("请输入 1-100 字的文件夹名称，不能使用系统保留名称。");
    }
    if (/[/／]/.test(trimmed)) {
      throw new Error("文件夹名称不能包含“/”。");
    }
    const parsed = parseFolderHierarchy(folder.fullTitle);
    const hasParent = Boolean(parsed && folder.title === parsed.childName);
    const nextFull = hasParent && parsed ? `${parsed.parentPrefix}/${trimmed}` : trimmed;
    const res = await gitHubService.renameLocalFolderDirect(folder.list.id, nextFull);
    if (!res.ok) throw new Error(res.error || "重命名文件夹失败。");
    return trimmed;
  },
  apply: (target, saved) => {
    displayTitle.value = saved;
    if (target.sectionName) {
      liveSectionName.value = saved;
    }
  },
  detachedError,
});

const folderCreation = useInlineTitleEdit<{ sectionName: string; parentTitle?: string }>({
  save: async (target, draft) => {
    const trimmed = draft.trim();
    if (!trimmed || trimmed.length > 100 || ["全部", "未分类", UNGROUPED_SECTION_NAME].includes(trimmed)) {
      throw new Error("请输入 1-100 字的文件夹名称，不能使用系统保留名称。");
    }
    if (/[/／]/.test(trimmed)) {
      throw new Error("文件夹名称不能包含“/”。");
    }
    const fullName = target.parentTitle ? `${target.parentTitle}/${trimmed}` : trimmed;
    const res = await gitHubService.createLocalFolderDirect(fullName, target.sectionName);
    if (!res.ok) throw new Error(res.error || "创建文件夹失败。");
    if (res.id) {
      emit("folderCreated", res.id, creationSize.value);
    }
    return trimmed;
  },
  apply: () => {
    emit("close");
  },
  detachedError,
});

const locked = computed(() => busy.value || titleEdit.busy.value || folderCreation.busy.value);
const editing = computed(() => titleEdit.editing.value || folderCreation.editing.value);
const actionsBlocked = computed(() => locked.value || editing.value);
const canDismiss = computed(() => shellRef.value?.canDismiss ?? (!locked.value && !editing.value));
defineExpose({ canDismiss });

function startRename() {
  if (actionsBlocked.value) return;
  if (props.target.folder) {
    confirming.value = false;
    folderCreation.reset();
    titleEdit.start({ folder: props.target.folder }, displayTitle.value);
    return;
  }
  if (liveSectionName.value) {
    confirming.value = false;
    folderCreation.reset();
    titleEdit.start({ sectionName: liveSectionName.value }, displayTitle.value);
  }
}

function startCreateFolder(size: GitHubFolderSize = "small") {
  if (actionsBlocked.value) return;
  const sectionName = liveSectionName.value || props.target.blankSectionName;
  if (!sectionName) return;
  confirming.value = false;
  titleEdit.reset();
  creationSize.value = size;
  folderCreation.start({ sectionName, parentTitle: props.target.blankParentTitle }, "");
}

function handleToggleSize(folderId: string) {
  if (actionsBlocked.value) return;
  emit("toggleSize", folderId);
  emit("close");
}

async function moveTo(destId: string) {
  if (actionsBlocked.value) return;
  busy.value = true;
  actionError.value = "";
  try {
    if (props.target.repo) {
      const fromId = props.target.fromListId || null;
      const toId = destId === UNGROUPED_SECTION_NAME ? null : destId;
      const res = await gitHubService.moveRepoBetweenListsDirect(props.target.repo.full_name, fromId, toId);
      if (!res.ok) throw new Error(res.error || "移动仓库失败。");
      emit("close");
      return;
    }
    if (props.target.folder) {
      const res = await gitHubService.moveFolderToSectionDirect(props.target.folder.list.id, destId);
      if (!res.ok) throw new Error(res.error || "移动文件夹失败。");
      emit("close");
    }
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : "移动失败，请刷新核对。";
  } finally {
    busy.value = false;
  }
}

function openExternal() {
  const url = props.target.repo?.html_url;
  if (!url || actionsBlocked.value) return;
  emit("close");
  window.open(url, "_blank", "noopener,noreferrer");
}

function openDetail() {
  const repo = props.target.repo;
  if (!repo || actionsBlocked.value) return;
  emit("close");
  githubRepoDetailController.open(repo.full_name, undefined, repo);
}

async function moveToUngrouped() {
  const repo = props.target.repo;
  if (!repo || !props.hasGroups || actionsBlocked.value) return;
  busy.value = true;
  actionError.value = "";
  try {
    await gitHubService.clearRepoLists(repo.full_name);
    emit("close");
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : "移出失败。";
  } finally {
    busy.value = false;
  }
}

async function removeFolder() {
  const folder = props.target.folder;
  if (!folder || actionsBlocked.value) return;
  if (!confirming.value) {
    confirming.value = true;
    return;
  }
  busy.value = true;
  actionError.value = "";
  try {
    const res = await gitHubService.deleteLocalFolderDirect(folder.list.id);
    if (!res.ok) throw new Error(res.error || "删除文件夹失败。");
    emit("close");
  } catch (err) {
    confirming.value = false;
    actionError.value = err instanceof Error ? err.message : "删除文件夹失败。";
  } finally {
    busy.value = false;
  }
}

async function removeSection() {
  if (!liveSectionName.value || !props.canDeleteSection || actionsBlocked.value) return;
  if (!confirming.value) {
    confirming.value = true;
    return;
  }
  busy.value = true;
  actionError.value = "";
  try {
    const res = await gitHubService.deleteSectionDirect(liveSectionName.value);
    if (!res.ok) throw new Error(res.error || "删除板块失败。");
    emit("close");
  } catch (err) {
    confirming.value = false;
    actionError.value = err instanceof Error ? err.message : "删除板块失败。";
  } finally {
    busy.value = false;
  }
}

async function handleBookMenuSelect(selectionId: string) {
  const repo = props.target.repo;
  if (!repo || actionsBlocked.value) return;
  const repoUrl = repo.html_url || `https://github.com/${repo.full_name}`;
  busy.value = true;
  actionError.value = "";
  try {
    if (selectionId === BOOK_CREATE_NODE_ID) {
      const { bookTitle } = await createBookFromExternalLink({ title: repo.full_name, url: repoUrl });
      notifications.show({
        appName: "书籍",
        title: "已创建书籍",
        message: `${repo.full_name} → ${bookTitle}`,
      });
    } else {
      const { bookTitle } = await addExternalLinkToBook(selectionId, { title: repo.full_name, url: repoUrl });
      notifications.show({
        appName: "书籍",
        title: "已添加到书籍",
        message: `${repo.full_name} → ${bookTitle}`,
      });
    }
    emit("close");
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : "书籍操作失败。";
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <BoardContextMenuShell
    ref="shellRef"
    :anchor="target"
    :locked="locked"
    :editing="editing"
    :flyout-open="flyout || bookFlyout"
    :error="actionError"
    :show-title-editor="Boolean(target.folder || target.sectionName)"
    :title="displayTitle"
    :fallback-title="target.repo?.full_name || '星标操作'"
    :title-editing="titleEdit.editing.value"
    :title-draft="titleEdit.draft.value"
    :title-busy="titleEdit.busy.value"
    :title-revision="titleEdit.revision.value"
    :title-failed="titleEdit.failed.value"
    :title-message="titleEdit.message.value"
    :title-maxlength="target.sectionName ? 30 : 100"
    @update:title-draft="titleEdit.draft.value = $event"
    @start-title="startRename"
    @commit-title="titleEdit.commit"
    @cancel-title="titleEdit.cancel"
    @close="emit('close')"
  >
    <template #default="{ menuLeft, menuTop }">
      <template v-if="target.sectionName">
        <button type="button" :disabled="actionsBlocked" @click="startRename">重命名板块</button>
        <button type="button" :disabled="actionsBlocked" @click="startCreateFolder('small')">新建文件夹</button>
        <div v-if="folderCreation.editing.value" class="link-menu-header">
          <InlineTitleInput
            v-model="folderCreation.draft.value"
            :busy="folderCreation.busy.value"
            :revision="folderCreation.revision.value"
            :aria-invalid="folderCreation.failed.value || undefined"
            class="link-menu-title-input"
            maxlength="100"
            placeholder="输入文件夹名称"
            @commit="folderCreation.commit"
            @cancel="folderCreation.cancel"
          />
          <InlineEditStatus :message="folderCreation.message.value" :failed="folderCreation.failed.value" />
        </div>
        <button
          type="button"
          class="danger"
          :class="{ 'is-confirming': confirming }"
          :disabled="actionsBlocked || !canDeleteSection"
          :title="canDeleteSection ? '删除此板块（里面的文件夹将合并至默认板块）' : '至少保留一个自定义板块'"
          @click="removeSection"
        >
          {{ confirming ? `确定删除板块「${displayTitle}」？` : "删除板块" }}
        </button>
      </template>

      <template v-else-if="target.folder">
        <button type="button" :disabled="actionsBlocked" @click="startRename">重命名收藏夹</button>
        <button type="button" :disabled="actionsBlocked" @click="handleToggleSize(target.folder.list.id)">
          {{ folderSize === "small" ? "扩大为大收藏夹" : "收缩为中收藏夹" }}
        </button>
        <LauncherMoveMenu
          v-model:open="flyout"
          :visible="true"
          :disabled="actionsBlocked || !destinations.length"
          label="移动到分区"
          :items="destinations"
          :x="menuLeft"
          :y="menuTop"
          :vertical-budget="240"
          empty-text="暂无其他分区"
          @select="moveTo"
        />
        <button
          type="button"
          class="danger"
          :class="{ 'is-confirming': confirming }"
          :disabled="actionsBlocked"
          @click="removeFolder"
        >
          {{ confirming ? `确定删除文件夹「${displayTitle}」？` : "删除文件夹" }}
        </button>
      </template>

      <template v-else-if="target.repo">
        <LauncherMoveMenu
          v-model:open="flyout"
          :visible="true"
          :disabled="actionsBlocked || !moveTree.length"
          label="移动到"
          :tree="moveTree"
          :x="menuLeft"
          :y="menuTop"
          :vertical-budget="280"
          empty-text="暂无可移动的文件夹"
          @select="moveTo"
        />
        <LauncherMoveMenu
          v-model:open="bookFlyout"
          :visible="true"
          :disabled="actionsBlocked"
          label="书籍"
          :tree="bookNodes"
          :x="menuLeft"
          :y="menuTop"
          :vertical-budget="240"
          empty-text="暂无可用书籍"
          @select="handleBookMenuSelect"
        />
        <button type="button" :disabled="actionsBlocked" @click="openDetail">查看仓库详情</button>
        <button
          type="button"
          class="danger"
          :disabled="actionsBlocked || !hasGroups"
          @click="moveToUngrouped"
        >
          移到未分组
        </button>
      </template>

      <!-- 空白处右键：创建大/中文件夹（与书签保持一致） -->
      <template v-else-if="target.blankSectionName">
        <button type="button" :disabled="actionsBlocked" @click="startCreateFolder('large')">创建大文件夹</button>
        <button type="button" :disabled="actionsBlocked" @click="startCreateFolder('small')">创建中文件夹</button>
        <div v-if="folderCreation.editing.value" class="link-menu-header">
          <InlineTitleInput
            v-model="folderCreation.draft.value"
            :busy="folderCreation.busy.value"
            :revision="folderCreation.revision.value"
            :aria-invalid="folderCreation.failed.value || undefined"
            class="link-menu-title-input"
            maxlength="100"
            :placeholder="creationSize === 'large' ? '输入大文件夹名称' : '输入中文件夹名称'"
            @commit="folderCreation.commit"
            @cancel="folderCreation.cancel"
          />
          <InlineEditStatus :message="folderCreation.message.value" :failed="folderCreation.failed.value" />
        </div>
      </template>
    </template>
  </BoardContextMenuShell>
</template>
