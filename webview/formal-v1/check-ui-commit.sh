#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
actual="$(z3 "$root/ui-commit.smt2")"
printf '%s\n' "$actual"
expected='revision-range-preserved
unsat
rejection-preserves-payload-and-revision
unsat
accepted-commit-increments-exactly-once
unsat
stale-generation-denied
unsat
revoked-permission-denied
unsat
stale-revision-denied
unsat
exhausted-revision-denied
unsat
duplicate-commit-denied
unsat
mutant-cached-grant
sat
mutant-ignore-revision
sat'
test "$actual" = "$expected"
echo MOBILE_UI_COMMIT_ABSTRACT_SMT_PASS
