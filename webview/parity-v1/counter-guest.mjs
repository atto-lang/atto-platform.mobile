import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {runWasm,runJS} from '../scalar-v1/runtime.mjs';
const [backend,compiler,extra,visibility='public']=process.argv.slice(2);
assert.ok(['public','private'].includes(visibility));
assert.ok(['wasm','js','llvm','forge','cranelift'].includes(backend)&&compiler);
const {compileProgramV2}=backend==='js'?await import(pathToFileURL(resolve(compiler,'src/program-v2.mjs'))):{};
const publicCore=await readFile(new URL('counter-step.atto',import.meta.url),'utf8');
assert.ok(publicCore.startsWith('pub fnc counter_step('));
const core=visibility==='private'?publicCore.slice(4):publicCore;
const dir=await mkdtemp(join(tmpdir(),'atto-counter-transition-'));
const source=join(dir,'case.atto'), artifact=join(dir,'case.out'), exe=join(dir,'case.exe'), host=join(dir,'host.c');
const literal=n=>n<0?'(0 - '+(-n)+')':String(n);
function run(cmd,args,status=0,binary=false){
 const p=spawnSync(cmd,args,{encoding:binary?null:'utf8',timeout:60000,maxBuffer:8*1024*1024});
 assert.ifError(p.error);assert.equal(p.signal,null);assert.equal(p.status,status,String(p.stderr));return p.stdout;
}
try {
 await writeFile(host,'#include <stdint.h>\n#include <stdio.h>\n#include <inttypes.h>\nextern int32_t oreslang_scalar_entry(int64_t,int64_t,int64_t,int64_t,int64_t*);\nint main(void){int64_t n=0;if(oreslang_scalar_entry(0,0,0,0,&n)!=0)return 1;printf("%" PRId64 "\\n",n);return 0;}\n');
 let cases=0;
 for(const count of [-1,0,1,99,100,101])for(const command of [-1,0,1,2]){
  const expected=count<0||count>100?-1:command===1?0:command===0?Math.min(count+1,100):-1;
  const input=core+'pub fnc main(): int { if counter_step('+literal(count)+', '+literal(command)+') eq '+literal(expected)+' then return 42; else return 1; fi }\n';
  await writeFile(source,input);
  await rm(artifact,{force:true});await rm(exe,{force:true});
  if(backend==='wasm'){run(resolve(compiler),[source,'-o',artifact]);assert.equal(runWasm(await readFile(artifact)),'42');}
  if(backend==='js'){const ns=await import('data:text/javascript,'+encodeURIComponent(compileProgramV2(input)));assert.equal(ns.main(),42n);if(visibility==='public')assert.equal(ns.counter_step(BigInt(count),BigInt(command)),BigInt(expected));else assert.equal(Object.hasOwn(ns,'counter_step'),false);}
  if(backend==='llvm'){run(resolve(compiler),[source,'-o',exe]);assert.deepEqual([...((await readFile(exe)).subarray(0,5))],[127,69,76,70,2]);run(exe,[],42);}
  if(backend==='forge'){const cpp=artifact+'.cpp';await rm(cpp,{force:true});run(resolve(compiler),[source,'-o',cpp]);run('c++',['-std=c++20','-O2','-I',resolve(extra,'include'),cpp,'-o',exe]);assert.equal(run(exe,[]).trim(),'42');}
  if(backend==='cranelift'){await writeFile(artifact,run(resolve(compiler),['emit-object',source],0,true));run('cc',[host,artifact,'-o',exe]);assert.equal(run(exe,[]).trim(),'42');}
  console.log('COUNTER_GUEST_CASE '+backend+' '+(++cases)+' '+count+' '+command+' '+expected);
 }
 assert.equal(cases,24);
 console.log('COUNTER_GUEST_PASS '+backend+' '+cases+' '+visibility);
}finally{await rm(dir,{recursive:true,force:true});}
