// Kleine Dinge des Alltags: Linkziel, Gruppen, Mehrfachauswahl, Tasten, Ergaenzung, Sichern, Seitendaten, Druckvorschau ...
import { test, before, after } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { starte, server, bis, pause } from '../werkzeuge/start.js';
let g, s; const art = '<title>Artikel</title><article>' + '<p>Dies ist ein langer Absatz über Getriebe und Zahnräder, der genug Text für die Leseansicht enthält und nicht zu kurz ist.</p>'.repeat(8) + '</article>';
before(async () => {
  s = await server({ '/': (q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(`<title>Seite ${q.headers.host.split('.')[0]}</title><a href="/ziel/pfad" style="position:fixed;left:0;top:0;width:300px;height:200px;background:#eee">Link</a>`); }, '/artikel': art, '/ziel/pfad': '<title>Ziel</title>da',
    '/keks': (q, r) => { r.writeHead(200, { 'content-type': 'text/html', 'set-cookie': 'k=1; Max-Age=9999' }); r.end('<title>k</title><script>localStorage.a=1;document.title=document.cookie</script>'); }, '/lies': '<title>x</title><script>document.title="c["+document.cookie+"]l["+(localStorage.a||"")+"]"</script>',
    '/bild.png': (q, r) => { r.writeHead(200, { 'content-type': 'image/png', 'content-disposition': 'attachment; filename="bild.png"' }); r.end(Buffer.alloc(5000)); }, '/sperr': '<title>s</title><div class="reklame">weg</div><div class="rest">da</div><script src="/bannerding.js"></script>', '/bannerding.js': (q, r) => { r.writeHead(200, { 'content-type': 'text/javascript' }); r.end('document.title="geladen"'); } });
  g = await starte(); await g.L("L => { L.setze('eingerichtet', true); L.setze('vorschau', true) }");
});
after(async () => { await g?.zu(); s?.zu(); });
const seite = async n => { const id = await g.oeffne(`pr01ect://${n}/`); await bis(() => g.js(id, "!!document.querySelector('main')"), n); return id; }, leer = () => g.L("async L => { for (const id of L.haupt.modell.alleTabs(L.letztes.b.heute)) await L.schliesse(id, L.letztes) }");

test('Linkziel erscheint ueber der Seite und verschwindet wieder', async () => {
  const id = await g.oeffne(s.url('a')); await g.L("(L, id) => { const w = L.ansichten.wc(id); w.sendInputEvent({ type: 'mouseMove', x: 50, y: 50 }) }", id);
  await bis(() => g.L("L => { const f = L.letztes; return !!f.schwebt && f.win.contentView.children.includes(f.schwebeView) }"), 'Anzeige'); await bis(async () => /ziel\/pfad/.test(await g.L("L => L.letztes.schwebeView.webContents.executeJavaScript('document.body.innerText')")), 'Text');
  assert.equal(await g.L("(L, id) => L.ansichten.wc(id).isFocused() || !L.letztes.schwebeView.webContents.isFocused()", id), true); await g.L("(L, id) => L.ansichten.wc(id).sendInputEvent({ type: 'mouseMove', x: 600, y: 500 })", id); await bis(() => g.L('L => !L.letztes.schwebt'), 'weg');
});
test('Vorschau eines anderen Tabs mit Bild', async () => { const a = await g.oeffne(s.url('b')); await bis(() => g.L('(L, a) => !!L.ansichten.lauf(a).bild', a), 'Bild'); await g.oeffne(s.url('c')); await g.L("(L, id) => L.o.vorschau(L.letztes, id, 200)", a); assert.match(await bis(() => g.L("L => L.letztes.schwebt && L.letztes.schwebeView.webContents.executeJavaScript('document.body.innerText')"), 'Vorschau'), /Seite b/); await g.L('L => L.o.vorschauWeg(L.letztes)'); });
test('Adresse wird beim Tippen vervollstaendigt', async () => {
  await g.oeffne(s.url('maschinenbau')); await leer(); await g.L('L => L.a.neu(L.letztes)'); await bis(() => g.ov("document.activeElement?.id==='eingabe'"), 'Eingabefeld'); await pause(200); await g.L("async L => { const w = L.letztes.overlay.webContents; w.focus(); for (const c of 'masch') { w.sendInputEvent({ type: 'keyDown', keyCode: c }); w.sendInputEvent({ type: 'char', keyCode: c }); w.sendInputEvent({ type: 'keyUp', keyCode: c }); await new Promise(r => setTimeout(r, 40)) } }");
  const w = await bis(async () => { const x = await g.ov("(()=>{const e=document.getElementById('eingabe');return [e.value,e.value.slice(e.selectionStart,e.selectionEnd)]})()"); if (x[0].startsWith('maschinenbau.')) return x; throw Error(JSON.stringify([x, await g.ov('document.body.innerText'), await g.ov('document.hasFocus()')])); }, 'Ergaenzung'); assert.equal(w[1], w[0].slice(5));
  await g.taste('Backspace'); await pause(200); assert.equal(await g.ov("document.getElementById('eingabe').value"), 'masch', 'Loeschen wird nicht wieder ergaenzt'); await g.taste('Escape');
});
test('Doppelte Tabs, alle neu laden, Markdown, QR-Code', async () => {
  await leer(); await g.oeffne(s.url('a')); await g.oeffne(s.url('b')); await g.oeffne(s.url('a')); await g.L('L => L.a.doppelteWeg(L.letztes)'); assert.equal(await g.L('L => L.haupt.modell.alleTabs(L.letztes.b.heute).length'), 2);
  await g.L('L => L.a.alsMarkdown(L.letztes)'); assert.match(await g.L('(L, a, e) => e.clipboard.readText()'), /^\[Seite a\]\(http:\/\/a\.localhost/); await g.L('L => { L.a.qr(L.letztes) }'); assert.ok(await bis(() => g.ov("document.querySelector('.qr')?.naturalWidth>100"), 'QR')); await g.taste('Escape'); await bis(() => g.L('L => !L.letztes.modus'), 'zu');
});
test('Gruppen unter Heute: anlegen, neuer Tab bleibt drin, leere Gruppe verschwindet', async () => {
  await leer(); const a = await g.oeffne(s.url('a')), b = await g.oeffne(s.url('b')); await g.oeffne(s.url('c')); const gr = await g.L("(L, x) => { const m = L.haupt.modell, o = m.ordnerNeu(L.letztes.b.id, 'Uni', x, 'heute'); L.fensterNeu(); return o.id }", [a, b]);
  assert.deepEqual(await g.L('(L, id) => { const o = L.haupt.modell.finde(id); return [o.ort, L.haupt.modell.knoten(id).kinder.length] }', gr), ['heute', 2]); const k = await g.L('(L, a) => L.oeffne(a.u, { von: a.a })', { u: s.url('d'), a }); await g.fertig(k); assert.equal(await g.L('(L, a) => L.haupt.modell.finde(a.k).eltern?.id === a.gr', { k, gr }), true);
  await bis(() => g.ui.evaluate(() => [...document.querySelectorAll('.kinder [data-tab]')].length === 3), 'in der Leiste'); for (const id of [a, b, k]) await g.L('(L, id) => L.schliesse(id, L.letztes)', id); assert.equal(await g.L('(L, id) => !L.haupt.modell.knoten(id)', gr), true);
});
test('Mehrere Tabs waehlen und zusammen schliessen', async () => {
  await leer(); const ids = []; for (const h of ['a', 'b', 'c', 'd']) ids.push(await g.oeffne(s.url(h))); await pause(150); await g.ui.click(`[data-tab="${ids[0]}"]`); await g.ui.click(`[data-tab="${ids[2]}"]`, { modifiers: ['Shift'] }); assert.equal(await g.ui.evaluate(() => document.querySelectorAll('.gewaehlt').length), 3);
  await g.ui.click(`[data-tab="${ids[1]}"]`, { modifiers: ['Control'] }); assert.equal(await g.ui.evaluate(() => document.querySelectorAll('.gewaehlt').length), 2); await g.ui.keyboard.press('Delete'); await bis(() => g.L('L => L.haupt.modell.alleTabs(L.letztes.b.heute).length === 2'), 'geschlossen');
});
test('Ziehen: Tab aus einem anderen Fenster ablegen', async () => {
  await leer(); const id = await g.oeffne(s.url('a')); await g.oeffne(s.url('b')); const b2 = await g.L("L => { const b = L.haupt.modell.bereichNeu({ name: 'Zwei', getrennt: false }); L.letztes.bereich = b.id; L.fensterNeu(); L.sende(); return b.id }"); await pause(200);
  await g.ui.evaluate(id => { const z = document.querySelector('.bk'), d = new DataTransfer(); d.setData('text/x-pr01ect', id); z.dispatchEvent(new DragEvent('dragover', { dataTransfer: d, bubbles: true, cancelable: true })); z.dispatchEvent(new DragEvent('drop', { dataTransfer: d, bubbles: true, cancelable: true })); }, id);
  await bis(() => g.L('(L, a) => L.haupt.modell.finde(a.id).bereich.id === a.b2', { id, b2 }), 'verschoben'); await g.L('(L, b) => L.bereichWeg(L.haupt, b)', b2);
});
test('Tab in neues Fenster, Fenster schliessen und zurueckholen', async () => {
  const id = await g.oeffne(s.url('fenster')); await g.L('(L, id) => { L.a.insFenster(L.letztes, id) }', id); await bis(() => g.L('(L, id) => L.fenster.length === 2 && L.fenster[1].zeigtTab(id)', id), 'zweites Fenster'); await g.L('L => L.fenster[1].win.close()'); await bis(() => g.L('L => L.fenster.length === 1'), 'zu');
  await g.L('L => L.a.fensterZurueck(L.letztes)'); await bis(() => g.L('(L, id) => L.fenster.length === 2 && L.fenster[1].zeigtTab(id)', id), 'zurueck'); await g.L('L => L.fenster[1].win.close()'); await bis(() => g.L('L => L.fenster.length === 1'), 'zu');
});
test('Daten einer Seite loeschen laesst andere in Ruhe', async () => {
  await g.oeffne(s.url('andere', '/keks')); await g.oeffne(s.url('eine', '/keks')); const id = await g.oeffne(s.url('eine', '/lies')); assert.equal(await g.js(id, 'document.title'), 'c[k=1]l[1]'); await g.L('L => L.o.datenWeg(L.letztes)'); await pause(200);
  const a = await g.oeffne(s.url('eine', '/lies')), b = await g.oeffne(s.url('andere', '/lies')); assert.equal(await g.js(a, 'document.title'), 'c[]l[]'); assert.equal(await g.js(b, 'document.title'), 'c[k=1]l[1]');
});
test('Eigene Filterregeln sperren und blenden aus, Bericht zaehlt', async () => {
  await g.L("L => L.setze('regeln', '||bann.localhost^$script\\nbann.localhost##.reklame')"); const id = await g.oeffne(s.url('bann', '/sperr')); assert.equal(await g.js(id, 'document.title'), 's'); assert.equal(await g.js(id, "getComputedStyle(document.querySelector('.reklame')).display"), 'none'); assert.equal(await g.js(id, "getComputedStyle(document.querySelector('.rest')).display"), 'block');
  assert.ok((await g.L('L => L.s.bericht()')).hosts['bann.localhost'] >= 1); await g.L("L => L.setze('regeln', '')"); const b = await g.oeffne(s.url('bann', '/sperr')); assert.equal(await g.js(b, 'document.title'), 'geladen');
});
test('Kuerzel aendern wirkt sofort, das alte ist frei', async () => {
  const id = await seite('einstellungen'); await g.js(id, "[...document.querySelectorAll('.kbd')].find(b=>/^Kürzel für Lesezeichen setzen/.test(b.getAttribute('aria-label'))).click()"); await pause(150); await g.L("(L, id) => L.ansichten.wc(id).sendInputEvent({ type: 'keyDown', keyCode: 'K', modifiers: ['control', 'shift'] })", id);
  await bis(() => g.L("L => L.einst.tasten.merken === 'Strg+Umschalt+K'"), 'gespeichert'); const t = await g.oeffne(s.url('taste')); await g.taste('K', ['control', 'shift'], 'seite'); await bis(() => g.L("L => L.speicher.lesezeichen('taste.localhost').length === 1"), 'Lesezeichen'); assert.equal(await g.L("L => L.setze('tasten', { merken: 'Strg+Alt+K' })"), false); await g.L("L => L.setze('tasten', {})"); void t;
});
test('Bestimmte Seiten oeffnen immer in ihrem Bereich', async () => { const b = await g.L("L => { const b = L.haupt.modell.bereichNeu({ name: 'Uni', getrennt: false }); L.setze('routen', [{ host: 'moodle.localhost', bereich: b.id }]); return b.id }"); const id = await g.oeffne(s.url('moodle')); assert.equal(await g.L('(L, id) => L.haupt.modell.finde(id).bereich.id', id), b); await g.L("(L, b) => { L.setze('routen', []); return L.bereichWeg(L.haupt, b) }", b); });
test('Lesezeichen als Datei hin und zurueck, Ordner umbenennen', async () => {
  const d = path.join(g.ordner, 'lz.html'); await g.L("(L, d) => { L.speicher.merke({ url: 'https://eins.de/?a=1&b=2', titel: 'Eins <&> „x“', ordner: 'Uni / Mechanik', schlagwort: 'ei' }); L.speicher.merke({ url: 'https://zwei.de/', titel: 'Zwei' }) }"); await g.L("(L, d, e) => { e.dialog.showSaveDialog = async () => ({ filePath: d }); e.dialog.showOpenDialog = async () => ({ filePaths: [d] }) }", d);
  const n = await g.L('L => L.s.lesezeichenExport({})'); assert.ok(n >= 2); await g.L("L => { for (const b of L.speicher.lesezeichen()) L.speicher.vergiss({ id: b.id }) }"); assert.equal(await g.L('L => L.s.lesezeichenImport({})'), n); assert.deepEqual(await g.L("L => L.speicher.lesezeichen('eins').map(b => [b.url, b.titel, b.ordner, b.schlagwort])"), [['https://eins.de/?a=1&b=2', 'Eins <&> „x“', 'Uni / Mechanik', 'ei']]);
  await g.L("L => L.s.ordnerNeuerName({}, 'Uni', 'Studium')"); assert.equal(await g.L("L => L.speicher.lesezeichen('eins')[0].ordner"), 'Studium / Mechanik'); const id = await seite('lesezeichen'); assert.match(await bis(() => g.js(id, "document.querySelector('.ord')?.innerText"), 'Baum'), /Studium/);
});
test('Einstellungen: ein Thema auf einmal, jeder Abschnitt hat eins, #daten oeffnet Datenschutz', async () => {
  const id = await seite('einstellungen'), da = () => g.js(id, "[...document.querySelectorAll('.inhalt section')].filter(s => s.offsetParent).map(s => s.dataset.teil)"), themen = await g.js(id, "document.querySelectorAll('.themen button').length - 2"), gesehen = new Set();
  for (let i = 0; i < themen; i++) { await g.js(id, `document.querySelectorAll('.themen button')[${i}].click()`); await pause(60); const t = await da(); assert.ok(t.length && new Set(t).size === 1, i + ': ' + t); gesehen.add(t[0]); } assert.equal(gesehen.size, themen); assert.deepEqual(await g.js(id, "[...document.querySelectorAll('.inhalt section')].filter(s => !s.dataset.teil).length"), 0);
  // Kleiner Bildschirm: bei 1024 bleibt die Themenspalte, ganz schmal steht alles untereinander
  const breit = await g.L('L => L.letztes.win.getSize()'), spalte = () => g.js(id, "getComputedStyle(document.querySelector('.themen')).display !== 'none'"); await g.L('L => L.letztes.win.setSize(1024, 700)'); await pause(400); assert.equal(await spalte(), true, 'Spalte bei 1024'); assert.equal(new Set(await da()).size, 1);
  await g.L('L => L.letztes.win.setSize(760, 700)'); await bis(async () => !await spalte() && new Set(await da()).size === themen, 'schmal alles'); await g.L('(L, b) => L.letztes.win.setSize(b[0], b[1])', breit);
  const d = await g.oeffne('pr01ect://einstellungen/#daten'); await bis(() => g.js(d, "!!document.querySelector('#daten')?.offsetParent"), 'Daten');
});
test('Einstellungen: durchsuchen, sichern, zurueckholen', async () => {
  const id = await seite('einstellungen'); await g.js(id, "{const e=document.getElementById('suchen');e.value='proxy';e.dispatchEvent(new Event('input',{bubbles:true}))}"); await pause(150); const z = await g.js(id, "[...document.querySelectorAll('.zeile')].filter(x=>x.offsetParent).map(x=>x.innerText)"); assert.equal(z.length, 1); assert.match(z[0], /Proxy/);
  const d = path.join(g.ordner, 'einst.json'); await g.L("(L, d, e) => { e.dialog.showSaveDialog = async () => ({ filePath: d }); e.dialog.showOpenDialog = async () => ({ filePaths: [d] }); L.setze('schriftMin', 14) }", d); await g.L('L => L.s.einstExport({})'); await g.L("L => L.setze('schriftMin', 0)"); assert.equal(await g.L('L => L.s.einstImport({})'), true); assert.equal(await g.L('L => L.einst.schriftMin'), 14); await g.L("L => L.setze('schriftMin', 0)"); fs.writeFileSync(d, '{"x":1}'); assert.equal(await g.L('L => L.s.einstImport({})'), false);
});
test('Proxy und DNS: nur gueltige Werte, Proxy wirkt', async () => {
  assert.deepEqual(await g.L("L => [L.setze('proxy', 'quatsch'), L.setze('dns', 'nix'), L.setze('dns', 'quad9'), L.setze('dns', 'automatisch')]"), [false, false, true, true]); await g.L("L => L.setze('proxy', 'http://127.0.0.1:81')"); await bis(async () => /127\.0\.0\.1:81$/.test(await g.L("L => L.sitzungen.hole(L.haupt, 'standard').resolveProxy('https://example.com')")), 'Proxy'); await g.L("L => L.setze('proxy', 'direkt')"); await bis(async () => await g.L("L => L.sitzungen.hole(L.haupt, 'standard').resolveProxy('https://example.com')") === 'DIRECT', 'direkt'); await g.L("L => L.setze('proxy', 'system')");
});
test('Downloads nach Art sortiert, Standardzoom, Leseansicht in Papierfarbe', async () => {
  await g.L("L => { L.setze('sortieren', true); L.setze('zoomStandard', 1) }"); await g.L("(L, u) => L.sitzungen.hole(L.haupt, 'standard').downloadURL(u)", s.url('dl', '/bild.png')); await bis(() => fs.existsSync(path.join(g.ordner, 'Downloads/Bilder/bild.png')), 'im Unterordner'); await g.L("L => L.setze('sortieren', false)");
  const id = await g.oeffne(s.url('zoomt', '/artikel')); assert.equal(Math.round(await g.L('(L, id) => L.ansichten.wc(id).getZoomLevel()', id)), 1); await g.L('L => L.a.zoom(L.letztes, 0)'); await g.L("L => { L.setze('zoomStandard', 0); L.setze('leser', { groesse: 22, farbe: 'sepia', breite: 48, schrift: 'sans' }) }"); assert.equal(await g.L('(L, id) => L.ansichten.leser(id)', id), 'an');
});
test('Schmale Leiste, Lesezeichenleiste und eigene Farbe', async () => {
  await g.L("L => { L.setze('schmal', true); L.setze('zeile', true); L.haupt.modell.bereichAendern(L.letztes.b.id, { farbe: '#00a86b' }); L.sende() }"); await pause(250); const i = await g.L('L => L.letztes.inhalt'); assert.deepEqual([i.x, i.y], [64, 40]); assert.equal(await g.ui.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--f').trim()), '#00a86b'); assert.ok(await g.ui.evaluate(() => document.querySelectorAll('.lzeile button').length) >= 1);
  if (process.env.FOTOS) await g.foto(process.env.FOTOS + '/schmal.png'); await g.L("L => { L.setze('schmal', false); L.setze('zeile', false); L.haupt.modell.bereichAendern(L.letztes.b.id, { farbe: 'violett' }); L.sende() }");
});
test('Leistungsseite zeigt Tabs und legt sie schlafen', async () => { const a = await g.oeffne(s.url('schlaf')), id = await seite('leistung'); await bis(() => g.js(id, "[...document.querySelectorAll('.e')].some(e=>/Seite schlaf/.test(e.innerText))"), 'Liste'); await g.L('(L, a) => L.s.schlafen({}, a)', a); assert.equal(await g.L('(L, a) => !!L.ansichten.lauf(a).view', a), false); if (process.env.FOTOS) await g.foto(process.env.FOTOS + '/leistung.png'); });
test('Keine Fehler in den Protokollen', () => assert.deepEqual(g.fehler, []));
