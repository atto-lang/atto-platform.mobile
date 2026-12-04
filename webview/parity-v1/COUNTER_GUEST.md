# Counter transition guest qualification candidate

Portable pure Atto function accepts signed i64 count and command. Valid state
0..100; command 0 saturating increment, 1 reset; invalid input returns -1.
24 boundary/command cases are compiled as self-checking main guests using the
same source template on each backend. JS additionally directly calls the
public two-argument export. WASM main remains zero-argument; this is not yet a
parameterized WASM host export or integration with the mobile counter UI.
Native AOT only on LLVM, Forge and Cranelift. The suite is a candidate and may
expose unsupported compiler features; no backend pass until actual execution.

Public helper remains the default and is not silently normalized. An explicit private diagnostic mode tests the otherwise identical source with only the leading pub removed, and JS verifies no public helper export in this mode. Forge public mode failed before compilation at byte 8 on its pinned compiler; private mode is diagnostic, not a public-export qualification. The pure mathematical counter-step contract is separately checked with six SMT obligations and two deliberately weakened controls. It models the source function, not verified machine-code refinement.
