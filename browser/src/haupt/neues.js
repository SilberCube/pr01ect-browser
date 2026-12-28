// Neuigkeiten: eine kleine Karte beim ersten Start nach einem Update. Denselben Text nimmt das Release auf GitHub (werkzeuge/neues.js).
import { neuer } from '../kern/gefahr.js';
// Je Punkt: Symbol, Titel, Text am Rechner, Text am Handy (null: gibt es dort nicht)
export const NEUES = {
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
