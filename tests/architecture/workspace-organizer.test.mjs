import test from 'node:test';
import assert from 'node:assert/strict';
import { imports, resolveLocal, source } from '../../tools/toolbox/source.mjs';
import { fileURLToPath } from 'node:url';
import { loadTsModule } from '../helpers/load-ts.mjs';

const org = await loadTsModule('src/agents/workspace-organizer.ts');
const contract = await loadTsModule('src/agents/employee-contract.ts');

function fixture(t) {
  const old = globalThis.chrome;
  const locks = globalThis.navigator?.locks;
  if (globalThis.navigator && !locks) Object.defineProperty(globalThis.navigator, 'locks', {
    value: { request: async (_name, fn) => fn() }, configurable: true
  });
  const store = {
    [contract.DIGITAL_EMPLOYEES_KEY]: [contract.createDefaultOrganizerEmployee()],
    [contract.DIGITAL_EMPLOYEE_ORGANIZER_SEEDED_KEY]: true,
  };
  let sequence = 10, writes = 0, listener;
  const tree = [{ id: '0', title: '', children: [
    { id: '1', parentId: '0', title: '书签栏', children: [
      { id: 'b1', parentId: '1', index: 0, title: 'Vite', url: 'https://vite.dev/docs?token=secret#private' },
    ] },
    { id: '2', parentId: '0', title: '其他书签', children: [] },
  ] }];
  const all = () => { const walk = nodes => nodes.flatMap(n => [n, ...walk(n.children || [])]); return walk(tree); };
  const get = (input, cb) => {
    const names = Array.isArray(input) ? input : [input];
    const data = Object.fromEntries(names.map(k => [k, structuredClone(store[k])]));
    cb?.(data); return Promise.resolve(data);
  };
  let failWrite = false, uncertainCreate = false;
  globalThis.chrome = {
    runtime: { id: 'fixture', getURL: p => `chrome-extension://fixture/${p}`, onMessage: { addListener: fn => { listener = fn; } } },
    storage: { local: { get, set: (values, cb) => {
      if (failWrite) {
        if (cb) { chrome.runtime.lastError = { message: 'fixture failure' }; cb(); delete chrome.runtime.lastError; return; }
        return Promise.reject(new Error('fixture failure'));
      }
      writes++; Object.assign(store, structuredClone(values));
      cb?.();
      return Promise.resolve();
    } } },
    alarms: { create: async () => {}, clear: async () => {}, onAlarm: { addListener() {} } },
    bookmarks: {
      getTree: cb => cb(structuredClone(tree)),
      getChildren: (id, cb) => cb(structuredClone(all().find(n => n.id === id)?.children || [])),
      create: (params, cb) => {
        writes++; const parent = all().find(n => n.id === params.parentId);
        const node = { id: String(++sequence), parentId: parent.id, title: params.title, children: [] };
        parent.children.push(node);
        if (uncertainCreate) {
          chrome.runtime.lastError = { message: 'accepted but unconfirmed fixture write' }; cb(undefined); delete chrome.runtime.lastError;
          return;
        }
        cb(structuredClone(node));
      },
      move: (id, params, cb) => {
        writes++; const node = all().find(n => n.id === id), parent = all().find(n => n.id === node.parentId), target = all().find(n => n.id === params.parentId);
        parent.children.splice(parent.children.findIndex(n => n.id === id), 1);
        node.parentId = target.id; node.index = params.index ?? target.children.length;
        target.children.splice(node.index, 0, node); cb(structuredClone(node));
      },
      update: (id, params, cb) => {
        writes++; const node = all().find(n => n.id === id);
        Object.assign(node, params); cb(structuredClone(node));
      },
      remove: (id, cb) => {
        writes++; const node = all().find(n => n.id === id), parent = all().find(n => n.id === node.parentId);
        assert.ok(!node.children?.length, 'only empty directories may be removed');
        parent.children.splice(parent.children.findIndex(n => n.id === id), 1); cb();
      },
    },
  };
  t.after(() => {
    globalThis.chrome = old;
    if (globalThis.navigator && !locks) delete globalThis.navigator.locks;
  });
  return { store, tree, all, get writes() { return writes; }, set failWrite(v) { failWrite = v; }, set uncertainCreate(v) { uncertainCreate = v; },
    snapshot: () => org.buildSnapshotFromBookmarks(tree),
    request: (action, args) => new Promise(resolve => listener({ type: `employee:${action}`, ...args }, { id: 'fixture', url: 'chrome-extension://fixture/newtab.html' }, resolve)),
  };
}

const parse = (f, steps) => org.parseOrganizerPlanResponse(JSON.stringify({ summary: 'fixture', steps }), f.snapshot()).steps;
const bmFolder = (name = '开发', parentBookmarkId = '1') => ({ type: 'create_bookmark_folder', params: { folderName: name, parentBookmarkId } });
const bmMove = (bookmarkId = 'b1', targetFolder = '开发') => ({ type: 'move_bookmark', params: { bookmarkId, targetFolder } });
async function approve(step, steps, snapshot) {
  const res = await org.applyOrganizerPlanStep(step, { steps, snapshot });
  Object.assign(step, { status: 'applied', undo: res.undo, result: res.result });
  return res;
}

test('proposal generation and preview perform zero business writes', t => {
  const f = fixture(t), baseline = structuredClone(f.tree);
  const steps = parse(f, [bmFolder(), bmMove()]);
  const preview = org.computeOrganizerPreview(f.snapshot(), steps);
  const dev = preview.bookmarkFolders.find(folder => folder.title === '开发');
  assert.equal(dev?.badge, 'new');
  assert.equal(dev?.items.length, 1);
  assert.deepEqual(f.tree, baseline); assert.equal(f.writes, 0);
});

test('reject duplicate/reserved/unknown bookmark folder actions before any write', async t => {
  const f = fixture(t);
  assert.throws(() => parse(f, [bmFolder('__proto__')]), /无效/);
  assert.throws(() => parse(f, [bmFolder('重复'), bmFolder('重复')]), /重复/);
  assert.throws(() => parse(f, [{ type: 'create_partition', params: { partitionName: '工作' } }]), /不支持的动作/);
  const forged = { id: 's', order: 1, type: 'create_bookmark_folder', title: '', status: 'pending', params: { folderName: '目录', parentBookmarkId: 'missing' } };
  await assert.rejects(org.applyOrganizerPlanStep(forged), /不存在/);
  assert.equal(f.writes, 0);
});

test('execution rechecks duplicate names and parent cycles without overwriting', async t => {
  const f = fixture(t), steps = parse(f, [bmFolder()]);
  f.tree[0].children[0].children.push({ id: 'd1', parentId: '1', title: '开发', children: [] });
  await assert.rejects(org.applyOrganizerPlanStep(steps[0]), /已有同名书签目录/);
  assert.equal(f.writes, 0);

  const root = f.tree[0].children[0];
  root.children.push({ id: 'A', parentId: '1', title: 'A', children: [{ id: 'C', parentId: 'A', title: 'C', children: [] }] });
  const mergeCycle = parse(f, [{ type: 'merge_folders', params: { scope: 'bookmarks', sourceFolder: 'A', targetFolder: 'C' } }]);
  await assert.rejects(org.applyOrganizerPlanStep(mergeCycle[0]), /子文件夹/);
});

test('skipping an invalid edited proposal does not block unrelated valid steps', t => {
  const f = fixture(t), snapshot = f.snapshot();
  const steps = parse(f, [bmFolder(), bmFolder('独立目录', '2')]);
  steps[0].params.folderName = '__proto__'; steps[0].status = 'skipped';
  assert.doesNotThrow(() => org.bindOrganizerPlan(steps, snapshot));
  assert.match(steps[1].title, /独立目录/);
});

test('bookmark read failures are surfaced rather than treated as an empty library', async t => {
  const f = fixture(t);
  chrome.bookmarks.getTree = cb => { chrome.runtime.lastError = { message: 'fixture' }; cb(undefined); delete chrome.runtime.lastError; };
  await assert.rejects(org.readOrganizerWorkspaceSnapshot(), /书签操作失败/);
  assert.equal(f.writes, 0);
});

test('existing bookmark name ambiguity is rejected; new nested directories resolve returned IDs after renaming', async t => {
  const f = fixture(t);
  f.tree[0].children[0].children.push({ id: 'd1', parentId: '1', title: '重复', children: [] });
  f.tree[0].children[1].children.push({ id: 'd2', parentId: '2', title: '重复', children: [] });
  assert.throws(() => parse(f, [{ type: 'move_bookmark', params: { bookmarkId: 'b1', targetFolder: '重复' } }]), /重名/);
  const exact = parse(f, [{ type: 'move_bookmark', params: { bookmarkId: 'b1', targetFolder: 'd2' } }]);
  assert.equal(exact[0].params.targetFolder, 'd2');

  const snapshot = f.snapshot(), steps = parse(f, [
    { type: 'create_bookmark_folder', params: { parentBookmarkId: '1', folderName: '父目录' } },
    { type: 'create_bookmark_folder', params: { parentBookmarkId: '父目录', folderName: '子目录' } },
    { type: 'move_bookmark', params: { bookmarkId: 'b1', targetFolder: '子目录' } },
  ]);
  steps[0].params.folderName = '改名父目录'; steps[1].params.folderName = '改名子目录';
  org.bindOrganizerPlan(steps, snapshot);
  assert.match(steps[2].title, /改名子目录/);
  await assert.rejects(org.applyOrganizerPlanStep(steps[2], { steps, snapshot }), /前置/);
  for (const step of steps) await approve(step, steps, snapshot);
  const parentId = steps[0].result.bookmarkFolderId, childId = steps[1].result.bookmarkFolderId;
  assert.equal(f.all().find(n => n.id === childId).parentId, parentId);
  assert.equal(f.all().find(n => n.id === 'b1').parentId, childId);
});

test('previews isolate actual, whole-plan and focused-step states; skipped parents never hide links', t => {
  const f = fixture(t), snapshot = f.snapshot();
  const steps = parse(f, [bmFolder(), bmMove(), bmFolder('无关目录', '2')]);
  const actual = org.computeOrganizerPreview(snapshot, steps, undefined, 'actual');
  assert.equal(actual.bookmarkFolders.some(folder => folder.title === '开发'), false);
  const focus = org.computeOrganizerPreview(snapshot, steps, steps[1].id);
  assert.equal(focus.bookmarkFolders.some(folder => folder.title === '无关目录'), false);
  assert.equal(focus.bookmarkFolders.find(folder => folder.title === '开发')?.items.length, 1);
  steps[0].status = 'skipped';
  const blocked = org.computeOrganizerPreview(snapshot, steps);
  assert.equal(blocked.bookmarkFolders.find(folder => folder.id === '1')?.items.length, 1);
  assert.deepEqual(blocked.warnings, []);
});

test('bookmark undo restores source position and removes only confirmed empty new folders', async t => {
  const f = fixture(t), snapshot = f.snapshot(), steps = parse(f, [
    { type: 'create_bookmark_folder', params: { parentBookmarkId: '2', folderName: '归档' } },
    { type: 'move_bookmark', params: { bookmarkId: 'b1', targetFolder: '归档' } },
  ]);
  for (const step of steps) await approve(step, steps, snapshot);
  await assert.rejects(org.undoOrganizerPlanStep(steps[0]), /已有内容/);
  await org.undoOrganizerPlanStep(steps[1]);
  assert.equal(f.all().find(n => n.id === 'b1').parentId, '1');
  await org.undoOrganizerPlanStep(steps[0]);
  assert.equal(f.all().some(n => n.id === steps[0].result.bookmarkFolderId), false);
});

test('model input discloses sampling and does not include full URLs, query tokens or local addresses', t => {
  const f = fixture(t);
  f.all().find(n => n.id === 'b1').title = 'Vite https://vite.dev/private?hidden=title-secret';
  f.tree[0].children[0].children.push({ id: 'b-local', parentId: '1', title: '本地工具', url: 'http://192.168.1.20:8000/private?token=local-secret' });
  const snapshot = f.snapshot();
  for (let i = 0; i < 100; i++) snapshot.bookmarks.push({ id: `extra${i}`, title: '样本', url: 'https://example.org/a?private=1', parentId: '1', folderPath: '书签栏' });
  const prompt = org.buildOrganizerPlanPrompt(contract.createDefaultOrganizerEmployee(), snapshot);
  assert.ok(prompt.includes('限量样本')); assert.ok(prompt.includes('"bookmarks":80'));
  for (const value of ['token=secret', '#private', '/docs?', '192.168.1.20', 'local-secret', 'secret=1', 'title-secret']) assert.equal(prompt.includes(value), false, value);
  assert.ok(prompt.includes('https://vite.dev'));
});

test('write journaling is awaited before business writes; unknown-status steps cannot retry', async t => {
  const f = fixture(t), steps = parse(f, [bmFolder()]);
  await assert.rejects(org.applyOrganizerPlanStep(steps[0], { beforeWrite: async () => { assert.equal(f.writes, 0); throw new Error('journal failed'); } }), /journal failed/);
  assert.equal(f.writes, 0);
  steps[0].status = 'applying';
  await assert.rejects(org.applyOrganizerPlanStep(steps[0]), /暂不可执行/);
});

test('worker persists approvals and undo; legacy plans and uncertain writes are blocked', async t => {
  const f = fixture(t);
  const { build } = await import('esbuild');
  const bundle = await build({ entryPoints: [fileURLToPath(new URL('../../src/background/employee-worker.ts', import.meta.url))], bundle: true, format: 'esm', write: false, platform: 'node', target: 'node20', external: ['node:*'] });
  const worker = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
  worker.initEmployeeWorker();
  const employee = f.store[contract.DIGITAL_EMPLOYEES_KEY][0];
  assert.match((await worker.runPatrolCycle()).message, /没有到点需要巡检/);
  const enable = await f.request('toggle', { id: employee.id, enabled: true });
  assert.equal(enable.result.enabled, true);
  f.store[contract.DIGITAL_EMPLOYEES_KEY][0].nextEligibleAt = Date.now() - 1;
  const beforePatrol = f.snapshot();
  const autoCycle = await worker.runPatrolCycle();
  assert.equal(autoCycle.record?.kind, 'organizer');
  assert.ok(autoCycle.record.planSteps.length > 0);
  assert.ok(autoCycle.record.planSteps.every(step => step.status === 'pending'));
  assert.deepEqual({ ...f.snapshot(), capturedAt: 0 }, { ...beforePatrol, capturedAt: 0 });
  assert.equal((await f.request('toggle', { id: employee.id, enabled: false })).result.enabled, false);
  assert.match((await worker.runPatrolCycle()).message, /没有到点需要巡检/);

  const snapshot = f.snapshot(), steps = parse(f, [bmFolder(), bmMove()]);
  f.store[contract.EMPLOYEE_RUN_LOG_KEY] = [{ id: 'run1', employeeId: employee.id, bvid: 'org1', kind: 'organizer', organizerSnapshot: snapshot, planSteps: steps }];
  let reply = await f.request('skip-plan-step', { runId: 'run1', stepId: steps[1].id });
  assert.equal(reply.ok, true);
  assert.equal(reply.result.step.status, 'skipped');
  assert.equal(f.store[contract.DIGITAL_EMPLOYEES_KEY][0].ownerFeedback.length, 0);
  reply = await f.request('apply-plan-step', { runId: 'run1', stepId: steps[1].id });
  assert.equal(reply.ok, false); assert.match(reply.error, /暂不可执行/);
  reply = await f.request('apply-plan-step', { runId: 'run1', stepId: steps[0].id, patch: { folderName: '改名开发' } });
  assert.equal(reply.ok, true);
  assert.equal(reply.result.step.status, 'applied'); assert.ok(reply.result.step.undo);
  assert.ok(f.all().some(n => n.title === '改名开发'));
  reply = await f.request('undo-plan-step', { runId: 'run1', stepId: steps[0].id });
  assert.equal(reply.ok, true); assert.equal(reply.result.step.status, 'undone');
  assert.equal(f.all().some(n => n.title === '改名开发'), false);
  f.store[contract.EMPLOYEE_RUN_LOG_KEY][0].planSteps[0].status = 'applying';
  reply = await f.request('apply-plan-step', { runId: 'run1', stepId: steps[1].id });
  assert.equal(reply.ok, false); assert.match(reply.error, /暂不可继续执行/);

  const legacy = structuredClone(steps); delete legacy[0].dependsOn;
  f.store[contract.EMPLOYEE_RUN_LOG_KEY] = [{ id: 'legacy', employeeId: employee.id, bvid: 'org-old', kind: 'organizer', organizerSnapshot: snapshot, planSteps: legacy }];
  reply = await f.request('apply-plan-step', { runId: 'legacy', stepId: legacy[0].id });
  assert.equal(reply.ok, false); assert.match(reply.error, /旧版提案/);

  const failureSteps = parse(f, [bmFolder('结果未确认')]);
  f.store[contract.EMPLOYEE_RUN_LOG_KEY] = [{ id: 'uncertain', employeeId: employee.id, bvid: 'org-uncertain', kind: 'organizer', organizerSnapshot: f.snapshot(), planSteps: failureSteps }];
  f.uncertainCreate = true;
  reply = await f.request('apply-plan-step', { runId: 'uncertain', stepId: failureSteps[0].id });
  assert.equal(reply.ok, false);
  assert.ok(f.all().some(n => n.title === '结果未确认')); // Failure is NOT proof that no write happened.
  assert.equal(f.store[contract.EMPLOYEE_RUN_LOG_KEY][0].planSteps[0].status, 'applying');
  const writes = f.writes;
  reply = await f.request('apply-plan-step', { runId: 'uncertain', stepId: failureSteps[0].id });
  assert.equal(reply.ok, false); assert.match(reply.error, /暂不可继续执行/); assert.equal(f.writes, writes);
});

test('bookmark folder edits keep children and URLs, and rename works for folders and links', async t => {
  const f = fixture(t);
  const root = f.tree[0].children[0];
  root.children.push({ id: 'A', parentId: '1', title: 'A', children: [root.children.shift(), { id: 'C', parentId: 'A', title: 'C', children: [] }] },
    { id: 'B', parentId: '1', title: 'B', children: [] });
  f.all().find(n => n.id === 'b1').parentId = 'A';
  const snap = f.snapshot();
  const steps = parse(f, [
    { type: 'rename_folder', params: { scope: 'bookmarks', sourceFolder: 'A', newName: '资料' } },
    { type: 'rename_link', params: { scope: 'bookmarks', bookmarkId: 'b1', newName: '参考资料' } },
    { type: 'merge_folders', params: { scope: 'bookmarks', sourceFolder: 'A', targetFolder: 'B' } },
  ]);
  const preview = org.computeOrganizerPreview(snap, steps);
  assert.equal(preview.bookmarkFolders.find(folder => folder.id === 'B').items[0].title, '参考资料');
  assert.equal(preview.bookmarkFolders.find(folder => folder.id === 'C').parentId, 'B');
  assert.equal(f.writes, 0);
  for (const step of steps) await approve(step, steps, snap);
  assert.equal(f.all().find(n => n.id === 'b1').parentId, 'B');
  const remove = parse(f, [{ type: 'remove_folder', params: { scope: 'bookmarks', sourceFolder: 'B' } }]);
  await approve(remove[0], remove, f.snapshot());
  assert.equal(f.all().find(n => n.id === 'B'), undefined);
  assert.equal(f.all().find(n => n.id === 'C').parentId, '1');
  assert.equal(f.all().find(n => n.id === 'b1').parentId, '1');
  assert.equal(f.all().find(n => n.id === 'b1').url, snap.bookmarks[0].url);
  await org.undoOrganizerPlanStep(steps[1]);
  assert.equal(f.all().find(n => n.id === 'b1').title, 'Vite');
});

import { readModuleBundle, readModuleFiles } from '../helpers/scan-source.mjs';

test('approval window retains explicit batch confirmation, AI cursor, per-step isolation, and SDK modeless dragging', async () => {
  const agentFiles = await readModuleFiles('src/agents', ['.vue', '.ts', '.css']);
  const organizerBundle = agentFiles
    .filter((f) => f.path.includes('OrganizerPeek'))
    .map((f) => f.content)
    .join('\n');
  assert.match(organizerBundle, /全部生效/); assert.match(organizerBundle, /确认全部生效/);
  assert.match(organizerBundle, /aria-modal="false"/); assert.match(organizerBundle, /useWindowDraggable/);
  assert.match(organizerBundle, /class="peek-cursor"/); assert.match(organizerBundle, /previewMode === 'step'/);
  assert.match(organizerBundle, /跟随单步/); assert.match(organizerBundle, /当前真实/);
  assert.match(organizerBundle, /stageStepsForPreview/); assert.match(organizerBundle, /visiblePendingStepIds/);
  assert.doesNotMatch(organizerBundle, /class="org-overlay"|backdrop-filter|class="org-disclosure"|dataConsent/);
});

test('organizer execution never imports its own facade at runtime', () => {
  const file = 'src/agents/organizer-execution.ts';
  const runtime = imports(source(file).ast, { dynamic: true }).filter(edge => !edge.typeOnly);
  assert.ok(!runtime.some(edge => resolveLocal(file, edge.spec) === 'src/agents/workspace-organizer.ts'));
});

test('organizer facade preserves URL, name and prerequisite guards', () => {
  // Reject credential-bearing and non-HTTP(S) URLs; do not truncate valid long URLs.
  assert.equal(org.cleanHttpUrl('https://user:pass@example.com/path'), '');
  assert.equal(org.cleanHttpUrl('https://user@example.com/path'), '');
  assert.equal(org.cleanHttpUrl('javascript:alert(1)'), '');
  assert.equal(org.cleanHttpUrl('file:///etc/passwd'), '');
  const longUrl = `https://example.com/${'a'.repeat(340)}`;
  assert.equal(org.cleanHttpUrl(longUrl), longUrl);

  // Reject prototype-pollution keys, empty strings, and over-limit names.
  for (const bad of ['__proto__', 'constructor', 'prototype', '', '   ', 'a'.repeat(81)]) {
    assert.equal(org.cleanOrganizerName(bad), '');
  }
  assert.equal(org.cleanOrganizerName('  研发   资料  ', 10), '研发 资料');

  // Enforce prerequisite status checks when resolving refs and dependsOn.
  const creator = { id: 's1', order: 1, type: 'create_bookmark_folder', title: '', reason: '', status: 'pending', params: { parentBookmarkId: '1', folderName: '新目录' } };
  const dependent = { id: 's2', order: 2, type: 'move_bookmark', title: '', reason: '', status: 'pending', params: { bookmarkId: 'b1' }, refs: { bookmarkTarget: 's1' }, dependsOn: ['s1'] };
  assert.equal(org.resolveOrganizerParams(dependent, [creator, dependent], false).targetFolder, 'new:s1');
  assert.throws(() => org.resolveOrganizerParams(dependent, [creator, dependent], true), /前置步骤尚未生效/);
  for (const blocked of ['skipped', 'undone']) {
    assert.throws(() => org.resolveOrganizerParams(dependent, [{ ...creator, status: blocked }, dependent], false), /前置步骤尚未生效/);
  }
  assert.throws(() => org.resolveOrganizerParams(dependent, [{ ...creator, status: 'applied' }, dependent], true), /找不到新建的书签目录/);
  const waitOnly = { id: 's3', order: 3, type: 'rename_link', title: '', reason: '', status: 'pending', params: { bookmarkId: 'b1', newName: '新名' }, dependsOn: ['s1'] };
  assert.throws(() => org.resolveOrganizerParams(waitOnly, [creator, waitOnly], true), /请先执行 #1/);
});
