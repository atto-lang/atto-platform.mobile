import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { runWasm, runJS, result } from './runtime.mjs';
const [attoc, jsRoot] = process.argv.slice(2);
assert.ok(attoc && jsRoot, 'requires real native Rust attoc and JS compiler source checkout');
const source = await readFile(new URL('scalar.atto',import.meta.url),'utf8');
const {compileProgramV2} = await import(pathToFileURL(resolve(jsRoot,'src/program-v2.mjs')));
const dir = await mkdtemp(join(tmpdir(),'atto-mobile-scalar-'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pack = fileURLToPath(new URL('pack.mjs',import.meta.url));
function command(exe,args,expected=0) {
  const run = spawnSync(exe,args,{encoding:'utf8',timeout:30000});
  assert.ifError(run.error);
  assert.equal(run.signal,null);
  if (expected === 0) assert.equal(run.status,0,run.stderr);
  else assert.notEqual(run.status,0);
}
async function snapshot(path) {
  const files = (await readdir(path)).sort();
  const manifest = JSON.parse(await readFile(join(path,'manifest.json'),'utf8'));
  assert.deepEqual(files,[...Object.keys(manifest.files),'manifest.json'].sort());
  for (const [name,digest] of Object.entries(manifest.files)) assert.equal(sha(await readFile(join(path,name))),digest);
  return manifest;
}
try {
  const wasm = join(dir,'guest.wasm'), js = join(dir,'guest.mjs');
  const src = join(dir,'scalar.atto');
  await writeFile(src,source);
  command(resolve(attoc),[src,'-o',wasm]);
  await writeFile(js,compileProgramV2(source));
  for (const [mode,input] of [['wasm',wasm],['js',js]]) {
    const digest = sha(await readFile(input));
    const out = join(dir,mode), again = join(dir,mode+'-again');
    command(process.execPath,[pack,mode,input,digest,out]);
    command(process.execPath,[pack,mode,input,digest,again]);
    assert.deepEqual(await snapshot(out),await snapshot(again));
    command(process.execPath,[pack,mode,input,digest,out],1);
    const denied = join(dir,mode+'-denied');
    command(process.execPath,[pack,mode,input,'0'.repeat(64),denied],1);
    await assert.rejects(readdir(denied),{code:'ENOENT'});
    const got = mode === 'wasm' ? runWasm(await readFile(join(out,'guest.wasm'))) : runJS(await import(pathToFileURL(join(out,'guest.mjs'))));
    assert.equal(got,'42');
    console.log(mode+' compiler-generated bundled guest: '+got+' sha256='+digest);
  }
  const malformed = join(dir,'malformed.wasm'); await writeFile(malformed,'not wasm');
  command(process.execPath,[pack,'wasm',malformed,sha(await readFile(malformed)),join(dir,'bad')],1);
  for(const n of [42,1n<<63n,-(1n<<63n)-1n,null]) assert.throws(()=>result(n));
  assert.equal(result(-(1n<<63n)),'-9223372036854775808');
  assert.equal(result((1n<<63n)-1n),'9223372036854775807');
  console.log('MOBILE_SCALAR_BUNDLE_HOST_PASS');
} finally { await rm(dir,{recursive:true,force:true}); }
