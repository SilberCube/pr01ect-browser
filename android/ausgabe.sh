#!/bin/sh
# Signiert die gebaute App und schreibt die Unterschrift fuers Release der gleichen Version.
# Aufruf, nachdem android.yml gruen war: android/ausgabe.sh <Schluesseldatei.p12> <Passwortdatei>
# Immer derselbe Schluessel: Android nimmt Updates nur mit gleicher Unterschrift an.
set -e; R=repos/SilberCube/pr01ect-browser; O=$(mktemp -d); V=$(node -p "JSON.parse(require('fs').readFileSync('$(dirname "$0")/../browser/package.json')).version"); Z="$O/pr01ect-$V-Android-arm64-v8a.apk"
J=$(which java); E=$(gh api "$R/releases?per_page=30" --jq '.[]|select(.draft and .tag_name=="android-bau")|.assets[]|"\(.id) \(.name)"')
echo "$E" | while read I N; do gh api -H 'accept: application/octet-stream' "$R/releases/assets/$I" > "$O/$N"; done
$J -jar "$O/apksigner.jar" sign --ks "$1" --ks-pass "file:$2" --out "$Z" "$O/app-arm64-release-unsigned.apk"
$J -jar "$O/apksigner.jar" verify --print-certs "$Z" 2>&1 | grep -i "SHA-256"; ls -la "$Z"; echo "$Z"
# Hochladen uebernimmt .github/workflows/android-ausgabe.yml: Es bekommt nur die Unterschrift, nie den Schluessel
keytool -genkeypair -keystore "$O/weg.p12" -storetype PKCS12 -storepass wegwerf -alias weg -keyalg RSA -keysize 2048 -validity 1 -dname CN=weg 2>/dev/null
$J -jar "$O/apksigner.jar" sign --ks "$O/weg.p12" --ks-pass pass:wegwerf --out "$O/weg.apk" "$O/app-arm64-release-unsigned.apk" 2>/dev/null
W="$(dirname "$0")/../werkstatt/unterschrift"; mkdir -p "$W"; python3 "$(dirname "$0")/unterschrift.py" nimm "$O/weg.apk" "$Z" "$W/$V.json"; ls -la "$W/$V.json"; echo "Jetzt $W/$V.json einchecken und hochschieben."
