import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const {
  resolveBiliSessionIdentity,
  parseBiliPrivateMessage,
  buildBiliReplyTarget,
  normalizeBiliJumpUrl,
  formatBiliDuration
} = await loadTsModule('src/bilibili/message-center-utils.ts');

const { parseCommentEmotePackages } = await loadTsModule('src/bilibili/comment-emotes.ts');

test('resolveBiliSessionIdentity handles 16-digit real user UIDs and official account_info/system_msg_type', () => {
  const userCards = new Map([
    ['10086', { name: '刹那观察室', avatar: 'http://i0.hdslb.com/bfs/face/demo.jpg' }],
    ['3493123760065282', { name: 'wknows', avatar: 'http://i0.hdslb.com/bfs/face/wknows.jpg' }]
  ]);

  // 16-digit modern Bilibili UID must be recognized as a real user, never a system session
  const modernRealUser = resolveBiliSessionIdentity(
    { talker_id: 3493123760065282, session_type: 1, system_msg_type: 0 },
    userCards
  );
  assert.equal(modernRealUser.name, 'wknows');
  assert.equal(modernRealUser.avatar, 'https://i0.hdslb.com/bfs/face/wknows.jpg');
  assert.equal(modernRealUser.isSystemSession, false);

  // Even if user card lookup misses a 16-digit real user, never lock out replies
  const uncachedRealUser = resolveBiliSessionIdentity(
    { talker_id: 3493999999999999, session_type: 1, system_msg_type: 0 },
    userCards
  );
  assert.equal(uncachedRealUser.isSystemSession, false);

  const assistant = resolveBiliSessionIdentity(
    { talker_id: 844424930131966, session_type: 1, system_msg_type: 7 },
    userCards
  );
  assert.equal(assistant.name, '创作助手');
  assert.equal(assistant.isSystemSession, true);

  const customAccountInfo = resolveBiliSessionIdentity(
    {
      talker_id: 9999999999999,
      session_type: 1,
      account_info: { name: '我的客服', pic_url: 'http://i0.hdslb.com/bfs/kf.png' }
    },
    userCards
  );
  assert.equal(customAccountInfo.name, '我的客服');
  assert.equal(customAccountInfo.avatar, 'https://i0.hdslb.com/bfs/kf.png');
  assert.equal(customAccountInfo.isSystemSession, true);

  const normalUser = resolveBiliSessionIdentity({ talker_id: 10086, session_type: 1 }, userCards);
  assert.equal(normalUser.name, '刹那观察室');
  assert.equal(normalUser.avatar, 'https://i0.hdslb.com/bfs/face/demo.jpg');
  assert.equal(normalUser.isSystemSession, false);
});

test('parseBiliPrivateMessage extracts video share cards with duration, structured notice cards, images, text, recall, and isSelf', () => {
  const shareRaw = {
    sender_uid: 10086,
    msg_type: 11,
    msg_seqno: 11,
    timestamp: 1796511256,
    content: JSON.stringify({
      title: '好可爱的小猫咪！',
      bvid: 'BV1demo12345',
      thumb: 'http://i0.hdslb.com/bfs/archive/cover.jpg',
      author: '重庆炫阳特技东哥',
      times: 18,
      danmaku: 29,
      attach_msg: { content: '特别关注，特别的你' }
    })
  };

  const parsedShare = parseBiliPrivateMessage(shareRaw, '99999');
  assert.equal(parsedShare.isSelf, false);
  assert.equal(parsedShare.shareCard?.title, '好可爱的小猫咪！');
  assert.equal(parsedShare.shareCard?.bvid, 'BV1demo12345');
  assert.equal(parsedShare.shareCard?.cover, 'https://i0.hdslb.com/bfs/archive/cover.jpg');
  assert.equal(parsedShare.shareCard?.url, 'https://www.bilibili.com/video/BV1demo12345');
  assert.equal(parsedShare.shareCard?.author, '重庆炫阳特技东哥');
  assert.equal(parsedShare.shareCard?.durationText, '00:18');
  assert.equal(parsedShare.shareCard?.danmaku, 29);
  assert.equal(parsedShare.shareCard?.attachMsg, '特别关注，特别的你');
  assert.equal(formatBiliDuration(3661), '1:01:01');

  const noticeRaw = {
    sender_uid: 844424930131966,
    msg_type: 10,
    msg_seqno: 22,
    timestamp: 1795508460,
    content: JSON.stringify({
      title: '登录操作通知',
      text: '你的账号在新设备或平台登录成功',
      modules: [
        { title: '设备/平台', detail: '未知设备' },
        { title: '登录方式', detail: '短信登录' },
        { title: '参考登录地', detail: '中国上海' }
      ],
      jump_text: '查看详情',
      jump_uri: 'bilibili://browser/?url=https%3A%2F%2Fpassport.bilibili.com%2Faccount%2Fsecurity'
    })
  };

  const parsedNotice = parseBiliPrivateMessage(noticeRaw, '99999');
  assert.equal(parsedNotice.noticeCard?.title, '登录操作通知');
  assert.equal(parsedNotice.noticeCard?.text, '你的账号在新设备或平台登录成功');
  assert.deepEqual(parsedNotice.noticeCard?.modules, [
    { label: '设备/平台', value: '未知设备' },
    { label: '登录方式', value: '短信登录' },
    { label: '参考登录地', value: '中国上海' }
  ]);
  assert.deepEqual(parsedNotice.noticeCard?.actions, [
    { text: '查看详情', url: 'https://passport.bilibili.com/account/security' }
  ]);

  assert.equal(normalizeBiliJumpUrl('bilibili://video/BV1abc123'), 'https://www.bilibili.com/video/BV1abc123');
  assert.equal(normalizeBiliJumpUrl('bilibili://article/18275013'), 'https://www.bilibili.com/read/cv18275013');

  const selfText = parseBiliPrivateMessage(
    { sender_uid: 99999, msg_type: 1, msg_source: 4, timestamp: 1796511300, content: '{"content":"收到啦"}' },
    '99999'
  );
  assert.equal(selfText.isSelf, true);
  assert.equal(selfText.isAutoReply, false);
  assert.equal(selfText.text, '收到啦');

  const autoReplyMsg = parseBiliPrivateMessage(
    { sender_uid: 3493123760065282, msg_type: 1, msg_source: 8, timestamp: 1796511350, content: '{"content":"谢谢关注"}' },
    '99999'
  );
  assert.equal(autoReplyMsg.isAutoReply, true);
  assert.equal(autoReplyMsg.text, '谢谢关注');

  const imageMsg = parseBiliPrivateMessage(
    { sender_uid: 10086, msg_type: 2, timestamp: 1796511400, content: '{"url":"http://i0.hdslb.com/img.png"}' },
    '99999'
  );
  assert.equal(imageMsg.imageUrl, 'https://i0.hdslb.com/img.png');

  const recalled = parseBiliPrivateMessage({ sender_uid: 10086, msg_type: 5, timestamp: 1796511500, content: '' });
  assert.equal(recalled.text, '[该消息已撤回]');
});

test('parseCommentEmotePackages extracts pack iconUrl and sticker size metadata', () => {
  const packs = parseCommentEmotePackages([
    {
      text: 'Neuro sama收藏集',
      url: 'http://i0.hdslb.com/bfs/emote/pack.png',
      type: 3,
      emote: [
        { text: '[Neuro_开心]', url: 'http://i0.hdslb.com/bfs/emote/e1.png', meta: { size: 2 } }
      ]
    },
    {
      text: '颜文字',
      emote: [{ text: '(⌒▽⌒)', url: '' }]
    }
  ]);

  assert.equal(packs.length, 2);
  assert.equal(packs[0].iconUrl, 'https://i0.hdslb.com/bfs/emote/pack.png');
  assert.equal(packs[0].emote[0].isLarge, true);
  assert.equal(packs[1].emote[0].textOnly, true);
});

test('buildBiliReplyTarget maps top-level and nested comment replies correctly', () => {
  const topLevel = buildBiliReplyTarget({
    subject_id: 123456,
    business_id: 1,
    root_id: 0,
    source_id: 8888
  });
  assert.deepEqual(topLevel, { oid: '123456', type: 1, root: '8888', parent: '8888' });

  const nested = buildBiliReplyTarget({
    subject_id: 123456,
    business_id: 11,
    root_id: 7777,
    source_id: 8888
  });
  assert.deepEqual(nested, { oid: '123456', type: 11, root: '7777', parent: '8888' });

  assert.equal(buildBiliReplyTarget({ subject_id: 123 }), undefined);
});

test('BiliMessagePanel implements Bilibili cards, dual avatars, right quotes, paged emotes, and comment like', async () => {
  const panelSource = await readFile(new URL('../../src/bilibili/BiliMessagePanel.vue', import.meta.url), 'utf8');
  assert.match(panelSource, /<AppWindowFrame[\s\S]*window-id="bili-messages"/);
  assert.doesNotMatch(panelSource, /打开对话|<span>网页版<\/span>|aria-label="刷新消息"/);
  assert.match(panelSource, /bili-mc-video-share-card/);
  assert.match(panelSource, /bili-mc-dual-avatar/);
  assert.match(panelSource, /bili-mc-feed-right/);
  assert.match(panelSource, /bili-mc-sys-card/);
  assert.match(panelSource, /bili-mc-emote-tabs/);
  assert.match(panelSource, /handleToggleLike/);
  assert.doesNotMatch(panelSource, /#0f172a|#121212/i, 'must follow theme CSS variable rules without dark literals');

  const integrationsCss = await readFile(new URL('../../src/styles/workspace-integrations.css', import.meta.url), 'utf8');
  assert.doesNotMatch(integrationsCss, /\.bili-message-panel\s*\{[\s\S]*?340px/, 'legacy 340px width lock must be removed');
});
