import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const {
  isRestrictedWebUrl,
  cleanExtractedPageText,
  normalizeBasePageUrl,
  computePageContextFingerprint,
  readActivePageContext,
  buildSidepanelAiPrompt,
  trimApiHistoryMessages,
  buildPiCrossPageHandoff
} = await loadTsModule('src/sidepanel/page-context.ts');
const {
  parseBrowserActionFromReply,
  isMutatingBrowserAction,
  isElementLabelMatch,
  formatInteractiveElementsForPrompt,
  executeBrowserAction
} = await loadTsModule('src/sidepanel/browser-agent.ts');

test('isRestrictedWebUrl blocks browser internal pages and web stores while allowing regular web pages', () => {
  assert.equal(isRestrictedWebUrl('chrome://extensions'), true);
  assert.equal(isRestrictedWebUrl('chrome-extension://abc/newtab.html'), true);
  assert.equal(isRestrictedWebUrl('https://chromewebstore.google.com/detail/xyz'), true);
  assert.equal(isRestrictedWebUrl('https://github.com/kongzhuww/tab-project'), false);
  assert.equal(isRestrictedWebUrl('http://127.0.0.1:8080/'), false);
});

test('readActivePageContext handles restricted pages gracefully and extracts web page content', async (t) => {
  const before = globalThis.chrome;
  t.after(() => { globalThis.chrome = before; });

  const restricted = await readActivePageContext({ id: 1, url: 'chrome://settings', title: 'Settings' });
  assert.equal(restricted.ok, false);
  assert.equal(restricted.restricted, true);

  globalThis.chrome = {
    scripting: {
      async executeScript() {
        return [
          {
            result: {
              title: 'Example Article',
              url: 'https://example.com/post',
              selection: 'selected snippet',
              text: 'Line 1\n\n\n\nLine 2   with spaces'
            }
          }
        ];
      }
    }
  };

  const ctx = await readActivePageContext({ id: 2, url: 'https://example.com/post', title: 'Example' });
  assert.equal(ctx.ok, true);
  assert.equal(ctx.title, 'Example Article');
  assert.equal(ctx.selection, 'selected snippet');
  assert.equal(ctx.textContent, 'Line 1\n\nLine 2 with spaces');
});

test('buildSidepanelAiPrompt includes page context only when attachPage is true', () => {
  const ctx = {
    ok: true,
    title: 'Docs',
    url: 'https://example.com/docs',
    selection: 'key part',
    textContent: 'Full body text',
    charCount: 14
  };
  const withPage = buildSidepanelAiPrompt('总结一下', ctx, true);
  assert.ok(withPage.includes('https://example.com/docs'));
  assert.ok(withPage.includes('key part'));
  assert.ok(withPage.includes('Full body text'));
  assert.ok(withPage.includes('总结一下'));

  const withoutPage = buildSidepanelAiPrompt('总结一下', ctx, false);
  assert.equal(withoutPage, '总结一下');
  assert.equal(cleanExtractedPageText('a'.repeat(50), 10), 'aaaaaaaaaa…');
});

test('parseBrowserActionFromReply parses valid actions, rejects javascript URLs, and classifies mutating actions', () => {
  const openRes = parseBrowserActionFromReply(
    '好的，我来为你打开 GitHub。\n```browser-action\n{"action":"open_tab","url":"https://github.com/","continue":true}\n```'
  );
  assert.equal(openRes.action?.action, 'open_tab');
  assert.equal(openRes.action?.url, 'https://github.com/');
  assert.equal(openRes.action?.continue, true);
  assert.equal(openRes.cleanText, '好的，我来为你打开 GitHub。');
  assert.equal(isMutatingBrowserAction(openRes.action), false);

  const badUrl = parseBrowserActionFromReply('```browser-action\n{"action":"open_tab","url":"javascript:alert(1)"}\n```');
  assert.equal(badUrl.action, null);

  const clickRes = parseBrowserActionFromReply('```browser-action\n{"action":"click","id":3,"reason":"点击搜索"}\n```');
  assert.equal(clickRes.action?.action, 'click');
  assert.equal(clickRes.action?.id, 3);
  assert.equal(isMutatingBrowserAction(clickRes.action), true);

  const formatted = formatInteractiveElementsForPrompt([
    { id: 1, tag: 'input', type: 'text', placeholder: '搜索', text: '' },
    { id: 2, tag: 'button', text: '提交' }
  ]);
  assert.ok(formatted.includes('[1] input(type=text, placeholder="搜索")'));
  assert.ok(formatted.includes('[2] button "提交"'));
});

test('executeBrowserAction supports open_tab and switch_tab', async (t) => {
  const before = globalThis.chrome;
  t.after(() => { globalThis.chrome = before; });

  const created = [];
  const updated = [];
  globalThis.chrome = {
    tabs: {
      async create(opts) { created.push(opts); },
      async query() {
        return [{ id: 42, title: 'GitHub Dashboard', url: 'https://github.com/', windowId: 7 }];
      },
      async update(id, opts) { updated.push({ id, opts }); }
    },
    windows: {
      async update() {}
    }
  };

  const r1 = await executeBrowserAction({ action: 'open_tab', url: 'https://github.com/' });
  assert.equal(r1.ok, true);
  assert.equal(created[0].url, 'https://github.com/');

  const r2 = await executeBrowserAction({ action: 'switch_tab', query: 'github' });
  assert.equal(r2.ok, true);
  assert.equal(updated[0].id, 42);
  assert.equal(updated[0].opts.active, true);
});

test('isElementLabelMatch guards against DOM drift while allowing whitespace variations', () => {
  assert.equal(isElementLabelMatch('点赞 (Q)', '点赞  (Q)'), true);
  assert.equal(isElementLabelMatch('点赞', '点赞 (Q)'), true);
  assert.equal(isElementLabelMatch('点赞 (Q)', '【人工智能】清华教授带你从理论到落地'), false);
  assert.equal(isElementLabelMatch('', '任意按钮'), true);
});

test('executeBrowserAction rejects mismatched target labels instead of clicking wrong element', async (t) => {
  const before = globalThis.chrome;
  t.after(() => { globalThis.chrome = before; });

  globalThis.chrome = {
    tabs: {
      async query() {
        return [{ id: 10, url: 'https://www.bilibili.com/video/BV1xx' }];
      }
    },
    scripting: {
      async executeScript() {
        return [{ result: { ok: false, mismatch: true, label: '【人工智能】推荐视频', openUrl: '', x: 0, y: 0, clickedInDom: false } }];
      }
    }
  };

  const result = await executeBrowserAction({ action: 'click', id: 22, expectedText: '点赞 (Q)' });
  assert.equal(result.ok, false);
  assert.match(result.summary, /页面元素已变化/);
});

test('page context fingerprint and omitBody prevent duplicate body injection on same page', () => {
  const ctxA = {
    ok: true,
    title: 'Video Page',
    url: 'https://www.bilibili.com/video/BV1xx#reply',
    selection: '',
    textContent: '这是一段视频页面简介正文',
    charCount: 11
  };
  const ctxASame = {
    ...ctxA,
    url: 'https://www.bilibili.com/video/BV1xx#top'
  };
  const ctxB = {
    ...ctxA,
    url: 'https://www.bilibili.com/video/BV2yy'
  };

  assert.equal(normalizeBasePageUrl(ctxA.url), 'https://www.bilibili.com/video/BV1xx');
  assert.equal(computePageContextFingerprint(ctxA), computePageContextFingerprint(ctxASame));
  assert.notEqual(computePageContextFingerprint(ctxA), computePageContextFingerprint(ctxB));

  const fullPrompt = buildSidepanelAiPrompt('总结一下', ctxA, true);
  assert.match(fullPrompt, /页面正文节选/);
  assert.match(fullPrompt, /这是一段视频页面简介正文/);

  const dedupPrompt = buildSidepanelAiPrompt('再帮我点赞', ctxA, true, { omitBody: true });
  assert.doesNotMatch(dedupPrompt, /这是一段视频页面简介正文/);
  assert.match(dedupPrompt, /不重复发送/);
});

test('trimApiHistoryMessages bounds history window and buildPiCrossPageHandoff summarizes cleanly', () => {
  const history = Array.from({ length: 20 }, (_, i) => ({
    role: i % 2 === 0 ? 'user' : 'assistant',
    content: `消息 ${i + 1}`,
    incomplete: false
  }));
  history.push({ role: 'assistant', content: '未完成', incomplete: true });

  const trimmed = trimApiHistoryMessages(history, 16);
  assert.equal(trimmed.length, 16);
  assert.equal(trimmed[0].content, '消息 5');
  assert.equal(trimmed[15].content, '消息 20');

  const handoff = buildPiCrossPageHandoff(history);
  assert.match(handoff, /跨网页对话简要衔接/);
  assert.match(handoff, /消息 20/);
  assert.doesNotMatch(handoff, /未完成/);
});
