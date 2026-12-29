# Mobile WebView scalar bundle v1 (experimental)
 
This is a deliberately small packaging slice, not an APK/IPA generator.
Use the existing public Rust compiler to emit WASM and JS compiler to emit ESM
from the same scalar.atto fixture. Both execute in a worker in the static shell.
The host-only integration test executes the actual generated files in Node, not
a mobile browser. The worker shell needs a same-origin app asset loader and
real Android WebView/WKWebView qualification before claiming mobile support.
 
```sh
node webview/scalar-v1/test.mjs /absolute/path/to/attoc /absolute/path/to/atto-source.js
node webview/scalar-v1/pack.mjs wasm guest.wasm EXPECTED_SHA256 new-directory
```
 
Only trusted, build-time compiler artifacts are admitted; SHA256 pins bytes,
not provenance or safety. JS is not parsed or sandboxed by this packager.
WASM host imports are denied. The initial profile has no device APIs, actors,
native UI bridge, network permissions, signing or runtime code updates. The
worker deadline bounds UI wait, not CPU/memory in all OS conditions.
Native shells must deny external navigation, avoid broad file access,
disable native bridges by default, enforce worker origin/CSP including response
headers, and supply only approved local assets. No claim of iOS JIT or
App Store compliance. Packaging assumes a trusted local build directory.
 
Next: actual emulator/simulator execution of the bundled assets, then versioned
capability bridge and shared AttoXP transaction ABI; no compiler fork.
