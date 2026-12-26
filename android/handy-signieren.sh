#!/bin/sh
# Signiert die App direkt auf dem Handy (Termux). Der Schluessel bleibt auf dem Geraet, das Skript schickt nichts ins Netz.
# Im Ordner Download liegen: app-arm64-release-unsigned.apk, apksigner.jar, die .p12-Datei und die Passwortdatei.
# Aufruf: sh handy-signieren.sh [Ordner]
set -e; O="${1:-$HOME/storage/downloads}"; SOLL=df15d2f771484933cfe3ef60d3a7039c5e3ddeba5f6f6fceeff9f99aede5ffee   # Zertifikat von 1.3.0
raus() { echo "FEHLER: $1"; exit 1; }
neueste() { find -L "$O" -maxdepth 2 -type f -name "$1" -exec ls -t {} + 2>/dev/null | head -1; }
[ -d "$O" ] || raus "Ordner $O fehlt. Erst termux-setup-storage ausfuehren und erlauben."
command -v java >/dev/null || raus "Java fehlt. Erst: pkg install -y openjdk-21 python"
A=$(neueste 'app-arm64-release-unsigned*.apk'); J=$(neueste 'apksigner*.jar'); K=$(neueste '*.p12')
[ -n "$A" ] || raus "app-arm64-release-unsigned.apk liegt nicht in Download."
[ -n "$J" ] || raus "apksigner.jar liegt nicht in Download."
[ -n "$K" ] || raus "Die .p12-Datei liegt nicht in Download."
P=$(neueste '*[Pp]ass[Ww]*'); case "$P" in *.p12|*.apk|*.jar) P=;; esac
echo "App:        $A"; echo "Schluessel: $K"; echo "Passwort:   ${P:-wird gleich abgefragt}"
T=$(mktemp -d); trap 'rm -rf "${T:?}"' EXIT
if [ -n "$P" ]; then head -n 1 "$P" | tr -d '\r' > "$T/p"
else printf 'Passwort (bleibt unsichtbar): '; stty -echo 2>/dev/null || :; read -r W; stty echo 2>/dev/null || :; echo; printf '%s\n' "$W" > "$T/p"; fi
echo "Signiere, das kann ein, zwei Minuten dauern ..."
java -jar "$J" sign --ks "$K" --ks-pass "file:$T/p" --out "$T/fertig.apk" "$A" || raus "Signieren hat nicht geklappt. Meist ist das Passwort falsch."
java -jar "$J" verify --print-certs "$T/fertig.apk" 2>/dev/null | grep -qi "SHA-256 digest: $SOLL" || raus "Das ist nicht der Schluessel von Version 1.3.0. Android wuerde das Update ablehnen."
cp "$T/fertig.apk" "$O/pr01ect-Android.apk"
# Fuers Release genuegt die Unterschrift allein, sie enthaelt weder Schluessel noch Passwort
U="$(dirname "$0")/unterschrift.py"
if command -v python3 >/dev/null && [ -f "$U" ]; then
  keytool -genkeypair -keystore "$T/weg.p12" -storetype PKCS12 -storepass wegwerf -alias weg -keyalg RSA -keysize 2048 -validity 1 -dname CN=weg 2>/dev/null
  java -jar "$J" sign --ks "$T/weg.p12" --ks-pass pass:wegwerf --out "$T/weg.apk" "$A" 2>/dev/null
  python3 "$U" nimm "$T/weg.apk" "$T/fertig.apk" "$T/u.json" && cp "$T/u.json" "$O/pr01ect-Unterschrift.json" && echo "Unterschrift fuers Release: Download/pr01ect-Unterschrift.json"
fi
echo "FERTIG. Oeffne jetzt in der Dateien-App: Download/pr01ect-Android.apk"
