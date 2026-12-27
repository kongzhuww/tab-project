<script setup lang="ts">
import CollectContextButton from '../ai-workspace/CollectContextButton.vue';
import { computed, onMounted, ref, watch } from "vue";
import BoardContextMenuShell from "../launcher/BoardContextMenuShell.vue";
import LauncherMoveMenu from "../launcher/LauncherMoveMenu.vue";
import type { MoveTreeNode } from "../launcher/move-tree";
import {
  BOOK_CREATE_NODE_ID,
  addExternalLinkToBook,
  buildBookMenuTree,
  createBookFromExternalLink,
  initBookmarkBooksStore,
} from "../bookmarks/bookmark-books";
import { InlineEditStatus, InlineTitleInput, useInlineTitleEdit } from "../sdk/interactions";
import { notifications } from "../sdk/notifications";
import { gitHubService, type GitHubRawRepo } from "../services/github.service";
import { githubRepoDetailController } from "./repo-detail-store";
import { parseFolderHierarchy } from "./github-stars-helpers";
import type { HomeGitHubFolderNode } from "./home-stars-tree";
import { GH_BOARD_UNGROUPED_ID } from "./home-stars-tree";
import { UNGROUPED_SECTION_NAME } from "./local-star-groups";
import type { GitHubFolderSize } from "./star-order-store";

const props = withDefaults(
  defineProps<{
    target: {
      repo?: GitHubRawRepo;
      folder?: HomeGitHubFolderNode;
      isDefaultFolder?: boolean;
      defaultFolderTitle?: string;
      isTabMenu?: boolean;
      blankRoot?: boolean;
      blankParentId?: string;
      blankParentTitle?: string;
      blankParentIsContainer?: boolean;
      fromListId?: string;
      x: number;
      y: number;
    };
    /** 仓库移动：顶层文件夹/目录 → 子文件夹（无大分区中间层） */
    moveTree?: MoveTreeNode[];
    hasGroups?: boolean;
    folderSize?: GitHubFolderSize;
  }>(),
  {
    moveTree: () => [],
    hasGroups: false,
    folderSize: "small",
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

watch(flyout, (open) => {
  if (open) bookFlyout.value = false;
});
watch(bookFlyout, (open) => {
  if (open) flyout.value = false;
});
onMounted(() => {
  void initBookmarkBooksStore();
});
const creationSize = ref<GitHubFolderSize>("small");
const shellRef = ref<{ canDismiss: boolean } | null>(null);
const displayTitle = ref(
  props.target.isDefaultFolder
    ? (props.target.defaultFolderTitle || "默认")
    : (props.target.folder?.title || props.target.repo?.full_name || "")
);

const detachedError = (message: string) =>
  notifications.show({ appName: "GitHub 星标", title: "保存未完成", message });

const titleEdit = useInlineTitleEdit<{ folder?: HomeGitHubFolderNode; isDefaultFolder?: boolean }>({
  save: async (target, draft) => {
    const trimmed = draft.trim();
    if (target.isDefaultFolder) {
      if (!trimmed || trimmed.length > 100 || ["全部", "未分类"].includes(trimmed) || /[/／]/.test(trimmed)) {
        throw new Error("请输入 1-100 字的默认仓库名称，不能使用保留名称或“/”。");
      }
      const res = await gitHubService.renameDefaultFolderDirect(trimmed);
      if (!res.ok) throw new Error(res.error || "重命名默认仓库失败。");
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
  apply: (_target, saved) => {
    displayTitle.value = saved;
  },
  detachedError,
});

const folderCreation = useInlineTitleEdit<{
  parentId?: string;
  parentTitle?: string;
  parentIsContainer?: boolean;
}>({
  save: async (target, draft) => {
    const trimmed = draft.trim();
    if (!trimmed || trimmed.length > 100 || ["全部", "未分类", UNGROUPED_SECTION_NAME].includes(trimmed)) {
      throw new Error("请输入 1-100 字的文件夹名称，不能使用系统保留名称。");
    }
    if (/[/／]/.test(trimmed)) {
      throw new Error("文件夹名称不能包含“/”。");
    }
    const fullName =
      target.parentTitle && !target.parentIsContainer ? `${target.parentTitle}/${trimmed}` : trimmed;
    const res = await gitHubService.createLocalFolderDirect(fullName, target.parentId);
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
  if (props.target.isDefaultFolder) {
    confirming.value = false;
    folderCreation.reset();
    titleEdit.start({ isDefaultFolder: true }, displayTitle.value);
    return;
  }
  if (!props.target.folder) return;
  confirming.value = false;
  folderCreation.reset();
  titleEdit.start({ folder: props.target.folder }, displayTitle.value);
}

function startCreateFolder(size: GitHubFolderSize = "small") {
  if (actionsBlocked.value) return;
  if (!props.target.blankRoot && !props.target.blankParentId) return;
  confirming.value = false;
  titleEdit.reset();
  creationSize.value = size;
  folderCreation.start(
    {
      parentId: props.target.blankParentId,
      parentTitle: props.target.blankParentTitle,
      parentIsContainer: props.target.blankParentIsContainer,
    },
    ""
  );
}

function handleToggleSize(folderId: string) {
  if (actionsBlocked.value) return;
  emit("toggleSize", folderId);
  emit("close");
}

async function moveTo(destId: string) {
  if (actionsBlocked.value || !props.target.repo) return;
  busy.value = true;
  actionError.value = "";
  try {
    const fromId = props.target.fromListId || null;
    const toId = destId === UNGROUPED_SECTION_NAME ? null : destId;
    const res = await gitHubService.moveRepoBetweenListsDirect(props.target.repo.full_name, fromId, toId);
    if (!res.ok) throw new Error(res.error || "移动仓库失败。");
    emit("close");
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : "移动失败，请刷新核对。";
  } finally {
    busy.value = false;
  }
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

async function unwrapContainerFolder() {
  const folder = props.target.folder;
  if (!folder || folder.list.kind !== "container" || actionsBlocked.value) return;
  busy.value = true;
  actionError.value = "";
  try {
    await gitHubService.unwrapContainer(folder.list.id);
    emit("close");
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : "解散目录失败。";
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
    :show-title-editor="Boolean(target.folder || target.isDefaultFolder)"
    :title="displayTitle"
    :fallback-title="target.repo?.full_name || '星标操作'"
    :title-editing="titleEdit.editing.value"
    :title-draft="titleEdit.draft.value"
    :title-busy="titleEdit.busy.value"
    :title-revision="titleEdit.revision.value"
    :title-failed="titleEdit.failed.value"
    :title-message="titleEdit.message.value"
    :title-maxlength="100"
    @update:title-draft="titleEdit.draft.value = $event"
    @start-title="startRename"
    @commit-title="titleEdit.commit"
    @cancel-title="titleEdit.cancel"
    @close="emit('close')"
  >
    <template #default>
      <template v-if="target.isDefaultFolder">
        <button type="button" :disabled="actionsBlocked" @click="startRename">
          {{ target.isTabMenu ? "重命名板块" : "重命名默认仓库" }}
        </button>
        <button
          v-if="!target.isTabMenu"
          type="button"
          :disabled="actionsBlocked"
          @click="handleToggleSize(GH_BOARD_UNGROUPED_ID)"
        >
          {{ folderSize === "small" ? "扩大为大收藏夹" : "收缩为中收藏夹" }}
        </button>
      </template>

      <template v-else-if="target.folder">
        <button type="button" :disabled="actionsBlocked" @click="startRename">
          {{ target.isTabMenu ? "重命名板块" : "重命名收藏夹" }}
        </button>
        <button
          v-if="!target.isTabMenu"
          type="button"
          :disabled="actionsBlocked"
          @click="handleToggleSize(target.folder.list.id)"
        >
          {{ folderSize === "small" ? "扩大为大收藏夹" : "收缩为中收藏夹" }}
        </button>
        <template v-if="target.isTabMenu && target.blankParentId">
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
              placeholder="输入文件夹名称"
              @commit="folderCreation.commit"
              @cancel="folderCreation.cancel"
            />
            <InlineEditStatus :message="folderCreation.message.value" :failed="folderCreation.failed.value" />
          </div>
        </template>
        <button
          v-if="target.folder.list.kind === 'container'"
          type="button"
          :disabled="actionsBlocked"
          @click="unwrapContainerFolder"
        >
          解散目录（保留下级）
        </button>
        <button
          type="button"
          class="danger"
          :class="{ 'is-confirming': confirming }"
          :disabled="actionsBlocked"
          @click="removeFolder"
        >
          {{
            confirming
              ? `确定删除「${displayTitle}」？`
              : target.folder.list.kind === "container"
                ? "删除目录及子项"
                : target.isTabMenu
                  ? "删除板块"
                  : "删除文件夹"
          }}
        </button>
      </template>

      <template v-else-if="target.repo">
        <LauncherMoveMenu
          v-model:open="flyout"
          :visible="true"
          :disabled="actionsBlocked || !moveTree.length"
          label="移动到"
          :tree="moveTree"
          empty-text="暂无可移动的文件夹"
          @select="moveTo"
        />
        <LauncherMoveMenu
          v-model:open="bookFlyout"
          :visible="true"
          :disabled="actionsBlocked"
          label="书籍"
          :tree="bookNodes"
          empty-text="暂无可用书籍"
          @select="handleBookMenuSelect"
        />
        <button type="button" :disabled="actionsBlocked" @click="openDetail">查看仓库详情</button>
        <CollectContextButton :disabled="actionsBlocked" :item="{kind:'github',repo:target.repo.full_name}" @close="emit('close')" />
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
      <template v-else-if="target.blankRoot || target.blankParentId">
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
            placeholder="输入文件夹名称"
            @commit="folderCreation.commit"
            @cancel="folderCreation.cancel"
          />
          <InlineEditStatus :message="folderCreation.message.value" :failed="folderCreation.failed.value" />
        </div>
      </template>
    </template>
  </BoardContextMenuShell>
</template>
