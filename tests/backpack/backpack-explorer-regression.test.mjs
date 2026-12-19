import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { buildLibraryFolderTree } = await loadTsModule('src/backpack/backpack-helpers.ts');
const {
  toUnifiedPrompt,
  toUnifiedArticle,
  toUnifiedBook,
  getUnifiedItemExcerpt,
} = await loadTsModule('src/backpack/services/explorer-adapter.ts');
const {
  computeVisibleFolders,
  computeVisibleItems,
} = await loadTsModule('src/backpack/services/explorer-index.ts');

const sampleCategories = [
  { id: 'default', name: '默认', isBuiltin: true },
  { id: 'dev', name: '开发' },
  { id: 'ts', name: 'TypeScript', parentId: 'dev' },
];

const samplePrompts = [
  {
    id: 'p1',
    title: '代码审查模板',
    content: '请审查 {{file}} 的 {{issue}}',
    description: '用于 PR 审查',
    category: 'dev',
    tags: ['review', 'dev'],
    createdAt: 1000,
    updatedAt: 2000,
  },
  {
    id: 'p2',
    title: 'TS 类型体操',
    content: '解释 infer 用法',
    category: 'ts',
    tags: ['typescript'],
    createdAt: 1500,
    updatedAt: 3000,
  },
];

const sampleArticles = [
  {
    id: 'a1',
    title: 'Vue 虚拟滚动笔记',
    content: '只渲染视口内条目以减少 DOM 数量',
    sourceName: 'Blog',
    category: 'default',
    tags: ['perf'],
    createdAt: 1200,
    updatedAt: 2500,
  },
];

const sampleBooks = [
  {
    id: 'b1',
    title: '前端性能优化手册',
    updatedAt: 4000,
    items: [
      { title: 'MDN', url: 'https://developer.mozilla.org', note: '基础文档' },
      { title: 'web.dev', url: 'https://web.dev', note: 'Core Web Vitals' },
    ],
  },
];

test('explorer-adapter: converts prompts, articles, and books into unified items', () => {
  const promptItem = toUnifiedPrompt(samplePrompts[0]);
  assert.strictEqual(promptItem.key, 'prompt:p1');
  assert.strictEqual(promptItem.kind, 'prompt');
  assert.deepStrictEqual(promptItem.variables, ['file', 'issue']);
  assert.strictEqual(promptItem.typeLabel, '提示词模板 (2 变量)');

  const articleItem = toUnifiedArticle(sampleArticles[0]);
  assert.strictEqual(articleItem.key, 'article:a1');
  assert.strictEqual(articleItem.typeLabel, '文章 · Blog');

  const bookItem = toUnifiedBook(sampleBooks[0]);
  assert.strictEqual(bookItem.key, 'book:b1');
  assert.strictEqual(bookItem.sizeText, '2 项');
  assert.strictEqual(getUnifiedItemExcerpt(promptItem), '用于 PR 审查');
});

test('explorer-index: root section shows 4 library folders and aggregates items only when searching/filtering', () => {
  const promptTree = buildLibraryFolderTree(sampleCategories, samplePrompts);
  const articleTree = buildLibraryFolderTree(sampleCategories, sampleArticles);

  const rootFolders = computeVisibleFolders({
    section: 'root',
    search: '',
    sortKey: 'name',
    sortDir: 'asc',
    activePromptFolderId: null,
    activeArticleFolderId: null,
    promptFolderTree: promptTree,
    articleFolderTree: articleTree,
    promptCount: 2,
    articleCount: 1,
    stickerCount: 5,
    bookCount: 1,
  });
  assert.deepStrictEqual(
    rootFolders.map((f) => f.id),
    ['prompts', 'articles', 'stickers', 'books']
  );

  // 无搜索无标签时，root 不直接平铺文件
  const rootItemsEmpty = computeVisibleItems({
    section: 'root',
    search: '',
    activeTag: null,
    sortKey: 'date',
    sortDir: 'desc',
    activePromptFolderId: null,
    activeArticleFolderId: null,
    promptCategories: sampleCategories,
    articleCategories: sampleCategories,
    prompts: samplePrompts,
    articles: sampleArticles,
    books: sampleBooks,
  });
  assert.strictEqual(rootItemsEmpty.length, 0);

  // 搜索时跨提示词/文章/书籍聚合命中
  const rootSearch = computeVisibleItems({
    section: 'root',
    search: '虚拟滚动',
    activeTag: null,
    sortKey: 'date',
    sortDir: 'desc',
    activePromptFolderId: null,
    activeArticleFolderId: null,
    promptCategories: sampleCategories,
    articleCategories: sampleCategories,
    prompts: samplePrompts,
    articles: sampleArticles,
    books: sampleBooks,
  });
  assert.deepStrictEqual(rootSearch.map((i) => i.key), ['article:a1']);
});

test('explorer-index: preserves strict folder hierarchy unless searching or tag filtering', () => {
  const devDirectItems = computeVisibleItems({
    section: 'prompts',
    search: '',
    activeTag: null,
    sortKey: 'date',
    sortDir: 'desc',
    activePromptFolderId: 'dev',
    activeArticleFolderId: null,
    promptCategories: sampleCategories,
    articleCategories: sampleCategories,
    prompts: samplePrompts,
    articles: sampleArticles,
    books: sampleBooks,
  });
  // 子目录 ts 里的 p2 不应被扁平化进 dev
  assert.deepStrictEqual(devDirectItems.map((i) => i.id), ['p1']);

  // 按标签筛选时跨子目录命中
  const tagFiltered = computeVisibleItems({
    section: 'prompts',
    search: '',
    activeTag: 'typescript',
    sortKey: 'date',
    sortDir: 'desc',
    activePromptFolderId: 'dev',
    activeArticleFolderId: null,
    promptCategories: sampleCategories,
    articleCategories: sampleCategories,
    prompts: samplePrompts,
    articles: sampleArticles,
    books: sampleBooks,
  });
  assert.deepStrictEqual(tagFiltered.map((i) => i.id), ['p2']);
});
