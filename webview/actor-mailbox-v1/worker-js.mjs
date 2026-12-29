import {createJSEndpoint} from './runtime.mjs';
const receive=createJSEndpoint({load:()=>import('./guest.mjs'),reply:message=>postMessage(message)});
self.onmessage=({data})=>{void receive(data);};
