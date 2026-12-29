# Mobile five-backend scalar floor

The same 32 portable exit-range arithmetic sources are compiled and executed
by Rust/WASM, JS/ESM, LLVM native ELF, Forge C++-emitted native AOT, and
Cranelift emitted native objects linked against a minimal C result host.
Three additional full-width signed-i64 cases are executed on four backends;
LLVM full-width comparison remains covered by the previous three-backend
self-checking fixture. No JIT execution is accepted for the Cranelift path.
This is a trusted Linux host scalar floor, not device or actor qualification.
