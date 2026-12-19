import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const lifecycle = await loadTsModule('src/ai-workspace/conversation-lifecycle.ts');

test('starred and pinned conversations do not consume active quota and are never auto-archived', () => {
  let list = [];
  for (let i = 0; i < 12; i++) {
    list = lifecycle.upsertConversationWithLifecycle(list, {
      id: `star-${i}`,
      title: `星标 ${i}`,
      updatedAt: i + 1,
      starred: true,
      pinned: i < 2,
    });
  }
  for (let i = 0; i < 50; i++) {
    list = lifecycle.upsertConversationWithLifecycle(list, {
      id: `reg-${i}`,
      title: `常规 ${i}`,
      updatedAt: 100 + i,
    });
  }

  const statsBefore = lifecycle.getConversationQuotaStats(list);
  assert.equal(statsBefore.starredCount, 12);
  assert.equal(statsBefore.activeRegular, 50);
  assert.equal(statsBefore.archivedCount, 0);

  // Adding a 51st regular conversation archives only the oldest regular item (reg-0), keeping all 12 starred active.
  list = lifecycle.upsertConversationWithLifecycle(list, {
    id: 'reg-50',
    title: '常规 50',
    updatedAt: 999,
  });

  const statsAfter = lifecycle.getConversationQuotaStats(list);
  assert.equal(statsAfter.activeRegular, 50);
  assert.equal(statsAfter.starredCount, 12);
  assert.equal(statsAfter.archivedCount, 1);
  assert.equal(list.find(c => c.id === 'reg-0')?.archived, true);
  assert.equal(list.some(c => c.id.startsWith('star-') && c.archived), false);
});

test('archived capacity trim only drops oldest unprotected archived items, never starred/pinned', () => {
  let list = [
    { id: 'star-archived', title: '星标老归档', updatedAt: 1, starred: true, archived: true },
    ...Array.from({ length: 6 }, (_, i) => ({
      id: `arch-${i}`,
      title: `归档 ${i}`,
      updatedAt: i + 10,
      archived: true,
    })),
  ];

  list = lifecycle.upsertConversationWithLifecycle(
    list,
    { id: 'fresh', title: '新对话', updatedAt: 1000 },
    { activeLimit: 2, archivedLimit: 4 }
  );

  assert.equal(list.some(c => c.id === 'star-archived'), true);
  assert.equal(list.some(c => c.id === 'arch-0'), false);
  assert.equal(list.some(c => c.id === 'arch-1'), false);
  assert.equal(list.filter(c => c.archived && !c.starred).length, 4);
});

test('applyConversationAnnotations supports starring, archiving, unarchiving, tags, and sourceUrl', () => {
  let list = [
    { id: 'a', title: 'B站视频摘要', updatedAt: 10, archived: true },
    { id: 'b', title: '常规 1', updatedAt: 20 },
    { id: 'c', title: '常规 2', updatedAt: 30 },
  ];

  list = lifecycle.applyConversationAnnotations(list, 'a', {
    starred: true,
    pinned: true,
    archived: false,
    tags: ['B站', 'Agent', 'B站'],
    sourceUrl: 'https://www.bilibili.com/video/BV1GJ411x7h7',
  }, { activeLimit: 2 });

  const restored = list.find(c => c.id === 'a');
  assert.equal(restored?.starred, true);
  assert.equal(restored?.pinned, true);
  assert.equal(Boolean(restored?.archived), false);
  assert.deepEqual(restored?.tags, ['B站', 'Agent']);
  assert.equal(restored?.sourceUrl, 'https://www.bilibili.com/video/BV1GJ411x7h7');
  // Since 'a' is protected, b and c remain active within activeLimit: 2
  assert.equal(list.filter(c => !c.archived).length, 3);
});

test('clearUnprotectedConversations protects starred and pinned items across archive and delete modes', () => {
  const base = [
    { id: 's1', title: '星标', updatedAt: 1, starred: true },
    { id: 'p1', title: '置顶', updatedAt: 2, pinned: true },
    { id: 'r1', title: '常规活跃', updatedAt: 3 },
    { id: 'r2', title: '常规已归档', updatedAt: 4, archived: true },
  ];

  const archivedActive = lifecycle.clearUnprotectedConversations(base, 'archive', 'active');
  assert.equal(archivedActive.find(c => c.id === 's1')?.archived, undefined);
  assert.equal(archivedActive.find(c => c.id === 'p1')?.archived, undefined);
  assert.equal(archivedActive.find(c => c.id === 'r1')?.archived, true);

  const deletedActive = lifecycle.clearUnprotectedConversations(base, 'delete', 'active');
  assert.deepEqual(deletedActive.map(c => c.id), ['s1', 'p1', 'r2']);

  const deletedAll = lifecycle.clearUnprotectedConversations(base, 'delete', 'all');
  assert.deepEqual(deletedAll.map(c => c.id), ['s1', 'p1']);
});

test('sortAndFilterConversations sorts pinned -> starred -> updatedAt and matches tags/sourceUrl', () => {
  const list = [
    { id: 'reg-new', title: '普通新', updatedAt: 300 },
    { id: 'star-old', title: '星标旧', updatedAt: 100, starred: true, tags: ['笔记'], sourceUrl: 'https://example.com/post-1' },
    { id: 'pin-mid', title: '置顶中', updatedAt: 200, pinned: true },
    { id: 'arch-1', title: '已归档', updatedAt: 400, archived: true, tags: ['旧资料'] },
  ];

  const active = lifecycle.sortAndFilterConversations(list, { filter: 'active' });
  assert.deepEqual(active.map(c => c.id), ['pin-mid', 'star-old', 'reg-new']);

  const starred = lifecycle.sortAndFilterConversations(list, { filter: 'starred' });
  assert.deepEqual(starred.map(c => c.id), ['pin-mid', 'star-old']);

  const byTag = lifecycle.sortAndFilterConversations(list, { filter: 'active', query: '笔记' });
  assert.deepEqual(byTag.map(c => c.id), ['star-old']);

  const byUrl = lifecycle.sortAndFilterConversations(list, { filter: 'active', query: 'post-1' });
  assert.deepEqual(byUrl.map(c => c.id), ['star-old']);

  const archived = lifecycle.sortAndFilterConversations(list, { filter: 'archived' });
  assert.deepEqual(archived.map(c => c.id), ['arch-1']);
});

test('use-native-agent and ConversationSidebar wire Antigravity-style star/archive/clear lifecycle', async () => {
  const [nativeSrc, sidebarSrc] = await Promise.all([
    readFile(new URL('../../src/ai-workspace/use-native-agent.ts', import.meta.url), 'utf8'),
    readFile(new URL('../../src/ai-workspace/ConversationSidebar.vue', import.meta.url), 'utf8'),
  ]);
  assert.match(nativeSrc, /upsertConversationWithLifecycle/);
  assert.doesNotMatch(nativeSrc, /已达 50 条上限/);
  assert.match(sidebarSrc, /toggleStarConversation/);
  assert.match(sidebarSrc, /toggleArchiveConversation/);
  assert.match(sidebarSrc, /clearRegularConversations/);
});
