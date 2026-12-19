import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
const api = await loadTsModule('src/services/byok.service.ts');
const { extractSyncPayload } = await loadTsModule('src/services/sync.service.ts');
const data = {};
globalThis.chrome = { storage: { local: {
  async get(key) { return { [key]: data[key] }; },
  async set(value) { Object.assign(data, structuredClone(value)); }
} } };
const originalFetch = globalThis.fetch;
function sse(chunks) { const encoder = new TextEncoder(); return new Response(new ReadableStream({ start(c) { for (const part of chunks) c.enqueue(encoder.encode(part)); c.close(); } }), { headers: { 'content-type': 'text/event-stream' } }); }

test('BYOK config stays local and is absent from ordinary backups', async () => {
  await api.saveConfig('example-key', 'deepseek-flash');
  assert.equal((await api.loadConfig()).key, 'example-key');
  const payload = extractSyncPayload({ ...data, showWeather: true });
  assert.doesNotMatch(JSON.stringify(payload), /example-key|byokConfigV1/);
  await api.clearConfig(); assert.equal((await api.loadConfig()).key, '');
});

test('fetches and validates DeepSeek models with a read-only request', async () => {
  let request;
  globalThis.fetch = async (url, init) => { request = { url, init }; return Response.json({ data: [{id:'deepseek-flash'}, {id:'deepseek-v4-pro'}, {id:'deepseek-flash'}, {id:'invalid model'}] }); };
  try {
    const models = await api.fetchDeepSeekModels('example-key');
    assert.deepEqual(models, ['deepseek-flash','deepseek-v4-pro']);
    assert.equal(request.url, 'https://api.deepseek.com/models'); assert.equal(request.init.method, undefined); assert.equal(request.init.credentials,'omit'); assert.equal(request.init.redirect,'error');
    await api.saveConfig('example-key',models[0],models);
    assert.deepEqual((await api.loadConfig()).models, models);
    await api.saveConfig('different-key',models[0]);
    assert.deepEqual((await api.loadConfig()).models, []);
    await api.clearConfig();
  } finally { globalThis.fetch = originalFetch; }
});

test('model discovery refuses HTTP errors and malformed payloads without exposing credentials', async () => {
  globalThis.fetch = async () => new Response('example-key secret', {status:401});
  try {
    await assert.rejects(api.fetchDeepSeekModels('example-key'), e => /401/.test(e.message) && !e.message.includes('example-key'));
    globalThis.fetch = async () => Response.json({data:{}});
    await assert.rejects(api.fetchDeepSeekModels('example-key'), /格式无效/);
  } finally { globalThis.fetch = originalFetch; }
});

test('DeepSeek streams split SSE events once without leaking to another endpoint', async () => {
  let calls = 0, request;
  globalThis.fetch = async (url, init) => { calls++; request = { url, init }; return sse(['data: {"choices":[{"delta":{"content":"你"}}]}\r', '\n\r\ndata: {"choices":[{"delta":{"content":"好"}}]}\n\ndata: [DO', 'NE]\n\n']); };
  try {
    let result = '';
    await api.streamDeepSeek('example-key', 'deepseek-flash', [{ role:'user', content:'hello' }, {role:'assistant',content:'partial',incomplete:true}], new AbortController().signal, t => result += t);
    assert.equal(result, '你好'); assert.equal(calls, 1);
    assert.equal(request.url, 'https://api.deepseek.com/chat/completions');
    assert.equal(request.init.credentials, 'omit'); assert.equal(request.init.redirect, 'error');
    assert.deepEqual(JSON.parse(request.init.body).messages, [{ role:'user', content:'hello' }]);
  } finally { globalThis.fetch = originalFetch; }
});

test('supported DeepSeek thinking effort and streamed reasoning stay separate from history', async () => {
  let request;
  globalThis.fetch = async (_url, init) => { request = JSON.parse(init.body); return sse(['data: {"choices":[{"delta":{"reasoning_content":"思考","content":"回答"}}]}\n\ndata: [DONE]\n\n']); };
  try {
    let answer='', reasoning='';
    await api.streamDeepSeek('example-key','deepseek-flash',[{role:'assistant',content:'old',reasoning:'private thought'},{role:'user',content:'next'}],new AbortController().signal,t=>answer+=t,'max',t=>reasoning+=t);
    assert.equal(request.reasoning_effort,'max'); assert.equal(reasoning,'思考'); assert.equal(answer,'回答');
    assert.deepEqual(request.messages,[{role:'assistant',content:'old'},{role:'user',content:'next'}]);
    await api.streamDeepSeek('example-key','unknown-model',[{role:'user',content:'x'}],new AbortController().signal,()=>{},'high');
    assert.equal(request.reasoning_effort,undefined);
  } finally { globalThis.fetch = originalFetch; }
});

test('truncated stream errors and a write is never retried', async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls++; return sse(['data: {"choices":[{"delta":{"content":"partial"}}]}\n\n']); };
  try { await assert.rejects(api.streamDeepSeek('example-key','deepseek-flash',[{role:'user',content:'hello'}],new AbortController().signal,()=>{}), /提前中断/); assert.equal(calls,1); }
  finally { globalThis.fetch = originalFetch; }
});

test('streaming cancellation aborts without retry', async () => {
  let calls = 0;
  const controller = new AbortController();
  globalThis.fetch = async (_url, init) => { calls++; return new Response(new ReadableStream({ start(c) { init.signal.addEventListener('abort', () => c.error(new DOMException('aborted', 'AbortError'))); } })); };
  try {
    const operation = api.streamDeepSeek('example-key', 'deepseek-flash', [{role:'user', content:'hello'}], controller.signal, () => {});
    controller.abort();
    await assert.rejects(operation, {name:'AbortError'}); assert.equal(calls, 1);
  } finally { globalThis.fetch = originalFetch; }
});

test('API error text does not expose response bodies or secrets', async () => {
  globalThis.fetch = async () => new Response('example-key secret', {status:401});
  try { await assert.rejects(api.streamDeepSeek('example-key','deepseek-flash',[{role:'user',content:'hello'}],new AbortController().signal,()=>{}), e => /401/.test(e.message) && !e.message.includes('example-key')); }
  finally { globalThis.fetch = originalFetch; }
});

test('history limit auto-archives oldest unprotected conversation without blocking or losing history', async () => {
  data.byokConversationsV1 = [
    { id: 'star-old', provider: 'deepseek', model: 'deepseek-flash', title: 'starred', updatedAt: 0, starred: true, pinned: true, messages: [] },
    ...Array.from({ length: 50 }, (_, i) => ({
      id: String(i),
      provider: 'deepseek',
      model: 'deepseek-flash',
      title: `chat-${i}`,
      updatedAt: i + 1,
      messages: [{ role: 'user', content: `msg-${i}` }],
    })),
  ];
  await api.saveConversation({ id: 'new', provider: 'deepseek', model: 'deepseek-flash', title: 'new', updatedAt: 999, messages: [] });
  const loaded = await api.loadConversations();
  assert.equal(loaded.length, 52);
  const oldest = loaded.find(c => c.id === '0');
  const starred = loaded.find(c => c.id === 'star-old');
  const newest = loaded.find(c => c.id === 'new');
  assert.equal(oldest.archived, true);
  assert.equal(oldest.messages[0].content, 'msg-0');
  assert.equal(Boolean(starred.archived), false);
  assert.equal(Boolean(newest.archived), false);

  await api.clearUnprotectedByokConversations('delete', 'active');
  const afterClear = await api.loadConversations();
  assert.equal(afterClear.some(c => c.id === 'star-old'), true);
  assert.equal(afterClear.some(c => c.id === '0'), true);
  assert.equal(afterClear.some(c => c.id === 'new'), false);
  delete data.byokConversationsV1;
});

test('local conversations roundtrip and deletion does not affect Key', async () => {
  await api.saveConfig('example-key','deepseek-flash');
  await api.saveConversation({id:'one',provider:'deepseek',model:'deepseek-flash',title:'hello',updatedAt:1,messages:[{role:'user',content:'hello'}]});
  assert.equal((await api.loadConversations())[0].messages[0].content,'hello');
  assert.doesNotMatch(JSON.stringify(extractSyncPayload({ ...data })), /byokConversationsV1|hello|example-key/);
  await api.deleteConversation('one'); assert.equal((await api.loadConversations()).length,0); assert.equal((await api.loadConfig()).key,'example-key');
  await api.clearConfig();
});

test('OpenAI-compatible URL normalization, presets, and keyless Ollama support', async () => {
  assert.equal(api.normalizeBaseUrl('https://api.siliconflow.cn/v1/chat/completions'), 'https://api.siliconflow.cn/v1');
  assert.equal(api.normalizeBaseUrl('https://openrouter.ai/api/v1/models/'), 'https://openrouter.ai/api/v1');
  assert.equal(api.normalizeBaseUrl('http://localhost:11434/v1/'), 'http://localhost:11434/v1');
  assert.throws(() => api.normalizeBaseUrl('http://api.example.com/v1'), /https:\/\//);

  await api.saveConfig({ presetId: 'ollama', baseUrl: 'http://localhost:11434/v1', key: '', model: 'qwen2.5:7b' });
  const loaded = await api.loadConfig();
  assert.equal(loaded.presetId, 'ollama');
  assert.equal(loaded.configured, true);
  assert.equal(loaded.requiresKey, false);
  assert.equal(loaded.model, 'qwen2.5:7b');

  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url, init };
    if (String(url).endsWith('/models')) {
      return Response.json({ data: [{ id: 'qwen2.5:7b' }, { id: 'deepseek-r1:7b' }] });
    }
    return sse(['data: {"choices":[{"delta":{"reasoning":"先分析","content":"本机回复"}}]}\n\ndata: [DONE]\n\n']);
  };
  try {
    const models = await api.fetchOpenAiCompatibleModels({ baseUrl: loaded.baseUrl, key: loaded.key, label: loaded.label, requiresKey: loaded.requiresKey });
    assert.deepEqual(models, ['qwen2.5:7b', 'deepseek-r1:7b']);
    assert.equal(captured.url, 'http://localhost:11434/v1/models');
    assert.equal(captured.init.headers.Authorization, undefined);

    let answer = '', reasoning = '';
    await api.streamOpenAiCompatible(loaded, 'deepseek-r1:7b', [{ role: 'user', content: 'hi' }], new AbortController().signal, t => answer += t, undefined, r => reasoning += r);
    assert.equal(captured.url, 'http://localhost:11434/v1/chat/completions');
    assert.equal(captured.init.headers.Authorization, undefined);
    assert.equal(reasoning, '先分析');
    assert.equal(answer, '本机回复');
  } finally {
    globalThis.fetch = originalFetch;
    await api.clearConfig();
  }
});

test('non-sensitive provider preferences sync via byokProviderPrefsV1 without exposing API keys', async () => {
  await api.saveConfig({
    presetId: 'custom',
    label: 'My Proxy',
    baseUrl: 'https://llm.example.com/v1',
    key: 'super-secret-token',
    model: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'claude-3.7-sonnet'],
  });
  const prefs = data[api.BYOK_PROVIDER_PREFS_KEY];
  assert.deepEqual(prefs, {
    presetId: 'custom',
    label: 'My Proxy',
    baseUrl: 'https://llm.example.com/v1',
    model: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'claude-3.7-sonnet'],
  });
  const payload = extractSyncPayload({ ...data });
  assert.equal(payload.sanitized.byokProviderPrefsV1.baseUrl, 'https://llm.example.com/v1');
  assert.doesNotMatch(JSON.stringify(payload), /super-secret-token|byokConfigV1/);

  // Simulate new device where only synced byokProviderPrefsV1 is restored
  delete data.byokConfigV1;
  const restored = await api.loadConfig();
  assert.equal(restored.presetId, 'custom');
  assert.equal(restored.label, 'My Proxy');
  assert.equal(restored.baseUrl, 'https://llm.example.com/v1');
  assert.equal(restored.model, 'gpt-4o-mini');
  assert.deepEqual(restored.models, ['gpt-4o-mini', 'claude-3.7-sonnet']);
  assert.equal(restored.key, '');
  await api.clearConfig();
});
