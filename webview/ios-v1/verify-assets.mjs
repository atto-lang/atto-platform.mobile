import assert from 'node:assert/strict';
import {readFile,lstat,readdir,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const [input,output]=process.argv.slice(2);
assert.ok(input&&output);
const manifest=JSON.parse(await readFile(join(input,'manifest.json'),'utf8'));
assert.ok(['mobile-webview-scalar-v1','mobile-webview-counter-v1','mobile-webview-compiled-counter-v1','mobile-webview-actor-counter-v1','mobile-webview-actor-mailbox-v1'].includes(manifest.profile));
assert.ok(['js','wasm'].includes(manifest.backend));
assert.ok(!['mobile-webview-actor-counter-v1','mobile-webview-actor-mailbox-v1'].includes(manifest.profile)||manifest.backend==='wasm');
const guestName=manifest.backend==='wasm'?'guest.wasm':'guest.mjs';
const names=['index.html','ui.mjs','controller.mjs','runtime.mjs','worker.mjs',guestName];
assert.deepEqual(Object.keys(manifest.files).sort(),[...names].sort());
assert.deepEqual((await readdir(input)).sort(),[...names,'manifest.json'].sort());
const bytes=new Map();
for(const n of names){
 const p=join(input,n), s=await lstat(p);
 assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=1048576);
 const b=await readFile(p);assert.equal(b.length,s.size);
 assert.equal(createHash('sha256').update(b).digest('hex'),manifest.files[n]);bytes.set(n,b);
}
await mkdir(output);
for(const n of names)await writeFile(join(output,n),bytes.get(n),{flag:'wx'});
console.log('IOS_BUNDLE_ASSETS_VERIFIED '+manifest.backend+' '+names.length);
