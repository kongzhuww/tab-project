<script setup lang="ts">
import { computed, ref } from 'vue';
import AppIcon from '../components/AppIcon.vue';
import { durationLabel, formatCompactK } from './token-hud';
import type { NativeAgentMessage } from './use-native-agent';

const props=defineProps<{
  turn:number; model:string; duration?:number; time:string; copied:boolean;
  usage?:NativeAgentMessage['usage'];
}>();
defineEmits<{copy:[]}>();
const expanded=ref(false);
const metrics=computed(()=>{
  const u=props.usage;
  if (!u) return [];
  const input=u.input || 0,cache=u.cacheRead || 0,output=u.output || 0;
  const parts:string[]=[];
  if (input) parts.push('输入 '+formatCompactK(input));
  if (cache) parts.push('缓存读取 '+formatCompactK(cache)+'（'+Math.round(cache/(input+cache)*100)+'%）');
  if (u.cacheWrite) parts.push('缓存写入 '+formatCompactK(u.cacheWrite));
  if (output) parts.push('输出 '+formatCompactK(output));
  if (u.reasoning) parts.push('思考 '+formatCompactK(u.reasoning));
  if (u.totalTokens) parts.push('合计 '+formatCompactK(u.totalTokens));
  if (output && props.duration && props.duration>0) parts.push(Math.round(output*1000/props.duration)+' tok/s');
  return parts;
});
</script>

<template>
  <footer class="reply-footer">
    <span>#{{ turn }}</span>
    <span v-if="model" class="model" :title="model">{{ model }}</span>
    <span v-if="duration!=null">{{ durationLabel(duration) }}</span>
    <button v-if="metrics.length" type="button" :aria-expanded="expanded" @click="expanded=!expanded">用量 {{ expanded ? '⌃' : '⌄' }}</button>
    <span class="time">{{ time }}</span>
    <button class="copy-btn" type="button" :title="copied ? '已复制' : '复制回复'" aria-label="复制回复" @click="$emit('copy')">
      <AppIcon :name="copied ? 'check' : 'copy'" :size="14" />
    </button>
    <div v-if="expanded && metrics.length" class="usage">{{ metrics.join(' · ') }}</div>
  </footer>
</template>

<style scoped>
.reply-footer { display:flex; width:100%; gap:4px 10px; align-items:center; flex-wrap:wrap; margin-top:6px; font-size:11.5px; font-variant-numeric:tabular-nums; color:var(--muted); }
.model { max-width:45%; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
.time { margin-left:auto; }
button { display:inline-flex; align-items:center; padding:3px; min-height:24px; border:0; border-radius:5px; color:inherit; font:inherit; background:transparent; cursor:pointer; }
button:hover,button[aria-expanded=true] { color:var(--text); background:var(--surface); }
.usage { flex:1 0 100%; line-height:1.7; overflow-wrap:anywhere; }
</style>
