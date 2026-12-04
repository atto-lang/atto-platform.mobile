// Host-reference comparison only: no Atto compiler or mobile runtime execution.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const { instance } = await WebAssembly.instantiate(readFileSync(process.argv[2]));
const run = instance.exports.mobile_case;
assert.equal(typeof run, 'function');
const bytes = [0, 1, 65536, 65537, 0xffffffff];
const ops = [0, 1, 256, 257, 0xffffffff];
const counts = Array(8).fill(0);
for (let mask = 0; mask < 16384; mask++) {
  for (const b of bytes) for (const o of ops) for (let r = 0; r < 4; r++) {
    const deny = [mask & 15, mask & 256, mask & 240, mask & 1536,
      mask & 14336, !b || b > 65536 || !o || o > 256, r !== 0];
    const want = deny.findIndex(Boolean) + 1;
    const got = run(mask, b, o, r);
    assert.equal(got, want, `mask=${mask} bytes=${b} ops=${o} rev=${r}`);
    counts[got]++;
  }
}
assert.equal(counts.reduce((a,b) => a+b, 0), 1638400);
console.log(counts.join(' '));
