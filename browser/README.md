# pr01ect

![Fenster mit Seitenleiste](bau/bild.png)

Installer für Windows und Linux stehen unter [Releases](../../releases). Sie sind nicht signiert, Windows warnt deshalb beim ersten Start.

Ein Browser mit Seitenleiste, getrennten Bereichen und Gedächtnis. Webseiten zeigt Chromium (über Electron) an.

| Idee | So geht es |
|---|---|
| Viel Platz für die Seite | Keine Leiste oben: Adresse und Fensterknöpfe stehen in der Seitenleiste. Strg+B versteckt sie, am linken Rand gleitet sie herein. Wer es klassisch mag, schaltet die Leiste in den Einstellungen nach oben |
| Farbwelten | Rechtsklick auf den Bereichsnamen: eine Farbe je Bereich für Knöpfe und Symbole, auf Wunsch ein Verlauf aus bis zu drei Farben, die Schrift bleibt dabei lesbar. Der Verlauf wandert leicht mit der Uhrzeit (abschaltbar) |
| Peek | Links aus angehefteten Tabs öffnen sich als schwebende Karte, mit Umschalt+Klick oder über das Kontextmenü jeder Link. Ein Klick macht daraus einen Tab |
| Easel | Freie Fläche für Bilder, Notizen, Zeichnungen und Seitenausschnitte, speicherbar als Bild |
| Notizbuch | Hauptmenü → Notizbuch: Mitschriften mit Stift, Marker, Text, Formeln, Tabellen und Schaubildern in Büchern, Abschnitten, Gruppen und Unterseiten. Strg+Umschalt+M legt es neben die Seite, dort bleibt es auch beim Tabwechsel, oder es läuft im eigenen Fenster. PDF und Office-Dateien kommen als Blätter auf die Seite. Stift am Strichende stillhalten macht eine saubere Form, Kritzeln löscht. Dazu Vergrößerungsfenster, Lineal, Abdeckbänder, Lernkarten, Vorlagen, Kategorien, frühere Fassungen und Abschnitte mit Kennwort. Rechtsklick auf eine Webseite → Ins Notizbuch. Holt Seiten aus OneNote (Windows), speichert als PDF, Bild, Word, HTML oder Notizbuch-Datei. Mit der Hand lassen sich Elemente anklicken, verschieben und löschen. „Aufgaben“ im Hauptmenü sammelt alles mit Kästchen. Läuft auch am Handy, dort ohne OneNote, Office, Aufnahme und Handschrifterkennung |
| Moodle | Heft im Adressfeld eines Kurses: Vorlesungen, Übungen und Lösungen kommen als Seiten ins gewählte Modul, neue Dateien danach von selbst. Unklares und Dateien, die kein Dokument sind, stehen unter „Aus Moodle“ |
| Videos laufen weiter | Beim Tabwechsel zeigt sich ein Video mit Ton als kleines Fenster |
| Aufräumen | Lose Tabs auf Knopfdruck nach Webseiten gruppieren. Alte Tabs wandern von selbst ins Archiv |
| Befehlsleiste | Strg+T: suchen, Tabs finden, Befehle, rechnen (`19%*240`), Kürzel (`w Eifel` = Wikipedia) |
| Bereiche | Plus unten links. Jeder Bereich hat auf Wunsch eigene Logins. Wechsel mit Alt+1 bis 9 |
| Geteilte Ansicht | Strg+Umschalt+E, bis zu vier Seiten |
| Logbuch | Strg+Umschalt+F: findet gelesene Seiten über ihren Text. Alles bleibt lokal |
| Gedächtnis | Markierungen (Strg+Umschalt+H) bleiben auf der Seite stehen, Quellen (Strg+Umschalt+Q) werden zu fertigen Belegen nach DIN ISO 690, APA oder IEEE samt BibTeX und Word. Der Faden zeigt als Karte, welche Seite zu welcher führte, die Zeitreise holt Tabs von gestern oder letzter Woche zurück |
| Frag dein Logbuch | Frage stellen, Antwort mit Quellen aus deinen gelesenen Seiten. Dazu: jede Seite in fünf Sätzen. Ein Sprachmodell rechnet auf deinem Rechner (llama.cpp als WebAssembly, einmaliger Download nach Rückfrage). Ohne Modell zeigt pr01ect die Fundstellen |
| Fokus | Ein Bereich, eine Zeit: Ablenkende Seiten, andere Bereiche und Meldungen warten |
| Beobachter | Ein Stück einer Seite anklicken, zum Beispiel einen Preis: pr01ect sieht nach und meldet sich, solange es läuft |
| Live-Kacheln | Angeheftete Tabs zeigen Ungelesenes, den nächsten Termin (iCal) oder einen Teil der Seite |
| Abläufe | Bereich, Seiten und Anordnung auf einen Schlag, auch zu einer festen Uhrzeit |
| Rechnen mit Einheiten | In der Befehlsleiste: `12 kN / 40 mm²`, `20 °C in °F`, `S235` |
| Klicken ohne Maus | Strg+Umschalt+K zeigt an jedem Link einen Buchstaben |
| Drucken | Strg+P: Vorschau mit Blättern, Rändern, mehreren Seiten je Blatt, auch als PDF |
| Boosts | Strg+Umschalt+B: Farben, Schrift, Elemente ausblenden, eigenes CSS und JavaScript je Webseite |
| Schutz | Schild in der Adresszeile: Werbung, Tracker, Cookie-Banner, Drittanbieter-Cookies, HTTPS |
| Leseansicht | F9, mit Vorlesen |
| Passwörter | Eigener verschlüsselter Speicher mit Hauptpasswort oder PIN, auf Wunsch mit Windows Hello, Touch ID oder Fingerabdruck am Handy, Einmalcodes, Adressen, Karten (ohne Prüfziffer), Passkeys und Prüfung auf Datenlecks |
| Geräte | Abgleich über einen gemeinsamen Ordner (OneDrive, Syncthing ...), verschlüsselt, ohne Server. Tabs an andere Geräte senden. Das Handy koppelt sich per QR-Code und gleicht im eigenen WLAN ab, samt Notizbuch. Statt des Ordners geht auch Nextcloud, WebDAV oder die Anmeldung mit Google (Google Drive), auch am Handy. Wer selbst baut, braucht dafür eine eigene Kennung in `src/daten/google.json`, sonst fehlt der Knopf. Auf GitHub setzt `werkzeuge/kennung.js` sie aus dem Secret `GOOGLE_KENNUNG` ein |
| Übersetzen | Ganze Seiten, auf dem eigenen Rechner (Modelle von Mozilla) |
| PDF und Bilder | PDF markieren, ausfüllen, unterschreiben. Bildschirmfoto zuschneiden und beschriften |
| Erweiterungen | Aus dem Chrome Web Store oder als Datei. Nicht jede läuft vollständig |
| Übernehmen | Einstellungen: Lesezeichen, Verlauf, offene Tabs samt Gruppen und Passwörter aus Firefox (mit echtem Firefox 162 geprüft), Lesezeichen und Verlauf aus Chrome, Edge, Brave, Vivaldi, Bereiche aus Arc |
| Sprache | Deutsch oder Englisch |

Alle Tasten stehen in den Einstellungen.

## Bewegung
Alles, was erscheint, verschwindet oder rückt, folgt vier festen Tempi (0,12 s, 0,2 s, 0,32 s, beim Verschwinden 0,14 s) und einer Kurve, festgelegt in `src/ui/basis.css` und `src/haupt/gleiten.js`. `werkzeuge/spruenge.js` beobachtet dabei jedes Bild und meldet harte Sprünge, `werkzeuge/bewegung.js` misst die Bildabstände. Wer im System „Bewegung reduzieren“ einstellt, bekommt keine Animationen.

## Gemessen
Windows-Prüfrechner von GitHub (4 Kerne, kein eigener Grafikchip), 25.12.2026. Ein normaler Laptop kann davon abweichen.

| Was | Wert |
|---|---|
| Fenster sichtbar nach dem Start | rund 0,5 s, beim allerersten Start 0,9 bis 1,2 s |
| Speicher ohne offene Seite | 149 MB |
| Speicher mit 200 schlafenden Tabs und 20.000 Verlaufseinträgen | 166 MB |
| Speicher mit 5 und mit 20 wachen Seiten | 338 MB, 794 MB |
| Prozessor im Leerlauf | unter 0,2 % |
| Beenden | in jedem geprüften Fall unter 1,5 s |

Barrierefreiheit: Die eigenen Oberflächen prüft axe-core, hell und dunkel, ohne ernsten Befund. Mit einem echten Bildschirmleser hat es noch niemand ausprobiert.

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
- Erweiterungen laufen nur, so weit Electron sie trägt. Sperrregeln (declarativeNetRequest) wertet pr01ect selbst aus, ohne Regeln auf Antwort-Kopfzeilen als Bedingung. Nutzerskripte von Erweiterungen wirken nicht. Einträge im Rechtsklick-Menü und Tastenkürzel gehen, belegte Kürzel bleiben bei pr01ect. Einzeln geprüft am 25.12.2026 auf Windows:

  | Erweiterung | Ergebnis |
  |---|---|
  | Dark Reader, Vimium, LanguageTool, uBlock Origin Lite | Wirkung auf der Seite bestätigt |
  | Bitwarden, Stylus, SponsorBlock, Return YouTube Dislike, Consent-O-Matic, Privacy Badger | Lädt, Fenster der Erweiterung öffnet sich. Anmeldung und volle Wirkung nicht geprüft |
  | Keepa | Lädt, Wirkung nicht geprüft |
  | Tampermonkey | Funktioniert nicht |
- Passkeys liegen verschlüsselt im Passwortspeicher. Ohne Hauptpasswort bestätigt nur dein Klick die Anmeldung, nicht PIN oder Fingerabdruck. Mit echten Konten ist es noch nicht geprüft.
- Das Sprachmodell ist klein und kann sich irren. Deshalb stehen die Fundstellen immer dabei.
- Google kann die Anmeldung in Browsern wie diesem ablehnen.
- Updates sucht pr01ect stündlich, lädt sie unter Windows von selbst und spielt sie beim Beenden ein, auch die Sicherheitsupdates von Chromium. Sie kommen erst, wenn Electron sie übernommen hat, also etwas später als bei Chrome. Unter Linux zeigt es nur an, dass es eine neue Version gibt.
- Unter Linux braucht der Passwortspeicher einen Schlüsselbund (GNOME, KDE) oder ein Hauptpasswort.
- Der Installer ist nicht signiert, Windows warnt deshalb beim ersten Start.
- Der Zugang für das Handy läuft nur, wenn eines verbunden ist. Er nimmt nur unterschriebene Anfragen an, die Dateien selbst sind verschlüsselt.

## Lizenzen
pr01ect: MPL-2.0. Electron: MIT. @ghostery/adblocker: MPL-2.0. Readability, PDF.js: Apache-2.0. Bergamot-Übersetzer und Modelle: MPL-2.0. wllama und llama.cpp: MIT. Preact, htm: MIT/Apache-2.0. Instrument Sans: OFL.
Filterlisten: EasyList, EasyPrivacy, EasyList Cookie, EasyList Germany (GPL-3.0 oder CC BY-SA 3.0), uBlock Origin (GPL-3.0), Peter Lowe (eigene Lizenz, nur nichtkommerziell).

## Lizenz und fremde Teile
Der eigene Code steht unter MPL-2.0 (`LICENSE`). Electron, Chromium, die Übersetzungsmodelle und die Pakete aus `package.json` behalten ihre eigenen Lizenzen.
`src/daten/filter.bin` ist aus fremden Filterlisten erzeugt (EasyList, EasyPrivacy und weitere, siehe `werkzeuge/listen.js`). Für sie gelten die Bedingungen der jeweiligen Listen.
