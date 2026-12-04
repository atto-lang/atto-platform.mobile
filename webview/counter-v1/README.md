# Counter v1 (trusted WebView guest)
The actual compiler-generated zero-argument guest returns a delta of 1.
The host owns ephemeral count (0..100), cancellation, reset and rendering.
Each Increment launches a fresh guest worker, accepts only the canonical
string "1", and publishes one increment on its current ticket. Reset/hide
retire pending work; stale results cannot change state. No arbitrary
argument-passing ABI, guest-owned persistence, native widget or actor claim.
The Rust main contract currently rejects parameters; do not change it here.
Build via scalar-v1/pack.mjs with final argument counter; Android/iOS
asset verifiers recognize this explicit profile with the same closed asset
set. Run node webview/counter-v1/model.mjs for bounded trace and cap checks.
