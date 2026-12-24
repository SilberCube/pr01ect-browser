#!/bin/sh
# Fuehrt ein Skript mit Bildschirm und ohne Administratorrechte aus, damit die Chromium-Sandbox aktiv ist.
# Als root (Container): legt sich auf den Benutzer "tester". chrome-sandbox braucht einmalig root:root und 4755.
if [ "$(id -u)" = 0 ]; then exec setpriv --reuid=tester --regid=tester --init-groups env -u NODE_OPTIONS HOME=/home/tester XDG_RUNTIME_DIR=/tmp "$0" "$@"; fi
exec xvfb-run -a -s "-screen 0 1320x860x24" node --no-warnings "$@"
