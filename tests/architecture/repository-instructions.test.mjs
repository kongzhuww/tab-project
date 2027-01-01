import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, lstat, readlink } from 'node:fs/promises';
import { checkGuidanceReferences, missingReferences } from '../../tools/toolbox/doc-references.mjs';

const url = path => new URL(`../../${path}`, import.meta.url);
const read = path => readFile(url(path), 'utf8');

test('agent entrypoints share one source and route to nonempty task guidance', async () => {
  const agents = await read('AGENTS.md');
  assert.ok(agents.trim());
  for (const alias of ['CLAUDE.md', 'GEMINI.md']) {
    assert.equal((await lstat(url(alias))).isSymbolicLink(), true, `${alias} must share AGENTS.md`);
    assert.equal((await readlink(url(alias))).replaceAll('\\', '/'), 'AGENTS.md');
    assert.equal(await read(alias), agents);
  }
  // 路由是协作入口契约；不约束字节数、自然语言措辞、版本或业务组件名称。
  const routes = [...agents.matchAll(/\]\((docs\/agent\/[^)]+\.md)\)/g)].map(match => match[1]);
  assert.ok(routes.length > 0, 'Missing task guidance routes');
  for (const path of routes) assert.ok((await read(path)).trim(), `Empty guidance: ${path}`);
});

test('current guidance links and explicit file references resolve before building', () => {
  const { missing } = checkGuidanceReferences();
  assert.deepEqual(missing, []);
});

test('reference checker covers nested guidance, root HTML and markdown links without fixing prose or length', () => {
  const files = new Set(['src/theme/theme-init.ts', 'AGENTS.md', 'docs/agent/runtime.md', 'newtab.html', 'docs/a b.md']);
  const docs = {
    'AGENTS.md': '任意表述。'.repeat(1000) + '\n[运行](docs/agent/runtime.md) `newtab.html`',
    'docs/agent/runtime.md': '[入口](../../newtab.html#entry) `src/theme/theme-init.ts` [构建产物](../../generated/view.js)\n[带空格](../a%20b.md)\n[缺失](../missing.md)\n`github.html`\n`src/styles/missing.css`\n[外部](https://example.invalid/path) [本页](#entry)\n```ts\n`example.html`\n```\n`src/**/*.ts` `src/core/` `chrome.storage.local`'
  };
  assert.deepEqual(missingReferences(docs, path => files.has(path)), [
    'docs/agent/runtime.md:3 -> docs/missing.md',
    'docs/agent/runtime.md:4 -> github.html',
    'docs/agent/runtime.md:5 -> src/styles/missing.css'
  ]);
  assert.deepEqual(missingReferences({ 'docs/a.md': '[越界](../../outside.md)' }, () => true), ['docs/a.md:1 -> ../outside.md']);
});
