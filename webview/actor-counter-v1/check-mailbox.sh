#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
actual="$(z3 "$root/mailbox.smt2")"
printf '%s\n' "$actual"
test "$actual" = 'initial
unsat
conservation
unsat
full-no-admission
unsat
wrong-id-no-admission
unsat
single-receive
unsat
success-accounting
unsat
terminal-accounting
unsat
terminal-stutter
unsat
id-exhaustion
unsat
mutant-capacity
sat
mutant-lost-tail
sat'
echo MOBILE_ACTOR_MAILBOX_SMT_PASS
