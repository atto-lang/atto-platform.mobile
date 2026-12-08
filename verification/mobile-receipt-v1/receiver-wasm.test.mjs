import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const {instance}=await WebAssembly.instantiate(await readFile(process.argv[2]));const w=instance.exports,p=Number(w.__heap_base.value);while(w.memory.buffer.byteLength<p+8)w.memory.grow(1);const v=new DataView(w.memory.buffer),md=createHash('sha256'),b=Buffer.alloc(8);function emit(x){b.writeBigInt64LE(BigInt(x));md.update(b);}
let count=0n,steps=0;
for(let h=0;h<6**6;h++){const e=BigInt(h+1),t=BigInt(h);assert.equal(w.rx_reserve(e,1n,t),1);let state=1,value=0n,x=h;
 for(let j=0;j<6;j++){const op=x%6;x=Math.floor(x/6);let expected=0,r;if(op<2){const val=op===0?42n:-7n;r=w.rx_apply(e,1n,t,val);if(state===1){state=2;value=val;count++;expected=1;}else if(state===2&&val===value)expected=2;}
 else if(op===2){r=w.rx_forget(e,1n,t);if(state===2){state=0;expected=1;}}else if(op===3)r=w.rx_apply(e,2n,t,42n);else if(op===4)r=w.rx_forget(e,1n,t+1n);else r=w.rx_reserve(e,1n,t);
 assert.equal(r,expected);emit(r);assert.equal(w.rx_count(p),1);assert.equal(v.getBigUint64(p,true),count);emit(count);steps++;}
 if(state===1){assert.equal(w.rx_apply(e,1n,t,0n),1);count++;state=2;}if(state===2)assert.equal(w.rx_forget(e,1n,t),1);
}console.log('RECEIVER_WASM_PASS',6**6,steps,md.digest('hex'));
