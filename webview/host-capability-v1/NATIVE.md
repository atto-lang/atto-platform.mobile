# Native and WebAssembly capability reference
This is a serialized, fixed-storage C11 reference and two-slot test adapter, not a production guest ABI. Capability codes 0–4 correspond to network/storage/camera/location/sensor; phase codes 0–3 correspond to foreground/background/suspended/terminated. Tickets consist of trusted host-owned generation and sequence; never expose either as an authority to untrusted guest code. A global monotonically increasing owner generation prevents cross-slot reuse within the process. The adapter's init resets a slot for test purposes; a real runtime must first cancel and quiesce prior I/O, and use persistent or otherwise unique process incarnation identity for restart fencing. The caller must serialize all operations and copy cancellation IDs before the next successful revoke/transition. Revocation is logical, not proof of cancellation of side effects. Static storage is bounded; the JS host is not certified zero-GC.

From this directory:
```sh
clang -std=c11 -Wall -Wextra -Werror -O2 -shared -fPIC gate.c -o /tmp/gate.so
python3 native-test.py /tmp/gate.so
clang --target=wasm32 -O2 -nostdlib -Wl,--no-entry -Wl,--export-all gate.c -o /tmp/gate.wasm
node wasm-test.mjs /tmp/gate.wasm
z3 owner.smt2 # expect seven UNSAT, two SAT
```
The native test compares against an independent Python queue oracle, while the Wasm test compares the compiled reference against the existing JS gate, including ordered cancellation receipts. Both exercise capacities 1–3 across 8^5 histories per capacity. The owner model abstracts trusted ticket membership and serialization, not arbitrary native concurrency or OS process death. No Atto compiler backend, Android/iOS adapter or Wasmtime execution is claimed by this reference.
