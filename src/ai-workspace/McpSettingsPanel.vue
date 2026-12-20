<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { AppSwitch } from '../sdk/ui';
import {
  deleteMcpServer,
  exportMcpServersJson,
  importMcpServersFromJson,
  loadMcpServers,
  MCP_PRESETS,
  probeMcpServer,
  resolveMcpToolPermission,
  saveMcpServer,
  setMcpToolPermission,
  toggleMcpServer,
  type McpPreset,
  type McpServerConfig,
  type McpToolPermission,
  type McpTransportType,
} from '../services/mcp-hub.service';
import { ensureOriginPermission } from '../core/origin-permissions';
import AppIcon from '../components/AppIcon.vue';

const props = withDefaults(defineProps<{
  nativeConnected?: boolean;
}>(), {
  nativeConnected: false,
});

const emit = defineEmits<{
  mcpChanged: [];
  busyChanged: [busy: boolean];
  openNativeTab: [];
}>();

const servers = ref<McpServerConfig[]>([]);
const expandedId = ref<string>('');
const testingId = ref<string>('');
const busy = ref(false);
const note = ref('');
const noteKind = ref<'info' | 'ok' | 'err'>('info');

// Modal / drawer mode inside panel: none | json | form
const editorMode = ref<'none' | 'json' | 'form'>('none');
const jsonText = ref('');
const editingId = ref<string | undefined>(undefined);
const formName = ref('');
const formTransport = ref<McpTransportType>('streamable-http');
const formUrl = ref('');
const formHeadersText = ref('');
const formCommand = ref('');
const formArgsText = ref('');
const formEnvText = ref('');
const formDefaultPermission = ref<McpToolPermission>('ask');

const enabledCount = computed(() => servers.value.filter(s => s.enabled).length);
const totalToolsCount = computed(() =>
  servers.value.reduce((acc, s) => acc + (s.cachedTools?.length || 0), 0)
);

const JSON_PLACEHOLDER = `{
  "mcpServers": {
    "context7": {
      "url": "https://mcp.context7.com/mcp"
    },
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/you/Documents"]
    }
  }
}`;

function setNote(text: string, kind: 'info' | 'ok' | 'err' = 'info') {
  note.value = text;
  noteKind.value = kind;
}

function setBusy(v: boolean) {
  busy.value = v;
  emit('busyChanged', v);
}

async function refreshList() {
  servers.value = await loadMcpServers();
}

onMounted(() => {
  void refreshList();
});

function parseKeyValueLines(raw: string, separator: ':' | '='): Record<string, string> | undefined {
  const out: Record<string, string> = {};
  for (const line of String(raw || '').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf(separator);
    if (idx <= 0) continue;
    const k = trimmed.slice(0, idx).trim();
    const v = trimmed.slice(idx + 1).trim();
    if (k && v) out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

function formatKeyValueLines(rec: Record<string, string> | undefined, separator: ':' | '='): string {
  if (!rec) return '';
  return Object.entries(rec)
    .map(([k, v]) => (separator === ':' ? `${k}: ${v}` : `${k}=${v}`))
    .join('\n');
}

function openCreateForm() {
  editingId.value = undefined;
  formName.value = '';
  formTransport.value = 'streamable-http';
  formUrl.value = '';
  formHeadersText.value = '';
  formCommand.value = '';
  formArgsText.value = '';
  formEnvText.value = '';
  formDefaultPermission.value = 'ask';
  editorMode.value = 'form';
  note.value = '';
}

function openEditForm(srv: McpServerConfig) {
  editingId.value = srv.id;
  formName.value = srv.name;
  formTransport.value = srv.transport;
  formUrl.value = srv.url || '';
  formHeadersText.value = formatKeyValueLines(srv.headers, ':');
  formCommand.value = srv.command || '';
  formArgsText.value = (srv.args || []).join('\n');
  formEnvText.value = formatKeyValueLines(srv.env, '=');
  formDefaultPermission.value = srv.defaultPermission || 'ask';
  editorMode.value = 'form';
  note.value = '';
}

async function submitForm() {
  if (busy.value) return;
  setBusy(true);
  try {
    const transport = formTransport.value;
    if (transport !== 'stdio') {
      const granted = await ensureOriginPermission(formUrl.value.trim(), { request: true, label: 'MCP 远程服务' });
      if (!granted) throw new Error('未授予该 MCP 服务域名的网络访问权限，未保存。');
    }
    const args = formArgsText.value
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
    const saved = await saveMcpServer({
      id: editingId.value,
      name: formName.value.trim(),
      transport,
      url: transport !== 'stdio' ? formUrl.value.trim() : undefined,
      headers: transport !== 'stdio' ? parseKeyValueLines(formHeadersText.value, ':') : undefined,
      command: transport === 'stdio' ? formCommand.value.trim() : undefined,
      args: transport === 'stdio' ? args : undefined,
      env: transport === 'stdio' ? parseKeyValueLines(formEnvText.value, '=') : undefined,
      defaultPermission: formDefaultPermission.value,
    });
    await refreshList();
    editorMode.value = 'none';
    expandedId.value = saved.id;
    emit('mcpChanged');
    setNote(`已保存 MCP 服务「${saved.name}」，点击「测试连接」即可预览暴露的工具列表。`, 'ok');
  } catch (err) {
    setNote(err instanceof Error ? err.message : '保存 MCP 服务失败', 'err');
  } finally {
    setBusy(false);
  }
}

async function importJson() {
  if (busy.value || !jsonText.value.trim()) return;
  setBusy(true);
  try {
    const res = await importMcpServersFromJson(jsonText.value);
    await refreshList();
    jsonText.value = '';
    editorMode.value = 'none';
    if (res.imported[0]) expandedId.value = res.imported[0].id;
    emit('mcpChanged');
    setNote(`已成功导入 ${res.count} 个 MCP 服务，点击各服务「测试连接」以探测工具。`, 'ok');
  } catch (err) {
    setNote(err instanceof Error ? err.message : 'JSON 导入失败', 'err');
  } finally {
    setBusy(false);
  }
}

async function copyExportJson() {
  try {
    const json = exportMcpServersJson(servers.value);
    await navigator.clipboard.writeText(json);
    setNote('已复制标准 mcpServers JSON 到剪贴板（兼容 Cursor / Claude Desktop / Cherry Studio）。', 'ok');
  } catch {
    setNote('复制失败，请检查剪贴板权限。', 'err');
  }
}

async function addPreset(preset: McpPreset) {
  if (busy.value) return;
  setBusy(true);
  try {
    if (preset.transport !== 'stdio' && preset.url) {
      await ensureOriginPermission(preset.url, { request: true, label: `MCP 预设 (${preset.name})` });
    }
    const saved = await saveMcpServer({
      name: preset.name,
      transport: preset.transport,
      url: preset.url,
      command: preset.command,
      args: preset.args,
      defaultPermission: preset.defaultPermission,
      enabled: true,
    });
    await refreshList();
    expandedId.value = saved.id;
    emit('mcpChanged');
    setNote(`已添加预设「${saved.name}」，正在自动测试连接…`, 'info');
    setBusy(false);
    await testServer(saved);
  } catch (err) {
    setNote(err instanceof Error ? err.message : '添加预设失败', 'err');
    setBusy(false);
  }
}

async function testServer(srv: McpServerConfig) {
  if (busy.value || testingId.value) return;
  if (srv.transport === 'stdio' && !props.nativeConnected) {
    setNote('本机 Stdio MCP 需要先开启「本机终端」桥接；远程 HTTP/SSE MCP 可直接免桥接使用。', 'err');
    return;
  }
  testingId.value = srv.id;
  setBusy(true);
  setNote(`正在连接「${srv.name}」并获取 tools/list…`, 'info');
  try {
    if (srv.transport !== 'stdio' && srv.url) {
      const granted = await ensureOriginPermission(srv.url, { request: true, label: `MCP 服务 (${srv.name})` });
      if (!granted) throw new Error('未授予该 MCP 服务域名的网络访问权限。');
    }
    const res = await probeMcpServer(srv);
    await refreshList();
    expandedId.value = srv.id;
    emit('mcpChanged');
    setNote(res.ok ? `「${srv.name}」${res.message}` : `「${srv.name}」连接失败：${res.message}`, res.ok ? 'ok' : 'err');
  } catch (err) {
    setNote(err instanceof Error ? err.message : '连接测试失败', 'err');
  } finally {
    testingId.value = '';
    setBusy(false);
  }
}

async function onToggleServer(srv: McpServerConfig) {
  if (busy.value) return;
  await toggleMcpServer(srv.id, !srv.enabled);
  await refreshList();
  emit('mcpChanged');
}

async function onRemoveServer(srv: McpServerConfig) {
  if (busy.value) return;
  await deleteMcpServer(srv.id);
  await refreshList();
  emit('mcpChanged');
  setNote(`已移除 MCP 服务「${srv.name}」。`, 'info');
}

async function onSetToolPerm(srv: McpServerConfig, toolName: string, perm: McpToolPermission) {
  await setMcpToolPermission(srv.id, toolName, perm);
  await refreshList();
  emit('mcpChanged');
}

async function onChangeDefaultPerm(srv: McpServerConfig, perm: McpToolPermission) {
  await saveMcpServer({ ...srv, defaultPermission: perm });
  await refreshList();
  emit('mcpChanged');
}
</script>

<template>
  <div class="mcp-panel">
    <!-- Top Summary & Actions -->
    <div class="mcp-header-bar">
      <div class="mcp-stats">
        <strong>MCP 工具中心</strong>
        <span>{{ servers.length }} 个服务 · {{ enabledCount }} 个启用 · {{ totalToolsCount }} 个已发现工具</span>
      </div>
      <div class="mcp-head-actions">
        <button
          type="button"
          class="mcp-primary-btn"
          :disabled="busy"
          @click="editorMode = editorMode === 'json' ? 'none' : 'json'"
        >
          粘贴 JSON 导入
        </button>
        <button
          type="button"
          class="mcp-ghost-btn"
          :disabled="busy"
          @click="editorMode === 'form' ? (editorMode = 'none') : openCreateForm()"
        >
          + 手动新建
        </button>
        <button
          v-if="servers.length"
          type="button"
          class="mcp-ghost-btn"
          :disabled="busy"
          @click="copyExportJson"
        >
          导出 JSON
        </button>
      </div>
    </div>

    <!-- JSON Batch Import Drawer -->
    <section v-if="editorMode === 'json'" class="mcp-editor-card">
      <div class="mcp-editor-head">
        <div>
          <h4>一键粘贴标准 MCP JSON（兼容 Cursor / Claude Desktop / Cherry Studio）</h4>
          <p>自动识别 <code>StreamableHTTP</code>、<code>SSE</code>（扩展直连）与 <code>Stdio</code>（走本机终端桥接）。Headers / Env 仅保存在本机。</p>
        </div>
        <button type="button" class="mcp-ghost-btn" @click="editorMode = 'none'">收起</button>
      </div>
      <textarea
        v-model="jsonText"
        rows="8"
        class="mcp-code-area"
        :placeholder="JSON_PLACEHOLDER"
        :disabled="busy"
      />
      <div class="mcp-row-end">
        <button type="button" class="mcp-ghost-btn" :disabled="busy" @click="jsonText = JSON_PLACEHOLDER">填入示例</button>
        <button type="button" class="mcp-primary-btn" :disabled="busy || !jsonText.trim()" @click="importJson">导入服务</button>
      </div>
    </section>

    <!-- Manual Add / Edit Form -->
    <section v-else-if="editorMode === 'form'" class="mcp-editor-card">
      <div class="mcp-editor-head">
        <h4>{{ editingId ? '编辑 MCP 服务' : '新建 MCP 服务' }}</h4>
        <button type="button" class="mcp-ghost-btn" @click="editorMode = 'none'">取消</button>
      </div>

      <div class="mcp-form-grid">
        <div class="mcp-field">
          <label>服务名称</label>
          <input v-model.trim="formName" type="text" placeholder="例如 Context7 / Filesystem" :disabled="busy" />
        </div>
        <div class="mcp-field">
          <label>传输方式</label>
          <div class="mcp-seg">
            <button type="button" :class="{ active: formTransport === 'streamable-http' }" @click="formTransport = 'streamable-http'">Streamable HTTP</button>
            <button type="button" :class="{ active: formTransport === 'sse' }" @click="formTransport = 'sse'">SSE</button>
            <button type="button" :class="{ active: formTransport === 'stdio' }" @click="formTransport = 'stdio'">本机 Stdio</button>
          </div>
        </div>
      </div>

      <template v-if="formTransport !== 'stdio'">
        <div class="mcp-field">
          <label>Endpoint URL</label>
          <input v-model.trim="formUrl" type="url" placeholder="https://mcp.context7.com/mcp" :disabled="busy" />
        </div>
        <div class="mcp-field">
          <label>自定义 Headers（可选，每行一条 Key: Value）</label>
          <textarea v-model="formHeadersText" rows="2" class="mcp-code-area" placeholder="Authorization: Bearer ..." :disabled="busy" />
        </div>
      </template>

      <template v-else>
        <div v-if="!nativeConnected" class="mcp-warn-inline">
          Stdio 模式需要本机终端桥接（Host v1.3+）支持。
          <button type="button" @click="emit('openNativeTab')">前往本机终端 ↗</button>
        </div>
        <div class="mcp-field">
          <label>启动命令（Command）</label>
          <input v-model.trim="formCommand" type="text" placeholder="npx / uvx / node" :disabled="busy" />
        </div>
        <div class="mcp-field">
          <label>启动参数（每行一个参数）</label>
          <textarea v-model="formArgsText" rows="3" class="mcp-code-area" placeholder="-y&#10;@modelcontextprotocol/server-filesystem&#10;/Users/you/Documents" :disabled="busy" />
        </div>
        <div class="mcp-field">
          <label>环境变量（可选，每行 KEY=VALUE）</label>
          <textarea v-model="formEnvText" rows="2" class="mcp-code-area" placeholder="GITHUB_TOKEN=..." :disabled="busy" />
        </div>
      </template>

      <div class="mcp-form-foot">
        <div class="mcp-perm-pick">
          <span>默认工具权限：</span>
          <button type="button" :class="{ active: formDefaultPermission === 'allow' }" @click="formDefaultPermission = 'allow'">自动允许</button>
          <button type="button" :class="{ active: formDefaultPermission === 'ask' }" @click="formDefaultPermission = 'ask'">每次询问（推荐）</button>
          <button type="button" :class="{ active: formDefaultPermission === 'deny' }" @click="formDefaultPermission = 'deny'">默认禁用</button>
        </div>
        <button type="button" class="mcp-primary-btn" :disabled="busy || !formName.trim()" @click="submitForm">保存服务</button>
      </div>
    </section>

    <!-- Installed MCP Server Cards -->
    <section v-if="servers.length" class="mcp-list">
      <article v-for="srv in servers" :key="srv.id" class="mcp-card" :class="{ disabled: !srv.enabled }">
        <div class="mcp-card-top">
          <div class="mcp-card-title">
            <span
              class="mcp-dot"
              :class="{
                ok: srv.lastStatus?.state === 'connected',
                err: srv.lastStatus?.state === 'error',
              }"
            />
            <strong>{{ srv.name }}</strong>
            <span class="mcp-badge" :class="srv.transport === 'stdio' ? 'stdio' : 'http'">
              {{ srv.transport === 'stdio' ? '本机 Stdio' : srv.transport === 'sse' ? 'SSE' : 'HTTP' }}
            </span>
            <span v-if="srv.lastStatus?.state === 'connected'" class="mcp-status-pill ok">
              {{ srv.lastStatus.latencyMs ? `${srv.lastStatus.latencyMs}ms · ` : '' }}{{ srv.cachedTools?.length || 0 }} 个工具
            </span>
            <span v-else-if="srv.lastStatus?.state === 'error'" class="mcp-status-pill err" :title="srv.lastStatus.message">
              连接异常
            </span>
          </div>

          <div class="mcp-card-actions">
            <button
              type="button"
              class="mcp-test-btn"
              :disabled="busy"
              @click="testServer(srv)"
            >
              <AppIcon name="refresh" :size="12" />
              <span>{{ testingId === srv.id ? '检测中…' : '测试连接' }}</span>
            </button>
            <button
              type="button"
              class="mcp-ghost-btn"
              @click="expandedId = expandedId === srv.id ? '' : srv.id"
            >
              {{ expandedId === srv.id ? '收起工具' : `工具 (${srv.cachedTools?.length || 0})` }}
            </button>
            <button type="button" class="mcp-ghost-btn" :disabled="busy" @click="openEditForm(srv)">编辑</button>
            <AppSwitch
              :model-value="srv.enabled"
              size="sm"
              tone="emerald"
              :disabled="busy"
              title="启用或停用此 MCP 服务"
              :aria-label="`启用或停用 ${srv.name}`"
              @change="onToggleServer(srv)"
            />
            <button type="button" class="mcp-danger-btn" :disabled="busy" @click="onRemoveServer(srv)">删</button>
          </div>
        </div>

        <div class="mcp-card-sub">
          <code class="mcp-endpoint">{{ srv.transport === 'stdio' ? [srv.command, ...(srv.args || [])].join(' ') : srv.url }}</code>
          <div class="mcp-default-perm">
            <span>默认策略：</span>
            <button type="button" :class="{ active: srv.defaultPermission === 'allow' }" @click="onChangeDefaultPerm(srv, 'allow')">允许</button>
            <button type="button" :class="{ active: srv.defaultPermission === 'ask' }" @click="onChangeDefaultPerm(srv, 'ask')">询问</button>
            <button type="button" :class="{ active: srv.defaultPermission === 'deny' }" @click="onChangeDefaultPerm(srv, 'deny')">禁用</button>
          </div>
        </div>

        <p v-if="srv.lastStatus?.state === 'error' && srv.lastStatus.message" class="mcp-err-line">
          {{ srv.lastStatus.message }}
        </p>

        <!-- Tool Preview & Per-Tool Permission Policy (LobeChat + OpenCode style) -->
        <div v-if="expandedId === srv.id" class="mcp-tools-drawer">
          <div v-if="srv.cachedTools?.length" class="mcp-tool-list">
            <div v-for="tool in srv.cachedTools" :key="tool.name" class="mcp-tool-row">
              <div class="mcp-tool-info">
                <strong>{{ tool.name }}</strong>
                <p v-if="tool.description">{{ tool.description }}</p>
              </div>
              <div class="mcp-perm-seg" role="group" :aria-label="`${tool.name} 权限策略`">
                <button
                  type="button"
                  :class="{ active: resolveMcpToolPermission(srv, tool.name) === 'allow', allow: true }"
                  @click="onSetToolPerm(srv, tool.name, 'allow')"
                >允许</button>
                <button
                  type="button"
                  :class="{ active: resolveMcpToolPermission(srv, tool.name) === 'ask', ask: true }"
                  @click="onSetToolPerm(srv, tool.name, 'ask')"
                >询问</button>
                <button
                  type="button"
                  :class="{ active: resolveMcpToolPermission(srv, tool.name) === 'deny', deny: true }"
                  @click="onSetToolPerm(srv, tool.name, 'deny')"
                >禁用</button>
              </div>
            </div>
          </div>
          <div v-else class="mcp-tools-empty">
            尚未探测到工具列表；请点击右上角「测试连接」以实时获取该服务暴露的 Tools。
          </div>
        </div>
      </article>
    </section>

    <!-- Curated Presets Strip -->
    <section class="mcp-presets">
      <div class="mcp-presets-head">
        <span>推荐 MCP 预设（一键添加）</span>
        <small>远程 HTTP 可在浏览器内直接使用；对话时在输入框左下角按需勾选挂载，避免上下文膨胀。</small>
      </div>
      <div class="mcp-preset-grid">
        <button
          v-for="preset in MCP_PRESETS"
          :key="preset.id"
          type="button"
          class="mcp-preset-card"
          :disabled="busy"
          @click="addPreset(preset)"
        >
          <div class="mcp-preset-top">
            <strong>{{ preset.name }}</strong>
            <span class="mcp-badge" :class="preset.transport === 'stdio' ? 'stdio' : 'http'">{{ preset.badge }}</span>
          </div>
          <p>{{ preset.description }}</p>
        </button>
      </div>
    </section>

    <p v-if="note" class="mcp-note" :class="noteKind" role="status">{{ note }}</p>
  </div>
</template>

<style scoped>
.mcp-panel{display:flex;flex-direction:column;gap:14px}
.mcp-header-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 14px;border:1px solid var(--border,#e4e9f1);border-radius:13px;background:var(--surface,#f8fafc)}
.mcp-stats{display:flex;flex-direction:column;gap:2px}
.mcp-stats strong{font-size:13.5px;font-weight:700;color:var(--heading,#0f172a)}
.mcp-stats span{font-size:11.5px;color:var(--muted,#64748b)}
.mcp-head-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap}

.mcp-primary-btn{padding:6px 12px;border:1px solid var(--brand-accent);border-radius:8px;background:var(--brand-accent);color:#fff;font-size:12px;font-weight:650;cursor:pointer}
.mcp-primary-btn:hover:not(:disabled){background:var(--brand-accent-hover)}
.mcp-ghost-btn{padding:5px 10px;border:1px solid var(--border,#dce3ed);border-radius:8px;background:var(--panel,#fff);color:var(--text,#334155);font-size:11.5px;font-weight:550;cursor:pointer}
.mcp-ghost-btn:hover:not(:disabled){border-color:var(--brand-accent);color:var(--brand-accent)}
.mcp-test-btn{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border:1px solid rgba(2,132,199,.36);border-radius:8px;background:rgba(2,132,199,.08);color:var(--brand-accent);font-size:11.5px;font-weight:600;cursor:pointer}
.mcp-test-btn:hover:not(:disabled){background:rgba(2,132,199,.15)}
.mcp-danger-btn{padding:5px 8px;border:1px solid rgba(239,68,68,.28);border-radius:7px;background:rgba(239,68,68,.06);color:var(--tp-surface-danger);font-size:11px;cursor:pointer}
.mcp-danger-btn:hover:not(:disabled){background:rgba(239,68,68,.14)}
button:disabled{opacity:.5;cursor:not-allowed}

.mcp-editor-card{display:flex;flex-direction:column;gap:10px;padding:15px;border:1px solid rgba(2,132,199,.35);border-radius:13px;background:var(--surface,#f8fafc)}
.mcp-editor-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.mcp-editor-head h4{margin:0;font-size:13px;font-weight:700;color:var(--heading,#0f172a)}
.mcp-editor-head p{margin:3px 0 0;font-size:11.5px;color:var(--muted,#64748b);line-height:1.5}
.mcp-form-grid{display:grid;grid-template-columns:1fr 1.2fr;gap:10px}
.mcp-field{display:flex;flex-direction:column;gap:4px}
.mcp-field label{font-size:11.5px;font-weight:650;color:var(--heading,#0f172a)}
.mcp-field input,.mcp-code-area{width:100%;box-sizing:border-box;border:1px solid var(--border,#dce3ed);border-radius:8px;padding:7px 10px;background:var(--panel,#fff);color:var(--text,#26334b);font:inherit;font-size:12px}
.mcp-code-area{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;line-height:1.5;resize:vertical}
.mcp-field input:focus,.mcp-code-area:focus{outline:none;border-color:var(--brand-accent);box-shadow:0 0 0 2px rgba(2,132,199,.15)}
.mcp-seg{display:inline-flex;gap:3px;padding:3px;border-radius:9px;background:var(--panel,#fff);border:1px solid var(--border,#dce3ed)}
.mcp-seg button{flex:1;border:0;border-radius:6px;padding:5px 8px;background:transparent;color:var(--muted,#64748b);font-size:11.5px;font-weight:600;cursor:pointer}
.mcp-seg button.active{background:var(--brand-accent);color:#fff}
.mcp-warn-inline{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:8px;background:rgba(245,158,11,.12);color:#9a6b20;font-size:11.5px}
.mcp-warn-inline button{border:0;background:transparent;color:var(--brand-accent);font-weight:650;cursor:pointer}
.mcp-form-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:4px}
.mcp-perm-pick{display:flex;align-items:center;gap:5px;font-size:11.5px;color:var(--muted,#64748b)}
.mcp-perm-pick button,.mcp-default-perm button{border:1px solid var(--border,#dce3ed);border-radius:6px;padding:3px 7px;background:var(--panel,#fff);color:var(--muted,#64748b);font-size:11px;cursor:pointer}
.mcp-perm-pick button.active,.mcp-default-perm button.active{border-color:var(--brand-accent);background:rgba(2,132,199,.1);color:var(--brand-accent);font-weight:650}
.mcp-row-end{display:flex;justify-content:flex-end;gap:8px}

.mcp-list{display:flex;flex-direction:column;gap:10px}
.mcp-card{display:flex;flex-direction:column;gap:8px;padding:13px 14px;border:1px solid var(--border,#e4e9f1);border-radius:13px;background:var(--panel,#fff)}
.mcp-card.disabled{opacity:.68}
.mcp-card-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.mcp-card-title{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0}
.mcp-card-title strong{font-size:13px;font-weight:700;color:var(--heading,#0f172a)}
.mcp-dot{width:8px;height:8px;border-radius:50%;background:var(--border-strong);flex:none}
.mcp-dot.ok{background:var(--brand-success)}
.mcp-dot.err{background:var(--tp-control-danger)}
.mcp-badge{padding:1px 7px;border-radius:999px;font-size:10.5px;font-weight:650}
.mcp-badge.http{background:rgba(2,132,199,.12);color:var(--brand-accent)}
.mcp-badge.stdio{background:rgba(16,185,129,.12);color:var(--tp-status-success-fg)}
.mcp-status-pill{padding:1px 7px;border-radius:999px;font-size:10.5px;font-weight:600}
.mcp-status-pill.ok{background:rgba(16,185,129,.12);color:var(--tp-status-success-fg)}
.mcp-status-pill.err{background:rgba(239,68,68,.12);color:var(--tp-surface-danger)}
.mcp-card-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.mcp-card-sub{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.mcp-endpoint{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:var(--muted,#64748b);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:440px}
.mcp-default-perm{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--muted,#64748b)}
.mcp-err-line{margin:0;padding:6px 9px;border-radius:7px;background:rgba(239,68,68,.08);color:var(--tp-control-danger-fg);font-size:11.5px;line-height:1.45}

.mcp-tools-drawer{padding-top:8px;border-top:1px solid var(--border,#e4e9f1)}
.mcp-tool-list{display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto}
.mcp-tool-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 9px;border-radius:8px;background:var(--surface,#f8fafc);border:1px solid var(--border,#e9eef5)}
.mcp-tool-info{min-width:0;flex:1}
.mcp-tool-info strong{display:block;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;color:var(--heading,#0f172a)}
.mcp-tool-info p{margin:2px 0 0;font-size:11px;color:var(--muted,#64748b);line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mcp-perm-seg{display:inline-flex;gap:2px;flex:none;padding:2px;border-radius:7px;background:var(--panel,#fff);border:1px solid var(--border,#dce3ed)}
.mcp-perm-seg button{border:0;border-radius:5px;padding:2px 7px;background:transparent;color:var(--muted,#64748b);font-size:10.5px;font-weight:600;cursor:pointer}
.mcp-perm-seg button.active.allow{background:rgba(16,185,129,.16);color:var(--tp-status-success-fg)}
.mcp-perm-seg button.active.ask{background:rgba(2,132,199,.14);color:var(--brand-accent)}
.mcp-perm-seg button.active.deny{background:rgba(239,68,68,.14);color:var(--tp-surface-danger)}
.mcp-tools-empty{font-size:11.5px;color:var(--muted,#64748b);padding:6px 2px}

.mcp-presets{display:flex;flex-direction:column;gap:8px;padding:13px 14px;border:1px solid var(--border,#e4e9f1);border-radius:13px;background:var(--surface,#f8fafc)}
.mcp-presets-head{display:flex;flex-direction:column;gap:2px}
.mcp-presets-head span{font-size:12px;font-weight:700;color:var(--heading,#0f172a)}
.mcp-presets-head small{font-size:11px;color:var(--muted,#64748b)}
.mcp-preset-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}
.mcp-preset-card{display:flex;flex-direction:column;gap:4px;padding:10px 11px;border:1px solid var(--border,#dce3ed);border-radius:10px;background:var(--panel,#fff);text-align:left;cursor:pointer;transition:border-color .15s,transform .15s}
.mcp-preset-card:hover:not(:disabled){border-color:var(--brand-accent);transform:translateY(-1px)}
.mcp-preset-top{display:flex;align-items:center;justify-content:space-between;gap:6px}
.mcp-preset-top strong{font-size:12px;font-weight:700;color:var(--heading,#0f172a)}
.mcp-preset-card p{margin:0;font-size:11px;line-height:1.45;color:var(--muted,#64748b)}

.mcp-note{margin:0;padding:8px 12px;border-radius:9px;font-size:12px;line-height:1.5}
.mcp-note.info{background:rgba(2,132,199,.08);color:var(--brand-accent-hover)}
.mcp-note.ok{background:rgba(16,185,129,.11);color:var(--tp-status-success-fg)}
.mcp-note.err{background:rgba(239,68,68,.1);color:var(--tp-control-danger-fg)}
@media(max-width:680px){
  .mcp-form-grid{grid-template-columns:1fr}
}
</style>
