// Jedes Tastenkuerzel: Die Taste loest genau ihre Aktion aus, und die Aktion tut in der echten App, was sie verspricht.
import { test, before, after } from 'node:test'; import assert from 'node:assert/strict'; import { starte, server, bis, pause } from '../werkzeuge/start.js';
let g, s, tasten; const A = '<p id=p>Apfel Birne Apfel</p><a href="/zwei">zwei</a>' + '<p>Dies ist ein langer Absatz über Getriebe und Zahnräder, der genug Text für die Leseansicht enthält und nicht zu kurz ist.</p>'.repeat(8);
// Schickt ein Kuerzel wie "Strg+Umschalt+T" an die Seite, die Leiste oder das Overlay
const druecke = async (t, ziel = 'tab') => { const p = t.endsWith('++') ? [...t.slice(0, -2).split('+'), 'Plus'] : t.split('+'), k = p.at(-1), m = p.slice(0, -1).map(x => ({ Strg: 'control', Umschalt: 'shift', Alt: 'alt' })[x]); await g.taste(k.length === 1 ? k.toLowerCase() : k, m, ziel); };
const L = (f, a) => g.L(f, a), modus = a => bis(() => L(`L => L.letztes.modus?.art === '${a}'`), 'offen: ' + a), zu = () => L('L => L.letztes.schliesseOverlay()'), url = () => L('L => L.haupt.modell.tab(L.letztes.aktiv)?.url'), meldet = t => bis(() => g.ui.evaluate(t => document.body.innerText.includes(t), t), 'Meldung ' + t);
// Weiche Kuerzel laufen ueber das Menue: dort genau den Eintrag mit dieser Taste ausloesen
const menue = t => L(`(L, t, e) => { const i = e.Menu.getApplicationMenu().items[0].submenu.items.find(i => i.accelerator === t.replace('Strg', 'CommandOrControl').replace('Umschalt', 'Shift')); if (!i) throw Error('kein Eintrag fuer ' + t); i.click(undefined, L.letztes.win); }`, t);
const seite = async (h = 'a', w = '/') => { const id = await g.oeffne(s.url(h, w)); await L('(L, i) => { L.letztes.aktiviere(i); }', id); return id; };
before(async () => {
  s = await server({ '/': `<title>Start</title><article>${A}</article>`, '/zwei': '<title>Zwei</title><p>zwei', '/video': '<title>Video</title><p>ohne Video' }); g = await starte();
  await L(`(L, a, e) => { L.setze('eingerichtet', true); globalThis.ab = []; globalThis.dialoge = 0; e.clipboard.writeText = t => { ab.push(t); }; e.clipboard.writeImage = () => { ab.push('BILD'); }; e.clipboard.write = async d => { ab.push(d.text ?? 'DATEN'); }; e.dialog.showSaveDialog = async () => { dialoge++; return { canceled: true }; }; }`);
  tasten = await L("async L => L.s.einst().tasten.map(t => t[0])"); assert.ok(tasten.length > 40, 'Liste in den Einstellungen');
});
after(async () => { await g?.zu(); s?.zu(); });

test('Feste Kuerzel: Jede Taste erreicht aus der Seite und aus der Leiste ihre Aktion', async () => {
  await seite(); const fest = [['Strg+T', 'neu'], ['Strg+L', 'adresse'], ['F6', 'adresse'], ['Alt+D', 'adresse'], ['Strg+W', 'schliessen'], ['Strg+Umschalt+T', 'wiederherstellen'], ['Strg+Tab', 'zuletzt'], ['Strg+Umschalt+Tab', 'zuletzt', -1], ['Strg+PageDown', 'naechster', 1], ['Strg+PageUp', 'naechster', -1],
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap(i => [['Strg+' + i, 'tabNr', i], ['Alt+' + i, 'bereichNr', i]]), ['Strg+N', 'fensterNeu'], ['Strg+Umschalt+P', 'privat'], ['Strg+Umschalt+N', 'miniNeu'], ['F11', 'ganzerSchirm'], ['F12', 'werkzeuge'], ['Strg+Umschalt+I', 'werkzeuge'], ['Strg+R', 'neuLaden'], ['F5', 'neuLaden'], ['Strg+Umschalt+R', 'hartNeu'], ['Strg+F5', 'hartNeu'],
    ['Alt+Left', 'zurueck'], ['Alt+Right', 'vor'], ['Strg++', 'zoom', 1], ['Strg+=', 'zoom', 1], ['Strg+-', 'zoom', -1], ['Strg+0', 'zoom', 0]];
  await L("(L, l) => { globalThis.echt = {}; globalThis.rief = []; for (const n of l) { echt[n] = Object.getOwnPropertyDescriptor(L.a, n); L.a[n] = (f, x) => { rief.push([n, x ?? null]); }; } }", [...new Set(fest.map(x => x[1]))]); const falsch = [];
  try { for (const ziel of ['tab', 'ui']) for (const [t, a, x = null] of fest) { await L('() => { rief.length = 0; }'); await druecke(t, ziel); const r = await L('() => rief'); if (JSON.stringify(r) !== JSON.stringify([[a, x]])) falsch.push([ziel, t, r]); } } finally { await L('L => { for (const [n, d] of Object.entries(echt)) Object.defineProperty(L.a, n, d); }'); }
  assert.deepEqual(falsch, []);
});
test('Weiche Kuerzel: Jeder Menueeintrag ruft seine Aktion', async () => {
  const l = await L("(L, a, e) => e.Menu.getApplicationMenu().items[0].submenu.items.map(i => [i.accelerator, i.label])"); assert.equal(l.length, 25); assert.equal(new Set(l.map(x => x[0])).size, 25, 'nichts doppelt');
});
test('Tabs: wechseln, Nummern, zuletzt benutzt, schliessen, zurueckholen', async () => {
  const a = await seite('a'), b = await seite('b'), c = await seite('c'), r = await L('L => L.a.reihe(L.letztes)'), ist = (id, was) => bis(() => L('(L, i) => L.letztes.aktiv === i', id), was);
  await druecke('Strg+1'); await ist(r[0], 'Strg+1'); await druecke('Strg+9'); await ist(r.at(-1), 'Strg+9'); await druecke('Strg+PageDown'); await ist(r[0], 'Strg+Bild ab'); await druecke('Strg+PageUp'); await ist(r.at(-1), 'Strg+Bild auf');
  await L('(L, l) => { for (const i of l) { L.letztes.aktiviere(i); L.verlaufTabs?.(i); } }', [a, b, c]); await druecke('Strg+Tab'); assert.notEqual(await g.aktiv(), c, 'Strg+Tab wechselt'); await L('L => { L.blaettert = null; }');
  await L('(L, i) => { L.letztes.aktiviere(i); }', b); const u = await url(); await druecke('Strg+W'); await bis(() => L('(L, i) => !L.haupt.modell.tab(i)', b), 'zu'); await druecke('Strg+Umschalt+T', 'ui'); await bis(async () => await url() === u, 'zurueck');
});
test('Bereiche, Seitenleiste, Adresse, Zurueck und Vor, Neu laden, Zoom', async () => {
  const eins = await L('L => L.letztes.bereich'), zwei = await L("L => { const n = L.haupt.modell.bereichNeu({ name: 'Zweiter' }); L.sende(); return n.id; }"); await druecke('Alt+2', 'ui'); await bis(() => L('(L, i) => L.letztes.bereich === i', zwei), 'Alt+2'); await druecke('Alt+1', 'ui'); await bis(() => L('(L, i) => L.letztes.bereich === i', eins), 'Alt+1');
  const id = await seite('a'); for (const t of ['Strg+L', 'F6', 'Alt+D']) { await druecke(t); await modus('leiste'); await bis(() => g.ov("!!document.activeElement.value?.includes('a.localhost')"), t); await zu(); await pause(200); }
  await g.js(id, "location.href = '/zwei'"); await bis(async () => (await url()).endsWith('/zwei'), 'zwei'); await g.fertig(id); await druecke('Alt+Left'); await bis(async () => (await url()).endsWith('/'), 'Alt+Links'); await g.fertig(id); await druecke('Alt+Right'); await bis(async () => (await url()).endsWith('/zwei'), 'Alt+Rechts'); await g.fertig(id);
  for (const t of ['Strg+R', 'F5', 'Strg+Umschalt+R', 'Strg+F5']) { await g.js(id, 'window.alt = 1'); await druecke(t); await bis(async () => await g.js(id, 'typeof window.alt') === 'undefined', t); await g.fertig(id); }
  const z = () => L('(L, i) => L.ansichten.wc(i).getZoomLevel()', id); await druecke('Strg++'); assert.equal(await z(), .5); await druecke('Strg+='); assert.equal(await z(), 1); await druecke('Strg+-'); assert.equal(await z(), .5); await druecke('Strg+0'); assert.equal(await z(), 0);
  await menue('Strg+B'); await bis(() => L('L => L.letztes.zu'), 'Leiste zu'); await menue('Strg+B'); await bis(() => L('L => !L.letztes.zu'), 'Leiste auf'); await menue('Strg+Umschalt+L'); await bis(() => L('L => L.einst.zeile'), 'Lesezeichenleiste da'); await menue('Strg+Umschalt+L'); await bis(() => L('L => !L.einst.zeile'), 'Lesezeichenleiste weg');
});
test('Seite: suchen, merken, Quelltext, stumm, Leseansicht, Foto, Adresse, Markieren, Boost, Klicken, Speichern, Drucken', async () => {
  const id = await seite('a'); await menue('Strg+F'); await modus('suche'); await pause(150); await g.tippe('Apfel'); await bis(() => g.ov("document.body.innerText.includes('1 von 2')"), 'Treffer'); for (const [t, n] of [['Strg+G', 2], ['F3', 1]]) { await menue(t); await bis(() => g.ov(`document.body.innerText.includes('${n} von 2')`), t); } await zu();
  await menue('Strg+D'); await bis(() => L('(L, u) => L.speicher.gemerkt(u)', s.url('a')), 'gemerkt'); await menue('Strg+D'); await bis(() => L('(L, u) => !L.speicher.gemerkt(u)', s.url('a')), 'vergessen');
  await menue('Strg+M'); assert.equal(await L('(L, i) => L.ansichten.wc(i).isAudioMuted()', id), true); await menue('Strg+M'); assert.equal(await L('(L, i) => L.ansichten.wc(i).isAudioMuted()', id), false);
  await menue('Strg+Umschalt+C'); assert.equal(await L('() => ab.at(-1)'), s.url('a')); await menue('Strg+Umschalt+S'); await bis(() => L("() => ab.at(-1) === 'BILD'"), 'Foto'); await menue('Strg+Umschalt+V'); await meldet('kein Video');
  await menue('Strg+Umschalt+B'); await modus('boost'); await zu(); await menue('Strg+Umschalt+E'); await modus('leiste'); assert.equal(await L('L => L.letztes.modus.absicht ?? L.letztes.modus.d?.absicht'), 'teilen'); await zu(); await pause(200);
  await g.js(id, "getSelection().selectAllChildren(document.getElementById('p'))"); await menue('Strg+Umschalt+H'); await meldet('Markiert'); const n = await L('() => ab.length'); await menue('Strg+Umschalt+Q'); await bis(() => L('(L, n) => ab.length > n', n), 'Quelle');
  await menue('Strg+Umschalt+K'); await bis(() => L('(L, i) => !!L.ansichten.lauf(i).klickt', id), 'Buchstaben'); await g.taste('Escape', [], 'tab'); await bis(() => L('(L, i) => !L.ansichten.lauf(i).klickt', id), 'Buchstaben weg');
  await menue('Strg+S'); await bis(() => L('() => dialoge === 1'), 'Speichern'); await menue('F9'); await bis(() => L('(L, i) => !!L.ansichten.lauf(i).leser', id), 'Leseansicht'); await menue('F9'); await bis(() => L('(L, i) => !L.ansichten.lauf(i).leser', id), 'Leseansicht aus');
  await menue('Strg+U'); await bis(async () => (await url()).startsWith('view-source:'), 'Quelltext'); await L('(L, i) => { L.letztes.aktiviere(i); }', id); await menue('Strg+P'); await bis(async () => (await url()).startsWith('pr01ect://druck/'), 'Drucken');
});
test('Eigene Seiten: Verlauf, Logbuch, Downloads, Lesezeichen, Einstellungen, Daten loeschen', async () => {
  for (const [t, u] of [['Strg+H', 'verlauf/'], ['Strg+Umschalt+F', 'verlauf/?logbuch'], ['Strg+J', 'downloads/'], ['Strg+Umschalt+O', 'lesezeichen/'], ['Strg+,', 'einstellungen/'], ['Strg+Umschalt+Delete', 'einstellungen/#daten']]) { await seite('b'); await menue(t); await bis(async () => await url() === 'pr01ect://' + u, t); }
});
test('Fenster: Entwicklerwerkzeuge, Vollbild, neu, privat, mini', async () => {
  const id = await seite('a'), auf = () => L('(L, i) => L.ansichten.wc(i).isDevToolsOpened()', id); for (const t of ['F12', 'Strg+Umschalt+I']) { await druecke(t); await bis(auf, t + ' auf'); await L('(L, i) => { L.ansichten.wc(i).closeDevTools(); }', id); await bis(async () => !await auf(), t + ' zu'); }
  await druecke('F11'); await bis(() => L('L => L.fenster[0].win.isFullScreen()'), 'Vollbild'); await druecke('F11', 'ui'); await bis(() => L('L => !L.fenster[0].win.isFullScreen()'), 'Vollbild aus');
  const weg = () => L('L => { const h = L.fenster[0]; for (const f of L.fenster.slice(1)) f.win.close(); L.letztes = h; }'); for (const [t, w] of [['Strg+N', "f.art === 'haupt' && !f.ktx.privat"], ['Strg+Umschalt+P', 'f.ktx.privat'], ['Strg+Umschalt+N', "f.art === 'mini'"]]) { await L('L => { L.letztes = L.fenster[0]; }'); await druecke(t, 'ui'); await bis(() => L(`L => L.fenster.slice(1).some(f => ${w})`), t); await pause(400); await weg(); await bis(() => L('L => L.fenster.length === 1'), t + ' zu'); }
  assert.deepEqual(g.fehler, []);
});
