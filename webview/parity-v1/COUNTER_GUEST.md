# Counter transition guest qualification candidate

Portable pure Atto function accepts signed i64 count and command. Valid state
0..100; command 0 saturating increment, 1 reset; invalid input returns -1.
24 boundary/command cases are compiled as self-checking main guests using the
same source template on each backend. JS additionally directly calls the
public two-argument export. WASM main remains zero-argument; this is not yet a
parameterized WASM host export or integration with the mobile counter UI.
Native AOT only on LLVM, Forge and Cranelift. The suite is a candidate and may
expose unsupported compiler features; no backend pass until actual execution.
