import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {runWasm,runJS} from '../scalar-v1/runtime.mjs';
const [attoc,jsRoot,llvm,forge,forgeRoot,cl]=process.argv.slice(2);
assert.ok(attoc&&jsRoot&&llvm&&forge&&forgeRoot&&cl);
const {compileProgramV2}=await import(pathToFileURL(resolve(jsRoot,'src/program-v2.mjs')));
const dir=await mkdtemp(join(tmpdir(),'atto-mobile-five-'));
const src=join(dir,'case.atto'),wasm=join(dir,'case.wasm'),exe=join(dir,'llvm.exe'),cpp=join(dir,'forge.cpp'),fexe=join(dir,'forge.exe'),obj=join(dir,'cl.o'),cexe=join(dir,'cl.exe'),host=join(dir,'host.c');
function run(command,args,expected=0,binary=false){
 const p=spawnSync(command,args,{encoding:binary?null:'utf8',timeout:60000,maxBuffer:8*1024*1024});
 assert.ifError(p.error);assert.equal(p.signal,null);
 assert.equal(p.status,expected,String(p.stderr));return p.stdout;
}
const cases=[];
for(let a=1n;a<=8n;a++)for(let b=1n;b<=4n;b++)cases.push({expr:'('+a+' * '+b+') + 9007199254740992 - 9007199254740992',expected:a*b});
cases.push({expr:'0 - 9007199254740993',expected:-9007199254740993n});
cases.push({expr:'9223372036854775807',expected:(1n<<63n)-1n});
cases.push({expr:'0 - 9223372036854775807 - 1',expected:-(1n<<63n)});
try {
 await writeFile(host,'#include <stdint.h>\n#include <stdio.h>\n#include <inttypes.h>\nextern int32_t oreslang_scalar_entry(int64_t,int64_t,int64_t,int64_t,int64_t*);\nint main(void){int64_t n=0;if(oreslang_scalar_entry(0,0,0,0,&n)!=0)return 1;printf("%" PRId64 "\\n",n);return 0;}\n');
 let n=0,llvmCount=0;
 for(const c of cases){
  const source='pub fnc main(): int { return '+c.expr+'; }\n';
  await writeFile(src,source);
  for(const p of [wasm,exe,cpp,fexe,obj,cexe])await rm(p,{force:true});
  run(resolve(attoc),[src,'-o',wasm]);
  assert.equal(runWasm(await readFile(wasm)),String(c.expected));
  assert.equal(runJS(await import('data:text/javascript,'+encodeURIComponent(compileProgramV2(source)))),String(c.expected));
  run(resolve(forge),[src,'-o',cpp]);
  run('c++',['-std=c++20','-O2','-I',resolve(forgeRoot,'include'),cpp,'-o',fexe]);
  assert.equal(run(fexe,[]).trim(),String(c.expected));
  await writeFile(obj,run(resolve(cl),['emit-object',src],0,true));
  run('cc',[host,obj,'-o',cexe]);
  assert.equal(run(cexe,[]).trim(),String(c.expected));
  if(c.expected>=0n&&c.expected<=127n){
   run(resolve(llvm),[src,'-o',exe]);
   run(exe,[],Number(c.expected));llvmCount++;
  }
  n++;
  console.log('FIVE_BACKEND_CASE '+n+' '+c.expected+' llvm='+ (c.expected>=0n&&c.expected<=127n?'executed':'full-width exit not applicable'));
 }
 assert.equal(n,35);assert.equal(llvmCount,32);
 console.log(JSON.stringify({sourceCases:n,commonFiveBackendCases:llvmCount,guestExecutions:n*4+llvmCount}));
} finally {await rm(dir,{recursive:true,force:true});}
