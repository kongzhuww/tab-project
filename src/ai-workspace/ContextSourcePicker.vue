<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { dragReference } from '../layout/hanging-rail';
import { AppButton, CustomSelect } from '../sdk/ui';
import HandoffVideoPicker from './HandoffVideoPicker.vue';
import type { HandoffVideo } from './handoff-video';
import { entryKey,entryTitle,repositoryName,sourceLabels,type ContextEntry,type ContextSource } from './context-set';
import { lookupContext, type ContextPage } from './context-sources';

const props=defineProps<{ cwd:string; canSearchFiles:boolean; selected:ContextEntry[] }>();
const emit=defineEmits<{ add:[entry:ContextEntry] }>();
const options=Object.entries(sourceLabels).map(([value,label])=>({value,label}));
const source=ref<ContextSource>('video');
const query=ref(''),video=ref<HandoffVideo>(),page=ref<ContextPage>(),error=ref(''),busy=ref(false);
const listOnly=computed(()=>source.value==='rss'||source.value==='todoist');
const repo=computed(()=>repositoryName(query.value));
const selected=computed(()=>new Set(props.selected.map(entryKey)));
let controller:AbortController|undefined;
function reset() {
  controller?.abort(); controller=undefined; busy.value=false; page.value=undefined; error.value='';
}
watch([source,()=>props.cwd],()=>{reset();query.value='';video.value=undefined;},{flush:'sync'});
watch(query,reset,{flush:'sync'});
onBeforeUnmount(reset);
async function find(more=false) {
  const kind=source.value;
  if (busy.value || kind==='video') return;
  if (kind==='github') {
    if (repo.value) emit('add',{kind,repo:repo.value});
    return;
  }
  const next=more ? page.value?.next : undefined;
  reset();
  const request=controller=new AbortController();
  busy.value=true;
  try {
    const result=await lookupContext(kind,query.value.trim(),props.cwd,request.signal,next);
    if (!request.signal.aborted) page.value=result;
  } catch (err) {
    if (!request.signal.aborted) error.value=err instanceof Error ? err.message : '读取失败，请重试。';
  } finally { if (request===controller) busy.value=false; }
}
</script>

<template>
  <section class="source-picker" aria-label="添加资料">
    <CustomSelect :model-value="source" :options="options" aria-label="资料来源" @update:model-value="source=$event as ContextSource" />
    <small>点击附到当前消息，或拖到顶部挂架。</small>
    <template v-if="source==='video'">
      <HandoffVideoPicker v-model="video" />
      <AppButton v-if="video" class="add-video" size="sm" @click="emit('add',{kind:'video',video})">附到消息</AppButton>
    </template>
    <p v-else-if="source==='file' && !canSearchFiles">请先连接支持项目引用的本机 Agent，并选择 Git 工作目录。</p>
    <template v-else>
      <p v-if="source==='github'">只保留 owner/name，私有仓库名称也将出现在预览中。</p>
      <p v-else-if="source==='file'">仅检索当前 Git 目录的相对路径，不附文件正文。切换目录后需重新选择。</p>
      <p v-else>名称仅在本地显示。仅发送类型和 ID，读取详情时仍需相应授权。</p>
      <form @submit.prevent="find()">
        <input v-if="!listOnly" v-model="query" class="source-query" maxlength="256" autocomplete="off" :aria-label="sourceLabels[source]" :placeholder="source==='github' ? 'owner/name 或 GitHub 仓库链接' : source==='file' ? '输入文件名' : '输入标题关键词'" />
        <AppButton size="sm" type="submit" :loading="busy" :disabled="source==='github' ? !repo : !listOnly && !query.trim()">
          {{ source==='github' ? '附到消息' : listOnly ? '列出'+sourceLabels[source] : '搜索' }}
        </AppButton>
      </form>
      <div v-if="source==='github' && repo" class="result" draggable="true"
        @dragstart.stop="dragReference($event,{kind:'github',repo},sourceLabels.github)">
        <span>{{ repo }}</span><small>拖到顶部挂架</small>
      </div>
      <p v-if="source==='github' && query && !repo">请填写 GitHub 仓库根地址或 owner/name。</p>
      <p v-if="error" role="alert">{{ error }}</p>
      <template v-if="page">
        <p v-if="!page.rows.length">没有找到匹配项。</p>
        <div class="results">
          <div v-for="item in page.rows" :key="entryKey(item)" class="result" draggable="true"
            @dragstart.stop="dragReference($event,item,sourceLabels[item.kind])">
            <span>{{ entryTitle(item) }}<small v-if="'id' in item">ID · {{ item.id }}</small></span>
            <AppButton size="xs" :disabled="selected.has(entryKey(item))" @click="emit('add',item)">{{ selected.has(entryKey(item)) ? '已附上' : '附到消息' }}</AppButton>
          </div>
        </div>
        <AppButton v-if="page.next" size="sm" variant="ghost" @click="find(true)">下一页</AppButton>
        <p v-if="page.limited">仅显示部分匹配，请缩小搜索范围。</p>
      </template>
    </template>
  </section>
</template>

<style scoped>
.source-picker { min-width:0; }
form,.result { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.source-query { flex:1; min-width:110px; padding:9px; font:inherit; color:var(--text); border:1px solid var(--border); border-radius:9px; background:var(--surface); }
.results { max-height:285px; overflow:auto; margin-top:10px; }
.source-picker [draggable="true"] { cursor:grab; }
.result { padding:8px 0; border-bottom:1px solid var(--border); }
.result span { flex:1; min-width:90px; overflow-wrap:anywhere; }
small { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
p,small { color:var(--muted); line-height:1.6; }
.add-video { margin-top:8px; }
</style>
