// Logos auch fuer Seiten, die hier noch nie offen waren; Kacheln stehen beim Bereichswechsel still; Rechtsklick in der Lesezeichenleiste
import { test, before, after } from 'node:test'; import assert from 'node:assert/strict'; import { starte, server, bis, pause } from '../werkzeuge/start.js'; import { bildArt, iconLinks } from '../src/kern/logo.js';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8Dwn4EIAAAv/wP9oN9wNwAAAABJRU5ErkJggg==', 'base64'); let g, s; const anfragen = [];
before(async () => {
  const log = f => (q, r) => { anfragen.push([q.headers.host.split('.')[0], q.url, q.headers.cookie]); f(q, r); }, bild = log((q, r) => { r.writeHead(200, { 'content-type': 'image/png' }); r.end(PNG); }), html = t => log((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(t); });
  s = await server({ 'direkt.localhost/favicon.ico': bild, 'link.localhost/': html('<link href="/logo.png?a=1&amp;b=2" rel="shortcut icon">'), 'link.localhost/logo.png': bild, 'falsch.localhost/favicon.ico': html('<p>keine Datei'), 'falsch.localhost/': html('<p>nichts'), 'weg.localhost/': log((q, r) => { r.writeHead(302, { location: s.url('anmeldung') }); r.end(); }), 'anmeldung.localhost/': html('<link rel=icon href=/logo.png>'), 'anmeldung.localhost/logo.png': bild, '/': html('<title>x</title>x') });
  g = await starte(); await g.L("L => { L.setze('eingerichtet', true); L.setze('zeile', true); }");
}); after(async () => { await g?.zu(); s?.zu(); });
const kacheln = () => g.ui.evaluate(() => [...document.querySelectorAll('.kachel')].map(k => k.querySelector('img') ? 'logo' : k.querySelector('.buchst')?.textContent).join()), leiste = () => g.ui.evaluate(() => [...document.querySelectorAll('.lzeile .lz')].map(b => b.innerText.trim().split('\n').pop() + ':' + (b.querySelector('img') ? 'logo' : b.querySelector('.buchst') ? 'buchstabe' : 'ordner')).join());
test('Bildart und Adressen aus der Seite', () => {
  assert.equal(bildArt(PNG), 'image/png'); assert.equal(bildArt(Buffer.from([0, 0, 1, 0, 1, 0])), 'image/x-icon'); assert.equal(bildArt(Buffer.from('<?xml version="1.0"?>\n<svg xmlns="x"/>')), 'image/svg+xml'); assert.equal(bildArt(Buffer.from('<!doctype html><svg>')), null);
  assert.deepEqual(iconLinks('<link rel="apple-touch-icon" href="/gross.png"><link rel=icon href=a.ico><link rel="stylesheet" href="x.css"><link rel="icon" href="javascript:1"><link rel="mask-icon" href="m.svg">', 'https://a.de/b/'), ['https://a.de/b/a.ico', 'https://a.de/gross.png']);
});
test('Nie geoeffnete Kacheln und Lesezeichen bekommen das Logo der Seite', async () => {
  await g.L(`(L, u) => { const m = L.haupt.modell, b = L.letztes.bereich; for (const x of u) m.tabNeu({ bereich: b, url: x, titel: x, ort: 'favoriten' }); L.speicher.merke({ url: u[1] + 'tief?x=1', titel: 'Link', ordner: 'Symbolleiste' }); L.speicher.merke({ url: u[2], titel: 'Falsch', ordner: 'Symbolleiste' }); L.sende(); }`, ['direkt', 'link', 'falsch', 'weg'].map(h => s.url(h)));
  await bis(async () => await kacheln() === 'D,L,F,W', 'erst Buchstaben'); await g.L('L => L.logosPflege()'); await bis(async () => await kacheln() === 'logo,logo,F,W', 'Logos'); assert.equal(await leiste(), 'Falsch:buchstabe,Link:logo');
  assert.ok(anfragen.every(a => !a[2] && !a[1].includes('tief')), 'ohne Cookies und nur die Startseite'); const n = anfragen.length; await g.L('L => L.logosPflege()'); assert.equal(anfragen.length, n, 'fragt nicht noch einmal');
});
test('Verlauf loeschen nimmt die Logos mit, danach kommen sie wieder', async () => {
  await g.L('L => { L.speicher.grundreinigung(); L.sende(); }'); assert.equal(await g.L('L => L.speicher.logos.size'), 0); await g.L('L => L.logosPflege()'); assert.equal(await g.L("(L, u) => L.speicher.icon(L.speicher.logo(u)).daten.length > 0", s.url('direkt')), true);
});
test('Wechsel zwischen leerem und vollem Bereich blendet die Kacheln nicht neu ein', async () => {
  await g.oeffne(s.url('offen')); const [a, b] = await g.L("L => { const b = L.haupt.modell.bereichNeu({ name: 'Leer', getrennt: false, farbe: 'tanne' }); L.sende(); return [L.letztes.bereich, b.id]; }"); await pause(500);
  await g.ui.evaluate(() => { window.neuDa = []; addEventListener('animationstart', e => { if (e.target.closest('.favs')) neuDa.push(e.animationName); }, true); });
  for (const x of [b, a, b, a]) { await g.L('(L, x) => L.a.bereichZu(L.letztes, x)', x); await pause(450); } assert.deepEqual(await g.ui.evaluate(() => neuDa), []);
});
test('Ordner der Leiste je Bereich', async () => {
  await g.L(`(L, u) => { L.speicher.merke({ url: u + '?o', titel: 'O', ordner: 'Symbolleiste / Privat' }); L.speicher.merke({ url: u + '?p', titel: 'P', ordner: 'Symbolleiste / Arbeit' }); L.sende(); }`, s.url('a')); const [a, b] = await g.L('L => L.haupt.modell.z.bereiche.map(b => b.id)'), geh = x => g.L('(L, x) => L.a.bereichZu(L.letztes, x)', x), ordner = async () => (await leiste()).split(',').filter(x => x.endsWith(':ordner')).map(x => x.split(':')[0]).join(); await geh(a);
  const zeig = (n, was) => g.L("(L, a) => { const f = L.letztes; let m; f.menue = l => { m = l; }; try { L.o.zeileRechts(f, { ordner: a.n }); } finally { delete f.menue; } m.find(x => x?.label === 'Zeigen in').submenu.find(x => x.label === a.was).click(); }", { n, was }), ist = (x, w) => bis(async () => await ordner() === x, w);
  await ist('Arbeit,Privat', 'anfangs beide'); await zeig('Privat', 'Nur in diesem Bereich'); await ist('Arbeit,Privat', 'hier noch da'); await geh(b); await ist('Arbeit', 'im anderen weg');
  const menue = await g.L("L => { const f = L.letztes; let m; f.menue = l => { m = l; }; try { L.o.zeileMenue(f, null, 0, 1, 1); } finally { delete f.menue; } return m.map(x => x.label); }"); assert.ok(!menue.includes('Privat') && menue.includes('Arbeit'), 'auch hinter »');
  await zeig('Arbeit', 'Leer'); await ist('', 'abgewaehlt'); await geh(a); await ist('Arbeit,Privat', 'zurueck'); await zeig('Arbeit', 'Leer'); await geh(b); await ist('Arbeit', 'wieder dazu'); assert.deepEqual(await g.L('L => Object.keys(L.speicher.leisteOrte())'), ['Symbolleiste / Privat'], 'ueberall braucht keinen Eintrag');
  await g.L("L => { L.speicher.ordnerUmbenennen('Symbolleiste / Privat', 'Symbolleiste / Daheim'); L.sende(); }"); await pause(100); assert.equal(await ordner(), 'Arbeit', 'Umbenennen behaelt die Zuordnung'); await geh(a); await ist('Arbeit,Daheim', 'neuer Name');
  await g.L("L => { L.speicher.leisteOrt('Symbolleiste / Daheim', ['gibtsnicht']); L.sende(); }"); await geh(b); await ist('Arbeit,Daheim', 'Bereich geloescht: ueberall'); await g.L("L => { for (const o of ['Daheim', 'Arbeit']) L.speicher.ordnerWeg('Symbolleiste / ' + o); L.sende(); }"); assert.deepEqual(await g.L('L => L.speicher.leisteOrte()'), {}); await ist('', 'aufgeraeumt'); await geh(a);
});
test('Rechtsklick auf Ordner und Lesezeichen in der Leiste', async () => {
  await g.L(`(L, u) => { for (const [i, o] of ['Symbolleiste / Uni', 'Symbolleiste / Uni / Mathe', 'Symbolleiste / Unisport'].entries()) L.speicher.merke({ url: u + '?' + i, titel: 'L' + i, ordner: o }); L.sende(); }`, s.url('a')); await bis(async () => (await leiste()).startsWith('Uni:ordner,Unisport:ordner'), 'Ordner');
  const klick = (n, was) => g.ui.evaluate(n => [...document.querySelectorAll('.lz')].find(b => b.innerText.includes(n)).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })), n).then(() => bis(() => g.L('L => L.letztes.modus?.art === "menue"'), 'Menue')).then(() => g.L("(L, w) => { const f = L.letztes; f.menueZu(f.menueTun.findIndex(x => x.label === w)); }", was)), orte = () => g.L('L => L.speicher.lesezeichen().map(b => b.ordner).filter(o => o.includes("/")).join()');
  const dialog = async r => { await bis(() => g.L('L => L.letztes.modus?.art === "dialog"'), 'Dialog'); await g.L('(L, r) => L.o.dialogAntwort(L.letztes, r)', r); await pause(100); };
  await klick('Uni', 'Ordner umbenennen'); await dialog({ name: 'Studium' }); assert.equal(await orte(), 'Symbolleiste / Studium,Symbolleiste / Studium / Mathe,Symbolleiste / Unisport');
  await bis(async () => (await leiste()).startsWith('Studium'), 'umbenannt'); await klick('Studium', 'Ordner löschen'); await dialog(null); assert.match(await orte(), /Studium/, 'Abbrechen loescht nichts'); await klick('Studium', 'Ordner löschen'); await dialog({}); assert.equal(await orte(), 'Symbolleiste / Unisport');
  await klick('Falsch', 'Lesezeichen löschen'); await bis(async () => await leiste() === 'Unisport:ordner,Link:logo', 'Lesezeichen weg'); assert.deepEqual(g.fehler, []);
});
