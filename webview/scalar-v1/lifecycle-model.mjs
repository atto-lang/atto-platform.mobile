import assert from 'node:assert/strict';
import {createRunController} from './controller.mjs';
// Exhaustive bounded traces over host events; not a proof of browser scheduling.
const actions = ['start','hide','show','ok','timeout','old-ok','old-timeout','bad'];
let traces = 0, transitions = 0;
function replay(trace) {
  const workers = [], timers = [];
  let view;
  const controller = createRunController({
    createWorker() {
      const w = {ends:0, terminate(){ this.ends++; }};
      workers.push(w); return w;
    },
    schedule(fn){ const t={fn,cancels:0}; timers.push(t); return t; },
    cancel(t){ t.cancels++; },
    publish(v){ view=v; }
  });
  // Independent reference: integer run IDs, no references to worker objects.
  let visible=true, live=-1, count=0, message='Ready';
  for (const a of trace) {
    let target = a.startsWith('old-') ? 0 : count-1;
    if(a==='start'){
      controller.start();
      if(visible && live===-1){live=count++;message='Running';}
    } else if(a==='hide'){
      controller.hide();visible=false;
      if(live!==-1){live=-1;message='Stopped';}
    } else if(a==='show'){
      controller.show();visible=true;
    } else if(target>=0 && target<count){
      const timeout=a.endsWith('timeout');
      const bad=a==='bad';
      if(timeout) timers[target].fn();
      else workers[target].onmessage({data:bad?'9223372036854775808':'42'});
      if(live===target){live=-1;message=timeout?'Execution timed out':bad?'Execution failed':'42';}
    }
    assert.deepEqual(view,{message,disabled:!visible||live!==-1});
    assert.equal(workers.length,count);
    assert.equal(timers.length,count);
    for(let k=0;k<count;k++){
      assert.equal(workers[k].ends,k===live?0:1);
      assert.equal(timers[k].cancels,k===live?0:1);
    }
    transitions++;
  }
  traces++;
}
function walk(trace, remaining) {
  if(!remaining){replay(trace);return;}
  for(const a of actions)walk([...trace,a],remaining-1);
}
walk([],6);
assert.equal(traces,262144);
assert.equal(transitions,1572864);
// Additional exact invalid result formats; fresh controller for each.
for(const data of ['-0','00','+1','9223372036854775808','-9223372036854775809',null,42]){
  let w,view;
  const c=createRunController({createWorker:()=>w={terminate(){}},schedule:()=>1,cancel(){},publish:v=>view=v});
  c.start();w.onmessage({data});assert.equal(view.message,'Execution failed');
}
console.log(JSON.stringify({traces,transitions,invalidResults:7}));
