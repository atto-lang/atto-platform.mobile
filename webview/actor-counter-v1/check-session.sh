#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
actual="$(z3 "$root/session.smt2")"
printf '%s\n' "$actual"
test "$actual" = 'initial
unsat
inductive-conservation
unsat
invalid-admission
unsat
terminal-stutter
unsat
completion-once
unsat
uncertain-no-replay
unsat
exhaustion
unsat
mutant-retry-uncertain
sat
mutant-admit-stale
sat'
echo MOBILE_ACTOR_SESSION_SMT_PASS
