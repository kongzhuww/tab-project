<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { AppButton } from '../sdk/ui';
import { contextEntries, manageSaved, savedSets } from './context-basket';
import { SAVE_LIMIT } from './context-library';
import { entryTitle, sourceLabels } from './context-set';

const props=defineProps<{active:boolean}>();
const count=computed(()=>contextEntries.value.filter(item=>item.kind!=='file').length);
const name=ref(''),pending=ref(''),message=ref(''),busy=ref(false);
let version=0;
watch(()=>props.active,()=>{version++;pending.value='';message.value='';});
async function run(op:'save'|'merge'|'delete',value:string) {
  if (!props.active || busy.value) return;
  const snapshot=version;
  busy.value=true; message.value='';
  try {
    await manageSaved(op,value,()=>props.active && version===snapshot);
    if (op==='save') name.value='';
    message.value=op==='save' ? '已保存到本机。' : op==='merge' ? '已合并到临时集合，请核对分享预览。' : '已删除保存的副本。';
  } catch (error) { message.value=error instanceof Error ? error.message : '操作失败，请重试。'; }
  finally { pending.value='';busy.value=false; }
}
</script>

<template>
  <details class="context-library" @toggle="pending=''">
    <summary>保存与复用 · 本机 {{ savedSets.length }} / {{ SAVE_LIMIT }}</summary>
    <p>只保存名称和资料索引，不含任务、显示标题或项目文件。重启后保留，不加密、不同步。合并不会替换现有资料。</p>
    <form @submit.prevent="run('save',name)">
      <input v-model="name" class="set-name" aria-label="资料集名称" placeholder="给当前资料集命名" maxlength="48" :disabled="busy" />
      <AppButton class="save-set" size="sm" type="submit" :disabled="!count || !name.trim() || busy">保存 {{ count }} 条</AppButton>
    </form>
    <div v-for="set in savedSets" :key="set.id" class="saved-set">
      <details>
        <summary>{{ set.name }} · {{ set.entries.length }} 条</summary>
        <p v-for="(item,i) in set.entries" :key="i">{{ sourceLabels[item.kind] }} · {{ entryTitle(item) }}</p>
      </details>
      <AppButton class="merge-set" size="xs" :disabled="busy" @click="run('merge',set.id)">合并</AppButton>
      <AppButton v-if="pending===set.id" size="xs" variant="ghost" :disabled="busy" @click="pending=''">取消</AppButton>
      <AppButton class="delete-set" size="xs" variant="ghost" :disabled="busy" @click="pending===set.id ? run('delete',set.id) : pending=set.id">{{ pending===set.id ? '确认删除' : '删除' }}</AppButton>
    </div>
    <p v-if="message" role="status">{{ message }}</p>
  </details>
</template>

<style scoped>
.context-library { margin:12px 0; border:1px solid var(--border); border-radius:12px; padding:12px 16px; background:var(--panel); }
summary { cursor:pointer; overflow-wrap:anywhere; color:var(--heading); }
p { color:var(--muted); overflow-wrap:anywhere; }
form,.saved-set { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.saved-set { border-top:1px solid var(--border); padding-top:10px; margin-top:10px; }
.saved-set details,input { flex:1 1 160px; min-width:0; }
input { font:inherit; padding:8px; color:var(--text); background:var(--panel); border:1px solid var(--border); border-radius:8px; }
</style>
