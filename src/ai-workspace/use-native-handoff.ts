import { computed, ref, watch, type Ref } from 'vue';
import { pathKey } from './workspace-path';
import type { useNativeAgent } from './use-native-agent';

interface Draft { text:string; articles:unknown[]; resources:unknown[]; recipient?:string; recipientDir?:string }
export function useNativeHandoff(agent:ReturnType<typeof useNativeAgent>, drafts:Record<string,Draft>,
  draft:Ref<Draft>, available:()=>boolean, menu:()=>{paths:()=>string[];clear:()=>void}|undefined,
  notice:Ref<string>, resetMounts:()=>void, focus:()=>void) {
  const open = ref(false), issue = ref('');
  const paths = ref<string[]>([]);
  const identity = () => JSON.stringify([agent.currentId.value,agent.activeAgentId.value,agent.activeCwd.value]);
  const wrongTarget = computed(()=>Boolean((draft.value.recipient && draft.value.recipient !== agent.activeAgentId.value) ||
    (draft.value.recipientDir && draft.value.recipientDir !== pathKey(agent.activeCwd.value))));
  watch([identity,available],()=>{ open.value = false; },{flush:'sync'});
  watch(()=>draft.value.text,text=>{ if (!text) { delete draft.value.recipient; delete draft.value.recipientDir; } },{flush:'sync'});
  const compact=ref(false);
  function show(continuation=false) {
    if (continuation && !agent.current.value) { notice.value='请先选择需要续接的本机会话。'; return; }
    if (continuation && menu()?.paths().length) { notice.value='请先处理已选项目附件，续接不会携带附件。'; return; }
    compact.value=continuation;
    if (!available()) { notice.value='请先完成当前任务并处理附件或队列。'; return; }
    issue.value=''; notice.value=''; paths.value=menu()?.paths() || []; open.value=true;
  }
  function cancel() { open.value=false; focus(); }
  function prepare(target:string,text:string) {
    if (!open.value || !available()) return;
    const next = target ? drafts['new-native:'+pathKey(agent.activeCwd.value)] : draft.value;
    if (next && (next.text || next.articles.length || next.resources.length)) {
      issue.value='目标输入框已有草稿，请先保留或清空原草稿。也可以复制上方预览。'; return;
    }
    const sourceMenu = menu();
    if (target && !agent.prepareHandoff(target)) {
      issue.value='目标 Agent 或工作目录不可用，请重新检查。'; return;
    }
    sourceMenu?.clear();
    if (target) resetMounts();
    draft.value.text=text;
    draft.value.recipient=target || undefined;
    notice.value=target ? `已为 ${agent.activeAgentLabel.value} 准备新会话草稿，请核对模型和工具权限后再发送。` : '已生成本地草稿，尚未发送。';
    cancel();
  }
  return { open,compact,issue,paths,show,cancel,prepare,wrongTarget };
}
