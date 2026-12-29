// Persistent actor owns state. UI count is only an acknowledged display copy.
// Once admission is uncertain, terminate the session; never replay or recreate.
export function createCounter({createWorker,schedule,cancel,publish}){
 let worker=null,active=null,next=0,count=0,hidden=false,terminal=false,message='Ready';
 const render=()=>publish({count,message,disabled:hidden||terminal||!!active||count===100,resetDisabled:hidden||terminal||!!active});
 function fail(){
  if(terminal)return;
  terminal=true;
  if(active){cancel(active.timer);active=null;}
  if(worker){worker.terminate();worker=null;}
  message='Session stopped';render();
 }
 function complete(source,data){
  if(terminal||source!==worker)return;
  if(!active||!data||Object.keys(data).sort().join(',')!=='count,id,ok'||data.ok!==true||data.id!==active.id||
      !Number.isInteger(data.count)||data.count<0||data.count>100||
      data.count!==(active.command===1?0:Math.min(count+1,100))){fail();return;}
  cancel(active.timer);active=null;next++;count=data.count;message='Ready';render();
 }
 function start(command){
  if(hidden||terminal||active||(command===0&&count===100))return;
  if(next>=Number.MAX_SAFE_INTEGER){fail();return;}
  try{
   if(!worker){
    const w=createWorker();worker=w;
    w.onmessage=({data})=>complete(w,data);
    w.onerror=w.onmessageerror=()=>{if(worker===w)fail();};
   }
   const ticket={id:next,command,timer:null};active=ticket;message='Running';
   ticket.timer=schedule(()=>{if(active===ticket)fail();},5000);
   worker.postMessage({id:ticket.id,command});
  }catch{fail();return;}
  render();
 }
 // Navigation/background fences admission, not already accepted work.
 // Completion can update the hidden display copy; no cancellation/replay.
 function hide(){hidden=true;render();}
 function show(){hidden=false;render();}
 render();
 return Object.freeze({increment:()=>start(0),reset:()=>start(1),hide,show});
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
