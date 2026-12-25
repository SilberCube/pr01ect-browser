#!/bin/sh
# Signiert die gebaute App und legt sie ins Release der gleichen Version.
# Aufruf, nachdem android.yml gruen war: android/ausgabe.sh <Schluesseldatei.p12> <Passwortdatei> [hoch]
# Immer derselbe Schluessel: Android nimmt Updates nur mit gleicher Unterschrift an.
set -e; R=repos/SilberCube/pr01ect-browser; O=$(mktemp -d); V=$(node -p "JSON.parse(require('fs').readFileSync('$(dirname "$0")/../browser/package.json')).version"); Z="$O/pr01ect-$V-Android-arm64-v8a.apk"
J=$(which java); E=$(gh api "$R/releases?per_page=30" --jq '.[]|select(.draft and .tag_name=="android-bau")|.assets[]|"\(.id) \(.name)"')
echo "$E" | while read I N; do gh api -H 'accept: application/octet-stream' "$R/releases/assets/$I" > "$O/$N"; done
$J -jar "$O/apksigner.jar" sign --ks "$1" --ks-pass "file:$2" --out "$Z" "$O/app-arm64-release-unsigned.apk"
$J -jar "$O/apksigner.jar" verify --print-certs "$Z" 2>&1 | grep -i "SHA-256"; ls -la "$Z"; echo "$Z"
if [ "$3" = hoch ]; then I=$(gh api "$R/releases/tags/v$V" --jq .id); for A in $(gh api "$R/releases/$I" --jq '.assets[]|select(.name|endswith(".apk"))|.id'); do gh api -X DELETE "$R/releases/assets/$A"; done; gh api -X POST -H 'content-type: application/vnd.android.package-archive' "https://uploads.github.com/$R/releases/$I/assets?name=$(basename "$Z")" --input "$Z" --jq '"\(.name) \(.size) \(.digest)"'; fi
