import assert from 'node:assert/strict';
import {createHostGate} from './gate.mjs';
let traces=0,steps=0;
for(const grants of [Array(1),[undefined],["microphone"],null]) assert.throws(()=>createHostGate({capacity:1,grants}));
for(const capacity of [1,2,3]) for(let n=0;n<8**5;n++) {
  const gate=createHostGate({capacity,grants:['network','camera']});
  let phase='foreground',next=0,x=n;
  const grants=new Set(['network','camera']), pending=[],history=[];
  for(let i=0;i<5;i++) {
    const event=x%8;x=Math.floor(x/8);
    if(event<2){
      const cap=event===0?'network':'camera';
      const token=gate.issue(cap);
      if(phase==='foreground'&&grants.has(cap)&&pending.length<capacity){
        assert.deepEqual(token,{id:next++,capability:cap});pending.push(token);history.push(token);
        assert.equal(gate.finish({...token}),false);
      }else assert.equal(token,null);
    } else if(event===2){
      const token=history[0],idx=pending.indexOf(token);
      assert.equal(gate.finish(token),phase==='foreground'&&idx>=0);
      if(idx>=0)pending.splice(idx,1);
    } else if(event===3){
      grants.delete('camera');const ids=pending.filter(t=>t.capability==='camera').map(t=>t.id);
      assert.deepEqual(gate.revoke('camera'),ids);
      for(let j=pending.length-1;j>=0;j--)if(pending[j].capability==='camera')pending.splice(j,1);
    } else {
      const target=['foreground','background','suspended','terminated'][event-4];
      if(phase==='terminated'&&target!==phase)assert.equal(gate.transition(target),null);
      else{phase=target;assert.deepEqual(gate.transition(target),target==='foreground'?[]:pending.splice(0).map(t=>t.id));}
    }
    assert.deepEqual(gate.snapshot(),{phase,next,pending:pending.length,grants:[...grants].sort()});
    assert.equal(gate.issue('location'),null);
    steps++;
  }
  traces++;
}
const a=createHostGate({capacity:1,grants:['network']}),b=createHostGate({capacity:1,grants:['network']});
const old=a.issue('network'),foreign=b.issue('network');
assert.equal(a.finish(foreign),false);assert.deepEqual(a.transition('suspended'),[0]);
assert.deepEqual(a.transition('foreground'),[]);const fresh=a.issue('network');
assert.equal(a.finish(old),false);assert.equal(a.finish(fresh),true);assert.equal(a.finish(fresh),false);
assert.equal(a.transition('invalid'),null);assert.deepEqual(a.transition('terminated'),[]);assert.equal(a.transition('foreground'),null);
console.log('MOBILE_CAPABILITY_GATE_PASS',traces,steps);
