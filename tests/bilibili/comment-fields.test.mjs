import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

test('comment preview, nested replies and flat pages share fields but not recursion', async () => {
  const { parseReplyFields, parseSingleBiliReply, parseBiliSubRepliesPayload } =
    await loadTsModule('src/bilibili/comment-and-danmaku-parser.ts');
  const reply = { rpid: 1, action: '2', like: '8', content: {
    message: '@Alice', emote: { smile: { gif_url: 'http://example.org/a' } },
    at_name_to_mid: { Alice: 42 }, members: [{ uname: 'Alice', mid: 45 }, { uname: 'Bob', mid: 7 }],
    pictures: ['//example.org/p', {}, 'data:,ignored']
  }, replies: [{ rpid: 2 }] };
  const fields = parseReplyFields(reply);
  assert.equal(fields.action, 2);
  assert.equal(fields.like, 8);
  assert.deepEqual(fields.mentions, { Alice: '42', Bob: '7' });
  assert.deepEqual(fields.emotes, { smile: 'https://example.org/a' });
  assert.deepEqual(fields.pictures, ['https://example.org/p']);
  assert.equal(parseReplyFields({ action: 99 }).action, 0);
  const root = parseSingleBiliReply(reply, true);
  assert.equal(root.uname, '匿名用户');
  assert.equal(root.replies[0].uname, 'B站用户');
  const [flat] = parseBiliSubRepliesPayload({ replies: [reply] }, 1, 10).replies;
  assert.equal(flat.replies, undefined);
  assert.deepEqual(flat, { ...fields, timeText: root.timeText });
});
