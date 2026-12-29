# iOS WebView scalar prototype
Build a simulator-only .app using Xcode, Node and a verified scalar bundle:
 
    bash webview/ios-v1/build.sh bundle-directory new-app.app

The Swift shell uses a nonpersistent WKWebView, explicit local asset allowlist,
no native JS bridge, and no external navigation. Bundle hashes are checked
before copying. The custom scheme is an experimental choice: WKWebView module
workers, fetch, and WebAssembly under this origin are **not yet qualified**.
If the simulator rejects the scheme/worker combination, investigate supported
origin or inline trusted-bundle design without weakening navigation controls.
No real-device signing, IPA, App Store, production AOT or OS cancellation
claim. Lifecycle notifications are best effort. A successful swiftc/codesign
build is not a guest-execution receipt.
