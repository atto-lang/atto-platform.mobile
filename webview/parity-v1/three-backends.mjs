import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {runWasm,runJS} from '../scalar-v1/runtime.mjs';
const [attoc,jsRoot,llvm]=process.argv.slice(2);
assert.ok(attoc&&jsRoot&&llvm,'real compiler paths required');
const {compileProgramV2}=await import(pathToFileURL(resolve(jsRoot,'src/program-v2.mjs')));
const dir=await mkdtemp(join(tmpdir(),'atto-mobile-three-'));
const src=join(dir,'case.atto'),wasm=join(dir,'case.wasm'),exe=join(dir,'case.exe');
function run(command,args,expected){
 const p=spawnSync(command,args,{encoding:'utf8',timeout:30000});
 assert.ifError(p.error);assert.equal(p.signal,null);
 assert.equal(p.status,expected,p.stderr);
}
const cases=[];
for(let a=1n;a<=8n;a++)for(let b=1n;b<=4n;b++){
 cases.push({expr:'('+a+' * '+b+') + 9007199254740992 - 9007199254740992',expected:a*b});
}
cases.push({expr:'9223372036854775807',expected:(1n<<63n)-1n});
cases.push({expr:'0 - 9223372036854775807 - 1',expected:-(1n<<63n)});
cases.push({expr:'0 - 9007199254740993',expected:-9007199254740993n});
const literal=n=>n===-(1n<<63n)?'(0 - 9223372036854775807 - 1)':n<0n?'(0 - '+(-n)+')':String(n);
try {
 for(const [i,c] of cases.entries()){
   // Same source across all three. Native process exits only with portable
   // status; full i64 comparison occurs inside the compiled guest.
   const source='pub fnc main(): int { if ('+c.expr+') eq '+literal(c.expected)+' then return 42; else return 1; fi }\n';
   await writeFile(src,source);
   await rm(wasm,{force:true});await rm(exe,{force:true});
   run(resolve(attoc),[src,'-o',wasm],0);
   run(resolve(llvm),[src,'-o',exe],0);
   assert.equal(runWasm(await readFile(wasm)),'42','WASM '+i);
   assert.equal(runJS(await import('data:text/javascript,'+encodeURIComponent(compileProgramV2(source)))),'42','JS '+i);
   const bytes=await readFile(exe);
   assert.deepEqual([...bytes.subarray(0,5)],[127,69,76,70,2]);
   run(exe,[],42);
 }
 // A false comparison must actually take the non-success path on every backend.
 const negative='pub fnc main(): int { if 6 * 7 eq 41 then return 42; else return 1; fi }\n';
 await writeFile(src,negative);await rm(wasm,{force:true});await rm(exe,{force:true});
 run(resolve(attoc),[src,'-o',wasm],0);
 run(resolve(llvm),[src,'-o',exe],0);
 assert.equal(runWasm(await readFile(wasm)),'1');
 assert.equal(runJS(await import('data:text/javascript,'+encodeURIComponent(compileProgramV2(negative)))),'1');
 run(exe,[],1);
 console.log(JSON.stringify({sourceCases:cases.length,guestExecutions:cases.length*3,negativeBranchExecutions:3}));
} finally {await rm(dir,{recursive:true,force:true});}
