<script setup lang="ts">
import DawnLauncherShell from "./DawnLauncherShell.vue";
import { useDawnLauncherBoard } from "./useDawnLauncherBoard";

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  close: [];
}>();

const session = useDawnLauncherBoard({
  open: () => props.open,
  onClose: () => emit("close"),
});
</script>

<template>
  <DawnLauncherShell
    :open="open"
    :session="session"
    workspace-id="bookmark-launcher-workspace"
    window-id="bookmark-launcher"
    title="Dawn Launch 书签管理"
    loading-text="正在读取书签…"
    empty-text="暂无文件夹或网站，右键空白处可创建文件夹"
    @close="emit('close')"
  />
</template>
