import {createMailbox} from '../actor-counter-v1/mailbox.mjs';
// UI-side admission ring bounds the transport: one request posted at a time.
// The worker owns the actual compiled actor. No automatic restart or replay.
export function createCounter({createWorker,schedule,cancel,publish,settle=()=>{}}){
 let worker=null,active=null,count=0,hidden=false,terminal=false,pumping=false,message='Ready';
 const capacity=4;
 const box=createMailbox({capacity,execute:request=>new Promise((resolve,reject)=>{
  if(terminal){reject(Error('terminal'));return;}
  try{
   if(!worker){
    const w=createWorker();worker=w;
    w.onmessage=({data})=>{
     if(w!==worker||terminal)return;
     const t=active;
     if(!t){stop();render();return;}
     if(!data||Object.keys(data).sort().join(',')!=='count,id,ok'||data.ok!==true||data.id!==t.request.id||
        data.count!==(t.request.command===1?0:Math.min(count+1,100))){stop();return;}
     cancel(t.timer);active=null;t.resolve(data);
    };
    w.onerror=w.onmessageerror=()=>{if(w===worker){stop();render();}};
   }
   const t={request,resolve,reject,timer:null};active=t;
   t.timer=schedule(()=>{if(active===t)stop();},5000);
   worker.postMessage(request);
  }catch(e){if(active)stop();else{stop();reject(e);}}
 })});
 function stop(){
  if(terminal)return;
  terminal=true;message='Session stopped';
  const t=active;active=null;
  if(t){cancel(t.timer);t.reject(Error('uncertain receive'));}
  if(worker){const w=worker;worker=null;w.terminate();}
 }
 function render(){
  const s=box.snapshot(),blocked=hidden||terminal||s.pending===capacity;
  publish({count,message,pending:s.pending,disabled:blocked||(s.pending===0&&count===100),resetDisabled:blocked,burstDisabled:blocked||s.pending!==0||count===100});
 }
 async function pump(){
  if(pumping)return;
  pumping=true;
  try{
   while(box.snapshot().pending){
    const results=await box.drainOne();
    for(const result of results){
     if(result.outcome==='completed'){count=result.count;settle(result);}
     else{stop();settle(result);}
    }
    if(results.length===0)break;
    if(!terminal)message=box.snapshot().pending?'Running':'Ready';
    render();
   }
  }finally{pumping=false;}
 }
 function admit(command){
  if(hidden||terminal||(command===0&&box.snapshot().pending===0&&count===100))return false;
  const r=box.admit({id:box.snapshot().next,command});
  if(!r.ok){if(r.reason==='exhausted')stop();render();return false;}
  message='Running';render();void pump();return true;
 }
 function hide(){hidden=true;render();}
 function show(){hidden=false;render();}
 render();
 return Object.freeze({increment:()=>admit(0),reset:()=>admit(1),burst:()=>{for(let i=0;i<4;i++)admit(0);},hide,show});
}
// Finite internal screen navigation. Page visibility and route admission
// are independent; the counter is active only when both permit it.
export function createNavigation({counter,publish}){
  let route='counter',visible=true,admitted=true;
  function reconcile(){
    const next=visible&&route==='counter';
    if(next!==admitted){admitted=next;if(next)counter.show();else counter.hide();}
    publish({route,visible});
  }
  function details(){if(!visible||route!=='counter')return;route='details';reconcile();}
  function back(){if(!visible||route!=='details')return;route='counter';reconcile();}
  function hide(){if(!visible)return;visible=false;reconcile();}
  function show(){if(visible)return;visible=true;reconcile();}
  publish({route,visible});
  return Object.freeze({details,back,hide,show});
}
