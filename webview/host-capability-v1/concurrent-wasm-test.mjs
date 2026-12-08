import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHostGate} from './gate.mjs';
const {instance}=await WebAssembly.instantiate(await readFile(process.argv[2]));
const w=instance.exports, phases=['foreground','background','suspended','terminated'];
const ptr=Number(w.__heap_base.value);while(w.memory.buffer.byteLength<ptr+2064)w.memory.grow(1);
const view=new DataView(w.memory.buffer);let owner=0n,steps=0;
function check(ids,result){
 assert.equal(result,ids===null?0:1);
 if(ids!==null){assert.equal(view.getUint32(ptr+2048,true),ids.length);for(let i=0;i<ids.length;i++)assert.equal(view.getBigUint64(ptr+i*8,true),BigInt(ids[i]));}
}
for(const capacity of [1,2,3])for(let trace=0;trace<8**5;trace++){
 owner++;assert.equal(w.cg_open(0,owner,capacity,5),1);
 const js=createHostGate({capacity,grants:['network','camera']});const history=[];let x=trace;
 for(let i=0;i<5;i++){
  const e=x%8;x=Math.floor(x/8);
  if(e<2){const t=js.issue(e?'camera':'network');assert.equal(w.cg_issue(0,owner,e*2,ptr),Number(!!t));if(t){assert.equal(view.getBigUint64(ptr,true),BigInt(t.id));history.push(t);}}
  else if(e===2){const t=history[0];assert.equal(w.cg_finish(0,owner,t?BigInt(t.id):-1n),Number(js.finish(t)));}
  else if(e===3)check(js.revoke('camera'),w.cg_revoke(0,owner,2,ptr));
  else check(js.transition(phases[e-4]),w.cg_transition(0,owner,e-4,ptr));
  assert.equal(w.cg_issue(0,owner,3,ptr),0);steps++;
 }
 check(js.transition('terminated'),w.cg_transition(0,owner,3,ptr));assert.equal(w.cg_release_quiesced(0,owner),1);
}
console.log('MOBILE_CONCURRENT_WASM_JS_PASS',String(owner),steps);
