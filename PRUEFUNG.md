# Unabhängige Prüfung

Ein eigener Prüfagent bekam nur das Programm und die Liste der Versprechen, nicht den Projektstand, die Tests oder die Geschichte.
Er bediente pr01ect überwiegend mit echten Maus- und Tasteneingaben (Linux, ohne Fenstermanager). Sein Urteil über Version 0.1.0:
gehalten waren Bereiche, geteilte Ansicht, Boosts, 100 Tabs und SIGKILL; teilweise gehalten Grundfunktionen, Befehlsleiste, Aufräumen,
Blocker, Lesen/Import und Sicherheit; **nicht gehalten** Mini-Fenster und privates Fenster.

Alle Befunde der Stufen kritisch und mittel sind in 0.2.0 bearbeitet. Die Korrekturen hat danach **kein zweiter unabhängiger Prüfer** angesehen;
nachgewiesen sind sie durch eigene Tests.

| Befund | Behoben durch | Nachweis |
|---|---|---|
| K1 Adresszeile fälschbar | Zeigt immer die Adresse statt des Titels, Ende des Hosts bleibt sichtbar, unsichtbare Zeichen bleiben kodiert | `e2e-pruefung` K1 |
| K2 Tastatur tot nach Fehlerseite | Fokus geht an die Oberfläche, wenn die Seite verschwindet | K2 |
| K3 Falscher Tab bei zwei Fenstern | Jedes Fenster merkt sich seinen eigenen Tab | K3 |
| K4 Privat schreibt auf die Platte | Zoom, Boost und Ausnahmen nur im Speicher, keine privaten Lesezeichen | K4 |
| K5 Eingaben gehen verloren | Echte Eingaben werden mitgeschrieben, auch vor dem Archivieren geprüft | K5 |
| K6 Drittanbieter-Cookies per JavaScript | Chromiums eigene Sperre eingeschaltet | K6 |
| K7 Chrome-Import scheitert | Zeitstempel richtig gelesen, gesperrter Verlauf verhindert Lesezeichen nicht mehr | `kern` Import |
| M1 Zurück braucht zwei Klicks | behoben | M1 |
| M2 Vollbild verdeckt Befehlsleiste, kein Hinweis | behoben, Hinweis mit Absender | M2 |
| M3 Anmeldedialog geht verloren | wird sauber abgebrochen, Hintergrundtabs fragen beim Ansehen | M3 |
| M4 Mini-Fenster: Vorschläge wirkungslos | wechseln im Hauptfenster | M4 |
| M5 Mini-Fenster fragt nicht nach | fragt, ebenso Hauptfenster und Beenden | M5 |
| M6 Benachrichtigungen „denied“ | „default“ vor der ersten Frage; Erlauben gilt bis zum Beenden | M6 (nur erste Frage) |
| M7 Löschen unvollständig | Text, Zurück-Listen und Symbole werden überschrieben | M7 |
| M8 Langer Dateiname hängt | gekürzt, Windows-Namen wie CON entschärft | M8 |
| M9 Tab-Titel und Enter sucht im Netz | voller Titel steht vorn | M9 |
| M10 Pop-up-Flut | ein Klick, ein Fenster | M10 |
| M11 `confirm()` über fremdem Tab | wartet auf seinen Tab, nennt den Absender | `werkzeuge/dialog.js` |
| M12 Zertifikatsausnahme unsichtbar | „Nicht vertrauenswürdig“ in Adresszeile und Schutz-Tafel | nur Code, kein Test |

Kleine Befunde, behoben: Download-Flut ohne Klick, halbe Downloads heißen `.teil`, Bezeichnung „Abgebrochen“, leerer Tab nach Download-Link,
„Vor“ nach Neustart, Text der Fehlerseite, Logbuch lässt Seiten mit `no-store` aus, Benutzernamen in Adressen, Ordner gelöschter Bereiche,
mehr gefährliche Endungen, Anzeige bei vier geteilten Seiten, schmale Fenster, eingeblendete Seitenleiste.

Bewusst offen:
- Verlauf und Logbuch speichern Adressen samt Parametern wie `?token=`, wie andere Browser auch.
- Die Ausnahme „Schutz auf dieser Seite aus“ erlaubt keine Drittanbieter-Cookies mehr; das geht nur für alle Seiten in den Einstellungen.
- Bei Mausposition 1 bis 3 px vom Rand klappt die Seitenleiste nicht auf (dort sitzt der Fenstergriff).

Nicht geprüft: Drucken auf Papier, Kamera und Mikrofon, Bildschirm teilen, Vorlesen, echte Anmeldungen (Google, Bank), Import aus echten Chrome-Profilen, mehrere Monitore, echter Bildschirmleser.

## Später gefunden, durch eigene Prüfungen auf Windows (0.9.x)

| Fund | Behoben durch | Nachweis |
|---|---|---|
| Browser blieb nach dem Schließen unsichtbar als Prozess hängen, etwa nach der Microsoft-Anmeldeseite. Ursache: Chromium wartet beim Abbau endlos auf eine Hintergrundaufgabe | Alles wird gesichert, dann endet der Prozess hart | `werkzeuge/beenden.js`: 22 von 22 Fällen unter 1,5 s, Gegenprobe ohne Korrektur hängt |
| Firefox-Passwörter mit Hauptpasswort ließen sich aus neuen Versionen nicht übernehmen | SHA-384 für das neue Format | `werkzeuge/umzug.js` mit echtem Firefox 162 (Windows) und 153 (Linux) |
| Große Erweiterungen verhinderten das Laden der ersten Seiten | Seiten warten höchstens 6 s auf sie | `e2e-geraete` |
| Manche Adressen gibt es nur mit `www.` | zweiter Versuch mit `www.` | `e2e-pruefung` |
| Beschriftungen für Bildschirmleser fehlten oder verdeckten die Adresse | behoben | `e2e-zugang` (axe-core) |

Ein Absturz des ganzen Browsers aus einem frühen Vergleichslauf trat danach in rund 86.000 geöffneten Tabs nicht wieder auf. Vermutlich kam er vom Prüfaufbau, bewiesen ist das nicht.
