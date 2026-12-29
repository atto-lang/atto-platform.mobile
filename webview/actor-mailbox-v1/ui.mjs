import {createCounter,createNavigation} from './controller.mjs';
const count=document.getElementById('count'),status=document.getElementById('status');
const increment=document.getElementById('run'),reset=document.getElementById('reset');
const burst=document.getElementById('burst'),pending=document.getElementById('pending');
const saved=document.getElementById('saved-count');
const controller=createCounter({
 createWorker:()=>new Worker('./worker.mjs',{type:'module'}),
 schedule:(fn,ms)=>setTimeout(fn,ms),cancel:id=>clearTimeout(id),
 publish:v=>{count.textContent=String(v.count);saved.textContent=String(v.count);status.textContent=v.message;increment.disabled=v.disabled;reset.disabled=v.resetDisabled;burst.disabled=v.burstDisabled;pending.textContent='Pending: '+v.pending;}
});
increment.addEventListener('click',controller.increment);
reset.addEventListener('click',controller.reset);
burst.addEventListener('click',controller.burst);
const navigation=createNavigation({counter:controller,publish:v=>{
 document.getElementById('counter-page').hidden=v.route!=='counter';
 document.getElementById('details-page').hidden=v.route!=='details';
}});
document.getElementById('details').addEventListener('click',navigation.details);
document.getElementById('back').addEventListener('click',navigation.back);
addEventListener('pagehide',navigation.hide);
addEventListener('pageshow',navigation.show);
