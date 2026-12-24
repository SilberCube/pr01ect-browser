# pr01ect

![Fenster mit Seitenleiste](bau/bild.png)

Version 0.3, noch jung. Installer für Windows und Linux stehen unter [Releases](../../releases). Sie sind nicht signiert, Windows warnt deshalb beim ersten Start.

Ein Browser mit Seitenleiste, getrennten Bereichen und Gedächtnis. Webseiten zeigt Chromium (über Electron) an.

| Idee | So geht es |
|---|---|
| Befehlsleiste | Strg+T: suchen, Tabs finden, Befehle, rechnen (`19%*240`), Kürzel (`w Eifel` = Wikipedia) |
| Bereiche | Plus unten links. Jeder Bereich hat auf Wunsch eigene Logins. Wechsel mit Alt+1 bis 9 |
| Geteilte Ansicht | Strg+Umschalt+E, bis zu vier Seiten |
| Logbuch | Strg+Umschalt+F: findet gelesene Seiten über ihren Text. Alles bleibt lokal |
| Boosts | Strg+Umschalt+B: Farben, Schrift, Elemente ausblenden, eigenes CSS |
| Schutz | Schild in der Adresszeile: Werbung, Tracker, Cookie-Banner, Drittanbieter-Cookies, HTTPS |
| Leseansicht | F9, mit Vorlesen |
| Passwörter | Eigener verschlüsselter Speicher mit Hauptpasswort, Einmalcodes, Adressen, Karten (ohne Prüfziffer) und Prüfung auf Datenlecks |
| Geräte | Abgleich über einen gemeinsamen Ordner (OneDrive, Syncthing ...), verschlüsselt, ohne Server. Tabs an andere Rechner senden |
| Übersetzen | Ganze Seiten, auf dem eigenen Rechner (Modelle von Mozilla) |
| PDF und Bilder | PDF markieren, ausfüllen, unterschreiben. Bildschirmfoto zuschneiden und beschriften |
| Erweiterungen | Aus dem Chrome Web Store oder als Datei. Nicht jede läuft vollständig |
| Übernehmen | Einstellungen: Lesezeichen, Verlauf und Passwörter aus Firefox, Lesezeichen und Verlauf aus Chrome, Edge, Brave, Vivaldi, Bereiche aus Arc |
| Sprache | Deutsch oder Englisch |

Alle Tasten stehen in den Einstellungen.

## Entwickeln
```
npm install
npx electron .                                   # starten
werkzeuge/alles.sh                               # alle Tests (Linux)
werkzeuge/test.sh werkzeuge/absturz.js 50        # 50 harte Abstürze
werkzeuge/test.sh werkzeuge/last.js              # 100 Tabs
werkzeuge/test.sh werkzeuge/dauer.js 9           # Langzeittest im Zeitraffer, Minuten
node werkzeuge/texte.js fehlt                    # Texte ohne englische Fassung
NODE_USE_ENV_PROXY=1 node werkzeuge/listen.js    # Filterlisten erneuern
node werkzeuge/paket.js                          # Windows-Installer (braucht makensis)
node werkzeuge/paket.js linux                    # .deb und tar.gz
```

Aufbau: `src/kern` (Regeln und Daten, ohne Electron), `src/haupt` (Fenster, Tabs, Sitzungen), `src/preload` (Brücke), `src/ui` (Oberfläche).

## Grenzen
- Kein Kopierschutz (Widevine): Netflix und ähnliche Dienste laufen nicht.
- Erweiterungen laufen nur, so weit Electron sie trägt. Blockierregeln (declarativeNetRequest) und Kontextmenüs von Erweiterungen wirken nicht.
- Google kann die Anmeldung in Browsern wie diesem ablehnen.
- Updates lädt pr01ect von selbst, sobald das Projekt öffentliche Releases hat. Solange das nicht so ist, bekommt es keine Sicherheitsupdates von Chromium: für Onlinebanking dann einen gepflegten Browser nehmen.
- Unter Linux braucht der Passwortspeicher einen Schlüsselbund (GNOME, KDE) oder ein Hauptpasswort.
- Der Installer ist nicht signiert, Windows warnt deshalb beim ersten Start.

## Lizenzen
pr01ect: MPL-2.0. Electron: MIT. @ghostery/adblocker: MPL-2.0. Readability, PDF.js: Apache-2.0. Bergamot-Übersetzer und Modelle: MPL-2.0. Preact, htm: MIT/Apache-2.0. Instrument Sans: OFL.
Filterlisten: EasyList, EasyPrivacy, EasyList Cookie, EasyList Germany (GPL-3.0 oder CC BY-SA 3.0), uBlock Origin (GPL-3.0), Peter Lowe (eigene Lizenz, nur nichtkommerziell).

## Lizenz und fremde Teile
Der eigene Code steht unter MPL-2.0 (`LICENSE`). Electron, Chromium, die Übersetzungsmodelle und die Pakete aus `package.json` behalten ihre eigenen Lizenzen.
`src/daten/filter.bin` ist aus fremden Filterlisten erzeugt (EasyList, EasyPrivacy und weitere, siehe `werkzeuge/listen.js`). Für sie gelten die Bedingungen der jeweiligen Listen.
