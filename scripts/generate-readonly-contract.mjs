import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const definition=JSON.parse(await readFile(path.join(root,'src/readonly/methods.json'),'utf8'));
if(definition.protocol!==1||!Array.isArray(definition.controls)||!definition.methods)throw new Error('Invalid read-only method definition');
const names=[...definition.controls,...Object.keys(definition.methods)];
if(new Set(names).size!==names.length||names.some(name=>!(/^[a-z][A-Za-z0-9]*\.[a-z][A-Za-z0-9]*$/.test(name)||definition.controls.includes(name))))throw new Error('Invalid read-only names');
const id=createHash('sha256').update(JSON.stringify(definition)).digest('hex').slice(0,16);
const generated=`// Generated from methods.json; run scripts/generate-readonly-contract.mjs.\nexport const READONLY_CONTRACT_ID = ${JSON.stringify(id)};\n`;
// 浏览器后备入口只需参数发现；冗长帮助与实现必须等真实调用，不用立即动态 import 伪装冷启动优化。
const publicMethods=Object.fromEntries(Object.entries(definition.methods).map(([name,schema])=>[name,Object.fromEntries(Object.entries(schema).filter(([key])=>!['notes','returns'].includes(key)))]));
const publicPath=path.join(root,'src/readonly/public-catalog.generated.ts');
const publicGenerated=`// Generated from methods.json; full documentation via Native help.\nexport const PUBLIC_PROTOCOL = ${definition.protocol};\nexport const PUBLIC_CONTRACT_ID = ${JSON.stringify(id)};\nexport const PUBLIC_METHODS = Object.freeze(${JSON.stringify(publicMethods)});\n`;
let currentPublic='';try{currentPublic=await readFile(publicPath,'utf8');}catch{}
const hostPath=path.join(root,'native-host/tab-project-native-host.mjs');
const host=await readFile(hostPath,'utf8');
const marker=/\/\/ BEGIN GENERATED READONLY CONTRACT[\s\S]*?\/\/ END GENERATED READONLY CONTRACT/;
if(!marker.test(host))throw new Error('Read-only Host generation markers missing');
const block=`// BEGIN GENERATED READONLY CONTRACT\nexport const READONLY_CONTRACT_ID = ${JSON.stringify(id)};\nconst READONLY_CALL_KEYS = Object.freeze(${JSON.stringify(definition.callKeys)});\nconst READONLY_VIEWS = Object.freeze(${JSON.stringify(definition.views)});\nexport const READONLY_METHODS = Object.freeze(${JSON.stringify(names,null,2)});\n// END GENERATED READONLY CONTRACT`;
const next=host.replace(marker,block);
const tsPath=path.join(root,'src/readonly/contract.generated.ts');
const check=process.argv.includes('--check');
let current='';try{current=await readFile(tsPath,'utf8');}catch{}
const norm = (text) => text.replaceAll('\r\n', '\n');
if(check){
 if(norm(currentPublic)!==norm(publicGenerated)||norm(current)!==norm(generated)||norm(next)!==norm(host))throw new Error('Read-only contract artifacts stale; run node scripts/generate-readonly-contract.mjs');
}else{
 if(norm(currentPublic)!==norm(publicGenerated))await writeFile(publicPath,publicGenerated);
 if(norm(current)!==norm(generated))await writeFile(tsPath,generated);
 if(norm(next)!==norm(host))await writeFile(hostPath,next);
}
