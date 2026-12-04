import assert from 'node:assert/strict';
import {createCounter,createNavigation} from './controller.mjs';
const events=['inc','reset','hide','show','good','bad','timeout','old'];
for(let n=0;n<8**5;n++){
 let view,w,created=0,closed=0,timers=[],sent=[],x=n;
 const api=createCounter({createWorker:()=>{created++;w={postMessage:v=>sent.push(v),terminate:()=>closed++};return w;},schedule:fn=>{timers.push(fn);return timers.length-1;},cancel:()=>{},publish:v=>view=v});
 let count=0,hidden=false,terminal=false,active=null,next=0,hasWorker=false;
 for(let i=0;i<5;i++){
  const e=events[x%8];x=Math.floor(x/8);
  if(e==='inc'||e==='reset'){
   const cmd=e==='inc'?0:1;
   api[cmd===0?'increment':'reset']();
   if(!hidden&&!terminal&&!active&&(cmd===1||count<100)){active={id:next,command:cmd};hasWorker=true;assert.deepEqual(sent.at(-1),active);}
  }
  if(e==='hide'){hidden=true;api.hide();}
  if(e==='show'){hidden=false;api.show();}
  if(e==='good'&&active){const v=active.command===1?0:count+1;w.onmessage({data:{id:next,ok:true,count:v}});count=v;next++;active=null;}
  if(e==='bad'&&active){w.onmessage({data:{id:next,ok:true,count:101}});terminal=true;active=null;}
  if(e==='timeout'&&active){timers.at(-1)();terminal=true;active=null;}
  if(e==='old'&&timers.length>1&&(!active||timers.length>1)){timers[0]();}
  assert.equal(view.count,count);
  assert.equal(view.disabled,hidden||terminal||!!active||count===100);
  assert.equal(view.resetDisabled,hidden||terminal||!!active);
  assert.equal(created,hasWorker?1:0);
  assert.equal(closed,terminal&&hasWorker?1:0);
 }
}
let view,screen,w,created=0,sent=[];
const api=createCounter({createWorker:()=>{created++;w={postMessage:v=>sent.push(v),terminate(){}};return w;},schedule:()=>0,cancel:()=>{},publish:v=>view=v});
const nav=createNavigation({counter:api,publish:v=>screen=v});
api.increment();nav.details();api.reset();assert.equal(sent.length,1);
w.onmessage({data:{id:0,ok:true,count:1}});assert.equal(view.count,1);
nav.hide();nav.show();assert.equal(screen.route,'details');api.increment();assert.equal(sent.length,1);
nav.back();api.reset();w.onmessage({data:{id:1,ok:true,count:0}});assert.equal(view.count,0);assert.equal(created,1);
console.log('MOBILE_ACTOR_UI_MODEL_PASS 32768 163840');
