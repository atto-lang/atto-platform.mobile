#!/usr/bin/env bash
# Local, debug-signed APK only; no production signing or device claim.
set -euo pipefail
umask 077
[[ $# == 2 ]] || { echo 'usage: build.sh bundle-directory new-apk-path' >&2; exit 64; }
bundle="$(realpath "$1")"
output="$(realpath -m "$2")"
[[ ! -e "$output" && ! -L "$output" ]]
sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
: "${sdk:?Android SDK required}"
tools="$sdk/build-tools/${ANDROID_BUILD_TOOLS_VERSION:-35.0.0}"
jar="$sdk/platforms/android-35/android.jar"
for tool in aapt2 d8 zipalign apksigner; do test -x "$tools/$tool"; done
test -f "$jar"
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir "$work/assets" "$work/classes" "$work/dex"
node "$root/verify-assets.mjs" "$bundle" "$work/assets/atto"
javac -source 8 -target 8 -bootclasspath "$jar" -d "$work/classes" "$root/AttoActivity.java"
mapfile -d '' classes < <(find "$work/classes" -type f -name '*.class' -print0)
"$tools/d8" --lib "$jar" --min-api 26 --output "$work/dex" "${classes[@]}"
"$tools/aapt2" link -I "$jar" --manifest "$root/AndroidManifest.xml" -A "$work/assets" -o "$work/base.apk"
(cd "$work/dex" && zip -q "$work/base.apk" classes.dex)
"$tools/zipalign" -f 4 "$work/base.apk" "$work/aligned.apk"
# Ephemeral test certificate, never a release key; no external secret.
keytool -genkeypair -keystore "$work/test.p12" -storetype PKCS12 -storepass android -keypass android -alias test -keyalg RSA -keysize 2048 -validity 2 -dname CN=Atto-Test >/dev/null 2>&1
"$tools/apksigner" sign --ks "$work/test.p12" --ks-pass pass:android --key-pass pass:android --out "$work/signed.apk" "$work/aligned.apk"
"$tools/apksigner" verify --verbose "$work/signed.apk"
"$tools/aapt2" dump badging "$work/signed.apk" | sed -n '1,10p'
# Exclusive publication, no overwrite. Caller owns destination directory.
( set -o noclobber; cat "$work/signed.apk" > "$output" )
sha256sum "$output"
