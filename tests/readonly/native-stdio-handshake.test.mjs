import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,mkdir,writeFile,rm,chmod} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {encodeNativeMessage,createMessageDecoder,READONLY_METHODS} from '../../native-host/tab-project-native-host.mjs';

for(const validOrigin of [true,false])test(`real native stdio handshake ${validOrigin?'negotiates methods':'rejects origin mismatch'}`,{timeout:10000},async t=>{
 // Darwin 默认临时目录过长会超过 Unix socket 的 104 字节路径上限。
 const root=await mkdtemp(path.join(process.platform==='darwin'?'/tmp':os.tmpdir(),'tab-native-stdio-'));
 const id='a'.repeat(32);
 const dir=process.platform==='win32'?path.join(root,'tab-project-native-host','readonly'):path.join(root,'.tab-project-native-host','readonly');
 await mkdir(dir,{recursive:true,mode:0o700});
 if(process.platform!=='win32')await chmod(dir,0o700);
 const endpoint=process.platform==='win32'?`\\\\.\\pipe\\tab-project-readonly-stdio-${process.pid}-${path.basename(root)}-${id}`:path.join(dir,'read.sock');
 await writeFile(path.join(dir,'connection.json'),JSON.stringify({protocol:1,extensionId:id,endpoint,secret:'a'.repeat(64)}),{mode:0o600});
 const host=fileURLToPath(new URL('../../native-host/tab-project-native-host.mjs',import.meta.url));
 const child=spawn(process.execPath,[host,`chrome-extension://${validOrigin?id:'b'.repeat(32)}/`],{env:{...process.env,LOCALAPPDATA:root,HOME:root},stdio:['pipe','pipe','pipe']});
 const exited=new Promise(resolve=>child.once('exit',resolve));
 t.after(async()=>{child.stdin.end();child.kill();await exited;await rm(root,{recursive:true,force:true});});
 const response=new Promise((resolve,reject)=>{
  child.stdout.on('data',createMessageDecoder(resolve,reject));
  child.once('error',reject);
  child.once('exit',()=>reject(new Error('Host exited before handshake')));
 });
 child.stdin.write(encodeNativeMessage({action:'readonly_attach',extensionId:id}));
 const result=await response;
 assert.equal(result.action,'readonly_attached');
 assert.equal(result.ok,validOrigin);
 if(validOrigin){assert.equal(result.protocol,1);assert.deepEqual(result.methods,READONLY_METHODS);assert(result.methods.includes('github.checkStarred'));assert(result.methods.includes('todoist.queryTasks'));}
 assert.equal(result.secret,undefined);
});
