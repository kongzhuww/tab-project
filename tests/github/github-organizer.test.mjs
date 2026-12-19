import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const contract = await loadTsModule('src/agents/employee-contract.ts');
const ghOrg = await loadTsModule('src/agents/github-organizer.ts');

function createMockSnapshot() {
  return {
    capturedAt: 1700000000000,
    owner: 'kongzhuww',
    sections: ['未分组', '默认', '具身智能'],
    activeSection: '默认',
    folders: [
      { id: 'local:ai', name: 'AI', section: '默认', pinned: false, count: 1 },
      { id: 'local:tools', name: '工具', section: '默认', pinned: false, count: 1 },
    ],
    repos: [
      {
        fullName: 'obra/superpowers',
        description: 'An agentic skills framework for AI coding agents',
        language: 'Shell',
        topics: ['ai-agent', 'skills'],
        stars: 10000,
        folders: [],
      },
      {
        fullName: 'TheRobotStudio/SO-ARM100',
        description: 'Standard Open Arm 100 robotics',
        language: 'Python',
        topics: ['robotics'],
        stars: 8000,
        folders: [],
      },
      {
        fullName: 'Ray-lea/Argus',
        description: 'Modern Windows task manager',
        language: 'Rust',
        topics: ['windows'],
        stars: 9000,
        folders: ['工具'],
      },
      {
        fullName: 'QuantumNous/new-api',
        description: 'Open-source LLM gateway',
        language: 'Go',
        topics: ['llm'],
        stars: 50000,
        folders: ['AI'],
      },
    ],
  };
}

test('github-organizer contract preset normalizes and exports cleanly without Jev', () => {
  const emp = contract.createDefaultGitHubOrganizerEmployee(1700000000000);
  assert.equal(emp.source.kind, 'github-organizer');
  assert.equal(emp.runtime.jevEndpoint, '');
  assert.deepEqual(emp.skills, ['github.stars.read', 'github.folders.plan']);

  const normalized = contract.normalizeEmployee(emp);
  assert.equal(normalized.source.kind, 'github-organizer');
  assert.equal(normalized.source.folderTitle, 'GitHub Star 本地分组');

  const pkg = contract.exportEmployeeBlueprint(normalized);
  assert.equal(pkg.blueprint.source.kind, 'github-organizer');
  assert.equal(pkg.blueprint.runtime.jevEndpoint, '');
});

test('parseGitHubOrganizerPlanResponse validates steps, links dependsOn, and rejects invalid entries', () => {
  const snapshot = createMockSnapshot();
  const llmOut = JSON.stringify({
    summary: '新建具身智能文件夹并归类两个未分组仓库',
    steps: [
      { type: 'create_folder', params: { folderName: '未分组', section: '默认' }, reason: '保留名应被过滤' },
      { type: 'create_folder', params: { folderName: 'AI', section: '默认' }, reason: '重名应被过滤' },
      { type: 'create_folder', params: { folderName: '具身智能/机械臂', section: '具身智能' }, reason: '机器人硬件分类' },
      { type: 'assign_repo', params: { repoFullName: 'TheRobotStudio/SO-ARM100', targetFolder: '具身智能/机械臂' }, reason: '机械臂开源项目' },
      { type: 'assign_repo', params: { repoFullName: 'obra/superpowers', targetFolder: 'AI' }, reason: 'AI Agent 框架' },
      { type: 'assign_repo', params: { repoFullName: 'fake/not-starred', targetFolder: 'AI' }, reason: '幻觉仓库应被过滤' },
    ],
  });

  const parsed = ghOrg.parseGitHubOrganizerPlanResponse(llmOut, snapshot);
  assert.equal(parsed.steps.length, 3);
  assert.equal(parsed.steps[0].type, 'create_folder');
  assert.equal(parsed.steps[0].params.folderName, '具身智能/机械臂');
  assert.equal(parsed.steps[0].params.section, '具身智能');

  assert.equal(parsed.steps[1].type, 'assign_repo');
  assert.equal(parsed.steps[1].params.repoFullName, 'TheRobotStudio/SO-ARM100');
  assert.deepEqual(parsed.steps[1].dependsOn, [parsed.steps[0].id]);

  assert.equal(parsed.steps[2].type, 'assign_repo');
  assert.equal(parsed.steps[2].params.repoFullName, 'obra/superpowers');
  assert.deepEqual(parsed.steps[2].dependsOn, []);

  const actualPreview = ghOrg.computeGitHubOrganizerPreview(snapshot, parsed.steps, 'actual');
  assert.equal(actualPreview.uncategorizedCount, 2);
  assert.equal(actualPreview.folders.length, 2);

  const proposalPreview = ghOrg.computeGitHubOrganizerPreview(snapshot, parsed.steps, 'proposal');
  assert.equal(proposalPreview.uncategorizedCount, 0);
  assert.equal(proposalPreview.folders.length, 3);
  assert.equal(proposalPreview.reposByFolder.get('具身智能/机械臂')?.length, 1);
  assert.equal(proposalPreview.reposByFolder.get('AI')?.length, 2);
});

test('applyGitHubOrganizerStep and undoGitHubOrganizerStep roundtrip cleanly on local star groups', async () => {
  const store = {
    'ghLocalStarGroupsV1:kongzhuww': {
      version: 1,
      owner: 'kongzhuww',
      groups: [{ id: 'local:ai', name: 'AI', pinned: false, section: '默认' }],
      memberships: {},
      sections: ['未分组', '默认', '具身智能'],
      activeSection: '默认',
    },
  };

  const prevChrome = globalThis.chrome;
  const prevNavigator = globalThis.navigator;
  globalThis.chrome = {
    storage: {
      local: {
        get: async keys => {
          if (typeof keys === 'string') return { [keys]: store[keys] };
          if (Array.isArray(keys)) {
            const out = {};
            for (const k of keys) out[k] = store[k];
            return out;
          }
          return { ...store };
        },
        set: async items => {
          Object.assign(store, JSON.parse(JSON.stringify(items)));
        },
      },
    },
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      locks: {
        request: async (_name, _opts, fn) => fn(),
      },
    },
  });

  try {
    const createStep = {
      id: 'gh-step-1',
      order: 1,
      type: 'create_folder',
      title: '新建文件夹「机械臂」',
      status: 'pending',
      dependsOn: [],
      params: { folderName: '机械臂', section: '具身智能' },
    };
    const createRes = await ghOrg.applyGitHubOrganizerStep(createStep, 'kongzhuww');
    createStep.undo = createRes.undo;
    assert.equal(store['ghLocalStarGroupsV1:kongzhuww'].groups.some(g => g.name === '机械臂'), true);

    const assignStep = {
      id: 'gh-step-2',
      order: 2,
      type: 'assign_repo',
      title: '归类 TheRobotStudio/SO-ARM100 → 「机械臂」',
      status: 'pending',
      dependsOn: ['gh-step-1'],
      params: { repoFullName: 'TheRobotStudio/SO-ARM100', targetFolder: '机械臂' },
    };
    const assignRes = await ghOrg.applyGitHubOrganizerStep(assignStep, 'kongzhuww');
    assignStep.undo = assignRes.undo;
    const assignedIds = store['ghLocalStarGroupsV1:kongzhuww'].memberships['therobotstudio/so-arm100'];
    assert.equal(assignedIds.length, 1);

    await ghOrg.undoGitHubOrganizerStep(assignStep);
    assert.equal(store['ghLocalStarGroupsV1:kongzhuww'].memberships['therobotstudio/so-arm100'], undefined);

    await ghOrg.undoGitHubOrganizerStep(createStep);
    assert.equal(store['ghLocalStarGroupsV1:kongzhuww'].groups.some(g => g.name === '机械臂'), false);
  } finally {
    globalThis.chrome = prevChrome;
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: prevNavigator });
  }
});

test('readGitHubOrganizerSnapshot resolves github-id cacheKey even when ghUser is a plain username', async () => {
  const store = {
    ghUser: 'kongzhuww',
    'ghStarRepoPoolV1:github-id:998877': {
      owner: 'github-id:998877',
      repos: [
        { full_name: 'obra/superpowers', description: 'Agentic skills', language: 'Shell', topics: ['ai'], stargazers_count: 100 },
      ],
    },
    'ghLocalStarGroupsV1:github-id:998877': {
      version: 1,
      owner: 'github-id:998877',
      groups: [{ id: 'local:ai', name: 'AI', pinned: false, section: '默认' }],
      memberships: {},
      sections: ['未分组', '默认'],
      activeSection: '默认',
    },
  };
  const prevChrome = globalThis.chrome;
  globalThis.chrome = {
    storage: {
      local: {
        get: async keys => {
          if (keys === null) return { ...store };
          if (typeof keys === 'string') return { [keys]: store[keys] };
          return { ...store };
        },
      },
    },
  };
  try {
    const snap = await ghOrg.readGitHubOrganizerSnapshot();
    assert.equal(snap.owner, 'github-id:998877');
    assert.equal(snap.repos.length, 1);
    assert.equal(snap.repos[0].fullName, 'obra/superpowers');
    assert.equal(snap.folders.length, 1);
  } finally {
    globalThis.chrome = prevChrome;
  }
});
