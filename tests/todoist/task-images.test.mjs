import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';
import { commentImage, taskDescription, taskImages } from '../../src/todoist/task-images.ts';

const files = 'https://files.todoist.com';
const cdn = 'https://d1ysz50cxb9zwl.cloudfront.net';

test('expired task images match by file identity, not comment order or duplicate filenames', () => {
  const old = cdn + '/42/a.png?Signature=old';
  const markdown = '![screen.png](' + old + ')';
  const description = 'notes\n\n' + markdown;
  const other = { file_name: 'screen.png', file_url: files + '/42/b.png' };
  const same = { file_name: 'screen.png', file_url: files + '/42/a.png' };
  const comments = [
    { attachment: other }, { file_attachment: same },
    { attachment: { file_type: 'application/pdf', file_url: files + '/42/report.pdf' } }
  ].map(c => ({ attachment: commentImage(c) }));
  assert.deepEqual(taskImages(description, comments), [
    { name: 'screen.png', url: same.file_url, descriptionUrl: old },
    { name: 'screen.png', url: other.file_url }
  ]);
  assert.equal(taskDescription(description).text, 'notes');
  assert.equal(taskDescription(description).markdown, markdown);
  assert.equal(taskImages(description, comments.slice(0, 1))[0].url, old);
  const external = 'https://example.invalid/42/a.png';
  assert.equal(taskImages('![](' + external + ')', comments)[0].url, external);
});

test('later comment pages retain task identity and repeated cursors stop the read', async () => {
  const { TodoistService } = await loadTsModule('src/services/todoist-core.ts');
  const svc = Object.create(TodoistService.prototype);
  svc.token = 'synthetic';
  const calls = [];
  svc.api = async endpoint => {
    const params = new URL(endpoint, 'https://example.invalid').searchParams;
    assert.equal(params.get('task_id'), '42');
    calls.push(params.get('cursor'));
    return { results: [{ id: calls.length }], next_cursor: 'second+page' };
  };
  assert.deepEqual((await svc.getComments('42')).map(c => c.id), [1, 2]);
  assert.deepEqual(calls, [null, 'second+page']);
});

test('private image authentication is limited to the exact file origin and current account', async t => {
  const { TodoistService } = await loadTsModule('src/services/todoist-core.ts');
  const svc = Object.create(TodoistService.prototype);
  svc.token = 'synthetic';
  svc.loadAccountToken = async () => svc.token;
  const signal = new AbortController().signal;
  let requests = 0;
  const pending = Promise.withResolvers();
  let responsePromise = pending.promise;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    requests++;
    assert.equal(url, files + '/image');
    assert.equal(init.headers.Authorization, 'Bearer synthetic');
    assert.equal(init.credentials, 'omit');
    return responsePromise;
  });
  for (const url of [cdn, 'https://todoist.b-cdn.net', 'https://files.todoist.com.invalid', 'https://x@files.todoist.com',
    'http://files.todoist.com', 'https://files.todoist.com:444', 'blob:' + files + '/id']) {
    await assert.rejects(svc.readTaskImage(url, signal));
  }
  assert.equal(requests, 0);
  const image = svc.readTaskImage(files + '/image', signal);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(requests, 1);
  const response = new Response(new Blob(['fixture'], { type: 'image/png' }));
  Object.defineProperty(response, 'url', { value: cdn + '/image' });
  svc.token = 'different';
  pending.resolve(response);
  await assert.rejects(image, /附件不可用/);
  svc.token = 'synthetic';
  const valid = new Response(new Blob(['img'], { type: 'image/png' }));
  responsePromise = Promise.resolve(Object.defineProperty(valid, 'url', { value: files + '/image' }));
  assert.equal((await svc.readTaskImage(files + '/image', signal)).type, 'image/png');
});
