import { readFile, mkdir, writeFile, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { wasmModule } from './runtime.mjs';
import { wasmModule as callableModule } from '../compiled-counter-v1/runtime.mjs';
import { createActorSession } from '../actor-counter-v1/runtime.mjs';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [mode, input, digest, out, profile='scalar', ...extra] = process.argv.slice(2);
if (extra.length || !['scalar','counter','compiled-counter','actor-counter','actor-mailbox'].includes(profile) || !['wasm','js'].includes(mode) || !input || !out || !/^[a-f0-9]{64}$/.test(digest ?? '')) throw Error('usage: node pack.mjs wasm|js artifact sha256 new-output-dir [scalar|counter|compiled-counter|actor-counter|actor-mailbox]');
const metadata = await stat(input);
if (!metadata.isFile() || metadata.size === 0 || metadata.size > 1048576) throw Error('invalid artifact size');
const guest = await readFile(input);
if (guest.length !== metadata.size || sha(guest) !== digest) throw Error('artifact digest mismatch');
if(profile==='actor-counter'&&mode!=='wasm')throw Error('actor-counter requires WASM');
if (mode === 'wasm') (['actor-counter','actor-mailbox'].includes(profile)?createActorSession:profile==='compiled-counter'?callableModule:wasmModule)(guest);
else new TextDecoder('utf-8',{fatal:true}).decode(guest); // trusted compiler output, not JS validation
const names = ['index.html','ui.mjs','runtime.mjs','controller.mjs'];
const files = await Promise.all(names.map(async name => [name, await readFile(new URL(profile==='actor-mailbox'&&mode==='js'&&name==='runtime.mjs'?'../actor-mailbox-v1/runtime-js.mjs':profile==='actor-mailbox'&&name!=='runtime.mjs'?'../actor-mailbox-v1/'+name:['actor-counter','actor-mailbox'].includes(profile)?'../actor-counter-v1/'+name:profile==='compiled-counter'?'../compiled-counter-v1/'+name:profile==='counter' && name!=='runtime.mjs' ? '../counter-v1/'+name : name, import.meta.url))]));
const worker = profile==='actor-mailbox'&&mode==='js'?await readFile(new URL('../actor-mailbox-v1/worker-js.mjs',import.meta.url)):['actor-counter','actor-mailbox'].includes(profile)?await readFile(new URL('../actor-counter-v1/worker-wasm.mjs',import.meta.url)):profile==='compiled-counter' ? await readFile(new URL('../compiled-counter-v1/worker-'+mode+'.mjs',import.meta.url)) : mode === 'wasm'
  ? "import {runWasm} from './runtime.mjs';\ntry { const r = await fetch('./guest.wasm', {redirect:'error'}); if (!r.ok) throw Error('load'); postMessage(runWasm(new Uint8Array(await r.arrayBuffer()))); } catch { postMessage(null); }\n"
  : "import {runJS} from './runtime.mjs';\ntry { postMessage(runJS(await import('./guest.mjs'))); } catch { postMessage(null); }\n";
if(profile==='actor-mailbox'){
 const entry=files.find(([name])=>name==='controller.mjs');
 const code=entry[1].toString('utf8');
 const prefix="import {createMailbox} from '../actor-counter-v1/mailbox.mjs';\n";
 if(!code.startsWith(prefix))throw Error('missing canonical mailbox import');
 const mailbox=await readFile(new URL('../actor-counter-v1/mailbox.mjs',import.meta.url),'utf8');
 entry[1]=Buffer.from(mailbox+'\n'+code.slice(prefix.length));
}
files.push(['worker.mjs',Buffer.from(worker)], [mode === 'wasm' ? 'guest.wasm':'guest.mjs',guest]);
const manifest = {profile:'mobile-webview-'+profile+'-v1',backend:mode,files:Object.fromEntries(files.map(([name,bytes])=>[name,sha(bytes)]))};
files.push(['manifest.json',Buffer.from(JSON.stringify(manifest,null,2)+'\n')]);
await mkdir(out); // never overwrite existing output
try {
  for (const [name, bytes] of files) await writeFile(join(out,name),bytes,{flag:'wx'});
} catch(e) { await rm(out,{recursive:true,force:true}); throw e; }
