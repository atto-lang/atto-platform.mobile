#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
actual="$(z3 "$root/ui-publication.smt2")"
printf '%s\n' "$actual"
test "$actual" = 'initial
unsat
induction
unsat
busy-no-admission
unsat
hidden-no-admission
unsat
terminal-no-replay
unsat
only-ack-publishes
unsat
bad-reply-terminal
unsat
hide-preserves-admission
unsat
hidden-ack-settles
unsat
stale-timeout
unsat
timeout-no-replay
unsat
exhaustion
unsat
mutant-busy-admission
sat
mutant-eager-reset
sat
mutant-stale-ack
sat'
echo MOBILE_ACTOR_UI_PUBLICATION_SMT_PASS
