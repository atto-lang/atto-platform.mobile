// The guest computes the next value; host validates and publishes it.
export function createCounter({createWorker,schedule,cancel,publish}){
  let count=0,hidden=false,active=null,message='Ready';
  const render=()=>publish({count,message,disabled:hidden||!!active||count===100,resetDisabled:hidden});
  function retire(ticket){
    if(active!==ticket)return false;
    active=null;
    cancel(ticket.deadline);
    ticket.worker.terminate();
    return true;
  }
  function complete(ticket,data){
    if(!retire(ticket))return;
    // A stale result cannot publish. An invalid result preserves the old state.
    const value=typeof data==='string'&&/^(0|[1-9][0-9]?|100)$/.test(data)?Number(data):-1;
    const valid=ticket.before===count&&(ticket.command===1?value===0:value===count+1&&value<=100);
    if(valid){count=value;message='Ready';}else message='Invalid result';
    render();
  }
  function fail(ticket,next){if(retire(ticket)){message=next;render();}}
  function start(command){
    if(hidden||(command===0&&(active||count===100)))return;
    if(active)retire(active);
    let worker;
    try{worker=createWorker();}catch{message='Unavailable';render();return;}
    const ticket={worker,before:count,command,deadline:null};
    active=ticket;message='Running';
    try{
      ticket.deadline=schedule(()=>fail(ticket,'Timed out'),5000);
      worker.onmessage=({data})=>complete(ticket,data);
      worker.onerror=worker.onmessageerror=()=>fail(ticket,'Failed');
      worker.postMessage({count,command});
    }catch{fail(ticket,'Failed');return;}
    render();
  }
  function hide(){hidden=true;if(active)retire(active);message='Stopped';render();}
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
