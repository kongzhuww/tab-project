import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTsModule} from '../helpers/load-ts.mjs';
const {createGitHubReadOnlyApi}=await loadTsModule('src/github/readonly-api.ts');
function fixture({status=204,headers={Authorization:'Bearer synthetic'},error}={}){
 const calls=[];
 const api=createGitHubReadOnlyApi({headers:async()=>headers,json:async()=>{throw new Error('Must not list Stars');},status:async(path,options)=>{calls.push({path,options});if(error)throw error;return {status,link:'',rateLimit:{remaining:5}};}});
 return {api,calls};
}
for(const status of [204,404])test(`single authenticated exact Star check maps ${status}`,async()=>{
 const {api,calls}=fixture({status});const r=await api.checkStarred({repo:'example/Magpie'});
 assert.equal(r.ok,true);assert.equal(r.starred,status===204);assert.equal(r.scope,'current-token-visible');
 assert.equal(calls.length,1);assert.equal(calls[0].path,'/user/starred/example/Magpie');assert.deepEqual(calls[0].options.acceptedStatuses,[404]);
 assert(!JSON.stringify(r).includes('Bearer'));
});
test('missing Token and invalid repository fail without a request',async()=>{
 const f=fixture({headers:{}});assert.equal((await f.api.checkStarred({repo:'example/repo'})).error.code,'NEED_SETUP');assert.equal(f.calls.length,0);
 const g=fixture();assert.equal((await g.api.checkStarred({repo:'Magpie'})).error.code,'BAD_INPUT');assert.equal(g.calls.length,0);
});
test('permission, auth and network failures are not mistaken for unstarred',async()=>{
 for(const kind of ['auth','forbidden','rate','network']){
  const {api,calls}=fixture({error:Object.assign(new Error('DO_NOT_RETURN'),{kind})});
  const r=await api.checkStarred({repo:'example/repo'});assert.equal(r.ok,false);assert.equal(r.starred,undefined);assert.equal(calls.length,1);assert(!JSON.stringify(r).includes('DO_NOT_RETURN'));
 }
});
