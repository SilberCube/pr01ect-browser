// Farben der eigenen Seiten und einfarbige Seitensymbole
import { test, after } from 'node:test'; import assert from 'node:assert/strict'; import { starte, server, bis } from '../werkzeuge/start.js'; import { symbolton } from '../src/kern/farbe.js';
const svg = f => (q, r) => { r.writeHead(200, { 'content-type': 'image/svg+xml' }); r.end(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="13" fill="${f}"/></svg>`); }, seite = n => `<!DOCTYPE html><title>${n}</title><link rel="icon" href="/${n}.svg"><p>${n}`;
const s = await server({ '/schwarz': seite('schwarz'), '/bunt': seite('bunt'), '/weiss': seite('weiss'), '/schwarz.svg': svg('#24292f'), '/bunt.svg': svg('#d00000'), '/weiss.svg': svg('#ffffff') });
const g = await starte(); after(async () => { await g.zu(); s.zu(); }); await g.L("L => { L.setze('eingerichtet', true); L.setze('farbdrift', false); L.letztes.schliesseOverlay(); }");
const thema = t => g.L("(L, t) => L.setze('thema', t)", t), welt = f => g.L("(L, f) => L.o.weltSetze(L.letztes, L.letztes.b.id, f && { farben: [f], korn: 0, kraft: 60 })", f);
const filter = n => g.ui.evaluate(n => { const z = [...document.querySelectorAll('.z')].find(z => z.textContent.includes(n)), i = z?.querySelector('img.fav'); return i ? getComputedStyle(i).filter !== 'none' : null; }, n), farbe = id => g.js(id, "getComputedStyle(document.documentElement).getPropertyValue('--f').trim()");
test('symbolton: nur einfarbige Symbole', () => {
  const bild = (...p) => p.flatMap(([n, ...c]) => Array(n).fill(c).flat()); assert.equal(symbolton(bild([50, 0, 0, 0, 0], [50, 36, 41, 47, 255])), 'nurdunkel'); assert.equal(symbolton(bild([50, 0, 0, 0, 0], [50, 255, 255, 255, 255])), 'nurhell');
  assert.equal(symbolton(bild([100, 255, 255, 255, 255])), ''); assert.equal(symbolton(bild([60, 255, 255, 255, 255], [40, 0, 0, 0, 255])), ''); assert.equal(symbolton(bild([50, 0, 0, 0, 0], [50, 200, 0, 0, 255])), ''); assert.equal(symbolton(bild([100, 0, 0, 0, 0])), '');
});
test('Schwarze Logos werden im Dunkeln hell, weisse im Hellen dunkel, bunte bleiben', async () => {
  for (const n of ['schwarz', 'bunt', 'weiss']) await g.oeffne(s.url('a', '/' + n)); await g.oeffne('pr01ect://archiv/'); const alle = async () => [await filter('schwarz'), await filter('bunt'), await filter('weiss')].join();
  await thema('dunkel'); await bis(async () => await alle() === 'true,false,false', 'dunkel'); await thema('hell'); await bis(async () => await alle() === 'false,false,true', 'hell');
  await welt('#7b00ff'); await g.L("L => { const t = L.haupt.modell.tabs().find(t => t.url.endsWith('/schwarz')); L.letztes.aktiviere(t.id); }"); await bis(async () => await filter('schwarz') === true, 'gewaehlter Tab mit heller Schrift'); await welt('#ffd43b'); await bis(async () => await filter('schwarz') === false, 'gewaehlter Tab mit dunkler Schrift'); await welt(null);
});
test('Eigene Seiten tragen die Farbe des Bereichs, auch wenn sie sich aendert', async () => {
  await welt('#0f6bff'); const v = await g.oeffne('pr01ect://verlauf/'), e = await g.oeffne('pr01ect://einstellungen/'), x = await g.oeffne('pr01ect://easel/'); for (const id of [v, e, x]) await bis(async () => await farbe(id) === '#0f6bff', 'blau');
  await welt('#e0245e'); for (const id of [v, e, x]) await bis(async () => await farbe(id) === '#e0245e', 'rot'); await thema('dunkel'); await bis(() => g.js(e, "document.documentElement.classList.contains('dunkel') && getComputedStyle(document.body).backgroundColor === 'rgb(21, 14, 32)'"), 'dunkel'); await thema('hell'); await bis(() => g.js(e, "getComputedStyle(document.body).backgroundColor === 'rgb(255, 255, 255)'"), 'hell');
  await welt(null); await bis(async () => await farbe(e) === '#7b00ff', 'Standard');
});
test('Keine Fehler im Protokoll', () => assert.deepEqual(g.fehler, []));
