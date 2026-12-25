import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';
const { buildWindowsInstaller }=await loadTsModule('src/native-bridge/installer.ts');

test('read-only installer binds one origin and creates user-scoped ACL protected IPC configuration',()=>{
 const source=buildWindowsInstaller('a'.repeat(32),'// synthetic host',true);
 assert.match(source,/allowed_origins/);
 assert.match(source,/chrome-extension:\/\/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\//);
 assert.match(source,/SetAccessRuleProtection\(\$true, \$false\)/);
 assert.match(source,/RandomNumberGenerator/);
 assert.match(source,/New-Object byte\[\] 32/);
 assert.match(source,/endpoint = "\\\\\.\\pipe\\tab-project-readonly-/);
 assert.match(source,/Move-Item -LiteralPath \$Temporary/);
 assert.doesNotMatch(source,/Write-Host[^\r\n]*\$Secret/);
});

test('background registration does not connect or read personal data when disabled and rejects outside senders',async t=>{
 const old=globalThis.chrome;
 const listeners={};let connects=0,reads=[];
 globalThis.chrome={runtime:{id:'a'.repeat(32),onMessage:{addListener(fn){listeners.message=fn;}},connectNative(){connects++;throw new Error('Unexpected native launch');}},storage:{local:{get(key,done){reads.push(key);done({});}},onChanged:{addListener(fn){listeners.storage=fn;}}},permissions:{contains:async()=>false,onRemoved:{addListener(){}}}};
 t.after(()=>{globalThis.chrome=old;});
 const {initReadOnlyNativeBridge}=await loadTsModule('src/background/readonly-native.ts');
 initReadOnlyNativeBridge();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(connects,0);
 assert.deepEqual(reads,['nativeReadOnlyEnabledV1']);
 let response;
 const async= listeners.message({type:'readonly-native:connect'},{id:'outside',url:'https://example.test/'},value=>{response=value;});
 assert.equal(async,false);assert.equal(response.error.code,'FORBIDDEN');
 assert.equal(connects,0);
});

test('setup source requests permission only in the explicit button handler',async()=>{
 const source=await readFile(new URL('../../src/readonly/native-setup.ts',import.meta.url),'utf8');
 assert(source.indexOf('enable.onclick')<source.indexOf('chrome.permissions.request'));
 assert.match(source,/nativeReadOnlyEnabledV1/);
});
