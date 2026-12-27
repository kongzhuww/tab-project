import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTsModule} from '../helpers/load-ts.mjs';

const {extractContinuation,continuationText}=await loadTsModule('src/ai-workspace/continuation.ts');
const question=content=>({role:'user',plainPrompt:true,content});
const reply=content=>({role:'assistant',content});

test('continuation copies only completed ordinary exchanges; file paths require an explicit choice',()=>{
  const messages=[
    question('!echo secret'),reply('secret'),
    question('任务交接\nsecret'),reply('secret'),
    question('会话续接摘要\nsecret'),reply('secret'),
    question('资料集 · 仅索引\nsecret'),reply('secret'),
    question('项目记忆（用户选择的历史记录）\nsecret'),reply('secret'),
    {...question('secret'),plainPrompt:false},reply('secret'),
    question('secret'),{...reply('secret'),incomplete:true},
    question('secret'),{role:'tool',content:'secret'},reply('secret'),
    question('keep this goal'),{...reply('done\n~~~\nsecret\n~~~\n测试未通过'),reasoning:'secret',toolSteps:[{input:'secret'}],
      activity:[{detail:'secret'}],changedFiles:{files:[{path:'D:/secret'},{path:'../secret'},{path:'src/app.vue'}]}},
  ];
  const result=extractContinuation(messages);
  assert.equal(result.eligible,1);
  assert.equal(result.fields.goal,'keep this goal');
  assert.equal(result.fields.decisions,'');
  assert.equal(result.fields.next,'');
  assert.match(result.fields.checks,/测试未通过/);
  assert.doesNotMatch(JSON.stringify(result),/secret/);
  assert.deepEqual(result.paths,['src/app.vue']);
  assert.doesNotMatch(continuationText(result.fields,[]),/app.vue/);
  assert.match(continuationText(result.fields,result.paths),/app.vue/);
});

test('large histories keep the first goal and at most five recent exchanges, without inventing a test outcome',()=>{
  const messages=Array.from({length:100},(_,i)=>[question('goal-'+i),reply('reply-'+i+' '+ 'x'.repeat(16000))]).flat();
  const {fields,total,recent}=extractContinuation(messages);
  assert.equal(total,100);
  assert.equal(recent,5);
  assert.equal(fields.goal,'goal-0');
  assert.match(fields.progress,/reply-99/);
  assert.doesNotMatch(fields.progress,/reply-94/);
  assert.equal(fields.checks,'');
  assert.ok(continuationText(fields,[]).length<4000);
  assert.equal(extractContinuation([]).eligible,0);
});
