#!/bin/sh
# Eine Testdatei allein, mit Ausgabe je Test. Aufruf: werkzeuge/eins.sh tests/e2e-alltag.test.js [Namensmuster]
cd "$(dirname "$0")/.."; timeout ${ZEIT:-100} werkzeuge/test.sh --test --test-timeout=60000 --test-reporter=spec ${2:+--test-name-pattern="$2"} "$1" 2>&1 | grep -vE "extra certs|pid=|<laun|Browser logs|node:internal|^ *$|log: |^ℹ (suites|canc|skip|todo)" | awk '/failing tests/{f=1} !f||!/^✔/' | cut -c1-240 | head -${ZEILEN:-90}
