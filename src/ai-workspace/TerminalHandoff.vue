<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue';
import AppButton from '../sdk/ui/AppButton.vue';
import { RETURN_EXAMPLE } from '../readonly/handoff-api';
import { parseTerminalReturn } from './native-handoff';

declare const chrome:any;
const props = defineProps<{ text:string; valid:boolean; importing:boolean; issue:string; attachments:boolean; beforePublish?:()=>Promise<boolean> }>();
const emit = defineEmits<{ accept:[text:string] }>();
const raw = ref('');
const result = computed(()=>parseTerminalReturn(raw.value));
const ready = ref(false), busy = ref(false), status = ref('');
const revision = ref(''), code = ref(''), expires = ref(0), now = ref(Date.now());
const active = computed(()=>expires.value > now.value);
const command = computed(()=>code.value && active.value ? `tab-read read handoff.get --code ${code.value} --view full` : '');
let timer:ReturnType<typeof setInterval>;
async function request(operation:'publish'|'status'|'revoke') {
  if (busy.value || (operation==='publish' && !props.valid)) return;
  busy.value=true;
  status.value='';
  try {
    const snapshot=props.text;
    if (operation==='publish' && props.beforePublish && (!await props.beforePublish() || !props.valid || snapshot!==props.text)) return;
    const reply = await chrome.runtime.sendMessage({type:'readonly-native:handoff',operation,revision:revision.value,
      ...(operation==='publish' ? {text:props.text} : {})});
    if (!reply?.ok) { status.value=reply?.message || '无法读取状态，请刷新后重试。'; return; }
    if (revision.value!==reply.revision) code.value=reply.code || '';
    revision.value=reply.revision;
    expires.value=reply.expires;
    now.value=Date.now();
    if (operation==='status') ready.value=reply.ready;
    if (operation==='revoke') status.value='已撤销。已被读取的副本无法收回。';
  } catch { status.value='无法连接扩展后台，请刷新状态。'; }
  finally { busy.value=false; }
}
async function copy() {
  if (!command.value) return;
  try { await navigator.clipboard.writeText(command.value); status.value='已复制领取命令，请仅交给可信终端。'; }
  catch { status.value='复制失败，请手动复制上方命令。'; }
}
onMounted(()=>{
  void request('status');
  timer=setInterval(()=>{
    now.value=Date.now();
    if (revision.value && !active.value && !busy.value) { code.value=''; revision.value=''; void request('status'); }
  },1000);
});
onBeforeUnmount(()=>clearInterval(timer));
</script>

<template>
  <div class="terminal-handoff">
    <template v-if="importing">
      <p>请终端 Agent 按下方格式返回单个 JSON 对象。只粘贴对象，不要包含代码围栏或交接码。</p>
      <pre>{{ JSON.stringify(RETURN_EXAMPLE,null,2) }}</pre>
      <label>终端回传内容<textarea v-model="raw" rows="6" placeholder="粘贴 JSON，不会自动发送或执行" spellcheck="false" /></label>
      <p v-if="raw && !result" role="alert">请检查格式和三个非空文字字段。草稿最多 12000 字，不接受命令字段或额外参数。</p>
      <template v-if="result">
        <h3>回传预览 · 请核对来源与内容</h3>
        <pre class="return-preview">{{ result }}</pre>
        <p>只放入当前会话的输入框，不会自动发送。{{ attachments ? '确认后将移除已选项目附件。' : '' }}</p>
        <p v-if="issue" role="alert">{{ issue }}</p>
        <AppButton class="accept-return" size="sm" variant="primary" @click="emit('accept',result)">确认放入当前草稿</AppButton>
      </template>
    </template>
    <template v-else>
      <p>仅发布上方预览文字，不含工作目录、原会话 ID 或附件正文。已配对且持码的客户端可在 15 分钟内重复读取，可能将内容传至云端。命令可能留在终端历史中。</p>
      <p v-if="!ready">请先在只读设置中启用并连接支持交接的 Host（1.13.0 起）。</p>
      <template v-if="active">
        <p>已有交接单，{{ Math.ceil((expires-now)/60000) }} 分钟内失效。修改表单不会更新已发布内容。关闭面板不撤销。</p>
        <template v-if="command">
          <pre class="claim-command">{{ command }}</pre>
          <AppButton size="sm" @click="copy">复制领取命令</AppButton>
        </template>
        <p v-else>交接码仅在发布时展示。如需新码，请先撤销。</p>
        <AppButton class="revoke-handoff" size="sm" :disabled="busy" @click="request('revoke')">撤销交接单</AppButton>
      </template>
      <AppButton v-else class="publish-handoff" size="sm" variant="primary" :disabled="busy || !valid || !ready" @click="request('publish')">确认发布 15 分钟</AppButton>
      <AppButton size="sm" variant="ghost" :disabled="busy" @click="request('status')">刷新状态</AppButton>
      <p v-if="status" role="status">{{ status }}</p>
    </template>
  </div>
</template>

<style scoped>
.terminal-handoff { padding-bottom:12px; }
p { line-height:1.65; color:var(--muted); }
textarea,pre { display:block; box-sizing:border-box; width:100%; padding:10px; border:1px solid var(--border); border-radius:9px; background:var(--panel); color:var(--text); white-space:pre-wrap; overflow-wrap:anywhere; font-size:13px; line-height:1.5; }
textarea { resize:vertical; margin-top:6px; }
.claim-command { user-select:all; }
button { margin:3px 6px 3px 0; }
</style>
