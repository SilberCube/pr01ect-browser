// Frag dein Logbuch und Zusammenfassen in fuenf Saetzen
import { clipboard } from 'electron'; import { stichworte, zeitraum, suche, finde, frageAuftrag, fuenfAuftrag, kuerze } from '../kern/frage.js'; import { kernsaetze } from '../kern/sprache.js';
export function fragenEin(L) {
  const laeuft = new Map(), sende = (l, d) => { const w = L.ansichten.wc(l.id); if (w && !w.isDestroyed()) w.send('ereignis', d); }, frei = l => { if (l.ktx.privat) throw Error('verboten'); };
  Object.assign(L.a, {
    fragen(f) { if (f.ktx.privat) return f.meldung('Im privaten Fenster gibt es kein Logbuch.'); L.oeffne('pr01ect://frag/', { fenster: f }); },
    async fuenf(f) { const w = f.aktiv && L.ansichten.wc(f.aktiv), url = L.ansichten.lauf(f.aktiv)?.url; if (!w || !/^https?:/.test(url)) return f.meldung('Hier gibt es keine Webseite zum Zusammenfassen.'); if (!L.denken.da) { if (!await L.denken.bereit(f)) return; if (L.ansichten.lauf(f.aktiv)?.url !== url) return; }
      const text = await L.ansichten.skript(f.aktiv, `(()=>{try{${L.ansichten.leseCode};const a=new Readability(document.cloneNode(true)).parse();if(a?.textContent?.length>600)return a.textContent}catch{}return document.body.innerText})()`) ?? ''; if (text.trim().length < 400) return f.meldung('Hier steht zu wenig Text für eine Zusammenfassung.');
      f.oeffne('fuenf', { titel: w.getTitle(), minuten: Math.max(1, Math.round(text.split(/\s+/).length / 220)) }); const m = f.modus, sag = d => { if (f.modus === m && !f.win.isDestroyed()) f.overlay.webContents.send('ereignis', { art: 'fuenf', ...d }); }; m.beiSchluss = () => L.denken.stopp();
      try { const r = await L.denken.frage(fuenfAuftrag(w.isDestroyed() ? '' : w.getTitle(), kuerze(text, L.denken.zeichen ?? 14000, kernsaetze), L.einst.oberflaeche), { max: 420, bei: d => sag({ text: d.text, gelesen: d.gelesen }) }); if (!r.text.trim()) throw Error(f.modus === m ? 'leere Antwort' : 'beendet'); sag({ text: r.text, fertig: true }); return r.text; } catch (e) { if (e.message !== 'beendet') console.error('Denker:', e.message); sag({ fehler: true, liste: kernsaetze(text), fertig: true }); } },
  });
  L.o.fuenfKopie = (f, t) => { clipboard.writeText(String(t).slice(0, 5000)); f.schliesseOverlay(); f.meldung('Zusammenfassung kopiert'); };
  Object.assign(L.s, {
    // Sucht sofort und antwortet, wenn das Modell da ist, Stueck fuer Stueck ueber 'ereignis'
    async fragStelle(l, frage) {
      frei(l); frage = String(frage).trim().slice(0, 400); const nr = (laeuft.get(l.id) ?? 0) + 1; laeuft.set(l.id, nr); const w = stichworte(frage), z = zeitraum(frage), stellen = w.length ? finde(L.speicher.gelesen(suche(w), z), w) : []; const denkt = stellen.length > 0 && L.denken.da;
      if (denkt) (async () => { try { const r = await L.denken.frage(frageAuftrag(frage, stellen, L.einst.oberflaeche), { max: 260, temperatur: .1, bei: d => { if (laeuft.get(l.id) === nr) sende(l, { art: 'frag', ...d, nr, fertig: false }); } }); if (laeuft.get(l.id) === nr) sende(l, { art: 'frag', nr, text: r.text, fertig: true, fehler: !r.text.trim() && r.warum !== 'ersetzt' }); } catch (e) { if (e.message !== 'beendet') console.error('Denker:', e.message); if (laeuft.get(l.id) === nr) sende(l, { art: 'frag', nr, fehler: true, fertig: true }); } })();
      return { nr, worte: w, stellen: stellen.map(({ wert, ...s }) => s), denkt, zeit: z && w.length ? z : null, an: L.einst.logbuch };
    }, fragStopp(l) { laeuft.set(l.id, (laeuft.get(l.id) ?? 0) + 1); L.denken.stopp(); },
  });
}
