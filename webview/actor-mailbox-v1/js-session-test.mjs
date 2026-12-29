import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createJSActorSession,createJSEndpoint} from './runtime-js.mjs';
const ns=await import(pathToFileURL(process.argv[2]));
const sessions=[await createJSActorSession(ns),await createJSActorSession(ns)],counts=[0,0],ids=[0,0];
let calls=0;
async function send(i,command){
 const id=ids[i]++;counts[i]=command===1?0:Math.min(counts[i]+1,100);
 assert.deepEqual(await sessions[i].command({id,command}),{id,ok:true,count:counts[i]});calls++;
}
for(let i=0;i<105;i++){await send(0,0);await send(1,i%3===0?1:0);}
for(const i of [0,1]){
 for(const req of [null,{}, {id:ids[i]-1,command:0},{id:ids[i]+1,command:0},{id:ids[i],command:2},{id:ids[i],command:0n},{id:ids[i],command:0,extra:0}])assert.deepEqual(await sessions[i].command(req),{ok:false,terminal:false});
 await send(i,1);await send(i,0);
}
assert.equal(calls,214);
for(const stdout of ['101\n','01\n','1\n\n','1','-1\n','1\r\n']){
 let delivered=0;
 const bad=await createJSActorSession({create_tenant:async()=>({on_message:async()=>({value:'42',stdout:'',actors:1}),on_route:async()=>{delivered++;return {value:'delivered',stdout,actors:1}}})});
 assert.deepEqual(await bad.command({id:0,command:0}),{id:0,ok:false,terminal:true});
 assert.deepEqual(await bad.command({id:1,command:0}),{ok:false,terminal:true});assert.equal(delivered,1);
}
let resolveLoad;const replies=[];
const endpoint=createJSEndpoint({load:()=>new Promise(r=>resolveLoad=r),reply:r=>replies.push(r)});
const first=endpoint({id:0,command:0});await endpoint({id:1,command:0});resolveLoad(ns);await first;
await endpoint({id:1,command:0});
assert.deepEqual(replies,[{ok:false,terminal:false},{id:0,ok:true,count:1},{id:1,ok:true,count:2}]);
console.log('MOBILE_JS_ACTOR_SESSION_PASS 214 14 6');
