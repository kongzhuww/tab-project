import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

async function load(entry, mocks) {
  const result = await build({ entryPoints: [fileURLToPath(new URL(`../../${entry}`, import.meta.url))], bundle: true, format: 'esm', platform: 'node', write: false, plugins: [{ name: 'mocks', setup(build) {
    build.onResolve({ filter: /.*/ }, args => Object.hasOwn(mocks, args.path) ? { path: args.path, namespace: 'mock' } : null);
    build.onLoad({ filter: /.*/, namespace: 'mock' }, args => ({ contents: mocks[args.path], loader: 'js' }));
  }}] });
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
}
const moduleMock = `export const todoistModuleState = {active:true,pendingWrites:0,session:1}; export async function withTodoistWrite(fn){ todoistModuleState.pendingWrites++; try{return await fn()}finally{todoistModuleState.pendingWrites--} }`;

test('completing a board task invalidates reads and keeps the write pending until the API finishes', async t => {
  let finish;
  const old = globalThis.__todoistMock;
  t.after(() => { globalThis.__todoistMock = old; });
  globalThis.__todoistMock = { records: [], calls: [], response: new Promise(resolve => { finish = resolve; }) };
  const serviceMock = `export const todoistService = { invalidateWorkspaceSnapshots(){globalThis.__todoistMock.calls.push('invalidate')}, getToken(){return 'token'}, toggleTaskCompletion(id, completed){globalThis.__todoistMock.calls.push([id,completed]); return globalThis.__todoistMock.response} }`;
  const calendarMock = `export const todoistCalendarSidebarController={recordTaskCompletion(task,completed){globalThis.__todoistMock.records.push([task.id,completed])}}`;
  const store = await load('src/todoist/task-list-store.ts', { './module-state': moduleMock, '../services/todoist.service': serviceMock, './calendar-sidebar-store': calendarMock });
  const item = { id: '1', content: 'task', completed: false };
  store.todoistTaskListState.columns = [{ sectionId: '', title: 'Inbox', tasks: [item] }];
  store.todoistTaskListState.loading = true;
  store.todoistTaskListController.dispatch('toggle-task', { taskId: '1' });
  assert.equal(store.todoistTaskListState.loading, false);
  assert.deepEqual(store.todoistTaskListState.columns[0].tasks, []);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(globalThis.__todoistMock.calls, ['invalidate', ['1', true]]);
  assert.deepEqual(globalThis.__todoistMock.records, [['1', true]]);
  finish();
  await new Promise(resolve => setImmediate(resolve));
});

test('today sidebar keeps task order when a task is completed', async t => {
  const old = globalThis.localStorage;
  const data = new Map();
  globalThis.localStorage = { getItem: key => data.get(key) || null, setItem: (key, value) => data.set(key, value) };
  t.after(() => { globalThis.localStorage = old; });
  const day = new Date();
  const date = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  globalThis.__calendarTasks = ['a','b','c'].map((id, i) => ({ id, content: id, due: { date: `${date}T${String(i + 8).padStart(2, '0')}:00` } }));
  t.after(() => { delete globalThis.__calendarTasks; });
  const serviceMock = `export const todoistService={listCalendarTasks:async()=>globalThis.__calendarTasks,getCompletedTasks:async()=>({items:[]})}; export const isTodoistTaskCompleted=t=>t.checked===true||t.is_completed===true;`;
  const dateMock = `export const createTaskStartDateReader=()=>()=>''; export function parseDateAndTime(s){return {date:(s||'').slice(0,10),time:(s||'').slice(11,16)}}`;
  const store = await load('src/todoist/calendar-sidebar-store.ts', { './module-state': moduleMock, '../services/todoist.service': serviceMock, './task-date-helper': dateMock, '../i18n': `export const t=x=>x` });
  await store.todoistCalendarSidebarController.loadTodosForDate(date, true);
  assert.deepEqual(store.todoistCalendarSidebarState.todoItems.map(x => x.id), ['a','b','c']);
  store.todoistCalendarSidebarController.recordTaskCompletion(store.todoistCalendarSidebarState.todoItems[1], true);
  assert.deepEqual(store.todoistCalendarSidebarState.todoItems.map(x => x.id), ['a','b','c']);
  assert.equal(store.todoistCalendarSidebarState.todoItems[1].completed, true);
});

test('invalidated fast snapshots are not served', async t => {
  const old = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => JSON.stringify({ data: { columns: [{ tasks: [{id:'completed'}] }] } }) };
  t.after(() => { globalThis.localStorage = old; });
  const service = await load('src/services/todoist.service.ts', { '../todoist/module-state': moduleMock + '; export const trackTodoistWrites=x=>x', '../todoist/change-channel': `export const createTodoistChangeChannel=()=>({publish:async()=>{}})` });
  const instance = service.TodoistService.getInstance();
  assert.ok(instance.getFastSnapshot('today'));
  instance.invalidateWorkspaceSnapshots();
  assert.equal(instance.getFastSnapshot('today'), null);
});

test('fresh New Tab startup does not invalidate already-synced change-channel revision', async t => {
  const storage = new Map();
  const winListeners = new Map();
  const docListeners = new Map();
  const oldStorage = globalThis.localStorage;
  const oldWindow = globalThis.window;
  const oldDoc = globalThis.document;
  globalThis.localStorage = {
    getItem: k => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, v),
    removeItem: k => storage.delete(k)
  };
  globalThis.window = {
    addEventListener: (type, fn) => winListeners.set(type, fn)
  };
  globalThis.document = {
    hidden: false,
    addEventListener: (type, fn) => docListeners.set(type, fn)
  };
  t.after(() => {
    globalThis.localStorage = oldStorage;
    globalThis.window = oldWindow;
    globalThis.document = oldDoc;
  });

  const { createTodoistChangeChannel } = await load('src/todoist/change-channel.ts', {});
  let invalidations = 0;
  const channel1 = createTodoistChangeChannel(async () => 'token-1', () => { invalidations++; });
  await channel1.publish('token-1');
  await channel1.markSynced('token-1');

  // Simulate a New Tab refresh: new channel instance with empty in-memory `seen`.
  createTodoistChangeChannel(async () => 'token-1', () => { invalidations++; });
  winListeners.get('pageshow')?.();
  await new Promise(r => setTimeout(r, 20));
  assert.equal(invalidations, 0, 'synced revision must not invalidate on New Tab refresh');

  // Simulate another tab publishing an un-synced write.
  await channel1.publish('token-1');
  winListeners.get('pageshow')?.();
  await new Promise(r => setTimeout(r, 20));
  assert.equal(invalidations, 1, 'unsynced write must invalidate');
});

test('loadWorkspaceData reuses valid cached snapshot across reloads without forcing network', async t => {
  const oldStorage = globalThis.localStorage;
  const oldTimestamp = Date.now() - 2 * 60 * 60 * 1000; // 2 hours ago
  const snapshot = {
    data: {
      columns: [{ sectionId: '', title: 'Inbox', tasks: [{ id: 't1', content: 'cached', completed: false }] }],
      projects: [],
      activeProjectId: '',
      activeProjectName: '',
      availableLabels: []
    },
    timestamp: oldTimestamp
  };
  const store = new Map([['todoist_fast_snapshot:v3:inbox', JSON.stringify(snapshot)]]);
  globalThis.localStorage = {
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: k => store.delete(k)
  };
  t.after(() => { globalThis.localStorage = oldStorage; });

  const service = await load('src/services/todoist.service.ts', {
    '../todoist/module-state': moduleMock + '; export const trackTodoistWrites=x=>x',
    '../todoist/change-channel': `export const createTodoistChangeChannel=()=>({publish:async()=>{},markSynced:async()=>{},clear:()=>{}})`
  });
  const instance = service.TodoistService.getInstance();
  instance.token = 'fixture-token';
  let onlineCalls = 0;
  instance.fetchWorkspaceDataOnline = async () => { onlineCalls++; return snapshot.data; };
  // Populate memory cache from fast snapshot as task-list-store does
  assert.ok(instance.getFastSnapshot('inbox'));
  const loaded = await instance.loadWorkspaceData('inbox');
  assert.equal(onlineCalls, 0, 'cached snapshot must be reused without network fetch');
  assert.equal(loaded.columns[0].tasks[0].id, 't1');

  await instance.loadWorkspaceData('inbox', undefined, true);
  assert.equal(onlineCalls, 1, 'explicit force=true still fetches online');
});

async function loadLinkedStores(mocks) {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const result = await build({
    stdin: {
      contents: [
        `export * from './src/todoist/calendar-sidebar-store.ts';`,
        `export * from './src/todoist/task-list-store.ts';`,
        `export { todoistModuleState } from './module-state';`
      ].join('\n'),
      resolveDir: root,
      loader: 'ts'
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    write: false,
    plugins: [{
      name: 'mocks',
      setup(b) {
        b.onResolve({ filter: /.*/ }, args => Object.hasOwn(mocks, args.path) ? { path: args.path, namespace: 'mock' } : null);
        b.onLoad({ filter: /.*/, namespace: 'mock' }, args => ({ contents: mocks[args.path], loader: 'js' }));
      }
    }]
  });
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
}

test('linked stores: calendar completion removes board task, reopen awaits refresh, and write failures preserve state', async t => {
  const storage = new Map();
  const oldStorage = globalThis.localStorage;
  const oldWindow = globalThis.window;
  const oldMock = globalThis.__todoistLinked;
  globalThis.localStorage = {
    getItem: k => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, v),
    removeItem: k => storage.delete(k)
  };
  globalThis.window = {};
  t.after(() => {
    globalThis.localStorage = oldStorage;
    globalThis.window = oldWindow;
    globalThis.__todoistLinked = oldMock;
  });

  const day = new Date();
  const date = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  const state = {
    calls: [],
    failToggle: false,
    refreshPromise: Promise.resolve(),
    workspaceData: {
      columns: [{ sectionId: '', title: 'Inbox', tasks: [] }],
      projects: [],
      availableLabels: [],
      activeProjectId: '',
      activeProjectName: ''
    },
    calendarTasks: [
      { id: '1', content: 'first', due: { date: `${date}T09:00` } },
      { id: '2', content: 'second', due: { date: `${date}T10:00` } }
    ]
  };
  globalThis.__todoistLinked = state;

  const serviceMock = `
    export const isTodoistTaskCompleted = t => t.checked === true || t.is_completed === true;
    export const todoistService = {
      getToken: () => 'fixture-token',
      initToken: async () => {},
      getActiveProjectId: () => '',
      getFastSnapshot: () => null,
      getCachedWorkspaceData: async () => null,
      invalidateWorkspaceSnapshots() { globalThis.__todoistLinked.calls.push('invalidate'); },
      listCalendarTasks: async () => globalThis.__todoistLinked.calendarTasks.map(x => ({ ...x })),
      getCompletedTasks: async () => ({ items: [] }),
      loadWorkspaceData: async (_view, _projectId, force) => {
        globalThis.__todoistLinked.calls.push(['loadWorkspaceData', force]);
        await globalThis.__todoistLinked.refreshPromise;
        return globalThis.__todoistLinked.workspaceData;
      },
      toggleTaskCompletion: async (id, completed) => {
        globalThis.__todoistLinked.calls.push(['toggle', id, completed]);
        if (globalThis.__todoistLinked.failToggle) throw new Error('network');
      }
    };
  `;
  const dateMock = `export const createTaskStartDateReader=()=>()=>''; export const parseDateKeyword=()=>null; export function parseDateAndTime(s){return {date:(s||'').slice(0,10),time:(s||'').slice(11,16)}}`;
  const linked = await loadLinkedStores({
    './module-state': moduleMock,
    '../services/todoist.service': serviceMock,
    './task-date-helper': dateMock,
    '../i18n': `export const t=x=>x`,
    '../core/storage-repo': `export const hasExtensionLocalStorage=()=>false; export const writeExtensionStorage=async()=>{}`
  });

  await linked.todoistCalendarSidebarController.loadTodosForDate(date, true);
  linked.todoistTaskListState.view = 'inbox';
  linked.todoistTaskListState.columns = [{
    sectionId: '',
    title: 'Inbox',
    tasks: [
      { id: '1', content: 'first', completed: false, dueDate: `${date}T09:00`, _taskRaw: { id: '1', content: 'first', due: { date: `${date}T09:00` } } },
      { id: '2', content: 'second', completed: false, dueDate: `${date}T10:00`, _taskRaw: { id: '2', content: 'second', due: { date: `${date}T10:00` } } }
    ]
  }];

  // 1. Completing from calendar removes from board immediately, records locally, and invalidates snapshots.
  const firstItem = linked.todoistCalendarSidebarState.todoItems.find(x => x.id === '1');
  await linked.todoistCalendarSidebarController.toggleTodoItem(firstItem, linked.syncCompletedTaskToTaskList);
  assert.deepEqual(linked.todoistTaskListState.columns[0].tasks.map(x => x.id), ['2']);
  assert.equal(linked.todoistCalendarSidebarState.todoItems.find(x => x.id === '1').completed, true);
  assert.equal(linked.todoistModuleState.pendingWrites, 0);
  assert.deepEqual(state.calls, [['toggle', '1', true], 'invalidate']);
  assert.ok(JSON.parse(storage.get('todoist_local_completed_tasks_v1') || '{}')['1']);

  // 2. Reopening from calendar while active awaits forced workspace refresh before clearing pendingWrites.
  state.calls = [];
  let finishRefresh;
  state.refreshPromise = new Promise(resolve => { finishRefresh = resolve; });
  state.workspaceData.columns[0].tasks = [
    { id: '1', content: 'first', completed: false, dueDate: `${date}T09:00`, _taskRaw: { id: '1', content: 'first', due: { date: `${date}T09:00` } } },
    { id: '2', content: 'second', completed: false, dueDate: `${date}T10:00`, _taskRaw: { id: '2', content: 'second', due: { date: `${date}T10:00` } } }
  ];
  const reopenDone = linked.todoistCalendarSidebarController.toggleTodoItem(
    linked.todoistCalendarSidebarState.todoItems.find(x => x.id === '1'),
    linked.syncCompletedTaskToTaskList
  );
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(linked.todoistModuleState.pendingWrites, 1, 'reopen must keep write pending until refresh finishes');
  assert.deepEqual(state.calls, [['toggle', '1', false], 'invalidate', ['loadWorkspaceData', true]]);
  finishRefresh();
  await reopenDone;
  assert.equal(linked.todoistModuleState.pendingWrites, 0);
  assert.deepEqual(linked.todoistTaskListState.columns[0].tasks.map(x => x.id), ['1', '2']);
  assert.equal(JSON.parse(storage.get('todoist_local_completed_tasks_v1') || '{}')['1'], undefined);

  // 3. Calendar write failure reports writeError and leaves board/cache/local completion untouched.
  state.calls = [];
  state.failToggle = true;
  const secondItem = linked.todoistCalendarSidebarState.todoItems.find(x => x.id === '2');
  await linked.todoistCalendarSidebarController.toggleTodoItem(secondItem, linked.syncCompletedTaskToTaskList);
  assert.match(linked.todoistCalendarSidebarState.writeError, /未确认/);
  assert.deepEqual(state.calls, [['toggle', '2', true]]);
  assert.deepEqual(linked.todoistTaskListState.columns[0].tasks.map(x => x.id), ['1', '2']);
  assert.equal(linked.todoistCalendarSidebarState.todoItems.find(x => x.id === '2').completed, false);
  assert.equal(JSON.parse(storage.get('todoist_local_completed_tasks_v1') || '{}')['2'], undefined);

  // 4. Board completion failure rolls back both board list and calendar completion state.
  state.calls = [];
  linked.todoistTaskListController.dispatch('toggle-task', { taskId: '2' });
  assert.deepEqual(linked.todoistTaskListState.columns[0].tasks.map(x => x.id), ['1']);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(linked.todoistTaskListState.columns[0].tasks.map(x => x.id), ['1', '2']);
  assert.equal(linked.todoistCalendarSidebarState.todoItems.find(x => x.id === '2').completed, false);
  assert.equal(JSON.parse(storage.get('todoist_local_completed_tasks_v1') || '{}')['2'], undefined);
  assert.match(linked.todoistTaskListState.emptyText, /失败/);

  // 5. Reopening while inactive records completion and invalidates cache without refreshing board.
  state.calls = [];
  state.failToggle = false;
  linked.todoistModuleState.active = false;
  await linked.todoistCalendarSidebarController.toggleTodoItem(
    { ...linked.todoistCalendarSidebarState.todoItems.find(x => x.id === '2'), completed: true },
    linked.syncCompletedTaskToTaskList
  );
  assert.deepEqual(state.calls, [['toggle', '2', false], 'invalidate']);
  assert.equal(linked.todoistModuleState.pendingWrites, 0);
});
