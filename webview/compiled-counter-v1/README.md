# Compiled counter v1
The Atto function counter_step computes each increment and reset. The host
retains the committed count, validates the returned transition, and owns
asynchronous cancellation. A reset supersedes a pending command but does
not change state until its own guest response passes validation. A failed,
timed-out, stale, or invalid result cannot publish state. Fresh worker per
request. No actor-owned state, arbitrary guest trust, or native UI claim.
WASM uses Rust #1199's opt-in ABI; JS uses public counter_step.
Package with scalar-v1/pack.mjs ... compiled-counter. Existing profiles
remain unchanged. Native shell allowlist and six-asset shape are unchanged.

JS public export wrappers dispatch on rest argument count. Their Function.length is not Atto source arity. Require exact namespace and callable type, pass exactly two checked BigInts, and let the trusted compiler wrapper validate arity/types. The runtime test invokes actual generated artifacts on all 202 valid state/command combinations before device testing, plus 24 rejection checks. No relaxation of WASM signature or guest trust boundary.
