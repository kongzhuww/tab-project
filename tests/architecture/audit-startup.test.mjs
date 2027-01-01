// Synthetic extension fixtures only; exercise the real audit CLI without a browser or network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pages as probes, copyItems } from '../../scripts/lib/startup-pages.mjs';
import { access, mkdtemp, mkdir, writeFile, rm, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const script = fileURLToPath(new URL('../../scripts/audit-startup.mjs', import.meta.url));
const pages = ['newtab', 'newtab-bootstrap', 'newtab-search', 'sidepanel', 'todoist-embedded', 'options', 'bilibili', 'readonly'];

test('startup benchmark and profiler package only existing active entry pages', async () => {
  assert.ok(probes.length > 0);
  for (const { name, ready } of probes) {
    assert.ok(pages.includes(name), name);
    assert.ok(ready && copyItems.includes(name + '.html'));
    await access(new URL('../../' + name + '.html', import.meta.url));
  }
});

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'tab-startup-audit-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'generated'));
  for (const page of pages) {
    if (page === 'readonly') {
      await writeFile(join(root, 'readonly.html'), '<script type="module" src="generated/readonly-api.js"></script>');
      await writeFile(join(root, 'generated', 'readonly-api.js'), 'export const readOnly = true;');
      continue;
    }
    await writeFile(join(root, `${page}.html`), `<script type="module" src="generated/${page}-ui.js"></script><link rel="stylesheet" href="generated/${page}-ui.css">`);
    await writeFile(join(root, 'generated', `${page}-ui.js`), 'console.log("synthetic fixture");');
    await writeFile(join(root, 'generated', `${page}-ui.css`), 'body { margin: 0; }');
  }
  return root;
}

function audit(root) {
  return spawnSync(process.execPath, [script, '--root', root, '--json'], { encoding: 'utf8' });
}

test('startup audit covers active release pages without the retired GitHub page', async t => {
  const result = audit(await fixture(t));
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.deepEqual(report.results.map(result => result.page), pages);
  assert.deepEqual(report.failures, []);
});

test('startup audit rejects eager sidebar subtitles but allows on-demand loading', async t => {
  const root = await fixture(t);
  await mkdir(join(root, 'generated', 'chunks'));
  await writeFile(join(root, 'generated', 'chunks', 'BiliSubtitleCuesView-fixture.js'), 'export const cues = [];');
  const entry = join(root, 'generated', 'sidepanel-ui.js');
  await writeFile(entry, 'import "./chunks/BiliSubtitleCuesView-fixture.js";');
  const eager = audit(root);
  assert.equal(eager.status, 1, eager.stderr);
  assert.ok(JSON.parse(eager.stdout).failures.includes('sidepanel: eager generated/chunks/BiliSubtitleCuesView-fixture.js'));
  await writeFile(entry, 'export const load = () => import("./chunks/BiliSubtitleCuesView-fixture.js");');
  const lazy = audit(root);
  assert.equal(lazy.status, 0, lazy.stderr);
  assert.deepEqual(JSON.parse(lazy.stdout).failures, []);
});

test('startup audit still rejects a missing active page', async t => {
  const root = await fixture(t);
  await unlink(join(root, 'bilibili.html'));
  const result = audit(root);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /ENOENT.*bilibili\.html/);
});

test('startup audit still enforces entry stylesheet requirements', async t => {
  const root = await fixture(t);
  await writeFile(join(root, 'options.html'), '<script type="module" src="generated/options-ui.js"></script>');
  const result = audit(root);
  assert.equal(result.status, 1, result.stderr);
  assert.ok(JSON.parse(result.stdout).failures.includes('options: missing entry stylesheet for generated/options-ui.js'));
});

test('startup audit reports large entry JS/CSS bytes without budget warnings', async t => {
  const root = await fixture(t);
  const jsSize = 581 * 1024;
  const cssSize = 121 * 1024;
  await writeFile(join(root, 'generated', 'options-ui.js'), `/*${'x'.repeat(jsSize - 4)}*/`);
  await writeFile(join(root, 'generated', 'options-ui.css'), `/*${'y'.repeat(cssSize - 4)}*/`);
  const result = audit(root);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.deepEqual(report.failures, []);
  assert.deepEqual(report.warnings, []);
  const options = report.results.find(entry => entry.page === 'options');
  assert.equal(options.js, jsSize);
  assert.equal(options.css, cssSize);
  assert.ok(options.gzip > 0);
  assert.equal(options.largest[0].id, 'generated/options-ui.js');
});
