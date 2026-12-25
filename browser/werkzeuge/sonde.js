// Sonde: Was passiert auf diesem System rund um Rechtsklick-Menue und Tastatur nach einem Seitenabsturz? Schreibt nur ein Protokoll.
import { starte, server, pause } from './start.js';
const s = await server({ '/': '<title>da</title><h1>Hallo</h1>' }), g = await starte(); await g.L("L => L.setze('eingerichtet', true)");
await g.L("(L, _, e) => { const p = L.prot = [], t0 = Date.now(), f = L.letztes, s = (...a) => p.push([Date.now() - t0, ...a].join(' ')); for (const x of ['focus', 'blur']) { f.win.on(x, () => s('fenster', x)); f.ui.on(x, () => s('ui', x)); f.overlay.webContents.on(x, () => s('overlay', x)); } for (const n of ['oeffne', 'schliesseOverlay', 'menue', 'seitenmenue', 'fokus', 'deckeRand', 'randBereit']) { const alt = f[n]; f[n] = function (...a) { s(n, n === 'oeffne' ? a[0] : '', f.modus?.art ?? ''); return alt.apply(this, a); }; } L.sag = s; e.app.on('web-contents-created', (_, w) => { s('neu', w.id); w.on('focus', () => s('wc', w.id, 'focus')); w.on('context-menu', () => s('wc', w.id, 'context-menu')); }); }");
const zeig = async n => console.log('SONDE', n, JSON.stringify(await g.L("L => { const p = L.prot.splice(0); return { modus: L.letztes.modus?.art ?? null, vorn: L.letztes.win.isFocused(), ui: L.letztes.ui.isFocused(), p } }")));
for (let i = 0; i < 4; i++) {
  const id = await g.oeffne(s.url('m' + i)); await pause(400); await zeig('offen'); await g.L("(L, i) => { const w = L.ansichten.wc(i); for (const type of ['mouseDown', 'mouseUp']) w.sendInputEvent({ type, x: 500, y: 400, button: 'right', clickCount: 1 }); }", id); await pause(1200); await zeig('rechtsklick'); await g.taste('Escape'); await pause(500); await zeig('escape');
  await g.L('(L, i) => { L.ansichten.wc(i).focus(); L.ansichten.wc(i).forcefullyCrashRenderer(); }', id); await pause(1500); await zeig('absturz');
}
await g.zu(); process.exit(0);
