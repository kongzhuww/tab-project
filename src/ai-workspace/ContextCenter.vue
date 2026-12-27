<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { AppButton, SegmentedTabs } from '../sdk/ui';
import ProjectMemory from './ProjectMemory.vue';
import { onAiRetrievalRevoked } from '../services/ai-resource-retrieval';
import ContextSourcePicker from './ContextSourcePicker.vue';
import TerminalHandoff from './TerminalHandoff.vue';
import ContextLibrary from './ContextLibrary.vue';
import { contextEntries as entries, addContext, removeContext, dropFiles, purgeContext, verifyBasket,
  basketIssue, sessionShared, bookmarkRevocations } from './context-basket';
import { CONTEXT_LIMIT, contextIndex, entryKey, entryTitle, sourceLabels, type ContextEntry } from './context-set';
import { gated } from './context-sources';

const props=defineProps<{active:boolean;cwd:string;native:boolean;canSearchFiles:boolean;target:string;targetKey:string;blocked:string}>();
const emit=defineEmits<{insert:[text:string]}>();
const task=ref(''),message=ref('');
const view=ref('collection');
const tabs=[{value:'collection',label:'资料集'},{value:'memory',label:'项目记忆'}];
const collecting=computed(()=>props.active && view.value==='collection');
watch(view,()=>{sharing.value=false;clearing.value=false;version++;},{flush:'sync'});
const pickerKey=ref(0),sharing=ref(false),checking=ref(false);
const preview=computed(()=>contextIndex(entries.value,task.value,props.cwd));
const valid=computed(()=>collecting.value && !!preview.value && preview.value.length<=12000);
let version=0;
function resetPicker() { pickerKey.value++; version++; }
const clearing=ref(false);
watch(entries,()=>{clearing.value=false;},{flush:'sync'});
async function remove(item?:ContextEntry) {
  if (!item && !clearing.value) {clearing.value=true;return;}
  try {
    await removeContext(item);
    message.value='';
    if (!item) { resetPicker(); clearing.value=false; }
  } catch { message.value='无法移除，请核对最新集合后重试。'; }
}
async function add(item:ContextEntry) {
  if (!collecting.value) return;
  if (!contextIndex([item],'',props.cwd)) { message.value='资料标识或路径无效，请重新选择。'; return; }
  const key=pickerKey.value;
  try {
    await addContext(item,undefined,()=>collecting.value && pickerKey.value===key);
    message.value='';
  } catch (err) { message.value=err instanceof Error ? err.message : '加入失败。'; }
}
const stop=onAiRetrievalRevoked(()=>{
  resetPicker(); message.value='授权已变化，请重新选择受影响的资料。';
  void purgeContext(gated);
});
watch(bookmarkRevocations,()=>{resetPicker();message.value='书签权限已撤销。';},{flush:'sync'});
onBeforeUnmount(()=>{version++;stop();});
watch(()=>props.cwd,cwd=>{
  resetPicker();
  if (entries.value.some(item=>item.kind==='file' && item.cwd!==cwd)) {
    dropFiles(cwd);message.value='工作目录已变化，已移除原目录的相对路径。';
  }
},{flush:'sync',immediate:true});
watch([preview,()=>props.targetKey,()=>props.active,sharing],()=>{version++;},{flush:'sync'});
watch(()=>props.active,active=>{if (!active) { sharing.value=false;clearing.value=false; }});
async function verify() {
  if (!valid.value || checking.value) return false;
  const snapshot=version;
  checking.value=true; message.value='';
  try {
    await verifyBasket();
    if (snapshot!==version || !valid.value) { message.value='资料或目标已变化，请重新核对。'; return false; }
    return true;
  } catch (err) { message.value=err instanceof Error ? err.message : '无法核对资料授权。'; return false; }
  finally {checking.value=false;}
}
async function insert() {
  const key=props.targetKey, text=preview.value;
  if (await verify() && !props.blocked && props.active && key===props.targetKey && text===preview.value) emit('insert',text);
}
</script>

<template>
  <section class="context-center" aria-label="上下文中心">
    <div class="center-body">
      <header><h2>上下文中心</h2><SegmentedTabs v-model="view" class="context-tabs" aria-label="上下文类型" :options="tabs" size="sm" /></header>
      <p v-if="view==='memory' && (!native || !cwd)">请先选择本机 Agent 和工作目录。</p>
      <ProjectMemory v-if="native && cwd" v-show="view==='memory'" :key="cwd" :active="active && view==='memory'"
        :cwd="cwd" :target="target" :target-key="targetKey" :blocked="blocked" @insert="emit('insert',$event)" />
      <template v-if="view==='collection'">
      <header><span>{{ sessionShared ? '跨标签页临时集合' : '仅本页' }} · {{ entries.length }} / {{ CONTEXT_LIMIT }}</span></header>
      <p v-if="sessionShared">同一浏览器配置内共享临时集合，刷新保留，退出浏览器后清空。任务和项目文件仅留在本页。分享前请核对下方索引。</p>
      <p v-else>当前环境仅支持本页临时收集，刷新后清空。</p>
      <p v-if="basketIssue" role="alert">{{ basketIssue }}</p>
      <ContextLibrary v-if="sessionShared" :active="active" />
      <div class="columns">
        <div class="card"><h3>选择来源</h3>
          <ContextSourcePicker v-if="active" :key="pickerKey" :cwd="cwd" :can-search-files="canSearchFiles" :selected="entries" @add="add" />
        </div>
        <div class="card">
          <header><h3>已选资料</h3><AppButton v-if="clearing" size="xs" variant="ghost" @click="clearing=false">取消</AppButton>
            <AppButton class="clear-set" size="xs" variant="ghost" :disabled="!entries.length" @click="remove()">{{ clearing ? '确认清空' : '清空临时集合' }}</AppButton></header>
          <p v-if="clearing">清空{{ sessionShared ? '所有标签页的临时资料和' : '' }}本页文件，保留任务和已保存的集合。</p>
          <p v-if="entries.length>CONTEXT_LIMIT" role="alert">请移除部分条目后再分享。</p>
          <p v-if="!entries.length">可在 B站、GitHub 星标和书签菜单中点「加入上下文」，也可在这里选择资料。</p>
          <ol v-else>
            <li v-for="(entry,i) in entries" :key="entryKey(entry)">
              <div><span>{{ i+1 }} · {{ sourceLabels[entry.kind] }}</span><strong>{{ entryTitle(entry) }}</strong></div>
              <AppButton size="xs" variant="ghost" :aria-label="`移除第 ${i+1} 条资料`" @click="remove(entry)">移除</AppButton>
            </li>
          </ol>
          <label>任务（可选）<textarea v-model="task" rows="3" maxlength="3000" placeholder="希望模型如何使用这些资料？" /></label>
        </div>
      </div>
      <p v-if="message" role="status">{{ message }}</p>
      <div v-if="entries.length" class="preview card">
        <header><h3>分享预览</h3><span>{{ preview.length }} / 12000 字 · 约 {{ Math.ceil(preview.length/3) }} Token</span></header>
        <pre>{{ preview }}</pre>
        <p v-if="!preview || preview.length>12000" role="alert">请检查资料标识或减少资料数量。</p>
        <p>此处不含资料正文。发送后索引会进入聊天历史，后续读取的内容也可能传给云端模型。</p>
        <p v-if="blocked">{{ blocked }}</p>
        <footer>
          <AppButton class="context-to-chat" size="sm" variant="primary" :disabled="!!blocked || !valid || checking" @click="insert">放入{{ target }}草稿</AppButton>
          <AppButton class="context-share" size="sm" variant="secondary" :aria-expanded="sharing" @click="sharing=!sharing">{{ sharing ? '收起终端分享' : '分享给终端' }}</AppButton>
        </footer>
      </div>
      <div v-if="sharing && active" class="card sharing">
        <h3>终端分享</h3>
        <p>与会话交接共用一个发布位置。清空临时集合不会撤销已发布的副本。</p>
        <TerminalHandoff :text="preview" :valid="valid" :before-publish="verify" :importing="false" issue="" :attachments="false" />
      </div>
      <AppButton v-if="!entries.length && !sharing" size="sm" variant="ghost" @click="sharing=true">查看或撤销终端分享</AppButton>
      </template>
    </div>
  </section>
</template>

<style scoped>
.context-center { width:100%; min-width:0; min-height:0; flex:1; overflow:auto; color:var(--text); font-size:13px; }
.center-body { max-width:980px; margin:auto; padding:clamp(14px,3vw,38px); }
header,footer,li { display:flex; align-items:center; gap:8px; justify-content:space-between; }
header,footer { flex-wrap:wrap; }
footer { justify-content:flex-start; }
h2,h3 { margin:0; color:var(--heading); }
h2 { font-size:22px; }
h3 { font-size:15px; }
p,span { color:var(--muted); line-height:1.6; overflow-wrap:anywhere; }
.columns { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr)); gap:14px; }
.card { min-width:0; padding:16px; border:1px solid var(--border); border-radius:14px; background:var(--panel); margin-bottom:14px; }
.card>h3 { margin-bottom:14px; }
ol { list-style:none; padding:0; max-height:260px; overflow:auto; }
li { padding:8px 0; border-bottom:1px solid var(--border); }
li>div { min-width:0; flex:1; overflow-wrap:anywhere; }
li strong { display:block; font-weight:500; }
textarea,pre { display:block; padding:10px; width:100%; box-sizing:border-box; border:1px solid var(--border); border-radius:8px; color:var(--text); background:var(--surface); font:inherit; line-height:1.55; margin-top:6px; }
textarea { resize:vertical; }
pre { white-space:pre-wrap; overflow-wrap:anywhere; max-height:340px; overflow:auto; }
[role=status],[role=alert] { color:var(--brand-accent); }
</style>
