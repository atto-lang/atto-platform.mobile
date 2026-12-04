import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const [out]=process.argv.slice(2);
assert.ok(out); await mkdir(out);
const pub=await readFile(new URL('counter-step.atto',import.meta.url),'utf8');
assert.ok(pub.startsWith('pub fnc counter_step('));
const literal=n=>n<0?'(0 - '+(-n)+')':String(n);
const cases=[];
for(const visibility of ['private','public']){
 const core=visibility==='private'?pub.slice(4):pub;
 for(const count of [-1,0,1,99,100,101])for(const command of [-1,0,1,2]){
  const expected=count<0||count>100?-1:command===1?0:command===0?Math.min(count+1,100):-1;
  const source=core+'pub fnc main(): int { if counter_step('+literal(count)+', '+literal(command)+') eq '+literal(expected)+' then return 42; else return 1; fi }\n';
  const file='case-'+String(cases.length+1).padStart(2,'0')+'.atto';
  await writeFile(join(out,file),source,{flag:'wx'});
  cases.push({file,visibility,count,command,expected:42,sha256:createHash('sha256').update(source).digest('hex')});
 }
}
assert.equal(cases.length,48);
await writeFile(join(out,'cases.json'),JSON.stringify(cases,null,2)+'\n',{flag:'wx'});
console.log('COUNTER_COMMON_CORPUS_48');
