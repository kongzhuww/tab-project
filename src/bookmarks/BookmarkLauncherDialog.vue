<script setup lang="ts">
import BookmarkBoardShell from "./BookmarkBoardShell.vue";
import { useBookmarkBoard } from "./useBookmarkBoard";

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  close: [];
}>();

const session = useBookmarkBoard({
  open: () => props.open,
  onClose: () => emit("close"),
});
</script>

<template>
  <BookmarkBoardShell
    :open="open"
    :session="session"
    workspace-id="bookmark-launcher-workspace"
    window-id="bookmark-launcher"
    title="书签管理"
    loading-text="正在读取书签…"
    empty-text="暂无文件夹或网站，右键空白处可创建文件夹"
    @close="emit('close')"
  />
</template>
