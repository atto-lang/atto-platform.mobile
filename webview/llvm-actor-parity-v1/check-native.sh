#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
llvm="${1:?LLVM checkout}"
compiler="${2:?actual native compiler}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
"$compiler" "$root/counter-native.ores" > "$work/counter.ll"
test -s "$work/counter.ll"
grep -Eq 'define .*@oreslang_actor_Counter_init\(' "$work/counter.ll"
grep -Eq 'define .*@oreslang_actor_Counter_on_message\(' "$work/counter.ll"
grep -q 'ores_actor_i64_heap_field_write' "$work/counter.ll"
sha256sum "$root/counter-native.ores" "$work/counter.ll"
runtime="$llvm/src/main/cpp/oreslang/runtime"
sources=()
for file in ActorOwnedI64Heap NativeActorScheduler NativeOresVM NativeActorFuture SourceActorBootstrap NativeActorLogicalFramesV1 NativeExecutionContextStore NativeContinuationStore NativeAwaitTraceBridge NativeLogicalTrace; do
  sources+=("$runtime/$file.c")
done
for lane in O0 O2 sanitize; do
  flags=(-O0)
  if [[ "$lane" == O2 ]]; then flags=(-O2); fi
  if [[ "$lane" == sanitize ]]; then flags=(-O1 -g -fsanitize=address,undefined -fno-omit-frame-pointer); fi
  clang "${flags[@]}" -x ir "$work/counter.ll" -x c "$root/native-harness.c" "${sources[@]}" -std=c11 -pthread -I "$llvm/src/main/cpp" -o "$work/guest"
  sha256sum "$work/guest"
  ASAN_OPTIONS=detect_leaks=1 UBSAN_OPTIONS=halt_on_error=1 timeout 30 "$work/guest" | tee "$work/out"
  grep -Fx 'LLVM_NATIVE_BOUNDED_ACTOR_PASS 224' "$work/out"
  echo "LLVM_NATIVE_ACTOR_LANE_PASS $lane"
done
