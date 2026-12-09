# Worker lifecycle inductive model

This is an abstract sequential transition system with mathematical unbounded
integer tickets. It models resource accounting, admission, stale callback
stutter and lifecycle cancellation. Its inductive invariant implies no more
than one live ticket, strictly fresh issuance, no live ticket while hidden,
and retirement accounting for arbitrary-length abstract event sequences.

Run: bash webview/formal-v1/check.sh (requires Z3). Nine counterexample
queries must be UNSAT; two deliberately weakened transitions must be SAT.
The actual JS controller has object-identity tickets rather than mathematical
integer IDs. The existing length-six trace refinement is complementary
implementation evidence, not an unbounded refinement proof. This model
assumes serialized host events and successful timer/worker operations;
does not prove OS/browser scheduling, absence of starvation, native
actor semantics, or device execution.
