import assert from 'node:assert/strict';
import {createCounter,createNavigation} from './controller.mjs';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function harness(){
  const sent=[],settled=[],timers=[];let view,worker,closed=0,created=0;
  const api=createCounter({
    createWorker:()=>{created++;return worker={postMessage:r=>sent.push({...r}),terminate:()=>closed++};},
    schedule:fn=>{timers.push(fn);return timers.length-1;},cancel:()=>{},
    publish:v=>{view=v;},settle:r=>settled.push(r)
  });
  const nav=createNavigation({counter:api,publish:()=>{}});
  return {api,nav,sent,settled,timers,get view(){return view;},get worker(){return worker;},get closed(){return closed;},get created(){return created;}};
}
let cases=0;
for(const fault of ['onerror','onmessageerror','duplicate'])for(const hidden of [false,true]){
  const h=harness();
  assert.equal(h.api.increment(),true);
  h.worker.onmessage({data:{id:0,ok:true,count:1}});
  await tick();
  assert.equal(h.view.count,1);assert.equal(h.view.pending,0);
  if(hidden)h.nav.hide();
  if(fault==='duplicate')h.worker.onmessage({data:{id:0,ok:true,count:1}});
  else h.worker[fault]();
  // Publication must happen before any further navigation or admission.
  assert.equal(h.view.message,'Session stopped');
  assert.equal(h.view.disabled,true);
  assert.equal(h.view.resetDisabled,true);
  assert.equal(h.view.burstDisabled,true);
  h.nav.show();h.api.show();
  assert.equal(h.api.increment(),false);assert.equal(h.api.reset(),false);
  h.api.burst();h.timers[0]();
  h.worker.onmessage({data:{id:0,ok:true,count:1}});
  h.worker.onerror();
  await tick();
  assert.equal(h.view.count,1);assert.equal(h.view.pending,0);
  assert.deepEqual(h.settled,[{id:0,outcome:'completed',count:1}]);
  assert.equal(h.closed,1);assert.equal(h.created,1);assert.equal(h.sent.length,1);
  cases++;
}
for(const fault of ['onerror','onmessageerror']){
  const h=harness();h.api.burst();assert.equal(h.sent.length,1);
  h.worker[fault]();
  assert.equal(h.view.disabled,true);
  assert.equal(h.view.message,'Session stopped');
  await tick();
  assert.deepEqual(h.settled,[{id:0,outcome:'uncertain'},...Array.from({length:3},(_,i)=>({id:i+1,outcome:'not-executed'}))]);
  assert.equal(h.view.pending,0);assert.equal(h.view.count,0);assert.equal(h.closed,1);
  assert.equal(h.api.reset(),false);assert.equal(h.sent.length,1);cases++;
}
assert.equal(cases,8);
console.log('MOBILE_WORKER_FAILURE_FENCE_PASS '+cases);
