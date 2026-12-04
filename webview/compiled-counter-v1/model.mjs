import assert from 'node:assert/strict';
import {createCounter} from './controller.mjs';
const events=['inc','reset','hide','show','good','bad','timeout','old'];
function harness(){
 let view,workers=[],timers=[],publications=[];
 const api=createCounter({createWorker:()=>{const w={closed:0,terminate(){this.closed++},postMessage(data){this.request=data}};workers.push(w);return w;},
 schedule:fn=>{const t={fn,cancelled:0};timers.push(t);return t},cancel:t=>{if(t)t.cancelled++},
 publish:v=>{view=v;publications.push({...v})}});
 return {api,workers,timers,publications,get view(){return view}};
}
for(let n=0;n<8**5;n++){
 const h=harness();let x=n,count=0,hidden=false,active=-1,issued=0,message='Ready',command=0;
 for(let step=0;step<5;step++){
  const e=events[x%8];x=Math.floor(x/8);
  if(e==='inc'||e==='reset'){
   h.api[e==='inc'?'increment':'reset']();
   if(!hidden&&(e==='reset'||(active<0&&count<100))){active=issued++;command=e==='inc'?0:1;message='Running';assert.deepEqual(h.workers[active].request,{count,command});}
  }
  if(e==='hide'){h.api.hide();hidden=true;active=-1;message='Stopped';}
  if(e==='show'){h.api.show();hidden=false;}
  if(active>=0&&['good','bad','timeout'].includes(e)){
   const i=active;
   if(e==='timeout'){h.timers[i].fn();message='Timed out';}
   else if(e==='bad'){h.workers[i].onmessage({data:'01'});message='Invalid result';}
   else{count=command===1?0:count+1;h.workers[i].onmessage({data:String(count)});message='Ready';}
   active=-1;
  }
  if(e==='old'&&issued&&active!==0){
    const before=h.publications.length;h.workers[0].onmessage({data:'0'});h.timers[0].fn();assert.equal(h.publications.length,before);
  }
  assert.deepEqual(h.view,{count,message,disabled:hidden||active>=0||count===100,resetDisabled:hidden});
  assert.equal(h.workers.length,issued);
  for(let i=0;i<issued;i++){assert.equal(h.workers[i].closed,i===active?0:1);assert.equal(h.timers[i].cancelled,i===active?0:1);}
 }
}
const h=harness();
for(let i=0;i<100;i++){h.api.increment();h.workers[i].onmessage({data:String(i+1)});}
assert.equal(h.view.count,100);h.api.increment();assert.equal(h.workers.length,100);
h.api.reset();assert.equal(h.view.count,100);
h.workers[100].onmessage({data:'0'});assert.equal(h.view.count,0);
console.log('COMPILED_COUNTER_MODEL_PASS 32768 163840 100');
