#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
actual="$(z3 "$root/actor-isolation.smt2")"
printf '%s\n' "$actual"
test "$actual" = 'bounds
unsat
isolation
unsat
invalid-stutter
unsat
reset
unsat
mutant-shared-state
sat'
echo MOBILE_ACTOR_ISOLATION_SMT_PASS
