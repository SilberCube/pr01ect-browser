// Webseiten abdunkeln: je Website ueber das Rechtsklick-Menue, auf Wunsch fuer alle, immer oder nur abends.
import { hostVon } from '../kern/adresse.js'; import { boostLeer, dunkelFuer, dunkelSonst } from '../kern/boost.js';
const UHR = /^([01]\d|2[0-3]):[0-5]\d$/, web = u => /^https?:/.test(u ?? '');
export const NACHT_STANDARD = { dunkelWann: 'einzeln', dunkelVon: '20:00', dunkelBis: '07:00', dunkelArt: 'umkehren', dunkelHell: 100, dunkelDimm: 70, dunkelBilder: false };
export const NACHT_ERLAUBT = { dunkelWann: v => ['einzeln', 'abends', 'immer'].includes(v), dunkelVon: v => UHR.test(v), dunkelBis: v => UHR.test(v), dunkelArt: v => ['umkehren', 'dimmen'].includes(v), dunkelHell: v => v >= 30 && v <= 100, dunkelDimm: v => v >= 30 && v <= 100 };
export const NACHT_BEFEHLE = [['abdunkeln', 'Seite abdunkeln ein oder aus', 0, 0, 'dunkel nacht dark mode dimmen'], ['dunkelEinst', 'Abdunkeln einstellen', 0, 0, 'dunkel nacht dark mode abends']];
export function nachtEin(L) {
  let stand = dunkelSonst(L.einst); const alle = () => { for (const l of L.ansichten.m.values()) L.ansichten.boostAnwenden(l); };
  Object.assign(L, {
    dunkel: l => !l.intern && web(l.url) && dunkelFuer(L.boostVon(l.ktx, hostVon(l.url)), L.einst),
    // Jede Minute und nach jeder Aenderung. Nur wenn sich etwas tut, werden die offenen Seiten angefasst
    dunkelPruefen(immer) { const n = dunkelSonst(L.einst); if (n === stand && !immer) return; stand = n; alle(); L.sende(); },
    boostLege(ktx, h, w) { if (w?.dunkel === false && L.einst.dunkelWann === 'einzeln') { w = { ...w }; delete w.dunkel; } const x = boostLeer(w) ? null : w; if (ktx.privat) (ktx.boosts ??= {})[h] = x; else L.speicher.boostSpeichern(h, x); for (const l of L.ansichten.m.values()) if (hostVon(l.url ?? '') === h) L.ansichten.boostAnwenden(l); L.sende(); },
  });
  Object.assign(L.a, {
    abdunkeln(f, l) { l = l?.url ? l : L.ansichten.lauf(f.vorn); if (!l || l.intern || !web(l.url)) return f.meldung('Abdunkeln geht nur auf Webseiten.'); const h = hostVon(l.url), soll = !L.dunkel(l), { dunkel, ...b } = L.boostVon(l.ktx, h) ?? {}; l.boostVorschau = null; L.boostLege(l.ktx, h, soll === dunkelSonst(L.einst) ? b : { ...b, dunkel: soll }); if (soll) f.meldung('Seite abgedunkelt', { text: 'Einstellen', ruf: 'dunkelEinst' }); },
    dunkelEinst(f) { L.oeffne('pr01ect://einstellungen/#abdunkeln', { fenster: f }); },
  });
}
