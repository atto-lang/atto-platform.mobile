import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createActorSession,createActorEndpoint} from './runtime.mjs';
const bytes=new Uint8Array(await readFile(process.argv[2]));
const a=createActorSession(bytes),b=createActorSession(bytes);
let calls=0;const counts=[0,0],ids=[0,0],sessions=[a,b];
function send(i,command){
 const id=ids[i]++;
 const expected=command===1?0:Math.min(counts[i]+1,100);
 assert.deepEqual(sessions[i].command({id,command}),{id,ok:true,count:expected});
 counts[i]=expected;calls++;
}
for(let i=0;i<105;i++){send(0,0);send(1,i%3===0?1:0);}
assert.equal(counts[0],100);
for(const i of [0,1]){
 for(const request of [null,{}, {id:ids[i]-1,command:0},{id:ids[i]+1,command:1},{id:ids[i],command:2},{id:ids[i],command:0,count:50},{id:ids[i],command:0n}]){
  assert.deepEqual(sessions[i].command(request),{ok:false,terminal:false});
 }
 send(i,1);send(i,0);
}
assert.equal(calls,214);
let resolveLoad;let loads=0;const replies=[];
const onRequest=createActorEndpoint({load:()=>{loads++;return new Promise(r=>resolveLoad=r)},reply:x=>replies.push(x)});
const first=onRequest({id:0,command:0});
await onRequest({id:1,command:0});
assert.deepEqual(replies,[{ok:false,terminal:false}]);
resolveLoad(bytes);await first;
await onRequest({id:1,command:0});
assert.deepEqual(replies,[{ok:false,terminal:false},{id:0,ok:true,count:1},{id:1,ok:true,count:2}]);
assert.equal(loads,1);
let failures=0;const rejected=[];
const bad=createActorEndpoint({load:async()=>{failures++;throw Error('load')},reply:x=>rejected.push(x)});
await bad({id:0,command:0});await bad({id:0,command:0});
assert.equal(failures,1);assert.deepEqual(rejected,[{ok:false,terminal:true},{ok:false,terminal:true}]);
// Actual compiler-produced malformed output witness. A receive may mutate
// before its output is rejected; the session must never admit another one.
const mutant=new Uint8Array(await readFile(process.argv[3]));
const poison=createActorSession(mutant);
assert.deepEqual(poison.command({id:0,command:0}),{id:0,ok:false,terminal:true});
assert.deepEqual(poison.command({id:0,command:0}),{ok:false,terminal:true});
assert.deepEqual(poison.command({id:1,command:1}),{ok:false,terminal:true});
console.log('MOBILE_PERSISTENT_ACTOR_SESSION_PASS '+calls+' 14 2');
console.log('MOBILE_ACTOR_TERMINAL_POISON_PASS 3');
