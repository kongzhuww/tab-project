<script setup lang="ts">
import CollectContextButton from '../ai-workspace/CollectContextButton.vue';
import { computed, onMounted, ref, shallowRef, watch } from 'vue';
import BoardContextMenuShell from '../launcher/BoardContextMenuShell.vue';
import LauncherMenuUrl from '../launcher/LauncherMenuUrl.vue';
import LauncherMoveMenu from '../launcher/LauncherMoveMenu.vue';
import { pluginSlots, type MenuSlotAction } from '../sdk/slots';
import { InlineTitleInput, InlineEditStatus, useInlineTitleEdit } from '../sdk/interactions';
import { notifications } from '../sdk/notifications';
import type { BookmarkBoardItem, BookmarkBoardLink } from './board-data';
import { webSiteTaskController } from '../launcher/web-task-store';
import { webSitePreviewController } from '../launcher/web-preview-store';
import { BOOK_CREATE_NODE_ID, addExternalLinkToBook, bookmarkBooksState, buildBookMenuTree, initBookmarkBooksStore } from './bookmark-books';

const props = defineProps<{
  target: { item?: BookmarkBoardItem; parentId: string; x: number; y: number; section?: boolean };
  busy: boolean;
  blocked: boolean;
  size: 'small' | 'large';
  isBook?: boolean;
  outerParentId?: string;
  destinations: { id: string; title: string; disabled: boolean }[];
  saveText: (item: BookmarkBoardItem, field: 'title' | 'url', value: string) => Promise<string>;
  createFolder: (parentId: string, title: string, size?: 'small' | 'large') => Promise<string>;
  createBookFromLink?: (item: BookmarkBoardLink) => Promise<void>;
  duplicateLink?: (item: BookmarkBoardLink) => Promise<void>;
  remove: (item: BookmarkBoardItem) => Promise<void>;
  move: (item: BookmarkBoardItem, parentId: string) => Promise<void>;
}>();

const emit = defineEmits<{ close: []; toggleSize: [id: string]; refresh: [] }>();
const confirming = ref(false);
const flyout = ref(false);
const bookFlyout = ref(false);
const actionError = ref('');
const creationSize = ref<'small' | 'large'>('small');
const shellRef = ref<{ canDismiss: boolean } | null>(null);
const bookTree = computed(() => buildBookMenuTree());
watch(flyout, (open) => { if (open) bookFlyout.value = false; });
watch(bookFlyout, (open) => { if (open) flyout.value = false; });
onMounted(() => { void initBookmarkBooksStore(); });

const detachedError = (message: string) => notifications.show({ appName: '书签', title: '保存未完成', message });
const liveItem = shallowRef(props.target.item);
const titleEdit = useInlineTitleEdit<BookmarkBoardItem>({
  save: (item, draft) => props.saveText(item, 'title', draft),
  apply: (item, saved) => { displayTitle.value = saved; liveItem.value = { ...item, title: saved }; },
  detachedError,
});
const urlEdit = useInlineTitleEdit<BookmarkBoardItem>({
  save: (item, draft) => props.saveText(item, 'url', draft),
  apply: (item, saved) => { displayUrl.value = saved; if (item.kind === 'link') liveItem.value = { ...item, url: saved }; },
  detachedError,
});
const creation = useInlineTitleEdit<string>({
  save: (parentId, draft) => props.createFolder(parentId, draft, creationSize.value),
  apply: () => emit('close'),
  detachedError,
});

const displayTitle = ref(props.target.item?.title || '书签');
const displayUrl = ref(props.target.item?.kind === 'link' ? props.target.item.url : '');
const locked = computed(() => props.busy || titleEdit.busy.value || urlEdit.busy.value || creation.busy.value);
const editing = computed(() => titleEdit.editing.value || urlEdit.editing.value || creation.editing.value);
const actionsBlocked = computed(() => locked.value || props.blocked || editing.value);
const canDismiss = computed(() => shellRef.value?.canDismiss ?? (!locked.value && !editing.value));
defineExpose({ canDismiss });

const moveItems = computed(() => props.destinations.map(item => ({ id: item.id, name: item.title, disabled: item.disabled })));

function buildFaviconUrl(url?: string): string | undefined {
  const chromeApi = (globalThis as any).chrome;
  return url && chromeApi?.runtime?.id
    ? `chrome-extension://${chromeApi.runtime.id}/_favicon/?pageUrl=${encodeURIComponent(url)}&size=32`
    : undefined;
}

function handleCreateTask() {
  if (!liveItem.value || liveItem.value.kind !== 'link' || actionsBlocked.value) return;
  webSiteTaskController.open({
    id: liveItem.value.id,
    title: liveItem.value.title || liveItem.value.url,
    url: liveItem.value.url,
    icon: buildFaviconUrl(liveItem.value.url),
    source: 'bookmark',
  });
  emit('close');
}

function handlePreviewLink() {
  if (!liveItem.value || liveItem.value.kind !== 'link' || actionsBlocked.value) return;
  webSitePreviewController.open({
    id: liveItem.value.id,
    title: displayTitle.value || liveItem.value.url,
    url: displayUrl.value || liveItem.value.url,
    icon: buildFaviconUrl(liveItem.value.url),
    category: '书签',
    source: 'bookmark',
  });
  emit('close');
}

async function handleBookMenuSelect(selectionId: string) {
  if (!liveItem.value || liveItem.value.kind !== 'link' || actionsBlocked.value) return;
  try {
    if (selectionId === BOOK_CREATE_NODE_ID) {
      if (!props.createBookFromLink) return;
      await props.createBookFromLink(liveItem.value);
      emit('close');
      return;
    }
    if (liveItem.value.parentId === selectionId) {
      emit('close');
      return;
    }
    if (props.move) {
      const targetTitle = bookmarkBooksState.value.books[selectionId]?.title || '目标书籍';
      await props.move(liveItem.value, selectionId);
      notifications.show({
        appName: '书籍',
        title: '已移动到书籍',
        message: `${displayTitle.value || liveItem.value.url} → ${targetTitle}`,
      });
      emit('close');
      return;
    }
    const { bookTitle } = await addExternalLinkToBook(selectionId, {
      title: displayTitle.value || liveItem.value.title || liveItem.value.url,
      url: displayUrl.value || liveItem.value.url,
    });
    notifications.show({
      appName: '书籍',
      title: '已添加到书籍',
      message: `${displayTitle.value || liveItem.value.url} → ${bookTitle}`,
    });
    emit('close');
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : '书籍操作失败，请重试。';
  }
}

async function handleDuplicateLink() {
  if (!liveItem.value || liveItem.value.kind !== 'link' || !props.duplicateLink || actionsBlocked.value) return;
  try {
    await props.duplicateLink(liveItem.value);
    emit('close');
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : '复制失败，请重试。';
  }
}

function startTitle() {
  if (actionsBlocked.value || !liveItem.value) return;
  urlEdit.reset();
  confirming.value = false;
  titleEdit.start({ ...liveItem.value, title: displayTitle.value }, displayTitle.value);
}

function startUrl() {
  if (actionsBlocked.value || liveItem.value?.kind !== 'link') return;
  titleEdit.reset();
  confirming.value = false;
  urlEdit.start({ ...liveItem.value, url: displayUrl.value }, displayUrl.value);
}

function create(size: 'small' | 'large' = 'small') {
  if (actionsBlocked.value) return;
  creationSize.value = size;
  creation.start(props.target.item?.kind === 'folder' ? props.target.item.id : props.target.parentId, '');
}

async function moveTo(parentId: string) {
  if (!liveItem.value || actionsBlocked.value) return;
  try { await props.move(liveItem.value, parentId); emit('close'); }
  catch (err) { actionError.value = err instanceof Error ? err.message : '移动失败，请刷新核对。'; }
}

async function remove() {
  if (!liveItem.value || actionsBlocked.value) return;
  if (!confirming.value) { confirming.value = true; return; }
  try { await props.remove(liveItem.value); emit('close'); }
  catch (err) { confirming.value = false; actionError.value = err instanceof Error ? err.message : '删除失败，请刷新核对。'; }
}

function handleToggleSize(id: string) {
  if (actionsBlocked.value) return;
  emit('toggleSize', id);
  emit('close');
}

const pluginFolderActions = computed(() => {
  if (!props.target.item || props.target.item.kind !== 'folder') return [];
  return pluginSlots.getMenuActionsForTarget({
    id: props.target.item.id,
    title: props.target.item.title,
    kind: 'folder',
    source: 'bookmarks',
  });
});

const pluginLinkActions = computed(() => {
  if (!props.target.item || props.target.item.kind !== 'link') return [];
  return pluginSlots.getMenuActionsForTarget({
    id: props.target.item.id,
    title: props.target.item.title,
    url: props.target.item.url,
    kind: 'link',
    source: 'bookmarks',
  });
});

async function runPluginAction(action: MenuSlotAction, target: { id: string; title: string; url?: string; kind: 'link' | 'folder' }) {
  if (actionsBlocked.value) return;
  emit('close');
  try {
    await action.execute(target);
  } catch (err: any) {
    notifications.show({ appName: '插件扩展', title: '执行失败', message: err?.message || '操作未完成' });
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
    :show-title-editor="Boolean(target.item)"
    :title="displayTitle"
    fallback-title="书签操作"
    :title-editing="titleEdit.editing.value"
    :title-draft="titleEdit.draft.value"
    :title-busy="titleEdit.busy.value"
    :title-revision="titleEdit.revision.value"
    :title-failed="titleEdit.failed.value"
    :title-message="titleEdit.message.value"
    :title-maxlength="100"
    @update:title-draft="titleEdit.draft.value = $event"
    @start-title="startTitle"
    @commit-title="titleEdit.commit"
    @cancel-title="titleEdit.cancel"
    @close="emit('close')"
  >
    <template #title-extra>
      <LauncherMenuUrl
        v-if="target.item?.kind === 'link'"
        :url="displayUrl"
        :editing="urlEdit.editing.value"
        v-model:draft="urlEdit.draft.value"
        :busy="urlEdit.busy.value"
        :revision="urlEdit.revision.value"
        :failed="urlEdit.failed.value"
        :message="urlEdit.message.value"
        @start="startUrl"
        @commit="urlEdit.commit"
        @cancel="urlEdit.cancel"
      />
    </template>

    <template #default>
      <!-- 文件夹右键菜单 -->
      <template v-if="target.item?.kind === 'folder'">
        <button id="folder-menu-rename" type="button" :disabled="actionsBlocked" @click="startTitle">
          {{ isBook ? '重命名书籍' : (target.section ? '重命名板块' : '重命名收藏夹') }}
        </button>
        <button v-if="!target.section && !isBook" id="folder-menu-size" type="button" :disabled="actionsBlocked" @click="handleToggleSize(target.item.id)">
          {{ size === 'small' ? '扩大为大收藏夹' : '收缩为中收藏夹' }}
        </button>
        <LauncherMoveMenu
          v-model:open="flyout"
          :visible="true"
          :disabled="actionsBlocked || !moveItems.length"
          label="移动到其他分区"
          :items="moveItems"
          empty-text="暂无其他分区"
          @select="moveTo"
        />
        <button
          v-for="action in pluginFolderActions"
          :key="action.id"
          type="button"
          :disabled="actionsBlocked || action.disabled?.({ id: target.item.id, title: target.item.title, kind: 'folder' })"
          @click="runPluginAction(action, { id: target.item.id, title: target.item.title, kind: 'folder' })"
        >
          <span v-if="action.icon" style="margin-right: 6px;">{{ action.icon }}</span>
          <span>{{ action.label }}</span>
        </button>
        <button id="folder-menu-delete" type="button" class="danger" :class="{ 'is-confirming': confirming }" :disabled="actionsBlocked" @click="remove">
          {{ confirming ? `确认删除${isBook ? '书籍' : '整个文件夹'}及 ${target.item.count} 个书签？` : (isBook ? '删除书籍' : (target.section ? '删除板块' : '删除文件夹')) }}
        </button>
      </template>

      <!-- 单个网站右键菜单 -->
      <template v-else-if="target.item?.kind === 'link'">
        <LauncherMoveMenu
          v-model:open="flyout"
          :visible="true"
          :disabled="actionsBlocked || !moveItems.length"
          label="移动到分区"
          :items="moveItems"
          empty-text="暂无其他可移动分区"
          @select="moveTo"
        />
        <button id="link-menu-preview" type="button" :disabled="actionsBlocked" @click="handlePreviewLink">预览</button>
        <button v-if="duplicateLink" id="link-menu-copy" type="button" :disabled="actionsBlocked" @click="handleDuplicateLink">复制</button>
        <LauncherMoveMenu
          v-if="createBookFromLink"
          v-model:open="bookFlyout"
          button-id="link-menu-create-book"
          :visible="true"
          :disabled="actionsBlocked"
          label="书籍"
          :tree="bookTree"
          empty-text="暂无可用书籍"
          @select="handleBookMenuSelect"
        />
        <CollectContextButton :disabled="actionsBlocked" @close="emit('close')"
          :item="{kind:'bookmarks',id:target.item.id,title:target.item.title}" />
        <button id="link-menu-create-task" type="button" :disabled="actionsBlocked" @click="handleCreateTask">创建任务</button>
        <button
          v-for="action in pluginLinkActions"
          :key="action.id"
          type="button"
          :disabled="actionsBlocked || action.disabled?.({ id: target.item.id, title: target.item.title, url: target.item.url, kind: 'link' })"
          @click="runPluginAction(action, { id: target.item.id, title: target.item.title, url: target.item.url, kind: 'link' })"
        >
          <span v-if="action.icon" style="margin-right: 6px;">{{ action.icon }}</span>
          <span>{{ action.label }}</span>
        </button>
        <button id="link-menu-delete" type="button" class="danger" :class="{ 'is-confirming': confirming }" :disabled="actionsBlocked" @click="remove">
          {{ confirming ? '确定删除此书签？' : '删除网站' }}
        </button>
      </template>

      <!-- 空白处右键：创建大/中文件夹 -->
      <template v-else>
        <button id="blank-menu-create-folder" type="button" :disabled="actionsBlocked" @click="create('large')">创建大文件夹</button>
        <button id="blank-menu-create-medium-folder" type="button" :disabled="actionsBlocked" @click="create('small')">创建中文件夹</button>
        <div v-if="creation.editing.value" class="link-menu-header">
          <InlineTitleInput
            v-model="creation.draft.value"
            :busy="creation.busy.value"
            :revision="creation.revision.value"
            :aria-invalid="creation.failed.value || undefined"
            class="link-menu-title-input"
            maxlength="100"
            :placeholder="creationSize === 'large' ? '输入大文件夹名称' : '输入中文件夹名称'"
            @commit="creation.commit"
            @cancel="creation.cancel"
          />
          <InlineEditStatus :message="creation.message.value" :failed="creation.failed.value" />
        </div>
      </template>

      <button v-if="blocked" type="button" :disabled="locked" @click="emit('refresh')">刷新核对后恢复操作</button>
    </template>
  </BoardContextMenuShell>
</template>
