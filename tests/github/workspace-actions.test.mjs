import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { bindGitHubWorkspaceActions, openRepositoryOnGitHub } = await loadTsModule('src/github/workspace-actions.ts');

function fixture() {
  const calls = [], actions = {}, details = [];
  const pending = Promise.resolve();
  const service = new Proxy({}, {
    get(_target, method) {
      return function (...args) {
        assert.equal(this, service, `Lost service receiver for ${method}`);
        calls.push([method, ...args]);
        return method === 'findRepository' ? undefined : pending;
      };
    }
  });
  const controllers = Object.fromEntries(['folders', 'hero', 'repositories', 'batch'].map(name => [name, {
    setActions(value) { actions[name] = value; }
  }]));
  controllers.detail = { open: (...args) => details.push(args) };
  const events = new EventTarget();
  bindGitHubWorkspaceActions(service, controllers, events);
  return { calls, actions, details, events, pending };
}

test('workspace adapter binds existing controls without loading, writing or losing arguments', async () => {
  const f = fixture();
  assert.deepEqual(f.calls, []);
  const drag = { synthetic: true };
  const cases = [
    ['folders', 'select', ['tools'], 'selectFolder'],
    ['folders', 'delete', ['tools'], 'deleteFolder'],
    ['folders', 'dropRepository', ['fixture/repo', 'tools'], 'dropRepositoryIntoFolder'],
    ['hero', 'createFolder', [], 'promptCreateFolder'],
    ['hero', 'refresh', [], 'refreshRepositories'],
    ['hero', 'analyzeAll', [], 'analyzeAllWithAi'],
    ['hero', 'toggleBatch', [], 'toggleBatchMode'],
    ['repositories', 'toggleSelection', ['fixture/repo'], 'toggleSelectRepo'],
    ['repositories', 'setSelection', ['fixture/repo', false], 'setRepoSelection'],
    ['repositories', 'resetSearch', [], 'resetLocalSearch'],
    ['repositories', 'changePage', [3], 'changePage'],
    ['repositories', 'startDrag', ['fixture/repo', drag], 'startRepositoryDrag'],
    ['batch', 'toggleSelectAll', [], 'toggleSelectAllCurrentView'],
    ['batch', 'toggleUsed', [], 'batchToggleUsed'],
    ['batch', 'analyzeAi', [], 'batchAnalyzeWithAi'],
    ['batch', 'unstar', [], 'batchUnstar']
  ];
  for (const [group, action, args, method] of cases) {
    assert.equal(f.actions[group][action](...args), f.pending);
    assert.deepEqual(f.calls.at(-1), [method, ...args]);
  }
  f.actions.repositories.removeUsed('fixture/repo');
  assert.equal(f.calls.length, cases.length);
});

test('detail uses the current repository snapshot and keeps the missing-repository fallback', () => {
  const f = fixture();
  f.actions.repositories.openDetail('fixture/missing');
  assert.deepEqual(f.details, [['fixture/missing']]);
  const repo = { full_name: 'Fixture/Repo' };
  let current = repo;
  const actions = {};
  bindGitHubWorkspaceActions({ findRepository: () => current }, {
    folders: { setActions() {} }, hero: { setActions() {} }, batch: { setActions() {} },
    repositories: { setActions(value) { Object.assign(actions, value); } },
    detail: { open: (...args) => f.details.push(args) }
  }, new EventTarget());
  actions.openDetail('fixture/repo');
  assert.deepEqual(f.details.at(-1), ['Fixture/Repo', undefined, repo]);
  current = undefined;
  actions.openDetail('fixture/changed');
  assert.deepEqual(f.details.at(-1), ['fixture/changed']);
});

test('sync restoration reloads groups only for the existing relevant fields', () => {
  const f = fixture();
  const emit = (type, detail) => f.events.dispatchEvent(Object.assign(new Event(type), { detail }));
  for (const detail of [undefined, null, 'text', {}, { unrelated: true }, { ghUser: '' }]) emit('logicweaver:sync-restored', detail);
  emit('other-event', { ghUser: 'fixture' });
  assert.deepEqual(f.calls, []);
  emit('logicweaver:sync-restored', { ghUser: 'fixture' });
  emit('logicweaver:sync-restored', { ghLocalStarGroupsV1: {} });
  assert.deepEqual(f.calls, [['loadLists'], ['loadLists']]);
});

test('browser fallback stays on GitHub with encoded path components and isolated opener', () => {
  const calls = [];
  assert.equal(openRepositoryOnGitHub('fixture/repo #?name', { open: (...args) => calls.push(args) }), true);
  assert.deepEqual(calls, [['https://github.com/fixture/repo%20%23%3Fname', '_blank', 'noopener,noreferrer']]);
  assert.equal(openRepositoryOnGitHub('fixture/repo'), false, 'Node has no browser; do not open anything');
});
