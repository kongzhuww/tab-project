import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { applyGitHubChange } = await loadTsModule('src/services/github-sync-change.ts');
const { buildGitHubSyncPreview } = await loadTsModule('src/services/github-sync-preview.ts');
const { submitWebDavEntry, submitWebDavGitHubChange } = await loadTsModule('src/services/webdav-github-change.ts');
const { computeShardHash } = await loadTsModule('src/services/webdav-shards.ts');
const { encryptBackup, decryptBackup, isEncryptedBackup } = await loadTsModule('src/services/webdav-crypto.ts');
const { mergeThreeWay } = await loadTsModule('src/services/sync-three-way.ts');
const url = 'https://dav.example.test/sync/settings.sync.json';
const config = { url: 'https://dav.example.test/sync/', filename: 'settings.sync.json', username: 'fixture', password: 'fixture' };
const account = 'ghLocalStarGroupsV1:github-id:42';
const group = (id, name, extra = {}) => ({ id, name, ...extra });
const snapshot = (groups, memberships = {}) => ({ ghLocalStarGroupsV1: { [account]: { version: 1, owner: 'github-id:42', migratedSectionsV2: true, groups, memberships } } });
const base = () => snapshot([group('a', 'Tools'), group('b', 'Cloud folder')], { 'demo/repo': ['a'] });
const changed = () => snapshot([group('a', 'Renamed', { kind: 'container' }), group('b', 'Local pending')], { 'demo/repo': ['b'] });
const groupRow = (local, remote, groupId = 'a') => buildGitHubSyncPreview(local, remote).rows.find(row => row.id === JSON.stringify(['star-group', 'github-id:42', groupId]));
const clone = value => structuredClone(value);

async function fixture({ encrypted = false, tombstones = {} } = {}) {
  const remote = base(), local = changed();
  const oldPayload = { kind: 'tab-project-webdav-shard', version: 1, shardId: 'github', updatedAt: '2026-01-01T00:00:00.000Z', settings: remote, tombstones, futurePayloadMetadata: { keep: true } };
  const manifest = { kind: 'tab-project-webdav-manifest', formatVersion: 3, revision: 4, exportedAt: oldPayload.updatedAt, clientDevice: 'fixture', credentialsIncluded: false,
    shards: { github: { filename: 'old-github.json', hash: await computeShardHash('github', remote, tombstones), updatedAt: oldPayload.updatedAt, itemCount: 1, byteLength: 1 }, library: { filename: 'library.json', hash: 'keep-attachment-hash', updatedAt: oldPayload.updatedAt, itemCount: 1, byteLength: 999999 } },
    wallpaperBlobs: { keep: { fixture: true } }, futureMetadata: { keep: true },
  };
  const state = { local, manifest, etag: '"manifest-4"', reads: [], puts: [], files: new Map([['https://dav.example.test/sync/old-github.json', JSON.stringify(oldPayload)]]), encrypted,
    beforePut: null, beforeRead: null, status: null };
  const security = { encryptedMode: encrypted, passphrase: encrypted ? 'offline-selective-fixture' : null, syncCredentials: false };
  const decode = async body => { const value = JSON.parse(body); return isEncryptedBackup(value) ? decryptBackup(value, security.passphrase) : value; };
  const deps = {
    getDeviceInfo: async () => ({ deviceId: 'fixture-device', deviceName: 'Fixture PC', os: 'Windows' }),
    getAuthHeader: () => 'Basic fixture',
    getCandidateUrls: () => [{ dirUrl: config.url, fileUrl: url }],
    resolveSyncSecurity: async () => ({ ...security }),
    probeRemote: async () => ({ ok: true, isManifest: true, encrypted: state.encrypted, manifest: clone(state.manifest), fileUrl: url, etag: state.etag }),
    readSyncSettings: async () => { await state.beforeRead?.(); return clone(state.local); },
    fetchAndDecodeFile: async file => { state.reads.push(file); return { ok: true, encrypted: state.encrypted, data: await decode(state.files.get(file)) }; },
    putRawJson: async (file, _auth, body, headers) => {
      state.puts.push({ file, body, headers });
      await state.beforePut?.(file);
      if (state.status) return new Response(null, { status: state.status });
      if (file === url) {
        if (state.etag && !/^W\//i.test(state.etag) && headers['If-Match'] !== state.etag) return new Response(null, { status: 412 });
        state.manifest = await decode(body); state.etag = '"manifest-5"';
      } else {
        assert.equal(headers['If-None-Match'], '*');
        if (state.files.has(file)) return new Response(null, { status: 412 });
        state.files.set(file, body);
      }
      return new Response(null, { status: 201, headers: { etag: state.etag } });
    },
  };
  if (encrypted) state.files.set('https://dav.example.test/sync/old-github.json', JSON.stringify(await encryptBackup(oldPayload, security.passphrase, { sessionEnvelope: true })));
  const request = { rowId: groupRow(local, remote).id, expectedLocal: clone(local), expectedRemote: clone(remote), fileUrl: url, etag: state.etag };
  return { state, deps, request, remote: clone(remote), decode };
}

function cloudSettings(f) { return f.decode(f.state.files.get(new URL(f.state.manifest.shards.github.filename, url).href)).then(payload => payload.settings); }

test('legacy GitHub fold preferences are verified against the old hash, then omitted on publication', async () => {
  const f = await fixture();
  const { canonicalJson } = await loadTsModule('src/services/sync-schema.ts');
  const key = new URL('old-github.json',url).href;
  const payload = JSON.parse(f.state.files.get(key));
  payload.settings.ghLocalStarGroupsV1[account].collapsedIds = ['a'];
  const bytes = new TextEncoder().encode(canonicalJson({settings:payload.settings,tombstones:{}}));
  f.state.manifest.shards.github.hash = Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex');
  f.state.files.set(key,JSON.stringify(payload));
  f.state.local.ghLocalStarGroupsV1[account].collapsedIds = ['b'];
  const result = await submitWebDavGitHubChange(config,f.request,f.deps);
  assert.equal(result.ok,true,result.error);
  const saved = (await cloudSettings(f)).ghLocalStarGroupsV1[account];
  assert.equal(Object.hasOwn(saved,'collapsedIds'),false);
  assert.equal(saved.groups[0].name,'Renamed');
});

test('encrypted core entry only publishes the selected setting and preserves other shards', async () => {
  const f = await fixture({ encrypted: true });
  const github = clone(f.state.manifest.shards.github);
  const remote = { theme:'light', dockPosition:'right', customShortcuts:{ settings:'Alt+S', search:'Ctrl+F' } };
  const local = { theme:'dark', dockPosition:'left', customShortcuts:{ settings:'Alt+A', search:'Ctrl+G' } };
  const filename = 'old-core.json';
  f.state.manifest.shards.core = { filename, hash:await computeShardHash('core',remote) };
  const { canonicalJson } = await loadTsModule('src/services/sync-schema.ts');
  const settings = { ...remote, logicweaverLauncherSearchMode:'github' };
  const bytes = new TextEncoder().encode(canonicalJson({ settings, tombstones:{} }));
  f.state.manifest.shards.core.hash = Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex');
  const payload = { kind:'tab-project-webdav-shard', version:1, shardId:'core', settings };
  f.state.files.set(new URL(filename,url).href, JSON.stringify(await encryptBackup(payload, 'offline-selective-fixture', {sessionEnvelope:true})));
  f.state.local = clone(local);
  const req = { ...f.request, expectedRemote:remote, expectedLocal:local, rowId:JSON.stringify(['customShortcuts','search']) };
  const run = () => submitWebDavEntry(config,req,f.deps,'core');
  f.state.local.theme = 'light';
  assert.equal((await run()).ok,false);
  assert.equal(f.state.puts.length,0);
  f.state.local.theme = 'dark';
  const result = await run();
  assert.equal(result.ok,true,result.error);
  assert.deepEqual(result.uploadedShards,['core']);
  assert.equal(f.state.puts.length,2);
  assert.ok(f.state.puts.every(p=>isEncryptedBackup(JSON.parse(p.body))));
  assert.deepEqual(f.state.manifest.shards.github,github);
  const meta = f.state.manifest.shards.core;
  const saved = await f.decode(f.state.files.get(new URL(meta.filename,url).href));
  assert.deepEqual(saved.settings,{...remote,customShortcuts:{settings:'Alt+S',search:'Ctrl+G'}});
  assert.equal(meta.hash,await computeShardHash('core',saved.settings));
  assert.deepEqual(f.state.local,local);
  assert.equal((await run()).ok,false);
  assert.equal(f.state.puts.length,2);
});

test('one group submit preserves all other cloud rows, local changes, files and manifest references', async () => {
  const f = await fixture();
  const beforeLocal = clone(f.state.local), oldFile = f.state.files.get('https://dav.example.test/sync/old-github.json');
  const oldManifest = clone(f.state.manifest);
  const result = await submitWebDavGitHubChange(config, f.request, f.deps);
  assert.equal(result.ok, true, result.error);
  const next = await cloudSettings(f);
  assert.equal(next.ghLocalStarGroupsV1[account].groups[0].name, 'Renamed');
  assert.equal(next.ghLocalStarGroupsV1[account].groups[1].name, 'Cloud folder');
  assert.deepEqual(next.ghLocalStarGroupsV1[account].memberships, f.remote.ghLocalStarGroupsV1[account].memberships);
  assert.deepEqual(f.state.local, beforeLocal);
  assert.equal(f.state.files.get('https://dav.example.test/sync/old-github.json'), oldFile);
  assert.deepEqual(f.state.manifest.shards.library, oldManifest.shards.library);
  assert.deepEqual(f.state.manifest.wallpaperBlobs, oldManifest.wallpaperBlobs);
  assert.deepEqual(f.state.manifest.futureMetadata, oldManifest.futureMetadata);
  const writtenPayload = await f.decode(f.state.files.get(new URL(f.state.manifest.shards.github.filename, url).href));
  assert.deepEqual(writtenPayload.futurePayloadMetadata, { keep: true });
  assert.equal(f.state.manifest.deviceName, 'Fixture PC');
  assert.equal(f.state.puts.length, 2);
  assert.equal(f.state.reads.length, 1);
  assert.equal(f.state.puts[1].headers['If-Match'], '"manifest-4"');
  assert.equal(result.baselineRecorded, false);
  const remaining = buildGitHubSyncPreview(f.state.local, next).rows;
  assert.ok(!remaining.some(row => row.id === f.request.rowId));
  assert.ok(remaining.some(row => row.category === 'memberships'));
  assert.ok(remaining.some(row => row.title.includes('Local pending')));
  // Retaining the old base still classifies the unsubmitted local edits correctly.
  const merged = mergeThreeWay(f.remote, f.state.local, next, { prefer: 'local' });
  assert.equal(merged.merged.ghLocalStarGroupsV1[account].groups[1].name, 'Local pending');
});

test('encrypted selective writes encrypt both new shard and manifest', async () => {
  const f = await fixture({ encrypted: true });
  const result = await submitWebDavGitHubChange(config, f.request, f.deps);
  assert.equal(result.ok, true, result.error);
  assert.ok(f.state.puts.every(put => isEncryptedBackup(JSON.parse(put.body))));
  assert.ok(f.state.puts.every(put => !put.body.includes('Renamed')));
  assert.equal((await cloudSettings(f)).ghLocalStarGroupsV1[account].groups[0].name, 'Renamed');
});

test('stale manifest, changed directory and stale local snapshot do not write', async () => {
  for (const mutate of [
    f => { f.state.etag = '"newer"'; },
    f => { f.request.fileUrl = 'https://other.example.test/sync/settings.json'; },
    f => { f.state.local.ghLocalStarGroupsV1[account].groups[0].name = 'Edited again'; },
  ]) {
    const f = await fixture(); mutate(f);
    const result = await submitWebDavGitHubChange(config, f.request, f.deps);
    assert.equal(result.ok, false);
    assert.equal(f.state.puts.length, 0);
  }
});

test('missing or weak ETag still submits entry without If-Match', async () => {
  for (const etag of ['', 'W/"weak"']) {
    const f = await fixture();
    f.request.etag = etag;
    f.state.etag = etag;
    const result = await submitWebDavGitHubChange(config, f.request, f.deps);
    assert.equal(result.ok, true, result.error);
    assert.equal(f.state.puts.at(-1).headers['If-Match'], undefined);
  }
});

test('cloud concurrent publish loses If-Match race without modifying any referenced shard', async () => {
  const f = await fixture(), original = clone(f.state.manifest);
  f.state.beforePut = async file => { if (file === url) f.state.etag = '"competing-writer"'; };
  const result = await submitWebDavGitHubChange(config, f.request, f.deps);
  assert.equal(result.ok, false);
  assert.match(result.error, /其他设备更新/);
  assert.deepEqual(f.state.manifest, original);
  assert.ok(f.state.files.has('https://dav.example.test/sync/old-github.json'));
});

test('local change during shard upload leaves an unreferenced candidate, not an effective update', async () => {
  const f = await fixture(), original = clone(f.state.manifest);
  f.state.beforePut = async file => { if (file !== url) f.state.local.ghLocalStarGroupsV1[account].groups[0].name = 'New draft'; };
  const result = await submitWebDavGitHubChange(config, f.request, f.deps);
  assert.equal(result.ok, false);
  assert.equal(f.state.puts.length, 1);
  assert.deepEqual(f.state.manifest, original);
});

test('failed uploads and tampered shard hashes never publish the manifest', async () => {
  const failed = await fixture(); failed.state.status = 500;
  assert.equal((await submitWebDavGitHubChange(config, failed.request, failed.deps)).ok, false);
  assert.equal(failed.state.puts.length, 1);
  const tampered = await fixture(); tampered.state.manifest.shards.github.hash = 'invalid';
  assert.equal((await submitWebDavGitHubChange(config, tampered.request, tampered.deps)).ok, false);
  assert.equal(tampered.state.puts.length, 0);
});

test('explicit resurrection clears only the selected tombstone', async () => {
  const key = `ghLocalStarGroupsV1:${account}:groups`;
  const f = await fixture({ tombstones: { [key]: { a: Date.now(), b: Date.now() } } });
  const result = await submitWebDavGitHubChange(config, f.request, f.deps);
  assert.equal(result.ok, true, result.error);
  const payload = await f.decode(f.state.files.get(new URL(f.state.manifest.shards.github.filename, url).href));
  assert.equal(payload.tombstones[key]?.a, undefined);
  assert.ok(payload.tombstones[key]?.b);
});

test('missing parent, orphan assignment, group cycles and duplicates are blocked before upload', () => {
  const cloud = snapshot([group('a', 'Tools')]);
  for (const local of [
    snapshot([group('a', 'Tools'), group('c', 'Child', { parentId: 'missing' })]),
    snapshot([group('a', 'Tools'), group('c', 'Child', { parentId: 'c' })]),
    snapshot([group('a', 'Tools'), group('c', 'Tools')]),
  ]) {
    const id = JSON.stringify(['star-group', 'github-id:42', 'c']);
    assert.throws(() => applyGitHubChange(local, cloud, id), /上级|循环|重复/);
  }
  const local = snapshot([group('a', 'Tools')], { repo: ['missing'] });
  const id = JSON.stringify(['star-member', 'github-id:42', 'repo']);
  assert.throws(() => applyGitHubChange(local, cloud, id), /关联分组/);
});

test('membership and order submissions do not carry unrelated group edits', () => {
  const local = changed(), cloud = base();
  const membership = applyGitHubChange(local, cloud, JSON.stringify(['star-member', 'github-id:42', 'demo/repo'])).settings;
  assert.deepEqual(membership.ghLocalStarGroupsV1[account].groups, cloud.ghLocalStarGroupsV1[account].groups);
  assert.deepEqual(membership.ghLocalStarGroupsV1[account].memberships['demo/repo'], ['b']);
  local.ghLocalStarGroupsV1[account].groups.reverse();
  const reordered = applyGitHubChange(local, cloud, JSON.stringify(['star-order', 'github-id:42'])).settings;
  assert.deepEqual(reordered.ghLocalStarGroupsV1[account].groups.map(g => g.name), ['Cloud folder', 'Tools']);
});

test('personal grouping, remarks and webhook are patched without unrelated fields', () => {
  const local = { gh_my_repo_groups_v2: ['One', 'Two'], gh_my_repo_groups_map_v2: { repo: ['Two'] }, ghRepoRemarksV1: { repo: 'new', other: 'local-pending' }, ghArchifyWebhookUrl: 'https://example.test/local' };
  const cloud = { gh_my_repo_groups_v2: ['One'], gh_my_repo_groups_map_v2: { repo: ['One'] }, ghRepoRemarksV1: { repo: 'old', other: 'cloud-keep' }, ghArchifyWebhookUrl: 'https://example.test/cloud' };
  assert.throws(() => applyGitHubChange(local, cloud, JSON.stringify(['my-member', 'repo'])), /先提交分组/);
  const added = applyGitHubChange(local, cloud, JSON.stringify(['my-group', 'Two'])).settings;
  assert.deepEqual(added.gh_my_repo_groups_v2, ['One', 'Two']);
  assert.deepEqual(added.gh_my_repo_groups_map_v2, cloud.gh_my_repo_groups_map_v2);
  const assigned = applyGitHubChange(local, added, JSON.stringify(['my-member', 'repo'])).settings;
  assert.deepEqual(assigned.gh_my_repo_groups_map_v2.repo, ['Two']);
  const remarked = applyGitHubChange(local, cloud, JSON.stringify(['ghRepoRemarksV1', 'repo'])).settings;
  assert.equal(remarked.ghRepoRemarksV1.other, 'cloud-keep');
  assert.equal(remarked.ghRepoRemarksV1.repo, 'new');
  const webhook = applyGitHubChange(local, cloud, 'webhook').settings;
  assert.equal(webhook.ghArchifyWebhookUrl, local.ghArchifyWebhookUrl);
  assert.deepEqual(webhook.ghRepoRemarksV1, cloud.ghRepoRemarksV1);
});

test('saved order resolves colon-containing account IDs and refuses missing cloud folders', () => {
  const key = 'ghFolderRepoOrderV1:github-id:42:a';
  const local = { ...base(), ghFolderRepoOrderV1: { [key]: ['demo/two', 'demo/one'] } };
  const cloud = { ...base(), ghFolderRepoOrderV1: { [key]: ['demo/one', 'demo/two'] } };
  const row = buildGitHubSyncPreview(local, cloud).rows.find(row => row.category === 'order');
  assert.match(row.title, /组内仓库排列.*Tools/);
  assert.doesNotMatch(row.title, /账号 #/);
  assert.deepEqual(applyGitHubChange(local, cloud, row.id).settings.ghFolderRepoOrderV1[key], ['demo/two', 'demo/one']);
  cloud.ghLocalStarGroupsV1[account].groups = [];
  assert.throws(() => applyGitHubChange(local, cloud, row.id), /缺少对应分组/);
});

test('a first account group can be added without uploading the other local groups', async () => {
  const f = await fixture();
  delete f.state.manifest.shards.github;
  f.request.expectedRemote = {};
  const result = await submitWebDavGitHubChange(config, f.request, f.deps);
  assert.equal(result.ok, true, result.error);
  const next = await cloudSettings(f);
  assert.equal(next.ghLocalStarGroupsV1[account].groups.length, 1);
  assert.equal(next.ghLocalStarGroupsV1[account].groups[0].id, 'a');
  assert.deepEqual(next.ghLocalStarGroupsV1[account].memberships, {});
});

test('lost manifest response is reported as uncertain and stale retries cannot overwrite it', async () => {
  const f = await fixture();
  const put = f.deps.putRawJson;
  f.deps.putRawJson = async (...args) => {
    const response = await put(...args);
    if (args[0] === url) throw new Error('fixture response lost');
    return response;
  };
  const result = await submitWebDavGitHubChange(config, f.request, f.deps);
  assert.equal(result.ok, false);
  assert.match(result.error, /结果尚未确认/);
  assert.equal((await cloudSettings(f)).ghLocalStarGroupsV1[account].groups[0].name, 'Renamed');
  const count = f.state.puts.length;
  assert.equal((await submitWebDavGitHubChange(config, f.request, f.deps)).ok, false);
  assert.equal(f.state.puts.length, count);
});

test('unknown cloud settings and unsafe shard paths block all writes', async () => {
  const newer = await fixture();
  const file = 'https://dav.example.test/sync/old-github.json';
  const payload = JSON.parse(newer.state.files.get(file));
  payload.settings.futureGithubField = { keep: true };
  newer.state.files.set(file, JSON.stringify(payload));
  assert.equal((await submitWebDavGitHubChange(config, newer.request, newer.deps)).ok, false);
  assert.equal(newer.state.puts.length, 0);
  const unsafe = await fixture(); unsafe.state.manifest.shards.github.filename = '../outside.json';
  assert.equal((await submitWebDavGitHubChange(config, unsafe.request, unsafe.deps)).ok, false);
  assert.equal(unsafe.state.reads.length, 0);
  assert.equal(unsafe.state.puts.length, 0);
});

test('service facade refuses missing or occupied sync locks without starting requests', async t => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  t.after(() => { if (before) Object.defineProperty(globalThis, 'navigator', before); else delete globalThis.navigator; });
  const { webDavService } = await loadTsModule('src/services/webdav.service.ts');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
  const f = await fixture();
  assert.match((await webDavService.submitGitHubChange(config, f.request)).error, /缺少同步锁/);
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: { async request(name, options, callback) {
    assert.equal(name, 'tab-project:webdav-auto-sync');
    assert.equal(options.ifAvailable, true);
    return callback(null);
  } } } });
  assert.match((await webDavService.submitGitHubChange(config, f.request)).error, /正在进行/);
});

test('cloud-only deletions and unsupported preferences cannot be disguised as uploads', () => {
  const cloud = base(), local = snapshot([group('a', 'Tools')]);
  const row = groupRow(local, cloud, 'b');
  assert.throws(() => applyGitHubChange(local, cloud, row.id), /不执行删除/);
  assert.throws(() => applyGitHubChange(local, cloud, 'forged'), /差异已变化/);
  local.ghLocalStarGroupsV1[account].defaultFolderName = 'Local';
  const preferences = JSON.stringify(['star-preferences', 'github-id:42']);
  assert.throws(() => applyGitHubChange(local, cloud, preferences), /暂不支持/);
});
