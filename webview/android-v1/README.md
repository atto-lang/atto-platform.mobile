# Android WebView scalar prototype

Packages a verified mobile-webview-scalar-v1 bundle from ../scalar-v1.
The activity serves six allowlisted local assets via a synthetic HTTPS origin.
No INTERNET permission, native JS bridge, file access, content access, dynamic
download, or external navigation. Bundled first-party artifacts only, not an
untrusted execution sandbox. Build requires Android API 35, build-tools 35.0.0,
JDK and Node. Run:

    bash webview/android-v1/build.sh bundle-directory new-app.apk

The certificate is ephemeral and debug/test only. APK bytes are not promised
deterministic because of test signing. This is not a production signing flow.
The lifecycle hook is a best-effort WebView page event; OS scheduling,
background freeze, dedicated worker support and actual device UI behavior
require emulator/device tests. No native API/actor integration or iOS claim.
