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
