// Trusted compiler artifact, fresh instance per call; not a sandbox.
function args(count,command){
  if(!Number.isInteger(count)||count<0||count>100||(command!==0&&command!==1))throw Error('invalid request');
  return [BigInt(count),BigInt(command)];
}
function result(value){
  if(typeof value!=='bigint'||value<0n||value>100n)throw Error('invalid result');
  return value.toString();
}
export function wasmModule(bytes){
  if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>1048576)throw Error('invalid artifact size');
  const mod=new WebAssembly.Module(bytes);
  if(WebAssembly.Module.imports(mod).length)throw Error('imports unsupported');
  const exports=WebAssembly.Module.exports(mod).map(e=>e.name+':'+e.kind).sort();
  if(exports.join(',')!=='atto_mobile_counter_step_v1:function,main:function,panic_code:global')throw Error('unsupported exports');
  return mod;
}
export function runWasm(bytes,count,command){
  const input=args(count,command);
  const instance=new WebAssembly.Instance(wasmModule(bytes),{});
  if(instance.exports.atto_mobile_counter_step_v1.length!==2||instance.exports.main.length!==0||instance.exports.panic_code.value!==0)throw Error('invalid ABI');
  const value=instance.exports.atto_mobile_counter_step_v1(...input);
  if(instance.exports.panic_code.value!==0)throw Error('guest panic');
  return result(value);
}
export function runJS(ns,count,command){
  const input=args(count,command);
  if(Object.keys(ns).sort().join(',')!=='counter_step,main'||typeof ns.main!=='function'||typeof ns.counter_step!=='function')throw Error('invalid ABI');
  // Generated ESM callables are rest-argument dispatchers; Function.length
  // is not the source arity. The trusted compiler checks the exact invocation.
  return result(ns.counter_step(...input));
}
