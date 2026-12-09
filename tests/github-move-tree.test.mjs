import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts.mjs';

const { buildGitHubRepoMoveTree } = await loadTsModule('src/github/github-move-tree.ts');
const { pruneMoveTree } = await loadTsModule('src/launcher/move-tree.ts');

test('buildGitHubRepoMoveTree nests slash-separated subfolders under parent folder within sections', () => {
  const tree = buildGitHubRepoMoveTree({
    sections: ['未分组', '默认', '具身智能'],
    lists: [
      { id: '1', name: '工具', section: '默认' },
      { id: '2', name: '工具/3d建模', section: '默认' },
      { id: '3', name: '工具/声音', section: '默认' },
      { id: '4', name: '嵌入式', section: '具身智能' },
      { id: '5', name: '嵌入式/具身智能', section: '具身智能' },
      { id: '6', name: '孤儿/子项', section: '默认' },
    ],
    currentNames: ['工具/声音'],
  });

  assert.equal(tree.length, 2);
  assert.equal(tree[0].name, '默认');
  assert.equal(tree[0].selectable, false);
  assert.deepEqual(
    tree[0].children.map((n) => n.name),
    ['工具', '孤儿/子项'],
  );

  const tools = tree[0].children[0];
  assert.equal(tools.selectable, true);
  assert.equal(tools.disabled, false);
  assert.deepEqual(
    tools.children.map((n) => ({ name: n.name, disabled: n.disabled, current: n.current })),
    [
      { name: '3d建模', disabled: false, current: false },
    ],
  );

  assert.equal(tree[1].name, '具身智能');
  assert.equal(tree[1].children[0].name, '嵌入式');
  assert.equal(tree[1].children[0].children[0].name, '具身智能');
});

test('buildGitHubRepoMoveTree scopes parent/child matching within the same section', () => {
  const tree = buildGitHubRepoMoveTree({
    sections: ['未分组', '默认', '具身智能'],
    lists: [
      { id: '1', name: '工具', section: '默认' },
      { id: '2', name: '工具/跨区孤儿', section: '具身智能' },
    ],
    currentNames: [],
  });

  assert.equal(tree.length, 2);
  assert.deepEqual(tree[0].children.map((n) => n.name), ['工具']);
  assert.equal(tree[0].children[0].children, undefined);
  assert.deepEqual(tree[1].children.map((n) => n.name), ['工具/跨区孤儿']);
});

test('pruneMoveTree drops branches whose self and descendants are all unselectable', () => {
  const pruned = pruneMoveTree([
    {
      id: 'sec:empty',
      name: '空分区',
      selectable: false,
      children: [{ id: 'a', name: '当前文件夹', selectable: true, disabled: true, current: true }],
    },
    {
      id: 'sec:keep',
      name: '保留分区',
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
  assert.equal(pruned[0].name, '保留分区');
  assert.equal(pruned[0].children[0].name, '父文件夹');
  assert.equal(pruned[0].children[0].children[0].name, '子文件夹');
});
