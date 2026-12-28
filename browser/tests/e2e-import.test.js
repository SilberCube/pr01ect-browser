// Uebernehmen aus Firefox: Die Leiste geht an, und der Hinweis sagt, wo alles liegt. Dazu: Die Befehlsleiste sitzt mittig ueber der Seite.
import { test, before, after } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite'; import { starte, bis, pause } from '../werkzeuge/start.js';
let g, heim;
// mozLz4 aus lauter woertlichen Zeichen: unkomprimiert, aber gueltig
const lz4 = t => { const b = Buffer.from(t), k = Buffer.alloc(12), n = []; k.write('mozLz40\0', 'latin1'); k.writeUInt32LE(b.length, 8); let r = b.length - 15; assert.ok(r >= 0); for (; r >= 255; r -= 255) n.push(255); n.push(r); return Buffer.concat([k, Buffer.from([0xf0, ...n]), b]); };
before(async () => {
  heim = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-')); const p = path.join(heim, 'Mozilla/Firefox/Profiles/x.default-release'); fs.mkdirSync(p, { recursive: true }); const db = new DatabaseSync(path.join(p, 'places.sqlite'));
  db.exec(`create table moz_places(id integer primary key,url,title,visit_count,last_visit_date,hidden default 0);create table moz_bookmarks(id integer primary key,type,fk,parent,title,dateAdded);insert into moz_places values(1,'https://oben.example/','Oben',2,1700000000000000,0),(2,'https://weitere.example/','Weitere',0,null,0);insert into moz_bookmarks values(1,2,null,0,'',0),(2,2,null,1,'toolbar',0),(3,2,null,1,'unfiled',0),(4,1,1,2,'Oben',1700000000000000),(5,1,2,3,'Woanders',1700000000000000)`); db.close();
  fs.writeFileSync(path.join(p, 'sessionstore.jsonlz4'), lz4(JSON.stringify({ windows: [{ tabs: [{ pinned: true, entries: [{ url: 'https://fest.example/', title: 'Fest' }], index: 1 }, { entries: [{ url: 'https://tab.example/', title: 'Tab' }], index: 1 }] }] })));
  g = await starte(); await g.L("(L, h) => { process.env.APPDATA = h; process.env.LOCALAPPDATA = h; L.setze('eingerichtet', true); }", heim);
});
after(async () => { await g?.zu(); if (heim) fs.rmSync(heim, { recursive: true, force: true }); });
const text = id => g.js(id, "document.body.innerText"), nimm = id => g.js(id, "[...document.querySelectorAll('.zeile')].find(z => z.innerText.startsWith('Firefox (default-release)')).querySelector('button').click()");
test('Import schaltet die Lesezeichenleiste ein und sagt, wo alles liegt', async () => {
  assert.equal(await g.L('L => L.einst.zeile'), false); const id = await g.oeffne('pr01ect://einstellungen/#sichern'); await bis(async () => (await text(id)).includes('Firefox (default-release)'), 'Quelle'); await nimm(id); await bis(async () => (await text(id)).includes('2 Lesezeichen, 1 Verlaufseinträge, 1 Bereiche übernommen.'), 'Ergebnis');
  const t = await text(id); for (const x of ['Alle Lesezeichen findest du im Menü unter „Lesezeichen“.', 'Die aus der Symbolleiste stehen auch oben in der Lesezeichenleiste.', 'Deine offenen Tabs liegen im Bereich „Firefox“.', 'Angeheftete Tabs stehen als Kacheln ganz oben.', 'Anmeldungen kommen nicht mit']) assert.ok(t.includes(x), x);
  assert.equal(await g.L('L => L.einst.zeile'), true); await bis(() => g.ui.evaluate(() => [...document.querySelectorAll('.kachel')].map(k => k.title).join() === 'Fest'), 'Kachel'); await bis(() => g.ui.evaluate(() => [...document.querySelectorAll('.lzeile button span[data-roh]')].map(b => b.innerText.trim()).join() === 'Oben'), 'Leiste zeigt nur die Symbolleiste');
});
test('Erster Start: Zahlen stimmen, und es kommt nur, was angehakt ist', async () => {
  await g.L("L => { for (const b of L.speicher.lesezeichen()) L.speicher.vergiss({ id: b.id }); L.setze('zeile', false); L.speicher.schreib('leisteBekannt', false); L.setze('eingerichtet', false); }"); const vorher = await g.L('L => L.haupt.modell.z.bereiche.length'), nr = await g.L("L => L.o.quellen(L.letztes).find(q => q.art === 'firefox').nr");
  const z = await g.L('(L, nr) => L.o.quelleZahl(L.letztes, nr)', nr); assert.equal(z.lesezeichen, 2); assert.equal(z.verlauf, 1); assert.ok(z.tabs > 0);
  const r = await g.L('(L, nr) => L.o.importiere(L.letztes, nr, { lesezeichen: true, verlauf: false, tabs: false })', nr); assert.equal(await g.L('L => L.speicher.lesezeichen().length'), 2); assert.equal(await g.L('L => L.haupt.modell.z.bereiche.length'), vorher, 'keine Tabs'); assert.equal(r.tabs, undefined);
  // Passwoerter: der Speicher geht dafuer von selbst auf
  assert.equal(z.passwoerter, false); const D = path.join(import.meta.dirname, 'daten/firefox-ohne'); for (const n of fs.readdirSync(D)) if (/^(key4\.db|logins\.json)$/.test(n)) fs.copyFileSync(path.join(D, n), path.join(heim, 'Mozilla/Firefox/Profiles/x.default-release', n));
  assert.equal((await g.L('(L, nr) => L.o.quelleZahl(L.letztes, nr)', nr)).passwoerter, true); assert.ok(await g.L('(L, nr) => L.o.passwoerterHolen(L.letztes, nr)', nr) > 0, 'Passwoerter da');
  await g.L("L => L.setze('eingerichtet', true)"); assert.equal(await g.L('(L, nr) => L.o.passwoerterHolen(L.letztes, nr)', nr), null); assert.equal(await g.L('(L, nr) => L.o.quelleZahl(L.letztes, nr)', nr), null, 'nur beim ersten Start');
});
test('Wer die Leiste ausschaltet, behaelt das beim naechsten Uebernehmen', async () => {
  // Aus einer aelteren Fassung: Lesezeichen schon da, die Leiste aber nie gezeigt
  await g.L("L => { L.einst.zeile = false; L.speicher.schreib('leisteBekannt', false); }"); assert.equal((await g.L('L => L.s.importiere(null, 0)')).leiste, true); assert.equal(await g.L('L => L.einst.zeile'), true);
  await g.L("L => L.setze('zeile', false)"); const r = await g.L('L => L.s.importiere(null, 0)'); assert.equal(r.leiste, false); assert.equal(r.tabs, undefined, 'Bereich gibt es schon'); assert.equal(await g.L('L => L.einst.zeile'), false);
});
test('Befehlsleiste sitzt mittig ueber der Seite, auch ohne Seitenleiste', async () => {
  const mitte = async () => { await g.L('L => L.a.neu(L.letztes)'); await bis(() => g.ov("!!document.querySelector('.bl')"), 'Befehlsleiste'); await pause(350); const x = await g.ov("(() => { const r = document.querySelector('.bl').getBoundingClientRect(); return { m: r.left + r.width / 2, w: r.width }; })()"), i = await g.L('L => L.letztes.inhalt'); await g.L('L => L.letztes.schliesseOverlay()'); await pause(250); return { ...x, soll: i.x + i.width / 2 }; };
  const offen = await mitte(); assert.ok(Math.abs(offen.m - offen.soll) <= 1, JSON.stringify(offen)); assert.equal(offen.w, 680);
  await g.L('L => L.a.seitenleiste(L.letztes)'); await pause(500); const zu = await mitte(); assert.ok(Math.abs(zu.m - zu.soll) <= 1, JSON.stringify(zu)); assert.ok(offen.m - zu.m > 50, 'rueckt mit der Seitenleiste'); assert.deepEqual(g.fehler, []);
});
