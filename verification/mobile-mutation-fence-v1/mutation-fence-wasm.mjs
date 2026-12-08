import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
const {instance}=await WebAssembly.instantiate(await readFile(process.argv[2]));const w=instance.exports;assert.deepEqual(Object.keys(w).sort(),['__heap_base','memory','mf_bind','mf_call'].sort());const p=Number(w.__heap_base.value);while(w.memory.buffer.byteLength<p+2304)w.memory.grow(1);const v=new DataView(w.memory.buffer),md=createHash('sha256'),b=Buffer.alloc(8+260*8),sentinel=0x5555555555555555n;
function identity(d,g){for(let i=0;i<16;i++)v.setUint8(p+i,d);v.setBigUint64(p+16,BigInt(g),true)}let steps=0;
for(const line of (await readFile(process.argv[3],'utf8')).trim().split('\n')){const [d,g,op,args,rc,words]=JSON.parse(line);identity(d,g);args.forEach((x,i)=>v.setBigInt64(p+32+8*i,BigInt(x),true));for(let i=0;i<260;i++)v.setBigUint64(p+80+8*i,sentinel,true);
 const r=w.mf_call(p,op,p+32,p+80);assert.equal(r,rc);b.writeBigInt64LE(BigInt(r));for(let i=0;i<260;i++){const x=v.getBigUint64(p+80+8*i,true);assert.equal(x,i<words.length?BigInt(words[i]):sentinel);b.writeBigUInt64LE(x,8+8*i);}md.update(b);steps++;
 if(steps===1){assert.equal(w.mf_bind(p),1);identity(d,g+1);assert.equal(w.mf_bind(p),0);}
}console.log('MUTATION_FENCE_WASM_PASS',steps,md.digest('hex'));
