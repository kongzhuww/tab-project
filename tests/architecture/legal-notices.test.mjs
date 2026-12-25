import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

test('legal documents and local viewer are included in release inputs', async () => {
  const build = await read('scripts/build-release.mjs');
  for (const file of ['legal.css', 'legal.js', 'THIRD-PARTY-LICENSES.md', 'THIRD-PARTY-SERVICES.md', 'PRIVACY.md']) {
    assert.ok(build.includes(`"${file}"`), `${file} missing from release inputs`);
  }
  const html = await read('legal.html');
  assert.match(html, /legal\.js/);
  const settings = await read('src/settings/SettingsAboutSection.vue');
  for (const key of ['licenses', 'services', 'privacy']) assert.ok(settings.includes(`legal.html?doc=${key}`));
});

test('viewer loads local notices and turns license references into links', { timeout: 5000 }, async () => {
  const children = [];
  let renderStarted;
  const rendered = new Promise(resolve => { renderStarted = resolve; });
  // showDocument 的追加循环是同步的；观察真实 DOM 写入，恢复测试时循环已结束。
  // 错误文案写入也结束等待，让下面的链接断言正常报错，而不是误判为超时。
  const output = {
    set textContent(value) { renderStarted(); },
    append(node) { children.push(node); renderStarted(); },
    replaceChildren() { children.length = 0; }
  };
  const document = {
    getElementById: () => output,
    createTextNode: (text) => ({ text }),
    createElement: () => ({})
  };
  const location = new URL('chrome-extension://example/legal.html?doc=licenses');
  vm.runInNewContext(await read('legal.js'), {
    document, location, URL, URLSearchParams,
    fetch: async (file) => ({ ok: true, text: () => read(file) })
  });
  await rendered;
  assert.ok(children.some(node => node.href?.endsWith('/third_party/vue/LICENSE')));
  assert.ok(children.some(node => node.href?.endsWith('/legal.html?doc=services')));
});

test('derived projects retain their upstream copyright and license', async () => {
  assert.match(await read('third_party/agy-claude-style/LICENSE'), /Copyright \(c\) 2026 0DNANCY/);
  assert.match(await read('third_party/dsh-claude-style/LICENSE'), /Copyright \(c\) 2026 Nwflower/);
});
