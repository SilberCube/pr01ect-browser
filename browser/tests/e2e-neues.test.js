// Karte „Neu in …“: einmal nach einem Update, nie bei neuen Nutzern, jederzeit ueber die Befehlsleiste
import { test, after } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { starte, daten, bis, pause } from '../werkzeuge/start.js'; import { juengste, punkte } from '../src/haupt/neues.js';
const version = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../package.json'))).version, neuste = juengste(version, false), ordner = daten(); let g; after(async () => { await g?.zu(); });
const art = () => g.L('L => L.letztes.modus?.art ?? null'), neu = async () => { await g?.zu(); g = await starte(ordner); };
test('Neuer Nutzer: keine Karte', async () => {
  await neu(); await g.L("L => { L.setze('eingerichtet', true); }"); await pause(2000); assert.notEqual(await art(), 'neues'); assert.equal(await g.L("L => L.speicher.lies('version')"), version);
});
test('Nach dem Update aus einer Version ohne Karte: einmal, mit allen Punkten, Alles klar schliesst', async () => {
  await g.L("L => { L.speicher.schreib('version', null); L.letztes.schliesseOverlay(); }"); await neu(); await bis(async () => await art() === 'neues', 'Karte'); await bis(() => g.ov("!!document.querySelector('.neues .voll')"), 'gezeichnet');
  const t = await g.ov('document.body.innerText'); assert.ok(t.includes('Neu in ' + neuste)); for (const p of punkte(neuste, false)) assert.ok(t.includes(p.titel) && t.includes(p.text), p.titel); assert.equal(await g.ov("[...document.querySelectorAll('.neues .i path')].length"), punkte(neuste, false).length);
  await g.ov("document.querySelector('.neues .voll').click()"); await bis(async () => await art() === null, 'zu'); await neu(); await pause(2000); assert.notEqual(await art(), 'neues', 'nur einmal'); assert.deepEqual(g.fehler, []);
});
test('Update aus einer aelteren Version zeigt sie, ein Rueckschritt nicht; der Befehl immer', async () => {
  assert.equal(await g.L("L => { L.speicher.schreib('version', '9.0.0'); return L.neuesPruefen(50); }"), false); assert.equal(await g.L("L => { L.speicher.schreib('version', '1.3.2'); return L.neuesPruefen(50); }"), true); await bis(async () => await art() === 'neues', 'Karte'); await g.taste('Escape', [], 'ov').catch(() => g.L('L => L.letztes.schliesseOverlay()')); await g.L('L => L.letztes.schliesseOverlay()');
  // Wer gerade etwas eintippt, wird nicht unterbrochen
  await g.L("L => { L.speicher.schreib('version', '1.3.2'); L.a.neu(L.letztes); L.neuesPruefen(20); }"); await pause(400); assert.equal(await art(), 'leiste'); assert.equal(await g.L("L => L.speicher.lies('version')"), '1.3.2', 'kommt beim naechsten Start');
  await g.L('L => { L.letztes.schliesseOverlay(); L.a.neues(L.letztes); }'); await bis(async () => await art() === 'neues', 'Befehl');
});
test('Versionen ohne eigenen Text zeigen den letzten davor; am Handy nichts vom Notizbuch', () => {
  assert.equal(juengste('1.3.5', false), '1.3.5'); assert.equal(juengste('1.3.4', false), undefined); assert.ok(juengste('99.0.0', true)); assert.equal(punkte('1.3.5', true).length, 2); assert.ok(!/Notizbuch|Strg/.test(JSON.stringify(punkte('1.3.5', true))));
});
