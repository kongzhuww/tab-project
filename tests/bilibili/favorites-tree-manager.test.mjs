import test from "node:test";
import assert from "node:assert/strict";
import { loadTsModule } from "../helpers/load-ts.mjs";

const { BilibiliFavoritesTreeManager } = await loadTsModule("src/bilibili/favorites-tree-manager.ts");

test("flattenTree does not duplicate folders when their parent group is collapsed", () => {
  const manager = BilibiliFavoritesTreeManager.getInstance();
  const tree = {
    id: "root",
    type: "folder",
    children: [
      {
        id: "group-games",
        type: "folder",
        name: "游戏",
        children: [
          { id: "fav-1", type: "fav", name: "游戏-太吾绘卷", children: [] },
          { id: "fav-2", type: "fav", name: "游戏-极乐迪斯科", children: [] },
        ],
      },
      { id: "fav-3", type: "fav", name: "书籍", children: [] },
    ],
  };

  const allFolders = [
    { id: "fav-1", title: "游戏-太吾绘卷", media_count: 9 },
    { id: "fav-2", title: "游戏-极乐迪斯科", media_count: 17 },
    { id: "fav-3", title: "书籍", media_count: 33 },
    { id: "fav-collected", title: "追番合集", media_count: 5, isCollected: true },
  ];

  // Collapsed: child favs must NOT reappear at root level
  const collapsed = manager.flattenTree(tree, allFolders, new Set(["group-games"]), "");
  assert.deepEqual(
    collapsed.map((item) => [item.id, item.depth, item.group]),
    [
      ["group-games", 0, true],
      ["fav-3", 0, false],
      ["fav-collected", 0, false],
    ]
  );
  assert.equal(collapsed[0].count, 2);

  // Expanded: child favs appear once under the group
  const expanded = manager.flattenTree(tree, allFolders, new Set(), "fav-1");
  assert.deepEqual(
    expanded.map((item) => [item.id, item.depth, item.group, item.selected]),
    [
      ["group-games", 0, true, false],
      ["fav-1", 1, false, true],
      ["fav-2", 1, false, false],
      ["fav-3", 0, false, false],
      ["fav-collected", 0, false, false],
    ]
  );
});
