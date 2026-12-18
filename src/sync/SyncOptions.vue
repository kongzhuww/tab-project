<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { AppSwitch } from '../sdk/ui';
import { appDialog } from '../core/app-dialog.store';
import { apiSyncEnabled, setApiSyncEnabled } from '../services/webdav-vault';
import { bookmarksEnabled, setBookmarksEnabled } from '../services/webdav-bookmarks';
import { autoSyncEnabled, setAutoSyncEnabled } from '../services/webdav-baseline';
import { isWallpaperBlobSyncEnabled, setWallpaperBlobSyncEnabled } from '../services/webdav-blobs';
import { isImageLibrarySyncEnabled, setImageLibrarySyncEnabled } from '../services/image-library-sync';

defineProps<{ disabled?: boolean }>();
const emit = defineEmits<{ changed: [] }>();
const busy = ref(true);
const message = ref('');
const options = [
  { label: '同步 API 凭据', read: apiSyncEnabled, save: setApiSyncEnabled,
    notice: '包括 GitHub、Todoist 等账号令牌。能读取整个 WebDAV 目录的人也能读取凭据。请只使用自己的私密目录。' },
  { label: '同步浏览器书签与文件夹', read: bookmarksEnabled, save: setBookmarksEnabled,
    notice: '请在两台设备上开启。普通同步补齐缺失项，并同步改名、移动和排序，不自动删除。强制下载会将本机独有项移到其他书签下保留。' },
  { label: '自动同步', read: autoSyncEnabled, save: setAutoSyncEnabled },
  { label: '同步自定义壁纸', read: isWallpaperBlobSyncEnabled, save: setWallpaperBlobSyncEnabled,
    notice: '请在两台设备都开启，先在有原文件的设备上传，再在另一台下载。仅配置一致不代表原文件已传输。' },
  { label: '同步图片库原图与文件夹', read: isImageLibrarySyncEnabled, save: setImageLibrarySyncEnabled,
    notice: '上传已索引的图片和文件夹，每张最多 14 MB。下载到扩展内部图库，不写入本机文件夹。' }
];
const enabled = reactive<boolean[]>([]);
onMounted(async () => {
  try { enabled.push(...await Promise.all(options.map(o => o.read()))); busy.value = false; }
  catch { message.value = '无法读取同步设置，请重新打开设置。'; }
});
async function update(index: number, next: boolean) {
  const option = options[index];
  busy.value = true;
  message.value = '';
  try {
    if (next && option.notice && !await appDialog.confirm({ title: option.label, message: option.notice, confirmText: '开启同步' })) return;
    await option.save(next);
    enabled[index] = next;
    if (option.read === apiSyncEnabled) emit('changed');
    if (option.notice) message.value = next ? '请先在原设备上传，再到另一台设备下载。' : '已关闭同步，云端已有文件保留。';
  } catch { message.value = '设置未保存，请重试。'; }
  finally { busy.value = false; }
}
</script>

<template>
  <div class="sync-options">
    <AppSwitch v-for="(option, i) in options" :key="option.label" size="sm" :model-value="!!enabled[i]"
      :disabled="disabled || busy" :aria-label="option.label" @update:model-value="update(i, $event)">
      {{ option.label }}
    </AppSwitch>
    <small v-if="message" role="status">{{ message }}</small>
  </div>
</template>

<style scoped>
.sync-options { display: grid; gap: 10px; padding-top: 14px; border-top: 1px solid var(--border); color: var(--text); }
</style>
