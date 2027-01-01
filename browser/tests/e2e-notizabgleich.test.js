// Abgleich: Ein offenes Notizbuch zeigt Neues vom anderen Geraet von selbst, als Tab und im eigenen Fenster
import { test, before, after } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { randomBytes } from 'node:crypto'; import { starte, bis } from '../werkzeuge/start.js';
let a, b; const o = fs.mkdtempSync(path.join(os.tmpdir(), 'pr01ect-abgleich-')), k = randomBytes(32).toString('base64'), gleich = (g, i) => g.L("(L, a) => L.notizAbgleich({ an: true, ordner: a.o, schluessel: Buffer.from(a.k, 'base64'), id: a.i })", { o, k, i });
before(async () => { [a, b] = await Promise.all([starte(), starte()]); for (const g of [a, b]) await g.L("L => L.setze('eingerichtet', true)"); }); after(async () => { await Promise.all([a?.zu(), b?.zu()]); fs.rmSync(o, { recursive: true, force: true }); });
const neu = async n => { await b.L("(L, n) => L.s.notizNeu({}, 'buch', null, n)", n); await gleich(b, 'geraet-b'); const r = await gleich(a, 'geraet-a'); assert.ok(r.rein > 0, JSON.stringify(r)); }, zeigt = (i, n) => bis(async () => (await a.js(i, "[...document.querySelectorAll('.baum .buch')].map(e => e.innerText.trim()).join()")).split(',').includes(n), n + ' erscheint', 4000);
test('Als Tab', async () => { const t = await a.oeffne('pr01ect://notizen/'); await bis(() => a.js(t, "!!document.querySelector('.baum')"), 'Notizbuch'); await neu('Mathe'); await zeigt(t, 'Mathe'); });
test('Im eigenen Fenster', async () => {
  await a.L("L => L.a.notizFenster(L.fenster.find(f => f.art === 'haupt'))"); const t = await bis(() => a.L("L => L.fenster.find(f => f.art === 'mini')?.miniTab"), 'Fenster'); await bis(() => a.js(t, "!!document.querySelector('.baum .buch')"), 'Notizbuch im Fenster');
  await neu('Physik'); await zeigt(t, 'Physik'); assert.deepEqual([...a.fehler, ...b.fehler], []);
});
