import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../helpers/load-ts.mjs';

const { inspectInput, inspectMcp } = await loadTsModule('src/ai-workspace/context-inspector.ts');
const { composeMessage, retrievalExcerpts } = await loadTsModule('src/ai-workspace/session-content.ts');
const { buildSessionTelemetry, formatTelemetryReport } = await loadTsModule('src/ai-workspace/token-hud.ts');
const input = (text, extra = {}) => inspectInput({ native:true, queue:false, retrievalOpen:false, selected:[], draft:{text, articles:[], resources:[]}, ...extra });

test('estimate uses actual article, resource and retrieval wrappers without displaying their bodies', () => {
  const articles = [{title:'story',summary:'private-summary',url:'https://example.invalid/story'}];
  const resources = [
    {kind:'github', title:'repo', visibility:'private', includeText:true, text:'private-readme'},
    {kind:'bilibili', title:'clip', includeText:false, text:'private-subtitles'},
  ];
  const selected = [{module:'bookmarks',title:'bookmark',untrustedExcerpt:'private-excerpt'}, {module:'notes',untrustedExcerpt:' '}];
  const draft = {text:'  private-draft  ', articles, resources, materials:[{title:'file',markdown:'private-material'}]};
  const plan = input('', {draft, selected});
  const {outgoing,history} = composeMessage(draft, retrievalExcerpts(selected), '');
  assert.equal(plan.chars, outgoing.length);
  assert.ok(outgoing.startsWith('private-excerpt\n\nprivate-draft'));
  assert.match(outgoing,/private-summary[\s\S]*private-readme[\s\S]*private-material$/);
  assert.doesNotMatch(outgoing,/private-subtitles/);
  assert.equal(history,'private-draft\n\n（已附 5 份素材）');
  assert.match(plan.warnings.join(), /私有/);
  assert.match(plan.rows.at(-1).items[0], /含 README/);
  assert.match(plan.rows.at(-1).items[1], /仅元数据/);
  assert.doesNotMatch(JSON.stringify(plan), /private-|example.invalid/);
});

test('project references contribute to the draft estimate, not to past usage or copied report details', () => {
  const plan = input('hello',{project:{chars:92,items:['src/private-path.ts']}});
  assert.equal(plan.chars,99);
  const telemetry = buildSessionTelemetry({modelName:'demo',draftChars:plan.chars,maxContext:1000,turns:[{turn:1,userPreview:'hidden',toolCalls:0,usage:{input:100,output:10}}]});
  assert.equal(telemetry.draftTokens,33);
  assert.equal(telemetry.usedTokens,143);
  assert.equal(telemetry.totalTokens,110);
  assert.doesNotMatch(formatTelemetryReport(telemetry),/private-path|hidden/);
});

test('local actions, remote prompts and queue entries use different routing labels', () => {
  for (const prompt of ['!cd demo','/sh echo demo','@资料 example']) assert.equal(input(prompt).chars,0);
  assert.equal(input('!example',{native:false}).chars,8);
  assert.equal(input('/new',{project:{choosing:true,items:[],chars:0}}).local,true);
  assert.equal(input('next',{queue:true}).mode,'加入队列');
  assert.match(input('!test',{project:{items:['file'],chars:21}}).warnings.join(),/无法发送/);
});

test('MCP routing reports permissions and never serializes configuration or credentials', () => {
  const server = {id:'one',name:'Example',transport:'stdio',enabled:true,command:'private-cmd',env:{token:'private-env'},headers:{key:'private-header'},url:'private-url',
    cachedTools:[{name:'ask'},{name:'allow'},{name:'blocked'}],defaultPermission:'ask',toolPermissions:{allow:'allow'},disabledTools:['blocked']};
  const servers = [server,{...server,id:'two',enabled:false},{...server,id:'three'}];
  const inspect = route => inspectMcp(servers,['one','two'],route);
  assert.deepEqual(inspect('api'),[{name:'Example',state:'1 自动 · 1 询问 · 1 禁用'}]);
  assert.match(inspect('acp')[0].state,/传递配置/);
  assert.match(inspect('cli')[0].state,/未注入/);
  assert.match(inspect('local')[0].state,/不传递/);
  assert.doesNotMatch(JSON.stringify(['api','acp','cli','local'].map(inspect)),/private-|blocked/);
});
