// Restricted generated actor module from a trusted pinned compiler.
const MAX=Number.MAX_SAFE_INTEGER;
export async function createJSActorSession(ns){
 if(!ns||Object.keys(ns).join(',')!=='create_tenant'||typeof ns.create_tenant!=='function')throw Error('invalid module');
 const actor=await ns.create_tenant({tenant:'mobile',generation:1});
 if(!actor||Object.keys(actor).sort().join(',')!=='on_message,on_route'||typeof actor.on_message!=='function'||typeof actor.on_route!=='function')throw Error('invalid actor ABI');
 const init=await actor.on_message();
 if(!init||Object.keys(init).sort().join(',')!=='actors,stdout,value'||init.value!=='42'||init.stdout!==''||init.actors!==1)throw Error('invalid initialization');
 let phase='ready',next=0;
 async function command(request){
  if(phase!=='ready'||!request||Object.keys(request).sort().join(',')!=='command,id'||!Number.isSafeInteger(request.id)||request.id!==next||next>=MAX||(request.command!==0&&request.command!==1))return {ok:false,terminal:phase==='poisoned'||next>=MAX};
  const id=next,buffer=new ArrayBuffer(8);
  new DataView(buffer).setBigInt64(0,BigInt(request.command),true);
  phase='receiving';
  try{
   const r=await actor.on_route({actor_id:1,wire_type:'i64',buffer});
   if(!r||Object.keys(r).sort().join(',')!=='actors,stdout,value'||r.actors!==1||r.value!=='delivered'||typeof r.stdout!=='string'||!/^(0|[1-9][0-9]?|100)\n$/.test(r.stdout))throw Error('invalid receipt');
   const count=Number(r.stdout.slice(0,-1));next++;phase='ready';
   return {id,ok:true,count};
  }catch{phase='poisoned';return {id,ok:false,terminal:true};}
 }
 return Object.freeze({command});
}
export function createJSEndpoint({load,reply}){
 let session=null,busy=false,failed=false;
 return async data=>{
  if(failed){reply({ok:false,terminal:true});return;}
  if(busy){reply({ok:false,terminal:false});return;}
  busy=true;let response;
  try{
   if(!session)session=await createJSActorSession(await load());
   response=await session.command(data);
   if(response.terminal)failed=true;
  }catch{failed=true;response={ok:false,terminal:true};}
  finally{busy=false;}
  reply(response);
 };
}
