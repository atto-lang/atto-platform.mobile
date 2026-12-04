import assert from 'node:assert/strict';
import {readFile,readdir,lstat,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const [input,output]=process.argv.slice(2);
assert.ok(input&&output);
const names=['index.html','ui.mjs','controller.mjs','runtime.mjs','worker.mjs'];
const manifest=JSON.parse(await readFile(join(input,'manifest.json'),'utf8'));
assert.ok(['mobile-webview-scalar-v1','mobile-webview-counter-v1','mobile-webview-compiled-counter-v1','mobile-webview-actor-counter-v1','mobile-webview-actor-mailbox-v1'].includes(manifest.profile));
assert.ok(['wasm','js'].includes(manifest.backend));
assert.ok(!['mobile-webview-actor-counter-v1','mobile-webview-actor-mailbox-v1'].includes(manifest.profile)||manifest.backend==='wasm');
names.push(manifest.backend==='wasm'?'guest.wasm':'guest.mjs');
assert.deepEqual(Object.keys(manifest.files).sort(),[...names].sort());
assert.deepEqual((await readdir(input)).sort(),[...names,'manifest.json'].sort());
const files=[];
for(const n of names){
 const path=join(input,n);
 const s=await lstat(path);
 assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=1048576);
 const bytes=await readFile(path);
 assert.equal(bytes.length,s.size);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.files[n]);
 files.push([n,bytes]);
}
await mkdir(output);
for(const [n,bytes] of files)await writeFile(join(output,n),bytes,{flag:'wx'});
console.log('ANDROID_BUNDLE_ASSETS_VERIFIED '+manifest.backend+' '+files.length);
