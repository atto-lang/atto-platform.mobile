#!/usr/bin/env bash
set -euo pipefail
[[ $# == 2 ]] || { echo 'usage: build.sh bundle-directory new-simulator-app-path' >&2; exit 64; }
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
output="$2"
[[ ! -e "$output" && ! -L "$output" ]]
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
app="$work/AttoMobile.app"
mkdir "$app"
node "$root/verify-assets.mjs" "$1" "$app/atto"
cp "$root/Info.plist" "$app/Info.plist"
sdk="$(xcrun --sdk iphonesimulator --show-sdk-path)"
arch="$(uname -m)"
case "$arch" in arm64|x86_64) ;; *) exit 1;; esac
xcrun --sdk iphonesimulator swiftc -parse-as-library -sdk "$sdk" -target "$arch-apple-ios16.0-simulator" "$root/AttoMobile.swift" -o "$app/AttoMobile"
plutil -lint "$app/Info.plist"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
mv "$app" "$output"
echo IOS_SIMULATOR_APP_BUILD_ONLY_PASS
