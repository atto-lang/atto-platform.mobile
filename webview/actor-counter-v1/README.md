# Actor-owned counter guest witness
The real Rust compiler emits a source actor with mutable count. A trusted
serial reference host instantiates two separate Wasm actors, initializes each
once, accepts the source main's initial sends and delivers subsequent bounded
test commands. Actor state is not supplied by the host. Output is checked
against independent reference counts, including cap, reset and invalid
commands. This is not a WebView actor runtime, cross-backend actor parity,
durable persistence, concurrency or native widget integration. The existing
mobile application is unchanged. The trusted host controls delivery and
lifecycle; no arbitrary foreign host or tenant sandbox claim.
