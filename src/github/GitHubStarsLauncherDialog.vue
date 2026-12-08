<script setup lang="ts">
import DawnLauncherShell from "../bookmarks/DawnLauncherShell.vue";
import { useDawnLauncherGitHub } from "./useDawnLauncherGitHub";

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  close: [];
}>();

const session = useDawnLauncherGitHub({
  open: () => props.open,
  onClose: () => emit("close"),
});
</script>

<template>
  <DawnLauncherShell
    :open="open"
    :session="session"
    workspace-id="github-stars-launcher-workspace"
    window-id="github-stars-launcher"
    title="Dawn Launch 星标管理"
    loading-text="正在读取 GitHub 星标…"
    empty-text="暂无 GitHub 星标分组或仓库，右键空白处可创建分组"
    @close="emit('close')"
  />
</template>
