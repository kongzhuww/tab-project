<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import BoardContextMenuShell from "../launcher/BoardContextMenuShell.vue";
import LauncherMoveMenu from "../launcher/LauncherMoveMenu.vue";
import { BOOK_CREATE_NODE_ID, addExternalLinkToBook, buildBookMenuTree, createBookFromExternalLink, initBookmarkBooksStore } from "../bookmarks/bookmark-books";
import { notifications } from "../sdk/notifications";

const props = defineProps<{
  target: {
    title: string;
    url: string;
    x: number;
    y: number;
    hasViewer?: boolean;
  };
}>();

const emit = defineEmits<{
  close: [];
  openViewer: [];
}>();

const bookFlyout = ref(false);
const busy = ref(false);
const actionError = ref("");
const bookNodes = computed(() => buildBookMenuTree());

onMounted(() => {
  void initBookmarkBooksStore();
});

function openExternal() {
  if (busy.value || !props.target.url) return;
  window.open(props.target.url, "_blank", "noopener,noreferrer");
  emit("close");
}

function openViewer() {
  if (busy.value) return;
  emit("openViewer");
  emit("close");
}

async function handleBookMenuSelect(selectionId: string) {
  if (busy.value || !props.target.url) return;
  const title = props.target.title || props.target.url;
  busy.value = true;
  actionError.value = "";
  try {
    if (selectionId === BOOK_CREATE_NODE_ID) {
      const { bookTitle } = await createBookFromExternalLink({ title, url: props.target.url });
      notifications.show({
        appName: "书籍",
        title: "已创建书籍",
        message: `${title} → ${bookTitle}`,
      });
    } else {
      const { bookTitle } = await addExternalLinkToBook(selectionId, { title, url: props.target.url });
      notifications.show({
        appName: "书籍",
        title: "已添加到书籍",
        message: `${title} → ${bookTitle}`,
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
    :anchor="target"
    :locked="busy"
    :editing="false"
    :flyout-open="bookFlyout"
    :error="actionError"
    :show-title-editor="false"
    :title="target.title"
    fallback-title="文章操作"
    :title-editing="false"
    title-draft=""
    :title-busy="false"
    :title-revision="0"
    :title-failed="false"
    title-message=""
    @close="emit('close')"
  >
    <template #default="{ menuLeft, menuTop }">
      <LauncherMoveMenu
        v-model:open="bookFlyout"
        :visible="true"
        :disabled="busy"
        label="书籍"
        :tree="bookNodes"
        :x="menuLeft"
        :y="menuTop"
        :vertical-budget="240"
        empty-text="暂无可用书籍"
        @select="handleBookMenuSelect"
      />
      <button v-if="target.hasViewer" type="button" :disabled="busy" @click="openViewer">查看文章摘要</button>
      <button type="button" :disabled="busy || !target.url" @click="openExternal">在新标签页打开</button>
    </template>
  </BoardContextMenuShell>
</template>
