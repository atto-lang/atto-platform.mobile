# Portable mobile execution profiles (proposal)
 
Reuse the Atto compiler backends, not a mobile-specific frontend. Native AOT,
JS in an embedded engine, and bundled WASM (interpreter or build-time AOT)
must use a common value-only host boundary. The renderer is independently
selectable (AttoXP native widgets or a WebView). Do not assume a JS engine
supports WASM, an interpreter is native AOT, or guest zero-GC implies host zero-GC.
 
Compiler ownership: atto-source.rs emits WASM; atto-source.wasm owns runtime
and import integration; atto-source.js owns JS lowering; native lowering
remains with the existing native backends. atto-platform.mobile owns lifecycle,
capability and packaging adapters; AttoXP owns native rendering. No compiler
fork and no private source transfer are necessary for this reference test.
 
## Executable host-reference partition
The test invokes the existing atto_mobile_ui_preflight_v1 implementation.
It enumerates all 14 binary identity/thread/lifecycle/grant conditions, five
byte and operation boundary classes, and four revision classes including
UINT64_MAX. Each execution covers 1,638,400 inputs. Its ordered guard oracle
checks exact rejection precedence and admission, including multiple simultaneous
invalid conditions. This is finite exhaustive equivalence for these partitions,
not a proof over arbitrary memory, concurrent state or actual mobile guests.
 
Run from repository root:
 
```sh
gcc -std=c11 -O2 -DNDEBUG -Wall -Wextra -Werror -pedantic shared/src/atto_mobile_ui_v1.c shared/tests/portable_partition.c -o /tmp/mobile-native
/tmp/mobile-native
clang --target=wasm32 -ffreestanding -nostdlib -O2 -DMOBILE_WASM -Wl,--no-entry -Wl,--export=mobile_case shared/src/atto_mobile_ui_v1.c shared/tests/portable_partition.c -o /tmp/mobile.wasm
node shared/tests/portable_partition.mjs /tmp/mobile.wasm
```
 
The two histograms must match. The C test is also registered in CTest.
The JS oracle compares every WASM call, not merely an aggregate.
 
## Qualification gates still open
- Compile the same real .atto counter and navigation fixtures in native, JS
  and WASM backends; compare canonical UI transaction bytes and rejection cases.
- Fresh UI-thread host snapshots at delivery, generation fencing, cancellation,
  bounded queues, no host pointers in guest data, and atomic revision commits.
- Model asynchronous lifecycle transitions and verify actual renderer adapters.
- Android emulator and iOS simulator execution, then separately physical-device,
  signing, memory, startup and battery evidence.
- Pin compiler and source SHAs, target, toolchain, artifact digests and real
  executed jobs. No-step jobs are NOT_EXECUTED; source-free allocation proves
  only runner admission. No private code may be exported without an approved
  destination and authenticated authorization.
