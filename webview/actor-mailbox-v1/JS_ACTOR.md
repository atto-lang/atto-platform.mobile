# JS actor mailbox adapter
The same UI mailbox and controller now support a trusted generated JS actor
module from source.js #569. The adapter initializes exactly one actor and
delivers only two admitted command values as signed i64. Exact namespace,
initial receipt, route receipt, decimal output and sequence are checked.
An uncertain reply poisons the session. The existing WASM-only actor-counter
profile and WASM mailbox packaging remain unchanged. The six assets are
unchanged. This is a restricted generated actor, not a general JS scheduler,
host GC guarantee or sandbox. Device tests pending.