import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { buildGitHubRepoMoveTree } = await loadTsModule('src/github/github-move-tree.ts');
const { pruneMoveTree } = await loadTsModule('src/launcher/move-tree.ts');

test('buildGitHubRepoMoveTree builds flat-root folder & container tree without section wrapper', () => {
  const tree = buildGitHubRepoMoveTree({
    lists: [
      { id: '1', name: '工具' },
      { id: '2', name: '工具/3d建模' },
      { id: '3', name: '工具/声音' },
      { id: 'c1', name: '具身智能', kind: 'container' },
      { id: '4', name: '机械臂', parentId: 'c1' },
      { id: '5', name: 'VLA', parentId: 'c1' },
      { id: '6', name: '孤儿/子项' },
    ],
    currentNames: ['工具/声音'],
  });

  assert.deepEqual(
    tree.map((n) => n.name),
    ['工具', '具身智能', '孤儿/子项'],
  );

  const tools = tree[0];
  assert.equal(tools.selectable, true);
  assert.equal(tools.disabled, false);
  assert.deepEqual(
    tools.children.map((n) => ({ name: n.name, disabled: n.disabled, current: n.current })),
    [
      { name: '3d建模', disabled: false, current: false },
    ],
  );

  const embodied = tree[1];
  assert.equal(embodied.selectable, false);
  assert.equal(embodied.disabled, false);
  assert.deepEqual(
    embodied.children.map((n) => n.name),
    ['机械臂', 'VLA'],
  );
});

test('buildGitHubRepoMoveTree respects detached flag and prunes containers with no selectable descendants', () => {
  const tree = buildGitHubRepoMoveTree({
    lists: [
      { id: '1', name: '工具' },
      { id: '2', name: '工具/独立夹', detached: true },
      { id: 'c-empty', name: '空目录', kind: 'container' },
      { id: 'c-cur', name: '当前目录', kind: 'container' },
      { id: '3', name: '唯一子夹', parentId: 'c-cur' },
    ],
    currentNames: ['唯一子夹'],
  });

  assert.deepEqual(
    tree.map((n) => n.name),
    ['工具', '工具/独立夹'],
  );
  assert.equal(tree[0].children, undefined);
});

test('pruneMoveTree drops branches whose self and descendants are all unselectable', () => {
  const pruned = pruneMoveTree([
    {
      id: 'sec:empty',
      name: '空目录',
      selectable: false,
      children: [{ id: 'a', name: '当前文件夹', selectable: true, disabled: true, current: true }],
    },
    {
      id: 'sec:keep',
      name: '保留目录',
      selectable: false,
      children: [
        {
          id: 'p',
          name: '父文件夹',
          selectable: true,
          disabled: true,
          current: true,
          children: [{ id: 'c', name: '子文件夹', selectable: true, disabled: false }],
        },
      ],
    },
  ]);

  assert.equal(pruned.length, 1);
  assert.equal(pruned[0].name, '保留目录');
  assert.equal(pruned[0].children[0].name, '父文件夹');
  assert.equal(pruned[0].children[0].children[0].name, '子文件夹');
});
