import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createActorSession} from './runtime.mjs';
import {createMailbox} from './mailbox.mjs';
const bytes=new Uint8Array(await readFile(process.argv[2]));
const bad=new Uint8Array(await readFile(process.argv[3]));
let deliveries=0,backpressure=0;
for(const cap of [1,2,4,8,16,32,64,128,256]){
 const session=createActorSession(bytes);
 const box=createMailbox({capacity:cap,execute:r=>session.command(r)});
 let count=0;
 for(let batch=0;batch<4;batch++){
  for(let k=0;k<cap;k++){
   const id=batch*cap+k,command=id%11===0?1:0;
   const r={id,command};
   assert.deepEqual(box.admit(r),{ok:true,id});
   r.command=1-command;
  }
  const before=box.snapshot();
  assert.deepEqual(box.admit({id:before.next,command:0}),{ok:false,reason:'backpressure'});
  assert.deepEqual(box.snapshot(),before);backpressure++;
  for(let k=0;k<cap;k++){
   const id=batch*cap+k;
   count=id%11===0?0:Math.min(count+1,100);
   assert.deepEqual(await box.drainOne(),[{id,outcome:'completed',count}]);deliveries++;
  }
  assert.equal(box.snapshot().pending,0);
 }
}
assert.equal(deliveries,2044);assert.equal(backpressure,36);
const session=createActorSession(bad);
const poison=createMailbox({capacity:4,execute:r=>session.command(r)});
for(let id=0;id<4;id++)assert.equal(poison.admit({id,command:0}).ok,true);
assert.deepEqual(await poison.drainOne(),[{id:0,outcome:'uncertain'},...Array.from({length:3},(_,i)=>({id:i+1,outcome:'not-executed'}))]);
assert.deepEqual(poison.admit({id:4,command:0}),{ok:false,reason:'terminal'});
assert.deepEqual(await poison.drainOne(),[]);
let release,calls=0;
const busy=createMailbox({capacity:2,execute:r=>{calls++;return new Promise(resolve=>release=()=>resolve({id:r.id,ok:true,count:1}));}});
assert.equal(busy.admit({id:0,command:0}).ok,true);
const pending=busy.drainOne();
assert.deepEqual(await busy.drainOne(),[]);
assert.equal(busy.admit({id:1,command:0}).ok,true);
assert.deepEqual(busy.admit({id:2,command:1}),{ok:false,reason:'backpressure'});
assert.deepEqual(busy.admit({id:0,command:0}),{ok:false,reason:'invalid'});
release();assert.deepEqual(await pending,[{id:0,outcome:'completed',count:1}]);assert.equal(calls,1);
console.log('MOBILE_ACTOR_MAILBOX_PASS '+deliveries+' '+backpressure+' 4');
