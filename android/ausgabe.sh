#!/bin/sh
# Signiert die gebaute App und legt sie ins Release der gleichen Version.
# Aufruf: android/ausgabe.sh <Lauf-Nummer von android.yml> <Schluesseldatei.p12> <Passwortdatei>
# Immer derselbe Schluessel: Android nimmt Updates nur mit gleicher Unterschrift an.
set -e; R=repos/SilberCube/pr01ect-browser; O=$(mktemp -d); V=$(node -p "JSON.parse(require('fs').readFileSync('$(dirname "$0")/../browser/package.json')).version"); Z="$O/pr01ect-$V-Android-arm64-v8a.apk"
A=$(gh api "$R/actions/runs/$1/artifacts" --jq '.artifacts[]|select(.name=="apk")|.id'); gh api "$R/actions/artifacts/$A/zip" > "$O/apk.zip"; unzip -qo "$O/apk.zip" -d "$O/apk"
java -jar "$(find "$O/apk" -name apksigner.jar)" sign --ks "$2" --ks-pass "file:$3" --out "$Z" "$(find "$O/apk" -name '*arm64-release-unsigned.apk')" 2>&1 | grep -v Picked || true
java -jar "$(find "$O/apk" -name apksigner.jar)" verify --print-certs "$Z" 2>&1 | grep -i "SHA-256"; ls -la "$Z"; echo "$Z"
if [ "$4" = hoch ]; then I=$(gh api "$R/releases/tags/v$V" --jq .id); gh api -X POST -H 'content-type: application/vnd.android.package-archive' "https://uploads.github.com/$R/releases/$I/assets?name=$(basename "$Z")" --input "$Z" --jq '"\(.name) \(.size) \(.digest)"'; fi
