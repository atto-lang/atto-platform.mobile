// Host-owned finite counter; the compiled trusted guest supplies delta 1.
// All callbacks are serialized by the browser event loop.
export function createCounter({createWorker,schedule,cancel,publish}) {
  let count=0, hidden=false, active=null, message='Ready';
  const render=()=>publish({count,message,disabled:hidden||!!active||count===100,resetDisabled:hidden});
  function stop(ticket,next,apply=false,publishNow=true) {
    if(active!==ticket)return;
    active=null;
    cancel(ticket.deadline);
    ticket.worker.terminate();
    if(apply) count++;
    message=next;
    if(publishNow)render();
  }
  function increment(){
    if(hidden||active||count===100)return;
    let worker;
    try{worker=createWorker();}catch{message='Unavailable';render();return;}
    const ticket={worker,deadline:null};
    active=ticket;message='Running';
    ticket.deadline=schedule(()=>stop(ticket,'Timed out'),5000);
    worker.onmessage=({data})=>stop(ticket,data==='1'?'Ready':'Invalid result',data==='1');
    worker.onerror=worker.onmessageerror=()=>stop(ticket,'Failed');
    render();
  }
  function reset(){
    if(hidden)return;
    if(active)stop(active,'Ready',false,false);
    count=0;message='Ready';render();
  }
  function hide(){
    hidden=true;
    if(active)stop(active,'Stopped');else render();
  }
  function show(){hidden=false;render();}
  render();
  return Object.freeze({increment,reset,hide,show});
}
