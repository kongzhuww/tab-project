import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const contract = await loadTsModule('src/agents/employee-contract.ts');
const decision = await loadTsModule('src/agents/decision-engine.ts');
const tools = await loadTsModule('src/agents/employee-tools.ts');
const client = await loadTsModule('src/agents/employee-client.ts');

test('employee export strips private folder IDs, owner feedback, and enables safe import', () => {
  const emp = contract.createDefaultBiliEmployee(1000);
  emp.enabled = true;
  emp.source = { kind: 'bili-fav', folderId: '987654321', folderTitle: '我的私人收藏' };
  emp.runtime.jevEndpoint = 'http://127.0.0.1:8787/decide';
  emp.ownerFeedback = [{ id: 'f1', title: '私人视频', verdict: 'keep', category: 'AI 与 Agent', createdAt: 1000 }];

  const pkg = contract.exportEmployeeBlueprint(emp);
  assert.equal(pkg.format, contract.EMPLOYEE_SHARE_FORMAT);
  assert.equal(pkg.blueprint.source.folderId, '');
  assert.equal(pkg.blueprint.runtime.jevEndpoint, '');
  assert.equal(pkg.blueprint.ownerFeedback, undefined);

  const imported = contract.parseEmployeeImport(JSON.stringify(pkg), 2000);
  assert.equal(imported.enabled, false);
  assert.equal(imported.source.kind, 'bili-toview');
  assert.notEqual(imported.id, emp.id);
  assert.equal(imported.name, emp.name);
});

test('decision gate filters worth, threshold, and skip categories', () => {
  const emp = contract.createDefaultBiliEmployee(1000);
  emp.decisionGate.minScore = 0.7;

  assert.equal(
    decision.passesDecisionGate({ worth: true, score: 0.85, category: 'AI 与 Agent', reason: '干货密集', engine: 'deepseek' }, emp),
    true
  );
  assert.equal(
    decision.passesDecisionGate({ worth: true, score: 0.45, category: 'AI 与 Agent', reason: '略浅', engine: 'deepseek' }, emp),
    false
  );
  assert.equal(
    decision.passesDecisionGate({ worth: true, score: 0.9, category: '娱乐/低信息跳过', reason: '水视频', engine: 'deepseek' }, emp),
    false
  );
  assert.equal(
    decision.passesDecisionGate({ worth: false, score: 0.95, category: 'AI 与 Agent', reason: '跳过', engine: 'heuristic' }, emp),
    false
  );
});

test('employee backend client surfaces unavailable runtime clearly', async () => {
  await assert.rejects(
    client.callEmployeeBackend(null, 'list'),
    client.EmployeeBackendUnavailable
  );
  await assert.rejects(
    client.callEmployeeBackend({ sendMessage: async () => ({ ok: false, error: '权限不足' }) }, 'save'),
    /权限不足/
  );
});

test('workspace sidebar exposes 数字员工 navigation and panel', async () => {
  const sidebar = await readFile(new URL('../../src/ai-workspace/ConversationSidebar.vue', import.meta.url), 'utf8');
  const dialog = await readFile(new URL('../../src/ai-workspace/AiWorkspaceDialog.vue', import.meta.url), 'utf8');
  assert.match(sidebar, /emit\('navigate', 'agents'\)/);
  assert.match(sidebar, /<span>数字员工<\/span>/);
  assert.match(dialog, /<EmployeesPanel v-if="agentsOpened" v-show="workspaceSection === 'agents'"/);
});

test('autonomous employee tools enforce skill permissions and parse Pi tool/final turns', async () => {
  const emp = contract.createDefaultBiliEmployee(1000);
  emp.skills = ['bili.source', 'bili.info'];
  const enabled = tools.buildEnabledTools(emp.skills);
  assert.deepEqual(enabled.map(t => t.name), ['bili_get_video_info']);

  const denied = await tools.executeEmployeeTool(
    'bili_get_comments',
    { bvid: 'BV1GJ411x7h7' },
    emp,
    { defaultBvid: 'BV1GJ411x7h7', viewCache: new Map() }
  );
  assert.equal(denied.ok, false);
  assert.match(denied.error, /权限不足/);

  const callTurn = tools.parsePiToolTurn('```json\n{"type":"tool_call","tool":"bili_get_comments","args":{"bvid":"BV1GJ411x7h7"}}\n```');
  assert.deepEqual(callTurn, { type: 'tool_call', tool: 'bili_get_comments', args: { bvid: 'BV1GJ411x7h7' } });

  const finalOutcome = tools.parseAgentFinalOutcome(
    '{"worth":true,"score":0.91,"category":"AI 与 Agent","reason":"评论区课代表总结极佳","reportMarkdown":"## 总结\\n内容"}',
    emp
  );
  assert.equal(finalOutcome.worth, true);
  assert.equal(finalOutcome.score, 0.91);
  assert.equal(finalOutcome.category, 'AI 与 Agent');
  assert.match(finalOutcome.reportMarkdown, /## 总结/);
});

test('live peek modal exposes simulated targets for source, info, comments, subtitle, and library save', async () => {
  const modal = await readFile(new URL('../../src/agents/LivePeekModal.vue', import.meta.url), 'utf8');
  for (const target of ['folder', 'video-card', 'tab-info', 'info-desc', 'tab-comments', 'comments-list', 'tab-subtitle', 'subtitle-lines', 'decision-badge', 'library-save']) {
    assert.ok(modal.includes(`data-peek-target="${target}"`) || modal.includes(`'${target}'`), `Missing peek target ${target}`);
  }
});

test('preloaded Bilibili details are projected into live peek before the AI calls tools', async () => {
  const { peekVideoFromView } = await loadTsModule('src/agents/employee-peek-video.ts');
  const current = { bvid: 'BV1GJ411x7h7', title: '原始标题', author: 'UP', cover: '' };
  const result = peekVideoFromView(current, {
    desc: '真实简介', title: '视频标题', owner: { name: '作者' }, pic: 'http://example.com/a.jpg',
    pages: [{ page: 1, part: '正片', duration: 42 }], stat: { view: 10, like: 3 }
  });
  assert.equal(result.desc, '真实简介');
  assert.equal(result.descStatus, 'loaded');
  assert.equal(result.pages[0].durationSec, 42);
  assert.equal(result.cover, 'https://example.com/a.jpg');
  assert.equal(peekVideoFromView(current, { desc: '' }).descStatus, 'loaded');
  const worker = await readFile(new URL('../../src/background/employee-worker.ts', import.meta.url), 'utf8');
  assert.match(worker, /await emitPeek\(\{ activeVideo: peekVideoFromView\(peekState\.activeVideo!, view\) \}\)/);
  assert.match(worker, /descStatus: 'unavailable'/);
  const modal = await readFile(new URL('../../src/agents/LivePeekModal.vue', import.meta.url), 'utf8');
  assert.match(modal, /该视频暂无简介/);
  assert.match(modal, /暂时无法获取视频简介/);
});

test('decision gate retryOnSkip defaults to true and respects explicit opt-out', () => {
  const def = contract.createDefaultBiliEmployee(1000);
  assert.equal(def.decisionGate.retryOnSkip, true);

  const legacy = contract.normalizeEmployee({ name: '旧配置员工', decisionGate: { minScore: 0.7 } }, 1000);
  assert.equal(legacy.decisionGate.retryOnSkip, true);

  const disabled = contract.normalizeEmployee({ name: '单次员工', decisionGate: { retryOnSkip: false } }, 1000);
  assert.equal(disabled.decisionGate.retryOnSkip, false);
});

test('Pi tool loop reuses one sessionId across turns for a single video while isolating across videos', async () => {
  const emp = contract.createDefaultBiliEmployee(1000);
  emp.runtime.analyzer = 'native-pi';

  const sidA = tools.buildPiVideoSessionId(emp.id, 'BV1GJ411x7h7', 1000);
  const sidB = tools.buildPiVideoSessionId(emp.id, 'BV18j4i6HEvu', 1000);
  assert.notEqual(sidA, sidB);
  assert.ok(sidA.length <= 80 && /^[a-zA-Z0-9._-]+$/.test(sidA));

  const calls = [];
  const viewCache = new Map([
    ['BV1GJ411x7h7', {
      bvid: 'BV1GJ411x7h7',
      aid: 12345,
      cid: 67890,
      title: 'Test Video',
      owner: { name: 'Tester' },
      tname: 'Tech',
      duration: 120,
      desc: 'Test description body',
      stat: { view: 100, like: 10, coin: 5, favorite: 8, reply: 2 },
      pages: [{ page: 1, part: 'P1', duration: 120 }],
    }],
  ]);

  const outcome = await tools.runAutonomousEmployeeAnalysis(
    emp,
    { bvid: 'BV1GJ411x7h7', title: 'Test Video', author: 'Tester', durationSec: 120 },
    {
      defaultBvid: 'BV1GJ411x7h7',
      viewCache,
      runPiTurn: async opts => {
        calls.push({ sessionId: opts.sessionId, prompt: opts.prompt });
        if (calls.length === 1) {
          return {
            ok: true,
            text: '{"type":"tool_call","tool":"bili_get_video_info","args":{"bvid":"BV1GJ411x7h7"}}',
          };
        }
        return {
          ok: true,
          text: '{"type":"final","worth":true,"score":0.9,"category":"AI 与 Agent","reason":"结构清晰","reportMarkdown":"## 一句话结论\\n测试报告"}',
        };
      },
    }
  );

  assert.equal(calls.length, 2);
  assert.equal(calls[0].sessionId, calls[1].sessionId);
  assert.ok(calls[0].prompt.includes('系统指令：'));
  assert.ok(!calls[1].prompt.includes('系统指令：'), 'Turn 2 should send only incremental tool result');
  assert.ok(calls[1].prompt.includes('Test description body'));
  assert.equal(outcome.engine, 'pi');
  assert.equal(outcome.toolTrace.length, 1);
  assert.equal(outcome.toolTrace[0].tool, 'bili_get_video_info');
});

test('workspace organizer builds bookmark folder/move proposals in pending state and applies only clicked steps', async t => {
  const organizer = await loadTsModule('src/agents/workspace-organizer.ts');
  const orgEmp = contract.createDefaultOrganizerEmployee(1000);
  assert.equal(orgEmp.source.kind, 'workspace-organizer');
  assert.ok(orgEmp.skills.includes('bookmarks.read') && orgEmp.skills.includes('organizer.plan'));

  const beforeChrome = globalThis.chrome;
  t.after(() => {
    globalThis.chrome = beforeChrome;
  });

  const bookmarksTree = [
    {
      id: '0',
      children: [
        {
          id: '1',
          parentId: '0',
          title: '书签栏',
          children: [
            { id: 'bm-1', parentId: '1', title: 'Vite 官方文档', url: 'https://vite.dev/' },
            { id: 'bm-2', parentId: '1', title: 'GitHub', url: 'https://github.com/' },
          ],
        },
      ],
    },
  ];
  let createdBookmarkId = 100;
  const bookmarkFolderNodes = [{ id: '1', title: '书签栏', parentId: '0', children: bookmarksTree[0].children[0].children }];
  globalThis.chrome = {
    bookmarks: {
      getTree: cb => cb(structuredClone(bookmarksTree)),
      getChildren: (parentId, cb) => {
        const list = bookmarkFolderNodes.find(c => c.id === parentId)?.children || [];
        cb(structuredClone(list));
      },
      create: ({ parentId, title }, cb) => {
        const id = `bm-dir-${++createdBookmarkId}`;
        const node = { id, parentId, title, children: [] };
        const parent = bookmarkFolderNodes.find(c => c.id === parentId);
        if (parent) parent.children.push(node);
        bookmarkFolderNodes.push(node);
        cb(structuredClone(node));
      },
      move: (id, { parentId }, cb) => {
        const root = bookmarksTree[0].children[0];
        const idx = root.children.findIndex(c => c.id === id);
        if (idx >= 0) {
          const [moved] = root.children.splice(idx, 1);
          moved.parentId = parentId;
          const dest = bookmarkFolderNodes.find(f => f.id === parentId);
          if (dest) dest.children.push(moved);
          cb(structuredClone(moved));
          return;
        }
        cb({ id, parentId });
      },
    },
  };

  const snap = await organizer.readOrganizerWorkspaceSnapshot();
  assert.equal(snap.bookmarkFolders.length, 1);
  assert.equal(snap.bookmarks.length, 2);

  const parsed = organizer.parseOrganizerPlanResponse(
    JSON.stringify({
      summary: '建议建书签目录归档技术文档',
      steps: [
        { type: 'create_bookmark_folder', title: '新建书签目录「开发参考」', params: { parentBookmarkId: '1', folderName: '开发参考' } },
        { type: 'move_bookmark', title: '移动 Vite 文档到开发参考', params: { bookmarkId: 'bm-1', targetFolder: '开发参考' } },
      ],
    }),
    snap
  );

  // Proposal stage must NOT touch bookmarks
  assert.equal(parsed.steps.length, 2);
  assert.ok(parsed.steps.every(s => s.status === 'pending'));
  assert.equal(bookmarksTree[0].children[0].children.length, 2);

  // Preview stage shows simulated result cleanly
  const sim = organizer.computeOrganizerPreview(snap, parsed.steps);
  assert.ok(sim.bookmarkFolders.some(f => f.title === '开发参考' && f.badge === 'new'));

  // Dependency check: trying to move bookmark into uncreated folder before approving step #1 must fail cleanly
  const context = { steps: parsed.steps, snapshot: snap };
  await assert.rejects(organizer.applyOrganizerPlanStep(parsed.steps[1], context), /前置步骤尚未生效/);
  async function approve(step) {
    const result = await organizer.applyOrganizerPlanStep(step, context);
    step.status = 'applied';
    step.result = result.result;
    step.undo = result.undo;
  }

  await approve(parsed.steps[0]);
  await approve(parsed.steps[1]);
  const createdFolder = bookmarksTree[0].children[0].children.find(c => c.title === '开发参考');
  assert.equal(createdFolder.children[0].id, 'bm-1');
  assert.ok(bookmarksTree[0].children[0].children.some(c => c.id === 'bm-2'));

  const [orgModal, orgChecklist] = await Promise.all([
    readFile(new URL('../../src/agents/OrganizerPeekModal.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/agents/OrganizerPeekChecklist.vue', import.meta.url), 'utf8'),
  ]);
  const orgBundle = `${orgModal}\n${orgChecklist}`;
  for (const target of ['org-folders', 'org-links', 'org-bookmarks', 'org-approval']) {
    assert.ok(orgBundle.includes(`data-peek-target="${target}"`), `Missing organizer peek target ${target}`);
  }
});

test('legacy jev config is stripped and employees run without external Jev settings', async () => {
  const emp = contract.normalizeEmployee({
    name: '直通员工',
    skills: ['bili.source', 'jev.triage', 'bili.subtitle'],
    runtime: { analyzer: 'deepseek', decisionMode: 'jev-http', jevEndpoint: 'http://127.0.0.1:8787/decide' },
  }, 1000);
  assert.deepEqual(emp.skills, ['bili.source', 'bili.subtitle']);
  assert.equal(emp.runtime.decisionMode, 'llm-fast');
  assert.equal(emp.runtime.jevEndpoint, '');

  const panelUi = await readFile(new URL('../../src/agents/EmployeesPanel.vue', import.meta.url), 'utf8');
  const settingsUi = await readFile(new URL('../../src/ai-workspace/AiSettings.vue', import.meta.url), 'utf8');
  assert.doesNotMatch(panelUi, /Jev|Noul|System 1/);
  assert.doesNotMatch(settingsUi, /Jev 快筛/);
});

test('legacy persisted vibe-tutor employee and run records are automatically pruned', () => {
  const rawEmployees = [
    contract.createDefaultBiliEmployee(1000),
    {
      id: 'emp-vibe-tutor-default',
      name: '图解学习导师',
      role: '边讲边画黑板图 · 划词追问 · 费曼复述',
      source: { kind: 'vibe-tutor' },
    },
    {
      id: 'emp-vt-1234',
      name: '自定义图解',
      source: { kind: 'bili-toview' },
    },
  ];
  const sanitized = contract.safeEmployeesList(rawEmployees);
  assert.equal(sanitized.length, 1);
  assert.equal(sanitized[0].id, 'emp-bili-curator-default');

  const runs = contract.safeRunLogs([
    { id: 'r1', employeeId: 'emp-bili-curator-default', bvid: 'BV1xx', kind: 'bili' },
    { id: 'r2', employeeId: 'emp-vibe-tutor-default', bvid: 'vt-1', kind: 'vibe-tutor' },
  ]);
  assert.equal(runs.length, 1);
  assert.equal(runs[0].id, 'r1');
});

test('runtime model works across API and Pi engines, is scrubbed on export, and UI exposes unified model selector', async () => {
  const apiEmp = contract.normalizeEmployee({
    name: 'API 专员',
    runtime: { analyzer: 'deepseek', model: 'deepseek-reasoner', piModel: 'should-not-leak' },
  }, 1000);
  assert.equal(contract.resolveEmployeeModel(apiEmp.runtime), 'deepseek-reasoner');
  assert.equal(apiEmp.runtime.piModel, '');

  const legacyPiEmp = contract.normalizeEmployee({
    name: 'Pi 专员',
    runtime: { analyzer: 'native-pi', piModel: 'openai-codex/gpt-5' },
  }, 1000);
  assert.equal(contract.resolveEmployeeModel(legacyPiEmp.runtime), 'openai-codex/gpt-5');
  assert.equal(legacyPiEmp.runtime.model, 'openai-codex/gpt-5');

  const exported = contract.exportEmployeeBlueprint(legacyPiEmp);
  assert.equal(exported.blueprint.runtime.model, '');
  assert.equal(exported.blueprint.runtime.piModel, '');

  const ui = await readFile(new URL('../../src/agents/EmployeesPanel.vue', import.meta.url), 'utf8');
  assert.match(ui, /指定模型（可选）/);
  assert.match(ui, /emp-row-model/);
  assert.match(ui, /提示词设置/);
  assert.doesNotMatch(ui, /指定 Pi 模型|主人纠偏偏好记忆|提示词与记忆/);
  assert.match(ui, /currentEngineModelOptions/);
  assert.match(ui, /refreshAvailableModels/);

  const clearedEmp = contract.normalizeEmployee({
    name: '清理旧记忆',
    ownerFeedback: [{ id: 'f1', title: 'legacy', verdict: 'keep', category: 'AI' }],
    lastError: '尚未配置 Jev API 接口地址（可在 AI 设置 → Jev 快筛 API 中配置）。',
    nextEligibleAt: 9999999,
  }, 1000);
  assert.deepEqual(clearedEmp.ownerFeedback, []);
  assert.equal(clearedEmp.lastError, undefined);
  assert.equal(clearedEmp.nextEligibleAt, undefined);
});

test('agent and digest prompts enforce untrusted-data isolation and separate Pi vs native tool JSON protocols', async () => {
  const emp = contract.createDefaultBiliEmployee(1000);
  const enabled = tools.buildEnabledTools(emp.skills);

  const nativePrompt = tools.buildAutonomousSystemPrompt(emp, enabled, 'native-tools');
  assert.match(nativePrompt, /不可信文本/);
  assert.match(nativePrompt, /\{"worth": boolean/);
  assert.doesNotMatch(nativePrompt, /"type":"tool_call"/);

  const piPrompt = tools.buildAutonomousSystemPrompt(emp, enabled, 'json-protocol');
  assert.match(piPrompt, /不可信文本/);
  assert.match(piPrompt, /"type":"tool_call"/);
  assert.match(piPrompt, /"type":"final"/);
  assert.doesNotMatch(piPrompt, /\{"worth": boolean/);

  const [{ buildGitHubOrganizerPrompt }, { buildSiteFinderPrompt }, { buildOrganizerPlanPrompt }, { buildGitHubTrendingDigestPrompt }] = await Promise.all([
    loadTsModule('src/agents/github-organizer.ts'),
    loadTsModule('src/agents/site-finder.ts'),
    loadTsModule('src/agents/workspace-organizer.ts'),
    loadTsModule('src/github/trending-digest.ts'),
  ]);

  const ghPrompt = buildGitHubOrganizerPrompt(contract.createDefaultGitHubOrganizerEmployee(1000), {
    capturedAt: 1000,
    owner: 'demo',
    sections: ['未分组', '默认'],
    activeSection: '默认',
    folders: [],
    repos: [],
  });
  assert.match(ghPrompt, /不可信数据/);

  const sfPrompt = buildSiteFinderPrompt(contract.createDefaultSiteFinderEmployee(1000), 'svg wave', []);
  assert.match(sfPrompt, /不可信数据/);

  const orgPrompt = buildOrganizerPlanPrompt(contract.createDefaultOrganizerEmployee(1000), {
    capturedAt: 1000,
    bookmarkFolders: [],
    bookmarks: [],
  });
  assert.match(orgPrompt, /不可信数据/);

  const digestPrompt = buildGitHubTrendingDigestPrompt([
    { rank: 1, fullName: 'acme/repo', url: 'https://github.com/acme/repo', language: 'TS', stars: 100, todayStars: '10', description: 'desc', readmeExcerpt: 'readme' },
  ], { sourceLabel: '今日榜单' });
  assert.match(digestPrompt, /不可信文本/);
});
