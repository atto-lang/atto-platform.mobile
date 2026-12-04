import {runWasm} from './runtime.mjs';
let accepted=false;
self.onmessage=async ({data})=>{
 if(accepted)return;
 accepted=true;
 try{
  if(!data||Object.keys(data).sort().join(',')!=='command,count')throw Error('invalid request');
  const r=await fetch('./guest.wasm',{redirect:'error'});if(!r.ok)throw Error('load');postMessage(runWasm(new Uint8Array(await r.arrayBuffer()),data.count,data.command));
 }catch{postMessage(null);}
};
