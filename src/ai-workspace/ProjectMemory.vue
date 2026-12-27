<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { AppButton, SegmentedTabs } from '../sdk/ui';
import { watchLocalStorageKeys } from '../core/storage-repo';
import { kinds, memoryPreview, NOTE_LIMIT, TEXT_LIMIT, openProjectMemory, type MemoryKind, type Note } from './project-memory';

const props=defineProps<{cwd:string;active:boolean;target:string;targetKey:string;blocked:string}>();
const emit=defineEmits<{insert:[text:string]}>();
const options=Object.entries(kinds).map(([value,label])=>({value,label}));
const rows=ref<Note[]>([]),selected=ref<string[]>([]),editing=ref<Note>();
const text=ref(''),kind=ref<MemoryKind>('decision'),deleting=ref(''),message=ref('');
const busy=ref(false),ready=ref(false);
const chosen=computed(()=>rows.value.filter(row=>selected.value.includes(row.id)));
const preview=computed(()=>memoryPreview(chosen.value));
const stale=computed(()=>editing.value && !rows.value.some(row=>row.id===editing.value?.id && row.revision===editing.value?.revision));
let store:Awaited<ReturnType<typeof openProjectMemory>>|undefined;
let version=0;
function report(err:unknown) { message.value=err instanceof Error ? err.message : '无法操作本机存储，请重试。'; }
watch([()=>props.active,()=>props.targetKey,()=>props.cwd],([active],_,cleanup)=>{
  const stamp=++version;
  selected.value=[]; deleting.value=''; ready.value=false; message.value=''; rows.value=[]; store=undefined;
  if (!active) return;
  let stop:(()=>void)|undefined;
  cleanup(()=>{stop?.();});
  void openProjectMemory(props.cwd).then(db=>{
    if (stamp!==version) return;
    store=db;
    let request=0;
    async function refresh() {
      const id=++request;
      try {
        const next=await db.read();
        if (stamp!==version || id!==request) return;
        if (selected.value.some(key=>!next.some(row=>row.id===key && row.revision===rows.value.find(old=>old.id===key)?.revision))) {
          selected.value=[]; message.value='已选记忆发生变化，请重新勾选。';
        }
        deleting.value='';rows.value=next;ready.value=true;
      } catch (err) { if (stamp===version && id===request) { ready.value=false;report(err); } }
    }
    stop=watchLocalStorageKeys([db.key],()=>{void refresh();});
    void refresh();
  }).catch(err=>{if (stamp===version) report(err);});
},{immediate:true,flush:'sync'});
onBeforeUnmount(()=>{version++;});
function edit(row?:Note) {
  editing.value=row; text.value=row?.text || ''; kind.value=row?.kind || 'decision';
  deleting.value=''; message.value='';
}
async function run(action:'save'|'delete'|'insert',row?:Note) {
  if (!store || !ready.value || !props.active || busy.value) return;
  if (action==='delete' && row && deleting.value!==row.id) {deleting.value=row.id;return;}
  const stamp=version;
  const active=()=>stamp===version && props.active;
  busy.value=true; message.value='';
  try {
    if (action==='insert') {
      await store.verify(chosen.value.slice(),value=>{
        if (active() && !props.blocked && value===preview.value) emit('insert',value);
      });
    } else {
      await store.change(row ? {op:'delete',original:row} :
        {op:'save',original:editing.value,kind:kind.value,text:text.value},active);
      if (active()) {
        if (!row) edit();
        message.value=row ? '已删除本机记录。' : '已保存到当前目录的本机记忆。';
      }
    }
  } catch (err) { if (active()) report(err); }
  finally { busy.value=false; }
}
</script>

<template>
  <section class="project-memory" aria-label="项目记忆">
    <p>当前目录 · {{ cwd }}</p>
    <p>同目录的本机 Agent 共用这份记录。仅存本机，不加密、不同步，不写入项目文件，也不自动发送。不要记录密钥。切换目录前请先保存。</p>
    <form v-if="ready" @submit.prevent="run('save')">
      <SegmentedTabs :model-value="kind" :options="options" size="sm" aria-label="记录类别" :disabled="busy" @update:model-value="kind=$event as MemoryKind" />
      <textarea v-model="text" class="memory-text" aria-label="记忆内容" :disabled="busy" :maxlength="TEXT_LIMIT" rows="3" placeholder="例如：数据库迁移必须先在临时副本中验证。" />
      <footer>
        <span>{{ text.length }} / {{ TEXT_LIMIT }} 字 · {{ rows.length }} / {{ NOTE_LIMIT }} 条</span>
        <AppButton v-if="editing || text" size="xs" variant="ghost" :disabled="busy" @click="edit()">取消</AppButton>
        <AppButton size="sm" type="submit" class="memory-save" :disabled="busy || !text.trim() || !!stale">{{ editing ? '保存修改' : '添加记忆' }}</AppButton>
      </footer>
      <p v-if="stale" role="alert">原记录已变化，请复制需要保留的文字并取消编辑。</p>
    </form>
    <p v-if="message" role="status">{{ message }}</p>
    <article v-for="row in rows" :key="row.id">
      <label><input v-model="selected" :disabled="busy" type="checkbox" :value="row.id" /><strong>{{ kinds[row.kind] }}</strong> {{ row.text }}</label>
      <footer>
        <AppButton class="memory-edit" size="xs" variant="ghost" :disabled="busy || !!text || !!editing" @click="edit(row)">编辑</AppButton>
        <AppButton v-if="deleting===row.id" size="xs" variant="ghost" :disabled="busy" @click="deleting=''">取消</AppButton>
        <AppButton class="memory-delete" size="xs" variant="ghost" :disabled="busy || editing?.id===row.id" @click="run('delete',row)">{{ deleting===row.id ? '确认删除' : '删除' }}</AppButton>
      </footer>
    </article>
    <template v-if="preview">
      <h3>草稿预览 · {{ preview.length }} / 12000 字 · 约 {{ Math.ceil(preview.length/3) }} Token</h3>
      <pre>{{ preview }}</pre>
      <p>只放入勾选的文字。发送后会进入历史，也可能传给云端模型。</p>
      <p v-if="blocked">{{ blocked }}</p>
      <AppButton class="memory-insert" size="sm" variant="primary" :disabled="busy || !ready || !!blocked || preview.length>12000" @click="run('insert')">放入{{ target }}草稿</AppButton>
    </template>
  </section>
</template>

<style scoped>
.project-memory { overflow-wrap:anywhere; }
form,article,pre { border:1px solid var(--border); background:var(--panel); border-radius:12px; padding:12px; margin:10px 0; }
article,footer { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
footer { justify-content:flex-end; }
label { flex:1 1 240px; min-width:0; }
label,pre { white-space:pre-wrap; line-height:1.6; }
input { accent-color:var(--brand-accent); margin-right:8px; }
textarea { display:block; width:100%; box-sizing:border-box; padding:10px; margin:12px 0; border-radius:8px; border:1px solid var(--border); font:inherit; color:var(--text); background:var(--surface); resize:vertical; }
span,p { color:var(--muted); line-height:1.6; }
span { margin-right:auto; }
[role=alert],[role=status] { color:var(--brand-accent); }
</style>
