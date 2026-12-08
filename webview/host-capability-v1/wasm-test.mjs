import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHostGate} from './gate.mjs';
const {instance}=await WebAssembly.instantiate(await readFile(process.argv[2]));
const w=instance.exports, caps=['network','storage','camera','location','sensor'], phases=['foreground','background','suspended','terminated'];
const NONE=-1n;
let owner=0n,steps=0;
function cancellations(result){return result===null?-1:result.length;}
for(const capacity of [1,2,3])for(let trace=0;trace<8**5;trace++){
  owner++;assert.equal(w.gate_init(0,owner,capacity,5),1);
  const js=createHostGate({capacity,grants:['network','camera']});let x=trace;const history=[];
  for(let i=0;i<5;i++){
    const e=x%8;x=Math.floor(x/8);let ids;
    if(e<2){const t=js.issue(caps[e*2]);assert.equal(w.gate_issue(0,e*2),t?BigInt(t.id):NONE);if(t)history.push(t);}
    else if(e===2){const t=history[0];assert.equal(w.gate_finish(0,owner,t?BigInt(t.id):NONE),Number(js.finish(t)));}
    else if(e===3){ids=js.revoke('camera');assert.equal(w.gate_revoke(0,2),cancellations(ids));}
    else{ids=js.transition(phases[e-4]);assert.equal(w.gate_transition(0,e-4),cancellations(ids));}
    if(ids){for(let j=0;j<ids.length;j++)assert.equal(w.gate_cancelled(0,j),BigInt(ids[j]));assert.equal(w.gate_cancelled(0,ids.length),NONE);}
    const s=js.snapshot();assert.equal(w.gate_phase(0),phases.indexOf(s.phase));assert.equal(w.gate_pending(0),s.pending);assert.equal(w.gate_next(0),BigInt(s.next));assert.equal(w.gate_grants(0),s.grants.reduce((m,c)=>m|(1<<caps.indexOf(c)),0));
    assert.equal(w.gate_issue(0,3),NONE);steps++;
  }
}
assert.equal(w.gate_init(0,owner+1n,1,1),1);assert.equal(w.gate_init(1,owner+2n,1,1),1);
assert.equal(w.gate_issue(0,0),0n);assert.equal(w.gate_issue(1,0),0n);
assert.equal(w.gate_finish(0,owner+2n,0n),0);assert.equal(w.gate_finish(0,owner+1n,0n),1);assert.equal(w.gate_finish(0,owner+1n,0n),0);
assert.equal(w.gate_init(0,owner+3n,1,1),1);assert.equal(w.gate_issue(0,0),0n);assert.equal(w.gate_finish(0,owner+1n,0n),0);assert.equal(w.gate_init(1,owner+1n,1,1),0);
assert.equal(w.gate_init(1,owner+3n,1,1),0);assert.equal(w.gate_init(0,owner+4n,1,1),1);assert.equal(w.gate_init(1,owner+3n,1,1),0);
console.log('MOBILE_WASM_JS_GATE_PARITY_PASS',String(owner),steps);
