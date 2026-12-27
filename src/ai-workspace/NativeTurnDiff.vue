<script setup lang="ts">
import { computed, ref } from 'vue';
import type { GitTurn } from '../services/native-bridge.service';

const props = defineProps<{ turn: GitTurn }>();
const selected = ref('');
const added = computed(() => props.turn.files.reduce((sum, row) => sum + row.added, 0));
const removed = computed(() => props.turn.files.reduce((sum, row) => sum + row.removed, 0));
</script>

<template>
  <details class="turn-diff">
    <summary>本轮期间变更 · {{ turn.files.length }} 个文件 <b v-if="added">+{{ added }}</b> <i v-if="removed">−{{ removed }}</i> {{ turn.notice ? '· 结果不完整' : '' }}</summary>
    <p>对比执行前后的工作树文本，可能包含同期手动修改。不含仅暂存操作。</p>
    <p v-if="turn.notice">{{ turn.notice }}</p>
    <template v-for="row in turn.files" :key="row.file">
      <button type="button" :aria-expanded="selected === row.file" :title="row.file" @click="selected = selected === row.file ? '' : row.file">
        {{ row.kind }} <span>{{ row.file }}</span><b>+{{ row.added }}</b><i>−{{ row.removed }}</i>
      </button>
      <template v-if="selected === row.file">
        <pre v-if="row.patch"><span v-for="(line, index) in row.patch.split('\n')" :key="index" :class="{ add: line.startsWith('+'), del: line.startsWith('-') }">{{ line }}</span></pre>
        <p v-else>空文件或差异超过预览上限。</p>
      </template>
    </template>
  </details>
</template>

<style scoped>
.turn-diff { margin:8px 0; min-width:0; max-width:100%; color:var(--muted); font-size:12px; }
summary,button { cursor:pointer; padding:6px; }
button { width:100%; border:0; background:transparent; display:flex; align-items:center; gap:9px; color:var(--muted); font:inherit; }
button span { flex:1; text-align:left; white-space:pre; overflow:hidden; text-overflow:ellipsis; color:var(--text); }
button:hover,button[aria-expanded=true] { background:var(--surface); }
b,i { padding:1px 4px; border-radius:4px; color:var(--text); font-style:normal; font-weight:500; }
b,.add { background:color-mix(in srgb,#22c55e 16%,transparent); }
i,.del { background:color-mix(in srgb,#ef4444 16%,transparent); }
pre { margin:4px 0; overflow:auto; max-height:320px; color:var(--text); font:12px/1.6 ui-monospace,monospace; }
pre span { display:block; width:max-content; min-width:100%; }
</style>
