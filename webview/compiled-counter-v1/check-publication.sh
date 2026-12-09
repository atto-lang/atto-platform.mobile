#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
actual="$(z3 "$root/publication.smt2")"
printf '%s\n' "$actual"
expected='initial
unsat
induction
unsat
stale-stutter
unsat
invalid-result-preserves-count
unsat
reset-admission-no-publication
unsat
reset-supersession
unsat
failed-worker-preserves-count
unsat
error-retires
unsat
hide-retires
unsat
valid-reset
unsat
valid-increment
unsat
cap-no-increment
unsat
hidden-no-admission
unsat
mutant-stale-publication
sat
mutant-eager-reset
sat
mutant-unchecked-result
sat'
test "$actual" = "$expected"
echo COMPILED_COUNTER_PUBLICATION_SMT_PASS
