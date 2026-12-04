import {runJS} from './runtime.mjs';
let accepted=false;
self.onmessage=async ({data})=>{
 if(accepted)return;
 accepted=true;
 try{
  if(!data||Object.keys(data).sort().join(',')!=='command,count')throw Error('invalid request');
  postMessage(runJS(await import('./guest.mjs'),data.count,data.command));
 }catch{postMessage(null);}
};
