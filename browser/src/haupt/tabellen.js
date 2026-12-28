// Tabelle einer Webseite nach Excel oder ins Notizbuch uebernehmen
import { app, clipboard, shell } from 'electron'; import fs from 'node:fs'; import path from 'node:path'; import { alsDing, alsHtml, alsText, alsXlsx } from '../kern/tabelle.js'; import { tabelleHolen } from './skripte.js';
export const TABELLEN_BEFEHLE = [['tabelle', 'Tabelle übernehmen (Excel, Notizbuch)', 0, 0, 'excel kopieren xlsx csv calc']];
export function tabellenEin(L) {
  const wege = (f, l, d) => [
    { label: 'Für Excel kopieren', click: () => { clipboard.write({ text: alsText(d), html: alsHtml(d) }); f.meldung(`Tabelle kopiert: ${d.z.length} Zeilen, ${d.z[0].length} Spalten`); } }, { label: 'Als Excel-Datei öffnen', click: () => oeffne(f, d) },
    !l.ktx.privat && L.notizTabelle && { label: 'Ins Notizbuch', click: () => L.notizTabelle(f, alsDing(d), { titel: d.seite, url: l.url }) }].filter(Boolean);
  const oeffne = async (f, d) => {
    const n = (d.titel || d.seite || L.T('Tabelle')).replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).replace(/[. ]+$/, '') || 'Tabelle', o = app.getPath('downloads'); let p = path.join(o, n + '.xlsx'); for (let i = 2; fs.existsSync(p); i++) p = path.join(o, `${n} (${i}).xlsx`);
    try { fs.writeFileSync(p, alsXlsx(d), { flag: 'wx' }); } catch (e) { console.error('Tabelle:', e.message); return f.meldung('Die Datei ließ sich nicht anlegen.'); } if (await shell.openPath(p)) { shell.showItemInFolder(p); f.meldung('Für diese Datei ist kein Programm da. Sie liegt bei deinen Downloads.'); } else f.meldung('Liegt bei deinen Downloads.');
  };
  const hole = async (l, wo) => { const d = await L.ansichten.skript(l.id, tabelleHolen(wo)); return d && Array.isArray(d.z) && d.z[0]?.length ? d : d === 'keine' ? d : null; };
  L.tabelleBei = (l, x, y) => { const z = L.ansichten.wc(l.id)?.getZoomFactor() ?? 1; return l.intern ? null : hole(l, { x: x / z, y: y / z }).then(d => d === 'keine' ? null : d); };
  L.tabellenMenue = (f, l, d) => d && { label: 'Tabelle', submenu: wege(f, l, d) };
  // Eine einzige Tabelle nimmt der Befehl sofort, sonst zeigt man auf die richtige
  L.a.tabelle = async f => { const l = L.ansichten.lauf(f.vorn); if (!/^https?:/.test(l?.url ?? '')) return f.meldung('Das geht nur auf einer Webseite.'); f.fokus(); const wahl = hole(l, null), t = setTimeout(() => f.meldung('Klicke auf die Tabelle. Esc bricht ab.'), 250), d = await wahl; clearTimeout(t); if (d === 'keine') return f.meldung('Auf dieser Seite ist keine Tabelle.'); if (d) f.menue(wege(f, l, d)); };
}
