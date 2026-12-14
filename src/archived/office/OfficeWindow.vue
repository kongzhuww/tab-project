<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { AppButton, AppIcon, AppWindowFrame } from '../../sdk/ui';
import { officeModuleState } from './module-state';

const iframe = ref<HTMLIFrameElement | null>(null);
const loaded = ref(false);
const pageUrl = new URL('office.html', window.location.href).href;
const openStandalone = () => window.open(pageUrl, '_blank', 'noopener');
function visibility() {
  iframe.value?.contentWindow?.postMessage({ type: 'tab-project:office-visibility', visible: officeModuleState.visible }, window.location.origin);
}
function onLoad() { loaded.value = true; visibility(); }
function status(event: MessageEvent) {
  if (event.origin !== window.location.origin || event.source !== iframe.value?.contentWindow || event.data?.type !== 'tab-project:office-status') return;
  const value = event.data;
  if (['dirty', 'saving', 'loading'].some(key => typeof value[key] !== 'boolean')) return;
  officeModuleState.dirty = value.dirty;
  officeModuleState.saving = value.saving;
  officeModuleState.loading = value.loading;
}
watch(() => officeModuleState.visible, () => { if (loaded.value) visibility(); }, { flush: 'post' });
onMounted(() => { officeModuleState.loading = true; window.addEventListener('message', status); });
onBeforeUnmount(() => { window.removeEventListener('message', status); });
</script>

<template>
  <AppWindowFrame window-id="office" title="表格编辑器 · 实验性" icon="office" :visible="officeModuleState.visible"
    :default-width="1200" :default-height="760" :min-width="760" :min-height="480" :show-maximize="true"
    @close="officeModuleState.visible = false" @minimize="officeModuleState.visible = false">
    <template #header-actions>
      <span class="office-window-status">{{ officeModuleState.saving ? '保存中…' : officeModuleState.dirty ? '有未保存草稿' : '本机草稿' }}</span>
      <AppButton size="xs" variant="secondary" title="在独立标签页中打开；同一文档并发编辑会进行冲突保护" @click="openStandalone"><AppIcon name="external-link" :size="12" />独立页面</AppButton>
    </template>
    <iframe ref="iframe" :src="`${pageUrl}#embedded`" title="Univer 实验性表格编辑器" class="office-frame" @load="onLoad" />
  </AppWindowFrame>
</template>

<style scoped>
.office-frame { width: 100%; height: 100%; min-height: 0; flex: 1; border: 0; display: block; background: var(--panel); }
.office-window-status { font-size: 11px; color: var(--muted); margin-right: 8px; }
</style>
