import assert from 'node:assert/strict';
import {createCounter,createNavigation} from './controller.mjs';
const events=['details','back','hide','show'];
for(let n=0;n<4**7;n++){
 let route='counter',visible=true,admitted=true,observed,active=true,changes=0,actual=0,x=n;
 const nav=createNavigation({counter:{hide(){assert.equal(active,true);active=false;actual++;},show(){assert.equal(active,false);active=true;actual++;}},publish:v=>observed=v});
 for(let i=0;i<7;i++){
  const e=events[x%4];x=Math.floor(x/4);
  if(e==='details'&&visible)route='details';
  if(e==='back'&&visible)route='counter';
  if(e==='hide')visible=false;if(e==='show')visible=true;
  const next=visible&&route==='counter';if(next!==admitted){changes++;admitted=next;}
  nav[e]();assert.deepEqual(observed,{route,visible});assert.equal(active,admitted);assert.equal(actual,changes);
 }
}
let view,screen;const workers=[],timers=[];
const counter=createCounter({createWorker:()=>{const w={terminate(){this.closed=true},postMessage(r){this.request=r}};workers.push(w);return w;},schedule:fn=>{timers.push(fn);return timers.length-1;},cancel:()=>{},publish:v=>view=v});
const nav=createNavigation({counter,publish:v=>screen=v});
counter.increment();workers[0].onmessage({data:'1'});
counter.increment();nav.details();
assert.equal(workers[1].closed,true);assert.equal(view.count,1);
workers[1].onmessage({data:'2'});timers[1]();assert.equal(view.count,1);
nav.hide();nav.show();assert.equal(screen.route,'details');counter.increment();assert.equal(workers.length,2);
nav.back();counter.increment();workers[2].onmessage({data:'2'});assert.equal(view.count,2);
console.log('COMPILED_COUNTER_NAVIGATION_PASS 16384 114688');
