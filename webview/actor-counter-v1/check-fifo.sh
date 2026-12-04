#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
actual="$(z3 "$root/fifo-refinement.smt2")"
printf '%s\n' "$actual"
test "$actual" = 'slot-range
unsat
unique-live-slots
unsat
append-preserves
unsat
append-no-overwrite
unsat
pop-preserves
unsat
pop-shifts-logical-order
unsat
pop-id-order
unsat
mutant-full-overwrite
sat
mutant-no-head-advance
sat'
echo MOBILE_MAILBOX_FIFO_SMT_PASS
