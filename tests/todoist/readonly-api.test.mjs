import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
const { createTodoistReadOnlyApi } = await loadTsModule('src/todoist/readonly-api.ts');
const TASK = '6XGgmFVcrG5RRjVr', PROJECT = '6XGgm6PHrGgMpCFX', SECTION = '6fFPHV272WWh3gpW';
const task = { id: TASK, content: 'Synthetic task', description: 'Synthetic detail', project_id: PROJECT, section_id: SECTION, checked: false, priority: 4, labels: ['example'], due: { date: '2025-02-12', is_recurring: true }, deadline: { date: '2025-02-13' }, url: 'https://ignored.test/?secret=DO_NOT_RETURN', user_id: 'DO_NOT_RETURN' };
function fixture({ response, error, json } = {}) {
  const calls = [];
  const api = createTodoistReadOnlyApi({ json: async (path, signal) => {
    calls.push({ path, signal });
    if (error) throw error;
    if (json) return json(path, signal);
    if (response !== undefined) return response;
    if (path === `/tasks/${TASK}`) return task;
    const route = path.split('?')[0];
    const rows = route === '/projects' ? [{ id: PROJECT, name: 'Synthetic project', inbox_project: true }] : route === '/sections' ? [{ id: SECTION, project_id: PROJECT, name: 'Synthetic section' }] : route === '/labels' ? [{ id: 'label_1', name: 'example', is_favorite: true }] : route === '/comments' ? [{ id: 'comment_1', item_id: TASK, content: 'Synthetic comment', file_attachment: { file_url: 'DO_NOT_RETURN' }, posted_at: '2025-02-12T00:00:00Z' }] : [task];
    return { results: rows, next_cursor: null };
  } });
  return { api, calls };
}
const params = calls => new URL(calls[0].path, 'https://api.todoist.com').searchParams;

test('Todoist factory is lazy and exposes only the declared frozen read methods', () => {
  const { api, calls } = fixture();
  assert(Object.isFrozen(api));
  assert.deepEqual(Object.keys(api).sort(), ['listProjects','listSections','listTasks','getTask','listLabels','listComments','queryTasks'].sort());
  assert.equal(calls.length, 0);
});

test('project, section and label lists normalize metadata and preserve opaque string IDs', async () => {
  const { api } = fixture();
  const projects = await api.listProjects({});
  const sections = await api.listSections({ projectId: PROJECT });
  const labels = await api.listLabels({});
  assert.equal(projects.projects[0].id, PROJECT);
  assert.equal(projects.projects[0].isInbox, true);
  assert.equal(sections.sections[0].projectId, PROJECT);
  assert.equal(labels.labels[0].isFavorite, true);
  for (const r of [projects, sections, labels]) { assert.equal(r.ok, true); assert.equal(r.personalData, true); assert.equal(r.untrustedContent, true); }
});

test('task list filters run server-side, retain project/section/parent constraints, and never expose raw URLs', async () => {
  const { api, calls } = fixture();
  const result = await api.listTasks({ filter: 'today | overdue', projectId: PROJECT, sectionId: SECTION, parentId: TASK });
  assert.equal(result.ok, true);
  assert(calls[0].path.startsWith('/tasks/filter?'));
  const q = params(calls);
  assert.equal(q.get('query'), 'today | overdue');
  assert.equal(q.get('lang'), 'en');
  assert.equal(q.get('project_id'), PROJECT);
  assert.equal(q.get('section_id'), SECTION);
  assert.equal(q.get('parent_id'), TASK);
  assert.equal(result.tasks[0].priority, 4);
  assert.equal(result.tasks[0].due.isRecurring, true);
  assert.equal(result.tasks[0].hasDescription, true);
  assert.equal(result.tasks[0].description, undefined);
  assert.equal(result.tasks[0].url, `https://app.todoist.com/app/task/${TASK}`);
  assert(!JSON.stringify(result).includes('DO_NOT_RETURN'));
});

test('unfiltered tasks can explicitly use label and selected project, without legacy filter fallback', async () => {
  const { api, calls } = fixture();
  await api.listTasks({ label: 'Some label & x=1', projectId: PROJECT });
  assert(calls[0].path.startsWith('/tasks?'));
  assert.equal(params(calls).get('label'), 'Some label & x=1');
  assert.equal(params(calls).get('project_id'), PROJECT);
  assert.equal(params(calls).has('query'), false);
});

test('task detail checks identity and explicitly truncates description and content', async () => {
  const { api } = fixture({ response: { ...task, checked: true, content: 'c'.repeat(1001), description: 'd'.repeat(4001), labels: Array.from({length:21},()=> 'label') } });
  const result = await api.getTask({ taskId: TASK });
  assert.equal(result.ok, true);
  assert.equal(result.task.completed, true);
  assert.equal(result.task.content.length, 1000);
  assert.equal(result.task.contentComplete, false);
  assert.equal(result.task.description.length, 4000);
  assert.equal(result.task.descriptionComplete, false);
  assert.equal(result.task.descriptionCharacters, 4001);
  assert.equal(result.task.labelsComplete, false);
  assert.equal((await fixture({ response: { ...task, id: 'other' } }).api.getTask({taskId:TASK})).error.code, 'UPSTREAM_ERROR');
});

test('comment target is exclusive and attachments are metadata-only, never signed URLs', async () => {
  const { api, calls } = fixture();
  const result = await api.listComments({ taskId: TASK });
  assert.equal(params(calls).get('task_id'), TASK);
  assert.equal(params(calls).has('project_id'), false);
  assert.equal(result.comments[0].hasAttachment, true);
  assert.equal(result.comments[0].taskId, TASK);
  assert(!JSON.stringify(result).includes('DO_NOT_RETURN'));
  const projectComments = fixture();
  await projectComments.api.listComments({ projectId: PROJECT });
  assert.equal(params(projectComments.calls).get('project_id'), PROJECT);
});

test('cursor and limit are passed through once without decoding, fetching ahead or claiming all pages read', async () => {
  const value = 'opaque/+=?.previous';
  const { api, calls } = fixture({ response: { results: [task], next_cursor: 'opaque.next' } });
  const result = await api.listTasks({ filter: 'today', cursor: value, limit: 2 });
  assert.equal(result.nextCursor, 'opaque.next');
  assert.equal(result.hasMore, true);
  assert.equal(result.complete, false);
  assert.equal(params(calls).get('cursor'), value);
  assert.equal(params(calls).get('limit'), '2');
  assert.equal(calls.length, 1);
  const empty = await fixture({ response: { results: [], next_cursor: null } }).api.listTasks({filter:'overdue'});
  assert.equal(empty.ok, true);
  assert.deepEqual(empty.tasks, []);
  assert.equal(empty.complete, true);
});

test('malformed, non-advancing and oversized pages fail rather than silently dropping data', async () => {
  for (const response of [[], {}, {results:[]}, {results:[],next_cursor:''}, {results:[{}],next_cursor:null}, {results:[],next_cursor:'same'}]) {
    const result = await fixture({response}).api.listTasks({cursor:'same'});
    assert.equal(result.error.code, 'UPSTREAM_ERROR', JSON.stringify(response));
  }
  assert.equal((await fixture({response:{results:[task,task],next_cursor:null}}).api.listTasks({limit:1})).error.code, 'LIMIT_EXCEEDED');
});

test('invalid selectors and write-shaped parameters are rejected before credential or network access', async () => {
  const cases = [
    ['listProjects',{token:'synthetic'}], ['listProjects',{limit:21}], ['listProjects',{cursor:' '}],
    ['listSections',{}], ['listSections',{projectId:123}], ['listSections',{projectId:'../other'}],
    ['listTasks',{filter:''}], ['listTasks',{filter:'today',label:'urgent'}], ['listTasks',{lang:'en'}],
    ['listTasks',{filter:'today',lang:'../../en'}], ['listTasks',{projectId:'https://evil.test'}],
    ['getTask',{}], ['getTask',{taskId:TASK,complete:true}], ['getTask',{taskId:2}],
    ['listComments',{}], ['listComments',{taskId:TASK,projectId:PROJECT}], ['listComments',{taskId:TASK,download:true}],
    ['listLabels',{timeoutMs:99}], ['listLabels',{url:'https://evil.test'}]
  ];
  for (const [method,input] of cases) {
    const { api, calls } = fixture();
    assert.equal((await api[method](input)).error.code, 'BAD_INPUT', `${method} ${JSON.stringify(input)}`);
    assert.equal(calls.length, 0);
  }
});

test('configuration, auth, rate, invalid cursor and upstream errors are sanitized with no retry or scope fallback', async () => {
  for (const [error,code] of [
    [{kind:'configuration'},'NEED_SETUP'], [{status:401,kind:'auth'},'NEED_LOGIN'], [{status:403,kind:'auth'},'FORBIDDEN'],
    [{kind:'rate-limit',status:429,retryAfterMs:2000},'RATE_LIMITED'], [{status:400},'BAD_INPUT'], [{status:422},'BAD_INPUT'],
    [{kind:'not-found'},'NOT_FOUND'], [{kind:'network'},'UPSTREAM_ERROR'], [{kind:'size'},'LIMIT_EXCEEDED']
  ]) {
    const { api, calls } = fixture({error:Object.assign(new Error('DO_NOT_RETURN'),error)});
    const result = await api.listTasks({filter:'today'});
    assert.equal(result.error.code, code);
    assert.equal(calls.length, 1);
    assert(!JSON.stringify(result).includes('DO_NOT_RETURN'));
    if (code==='RATE_LIMITED') assert.equal(result.retryAfterMs, 2000);
  }
});

test('the total timeout includes credential/read work and aborts the injected request', async () => {
  const { api, calls } = fixture({json:()=>new Promise(()=>{})});
  const result = await api.listProjects({timeoutMs:100});
  assert.equal(result.error.code, 'TIMEOUT');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].signal.aborted, true);
});
