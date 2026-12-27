<script setup lang="ts">
import { pluginMarketController } from '../modules/market-store';
import { notifications } from '../sdk/notifications';
import { collectionEpoch } from './context-basket';
import type { CollectionTarget } from './collect-context';

const props=defineProps<{ item:CollectionTarget; disabled?:boolean }>();
const emit=defineEmits<{ close:[] }>();
const available=()=>pluginMarketController.isInstalled('multica');
async function collect() {
  if (props.disabled || !available()) return;
  const target={...props.item};
  const started=collectionEpoch();
  emit('close');
  let title:string;
  try {
    const {collectContext}=await import('./collect-context');
    title=await collectContext(target,started,available);
  } catch { title='收集失败，请在上下文中心重试。'; }
  notifications.show({appName:'AI 工作区 · 上下文中心',title,history:false});
}
</script>

<template>
  <button v-if="available()" type="button" class="collect-context" :disabled="disabled" title="加入 AI 工作区 → 上下文中心，仅收集索引，不发送" aria-label="加入上下文" @click.stop="collect">
    <slot>加入上下文</slot>
  </button>
</template>
