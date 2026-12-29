import {createCounter} from './controller.mjs';
const count=document.getElementById('count'),status=document.getElementById('status');
const increment=document.getElementById('run'),reset=document.getElementById('reset');
const controller=createCounter({
 createWorker:()=>new Worker('./worker.mjs',{type:'module'}),
 schedule:(fn,ms)=>setTimeout(fn,ms),cancel:id=>clearTimeout(id),
 publish:v=>{count.textContent=String(v.count);status.textContent=v.message;increment.disabled=v.disabled;reset.disabled=v.resetDisabled;}
});
increment.addEventListener('click',controller.increment);
reset.addEventListener('click',controller.reset);
addEventListener('pagehide',controller.hide);
addEventListener('pageshow',controller.show);
