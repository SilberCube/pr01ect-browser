// Video-Tempo je Webseite und Lautstaerke je Tab. Das Tempo setzt web.cjs in jedem Rahmen, die Lautstaerke laeuft in der Welt der Seite.
import { hauptdomain } from '../kern/schutz.js'; import { hostVon } from '../kern/adresse.js'; import { lautstaerke } from './skripte.js';
export const TEMPI = [1, 1.25, 1.5, 1.75, 2, 2.5, 3], STUFEN = [100, 75, 50, 25, 10];
export const MEDIEN_BEFEHLE = [['tempo', 'Video-Tempo wählen', 0, 0, 'geschwindigkeit schneller speed'], ['schneller', 'Video schneller', 0, 0, 'tempo geschwindigkeit speed'], ['langsamer', 'Video langsamer', 0, 0, 'tempo geschwindigkeit speed'], ['leiser', 'Tab leiser', 0, 0, 'ton lautstärke volume'], ['lauter', 'Tab lauter', 0, 0, 'ton lautstärke volume']];
export function medienEin(L) {
  const sp = L.speicher, alle = sp.lies('tempo', {}), web = u => /^https?:/.test(u ?? ''), ort = u => hauptdomain(u) || hostVon(u), von = ktx => ktx?.privat ? (ktx.tempo ??= {}) : alle, rahmen = w => w.mainFrame?.framesInSubtree ?? [...(w.rahmen?.values() ?? [])];
  const zahl = n => String(n).replace('.', L.buch ? '.' : ',') + 'x', lauf = (f, id) => L.ansichten.lauf(id ?? f.vorn);
  Object.assign(L, {
    tempoVon(ktx, url) { if (!web(url)) return 1; const t = von(ktx), o = ort(url); return Object.hasOwn(t, o) ? t[o] : 1; },
    // Alle offenen Tabs derselben Webseite ziehen mit
    setzeTempo(ktx, url, r) {
      if (!web(url) || !TEMPI.includes(r)) return; const o = ort(url), t = von(ktx); if (r === 1) delete t[o]; else t[o] = r; if (!ktx.privat) sp.schreib('tempo', t);
      for (const l of L.ansichten.m.values()) { const w = l.ktx === ktx && web(l.url) && ort(l.url) === o && L.ansichten.wc(l.id); if (w) for (const x of rahmen(w)) try { x.send('web:tempo', r); } catch { /* Rahmen gerade weg */ } } L.sende();
    },
    tempoMenue(l) { const jetzt = L.tempoVon(l.ktx, l.url); return TEMPI.map(r => ({ label: r === 1 ? 'Normal' : zahl(r), type: 'radio', checked: r === jetzt, click: () => L.setzeTempo(l.ktx, l.url, r) })); },
    lautMenue(f, l) { return STUFEN.map(n => ({ label: `${n} %`, type: 'radio', checked: n === (l.laut ?? 100), click: () => L.setzeLaut(f, l, n) })); },
    async setzeLaut(f, l, n) {
      const w = L.ansichten.wc(l.id); if (!w || l.intern) return; l.laut = n; if (l.stumm) { l.stumm = false; w.setAudioMuted(false); } L.sende(); const da = await Promise.all(rahmen(w).map(x => x.executeJavaScript(lautstaerke(n / 100)).catch(() => 0)));
      f.meldung(l.audio && !da.some(x => x > 0) ? 'Diese Seite mischt ihren Ton selbst. Hier hilft nur Stummschalten.' : `Lautstärke dieses Tabs: ${n} %`);
    },
  });
  // Medienanzeige in der Leiste: fuer einzelne Webseiten aus. Im privaten Fenster gilt die Wahl nur dort
  const stille = sp.lies('medienStill', []), still = ktx => ktx?.privat ? (ktx.medienStill ??= []) : stille;
  Object.assign(L, {
    medienStill: (ktx, url) => web(url) && still(ktx).includes(ort(url)),
    setzeMedienStill(ktx, url, an) { if (!web(url)) return; const l = still(ktx), o = ort(url), i = l.indexOf(o); if (an && i < 0) l.push(o); else if (!an && i >= 0) l.splice(i, 1); if (!ktx.privat) sp.schreib('medienStill', l); L.sende(); },
  });
  L.o.medienMenue = (f, id) => { const l = L.ansichten.lauf(id), url = l?.url; if (!l?.medien) return; f.menue([{ label: l.medien === 'laeuft' ? 'Anhalten' : 'Weiter abspielen', click: () => L.o.medien(f, id) }, { label: l.stumm ? 'Ton einschalten' : 'Stummschalten', click: () => L.a.stumm(f, id) },
    web(url) && { type: 'separator' }, web(url) && { label: `Auf ${ort(url)} nicht mehr anzeigen`, click: () => { L.setzeMedienStill(l.ktx, url, true); f.meldung('Zurückholen kannst du die Anzeige per Rechtsklick auf den Tab.'); } }]); };
  const tempoSchritt = d => f => { const l = lauf(f); if (!web(l?.url)) return; const i = TEMPI.indexOf(L.tempoVon(l.ktx, l.url)), r = d ? TEMPI[Math.max(0, Math.min(TEMPI.length - 1, i + d))] : 1; L.setzeTempo(l.ktx, l.url, r); f.meldung(r === 1 ? 'Video-Tempo: normal' : `Video-Tempo: ${zahl(r)}`); };
  const lautSchritt = d => f => { const l = lauf(f); if (l && !l.intern) return L.setzeLaut(f, l, STUFEN[Math.max(0, Math.min(STUFEN.length - 1, STUFEN.indexOf(l.laut ?? 100) + d))]); };
  Object.assign(L.a, { tempo(f) { const l = lauf(f); web(l?.url) ? f.menue(L.tempoMenue(l)) : f.meldung('Das geht nur auf einer Webseite.'); }, schneller: tempoSchritt(1), langsamer: tempoSchritt(-1), tempoNormal: tempoSchritt(0), leiser: lautSchritt(1), lauter: lautSchritt(-1) });
}
