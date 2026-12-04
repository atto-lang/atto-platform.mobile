import {createActorEndpoint} from './runtime.mjs';
const receive=createActorEndpoint({load:async()=>{
 const r=await fetch('./guest.wasm',{redirect:'error'});
 if(!r.ok)throw Error('load');
 return new Uint8Array(await r.arrayBuffer());
},reply:message=>postMessage(message)});
self.onmessage=({data})=>{void receive(data);};
