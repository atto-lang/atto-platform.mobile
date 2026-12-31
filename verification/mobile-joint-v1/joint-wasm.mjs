import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
const {instance}=await WebAssembly.instantiate(await readFile(process.argv[2]));const w=instance.exports,p=Number(w.__heap_base.value);while(w.memory.buffer.byteLength<p+2200)w.memory.grow(1);const v=new DataView(w.memory.buffer),md=createHash('sha256'),b=Buffer.alloc(56);let h=0,steps=0;
for(const line of (await readFile(process.argv[3],'utf8')).trim().split('\n')){const o=BigInt(++h),cap=1+Math.floor((h-1)/32768),history=[],live=new Map();assert.equal(w.eg_open(o,cap,1),1);
 for(const [op,...expected] of JSON.parse(line)){v.setBigUint64(p,777n,true);v.setBigUint64(p+8,888n,true);let r;
 if(op===0||op===1||op===7){r=w.ja_begin(o+BigInt(op===7),0,7+Number(op===1),p);if(r===1){const t=v.getBigUint64(p,true),e=v.getBigUint64(p+8,true);history.push([t,e]);live.set(e,t);}}
 else if(op===2||op===3){const [t,e]=history[0]??[999n,0n];r=w.ja_fail_closed(o,t,e+BigInt(op===3));if(r===1)live.delete(e);}
 else r=w.eg_transition(o,({4:2,5:0,6:3})[op],p+64);
 const a=v.getBigUint64(p,true),e=v.getBigUint64(p+8,true);assert.equal(w.ja_snapshot(p+16),1);const vals=[BigInt(r),a,e,...Array.from({length:4},(_,i)=>v.getBigUint64(p+16+8*i,true))];assert.deepEqual(vals,expected.map(BigInt));vals.forEach((x,i)=>b.writeBigInt64LE(x,i*8));md.update(b);steps++;
 }for(const [e,t] of live)assert.equal(w.ja_fail_closed(o,t,e),1);assert.equal(w.eg_transition(o,3,p+64),1);assert.equal(w.eg_release(o),1);
}console.log('JOINT_WASM_PASS',h,steps,md.digest('hex'));
