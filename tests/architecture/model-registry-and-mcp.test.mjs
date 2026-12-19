import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadTsModule } from '../helpers/load-ts.mjs';
import { handleNativeRequest, HOST_VERSION } from '../../native-host/tab-project-native-host.mjs';

const caps = await loadTsModule('src/services/model-capabilities.ts');
const byok = await loadTsModule('src/services/byok.service.ts');
const mcp = await loadTsModule('src/services/mcp-hub.service.ts');
const { extractSyncPayload } = await loadTsModule('src/services/sync.service.ts');

const store = {};
globalThis.chrome = {
  storage: {
    local: {
      async get(key) {
        if (Array.isArray(key)) {
          const out = {};
          for (const k of key) out[k] = store[k];
          return out;
        }
        return { [key]: store[key] };
      },
      async set(value) {
        Object.assign(store, structuredClone(value));
      },
    },
  },
};

const originalFetch = globalThis.fetch;

test('model capabilities accurately infer reasoning, tools, vision, and context windows', () => {
  const ds = caps.inferModelCapabilities('deepseek-reasoner');
  assert.equal(ds.reasoning, true);
  assert.equal(ds.tools, true);
  assert.equal(ds.contextWindow, 128_000);

  const claude = caps.inferModelCapabilities('anthropic/claude-3.7-sonnet');
  assert.equal(claude.reasoning, true);
  assert.equal(claude.vision, true);
  assert.equal(claude.contextWindow, 200_000);

  const gem = caps.inferModelCapabilities('google/gemini-2.5-pro');
  assert.equal(gem.reasoning, true);
  assert.equal(gem.vision, true);
  assert.equal(caps.formatContextBadge(gem.contextWindow), '1M');

  assert.equal(caps.isChatLikeModelId('deepseek-chat'), true);
  assert.equal(caps.isChatLikeModelId('text-embedding-3-large'), false);
  assert.equal(caps.isChatLikeModelId('BAAI/bge-reranker-v2'), false);
});

test('multi-provider registry stores multiple providers, mirrors active config, and keeps keys out of sync', async () => {
  delete store.byokConfigV1;
  delete store.byokProviderPrefsV1;

  // Save DeepSeek and local Ollama simultaneously without overwriting each other
  const ds = await byok.saveProviderProfile({
    presetId: 'deepseek',
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com',
    key: 'sk-deepseek-secret-123',
    defaultModel: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    setActive: true,
  });
  const ollama = await byok.saveProviderProfile({
    presetId: 'ollama',
    name: 'Ollama',
    baseUrl: 'http://localhost:11434/v1',
    key: '',
    defaultModel: 'qwen2.5:7b',
    models: ['qwen2.5:7b', 'deepseek-r1:7b'],
  });

  const reg = await byok.loadModelRegistry();
  assert.equal(reg.providers.length, 2);
  assert.equal(reg.activeProviderId, ds.id);

  // Model pool spans both configured providers
  const pool = await byok.listEnabledModelPool();
  assert.equal(pool.length, 4);
  assert.ok(pool.some(e => e.providerId === ds.id && e.model.id === 'deepseek-reasoner'));
  assert.ok(pool.some(e => e.providerId === ollama.id && e.model.id === 'qwen2.5:7b'));

  // Switch global active provider to Ollama without deleting DeepSeek
  const switched = await byok.setActiveProviderModel(ollama.id, 'deepseek-r1:7b');
  assert.equal(switched.presetId, 'ollama');
  assert.equal(switched.model, 'deepseek-r1:7b');
  assert.equal((await byok.loadModelRegistry()).providers.length, 2);

  // Sync payload never contains any API keys
  const syncPayload = extractSyncPayload({ ...store });
  assert.doesNotMatch(JSON.stringify(syncPayload), /sk-deepseek-secret-123/);

  // Deleting Ollama falls back cleanly to DeepSeek
  const afterDelete = await byok.deleteProviderProfile(ollama.id);
  assert.equal(afterDelete.providers.length, 1);
  assert.equal(afterDelete.activeProviderId, ds.id);

  await byok.clearConfig();
});

test('mergeDiscoveredModels caps auto-enabled models for large catalogs and preserves manual entries', () => {
  const existing = [
    caps.buildModelMetadata('my-custom-model', { enabled: true, source: 'manual' }),
    caps.buildModelMetadata('model-2', { enabled: false, source: 'discovered' }),
  ];
  const discovered = [
    ...Array.from({ length: 40 }, (_, i) => `model-${i}`),
    'text-embedding-3-small',
  ];
  const merged = byok.mergeDiscoveredModels(existing, discovered, ['model-35'], 'my-custom-model');
  assert.ok(merged.some(m => m.id === 'my-custom-model' && m.enabled));
  assert.ok(merged.some(m => m.id === 'model-35' && m.enabled));
  assert.ok(merged.some(m => m.id === 'model-2' && !m.enabled));
  assert.ok(merged.some(m => m.id === 'text-embedding-3-small' && !m.enabled));
});

test('parseProviderImportJson accepts providers wrapper, array, and single object', () => {
  const fromWrapper = byok.parseProviderImportJson(JSON.stringify({
    providers: [{ name: 'OR', presetId: 'openrouter', baseUrl: 'https://openrouter.ai/api/v1', apiKey: 'sk-1', model: 'openai/gpt-4o-mini' }],
  }));
  assert.equal(fromWrapper.length, 1);
  assert.equal(fromWrapper[0].name, 'OR');
  assert.equal(fromWrapper[0].key, 'sk-1');

  const fromSingle = byok.parseProviderImportJson(JSON.stringify({
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen2.5:7b',
  }));
  assert.equal(fromSingle.length, 1);
  assert.equal(fromSingle[0].defaultModel, 'qwen2.5:7b');
});

test('MCP JSON import/export parses standard mcpServers format and validates URLs', async () => {
  delete store[mcp.MCP_SERVERS_STORAGE_KEY];

  const drafts = mcp.parseMcpServersJson(JSON.stringify({
    mcpServers: {
      context7: { url: 'https://mcp.context7.com/mcp', headers: { Authorization: 'Bearer secret-tok' } },
      fs: { command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem', '/tmp'] },
      legacySse: { type: 'sse', url: 'http://localhost:8787/sse' },
    },
  }));
  assert.equal(drafts.length, 3);
  assert.equal(drafts[0].transport, 'streamable-http');
  assert.equal(drafts[1].transport, 'stdio');
  assert.equal(drafts[2].transport, 'sse');

  // Reject insecure remote http:// MCP URL
  assert.throws(
    () => mcp.parseMcpServersJson(JSON.stringify({ mcpServers: { bad: { url: 'http://evil.example.com/mcp' } } })),
    /https:\/\//
  );

  const imported = await mcp.importMcpServersFromJson(JSON.stringify({
    mcpServers: {
      context7: { url: 'https://mcp.context7.com/mcp', headers: { Authorization: 'Bearer secret-tok' } },
    },
  }));
  assert.equal(imported.count, 1);

  // MCP config with headers must stay strictly local and absent from sync payload
  const syncPayload = extractSyncPayload({ ...store });
  assert.doesNotMatch(JSON.stringify(syncPayload), /secret-tok|mcpServersConfigV1/);

  const exported = JSON.parse(mcp.exportMcpServersJson(await mcp.loadMcpServers()));
  assert.equal(exported.mcpServers.context7.url, 'https://mcp.context7.com/mcp');
});

test('McpHub probes and calls remote StreamableHTTP (JSON & SSE) servers and enforces per-tool permissions', async () => {
  delete store[mcp.MCP_SERVERS_STORAGE_KEY];
  const saved = await mcp.saveMcpServer({
    name: 'DocsMCP',
    transport: 'streamable-http',
    url: 'https://docs.example.com/mcp',
    defaultPermission: 'ask',
  });

  const rpcCalls = [];
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    rpcCalls.push({ url, method: body.method, sessionHeader: init.headers['Mcp-Session-Id'] });
    if (body.method === 'initialize') {
      return new Response(
        `event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: body.id, result: { serverInfo: { name: 'docs-srv', version: '1.0' } } })}\n\n`,
        { headers: { 'content-type': 'text/event-stream', 'mcp-session-id': 'sess-42' } }
      );
    }
    if (body.method === 'notifications/initialized') {
      return new Response(null, { status: 202 });
    }
    if (body.method === 'tools/list') {
      return Response.json({
        jsonrpc: '2.0',
        id: body.id,
        result: {
          tools: [
            { name: 'search_docs', description: 'Search docs', inputSchema: { type: 'object', properties: { q: { type: 'string' } } } },
            { name: 'delete_index', description: 'Delete index', inputSchema: { type: 'object', properties: {} } },
          ],
        },
      });
    }
    if (body.method === 'tools/call') {
      return Response.json({
        jsonrpc: '2.0',
        id: body.id,
        result: { content: [{ type: 'text', text: `Result for ${body.params.arguments.q}` }] },
      });
    }
    throw new Error(`Unexpected method ${body.method}`);
  };

  try {
    const probe = await mcp.probeMcpServer(saved);
    assert.equal(probe.ok, true);
    assert.equal(probe.tools.length, 2);
    assert.equal(probe.serverInfo?.name, 'docs-srv');
    assert.equal(rpcCalls.find(c => c.method === 'tools/list')?.sessionHeader, 'sess-42');

    // Deny delete_index, allow search_docs
    await mcp.setMcpToolPermission(saved.id, 'search_docs', 'allow');
    await mcp.setMcpToolPermission(saved.id, 'delete_index', 'deny');

    const servers = await mcp.loadMcpServers();
    const updated = servers.find(s => s.id === saved.id);
    assert.equal(mcp.resolveMcpToolPermission(updated, 'search_docs'), 'allow');
    assert.equal(mcp.resolveMcpToolPermission(updated, 'delete_index'), 'deny');

    // Compile OpenAI tools: denied tool must be excluded!
    const compiled = mcp.buildOpenAiToolsForMcpServers(servers, [saved.id]);
    assert.equal(compiled.openAiTools.length, 1);
    assert.match(compiled.openAiTools[0].function.name, /search_docs$/);

    // Execute tool call
    const callRes = await mcp.callMcpTool(updated, 'search_docs', { q: 'vue3' });
    assert.equal(callRes.ok, true);
    assert.equal(callRes.text, 'Result for vue3');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('native-host handles stdio MCP mcp_probe and mcp_call end-to-end', async () => {
  const ping = await handleNativeRequest({ id: 'p-mcp', action: 'ping' });
  assert.equal(ping.ok, true);
  assert.equal(ping.hostVersion, HOST_VERSION);
  assert.equal(ping.mcpStdioSupported, true);

  const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'tab-mcp-test-'));
  const mockServerPath = path.join(tmpDir, 'mock-mcp.mjs');
  writeFileSync(
    mockServerPath,
    `import readline from 'node:readline';
const rl = readline.createInterface({ input: process.stdin });
rl.on('line', (line) => {
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: '2024-11-05', serverInfo: { name: 'mock-stdio', version: '0.1' }, capabilities: { tools: {} } } }) + '\\n');
  } else if (msg.method === 'tools/list') {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { tools: [{ name: 'echo_upper', description: 'Uppercase text', inputSchema: { type: 'object', properties: { text: { type: 'string' } } } }] } }) + '\\n');
  } else if (msg.method === 'tools/call') {
    const out = String(msg.params?.arguments?.text || '').toUpperCase();
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { content: [{ type: 'text', text: out }] } }) + '\\n');
  }
});
`,
    'utf8'
  );

  try {
    const probe = await handleNativeRequest({
      id: 'm1',
      action: 'mcp_probe',
      command: process.execPath,
      args: [mockServerPath],
      cwd: tmpDir,
    });
    assert.equal(probe.ok, true);
    assert.equal(probe.serverInfo?.name, 'mock-stdio');
    assert.equal(probe.tools.length, 1);
    assert.equal(probe.tools[0].name, 'echo_upper');

    const call = await handleNativeRequest({
      id: 'm2',
      action: 'mcp_call',
      command: process.execPath,
      args: [mockServerPath],
      cwd: tmpDir,
      toolName: 'echo_upper',
      arguments: { text: 'hello mcp' },
    });
    assert.equal(call.ok, true);
    assert.equal(call.content[0].text, 'HELLO MCP');
  } finally {
    // Yield to child close events before retrying transient Windows directory locks.
    const { rm } = await import('node:fs/promises');
    await rm(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
});

test('partial saveProviderProfile preserves presetId/baseUrl and capability regex avoids false positives', async () => {
  for (const k of Object.keys(store)) delete store[k];

  const saved = await byok.saveProviderProfile({
    presetId: 'siliconflow',
    name: '硅基流动',
    baseUrl: 'https://api.siliconflow.cn/v1',
    key: 'sk-sf-test-key',
    defaultModel: 'deepseek-ai/DeepSeek-V3',
  });

  // Partial status update (like failed connection test) must NOT reset presetId or baseUrl to DeepSeek.
  const patched = await byok.saveProviderProfile({
    id: saved.id,
    lastCheck: { ok: false, latencyMs: 120, message: 'timeout', checkedAt: Date.now() },
  });
  assert.equal(patched.presetId, 'siliconflow');
  assert.equal(patched.baseUrl, 'https://api.siliconflow.cn/v1');
  assert.equal(patched.key, 'sk-sf-test-key');
  assert.equal(patched.lastCheck?.ok, false);
  assert.ok(store.byokConfigV1);

  assert.equal(caps.inferModelCapabilities('codellama:7b').reasoning, false);
  assert.equal(caps.inferModelCapabilities('actor-model-v1').reasoning, false);
  assert.equal(caps.inferModelCapabilities('deepseek-ai/DeepSeek-V3').reasoning, false);
  assert.equal(caps.inferModelCapabilities('deepseek-ai/DeepSeek-R1').reasoning, true);
  assert.equal(caps.inferModelCapabilities('openai/o3-mini').reasoning, true);
});

test('remote MCP reads StreamableHTTP SSE incrementally without waiting for EOF and supports legacy GET+SSE handshake', async t => {
  const prevFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = prevFetch; });

  // 1) StreamableHTTP keepalive SSE stream that NEVER closes on its own must resolve immediately & cancel stream
  let streamCancelled = false;
  const encoder = new TextEncoder();
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body || '{}'));
    if (body.method === 'notifications/initialized') {
      return new Response(null, { status: 202 });
    }
    const stream = new ReadableStream({
      start(controller) {
        const result = body.method === 'initialize'
          ? { protocolVersion: '2024-11-05', serverInfo: { name: 'keepalive-http', version: '1.0' } }
          : { tools: [{ name: 'fast_tool', description: 'Returns quickly' }] };
        controller.enqueue(encoder.encode(`event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: body.id, result })}\n\n`));
        // Intentionally never call controller.close()!
      },
      cancel() {
        streamCancelled = true;
      },
    });
    return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  };

  const httpSrv = await mcp.saveMcpServer({
    name: 'Keepalive StreamableHTTP',
    transport: 'streamable-http',
    url: 'https://mcp-keepalive.example.com/mcp',
  });
  const httpProbe = await mcp.probeMcpServer(httpSrv);
  assert.equal(httpProbe.ok, true);
  assert.equal(httpProbe.tools.length, 1);
  assert.equal(httpProbe.tools[0].name, 'fast_tool');
  assert.equal(streamCancelled, true);

  // 2) Legacy SSE transport: GET /sse -> event: endpoint -> POST /messages (202) -> response pushed over GET SSE
  let sseController;
  let sseClosed = false;
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if ((init?.method || 'GET') === 'GET') {
      const stream = new ReadableStream({
        start(controller) {
          sseController = controller;
          controller.enqueue(encoder.encode('event: endpoint\ndata: /messages?session=abc123\n\n'));
        },
        cancel() {
          sseClosed = true;
        },
      });
      return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    }
    assert.equal(u, 'https://mcp-legacy.example.com/messages?session=abc123');
    const rpc = JSON.parse(String(init?.body || '{}'));
    if (rpc.method === 'notifications/initialized') {
      return new Response(null, { status: 202 });
    }
    const result = rpc.method === 'initialize'
      ? { protocolVersion: '2024-11-05', serverInfo: { name: 'legacy-sse', version: '0.9' } }
      : rpc.method === 'tools/list'
        ? { tools: [{ name: 'legacy_echo', description: 'Legacy SSE tool' }] }
        : { content: [{ type: 'text', text: `echo:${rpc.params?.arguments?.msg || ''}` }] };
    queueMicrotask(() => {
      try {
        sseController.enqueue(encoder.encode(`event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: rpc.id, result })}\n\n`));
      } catch {}
    });
    return new Response(null, { status: 202 });
  };

  const sseSrv = await mcp.saveMcpServer({
    name: 'Legacy SSE MCP',
    transport: 'sse',
    url: 'https://mcp-legacy.example.com/sse',
  });
  const sseProbe = await mcp.probeMcpServer(sseSrv);
  assert.equal(sseProbe.ok, true);
  assert.equal(sseProbe.serverInfo?.name, 'legacy-sse');
  assert.equal(sseProbe.tools[0].name, 'legacy_echo');
  assert.equal(sseClosed, true);

  const callRes = await mcp.callMcpTool(sseSrv, 'legacy_echo', { msg: 'hi' });
  assert.equal(callRes.ok, true);
  assert.equal(callRes.text, 'echo:hi');

  // 3) Pre-aborted AbortSignal cancels callMcpTool immediately
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(() => mcp.callMcpTool(sseSrv, 'legacy_echo', {}, { signal: ac.signal }), err => err?.name === 'AbortError');
});
