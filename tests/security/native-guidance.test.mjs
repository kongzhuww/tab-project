import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { handleNativeRequest } from '../../native-host/tab-project-native-host.mjs';

function fixture(t) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'tab-guidance-'));
  t.after(() => rmSync(root, { recursive:true, force:true }));
  const cwd = path.join(root,'workspace');
  mkdirSync(cwd);
  const put = (file, text = 'private fixture body') => {
    const dest = path.join(cwd, file);
    mkdirSync(path.dirname(dest), { recursive:true });
    writeFileSync(dest, text);
  };
  return { cwd, put, read: () => handleNativeRequest({ action:'project_guidance', cwd, path:'..', recursive:true }) };
}

test('project guidance is metadata-only, independent of Git, and keeps duplicate names distinct', async t => {
  const {put,read,cwd} = fixture(t);
  put('../AGENTS.md');
  put('nested/AGENTS.md');
  put('CLAUDE.md', '测试');
  put('.pi/APPEND_SYSTEM.md');
  put('.claude/rules/local.md');
  put('.claude/rules/private.env');
  put('.github/instructions/review.instructions.md');
  put('.agents/skills/review/SKILL.md');
  put('.pi/skills/review/SKILL.md');
  put('.pi/skills/unrelated/readme.md');
  put('node_modules/demo/skills/ignored/SKILL.md');
  const result = await read();
  assert.equal(result.ok,true);
  assert.equal(result.rules.length,4);
  assert.deepEqual(result.rules.find(row => row.file === 'CLAUDE.md'),{file:'CLAUDE.md',bytes:6});
  assert.deepEqual(result.skills.map(entry => entry.name),['review','review']);
  assert.equal(result.limited,false);
  assert.equal(result.skipped,0);
  const json = JSON.stringify(result);
  assert.doesNotMatch(json,/private|fixture|loaded|AGENTS\.md|ignored|unrelated/);
  assert.ok(!json.includes(path.basename(path.dirname(cwd))));
  assert.equal((await handleNativeRequest({action:'project_guidance',cwd:'.'})).ok,false);
  assert.equal((await handleNativeRequest({action:'project_guidance'})).ok,false);
});

test('inspection skips linked roots and skill subdirectories, with bounded result size', async t => {
  const {put,read,cwd} = fixture(t);
  put('../external/skills/private/SKILL.md');
  const link = (src, dest) => symlinkSync(path.join(cwd,src), path.join(cwd,dest), process.platform === 'win32' ? 'junction' : 'dir');
  link('../external','.claude');
  mkdirSync(path.join(cwd,'skills'));
  link('../external/skills/private','skills/private');
  const result = await read();
  assert.deepEqual(result.skills,[]);
  assert.ok(result.skipped >= 2);
  for (let i=0;i<134;i++) put(`.cursor/rules/${i}.mdc`);
  const bounded = await read();
  assert.equal(bounded.limited,true);
  assert.equal(bounded.rules.length,128);
});
