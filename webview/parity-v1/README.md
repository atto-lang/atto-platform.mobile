# Three-backend mobile scalar floor
 
The test invokes actual atto-source.rs (WASM), atto-source.js (ESM), and
atto-source.llvm (native ELF AOT) compilers on identical source strings.
The generated guest itself compares a signed-i64 result to the independent
BigInt reference and returns portable status 42 or 1. The native process
exit code alone cannot represent arbitrary i64, so full-width checking
occurs inside the guest. JS/WASM full-width result checks remain in the
existing scalar-v1 parity harness. The false-comparison control must return
1 on all three paths.

Run:
 
    node webview/parity-v1/three-backends.mjs /path/to/attoc /path/to/atto-source.js /path/to/atto-llvm

This is Linux native AOT + Node host execution; not native Android/iOS AOT,
a UI transaction equivalence proof, or proof of general compiler correctness.
