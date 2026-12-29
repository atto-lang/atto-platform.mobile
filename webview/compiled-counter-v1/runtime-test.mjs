import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {runWasm,runJS} from './runtime.mjs';
const [wasmPath,jsPath]=process.argv.slice(2);
assert.ok(wasmPath&&jsPath);
const bytes=new Uint8Array(await readFile(wasmPath));
const ns=await import(pathToFileURL(jsPath));
let cases=0;
for(let count=0;count<=100;count++)for(const command of [0,1]){
 const expected=String(command===1?0:Math.min(count+1,100));
 assert.equal(runWasm(bytes,count,command),expected);
 assert.equal(runJS(ns,count,command),expected);
 cases++;
}
for(const [count,command] of [[-1,0],[101,0],[0,2],[0,-1],[0,0n],[0.5,0],['0',0],[NaN,0],[Infinity,1]]){
 assert.throws(()=>runWasm(bytes,count,command));
 assert.throws(()=>runJS(ns,count,command));
}
assert.throws(()=>runJS({...ns,extra:()=>0n},0,0));
assert.throws(()=>runJS({main:()=>42n,counter_step:()=>101n},0,0));
assert.throws(()=>runJS({main:()=>42n,counter_step:()=>1},0,0));
assert.throws(()=>ns.counter_step(0n));
assert.throws(()=>ns.counter_step(0n,0n,0n));
assert.throws(()=>ns.counter_step(0,0));
console.log('COMPILED_COUNTER_RUNTIME_PASS '+cases+' '+(cases*2)+' 24');
