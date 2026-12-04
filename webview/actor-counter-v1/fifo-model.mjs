import assert from 'node:assert/strict';
import {createMailbox} from './mailbox.mjs';
let traces=0,transitions=0;
for(const capacity of [1,2,3,4])for(let n=0;n<4**7;n++){
 let seen=[],reference=[],next=0,x=n;
 const mailbox=createMailbox({capacity,execute:request=>{seen.push({...request});return {id:request.id,ok:true,count:0};}});
 for(let i=0;i<7;i++){
  const event=x%4;x=Math.floor(x/4);
  if(event<2){
   const req={id:next,command:event};
   const r=mailbox.admit(req);
   if(reference.length===capacity)assert.deepEqual(r,{ok:false,reason:'backpressure'});
   else{assert.deepEqual(r,{ok:true,id:next});reference.push({...req});next++;}
   req.command=1-event;
  }else if(event===2){
   const before=seen.length,expected=reference.shift();
   const r=await mailbox.drainOne();
   if(expected){assert.deepEqual(r,[{id:expected.id,outcome:'completed',count:0}]);assert.deepEqual(seen.at(-1),expected);assert.equal(seen.length,before+1);}
   else{assert.deepEqual(r,[]);assert.equal(seen.length,before);}
  }else assert.deepEqual(mailbox.admit({id:next+1,command:0}),{ok:false,reason:'invalid'});
  assert.deepEqual(mailbox.snapshot(),{pending:reference.length,next,running:false,terminal:false});transitions++;
 }
 traces++;
}
assert.equal(traces,65536);assert.equal(transitions,458752);
console.log('MOBILE_MAILBOX_FIFO_MODEL_PASS '+traces+' '+transitions);
