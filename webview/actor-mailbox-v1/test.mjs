import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createActorSession} from '../actor-counter-v1/runtime.mjs';
import {createJSActorSession} from './runtime-js.mjs';
import {pathToFileURL} from 'node:url';
import {createCounter,createNavigation} from './controller.mjs';
const path=process.argv[2];
const makeSession=path.endsWith('.mjs')?async()=>createJSActorSession(await import(pathToFileURL(path))):async()=>createActorSession(new Uint8Array(await readFile(path)));
const tick=()=>new Promise(r=>setImmediate(r));
async function harness(){
 const session=await makeSession(),sent=[],settled=[],timers=[];
 let view,w,created=0,closed=0,screen;
 const api=createCounter({createWorker:()=>{created++;return w={postMessage:r=>sent.push(structuredClone(r)),terminate:()=>closed++};},schedule:fn=>{timers.push(fn);return timers.length-1;},cancel:()=>{},publish:v=>view=v,settle:r=>settled.push(r)});
 const nav=createNavigation({counter:api,publish:v=>screen=v});
 async function deliver(i){w.onmessage({data:await session.command(sent[i])});await tick();}
 return {api,nav,sent,settled,timers,deliver,get view(){return view},get w(){return w},get created(){return created},get closed(){return closed},get screen(){return screen}};
}
const h=await harness();
h.api.burst();assert.equal(h.sent.length,1);assert.equal(h.view.pending,4);assert.equal(h.api.reset(),false);
h.nav.details();assert.equal(h.api.increment(),false);
for(let i=0;i<4;i++){await h.deliver(i);assert.equal(h.view.count,i+1);}
assert.equal(h.view.pending,0);h.nav.back();assert.equal(h.api.reset(),true);await h.deliver(4);assert.equal(h.view.count,0);
assert.deepEqual(h.settled.map(r=>r.id),[0,1,2,3,4]);assert.equal(h.created,1);
h.timers[0]();assert.equal(h.closed,0);
const f=await harness();f.api.burst();f.timers[0]();await tick();
assert.deepEqual(f.settled,[{id:0,outcome:'uncertain'},...Array.from({length:3},(_,i)=>({id:i+1,outcome:'not-executed'}))]);
assert.equal(f.view.pending,0);assert.equal(f.view.count,0);assert.equal(f.closed,1);assert.equal(f.api.reset(),false);
const bad=await harness();bad.api.burst();bad.w.onmessage({data:{id:1,ok:true,count:1}});await tick();assert.equal(bad.settled.length,4);assert.equal(bad.view.count,0);
console.log('MOBILE_ACTOR_MAILBOX_UI_PASS 5 8');
