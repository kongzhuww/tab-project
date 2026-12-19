import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = p => readFile(new URL('../../' + p, import.meta.url), 'utf8');

test('GitHub Star and whole-site searches use separate SDK fields and independent actions', async () => {
  const github = await read('src/github/GitHubWorkspaceCard.vue');
  assert.match(github, /v-model="globalSearchText"\s+input-id="gh-global-top-search-input"[\s\S]*?@enter="submitGlobalSearch"/);
  assert.match(github, /v-model="searchText"\s+input-id="gh-search-input"[\s\S]*?@enter="submitStarSearch"/);
  assert.match(github, /function submitStarSearch\([\s\S]*?gitHubService\.setSearchQuery\(searchText\.value/);
  assert.match(github, /function submitGlobalSearch\([\s\S]*?globalSearchText\.value[\s\S]*?switchChannel\("search"\)/);
  assert.doesNotMatch(github, /setSearchScope|gh-star-scope/);
});

test('GitHub adopts workspace controls without switching Bilibili to the new markup', async () => {
  assert.match(await read('src/bilibili/BiliHeroSearchBar.vue'), /<form class="card-fullscreen-bili-searchbar"/);
  assert.doesNotMatch(await read('src/bilibili/BiliFavoritesPane.vue'), /<WorkspaceFolderCover/);
  const hero = await read('src/github/GitHubHero.vue');
  assert.match(hero, /<WorkspaceFolderCover[^>]*id="gh-hero-cover"/);
  assert.doesNotMatch(hero, /gh-hero-desc/);
});
