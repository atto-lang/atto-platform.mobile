import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const [path]=process.argv.slice(2);
assert.ok(path);
const mod=new WebAssembly.Module(await readFile(path));
assert.deepEqual(WebAssembly.Module.imports(mod).map(x=>x.module+':'+x.name+':'+x.kind).sort(),
 ['atto:actor_send:function','atto:actor_spawn:function','atto:print_i64:function','atto:print_newline:function']);
const actors=[];
let root,draining=false;
function spawn(type){
 assert.equal(draining,false);assert.equal(type,0);assert.ok(actors.length<2);
 const actor={instance:null,mail:[],sequence:0n,output:[],count:0,receiving:false};
 actor.instance=new WebAssembly.Instance(mod,{atto:{
  actor_spawn(){throw Error('unexpected nested spawn');},actor_send(){throw Error('unexpected nested send');},
  print_i64(v){assert.equal(actor.receiving,true);actor.output.push(v);},
  print_newline(){assert.equal(actor.receiving,true);}
 }});
 actor.instance.exports.actor_init(type);
 assert.equal(actor.instance.exports.panic_code.value,0);
 actors.push(actor);
 return actors.length-1;
}
function send(id,value){
 assert.equal(draining,false);assert.ok(Number.isInteger(id)&&id>=0&&id<actors.length);
 assert.equal(typeof value,'bigint');assert.ok(actors[id].mail.length<8);actors[id].mail.push(value);
}
root=new WebAssembly.Instance(mod,{atto:{actor_spawn:spawn,actor_send:send,print_i64(){throw Error('root output');},print_newline(){throw Error('root output');}}});
assert.equal(root.exports.main(),42n);assert.equal(root.exports.panic_code.value,0);
assert.equal(actors.length,2);assert.deepEqual(actors.map(a=>a.mail),[[0n,0n,1n],[0n]]);
draining=true;
let delivered=0;
function receive(id,cmd){
 const a=actors[id];assert.equal(a.receiving,false);
 const prior=a.output.length;
 a.receiving=true;
 try{a.instance.exports.actor_receive(0,cmd,a.sequence);}finally{a.receiving=false;}
 a.sequence++;
 assert.equal(a.instance.exports.panic_code.value,0);
 // Independent reference never supplies state to guest; only command and sequence.
 a.count=cmd===0n?Math.min(100,a.count+1):cmd===1n?0:a.count;
 assert.equal(a.output.length,prior+1);assert.equal(a.output.at(-1),BigInt(a.count));
 delivered++;
}
for(const id of [0,1,0,0])receive(id,actors[id].mail.shift());
assert.deepEqual(actors.map(a=>a.output),[[1n,2n,0n],[1n]]);
// Interleave independent actors, hit the cap and exercise invalid commands.
for(let i=0;i<105;i++){receive(0,0n);receive(1,i%3===0?1n:0n);}
assert.equal(actors[0].count,100);
for(const id of [0,1])for(const cmd of [-1n,2n,-(1n<<63n),(1n<<63n)-1n])receive(id,cmd);
receive(0,1n);receive(1,0n);
assert.equal(delivered,224);
assert.deepEqual(actors.map(a=>a.mail),[[],[]]);
console.log('MOBILE_ACTOR_OWNED_COUNTER_WASM_PASS '+delivered+' 2');
