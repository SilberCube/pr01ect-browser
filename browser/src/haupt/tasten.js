// Tastenkuerzel. "fest": wirkt immer, auch wenn eine Seite die Taste will. "weich": die Seite hat Vorrang
// (Strg+B macht in einem Texteditor weiterhin fett). Kein Strg+Alt: das ist auf deutschen Tastaturen AltGr.
import { Menu } from 'electron';
export const TASTEN = [
  ['Strg+T', 'neu', 'Neuer Tab / Befehlsleiste', 1], ['Strg+L', 'adresse', 'Adresse bearbeiten', 1], ['F6', 'adresse', '', 1], ['Alt+D', 'adresse', '', 1], ['Strg+W', 'schliessen', 'Tab schließen', 1], ['Strg+Umschalt+T', 'wiederherstellen', 'Geschlossenen Tab zurückholen', 1],
  ['Strg+Tab', 'zuletzt', 'Zwischen Tabs wechseln (zuletzt benutzt)', 1], ['Strg+Umschalt+Tab', 'zuletzt', '', 1, -1], ['Strg+PageDown', 'naechster', 'Nächster Tab', 1, 1], ['Strg+PageUp', 'naechster', 'Voriger Tab', 1, -1],
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap(i => [['Strg+' + i, 'tabNr', i === 1 ? 'Tab 1 bis 8, 9 = letzter' : '', 1, i], ['Alt+' + i, 'bereichNr', i === 1 ? 'Bereich 1 bis 9' : '', 1, i]]),
  ['Strg+N', 'fensterNeu', 'Neues Fenster', 1], ['Strg+Umschalt+P', 'privat', 'Privates Fenster', 1], ['Strg+Umschalt+N', 'miniNeu', 'Mini-Fenster', 1], ['F11', 'ganzerSchirm', 'Vollbild', 1], ['F12', 'werkzeuge', 'Entwicklerwerkzeuge', 1], ['Strg+Umschalt+I', 'werkzeuge', '', 1],
  ['Strg+R', 'neuLaden', 'Neu laden', 1], ['F5', 'neuLaden', '', 1], ['Strg+Umschalt+R', 'hartNeu', 'Neu laden ohne Zwischenspeicher', 1], ['Strg+F5', 'hartNeu', '', 1], ['Alt+Left', 'zurueck', 'Zurück', 1], ['Alt+Right', 'vor', 'Vor', 1],
  ['Strg++', 'zoom', 'Größer', 1, 1], ['Strg+=', 'zoom', '', 1, 1], ['Strg+-', 'zoom', 'Kleiner', 1, -1], ['Strg+0', 'zoom', 'Normale Größe', 1, 0],
  ['Strg+B', 'seitenleiste', 'Seitenleiste ein oder aus', 0], ['Strg+F', 'suche', 'In der Seite suchen', 0], ['Strg+G', 'weiter', 'Weitersuchen', 0], ['F3', 'weiter', '', 0], ['Strg+D', 'merken', 'Lesezeichen setzen', 0], ['Strg+H', 'verlauf', 'Verlauf', 0], ['Strg+J', 'downloads', 'Downloads', 0], ['Strg+Umschalt+O', 'lesezeichen', 'Lesezeichen verwalten', 0], ['Strg+Umschalt+F', 'logbuch', 'Im Logbuch suchen', 0],
  ['Strg+P', 'drucken', 'Drucken', 0], ['Strg+S', 'speichern', 'Seite speichern', 0], ['Strg+U', 'quelltext', 'Quelltext', 0], ['Strg+M', 'stumm', 'Tab stummschalten', 0], ['Strg+Umschalt+S', 'foto', 'Bildschirmfoto', 0], ['F9', 'leser', 'Leseansicht', 0], ['Strg+Umschalt+E', 'teilen', 'Ansicht teilen', 0], ['Strg+Umschalt+M', 'notizDaneben', 'Notizbuch neben der Seite', 1], ['Strg+Umschalt+C', 'kopiereUrl', 'Adresse kopieren', 0], ['Strg+Umschalt+L', 'zeile', 'Lesezeichenleiste ein oder aus', 0], ['Strg+Umschalt+B', 'boost', 'Seite anpassen (Boost)', 0], ['Strg+Umschalt+K', 'tastenklick', 'Klicken ohne Maus', 0], ['Strg+Umschalt+H', 'markiere', 'Text markieren', 0], ['Strg+Umschalt+Q', 'zitiere', 'Quelle kopieren', 0], ['Strg+Umschalt+V', 'bildImBild', 'Bild im Bild', 0], ['Strg+,', 'einstellungen', 'Einstellungen', 0], ['Strg+Umschalt+Delete', 'daten', 'Daten löschen', 0],
];
const norm = k => k.length === 1 ? k.toLowerCase() : k.replace('Arrow', ''), teile = t => t.endsWith('++') ? [...t.slice(0, -2).split('+'), '+'] : t.split('+'), kenn = p => [p.includes('Strg'), p.includes('Umschalt'), p.includes('Alt'), norm(p.at(-1))].join();
export const TASTE_OK = t => /^(?!.*Strg\+(Umschalt\+)?Alt)((Strg|Alt)\+(Umschalt\+)?([A-Z0-9,.+\-]|F\d\d?|Left|Right|Up|Down|PageUp|PageDown|Home|End|Delete|Insert|Space|Tab)|(Umschalt\+)?F([1-9]|1[0-2]))$/.test(t);
// Eigene Kuerzel: { aktion: 'Strg+K' }, '' = abgeschaltet. Belegt jemand eine vorhandene Taste neu, gewinnt die eigene Wahl.
export let AKTUELL = TASTEN; let FEST = new Map();
export function setzeTasten(eigene = {}, befehle = []) {
  const neu = Object.entries(eigene).filter(([, t]) => TASTE_OK(t)), weg = new Set(neu.map(([, t]) => kenn(teile(t)))), titel = a => TASTEN.find(t => t[1] === a && t[2])?.[2] ?? befehle.find(b => b[0] === a)?.[1] ?? a;
  AKTUELL = [...TASTEN.filter(t => !(t[4] === undefined && Object.hasOwn(eigene, t[1])) && !weg.has(kenn(teile(t[0])))), ...neu.map(([a, t]) => [t, a, titel(a), 1])];
  FEST = new Map(AKTUELL.filter(t => t[3]).map(t => [kenn(teile(t[0])), t]));
} setzeTasten();
// Gedrueckte Taste als Text, fuer das Aufnehmen neuer Kuerzel
export const alsText = e => { let k = /^Digit\d$/.test(e.code) ? e.code.at(-1) : norm(e.key); if (k === ' ') k = 'Space'; if (/^(control|shift|alt|meta|altgraph)$/i.test(k)) return null; if (/^(Backspace|Delete)$/.test(k) && !e.control && !e.alt && !e.shift) return ''; return [e.control && 'Strg', e.alt && 'Alt', e.shift && 'Umschalt', k.length === 1 ? k.toUpperCase() : k].filter(Boolean).join('+'); };
// Das Notizbuch braucht diese Tasten selbst: Kategorien, Vergroessern, neue Seite, Vorfuehren, vor und zurueck
export const NOTIZ_TASTE = e => !e.meta && (e.control && !e.alt && !e.shift ? /^[0-9+\-=nk]$/i.test(e.key) : e.alt && !e.control && !e.shift ? /^Arrow(Left|Right)$/.test(e.key) : !e.shift && !e.alt && !e.control && /^F(5|11)$/.test(e.key));
export function pruefeTaste(e) {
  if (e.type !== 'keyDown' || (e.control && e.alt)) return null; const strg = e.control || (process.platform === 'darwin' && e.meta), z = /^Digit\d$|^Numpad\d$/.test(e.code) && (strg || e.alt) ? e.code.at(-1) : e.key === ' ' ? 'Space' : norm(e.key);
  return FEST.get([strg, e.shift, e.alt, z].join()) ?? (z === '+' ? FEST.get([strg, false, e.alt, z].join()) : null) ?? null;
}
export function weichesMenue(aktion) {
  const zu = t => t.replace('Strg', 'CommandOrControl').replace('Umschalt', 'Shift');
  Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'pr01ect', submenu: AKTUELL.filter(t => !t[3]).map(t => ({ label: t[2] || t[1], accelerator: zu(t[0]), click: (_, w) => aktion(w, t[1], t[4]) })) }, { role: 'editMenu', label: 'Bearbeiten' }]));
}
