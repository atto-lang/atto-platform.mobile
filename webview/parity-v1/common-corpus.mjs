import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const [out]=process.argv.slice(2);
assert.ok(out);
await mkdir(out);
const cases=[];
for(let a=1;a<=8;a++)for(let b=1;b<=4;b++){
 const id='case-'+String(cases.length+1).padStart(2,'0');
 const source='pub fnc main(): int { return ('+a+' * '+b+') + 9007199254740992 - 9007199254740992; }\n';
 const file=id+'.atto';
 await writeFile(join(out,file),source,{flag:'wx'});
 cases.push({file,expected:a*b,sha256:createHash('sha256').update(source).digest('hex')});
}
await writeFile(join(out,'cases.json'),JSON.stringify(cases,null,2)+'\n',{flag:'wx'});
console.log('COMMON_MOBILE_SOURCE_CASES '+cases.length);
