import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { parseBiliRichText } = await loadTsModule('src/bilibili/rich-text.ts');
const { BilibiliService } = await loadTsModule('src/services/bilibili.service.ts');

test('rich-text parser extracts bare domain links and preserves standard protocols', () => {
  const parse = parseBiliRichText;

  // 1. 标准带协议链接
  const r1 = parse('欢迎访问 https://github.com/kongzhuww 仓库！');
  const link1 = r1.find(t => t.type === 'link');
  assert.equal(link1?.url, 'https://github.com/kongzhuww');
  assert.equal(link1?.text, 'https://github.com/kongzhuww');

  // 2. 裸域名链接 (如 bilibili.com, github.com 等)
  const r2 = parse('传送门在这里 bilibili.com/video/BV1xx411c7mD 记得三连');
  const link2 = r2.find(t => t.type === 'link');
  assert.equal(link2?.url, 'https://bilibili.com/video/BV1xx411c7mD');
  assert.equal(link2?.text, 'bilibili.com/video/BV1xx411c7mD');

  // 3. BV号识别
  const r3 = parse('请参考 BV1xx411c7mD 讲解');
  const link3 = r3.find(t => t.type === 'link');
  assert.equal(link3?.url, 'https://www.bilibili.com/video/BV1xx411c7mD');

  // 4. 带空格的动态/装扮表情短码识别
  const emoteUrl = 'https://i0.hdslb.com/bfs/garb/neuro-heart.png';
  const r4 = parse(
    '[Neuro sama动态表情包_比心][Neuro sama动态表情包_比心]',
    { '[Neuro sama动态表情包_比心]': emoteUrl }
  );
  assert.equal(r4.filter(t => t.type === 'emote').length, 2);
  assert.equal(r4[0].url, emoteUrl);

  // 5. @提及（有 mid 直达主页，无 mid 走 UP 搜索），且不误伤邮箱
  const r5 = parse(
    '回复 @晚秋Wan-chiu :@NeuroSama 联系 test@example.com [Neuro sama动态表情包_比心]',
    { '[Neuro sama动态表情包_比心]': emoteUrl },
    { '晚秋Wan-chiu': '123456' }
  );
  const mentions = r5.filter(t => t.type === 'mention');
  assert.equal(mentions.length, 2);
  assert.equal(mentions[0].text, '@晚秋Wan-chiu');
  assert.equal(mentions[0].uname, '晚秋Wan-chiu');
  assert.equal(mentions[0].mid, '123456');
  assert.equal(mentions[0].url, 'https://space.bilibili.com/123456');
  assert.equal(mentions[1].text, '@NeuroSama');
  assert.equal(mentions[1].uname, 'NeuroSama');
  assert.equal(mentions[1].mid, undefined);
  assert.equal(mentions[1].url, 'https://search.bilibili.com/upuser?keyword=NeuroSama');
  assert.equal(r5.some(t => t.type === 'emote' && t.url === emoteUrl), true);
  assert.equal(r5.some(t => t.type === 'text' && t.text.includes('test@example.com')), true);
});

test('B站评论解析注入置顶评论并排在第一项', async () => {
  const payload = {
    code: 0,
    data: {
      top: {
        rpid: 9999,
        mid: 1001,
        member: { uname: 'UP主置顶人', avatar: 'http://face.png' },
        content: {
          message: '这是置顶留言 @晚秋Wan-chiu [Neuro sama动态表情包_比心]',
          emote: {
            '[Neuro sama动态表情包_比心]': { url: 'http://i0.hdslb.com/bfs/emote/neuro.png' }
          },
          members: [{ mid: 556677, uname: '晚秋Wan-chiu' }]
        },
        replies: [
          {
            rpid: 8888,
            mid: 3003,
            member: { uname: '楼中楼路人', avatar: 'http://face3.png' },
            content: {
              message: '回复 @UP主置顶人 : [doge]',
              emote: { '[doge]': { url: 'http://i0.hdslb.com/bfs/emote/doge.png' } },
              at_name_to_mid: { 'UP主置顶人': 1001 }
            },
            ctime: 1700000005,
            like: 5
          }
        ],
        ctime: 1700000000,
        like: 50
      },
      replies: [
        {
          rpid: 1001,
          mid: 2002,
          member: { uname: '普通热评人', avatar: 'http://face2.png' },
          content: { message: '普通留言' },
          ctime: 1700000010,
          like: 20
        }
      ],
      page: { count: 2 }
    }
  };

  const api = Object.create(BilibiliService.prototype);
  api.api = async () => payload.data;

  const res = await api.getVideoComments('123456', 1, 20);
  assert.equal(res.comments.length, 2);
  assert.equal(res.comments[0].rpid, 9999);
  assert.equal(res.comments[0].isTop, true);
  assert.equal(res.comments[0].uname, 'UP主置顶人');
  assert.equal(
    res.comments[0].emotes['[Neuro sama动态表情包_比心]'],
    'https://i0.hdslb.com/bfs/emote/neuro.png'
  );
  assert.equal(res.comments[0].mentions['晚秋Wan-chiu'], '556677');
  assert.equal(res.comments[0].replies[0].emotes['[doge]'], 'https://i0.hdslb.com/bfs/emote/doge.png');
  assert.equal(res.comments[0].replies[0].mentions['UP主置顶人'], '1001');
  assert.equal(res.comments[1].rpid, 1001);
  assert.equal(res.comments[1].isTop, false);
});

test('BiliRichText intercepts @mention clicks with mid to open local UP preview', async () => {
  const richTextVue = await fs.readFile(path.resolve('src/bilibili/BiliRichText.vue'), 'utf8');
  assert.match(richTextVue, /bilibiliChannelService\.showUpRecentVideosPreview\(/);
  assert.match(richTextVue, /LogicWeaverBiliUpPreview/);
  assert.match(richTextVue, /tok\.type !== "mention" \|\| !tok\.mid/);
  assert.match(richTextVue, /draggable="false"/);
  assert.match(richTextVue, /getSelection\?\.\(\)\?\.toString\(\)/);
});

test('rich-text parser keeps adjacent Bilibili and GitHub links separate across fullwidth punctuation and pipes', () => {
  const samples = [
    '(https://space.bilibili.com/263821388）｜https://github.com/RMvdesi/obsidian-prism',
    '(https://space.bilibili.com/263821388) ｜ https://github.com/RMvdesi/obsidian-prism',
    'https://space.bilibili.com/263821388|https://github.com/RMvdesi/obsidian-prism',
    'https://www.bilibili.com/video/BV1xx411c7mDhttps://github.com/RMvdesi/obsidian-prism'
  ];

  for (const sample of samples) {
    const links = parseBiliRichText(sample).filter(t => t.type === 'link');
    assert.equal(links.length, 2, `Expected 2 separate links for: ${sample}`);
    assert.match(links[0].url, /^https:\/\/(?:space|www)\.bilibili\.com\//);
    assert.equal(links[1].url, 'https://github.com/RMvdesi/obsidian-prism');
  }

  const ghPrefix = parseBiliRichText('GitHub: github.com/RMvdesi/obsidian-prism').filter(t => t.type === 'link');
  assert.equal(ghPrefix.length, 1);
  assert.equal(ghPrefix[0].url, 'https://github.com/RMvdesi/obsidian-prism');
});

test('page copy policy allows drag selection and copy inside comment regions while keeping cards protected', async () => {
  const policy = await fs.readFile(path.resolve('src/core/page-copy-policy.ts'), 'utf8');
  const policyCss = await fs.readFile(path.resolve('src/core/page-copy-policy.css'), 'utf8');
  const [miniPlayer, theaterDialog, subPlayer] = await Promise.all([
    fs.readFile(path.resolve('src/bilibili/BiliMiniPlayer.vue'), 'utf8'),
    fs.readFile(path.resolve('src/bilibili/BiliTheaterDialog.vue'), 'utf8'),
    fs.readFile(path.resolve('src/bilibili/BiliSubscriptionPlayer.vue'), 'utf8')
  ]);

  assert.match(policy, /\.bili-mini-comments-body/);
  assert.match(policy, /\.allow-copy/);
  assert.match(policy, /isSelectionCopyAllowed/);
  assert.match(policyCss, /\.lw-display-copy-disabled \.allow-copy \*/);
  assert.match(miniPlayer, /class="bili-mini-comments-body allow-copy"/);
  assert.match(theaterDialog, /class="bili-theater-comments-list allow-copy"/);
  assert.match(subPlayer, /class="bili-mini-comments-body bili-sub-comments-body allow-copy"/);
});

test('resolveBiliPlayStream notifies onStreamReady before slow view metadata resolves and players defer comments/subtitles', async () => {
  const { resolveBiliPlayStream } = await loadTsModule('src/services/bilibili-playback.ts');
  let releaseView;
  const viewGate = new Promise(resolve => { releaseView = resolve; });
  const events = [];

  const deps = {
    async api(url) {
      if (url.includes('/x/player/playurl')) {
        events.push('playurl');
        return {
          quality: 64,
          accept_quality: [64, 32],
          accept_description: ['720P', '480P'],
          durl: [{ url: 'https://upos-sz-mirrorcos.bilivideo.com/test.mp4' }]
        };
      }
      if (url.includes('/x/web-interface/view')) {
        await viewGate;
        events.push('view');
        return {
          bvid: 'BV1fastStart1',
          aid: 12345,
          cid: 67890,
          title: 'Fast Video',
          pages: [{ cid: 67890, page: 1, part: 'P1', duration: 30 }]
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    },
    async getWbiKeys() {
      return { ik: 'a', sk: 'b' };
    },
    resetWbiKeysCache() {}
  };

  let earlyReady = null;
  const pending = resolveBiliPlayStream(
    deps,
    { bvid: 'BV1fastStart1', cid: 67890 },
    1,
    undefined,
    (partial) => {
      earlyReady = partial;
      events.push('early-ready');
    }
  );

  await new Promise(resolve => setTimeout(resolve, 20));
  assert.ok(earlyReady, 'Stream URL should be surfaced as soon as playurl finishes without waiting for view metadata');
  assert.equal(earlyReady.sources[0], 'https://upos-sz-mirrorcos.bilivideo.com/test.mp4');
  assert.ok(events.includes('early-ready'));
  assert.ok(!events.includes('view'));

  releaseView();
  const full = await pending;
  assert.equal(full.aid, 12345);
  assert.equal(full.sources[0], 'https://upos-sz-mirrorcos.bilivideo.com/test.mp4');

  const [theaterStore, subPlayer] = await Promise.all([
    fs.readFile(path.resolve('src/bilibili/theater-store.ts'), 'utf8'),
    fs.readFile(path.resolve('src/bilibili/BiliSubscriptionPlayer.vue'), 'utf8')
  ]);
  assert.match(theaterStore, /afterMediaPlaybackStarts\(/);
  assert.match(theaterStore, /if \(state\.srtDrawerOpen && !state\.srtLines\.length && !state\.srtLoading\)/);
  assert.match(subPlayer, /afterMediaPlaybackStarts\(/);
});

test('comment parser preserves like/dislike action and comment-actions toggles reactions optimistically with rollback', async () => {
  const { parseBiliCommentsPayload } = await loadTsModule('src/bilibili/comment-and-danmaku-parser.ts');
  const parsed = parseBiliCommentsPayload({
    replies: [
      {
        rpid: 101,
        mid: 1,
        action: 1,
        like: 39,
        rcount: 2,
        ctime: 1700000000,
        member: { uname: 'UserA', avatar: '' },
        content: { message: 'hello' },
        replies: [
          {
            rpid: 102,
            mid: 2,
            action: 2,
            like: 3,
            ctime: 1700000010,
            member: { uname: 'UserB', avatar: '' },
            content: { message: 'sub' }
          }
        ]
      }
    ],
    page: { count: 1 }
  }, 1, 20);
  assert.equal(parsed.comments[0].action, 1);
  assert.equal(parsed.comments[0].replies[0].action, 2);

  const esbuild = await import('esbuild');
  const bundle = await esbuild.build({
    stdin: {
      contents: `
        export { bilibiliService } from './src/services/bilibili.service.ts';
        export { toggleCommentReaction, openCommentReplyDialog } from './src/bilibili/comment-actions.ts';
        export { biliCommentReplyController, biliCommentReplyState, computeRightDockPosition, serializeBiliReplyNodes } from './src/bilibili/comment-reply-store.ts';
      `,
      resolveDir: path.resolve('.'),
      loader: 'ts'
    },
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'node',
    target: 'node20',
    external: ['node:*']
  });
  const mod = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

  const calls = [];
  let nextResult = { ok: true };
  mod.bilibiliService.reactToVideoComment = async (aid, rpid, kind, active) => {
    calls.push({ aid, rpid, kind, active });
    return nextResult;
  };
  mod.bilibiliService.getUserNav = async () => ({ isLogin: true, mid: 1, uname: 'Me', face: 'https://example.com/me.png', level: 6 });

  const item = { id: '101', likeCount: 39, likeAction: 0 };
  assert.equal(await mod.toggleCommentReaction(item, '999', 'like'), true);
  assert.equal(item.likeAction, 1);
  assert.equal(item.likeCount, 40);

  // Switching from like to hate clears likeCount
  assert.equal(await mod.toggleCommentReaction(item, '999', 'hate'), true);
  assert.equal(item.likeAction, 2);
  assert.equal(item.likeCount, 39);

  // Failed request rolls back state
  nextResult = { ok: false, reason: '风控拦截' };
  let capturedError = '';
  assert.equal(await mod.toggleCommentReaction(item, '999', 'hate', (msg) => { capturedError = msg; }), false);
  assert.equal(item.likeAction, 2);
  assert.equal(item.likeCount, 39);
  assert.equal(capturedError, '风控拦截');

  // Test reply window submission (main comment & sub-reply prefix)
  const postCalls = [];
  mod.bilibiliService.postVideoComment = async (params) => {
    postCalls.push(params);
    return {
      ok: true,
      reply: {
        rpid: 555,
        mid: 1,
        uname: 'Me',
        avatar: '',
        message: params.message,
        timeText: '刚刚',
        like: 0,
        action: 0
      }
    };
  };

  const rootComment = { id: '101', likeCount: 39, likeAction: 2, replyCount: 1, replies: [] };
  mod.openCommentReplyDialog({
    aid: '999',
    bvid: 'BV1test',
    rootComment,
    rootUserName: 'UserA',
    rootMessage: 'hello',
    subReply: { id: '102', userName: 'UserB', message: 'sub' }
  });
  assert.equal(mod.biliCommentReplyState.isOpen, true);
  assert.equal(mod.biliCommentReplyState.isSubReply, true);
  mod.biliCommentReplyState.draft = '支持一下 [doge]';
  assert.equal(await mod.biliCommentReplyController.submit(), true);
  assert.equal(mod.biliCommentReplyState.isOpen, false);
  assert.equal(postCalls.length, 1);
  assert.equal(postCalls[0].root, '101');
  assert.equal(postCalls[0].parent, '102');
  assert.equal(postCalls[0].message, '回复 @UserB :支持一下 [doge]');
  assert.equal(rootComment.replyCount, 2);
  assert.equal(rootComment.replies.length, 1);
  assert.equal(rootComment.replies[0].id, '555');

  const c = mod.biliCommentReplyController;
  for (const result of [{ ok: true }, { ok: false, reason: 'old' }, new Error('offline')]) {
    const old = Promise.withResolvers();
    const fresh = Promise.withResolvers();
    mod.bilibiliService.postVideoComment = ({ aid }) => aid === '1' ? old.promise : fresh.promise;
    c.open({ aid: '1', parentRpid: '11' });
    c.state.draft = 'first';
    const first = c.submit();
    c.close();
    let callbacks = 0;
    c.open({ aid: '2', parentRpid: '22', onSuccess: () => callbacks++ });
    c.state.draft = 'second';
    const second = c.submit();
    if (result instanceof Error) old.reject(result);
    else old.resolve(result);
    await first;
    assert.equal(callbacks, 0);
    assert.equal(c.state.error, '');
    assert.equal(c.state.sending, true);
    assert.equal(c.state.draft, 'second');
    c.state.draft = 'new text';
    fresh.resolve({ ok: true });
    await second;
    assert.equal(callbacks, 1);
    assert.equal(c.state.isOpen, true);
    assert.equal(c.state.draft, 'new text');
    assert.equal(c.state.sending, false);
    c.close();
  }

  const serialized = mod.serializeBiliReplyNodes([
    { nodeType: 3, textContent: '哈哈 ' },
    { nodeType: 1, tagName: 'IMG', alt: '[MyGO_啧]', getAttribute: (k) => (k === 'data-emote' ? '[MyGO_啧]' : '') },
    { nodeType: 1, tagName: 'BR' },
    { nodeType: 3, textContent: '不错' }
  ]);
  assert.equal(serialized, '哈哈 [MyGO_啧]\n不错');
});

test('UP preview isolates pending writes and ignores late relationship snapshots', async () => {
  const { build } = await import('esbuild');
  const bundle = await build({ entryPoints: ['src/bilibili/up-preview-store.ts'], bundle: true,
    write: false, format: 'esm', platform: 'node' });
  const { biliUpPreviewController: c } = await import('data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
  for (const action of ['toggleBlock', 'toggleFollow']) {
    const pending = Promise.withResolvers();
    c.open({ mid: '1', followed: false }, () => pending.promise, { onBlock: () => pending.promise });
    const first = c[action]();
    const fresh = Promise.withResolvers();
    let followCalls = 0;
    c.open({ mid: '2', followed: true, followerCount: 10 }, () => ++followCalls, { onBlock: () => fresh.promise });
    const second = c.toggleBlock();
    await c.toggleFollow();
    assert.equal(followCalls, 0);
    pending.resolve(true);
    await first;
    assert.equal(c.state.blockSubmitting, true);
    assert.equal(c.state.blocked, false);
    assert.equal(c.state.followed, true);
    assert.equal(c.state.followerCount, 10);
    fresh.resolve(true);
    await second;
    c.update({ followed: true, blocked: false, name: 'current' });
    assert.equal(c.state.name, 'current');
    assert.equal(c.state.followed, false);
    assert.equal(c.state.blocked, true);
    assert.equal(c.state.followerCount, 9);
    c.close();
  }
});

test('reply window and comment action bars are wired across players without @ or image controls', async () => {
  const [replyWin, overlays, biliWorkspace, mini, theater, sub] = await Promise.all([
    fs.readFile(path.resolve('src/bilibili/BiliCommentReplyWindow.vue'), 'utf8'),
    fs.readFile(path.resolve('src/layout/AppOverlays.vue'), 'utf8'),
    fs.readFile(path.resolve('src/bilibili/BilibiliWorkspace.vue'), 'utf8'),
    fs.readFile(path.resolve('src/bilibili/BiliMiniPlayer.vue'), 'utf8'),
    fs.readFile(path.resolve('src/bilibili/BiliTheaterDialog.vue'), 'utf8'),
    fs.readFile(path.resolve('src/bilibili/BiliSubscriptionPlayer.vue'), 'utf8')
  ]);

  assert.match(replyWin, /:close-on-outside="false"/);
  assert.match(replyWin, /getCommentEmotePackages/);
  assert.match(replyWin, /contenteditable="true"/);
  assert.match(replyWin, /bili-reply-inline-emote/);
  assert.doesNotMatch(replyWin, /type="file"|同时转发到我的动态/);
  assert.match(overlays, /BiliCommentReplyWindow/);
  assert.match(biliWorkspace, /BiliCommentReplyWindow/);
  for (const player of [mini, theater, sub]) {
    assert.match(player, /<BiliCommentActionsBar/);
  }
});
