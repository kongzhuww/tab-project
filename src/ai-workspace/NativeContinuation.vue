<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { AppButton } from '../sdk/ui';
import { continuationText, emptySummary, extractContinuation, sections } from './continuation';
import type { useNativeAgent } from './use-native-agent';

const props=defineProps<{agent:ReturnType<typeof useNativeAgent>;issue:string;paths:readonly string[]}>();
const emit=defineEmits<{cancel:[];prepare:[target:string,text:string]}>();
const {current,activeAgentId,activeAgentLabel,activeCwd,handoffTargets}=props.agent;
const original=current.value;
const sourceId=original?.id,updated=original?.updatedAt,size=original?.messages.length;
const target=activeAgentId.value;
const stale=computed(()=>!sourceId || current.value?.id!==sourceId || current.value.updatedAt!==updated ||
  current.value.messages.length!==size || activeAgentId.value!==target);
const available=computed(()=>!!activeCwd.value && handoffTargets.value.some(row=>row.id===target));
const fields=reactive(emptySummary());
const selected=ref<string[]>([]);
const extracted=ref<ReturnType<typeof extractContinuation>>();
const preview=computed(()=>continuationText(fields,selected.value));
const valid=computed(()=>!props.paths.length && !stale.value && available.value && fields.goal.trim() && fields.next.trim() && preview.value.length<=12000);
function extract() {
  if (stale.value || !current.value) return;
  const result=extractContinuation(current.value.messages);
  extracted.value=result;
  for (const [key] of sections) if (!fields[key]) fields[key]=result.fields[key];
}
</script>

<template>
  <section class="continuation" aria-label="摘要续接" @keydown.esc.stop="emit('cancel')">
    <header><h2>摘要续接</h2><AppButton size="sm" variant="ghost" @click="emit('cancel')">取消</AppButton></header>
    <p>{{ activeAgentLabel }} · {{ activeCwd }}</p>
    <p>保留原会话，在同一目录为同一 Agent 新建草稿。不压缩原会话，不继承会话 ID、历史或 MCP 挂载。</p>
    <AppButton class="extract-summary" size="sm" variant="secondary" :disabled="stale || !!extracted" @click="extract">从普通问答提取摘要</AppButton>
    <p v-if="!extracted">本地摘录首个完整普通提问和最近 5 轮普通问答，只填空白栏。跳过命令、附件轮次和未完成回复。不会调用模型。</p>
    <p v-else>共 {{ extracted.total }} 轮，可提取 {{ extracted.eligible }} 轮，进展取最近 {{ extracted.recent }} 轮。摘录可能截断、含敏感文字或遗漏结论，请核对并补全。</p>
    <label v-for="[key,label] in sections" :key="key">{{ label }}{{ key==='goal' || key==='next' ? '（必填）' : '' }}
      <textarea v-model="fields[key]" :class="'summary-'+key" :rows="key==='progress'?5:2" maxlength="12000" />
    </label>
    <fieldset v-if="extracted?.paths.length">
      <legend>工具记录中的相对路径 · 仅传勾选项</legend>
      <label v-for="path in extracted.paths" :key="path"><input v-model="selected" type="checkbox" :value="path" />{{ path }}</label>
    </fieldset>
    <h3>草稿预览 · {{ preview.length }} / 12000 字 · 约 {{ Math.ceil(preview.length/3) }} Token</h3>
    <pre>{{ preview }}</pre>
    <p>只放入输入框，不自动发送。发送后文字会进入聊天历史，也可能传至云端。请核对模型与工具权限。</p>
    <p v-if="stale" role="alert">来源会话已变化，请返回后重新提取。</p>
    <p v-else-if="!available" role="alert">原 Agent 或工作目录不可用，请先检查连接。</p>
    <p v-else-if="issue" role="alert">{{ issue }}</p>
    <AppButton class="continue-prepare" size="sm" variant="primary" :disabled="!valid" @click="valid && emit('prepare',target,preview)">创建续接草稿</AppButton>
  </section>
</template>

<style scoped>
.continuation { flex:1; min-height:0; min-width:0; overflow:auto; max-width:800px; width:100%; margin:auto; padding:12px 14px 32px; box-sizing:border-box; color:var(--text); font-size:13px; overflow-wrap:anywhere; }
header { display:flex; align-items:center; justify-content:space-between; gap:8px; }
h2 { font-size:19px; margin:0; }
p,legend { color:var(--muted); line-height:1.6; }
label { display:block; margin:10px 0; }
textarea,pre { display:block; box-sizing:border-box; width:100%; padding:10px; margin-top:6px; background:var(--panel); color:var(--text); border:1px solid var(--border); border-radius:9px; font:inherit; line-height:1.5; }
textarea { resize:vertical; }
textarea:focus { outline:2px solid var(--brand-accent); }
pre { white-space:pre-wrap; }
fieldset { min-width:0; border:1px solid var(--border); border-radius:9px; }
[role=alert] { color:var(--brand-accent); }
</style>
