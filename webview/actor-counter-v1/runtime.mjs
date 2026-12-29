// Trusted, exact compiler artifact. One Wasm instance owns the count.
// Failure after admission poisons the session; never replay uncertain work.
const MAX=Number.MAX_SAFE_INTEGER;
export function createActorSession(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length===0||bytes.length>1048576)throw Error('invalid artifact');
 const mod=new WebAssembly.Module(bytes);
 const imports=WebAssembly.Module.imports(mod).map(x=>x.module+':'+x.name+':'+x.kind).sort();
 if(imports.join(',')!=='atto:print_i64:function,atto:print_newline:function')throw Error('invalid actor imports');
 const exports=WebAssembly.Module.exports(mod).map(x=>x.name+':'+x.kind).sort();
 if(exports.join(',')!=='actor_init:function,actor_receive:function,main:function,memory:memory,panic_code:global')throw Error('invalid actor exports');
 let phase='initializing',next=0,output=null,newline=false;
 const instance=new WebAssembly.Instance(mod,{atto:{
  print_i64(value){
   if(phase!=='receiving'||output!==null||newline||typeof value!=='bigint'||value<0n||value>100n)throw Error('invalid actor output');
   output=value;
  },
  print_newline(){
   if(phase!=='receiving'||output===null||newline)throw Error('invalid actor output framing');
   newline=true;
  }
 }});
 const e=instance.exports;
 // The scalar actor emitter includes one private 64 KiB linear memory.
 // Never expose the instance or memory to the caller or write into it.
 if(!(e.memory instanceof WebAssembly.Memory)||!(e.memory.buffer instanceof ArrayBuffer)||e.memory.buffer.byteLength!==65536)throw Error('invalid actor memory');
 if(e.actor_init.length!==1||e.actor_receive.length!==3||e.main.length!==0||e.panic_code.value!==0)throw Error('invalid actor ABI');
 e.actor_init(0);
 if(e.panic_code.value!==0)throw Error('actor init failed');
 phase='ready';
 function command(request){
  // Rejected before admission: state and sequence are unchanged.
  if(phase!=='ready'||!request||Object.keys(request).sort().join(',')!=='command,id'||
     !Number.isSafeInteger(request.id)||request.id!==next||next>=MAX||
     (request.command!==0&&request.command!==1))return {ok:false,terminal:phase==='poisoned'||next>=MAX};
  const id=next;
  phase='receiving';output=null;newline=false;
  try{
   e.actor_receive(0,BigInt(request.command),BigInt(id));
   if(e.panic_code.value!==0||output===null||!newline)throw Error('incomplete actor result');
   const count=Number(output);
   next++;phase='ready';
   return {id,ok:true,count};
  }catch{
   phase='poisoned';
   return {id,ok:false,terminal:true};
  }finally{output=null;newline=false;}
 }
 return Object.freeze({command});
}

// Asynchronous loading is single-flight. Busy requests are rejected before
// admission, rather than queued without a bound. Loading failure is terminal.
export function createActorEndpoint({load,reply}){
 let session=null,busy=false,failed=false;
 return async function onRequest(data){
  if(failed){reply({ok:false,terminal:true});return;}
  if(busy){reply({ok:false,terminal:false});return;}
  busy=true;
  let response;
  try{
   if(!session)session=createActorSession(await load());
   response=session.command(data);
   if(response.terminal)failed=true;
  }catch{failed=true;response={ok:false,terminal:true};}
  finally{busy=false;}
  reply(response);
 };
}
