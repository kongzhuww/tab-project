import { materialBlock } from './draft-material';
import { resolveMcpToolPermission, type McpServerConfig } from '../services/mcp-schema';
import { MESSAGE_CHAR_LIMIT, messageWithArticles, retrievalExcerpts, retrievalPrefix, type MessageDraft } from './session-content';
import { messageWithResources } from './resource-content';

interface ProjectSummary {
  chars: number;
  items: string[];
  choosing: boolean;
}
export interface InputPart { label: string; chars: number; items: string[] }
export type InputInspection = ReturnType<typeof inspectInput>;

// Use the real serializers for wrapping costs. Only counts and display labels leave this helper.
export function inspectInput(options: {
  draft: MessageDraft;
  project?: ProjectSummary;
  selected: readonly { module: string; title?: string; untrustedExcerpt?: string }[];
  native: boolean;
  queue: boolean;
  retrievalOpen: boolean;
}) {
  const { draft, selected, native, project, queue } = options;
  const text = draft.text.trim();
  const command = native && !queue && (/^!\s*\S/.test(text) || /^\/sh +\S/.test(text));
  const lookup = !queue && /^@资料(?:\s+|$)/.test(text) && !options.retrievalOpen;
  const rows: InputPart[] = [];
  const warnings: string[] = [];
  let mode = queue ? '加入队列' : '发送消息';
  if (project?.choosing) mode = '选择命令或引用';
  else if (lookup) mode = '检索资料';
  else if (command) mode = '本机直接命令';
  const local = command || lookup || !!project?.choosing;
  if (local) warnings.push(command ? '直接执行，不经过 Agent。附件不会作为命令参数。' : '当前操作不会发送模型消息。');
  if (project?.items.length && (command || selected.length)) warnings.push('无法发送：项目引用不能与直接命令或跨模块检索混用。');
  if (queue && (draft.articles.length || draft.resources.length || draft.materials?.length || selected.length || project?.items.length)) warnings.push('队列仅接受纯文本，请先移除附件。');
  if (!local) {
    rows.push({ label: '输入文本', chars: text.length, items: [] });
    if (selected.length) {
      const excerpts = retrievalExcerpts(selected);
      rows.push({ label: '跨模块检索 · 发送前复核', chars: retrievalPrefix(excerpts).length,
        items: selected.map(item => `${item.module} · ${item.title || '未命名资料'}`) });
    }
    if (draft.materials?.length) rows.push({ label: '本条消息素材',
      chars: materialBlock(draft.materials).length, items: draft.materials.map(item => item.title) });
    if (draft.articles.length) rows.push({ label: 'AI 热点 · 摘要', chars: messageWithArticles('', draft.articles).length,
      items: draft.articles.map(item => item.title) });
    if (draft.resources.length) rows.push({ label: '资料附件', chars: messageWithResources('', draft.resources).length,
      items: draft.resources.map(item => {
        const type = item.kind === 'bilibili' ? 'B站' : item.kind === 'github' ? 'GitHub' : 'Todoist';
        const body = item.kind === 'todoist' ? (item.description ? '含描述' : '任务信息') :
          item.includeText && item.text ? (item.kind === 'github' ? '含 README' : '含字幕') : '仅元数据';
        if (item.kind === 'github' && item.visibility === 'private') warnings.push('包含私有仓库资料，请核对接收方。');
        return `${type} · ${item.title} · ${body}${item.truncated && (item.kind === 'todoist' || (item.includeText && item.text)) ? '（截取）' : ''}`;
      }) });
    if (project?.items.length) rows.push({ label: '项目引用 · 发送前复核', chars: project.chars + 2, items: project.items });
  }
  const chars = rows.reduce((sum, row) => sum + row.chars, 0);
  if (native && chars > MESSAGE_CHAR_LIMIT) warnings.push('内容超过本机 Host 的 100,000 字符上限。');
  if (!text && chars) warnings.push('请补充提问后再发送。');
  return { rows, warnings, chars, mode, local };
}

export function inspectMcp(servers: McpServerConfig[], mounted: string[], route: 'acp' | 'cli' | 'api' | 'local') {
  // Never forward the server object, command line, URL, environment or request headers to the inspector.
  return servers.filter(s => s.enabled && mounted.includes(s.id)).map(s => {
    let state = '本次不传递';
    if (route === 'cli') state = 'CLI 自管，未注入';
    if (route === 'acp') state = (s.transport === 'stdio' && s.command) || s.url ? '随 ACP 会话请求传递配置' : '配置不完整';
    if (route === 'api') {
      const counts = { allow: 0, ask: 0, deny: 0 };
      for (const tool of s.cachedTools || []) counts[resolveMcpToolPermission(s, tool.name)]++;
      state = counts.allow + counts.ask ? `${counts.allow} 自动 · ${counts.ask} 询问 · ${counts.deny} 禁用` : '无可用工具';
    }
    return { name: s.name, state };
  });
}

export interface ContextPlan {
  input: InputInspection;
  target: string;
  model: string;
  cwd: string;
  session: string;
  tools: string;
  mcp: ReturnType<typeof inspectMcp>;
  queued: number;
  tracking: boolean;
  guidanceSupported: boolean;
  windowSource: string;
  connected: boolean;
}
