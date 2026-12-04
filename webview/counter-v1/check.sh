#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
actual="$(z3 "$root/counter.smt2")"
printf '%s\n' "$actual"
expected='initial
unsat
induction
unsat
stale-completion
unsat
cap-admission
unsat
reset-atomic
unsat
hidden-no-admission
unsat
valid-completion-increments-once
unsat
invalid-completion-preserves-count
unsat
hide-retires-without-increment
unsat
fresh-ticket
unsat
mutant-stale-increment
sat
mutant-uncapped-start
sat'
test "$actual" = "$expected"
echo MOBILE_COUNTER_ABSTRACT_SMT_PASS
