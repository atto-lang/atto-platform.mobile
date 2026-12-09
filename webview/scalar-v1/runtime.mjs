// Closed, trusted bundled scalar guest profile; not a tenant sandbox.
const MIN = -(1n << 63n), MAX = (1n << 63n) - 1n;
export function result(value) {
  if (typeof value !== 'bigint' || value < MIN || value > MAX) throw Error('invalid i64 result');
  return value.toString();
}
export function wasmModule(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0 || bytes.byteLength > 1048576) throw Error('invalid artifact size');
  const mod = new WebAssembly.Module(bytes);
  if (WebAssembly.Module.imports(mod).length) throw Error('host imports unsupported');
  const exports = WebAssembly.Module.exports(mod);
  if (!exports.some(e => e.name === 'main' && e.kind === 'function') ||
      !exports.some(e => e.name === 'panic_code' && e.kind === 'global') ||
      exports.some(e => !['main','panic_code','memory'].includes(e.name))) throw Error('unsupported exports');
  return mod;
}
export function runWasm(bytes) {
  const instance = new WebAssembly.Instance(wasmModule(bytes), {});
  const value = instance.exports.main();
  if (instance.exports.panic_code.value !== 0) throw Error('guest panic');
  return result(value);
}
export function runJS(namespace) {
  if (Object.keys(namespace).join(',') !== 'main' || typeof namespace.main !== 'function') throw Error('unsupported exports');
  return result(namespace.main());
}
