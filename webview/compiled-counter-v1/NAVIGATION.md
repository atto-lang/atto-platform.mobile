# Internal two-screen navigation
Counter and details are finite internal screens, not URLs or native routes.
The active counter admission is the conjunction of app visibility and
counter screen selection. Leaving the counter retires its active worker;
stale results cannot publish after returning. Committed count survives
navigation. Details displays the committed count. Returning from background
while on details must not reactivate the counter. Existing six-asset bundle
and local origin restrictions are unchanged. No OS back-stack, deep links,
actor-owned state or native widget navigation claim.
