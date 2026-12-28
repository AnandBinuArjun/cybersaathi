#!/usr/bin/env bash
set -euo pipefail
archive="$(realpath "$1")"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
unzip -qq "$archive" '*.so' -d "$tmp"
bad=0
count=0
while IFS= read -r -d '' lib; do
  count=$((count+1))
  alignment="$(readelf -lW "$lib" | awk '$1=="LOAD"{print $NF}')"
  test -n "$alignment"
  for value in $alignment; do
    if (( value < 16384 )); then
      echo "::error::${lib#"$tmp/"} has a LOAD alignment of $value"
      bad=1
      break
    fi
  done
done < <(find "$tmp" -type f \( -path '*/arm64-v8a/*.so' -o -path '*/x86_64/*.so' \) -print0)
test "$count" -gt 0
echo "Inspected $count 64-bit native libraries in $(basename "$archive")"
exit "$bad"
