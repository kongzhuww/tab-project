import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {preparePiReadOnlyDeployment} from '../../tools/pi-readonly/deployment.mjs';

const indexSource='import {createNativeReadClient} from "../readonly-client/native-client.mjs";\n';
test('Pi Native dependency filename changes only when its content changes',()=>{
 const first=preparePiReadOnlyDeployment(indexSource,'export const revision=1;');
 assert.match(first.clientFilename,/^native-client\.[a-f0-9]{16}\.mjs$/);
 assert.equal(first.indexSource,`import {createNativeReadClient} from "./${first.clientFilename}";\n`);
 assert.equal(first.clientFilename,preparePiReadOnlyDeployment(indexSource,'export const revision=1;').clientFilename);
 assert.notEqual(first.clientFilename,preparePiReadOnlyDeployment(indexSource,'export const revision=2;').clientFilename);
 assert.throws(()=>preparePiReadOnlyDeployment('no import','synthetic'));
 assert.throws(()=>preparePiReadOnlyDeployment(indexSource+indexSource,'synthetic'));
});

test('content-addressed dependency avoids demonstrated stale ESM cache without restarting Node',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'tab-pi-cache-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const stable=path.join(dir,'native-client.mjs');
 await writeFile(stable,'export const revision=1;');
 assert.equal((await import(pathToFileURL(stable).href)).revision,1);
 await writeFile(stable,'export const revision=2;');
 assert.equal((await import(pathToFileURL(stable).href)).revision,1,'Native ESM imports can stay cached after source changes');
 for(const revision of [1,2]){
  const artifact=preparePiReadOnlyDeployment(indexSource,`export const revision=${revision};`);
  const file=path.join(dir,artifact.clientFilename);await writeFile(file,artifact.clientSource);
  assert.equal((await import(pathToFileURL(file).href)).revision,revision);
 }
});

test('connection HTML explicitly loads the extracted multi-entry CSS artifact',async()=>{
 const html=await readFile(new URL('../../readonly-setup.html',import.meta.url),'utf8');
 assert.match(html,/<link\s+rel="stylesheet"\s+href="generated\/readonly-setup\.css">/);
 assert.match(html,/<html[^>]*data-theme="light"/);
 const source=await readFile(new URL('../../src/readonly/native-setup.ts',import.meta.url),'utf8');
 assert.match(source,/import "\.\/native-setup\.css"/);
});
