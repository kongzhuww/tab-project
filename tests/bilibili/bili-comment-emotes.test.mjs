import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';
const { parseCommentEmotePackages } = await loadTsModule('src/bilibili/comment-emotes.ts');

test('kaomoji stay text while ordinary emotes keep their images', () => {
  const [kaomoji, pictures] = parseCommentEmotePackages([
    { text: '颜文字', emote: [{ text: '(°∀°)ﾉ', url: 'http://example.com/missing.png' }] },
    { text: '常用', emote: [{ text: '[doge]', url: 'http://example.com/doge.png' }] }
  ]);
  assert.equal(kaomoji.emote[0].textOnly, true);
  assert.equal(kaomoji.emote[0].text, '(°∀°)ﾉ');
  assert.equal(pictures.emote[0].textOnly, false);
  assert.equal(pictures.emote[0].url, 'https://example.com/doge.png');
});

test('failed images fall back to selectable text', async () => {
  const component = await readFile('src/bilibili/BiliSubscriptionPlayer.vue', 'utf8');
  assert.match(component, /@error="emote\.failed = true"/);
  assert.match(component, /<span v-else>\{\{ emote\.text \}\}<\/span>/);
  assert.match(component, /@click="insertEmote\(emote\.text\)"/);
});

test('getCommentEmotePackages retries after failure, deduplicates concurrent calls, and caches success', async () => {
  const { bilibiliService } = await loadTsModule('src/services/bilibili.service.ts');
  const originalFetch = globalThis.fetch;
  const requests = [];
  let mode = 'reject';
  let releasePending;

  globalThis.fetch = async (url, init) => {
    requests.push({ url, credentials: init?.credentials });
    if (mode === 'reject') {
      throw new Error('network down');
    }
    if (mode === 'error-code') {
      return {
        json: async () => ({ code: -101, message: 'not login' })
      };
    }
    if (mode === 'empty') {
      return {
        json: async () => ({ code: 0, data: { packages: [] } })
      };
    }
    await new Promise((resolve) => {
      releasePending = resolve;
    });
    return {
      json: async () => ({
        code: 0,
        data: {
          packages: [
            { text: '常用', emote: [{ text: '[doge]', url: 'http://example.com/doge.png' }] }
          ]
        }
      })
    };
  };

  try {
    // 失败、业务错误码、空列表均不得写入缓存，后续打开可重试
    assert.deepEqual(await bilibiliService.getCommentEmotePackages(), []);
    assert.equal(requests.length, 1);

    mode = 'error-code';
    assert.deepEqual(await bilibiliService.getCommentEmotePackages(), []);
    assert.equal(requests.length, 2);

    mode = 'empty';
    assert.deepEqual(await bilibiliService.getCommentEmotePackages(), []);
    assert.equal(requests.length, 3);

    // 并发调用共享同一个在途请求
    mode = 'success';
    const p1 = bilibiliService.getCommentEmotePackages();
    const p2 = bilibiliService.getCommentEmotePackages();
    assert.equal(requests.length, 4);
    assert.equal(requests[3].url, 'https://api.bilibili.com/x/emote/user/panel/web?business=reply');
    assert.equal(requests[3].credentials, 'include');

    releasePending();
    const [r1, r2] = await Promise.all([p1, p2]);
    assert.equal(r1.length, 1);
    assert.equal(r1[0].emote[0].url, 'https://example.com/doge.png');
    assert.deepEqual(r2, r1);
    assert.notEqual(r1, r2);
    assert.notEqual(r1[0], r2[0]);
    assert.notEqual(r1[0].emote, r2[0].emote);
    assert.notEqual(r1[0].emote[0], r2[0].emote[0]);

    // 单个调用方标记 failed = true 或修改包对象，不得污染并发返回值 r2 与后续缓存命中 r3
    r1[0].text = '已修改';
    r1[0].emote[0].failed = true;
    assert.equal(r2[0].text, '常用');
    assert.equal(r2[0].emote[0].failed, false);

    // 成功后复用内存缓存，不再发起请求，且新返回值仍为未污染的独立副本
    const r3 = await bilibiliService.getCommentEmotePackages();
    assert.equal(requests.length, 4);
    assert.equal(r3[0].text, '常用');
    assert.equal(r3[0].emote[0].failed, false);
    assert.notEqual(r3[0], r2[0]);
    assert.notEqual(r3[0].emote[0], r2[0].emote[0]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('BiliMessagePanel and BiliSubscriptionPlayer reuse bilibiliService.getCommentEmotePackages without local fetch or parsing', async () => {
  const [panel, player] = await Promise.all([
    readFile('src/bilibili/BiliMessagePanel.vue', 'utf8'),
    readFile('src/bilibili/BiliSubscriptionPlayer.vue', 'utf8')
  ]);

  for (const [name, source] of [['BiliMessagePanel.vue', panel], ['BiliSubscriptionPlayer.vue', player]]) {
    assert.match(source, /bilibiliService\.getCommentEmotePackages\(\)/, `${name} must call bilibiliService.getCommentEmotePackages()`);
    assert.doesNotMatch(source, /emote\/user\/panel\/web/, `${name} must not fetch emote panel endpoint directly`);
    assert.doesNotMatch(source, /parseCommentEmotePackages/, `${name} must not re-parse emote packages locally`);
  }
});
