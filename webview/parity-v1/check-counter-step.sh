#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
actual="$(z3 "$root/counter-step.smt2")"
printf '%s\n' "$actual"
expected='range
unsat
invalid
unsat
increment
unsat
saturation
unsat
reset
unsat
overflow-excluded
unsat
mutant-no-saturation
sat
mutant-reset-invalid
sat'
test "$actual" = "$expected"
echo MOBILE_COUNTER_STEP_SMT_PASS
