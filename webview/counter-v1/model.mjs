import assert from 'node:assert/strict';
import {createCounter} from './controller.mjs';
const events=['inc','reset','hide','show','ok','bad','timeout','old'];
function harness(){
 let v,workers=[],timers=[],publications=[];
 const api=createCounter({
   createWorker:()=>{const w={closed:0,terminate(){this.closed++}};workers.push(w);return w;},
   schedule:fn=>{const t={fn,cancelled:0};timers.push(t);return t;},
   cancel:t=>t.cancelled++,publish:x=>{v=x;publications.push({...x});}
 });
 return {api,workers,timers,publications,get v(){return v}};
}
function check(trace){
 const h=harness();let count=0,hidden=false,active=-1,issued=0,message='Ready';
 for(const e of trace){
  if(e==='inc'){h.api.increment();if(!hidden&&active<0&&count<100){active=issued++;message='Running';}}
  if(e==='reset'){const before=h.publications.length;h.api.reset();if(!hidden){active=-1;count=0;message='Ready';assert.equal(h.publications.length,before+1);}else assert.equal(h.publications.length,before);}
  if(e==='hide'){h.api.hide();hidden=true;if(active>=0){active=-1;message='Stopped';}}
  if(e==='show'){h.api.show();hidden=false;}
  if(e==='ok'||e==='bad'||e==='timeout'){
    if(active>=0){
      const i=active;
      if(e==='timeout')h.timers[i].fn();else h.workers[i].onmessage({data:e==='ok'?'1':'2'});
      active=-1;
      if(e==='ok'){count++;message='Ready';}else message=e==='bad'?'Invalid result':'Timed out';
    }
  }
  if(e==='old'&&issued>0&&active!==0){h.workers[0].onmessage({data:'1'});h.timers[0].fn();}
  assert.deepEqual(h.v,{count,message,disabled:hidden||active>=0||count===100,resetDisabled:hidden});
  assert.equal(h.workers.length,issued);assert.equal(h.timers.length,issued);
  for(let i=0;i<issued;i++){assert.equal(h.workers[i].closed,i===active?0:1);assert.equal(h.timers[i].cancelled,i===active?0:1);}
 }
}
let traces=0;
for(let n=0;n<8**5;n++){
 let x=n,trace=[];
 for(let i=0;i<5;i++){trace.push(events[x%8]);x=Math.floor(x/8);}
 check(trace);traces++;
}
const h=harness();
for(let i=0;i<100;i++){h.api.increment();h.workers[i].onmessage({data:'1'});}
assert.equal(h.v.count,100);assert.equal(h.v.disabled,true);h.api.increment();assert.equal(h.workers.length,100);
h.api.reset();assert.equal(h.v.count,0);assert.equal(h.v.disabled,false);
console.log(JSON.stringify({traces,transitions:traces*5,capIncrements:100}));

// Every retired callback must stutter, not only the oldest ticket in traces.
const stale=harness();
for(let i=0;i<100;i++){
 stale.api.increment();
 if(i%2===0)stale.api.reset();else stale.workers[i].onmessage({data:'1'});
}
stale.api.increment();
const snapshot={...stale.v},publications=stale.publications.length;
for(let i=0;i<100;i++){stale.workers[i].onmessage({data:'1'});stale.timers[i].fn();}
assert.deepEqual(stale.v,snapshot);assert.equal(stale.publications.length,publications);
stale.workers[100].onmessage({data:'1'});
assert.equal(stale.v.count,snapshot.count+1);
console.log('COUNTER_RETIRED_CALLBACKS_PASS 200');
