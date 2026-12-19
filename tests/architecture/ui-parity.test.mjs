import test from "node:test";
import assert from "node:assert/strict";
import { linkedSearchAvailable } from "../../src/sdk/search-module-policy.ts";
import { snapshotMemberships, restoreUnchangedMemberships } from "../../src/github/batch-group-undo.ts";
import { clockFonts, menuFontOptions, normalizeMenuFont } from "../../src/sdk/ui/font-presets.ts";
import { normalizeRepoName } from "../../src/github/locate-star.ts";

test("linked search modes follow the correct module without affecting unrelated modes", () => {
  const enabled = new Set(["card-github", "home-github", "daily-bilibili", "music", "home-player"]);
  const available = mode => linkedSearchAvailable(mode, key => enabled.has(key));
  assert.equal(available("github"), true);
  enabled.delete("home-github");
  assert.equal(available("github"), false);
  assert.equal(available("bilibili"), true);
  enabled.delete("daily-bilibili");
  assert.equal(available("bilibili"), false);
  assert.equal(available("web"), true);
  assert.equal(available("qcc"), true);
  enabled.delete("home-player");
  assert.equal(available("netease"), false);
});

test("batch undo restores only the entries unchanged since that batch", () => {
  const before = snapshotMemberships({ "a/one": ["a"], "a/two": [] }, ["a/ONE", "a/two", "a/three"]);
  const after = snapshotMemberships({ "a/one": ["b", "a"], "a/two": ["b"], "a/three": ["b"] }, ["a/one", "a/two", "a/three"]);
  const live = { "a/one": ["b", "a"], "a/two": ["later"], "a/three": ["b"], "otro/repo": ["other"] };
  assert.equal(restoreUnchangedMemberships(live, before, after, new Set(["a", "b", "later", "other"])), 2);
  assert.deepEqual(live, { "a/one": ["a"], "a/two": ["later"], "otro/repo": ["other"] });
  assert.equal(restoreUnchangedMemberships({ "a/one": ["a","b"] }, before, after, new Set(["b"])), 0);
});

test("clock and menu expose the same eight IDs, including system", () => {
  const menu = menuFontOptions(true);
  assert.equal(menu.length, 8);
  assert.deepEqual(new Set(menu.map(item => item.value)), new Set(clockFonts.map(item => item.id)));
  assert.equal(menu.filter(item => item.label.includes("不推荐")).length, 5);
  assert.equal(normalizeMenuFont("invalid"), "system");
});

test("repository location accepts only a repository name, not an arbitrary URL", () => {
  assert.equal(normalizeRepoName("Owner/Repo.js"), "owner/repo.js");
  for (const bad of ["https://github.com/owner/repo", "owner/..", "owner/a/tree/main", "../repo", "owner/repo?x=1"]) assert.equal(normalizeRepoName(bad), null);
});
