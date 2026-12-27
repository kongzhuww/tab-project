<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import HandoffVideoPicker from './HandoffVideoPicker.vue';
import TerminalHandoff from './TerminalHandoff.vue';
import { AppButton, CustomSelect } from '../sdk/ui';
import { buildHandoff, handoffHints, type HandoffFields } from './native-handoff';
import type { useNativeAgent } from './use-native-agent';

const props = defineProps<{ agent:ReturnType<typeof useNativeAgent>; paths:string[]; issue:string }>();
const emit = defineEmits<{ cancel:[]; prepare:[target:string,text:string] }>();
const { current, activeAgentLabel, activeAgentId, activeCwd, handoffTargets } = props.agent;
const hints = handoffHints(current.value?.messages || []);
const fields = reactive<HandoffFields>({goal:'',decisions:'',references:'',next:'',paths:[]});
const modes = ['会话草稿','发布到终端','粘贴回传'] as const;
const mode = ref<typeof modes[number]>('会话草稿');
const target = ref(handoffTargets.value.find(item=>item.id !== activeAgentId.value)?.id || '');
const options = computed(() => [{value:'',label:'仅在当前输入框生成草稿'},
  ...handoffTargets.value.map(item=>({value:item.id,label:item.name+' · 新会话'}))]);
const goalInput = ref<HTMLTextAreaElement>();
const preview = computed(()=>buildHandoff(fields));
const valid = computed(()=>Boolean(fields.goal.trim() && fields.next.trim() && preview.value.length <= 12000));
const invalid = computed(()=> !valid.value ||
  (target.value && !handoffTargets.value.some(item=>item.id === target.value)));
const paths = [...new Set([...props.paths,...hints.paths])];
onMounted(()=>goalInput.value?.focus());
</script>

<template>
  <section class="handoff" aria-label="任务交接" @keydown.esc.stop="emit('cancel')">
    <header><h2>任务交接</h2><AppButton size="sm" variant="ghost" @click="emit('cancel')">取消</AppButton></header>
    <p class="origin">{{ activeAgentLabel }} · {{ activeCwd || '默认工作目录' }}</p>
    <nav aria-label="交接方式"><AppButton v-for="item of modes" :key="item" size="sm" :active="mode===item" :aria-pressed="mode===item" :variant="mode===item?'secondary':'ghost'" @click="mode=item">{{ item }}</AppButton></nav>
    <div v-show="mode!=='粘贴回传'">
    <div v-if="mode==='会话草稿'" class="recipient">接收方
      <CustomSelect :model-value="target" :options="options" aria-label="接收方" @update:model-value="target=String($event)" />
    </div>
    <p v-if="mode==='会话草稿' && target">沿用工作目录，不继承原会话 ID、历史或 MCP 挂载。目标 Agent 可能有文件和命令执行权限。</p>
    <div class="field-heading">
      <label for="handoff-goal">目标</label>
      <AppButton v-if="hints.question" size="xs" variant="ghost" :disabled="!!fields.goal" @click="fields.goal=hints.question">填入最近的纯文本提问（最多 2000 字）</AppButton>
    </div>
    <textarea id="handoff-goal" ref="goalInput" v-model="fields.goal" rows="2" placeholder="需要解决什么问题？" />
    <label>已确认的决策（可选）<textarea v-model="fields.decisions" rows="2" placeholder="已有结论、限制和不应改动的部分" /></label>
    <label>资料引用（可选）<textarea v-model="fields.references" rows="2" placeholder="手动填写链接、资料编号或文件路径" /></label>
    <HandoffVideoPicker v-model="fields.video" />
    <p v-if="mode==='会话草稿' && props.paths.length">确认后移除输入框中已选的项目附件；只有下方勾选的路径会写入草稿。</p>
    <fieldset v-if="paths.length">
      <legend>可选文件路径 · 来自已选引用或最近一次工具记录，仅传路径</legend>
      <label v-for="path in paths" :key="path"><input v-model="fields.paths" type="checkbox" :value="path" />{{ path }}</label>
    </fieldset>
    <label>下一步<textarea v-model="fields.next" class="handoff-next" rows="2" placeholder="希望接收方做什么？如何验收？" /></label>
    <h3>草稿预览 · {{ preview.length }} / 12000 · 约 {{ Math.ceil(preview.length / 3) }} Token</h3>
    <p v-if="fields.video">仅估算当前草稿，不含模型后续读取的资料。</p>
    <pre>{{ preview }}</pre>
    </div>
    <TerminalHandoff v-if="mode!=='会话草稿'" :importing="mode==='粘贴回传'" :text="preview" :valid="valid" :issue="issue" :attachments="!!paths.length && !!props.paths.length" @accept="emit('prepare','',$event)" />
    <template v-else>
    <p>确认后只填入输入框，不自动发送。发送时文字会进入聊天历史，可能传至云端。文件正文需另行预览并添加。</p>
    <p v-if="issue" role="alert">{{ issue }}</p>
    <footer><AppButton size="sm" variant="secondary" @click="emit('cancel')">取消</AppButton>
      <AppButton class="handoff-prepare" size="sm" variant="primary" :disabled="!!invalid" @click="emit('prepare',target,preview)">{{ target ? '确认并创建新会话草稿' : '生成本地草稿' }}</AppButton>
    </footer>
    </template>
  </section>
</template>

<style scoped>
.handoff { flex:1; min-height:0; overflow:auto; width:100%; max-width:800px; margin:auto; padding:12px 10px 32px; color:var(--text); font-size:13px; }
nav { display:flex; gap:5px; flex-wrap:wrap; margin:12px 0; }
header,footer,.field-heading { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; }
footer { justify-content:flex-end; }
h2 { font-size:19px; margin:0; }
h3 { font-size:13px; }
p,legend { color:var(--muted); line-height:1.6; overflow-wrap:anywhere; }
label { display:block; margin-top:10px; overflow-wrap:anywhere; }
.recipient { display:flex; align-items:center; flex-wrap:wrap; gap:10px; }
textarea,pre { display:block; width:100%; box-sizing:border-box; padding:10px; margin-top:6px; color:var(--text); background:var(--panel); border:1px solid var(--border); border-radius:9px; font:inherit; line-height:1.5; }
textarea { resize:vertical; }
textarea:focus { outline:2px solid var(--brand-accent); }
pre { white-space:pre-wrap; overflow-wrap:anywhere; background:var(--surface); }
fieldset { margin:12px 0; min-width:0; border:1px solid var(--border); border-radius:10px; }
input { margin-right:7px; accent-color:var(--brand-accent); }
[role=alert] { color:var(--brand-accent); }
</style>
