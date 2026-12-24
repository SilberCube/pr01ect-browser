#!/bin/sh
# Alle Tests, nebeneinander. Zeigt nur Fehler und Summen.
cd "$(dirname "$0")/.."; werkzeuge/test.sh --test tests/kern.test.js tests/schutz.test.js tests/tresor.test.js 2>&1 | grep -E "^not ok|^# (pass|fail)|^ *error:|^✖|^ℹ (pass|fail)"
for t in ${*:-tests/e2e-*.test.js}; do ( o=$(timeout 170 werkzeuge/test.sh --test --test-timeout=60000 "$t" 2>&1); printf '%s: %s\n' "$(basename "$t")" "$(echo "$o" | grep -E '^# (pass|fail)|^ℹ (pass|fail)' | tr '\n' ' ')"; echo "$o" | grep -E "^not ok|^ *error:|^✖|Error:|abgelaufen|failed|^ *\+ |^ *- |test\.js:[0-9]+:[1-9][0-9]" | grep -v "node:internal" | awk '!g[$0]++' | head -${ZEILEN:-24} ) & done; wait
