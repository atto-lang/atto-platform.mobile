import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const {instance}=await WebAssembly.instantiate(await readFile(process.argv[2]));
const w=instance.exports,p=Number(w.__heap_base.value);while(w.memory.buffer.byteLength<p+64)w.memory.grow(1);
const v=new DataView(w.memory.buffer), md=createHash('sha256');const b=Buffer.alloc(8);function emit(x){b.writeBigInt64LE(BigInt(x));md.update(b);}
let steps=0;
for(let h=0;h<6**6;h++){
 assert.equal(w.ro_reserve(1n,BigInt(h),7,p),1);const epoch=v.getBigUint64(p,true);let state=1,value=0n,x=h;
 for(let j=0;j<6;j++){
  const op=x%6;x=Math.floor(x/6);let expected=0,r;
  if(op===0||op===1){const val=op===0?42n:-7n;r=w.ro_closed(epoch,val);if(state===1){state=2;value=val;expected=1;}}
  else if(op===2){r=w.ro_peek(epoch,p);if(state===2){expected=1;assert.deepEqual([v.getBigUint64(p,true),v.getBigUint64(p+8,true),v.getBigUint64(p+16,true),v.getBigInt64(p+24,true)],[epoch,1n,BigInt(h),value]);}}
  else if(op===3){r=w.ro_ack(epoch,1n,BigInt(h));if(state===2){expected=1;state=0;}}
  else if(op===4)r=w.ro_ack(epoch,2n,BigInt(h));
  else r=w.ro_ack(epoch,1n,BigInt(h+1));
  assert.equal(r,expected);emit(r);if(op===2&&r===1){for(let k=0;k<4;k++)emit(v.getBigInt64(p+k*8,true));}steps++;
 }
 if(state===1)assert.equal(w.ro_closed(epoch,0n),1);if(state)assert.equal(w.ro_ack(epoch,1n,BigInt(h)),1);
}
console.log('RECEIPT_WASM_ORACLE_PASS',6**6,steps,md.digest('hex'));
