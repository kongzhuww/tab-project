import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts.mjs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build } from 'esbuild';
import { parse, compileScript } from '@vue/compiler-sfc';

const { buildGitHubSyncPreview: preview } = await loadTsModule('src/services/github-sync-preview.ts');
const snapshot = (groups, memberships = {}, owner = 'demo') => ({
  ghLocalStarGroupsV1: { [`ghLocalStarGroupsV1:${owner}`]: { version: 1, owner, groups, memberships } },
});
const group = (id, name, extra = {}) => ({ id, name, ...extra });

function freeze(value) {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}

test('GitHub preview is read-only, empty and identical snapshots have no differences', () => {
  const local = freeze(snapshot([group('a', 'Tools')], { 'demo/repo': ['a'] }));
  const before = JSON.stringify(local);
  assert.equal(preview(local, structuredClone(local)).rows.length, 0);
  assert.equal(preview(null, undefined).rows.length, 0);
  assert.equal(JSON.stringify(local), before);
});

test('stable group IDs expose rename and hierarchy changes without inventing delete/add', () => {
  const local = snapshot([group('a', 'Tools'), group('b', 'Build', { parentId: 'a', pinned: true })]);
  const remote = snapshot([group('a', 'Favorites'), group('b', 'Build')]);
  const rows = preview(local, remote).rows.filter(row => row.category === 'groups');
  assert.equal(rows.length, 2);
  assert.ok(rows.every(row => row.state === 'different'));
  assert.ok(rows[0].local.includes('Tools'));
  assert.ok(rows[0].remote.includes('Favorites'));
  assert.ok(rows[1].local.includes('上级：Tools'));
  assert.ok(rows[1].remote.includes('上级：顶层'));
});

test('account namespaces isolate equal names and IDs; one-sided records stay neutral', () => {
  const local = snapshot([group('a', 'Tools')], {}, 'alice');
  const remote = snapshot([group('a', 'Tools')], {}, 'bob');
  const result = preview(local, remote);
  const rows = result.rows.filter(row => row.category === 'groups');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].state, 'local-only');
  assert.equal(rows[1].state, 'remote-only');
  assert.match(rows[0].title, /alice/);
  assert.match(rows[1].title, /bob/);
  assert.ok(result.localOnly > 0 && result.remoteOnly > 0);
  assert.doesNotMatch(JSON.stringify(result), /新增|删除/);
});

test('membership comparison uses group identity, not incidental array order', () => {
  const groups = [group('a', 'Tools'), group('b', 'Build')];
  assert.equal(preview(snapshot(groups, { repo: ['a', 'b'] }), snapshot(groups, { repo: ['b', 'a'] })).rows.length, 0);
  const rows = preview(snapshot(groups, { repo: ['a'] }), snapshot(groups, { repo: ['b'] })).rows;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].category, 'memberships');
  assert.deepEqual(rows[0].local, ['Tools']);
  assert.deepEqual(rows[0].remote, ['Build']);
});

test('group order, personal repository assignment and saved folder order are visible', () => {
  const groups = [group('a', 'Tools'), group('b', 'Build')];
  const local = { ...snapshot(groups), gh_my_repo_groups_v2: ['One', 'Two'], gh_my_repo_groups_map_v2: { repo: ['One'] }, ghFolderRepoOrderV1: { 'ghFolderRepoOrderV1:demo:a': ['demo/first', 'demo/second'] } };
  const remote = { ...snapshot([...groups].reverse()), gh_my_repo_groups_v2: ['Two', 'One'], gh_my_repo_groups_map_v2: { repo: ['Two'] }, ghFolderRepoOrderV1: { 'ghFolderRepoOrderV1:demo:a': ['demo/second', 'demo/first'] } };
  const rows = preview(local, remote).rows;
  assert.equal(rows.filter(row => row.category === 'order').length, 3);
  const order = rows.find(row => row.title.includes('组内仓库排列'));
  assert.match(order.title, /Tools/);
  assert.deepEqual(order.local, ['1. demo/first', '2. demo/second']);
  assert.ok(rows.some(row => row.title === '我的仓库 · repo' && row.state === 'different'));
});

test('remark and webhook differences are signalled without exposing secrets or other modules', () => {
  const result = preview({ ghRepoRemarksV1: { repo: 'private-note-value' }, ghArchifyWebhookUrl: 'https://example.test/secret-webhook-token', ghToken: 'private-token', todoistToken: 'private-task-token' }, { ghRepoRemarksV1: { repo: 'another-private-note' }, ghArchifyWebhookUrl: 'https://example.test/other-secret' });
  assert.equal(result.rows.length, 2);
  assert.doesNotMatch(JSON.stringify(result), /private-note|private-token|private-task-token|secret-webhook-token|https:/);
  assert.ok(result.rows.every(row => row.category === 'other'));
});

test('WebDAV card attaches the preview to its downloaded inspection snapshot only', async () => {
  const source = await readFile(new URL('../src/sync/WebDavSyncCard.vue', import.meta.url), 'utf8');
  assert.match(source, /buildGitHubSyncPreview\(localSettings, remoteSettings\)/);
  assert.match(source, /row\.shardId === 'github' && githubPreview/);
  assert.match(source, /githubPreview\.value = null/);
});

const root = fileURLToPath(new URL('../', import.meta.url));
let render;
test('aligned modules and empty previews never offer an empty disclosure', async () => {
  const source = await readFile(new URL('../src/sync/WebDavSyncCard.vue', import.meta.url), 'utf8');
  assert.doesNotMatch(source,/仅同步书签|syncBookmarksOnly/);
  assert.match(source, /<template v-if="row.state !== 'aligned'">\s*<GitHubSyncPreview/);
  for (const core of [true,false]) {
    const html = await renderPreview({rows:[],localOnly:0,remoteOnly:0,different:0},{core});
    assert.doesNotMatch(html, /<details|查看|提交/);
  }
});

test('shared SDK module artwork resolves to packaged assets', async () => {
  const {moduleIcons} = await loadTsModule('src/sdk/ui/module-icons.ts');
  for (const path of Object.values(moduleIcons)) {
    const svg = await readFile(new URL('../'+path,import.meta.url),'utf8');
    assert.match(svg, /<svg/);
  }
});

async function renderPreview(data, extra = {}) {
  if (!render) {
    const output = await build({
      stdin: { contents: `import { createSSRApp, h } from 'vue'; import { renderToString } from 'vue/server-renderer'; import Preview from './src/sync/GitHubSyncPreview.vue'; export const render = (preview, extra = {}) => renderToString(createSSRApp({ render: () => h(Preview, { preview, ...extra }) }));`, resolveDir: root },
      bundle: true, format: 'esm', platform: 'node', write: false,
      plugins: [{ name: 'preview-sfc', setup(builder) {
        builder.onLoad({ filter: /GitHubSyncPreview\.vue$/ }, async ({ path: file }) => {
          const source = await readFile(file, 'utf8');
          const { descriptor } = parse(source, { filename: file });
          const compiled = compileScript(descriptor, { id: 'github-sync-preview-test', inlineTemplate: true });
          return { contents: compiled.content, loader: 'ts', resolveDir: path.dirname(file) };
        });
      } }],
    });
    ({ render } = await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`));
  }
  return render(data, extra);
}

test('preview renders a modeless two-sided table and escapes untrusted names', async () => {
  const data = preview(snapshot([group('a', '<script>bad()</script>')]), snapshot([group('a', 'Cloud tools')]));
  const html = await renderPreview(data);
  assert.match(html, /<details class="github-sync-preview">/);
  assert.match(html, /这台电脑/);
  assert.match(html, /坚果云 \/ WebDAV/);
  assert.match(html, /&lt;script&gt;bad\(\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>|aria-modal|backdrop|保留本机|采用云端/);
  assert.match(html, /「提交」仅上传该行/);
  assert.match(html, />提交<\/button>/);
});

test('each difference has a compact submit button; cloud-only and busy rows are disabled', async () => {
  const localOnly = { id: JSON.stringify(['my-group', 'Tools']), category: 'groups', title: 'Tools', state: 'local-only', local: ['Tools'], remote: [] };
  const cloudOnly = { ...localOnly, id: JSON.stringify(['my-group', 'Cloud']), state: 'remote-only', local: [], remote: ['Cloud'] };
  const data = { rows: [localOnly, cloudOnly], localOnly: 1, remoteOnly: 1, different: 0 };
  const html = await renderPreview(data);
  assert.equal((html.match(/class="preview-submit"/g) || []).length, 2);
  assert.equal((html.match(/class="preview-submit" disabled/g) || []).length, 1);
  assert.equal((html.match(/>提交<\/button>/g) || []).length, 2);
  const busy = await renderPreview(data, { busy: true });
  assert.equal((busy.match(/class="preview-submit" disabled/g) || []).length, 2);
});

test('core preview shows translated values, separate shortcuts, and blocks linked data', async () => {
  const {buildCorePreview,applyCoreChange} = await loadTsModule('src/services/core-sync-change.ts');
  const local = { theme:'dark', dockPosition:'left', dockAutoHide:false, heroGridPlacements:{secret:'private-data'}, customShortcuts:{settings:'Alt+D',search:''} };
  const remote = { theme:'light', dockPosition:'right', dockAutoHide:true, city:'Shanghai' };
  const data = buildCorePreview(local,remote);
  const html = await renderPreview(data,{core:true});
  assert.match(html,/快捷键 · 设置/);
  assert.match(html,/云端快捷键已被占用/);
  assert.match(html,/未绑定/);
  assert.match(html,/左侧/);
  assert.match(html,/浅色/);
  assert.doesNotMatch(html,/private-data|查看 GitHub/);
  for(const row of data.rows) {
    if (row.reason) assert.throws(()=>applyCoreChange(local,remote,row.id));
    else assert.equal(buildCorePreview(local,applyCoreChange(local,remote,row.id).settings).rows.length,data.rows.length-1);
  }
  assert.throws(()=>applyCoreChange(local,remote,'["ghToken",null]'));
});

test('Dock tools and cards reorder independently; changed module sets block sorting', async () => {
  const {buildCorePreview,applyCoreChange} = await loadTsModule('src/services/core-sync-change.ts');
  const key = 'logicweaver_dock_custom_order';
  const local = {[key]:{cards:['a','b'],tools:['c','d']}};
  const remote = {[key]:{cards:['b','a'],tools:['d','c']}};
  const id = JSON.stringify([key,'cards']);
  assert.equal(buildCorePreview(local,remote).rows.length,2);
  assert.deepEqual(applyCoreChange(local,remote,id).settings[key],{cards:['a','b'],tools:['d','c']});
  remote[key].cards.push('e');
  assert.throws(()=>applyCoreChange(local,remote,id),/项目不同/);
  local.logicweaver_installed_dock_modules=['music'];
  assert.throws(()=>applyCoreChange(local,remote,JSON.stringify([key,'tools'])),/启用组件不同/);
});

test('large previews render a bounded initial page and disclose remaining rows', async () => {
  const rows = Array.from({ length: 70 }, (_, i) => ({ id: String(i), category: 'groups', title: `entry-${i}`, state: 'local-only', local: ['value'], remote: [] }));
  const html = await renderPreview({ rows, localOnly: 70, remoteOnly: 0, different: 0 });
  assert.equal((html.match(/scope="row"/g) || []).length, 40);
  assert.match(html, /再显示 30 项（共 70 项）/);
});
