# pr01ect für Android

Dieselbe Logik wie am Rechner, dieselbe Oberfläche, neu angeordnet für den Daumen. Die Seiten zeigt GeckoView, also der Kern von Firefox. Deshalb laufen hier Firefox-Erweiterungen.

- `haupt/`: was am Handy anders ist (Leiste, Tabblatt, Anbindung an den Rechner, Erweiterungen)
- `schicht/`: bildet die Teile von Electron und Node nach, die `browser/src` braucht
- `ui/`: Aussehen und Leiste, `ui/en-handy.json` die englischen Texte dazu
- `erw/`: eingebaute Erweiterung für Werbeblocker, Passwörter und Skripte in Seiten
- `app/`: die App in Kotlin, `app/src/main/cpp` die lokale KI mit llama.cpp
- `pruefung/`: `helfer.mjs` und `attrappe.mjs` starten die Oberfläche ohne Handy, `geraet.mjs` bedient die echte App über adb, `koppeln.mjs` verbindet sie mit einem echten pr01ect am Rechner. `schnell.mjs` prüft den Ablauf, `ansichten.mjs` misst jede Ansicht in fünf Größen auf Abgeschnittenes (`--bilder Ordner` legt Fotos ab). Beide laufen vor jedem App-Bau von selbst

Bauen: `node bau.mjs app/src/main/assets`, dann `gradle assembleArm64Release`. Für die lokale KI muss `llama/` daneben liegen, die Fassung steht in `.github/workflows/android.yml`. `ausgabe.sh` signiert auf dem eigenen Rechner und schreibt nur die Unterschrift nach `werkstatt/unterschrift`. Sobald sie eingecheckt ist, legt `android-ausgabe.yml` die fertige App ins Release.

Signieren ohne Rechner: `handy-signieren.sh` macht dasselbe in Termux auf dem Handy. Es vergleicht den Schlüssel mit dem von 1.3.0 und legt die fertige App samt Unterschrift in Download ab.

Test-App: Jeder Bau legt `pr01ect-Test.apk` in den Entwurf `android-bau`. Sie heißt „pr01ect Test“, installiert sich neben die richtige App, hat eigene Daten und braucht keine Unterschrift. Jeder Bau hat einen anderen Schlüssel, deshalb die alte Test-App vorher deinstallieren.

## Grenzen

- Passkeys liegen wie am Rechner im verschlüsselten Speicher von pr01ect. Mit echten Konten sind sie auf dem Handy noch nicht geprüft.
- Die lokale KI braucht rund 1,3 GB Platz und mindestens 6 GB Arbeitsspeicher.
- Das Notizbuch zeichnet mit dem Finger, bis ein Stift benutzt wird (umschaltbar unter Ansicht). Import aus OneNote, Office-Dateien, Aufnahmen und Handschrifterkennung gibt es nur am Rechner.
- Handy-Prüfungen ohne eigenes Chromium: `KANAL=msedge node pruefung/schnell.mjs`.
- Entwicklerwerkzeuge, mehrere Fenster und Tastenkürzel gibt es nur am Rechner.
- Die App kommt nicht aus dem Play Store. Android fragt deshalb beim ersten Mal, ob du die Installation erlaubst.

Scrollen: Die Test-App zeigt nach dem Scrollen oben die Bilder pro Sekunde (`Messung.kt`), getrennt für Webseite und eigene Oberfläche. Der Emulator hat keine Grafikkarte und taugt dafür nicht. Nie `setViewBackend(BACKEND_SURFACE_VIEW)` rufen: Es ist die Voreinstellung, ein zweiter Aufruf trennt Gecko von der Ebene.

Commit-Nachricht: `[kein Entwurf]` tauscht im Entwurf nur die Test-App aus, `[nur rollen]` lässt beim Vergleich mit Firefox nur das Scrollen laufen.
