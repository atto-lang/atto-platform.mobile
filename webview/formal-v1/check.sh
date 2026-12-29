#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
actual="$(z3 "$root/worker-lifecycle.smt2")"
printf '%s\n' "$actual"
expected='initial-invariant
unsat
inductive-invariant
unsat
stale-or-idle-callback-stutters
unsat
hidden-start-stutters
unsat
busy-start-stutters
unsat
current-callback-retires-once
unsat
hide-retires-active-once
unsat
start-allocates-fresh-id
unsat
monotone-issued-and-retired
unsat
mutant-ignore-ticket
sat
mutant-start-while-hidden
sat'
test "$actual" = "$expected"
echo MOBILE_WORKER_LIFECYCLE_SMT_PASS
