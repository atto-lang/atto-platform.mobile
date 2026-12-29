#!/usr/bin/env bash
set -euo pipefail
[[ $# == 3 ]] || exit 64
root="$(realpath "$1")"
corpus="$(realpath "$2")"
shard="$3"
[[ "$shard" =~ ^[0-3]$ ]] || exit 64
cd "$root"
for ((index=shard*8+1;index<=shard*8+8;index++)); do
  id="$(printf '%02d' "$index")"
  file="case-$id.atto"
  expected="$(jq -er --arg file "$file" '.[] | select(.file==$file) | .expected' "$corpus/cases.json")"
  digest="$(jq -er --arg file "$file" '.[] | select(.file==$file) | .sha256' "$corpus/cases.json")"
  test "$(sha256sum "$corpus/$file" | cut -d' ' -f1)" = "$digest"
  bash scripts/publish-linux.sh "$corpus/$file" "artifacts/mobile-common-$id"
  app="artifacts/mobile-common-$id/linux-x64/oreslang-app"
  test -x "$app"
  test "$(timeout 10 "$app")" = "$expected"
  echo "MOBILE_NET_COMMON_CASE $index $expected"
done
echo "MOBILE_NET_COMMON_SHARD_PASS $shard 8"
