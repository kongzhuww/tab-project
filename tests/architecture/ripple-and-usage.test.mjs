import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
import { GLYPHS, createWaveField, glyphIndex, parseCssColorToRgb } from '../../src/ai-workspace/ripple-core.ts';

const analytics = await loadTsModule('src/ai-workspace/usage-analytics.ts');

test('ripple-core wave field activates on disturb and computes glyph/palette cleanly', () => {
  const waves = createWaveField(12, 8, () => 0.5);
  assert.equal(waves.active(), false);
  waves.disturb(6, 4);
  assert.equal(waves.active(), true);
  waves.advance(0.03);
  const peak = Math.max(...Array.from(waves.height, v => Math.abs(v)));
  assert.ok(peak > 0);
  const idx = glyphIndex(3, 5, 2);
  assert.ok(idx >= 0 && idx < GLYPHS.length);
  assert.deepEqual(parseCssColorToRgb('#3b6ef0'), [59, 110, 240]);
});

test('aggregateWorkspaceUsage computes stats, heatmap cells, and stacked model columns', () => {
  const now = new Date('2026-11-18T14:00:00Z').getTime();
  const res = analytics.aggregateWorkspaceUsage({
    range: 'all',
    nowMs: now,
    nativeConversations: [
      {
        id: 'n1',
        title: 'Repo search',
        agentId: 'pi',
        model: 'gemini-4-hydrogen',
        cwd: '/Users/demo',
        updatedAt: now,
        messages: [
          { role: 'user', content: 'hello', createdAt: now - 3600_000 },
          {
            role: 'assistant',
            content: 'done',
            createdAt: now - 3500_000,
            modelLabel: 'Gemini 4 Hydrogen',
            usage: { input: 2000, output: 1000, cacheRead: 254000, totalTokens: 257000 },
          },
        ],
      },
    ],
    localConversations: [],
  });

  assert.equal(res.sessions, 1);
  assert.equal(res.messages, 2);
  assert.ok(res.totalTokens >= 257000);
  assert.equal(res.activeDays, 1);
  assert.equal(res.topModel, 'Gemini 4 Hydrogen');
  assert.equal(res.heatmapCells.length, 26 * 7);
  assert.ok(res.chartColumns.length >= 4);
  assert.equal(res.models[0].sharePct, 100);
  assert.match(res.funBook, /简·爱/);
});

test('parseOpenAiUsage avoids Anthropic double-subtraction and usage-analytics honors real local msg.usage', async () => {
  const byok = await loadTsModule('src/services/byok.service.ts');
  const catalog = await loadTsModule('src/ai-workspace/ai-target-catalog.ts');

  const openaiUsage = byok.parseOpenAiUsage({
    prompt_tokens: 1000,
    completion_tokens: 200,
    prompt_tokens_details: { cached_tokens: 400 },
    completion_tokens_details: { reasoning_tokens: 80 },
    total_tokens: 1200,
  });
  assert.deepEqual(openaiUsage, {
    input: 600,
    output: 200,
    cacheRead: 400,
    reasoning: 80,
    totalTokens: 1200,
  });

  // Anthropic input_tokens is already fresh (non-cached) input — must NOT subtract cache_read_input_tokens!
  const anthropicUsage = byok.parseOpenAiUsage({
    input_tokens: 500,
    output_tokens: 150,
    cache_read_input_tokens: 1200,
    cache_creation_input_tokens: 300,
  });
  assert.deepEqual(anthropicUsage, {
    input: 500,
    output: 150,
    cacheRead: 1200,
    cacheWrite: 300,
    reasoning: 0,
    totalTokens: 2150,
  });

  const now = new Date('2026-11-18T14:00:00Z').getTime();
  const localStats = analytics.aggregateWorkspaceUsage({
    range: 'all',
    nowMs: now,
    nativeConversations: [],
    localConversations: [
      {
        id: 'c1',
        provider: 'deepseek',
        providerLabel: 'OpenRouter',
        model: 'anthropic/claude-3.7-sonnet',
        title: 'Test',
        updatedAt: now,
        messages: [
          { role: 'user', content: 'hi', createdAt: now - 1000 },
          {
            role: 'assistant',
            content: 'ok',
            createdAt: now,
            usage: { input: 500, output: 150, cacheRead: 1200, totalTokens: 1850 },
          },
        ],
      },
    ],
  });
  assert.equal(localStats.topModel, 'anthropic/claude-3.7-sonnet');
  assert.ok(localStats.totalTokens >= 1850);

  assert.deepEqual(catalog.parseAiTarget('pool::openrouter::openai/gpt-4o'), {
    kind: 'pool',
    providerId: 'openrouter',
    modelId: 'openai/gpt-4o',
  });
  assert.equal(catalog.isApiTarget('pool::openrouter::openai/gpt-4o'), true);
  assert.equal(catalog.isApiTarget('pi::openai/gpt-5'), false);
});
