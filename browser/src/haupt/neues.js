// Neuigkeiten: eine kleine Karte beim ersten Start nach einem Update. Denselben Text nimmt das Release auf GitHub (werkzeuge/neues.js).
import { neuer } from '../kern/gefahr.js';
// Je Punkt: Symbol, Titel, Text am Rechner, Text am Handy (null: gibt es dort nicht)
export const NEUES = {
  '1.3.13': [
    ['ordner', 'Notizbuch im Ordner', 'Rechtsklick auf ein Notizbuch oder einen Abschnitt, dann „In Ordner legen“: So liegt dein Fach direkt im passenden Bereich. Links von dort öffnen sich außerhalb.', null],
    ['heft', 'PDF-Blätter frei anordnen', 'Eingefügte Blätter verschiebst und vergrößerst du nach einem Klick, auch mehrere zugleich. Deine Schrift darauf geht mit.', 'Eingefügte Blätter verschiebst und vergrößerst du nach einem Tipp, auch mehrere zugleich. Deine Schrift darauf geht mit.'],
    ['runter', 'Dateien ins Notizbuch ziehen', 'PDFs und Bilder legst du einfach auf einer Seite ab, auch mehrere auf einmal.', null],
    ['raster', 'Einrasten mit Stift und Finger', 'Ecken greifst du leichter, und gezeichnete Formen rasten ein. Der Schalter dafür sitzt jetzt direkt an der ausgewählten Form.', 'Ecken greifst du leichter, und gezeichnete Formen rasten ein. Der Schalter dafür sitzt jetzt direkt an der ausgewählten Form.'],
    ['pinsel', 'Schärferer Export', 'Handschrift bleibt im PDF auch stark vergrößert glatt.', 'Handschrift bleibt im PDF auch stark vergrößert glatt.'],
    ['farbe', 'Schrift und Radierer', 'Die Schriftgröße änderst du jetzt auch in Tabellen, und aus Formen radierst du einzelne Stücke.', 'Die Schriftgröße änderst du jetzt auch in Tabellen, und aus Formen radierst du einzelne Stücke.'],
    ['schluessel', 'Passwörter per Klick', 'Ein vorgeschlagenes Passwort lässt sich wieder mit der Maus einsetzen.', null],
  ],
  '1.3.12': [
    ['heft', 'Notizbücher anordnen', 'Zieh ein Notizbuch in der Leiste an seinen Platz, oder nimm „Nach oben“ und „Nach unten“ in seinem Menü.', 'Im Menü eines Notizbuchs verschiebst du es mit „Nach oben“ und „Nach unten“.'],
    ['raster', 'Formen genauer anpassen', 'Kanten lassen sich einzeln ziehen und rasten auf Wunsch am Raster ein. Zum Vergrößern gibt es einen eigenen Griff, und flache Striche wachsen nicht mehr sprunghaft.', 'Kanten lassen sich einzeln ziehen und rasten auf Wunsch am Raster ein. Zum Vergrößern gibt es einen eigenen Griff, und flache Striche wachsen nicht mehr sprunghaft.'],
    ['pinsel', 'Stift und Leiste', 'Radierst du mit dem Stift oder nimmst sein Lasso, leuchtet das Werkzeug oben in der Leiste auf.', 'Radierst du mit dem Stift oder nimmst sein Lasso, leuchtet das Werkzeug oben in der Leiste auf.'],
    ['update', 'Abgleich im Blick', 'Unten in der Leiste des Notizbuchs steht, wann zuletzt abgeglichen wurde. Ein Tipp darauf gleicht sofort ab.', 'Unten in der Leiste des Notizbuchs steht, wann zuletzt abgeglichen wurde. Ein Tipp darauf gleicht sofort ab.'],
    ['runter', 'OneNote-Import macht weiter', 'Beendest du pr01ect mitten im Import, geht er beim nächsten Start von selbst weiter.', null],
    ['ton', 'Medienanzeige je Webseite aus', 'Rechtsklick auf die Anzeige in der Leiste, und die Webseite erscheint dort nicht mehr. Der Ton läuft weiter.', null],
  ],
  '1.3.11': [
    ['mond', 'Webseiten abdunkeln', 'Rechtsklick auf eine Seite, dann „Seite abdunkeln“. Unter „Aussehen“ stellst du es auch für alle Seiten ein, zum Beispiel nur abends.', 'Im Menü auf „Seite abdunkeln“ tippen. Unter „Aussehen“ stellst du es auch für alle Seiten ein, zum Beispiel nur abends.'],
    ['farbe', 'Farben selbst mischen', 'Die freie Farbauswahl passt jetzt zu pr01ect: Palette, Mischen, Farbwert und Pipette.', 'Die freie Farbauswahl passt jetzt zu pr01ect: Palette, Mischen und Farbwert.'],
    ['puzzle', 'Erweiterungen nach Namen suchen', 'Die Treffer aus dem Chrome Web Store fügst du direkt aus der Liste hinzu.', 'Die Treffer von Mozilla fügst du direkt aus der Liste hinzu.'],
    ['heft', 'Notizbuch', 'Eine Auswahl verschiebst du mit Stift oder Finger, und Abschnitte tragen die Farbe ihres Notizbuchs.', 'Eine Auswahl verschiebst du mit Stift oder Finger, und Abschnitte tragen die Farbe ihres Notizbuchs.'],
    ['runter', 'OneNote-Import mit Pause', 'Du kannst anhalten, fortsetzen und nebenher weiterarbeiten. Bilder, die OneNote noch nicht geladen hatte, holst du später nach.', null],
    ['raster', 'Easel', 'Zwei Finger zoomen und schieben, egal welches Werkzeug gewählt ist.', 'Zwei Finger zoomen und schieben, egal welches Werkzeug gewählt ist.'],
  ],
  '1.3.10': [
    ['heft', 'Stift schreibt sauberer', 'Striche haben glatte Kanten, und in Schreibschrift verschwinden keine Wörter mehr. Beim Schreiben zeigt ein kleiner Punkt, wo der Stift ist.', 'Striche haben glatte Kanten, und in Schreibschrift verschwinden keine Wörter mehr.'],
    ['farbe', 'Notizbücher in Farbe', 'Die Farbe füllt jetzt das ganze Feld. Unter „Farbe“ wählst du auch eine eigene.', 'Die Farbe füllt jetzt das ganze Feld. Unter „Farbe“ wählst du auch eine eigene.'],
    ['schluessel', 'Passwörter besser geschützt', 'Kopierte Passwörter bleiben aus dem Verlauf von Windows und verschwinden nach 30 Sekunden. Ein verlorenes Handy sperrst du unter „Geräte“ ganz aus.', 'Logins gelten auf Adressen wie github.io nur noch für die eine Seite, zu der sie gehören.'],
    ['runter', 'Aus Moodle nach Modul', 'Neue Dateien aus deinen Kursen stehen jetzt übersichtlich nach Modul sortiert.', null],
    ['wolke', 'Gleich mit Google starten', 'Beim ersten Öffnen meldest du dich mit Google an und hast sofort deine Daten.', null],
    ['leiste', 'Menü über deiner Seite', null, 'Hinter Menü und Tabs bleibt jetzt auch eine eigene Seite wie Notizbuch oder Einstellungen zu sehen.'],
  ],
  '1.3.9': [
    ['heft', 'Moodle ins Notizbuch', 'Öffne einen Kurs und klick auf das Heft im Adressfeld. Vorlesungen und Übungen kommen als Seiten in dein Modul, neue Dateien danach von selbst.', null],
    ['wolke', 'Anmelden bei Gmail und Google', 'Google lehnt die Anmeldung auf seinen Webseiten nicht mehr ab.', null],
    ['raster', 'Kacheln je Bereich', 'Rechtsklick auf eine Kachel: Du zeigst sie in allen Bereichen oder nur in diesem.', null],
    ['ordner', 'Tabs und Ordner ruhiger', 'Ordner benennst du nur noch per Rechtsklick oder F2 um. Angeheftete Tabs lässt du irgendwo unter „Heute“ los.', null],
    ['leiste', 'Lesezeichenleiste schnell weg', 'Strg+Umschalt+L blendet sie ein und aus.', null],
    ['leiste', 'Nach unten wischen schließt', null, 'Suche, Dialoge, Menüs und Vorschau schließt du jetzt mit einem Wisch nach unten.'],
    ['geraete', 'Spitzname statt E-Mail-Adresse', 'Unter „Geräte“ gibst du deinem Google-Konto einen Spitznamen.', 'Unter „Geräte“ gibst du deinem Google-Konto einen Spitznamen.'],
  ],
  '1.3.7': [
    ['wolke', 'Mit Google anmelden', 'Lesezeichen, Passwörter, Bereiche, Notizbuch und Einstellungen sind auf jedem Gerät gleich. Alles liegt verschlüsselt in deinem Google Drive. Du richtest es unter „Geräte“ ein.', 'Lesezeichen, Passwörter, Bereiche, Notizbuch und Einstellungen sind auf jedem Gerät gleich. Alles liegt verschlüsselt in deinem Google Drive. Du richtest es unter „Geräte“ ein.'],
    ['heft', 'Notizbuch', 'Ein Klick öffnet es groß im Fenster. Elemente löschst du jetzt auch mit der Hand, und Seitengrößen wie A4 zeigen ein echtes Blatt.', 'Das Notizbuch gibt es jetzt auch am Handy: zeichnen, tippen und PDF beschriften. Mit dem Rechner gleicht es sich ab.'],
    ['haken', 'Aufgaben auf einen Blick', 'Alle offenen Aufgaben aus deinen Notizen stehen auf einer Seite.', 'Alle offenen Aufgaben aus deinen Notizen stehen auf einer Seite.'],
    ['schluessel', 'Passwörter schneller öffnen', 'Statt des Hauptpassworts reichen eine PIN oder Windows Hello.', 'Statt des Hauptpassworts reichen eine PIN oder dein Fingerabdruck.'],
    ['ordner', 'Lesezeichen je Bereich', 'Ordner der Lesezeichenleiste gehören auf Wunsch nur zu einem Bereich. Rechtsklick auf den Ordner.', null],
    ['pip', 'Vorschau für jeden Link', 'Umschalt+Klick oder Rechtsklick zeigt einen Link als schwebende Karte. Das klappt jetzt auf viel mehr Webseiten.', null],
    ['update', 'Updates melden sich', 'pr01ect sucht jetzt stündlich nach neuen Versionen. Ist eine bereit, steht unten in der Leiste ein Knopf.', 'pr01ect sucht jetzt öfter nach neuen Versionen.'],
    ['leiste', 'Aufgeräumte Leiste', 'Unten stehen die Bereiche in einer eigenen Zeile, und Kacheln zeigen das Logo der Webseite.', null],
  ],
  '1.3.6': [
    ['farbe', 'Ruhigere Oberfläche', 'Flächen sind jetzt neutral, Knöpfe und neue Symbole tragen die Farbe des Bereichs. Den Farbverlauf schaltest du unter „Farbwelt …“ je Bereich wieder ein.', 'Flächen sind jetzt neutral, Knöpfe und neue Symbole tragen die Farbe des Bereichs. Den Farbverlauf schaltest du unter „Farbwelt …“ je Bereich wieder ein.'],
    ['zahnrad', 'Einstellungen nach Themen', 'Links stehen die Themen, die Suche geht durch alle.', 'Knappere Texte, und die Suche geht durch alles.'],
    ['wolke', 'Abgleich von überall', 'Über deine Nextcloud oder einen anderen WebDAV-Speicher, verschlüsselt. Du richtest ihn unter „Geräte“ ein.', 'Über deine Nextcloud oder einen anderen WebDAV-Speicher, verschlüsselt. Du richtest ihn unter „Geräte“ ein.'],
    ['tempo', 'Video-Tempo', 'Videos laufen schneller oder langsamer, gemerkt je Webseite. Tipp „Tempo“ in die Befehlsleiste.', 'Videos laufen schneller oder langsamer, gemerkt je Webseite. Du findest es im Menü, wenn ein Video läuft.'],
    ['tabelle', 'Tabellen und Lautstärke', 'Übernimm Tabellen aus Webseiten nach Excel oder ins Notizbuch, und stell einzelne Tabs leiser.', null],
    ['bereich', 'Bereiche wechseln ohne Ruckeln', null, 'Beim Wischen läuft der nächste Bereich mit dem Finger mit.'],
  ],
  '1.3.5': [
    ['heft', 'Notizbuch neben der Seite', 'Schreib mit Stift oder Tastatur mit und übernimm PDF und OneNote. Strg+Umschalt+M öffnet es.', null],
    ['raster', 'Favoriten als Kacheln', 'Zieh einen Tab ganz nach oben, dann bleibt er dort als Kachel.', 'Halte einen Tab gedrückt und zieh ihn nach oben, dann bleibt er dort als Kachel.'],
    ['farbe', 'Deine Farbe auch im Dunkeln', 'Einstellungen, Dialoge und Suche tragen jetzt die Farbe des Bereichs.', 'Einstellungen, Dialoge und Suche tragen jetzt die Farbe des Bereichs.'],
    ['ordner', 'Umzug ohne Suchen', 'Lesezeichen aus einem anderen Browser stehen samt Ordnern in der Leiste, angeheftete Tabs aus Firefox werden Kacheln.', null],
  ],
};
export const NEUES_BEFEHLE = [['neues', 'Was ist neu', 0, 0, 'version update neuigkeiten release notes changelog']];
export const punkte = (version, handy) => (NEUES[version] ?? []).map(([symbol, titel, rechner, tel]) => ({ symbol, titel, text: handy ? tel : rechner })).filter(p => p.text);
// Juengste Neuigkeiten bis zu dieser Version. Sicherheitsupdates erscheinen von selbst und ohne eigenen Text, dann gilt der letzte davor.
export const juengste = (version, handy) => Object.keys(NEUES).filter(v => !neuer(v, version) && punkte(v, handy).length).sort((a, b) => neuer(a, b) ? -1 : 1)[0];
export function neuesEin(L, version, handy = process.platform === 'android') {
  const v = juengste(version, handy), zeige = f => { if (v) f.oeffne('neues', { version: v, punkte: punkte(v, handy) }); }, merke = () => L.speicher.schreib('version', version);
  L.a.neues = zeige;
  // Beim Start entschieden: Nur wer pr01ect schon benutzt und jetzt eine neuere Version hat, sieht die Karte. Offene Eingaben gehen vor, dann kommt sie beim naechsten Start.
  L.neuesPruefen = (warte = 1200) => {
    const alt = L.speicher.lies('version'); if (alt === version || L.wache?.vorsichtig) return false; if (!L.einst.eingerichtet || !v || (alt && !neuer(v, alt))) { merke(); return false; }
    let mal = 0; const los = () => { const f = L.fenster.find(f => f.art === 'haupt' && !f.ktx.privat); if (L.ende) return; if (f && !f.modus) { zeige(f); merke(); } else if (++mal < 6) setTimeout(los, warte).unref?.(); }; setTimeout(los, warte).unref?.(); return true;
  };
}
