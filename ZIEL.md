# PR01ECT: Zielvertrag

Ein Browser für Windows im Geist von Arc (Seitenleiste, Bereiche, Befehlsleiste), mit den Tugenden von
Firefox (Schutz vor Tracking, Container, Leseansicht, Schlagwortsuche) und einer eigenen Idee: dem
**Logbuch**, das den Text besuchter Seiten lokal durchsuchbar macht. Webseiten zeigt Chromium (Electron) an.

| Nr | Fertig, wenn ... | Nachweis |
|----|------------------|----------|
| B1 | Seiten, Tabs, Vor/Zurück, Downloads, Suchen in der Seite, Zoom, Drucken funktionieren | E2E |
| B2 | Bereiche haben eigene Farbe und getrennte Logins (Cookies bleiben im Bereich) | E2E |
| B3 | Befehlsleiste findet Tabs, Verlauf, Lesezeichen, Aktionen, Schlagworte; Antwort < 30 ms bei 50.000 Verlaufseinträgen | Test |
| B4 | Geteilte Ansicht mit bis zu 4 Seiten | E2E |
| B5 | Mini-Fenster und privates Fenster; privat hinterlässt nichts auf der Platte | E2E |
| B6 | Alte Tabs räumen sich selbst auf und sind im Archiv wiederzufinden | Test |
| B7 | Boosts: Farben, Schrift, Elemente ausblenden; bleiben nach Neustart erhalten | E2E |
| B8 | Werbe- und Trackerblocker, HTTPS bevorzugt, Drittanbieter-Cookies gesperrt | E2E |
| B9 | Leseansicht, Bild-im-Bild, Lesezeichen, Verlauf, Logbuch-Volltextsuche, Import aus Firefox und Chrome | E2E/Test |
| B10 | 100 Tabs stabil; ungenutzte Tabs schlafen | `werkzeuge/last.js` |
| B11 | 50-mal hart abgeschossen: kein Tab fehlt | `werkzeuge/absturz.js` |
| B12 | Windows-Installationsdatei liegt bereit | `werkzeuge/paket.js` |
| B13 | Sicher: Sandbox überall, Webseiten kommen nicht an interne Funktionen | E2E |
| B14 | Unabhängige Prüfung durch einen Agenten, der nur diese Liste und das Programm kennt; Befunde behoben | `PRUEFUNG.md` |

Nicht enthalten: Kopierschutz für Streaming (Widevine), eigene Chromium-Version, macOS und Handy.
Arbeitsweise: sparsam (ein Durchgang, kompakte Tests), Zwischenstände werden gepusht.

## Stand 24.12.2026, Version 0.2.0
B1 bis B14 erfüllt. Windows-Prüfrechner: 74 von 74 Tests, Installation, Start und Entfernen. Linux: 52 harte Abbrüche ohne Tabverlust, 100 Tabs ohne Fehler.
Einschränkungen: Drucken nur als PDF getestet; Zertifikatswarnung ohne Test; Korrekturen aus der Prüfung nicht erneut unabhängig geprüft (siehe `PRUEFUNG.md`).

## Stand 24.12.2026, Version 0.3.0
Die Liste der 100 fehlenden Dinge ist abgearbeitet, soweit sie ohne Geld, ohne Konten und ohne besondere Geräte geht: Passwortspeicher,
Abgleich, Übersetzen, PDF bearbeiten, Bildschirmfoto bearbeiten, Erweiterungen, Betrugswarnung, Updates, Selbstreparatur, englische
Oberfläche, Linux-Paket. Nachweise: Tests auf Linux und Windows, Installation samt Update auf Windows, 222 große Webseiten im echten Netz
(Auffälligkeiten mit normalem Chrome verglichen), Langzeittest mit 4.254 Tabs, Absturzsuche `werkzeuge/hetze.js`.

Offen: Kopierschutz (Widevine, braucht Vertrag), Signatur (kostet Geld), macOS, eigene Chromium-Version. Updates wirken erst mit
öffentlichen Releases. Ein Absturz des ganzen Browsers im ersten Vergleichslauf auf Windows ließ sich nicht wiederholen und ist ungeklärt.
Nicht geprüft: Druck auf Papier, echte Kamera, echte Anmeldungen, echtes Firefox-Profil, Windows Hello, mehrere Monitore, Bildschirmleser.

## Stand 25.12.2026, Version 1.0.0
Ziel „Wer von Arc kommt, vermisst nichts“. Nachweise auf Windows-Prüfrechnern, wenn nicht anders genannt:

| Ziel | Nachweis |
|------|----------|
| Die Arc-Funktionen sind da (Bereiche mit Farbwelten, Peek, Mini-Fenster, geteilte Ansicht, Easel, Boosts, Archiv) | `tests/e2e-arc`, `tests/e2e-ideen` |
| Bewegungen sind flüssig und einheitlich, nichts springt | `werkzeuge/bewegung.js`; `werkzeuge/spruenge.js` (nur Linux) |
| 10.000 gehetzte Tabs ohne Absturz | `werkzeuge/hetze.js`, `werkzeuge/innen.js` |
| 5 Stunden am Stück | `werkzeuge/dauer.js`: dreimal bestanden (108.576, 115.962 und 113.676 Tabs, 0 Fehler, Hauptprozess höchstens +0,2 MB je 1000 Tabs) |
| Das Programm erneuert sich selbst | Auftrag `erneuerung` in `pr01ect.yml` |
| 222 große Webseiten im echten Netz | `werkzeuge/webseiten.js`: 197 gut, 18 fast leer, 6 mit Bot-Sperre, 1 nicht erreichbar |
| Umzug aus echtem Firefox, Chrome und Edge | `werkzeuge/umzug.js`, `werkzeuge/umzug-chrome.js` |

Nicht geprüft: Druck auf Papier, echte Kamera und Bildschirmfreigabe, echte Anmeldungen (Google, Bank), Windows Hello, mehrere Monitore,
Berührung, ein echter Bildschirmleser. Bekannt: kein Kopierschutz (Netflix), keine Signatur (Windows warnt beim ersten Start),
Erweiterungen laufen nur teilweise.

## Stand 25.12.2026, Versionen 1.1.0 und 1.2.0
17 neue Funktionen. 1.1.0: Tastatur-Klicks, Druckvorschau, Zeitreise, Faden, Markierungen, Beobachter, Fokus, Live-Kacheln, Abläufe, Quellen,
Einheiten, lebendige Farbwelten (abschaltbar). 1.2.0: Passkeys im eigenen Tresor, Sperrregeln der neuen Erweiterungen (declarativeNetRequest),
Frag dein Logbuch und Zusammenfassung in fünf Sätzen mit einem Sprachmodell auf dem eigenen Rechner.
Die beiden Sprachmodelle wurden auf einem Windows-Prüfrechner mit `werkzeuge/ki.js` unter vier Kandidaten ausgesucht (Deutsch, Treue zum Text, Tempo).
Nicht geprüft: Passkeys mit echten Konten, Sprachmodell auf einer echten Grafikkarte. Tampermonkey läuft nicht.

## Version 1.3.0

Die App für Android (Kern: Firefox, GeckoView) und die Handy-Anbindung: per QR-Code koppeln, danach gleichen Lesezeichen, Passwörter und
offene Tabs im eigenen WLAN ab. Am Rechner erscheinen `alert()` und `confirm()` von Webseiten wieder, lebendige Farben bleiben im Farbraum.
Nicht geprüft: echtes Handy, Kopplung im echten WLAN, Kamera und Videoanruf, Passkeys mit echten Konten.

## Version 1.3.1

Fehler aus dem ersten Test auf einem echten Handy: Körnung lag über den Webseiten, der erste Start war abgeschnitten, lange Namen ragten
aus mehreren Ansichten, einzelne Texte blieben in der englischen Fassung deutsch (auch am Rechner).
Neu: `android/pruefung/ansichten.mjs` misst 32 Ansichten in fünf Größen, zusammen mit `schnell.mjs` und der Suche nach fehlenden
Übersetzungen vor jedem App-Bau.
Nicht geprüft: diese Korrekturen auf einem echten Handy, Kopplung im echten WLAN, Listen mit sehr vielen Einträgen.

## Version 1.3.2

Bedienung, vor allem der Weg aus dem privaten Surfen. Rechner: Knopf „Privat beenden“ unten links, auf der Startseite, im Hauptmenü und
in der Befehlsleiste. Handy: Umschalter „Tabs | Privat“ über den Tabs, dazu „Privates Surfen beenden“ im Menü und auf der Startseite;
Zurück auf der leeren privaten Seite und der letzte geschlossene private Tab beenden es ebenfalls. Handymenü mit Lesezeichen, Verlauf,
Downloads, Passwörtern, Archiv und Einstellungen ganz oben. Enter in der leeren Befehlsleiste löst keinen Befehl mehr aus.
Behoben: Beim Laden einer Seite lag der Farbgrund kurz über der unteren Leiste des Handys. Schwarze Logos werden im Dunkeln hell,
eigene Seiten tragen die Farbe des Bereichs.
Nicht geprüft: diese Änderungen auf einem echten Handy.

## Version 1.3.3

Bedienung: Bereiche am Handy stehen mit Namen über den Tabs, Wischen wechselt sie (rief vorher einen Befehl, den es nicht gab).
Leseansicht und geteilte Ansicht haben einen sichtbaren Ausgang, „Rückgängig“ nach dem Löschen eines Lesezeichens und dem Schließen
eines Tabs am Handy. Easel passt auf schmale Bildschirme. Alle Bewegungen nutzen vier feste Tempi. 4.000 Lesezeichen öffnen in 0,25 s.

Vergleich mit Firefox 162 auf einem Windows-Prüfrechner (`werkzeuge/duell.js`), pr01ect gegen Firefox: Start 601/1198 ms, Textseite
126/191 ms, Fotoseite 85/121 ms, Seite mit viel JavaScript 128/120 ms, Speicher bei 8 Seiten 612/926 MB, Speedometer 14,5/13,5.
Im Android-Emulator (`android/pruefung/duell.mjs`): Kaltstart 4,3/2,4 s, Text 0,52/0,67 s, Fotos 0,76/0,65 s, JavaScript 0,60/0,57 s,
Speedometer 7,4/7,4. Offen: Der Kaltstart am Handy. Seiten mit sehr vielen SVG-Bildern sind am Rechner langsamer als in Firefox.
Nicht geprüft: diese Änderungen auf einem echten Handy.

## Version 1.3.4

1.3.3 wurde nie veröffentlicht, alles daraus steckt in 1.3.4.
Flüssiges Scrollen am Handy: Webseiten liegen in einer eigenen Ebene (SurfaceView) und fordern die höchste Bildrate des Schirms an. Die
Leiste schrumpft und wächst erst, wenn die Seite steht. Gemessen auf dem Handy des Nutzers (120-Hz-Schirm, Google-Suche): Webseite 113
Bilder/s, 280 von 291 rechtzeitig für 120 Hz; eigene Oberfläche 120 Bilder/s. Einzelmessung, schwere Seiten sind nicht gemessen.
Behoben: Die drei Punkte im Tabblatt taten nichts. Die Zustimmung zu Cookies und Werbung ging auf manchen Seiten (etwa sport1.de) bei
jedem Aufruf verloren, weil eine Regel der Sperrlisten sie überschrieb (Handy und Rechner). Auf Seiten, deren Hinweis diese Regel
bisher unterdrückte, kann er dafür einmal erscheinen.
Offen: Kaltstart am Handy. Im Emulator war ein neuer Tab in einem Lauf knapp eine Sekunde schwarz.

## Version 1.3.13

Neu im Notizbuch: Notizbuch oder Abschnitt fest in einem Ordner (nur Rechner; angehefteter Tab mit `?nur=`, wach ist nur, was zu sehen ist), Dateien ablegen mit Vorschau,
feste PDF-Blätter schieben, vergrößern und gemeinsam auswählen samt der Schrift darauf, Schriftgröße auch in Tabellen, Teilradieren in Formen.
Raster: größere Greifflächen für Stift und Finger, Schalter an der Auswahl, gezeichnete Formen rasten ein. Der Schalter gilt je Gerät und ist anfangs aus.
Ausgabe: glatte Kurven im PDF, „Auf Papier drucken“ und „Als PDF speichern“ getrennt. Der Windows-Drucker „Print to PDF“ macht aus der Seite weiter ein Bild.
Behoben: Seite blieb leer, wenn Handschrift darauf festgelegt und das Fenster breit war; Passwort-Vorschlag per Maus, Kurs ins Notizbuch im Rechtsklickmenü des Tabs, Name eines neuen Ordners sofort tippbar. Eine Seite, die gerade lädt, nimmt beim Tippen in der Leiste nicht mehr die Tastatur weg.
Nicht geprüft: echter Stift, echtes Handy, Ziehen aus dem echten Explorer. Stift und Finger liefen nur als nachgestellte Eingaben.

## Version 1.3.12

Neu im Notizbuch: Notizbücher anordnen (Ziehen am Rechner, „Nach oben“ und „Nach unten“ überall), Kanten von Vielecken einzeln schieben, Ecken und Kanten rasten am Raster ein,
eigener Griff zum Vergrößern abseits der Eckpunkte. Der Griff folgt dem Weg entlang der Diagonale; vorher verdoppelte sich ein flacher Strich nach wenigen Pixeln.
Die Leiste zeigt Radierer und Lasso, solange der Stift sie über Taste oder hinteres Ende benutzt.
Abgleich: Ein Notizbuch im eigenen Fenster zeigt Neues von selbst. Eine Zeile in der Leiste nennt den letzten gelungenen Abgleich; gezählt wird nur, was wirklich übertragen wurde.
OneNote: Ein laufender Import geht nach einem Neustart von selbst weiter, ein angehaltener wartet.
Leiste: Die Medienanzeige lässt sich je Webseite abschalten.
Grenzen: Gleicht der Rechner nur mit dem Handy im WLAN ab, kann er von sich aus nichts anstoßen, das Handy holt. Schräge Kanten und die Achsen von Ellipsen rasten nicht ein.
Nicht geprüft: die neuen Griffe und die Anzeige der Stifttasten mit echtem Stift und am echten Handy, die Fortsetzung mit dem echten OneNote (nur mit einem Ersatz).

## Version 1.3.11

Neu: eigener Farbwähler statt des Chromium-Fensters (`browser/src/ui/farbwahl.js`), Webseiten abdunkeln je Website, abends oder immer (`browser/src/haupt/nacht.js`),
Erweiterungen nach Namen suchen (am Rechner im Chrome Web Store, am Handy bei Mozilla), Abschnitte in der Farbe ihres Notizbuchs, Auswahl im Notizbuch mit Stift und Finger schieben.
OneNote: Der Import gehört dem Browser, nicht der Seite. Er lässt sich anhalten und fortsetzen, läuft ohne offenes Notizbuch weiter und legt nichts doppelt an. Beim Beenden von pr01ect stoppt er.
„Fehlende Bilder nachholen“ ergänzt nur Bilder auf schon übernommenen Seiten (`L.notizBilderNach`); Eigenes bleibt. OneNote gibt Bilder erst heraus, wenn sie auf dem Rechner liegen:
Bei einem großen echten Notizbuch kam die ganze Handschrift an, aber kein Bild. Selbst aus der Seite gelöschte Bilder kommen zurück, wenn dort zugleich andere fehlten.
Easel: Zoomen und Schieben mit zwei Fingern bei jedem Werkzeug; nach einem schnellen Strich ging der nächste Tipp verloren.
Installer: packt erst alles aus und tauscht dann. Vorher konnte ein Update mit gesperrter `pr01ect.exe` halb fertig bleiben.
Logos: Offene Tabs behalten ihr Symbol beim Seitenwechsel, etwa nach einer Anmeldung.
Leiste: Die Medienanzeige kommt erst, wenn ein Tab länger als fünf Sekunden zu hören ist. Vorher erschien sie bei jedem Nachrichtenton.
Grenzen: Der Chrome Web Store hat keine offene Schnittstelle, die Suche liest seine Seite und fällt aus, wenn Google sie umbaut; die Adresse geht weiter.
Abdunkeln kehrt die Farben um: Schon dunkle Seiten werden hell, kräftige Bildfarben etwas matter.
Nicht geprüft: Easel-Zoom, Abdunkeln und Erweiterungssuche am echten Handy, die Pause mit dem echten OneNote (nur mit einem Ersatz).

## Version 1.3.10

Neu: Google-Anmeldung als erster Schritt beim ersten Start (nur Rechner), „Aus Moodle“ nach Modul, Notizbücher und Abschnitte ganz in ihrer Farbe mit freier Farbwahl.
Stift: Bahn und Druck werden geglättet (`glatt` in `browser/src/kern/notiz.js`), der Umriss besteht aus gleich herum laufenden Vielecken und hat in engen Kehren keine Löcher mehr.
„Kritzeln löscht“ verlangt mindestens sechs Kreuzungen, vorher löschte es Schreibschrift. Der Stift geht einem aufliegenden Handballen vor.
Sicherheit: Logins je Unterseite bei github.io und ähnlichen, Passkeys melden „bestätigt“ nur nach PIN oder Windows Hello, kopierte Passwörter bleiben aus dem Windows-Verlauf,
ein verlorenes Handy lässt sich vom Google-Zugang aussperren.
Nicht geprüft: die Glättung mit einem echten Stift, der Widerruf beim echten Google, die echte Abfrage von Windows Hello.

## Version 1.3.9

Die 1.3.8 war nur das Electron-Sicherheitsupdate, vom Bauablauf selbst veröffentlicht.
Neu: Moodle-Kurse ins Notizbuch (`browser/src/kern/moodle.js`, `browser/src/haupt/moodle.js`): Dateien werden nach Name, Gliederung, Woche, Datum und erster Seite
eingeordnet, Unklares wartet unter „Aus Moodle“, geprüft wird alle drei Stunden. pr01ect liest in Moodle nur, die Anmeldung bleibt beim Nutzer. Gibt es Folien leer und
ausgefüllt, kommt nach der Vorlesung nur die ausgefüllte Fassung. Kacheln in allen oder nur einem Bereich, Spitzname fürs Google-Konto, Wischen nach unten am Handy.
Behoben: Google lehnte die Anmeldung auf seinen Webseiten ab. Dort nennt pr01ect jetzt den eigenen Namen in der Kennung, getarnt als Chrome geht es nicht.
Der Notizabgleich übersah eine Änderung, wenn eine Seite im selben Uhrentakt geholt und gleich groß neu geschrieben wurde.
Nicht geprüft: die Regel für leere und ausgefüllte Folien an einem echten Kurs, das Wischen auf einem echten Handy.

## Version 1.3.7

Neu: Anmeldung mit Google (Abgleich verschlüsselt über Google Drive, am Rechner und am Handy, im eigenen Tab), Notizbuch am Handy, Aufgabenübersicht,
PIN, Windows Hello und Fingerabdruck für Passwörter, Lesezeichenordner je Bereich, Logos der Webseiten auf Kacheln, untere Leiste in zwei Zeilen.
Die Google-Kennung steht nicht im Projekt, der Bau auf GitHub setzt sie aus dem Secret `GOOGLE_KENNUNG` ein. Am Handy gibt es keinen lokalen
Server für den Rückweg der Anmeldung: `android/schicht/klein.js` fängt den Aufruf im Tab ab.
Nicht geprüft: Abgleich zwischen zwei Geräten über das echte Google, echte Abfrage von Windows Hello und Fingerabdruck.

## Version 1.3.6

Die Oberfläche ist neutral, eigene Symbole (`browser/src/ui/symbole.js`) tragen die Farbe des Bereichs. Der Farbverlauf ist je Bereich ein Schalter
und anfangs aus, auch nach dem Update. Begrüßung in drei Schritten mit Häkchen beim Import, Einstellungen nach Themen, Befehlsleiste in Gruppen.
Neu: Abgleich über eigenen Speicher (WebDAV), Video-Tempo je Webseite, Lautstärke je Tab, Tabellen nach Excel und ins Notizbuch.
Am Handy läuft beim Wischen der nächste Bereich neben dem Finger mit. Windows zeigt in der Taskleiste das eigene Symbol.
Nicht geprüft: Abgleich mit einer echten Nextcloud (nur nachgebauter Server), die neue Oberfläche auf einem echten Handy.

## Version 1.3.5

Neu am Rechner: das Notizbuch (nächster Abschnitt).
Favoriten sind Kacheln wie in Arc: Tab nach oben ziehen, am Handy lange drücken und ziehen. Angeheftete Tabs aus Firefox werden beim
Import zu Kacheln. Der Import sagt, wo Tabs und Lesezeichen liegen, und blendet die Lesezeichenleiste beim ersten Mal ein.
Die Befehlsleiste steht mittig über der Seite. Im Dunkeln folgen eigene Seiten, Befehlsleiste und Dialoge der Farbe des Bereichs.
Nach einem Update zeigt eine Karte einmal, was neu ist. Der Text steht in `browser/src/haupt/neues.js` und kommt auch ins Release.
Alle Tastenkürzel haben einen Test. Nicht geprüft: echter Stift, Abgleich zwischen zwei echten Rechnern.

## Notizbuch, erste Fassung (Version 1.3.5, nur am Rechner)

Mitschreiben im Browser statt in OneNote: Stift, Marker, Radierer, Auswahl, Text, Bilder, Formen, Import aus OneNote für den Desktop, PDF.
Gemessen an einem Windows-Rechner mit echten Seiten (`werkzeuge/notiz-probe.js`): 845 von 845 und 3.771 von 3.771 Handschriften sowie
7 von 7 Bildern übernommen, Import 7 s für zwei Seiten und 28 s für die größte. Die größte Seite öffnet in 57 ms, 10.000 erzeugte
Striche in unter 100 ms, Rollen 7 ms je Bild. Formerkennung über 98 % auf erzeugten Strichen (`tests/notiz.test.js`).
Es steht neben einer Webseite (wandert beim Tabwechsel mit) oder im eigenen Fenster. PDF-Blätter liegen fest auf der Seite, ihr Text ist suchbar.

### Abgleich mit OneNote und GoodNotes

| Bereich | Da | Fehlt |
| --- | --- | --- |
| Schreiben | Schrift, Größe, Farbe, Listen, Überschriften, Zitat, Code, Verweise, `[[Seite]]`, Rechnen mit `=`, Formeln, Sonderzeichen, Rechtschreibung, Aussehen übertragen | Handschrift zu Formel |
| Zeichnen | Füller, Kuli, Pinsel, Bleistift, Marker, eigene Stifte, Formen, Lineal, Lasso, Platz schaffen, Drehen, Spiegeln, Raster, Laserpointer, Kritzeln löscht, Kreis wählt aus, Vergrößerungsfenster | – |
| Einfügen | PDF, Word, Excel, PowerPoint, Bilder, Dateien, Tabellen, Schaubilder, Ton, Video, Webseite, Elemente, Vorlagen, Termine aus Kalenderdateien | direkter Zugriff auf Outlook, Loop |
| Ordnen | Gruppen, Unterseiten, Ziehen, Favoriten, Kategorien mit Übersicht, Suche auch in PDF und Bildern, Fassungen, Papierkorb, Kennwort | – |
| Lernen | Abdeckbänder, Lernkarten mit Wiederholung | – |
| Teilen | PDF, PNG, Word, HTML, Notizbuch-Datei, verschlüsselter Abgleich über einen Ordner | gemeinsames Schreiben in Echtzeit, Copilot |

Aus OneNote kommen auch Tabellen, Listen, Formeln, Kategorien, Verweise, Anhänge, Gruppen und Unterseiten. Gemessen an einem Notizbuch
mit 47 Seiten: 16.768 von 16.768 Handschriften und alle 14 Anhänge in fünf Minuten, aber nur 432 von 1.185 Bildern. Die übrigen hatte
OneNote noch nicht aus der Cloud geladen, der Importbericht nennt sie je Seite.
Tinte liegt immer über Text und Bildern. Handschrift und Ton sind bewusst einfach gehalten. Am Handy gibt es das Notizbuch nicht.
Nicht geprüft: Schreibgefühl und Tasten mit einem echten Stift, Formerkennung mit von Hand gezeichneten Strichen, Abgleich zwischen zwei
echten Rechnern (nur mit zwei Profilen), Formeln und Tabellen aus echten OneNote-Seiten (nur mit erzeugten), andere OneNote-Fassungen.
