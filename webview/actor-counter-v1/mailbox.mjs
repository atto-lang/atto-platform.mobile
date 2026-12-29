// Trusted serial host reference. Capacity includes in-flight head.
const MAX=Number.MAX_SAFE_INTEGER;
export function createMailbox({capacity,execute}){
 if(!Number.isInteger(capacity)||capacity<1||capacity>256||typeof execute!=='function')throw Error('invalid mailbox configuration');
 const ring=new Array(capacity);
 let head=0,size=0,next=0,running=false,terminal=false;
 const snapshot=()=>Object.freeze({pending:size,next,running,terminal});
 function admit(request){
  if(terminal)return {ok:false,reason:'terminal'};
  if(!request||Object.keys(request).sort().join(',')!=='command,id'||!Number.isSafeInteger(request.id)||request.id!==next||(request.command!==0&&request.command!==1))return {ok:false,reason:'invalid'};
  if(next>=MAX)return {ok:false,reason:'exhausted'};
  if(size===capacity)return {ok:false,reason:'backpressure'};
  // Copy scalars at admission; no caller-owned mutable request is retained.
  const id=next;
  ring[(head+size)%capacity]={id,command:request.command};
  size++;next++;
  return {ok:true,id};
 }
 function remove(){
  const v=ring[head];ring[head]=undefined;head=(head+1)%capacity;size--;return v;
 }
 async function drainOne(){
  if(terminal||running||size===0)return [];
  running=true;
  const req=ring[head];let response;
  try{
   response=await execute({id:req.id,command:req.command});
   if(!response||Object.keys(response).sort().join(',')!=='count,id,ok'||response.ok!==true||response.id!==req.id||!Number.isInteger(response.count)||response.count<0||response.count>100)throw Error('invalid completion');
   remove();
   return [{id:req.id,outcome:'completed',count:response.count}];
  }catch{
   terminal=true;
   const results=[{id:remove().id,outcome:'uncertain'}];
   while(size)results.push({id:remove().id,outcome:'not-executed'});
   return results;
  }finally{running=false;}
 }
 return Object.freeze({admit,drainOne,snapshot});
}
