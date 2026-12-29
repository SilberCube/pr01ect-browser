// Das Notizbuch am Handy: dieselbe Logik wie am Rechner. Anders sind nur Druck, das Zeichnen von PDF-Blaettern und der Abgleich im WLAN (anbindung.js).
import { NOTIZ_BEFEHLE as ALLE, notizenEin as basis } from '@browser/haupt/notizen.js'; import { app, session, WebContentsView } from '../schicht/electron.js'; import { ruf } from '../schicht/nativ.js'; import fs from 'node:fs'; import path from 'node:path';
const WEG = new Set(['notizDaneben', 'notizFenster']); export const NOTIZ_BEFEHLE = ALLE.filter(b => !WEG.has(b[0]));
// Ausgabe: Die fertige Seite geht als Datei an eine eigene Sitzung von Gecko, die macht daraus ein PDF oder druckt sie
class Drucker {
  constructor(L, n) { const tu = async f => { const p = path.join(app.getPath('temp'), `notizdruck-${n}.html`), v = new WebContentsView({ webPreferences: { session: session.fromPartition('privat-notizdruck') } }), w = v.webContents; try { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, L.notizBilderEin(L.notizDruck(n))); await Promise.race([w.loadURL('file://' + p), new Promise((_, nein) => setTimeout(() => nein(Error('Zeit')), 30_000))]); return await f(w); } finally { w.close(); fs.rmSync(p, { force: true }); } };
    this.webContents = { getURL: () => 'pr01ect://notizdruck/?i=' + n, printToPDF: () => tu(w => w.printToPDF()), print: (o, cb) => { tu(w => new Promise(r => w.print(o, r))).then(cb, e => { console.error('Notiz drucken:', e.message); cb(false); }); } }; }
  async loadURL() {} destroy() {}
}
// PDF-Blaetter zeichnet ein Rahmen ohne eigenen Ursprung: Ein boesartiges PDF kommt dort weder an die App noch ans Netz. Er bekommt nur dieses eine PDF und die Schriftdateien der Bibliothek.
const TEIL = { cMapUrl: 'cmaps', standardFontDataUrl: 'standard_fonts', wasmUrl: 'wasm', iccUrl: 'iccs' };
const zeichner = async (L, i, tu) => {
  const e = document.createElement('iframe'), { port1: P, port2 } = new MessageChannel(), offen = new Map(); let nr = 0; e.setAttribute('sandbox', 'allow-scripts'); e.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden';
  const gib = async d => d.was === 'quelle' ? L.notizQuelle(i) : Object.hasOwn(TEIL, d.was) && /^[\w.+-]{1,80}$/.test(d.name) ? fetch(`/s/lib/${TEIL[d.was]}/${d.name}`).then(async r => r.ok ? new Uint8Array(await r.arrayBuffer()) : null) : null;
  P.onmessage = async ({ data: d }) => { if (d.frage) { const b = await gib(d).catch(() => null); return P.postMessage({ antwort: d.frage, b: b && new Uint8Array(b) }); } const o = offen.get(d.nr); offen.delete(d.nr); if (o) d.fehler ? o.nein(Error(d.fehler)) : o.ok(d.w); };
  try { await new Promise((ok, nein) => { e.onload = ok; setTimeout(() => nein(Error('Zeit')), 20_000); e.src = '/s/notizblatt/'; document.body.append(e); }); e.contentWindow.postMessage('los', '*', [port2]);
    return await tu(c => new Promise((ok, nein) => { const m = /^blatt\.(auf|seite)\((.*)\)$/s.exec(c), k = ++nr; offen.set(k, { ok, nein }); setTimeout(() => { if (offen.delete(k)) nein(Error('Zeit')); }, 90_000); P.postMessage({ nr: k, f: m[1], a: JSON.parse(m[2]) }); })); } finally { P.close(); e.remove(); }
};
export function notizenEin(L) {
  L.NotizDrucker = class extends Drucker { constructor(n) { super(L, n); } }; L.notizZeichner = (i, tu) => zeichner(L, i, tu); basis(L);
  // Auf dem kleinen Schirm steht das Notizbuch immer allein
  L.a.notizDaneben = (f, z) => L.a.notizen(f, z); delete L.a.notizFenster; L.notizMenue = f => [['Notizbuch öffnen', 'notizen'], ['Neue Notizseite', 'notizNeu'], ['Aufgaben', 'aufgaben']].map(([label, n]) => ({ label, click: () => L.a[n](f) }));
  L.s.notizTastatur = () => { ruf('tastaturAuf'); };
}
