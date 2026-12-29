# Abstract UI commit linearization

The current shared C preflight is a pure decision function, not a UI commit.
This model states a proposed serialized atomic commit transition, using
the preflight's identity, generation, permission, quota and revision guards.
A successful transaction publishes payload and increments revision; all
rejections leave both unchanged. The SMT checks are over mathematical
integers restricted to uint64 revision/generation ranges. A repeated
identical request cannot commit twice because its expected revision is stale.

Run bash webview/formal-v1/check-ui-commit.sh with Z3. Eight counterexample
queries must be UNSAT; two deliberately weakened guard controls SAT.
The model assumes current host facts and one atomic publication point.
It is not an implementation refinement proof, does not implement commit,
and does not establish OS-thread identification, real permission timing,
native UI rollback, or concurrent rendering correctness.

## Scalar reference transition

The companion C function returns the decision, next revision and next scalar
payload by value. The trusted host must publish the pair at its serialized
commit point; no platform widgets or mutable host state are modified by this
function. The existing 1,638,400-case ordered-guard partition now compares
the returned transition against the decision oracle, checks preservation on
rejection and replays each admitted request at the next revision. Admitted
maximum-byte cases exercise revision MAX-1 to MAX. This is bounded
implementation evidence, not a general C refinement proof or concurrent
publication guarantee.
