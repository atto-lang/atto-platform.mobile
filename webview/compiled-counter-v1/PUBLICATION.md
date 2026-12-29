# Serialized publication proof
The model uses unbounded issued/retired ticket IDs and a committed state snapshot.
Reset replaces an active request without publishing. Only a canonical matching
completion with the expected result may publish. Failure and hide retire without
changing count. Thirteen UNSAT obligations and three SAT weakened controls.
This is an abstract inductive model, not a browser/OS or arbitrary guest proof.
Host operations are assumed serialized; worker setup failures are covered by
separate implementation tests. Cancellation and termination are assumed to
complete normally as in the browser adapter. Run check-publication.sh with Z3.
