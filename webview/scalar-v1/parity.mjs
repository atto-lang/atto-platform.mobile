import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {runWasm,runJS} from './runtime.mjs';
const [attoc,jsRoot]=process.argv.slice(2);
assert.ok(attoc&&jsRoot);
const {compileProgramV2}=await import(pathToFileURL(resolve(jsRoot,'src/program-v2.mjs')));
const dir=await mkdtemp(join(tmpdir(),'atto-mobile-parity-'));
const src=join(dir,'case.atto'),wasm=join(dir,'case.wasm');
const cases=[];
for(let a=1n;a<=8n;a++)for(let b=1n;b<=4n;b++){
  cases.push({expression:'('+a+' * '+b+') + 9007199254740992 - 9007199254740992',expected:String(a*b)});
}
cases.push({expression:'9223372036854775807',expected:'9223372036854775807'});
cases.push({expression:'0 - 9223372036854775807 - 1',expected:'-9223372036854775808'});
cases.push({expression:'0 - 9007199254740993',expected:'-9007199254740993'});
try {
  for(const [index,c] of cases.entries()){
    const source='pub fnc main(): int { return '+c.expression+'; }\n';
    await writeFile(src,source);await rm(wasm,{force:true});
    const p=spawnSync(resolve(attoc),[src,'-o',wasm],{encoding:'utf8',timeout:30000});
    assert.ifError(p.error);assert.equal(p.status,0,p.stderr);
    const wb=await readFile(wasm);
    const esm=compileProgramV2(source);
    const ns=await import('data:text/javascript,'+encodeURIComponent(esm));
    assert.equal(runWasm(wb),c.expected,'WASM '+index);
    assert.equal(runJS(ns),c.expected,'JS '+index);
  }
  const invalid='pub fnc main(): int { return unknown_mobile_value; }\n';
  await writeFile(src,invalid);await rm(wasm,{force:true});
  const p=spawnSync(resolve(attoc),[src,'-o',wasm],{encoding:'utf8',timeout:30000});
  assert.ifError(p.error);assert.equal(p.signal,null);assert.notEqual(p.status,0);
  await assert.rejects(readFile(wasm),{code:'ENOENT'});
  assert.throws(()=>compileProgramV2(invalid));
  console.log(JSON.stringify({sourceCases:cases.length,guestExecutions:2*cases.length,compilerRejections:2}));
} finally {await rm(dir,{recursive:true,force:true});}
