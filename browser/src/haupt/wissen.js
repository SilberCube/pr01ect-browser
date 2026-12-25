// Der Browser, der sich erinnert: Markierungen, Quellen, Faden, Zeitreise. Dazu Klicken ohne Maus.
import { clipboard, ClipboardItem, dialog, app } from 'electron'; import fs from 'node:fs'; import path from 'node:path';
import { Gedaechtnis, ohneAnker, FARBEN_M } from '../kern/gedaechtnis.js'; import { quelle, beleg, ohneHtml, bibtex, ris, wordQuellen, STILE } from '../kern/zitat.js'; import { QUELLE, MARKEN, MARKEN_CSS, TASTENKLICK } from './skripte.js';
const reich = (text, html) => clipboard.write([new ClipboardItem({ 'text/plain': text, 'text/html': html })]).catch(() => clipboard.writeText(text));
const web = u => /^https?:/.test(u ?? '');
export function wissenEin(L) {
  const G = L.gedaechtnis = new Gedaechtnis(L.speicher), S = (id, code) => L.ansichten.skript(id, code), wcVon = f => L.ansichten.wc(f.vorn), lauf = f => L.ansichten.lauf(f.vorn);
  const alt = L.speicher.verlaufLoeschen.bind(L.speicher); L.speicher.verlaufLoeschen = (o = {}) => { const url = o.id ? L.speicher.q('select url from verlauf where id=?').get(o.id)?.url : undefined; alt(o); G.vergiss(o.id ? { url: url ?? '-' } : o); L.speicher.leereWal(); };

  // --- Markierungen
  Object.assign(L, {
    async markenZeigen(l) {
      const wc = l.view?.webContents; if (!wc || wc.isDestroyed() || l.intern || l.ktx.privat || !web(l.url)) return; const m = G.marken(l.url), url = l.url; if (!m.length && !l.marken) return; l.marken = m.length; if (l.markenCss !== wc.id + url) { l.markenCss = wc.id + url; await wc.insertCSS(MARKEN_CSS).catch(() => {}); }
      if (l.url !== url) return; await S(l.id, `${MARKEN};pr01ectMarken.setze(${JSON.stringify(m.map(({ id, text, vor, nach, farbe }) => ({ id, text, vor, nach, farbe })))})`); if (l.markenSprung) { const s = l.markenSprung; l.markenSprung = null; for (let i = 0; i < 12; i++) { if (await S(l.id, `pr01ectMarken.zeige(${JSON.stringify(s)})`)) break; await new Promise(r => setTimeout(r, 500)); if (l.url !== url) break; } }
    },
    async markiere(l, farbe = L.speicher.lies('markenFarbe', 'gelb'), text = '') {
      if (l.ktx.privat || !web(l.url)) return null; const a = await S(l.id, `${MARKEN};pr01ectMarken.auswahl()`) ?? (text ? { text } : null); if (!a?.text?.trim()) return null; const id = G.markiere({ url: l.url, titel: L.ansichten.wc(l.id)?.getTitle() ?? '', ...a, farbe }); L.speicher.schreib('markenFarbe', farbe); await this.markenZeigen(l); return id;
    },
    // Liegt unter diesem Punkt eine Markierung? x und y in Fensterpunkten der Seite
    async markeBei(l, x, y) { if (!l.marken) return null; const z = L.ansichten.wc(l.id)?.getZoomFactor() ?? 1, id = await S(l.id, `globalThis.pr01ectMarken?.bei(${x / z},${y / z})`); return id ? G.marke(id) ?? null : null; },
    // Eine Seite fuehrte zur naechsten. Getippte Adressen beginnen einen neuen Faden, Zurueck und Vor zaehlen nicht.
    spurNach(l, url) { if (l.ktx.privat || l.intern || !L.einst.faden) { l.spurAlt = null; return; } if (!web(url)) return; const u = ohneAnker(url), von = l.herkunft ?? (l.getippt ? null : l.spurAlt); l.herkunft = null; l.getippt = false; l.warDa ??= new Set(); if (von && !l.warDa.has(u)) G.spur(von, u); l.warDa.add(u); if (l.warDa.size > 500) l.warDa.clear(); l.spurAlt = u; },
  });
  const FARBNAME = { gelb: 'Gelb', gruen: 'Grün', blau: 'Blau', rosa: 'Rosa' };
  L.markenMenue = (f, l, text, marke) => l.ktx.privat || l.intern || !web(l.url) ? [] : [
    text && { label: 'Markieren', submenu: FARBEN_M.map(k => ({ label: FARBNAME[k], click: () => L.markiere(l, k, text) })) }, marke && { label: 'Notiz zur Markierung', click: () => L.a.markeNotiz(f, marke.id) }, marke && { label: 'Markierung entfernen', click: async () => { G.markeWeg(marke.id); await L.markenZeigen(l); } }].filter(Boolean);
  Object.assign(L.a, {
    async markiere(f) { const l = lauf(f); if (!l || l.intern) return; if (l.ktx.privat) return f.meldung('Im privaten Fenster wird nichts gemerkt.'); f.meldung(await L.markiere(l) ? 'Markiert. Alle findest du unter Markierungen.' : 'Wähl zuerst Text auf der Seite aus.'); },
    markierungen(f) { L.oeffne('pr01ect://markierungen/', { fenster: f }); }, quellen(f) { L.oeffne('pr01ect://quellen/', { fenster: f }); }, faden(f) { L.oeffne('pr01ect://faden/', { fenster: f }); }, zeitreise(f) { G.halteFest(L.haupt.modell.z); L.oeffne('pr01ect://zeitreise/', { fenster: f }); },
    wegHierher(f) { const t = f.ktx.modell.tab(f.aktiv); if (!t || !web(t.url) || f.ktx.privat) return; L.oeffne('pr01ect://faden/?u=' + encodeURIComponent(ohneAnker(t.url)), { fenster: f }); },
    async markeNotiz(f, id) { const m = G.marke(id); if (!m) return; const r = await L.dialog(f, { titel: 'Notiz zur Markierung', text: m.text.length > 160 ? m.text.slice(0, 160) + '…' : m.text, felder: [['notiz', 'Notiz', 'text', m.notiz]], ja: 'Speichern' }); if (r) G.markeAendern(id, { notiz: r.notiz.trim() }); },
    // Ein Griff: Quelle merken und fertigen Beleg kopieren, in Word bleibt Kursives kursiv
    async zitiere(f) {
      const l = lauf(f); if (!l || !web(l.url)) return; const r = await S(l.id, QUELLE); if (!r) return f.meldung('Diese Seite verrät keine Angaben für eine Quelle.'); const q = quelle({ ...r, url: r.url || l.url }), h = beleg(q, L.einst.zitatStil); await reich(ohneHtml(h), `<span>${h}</span>`);
      if (!l.ktx.privat) G.quelleRein(q); f.meldung(`Quelle kopiert (${STILE[L.einst.zitatStil]})`, l.ktx.privat ? null : { text: 'Alle Quellen', ruf: 'quellen' }); return ohneHtml(h);
    },
    // Tasten statt Maus: Buchstaben erscheinen, der getippte wird geklickt. Mit Umschalt in neuem Tab.
    async tastenklick(f) { const l = lauf(f), wc = wcVon(f); if (!wc || l.klickt) return; if (l.fehler) return; const n = await S(l.id, TASTENKLICK); if (!n) return f.meldung('Hier gibt es nichts zu klicken.'); l.klickt = { zeit: Date.now(), wc: wc.id }; wc.focus(); },
  });
  // Von der Tastenbehandlung gerufen, solange Buchstaben auf der Seite stehen. true = Taste verbraucht
  L.klickTaste = (l, i) => {
    const wc = L.ansichten.wc(l.id); if (!l.klickt || l.klickt.wc !== wc?.id) { l.klickt = null; return false; } if (i.type !== 'keyDown') return true; if (/^(Shift|Control|Alt|Meta)$/.test(i.key)) return true; const ende = () => { l.klickt = null; S(l.id, 'globalThis.pr01ectKlick?.weg()'); };
    if (i.control || i.alt || i.meta || i.key === 'Escape' || i.key === 'Tab') { ende(); return i.key === 'Escape'; } const c = i.key === 'Backspace' ? 'weg' : /^[a-z]$/i.test(i.key) ? i.key.toUpperCase() : null; if (!c) { ende(); return i.key === ' '; }
    const p = (l.klickReihe ?? Promise.resolve()).then(async () => { if (!l.klickt) return; const r = await S(l.id, `globalThis.pr01ectKlick?.taste(${JSON.stringify(c)})`); if (r === null || r === undefined) l.klickt = null; if (!r?.fertig) return; l.klickt = null; l.eingabe = Date.now(); if (r.feld || wc.isDestroyed()) return; if (i.shift && web(r.link)) return void L.oeffne(r.link, { von: l.id, hinten: true }); const z = wc.getZoomFactor(), o = { x: Math.round(r.x * z), y: Math.round(r.y * z), button: 'left', clickCount: 1 }; wc.sendInputEvent({ type: 'mouseMove', x: o.x, y: o.y }); wc.sendInputEvent({ type: 'mouseDown', ...o }); wc.sendInputEvent({ type: 'mouseUp', ...o }); }); l.klickReihe = p.catch(() => {}); return true;
  };

  // --- Fuer die eigenen Seiten
  const nichts = l => l.ktx.privat, sichere = async (l, name, art, text) => { const r = await dialog.showSaveDialog(L.fensterVon(l.id)?.win, { defaultPath: path.join(app.getPath('documents'), name + '.' + art), filters: [{ name: art.toUpperCase(), extensions: [art] }] }); if (r.canceled) return false; fs.writeFileSync(r.filePath, text); return true; };
  const md = l => { const s = new Map(); for (const m of l) { if (!s.has(m.url)) s.set(m.url, []); s.get(m.url).push(m); } return [...s].map(([u, x]) => `## [${(x[0].titel || u).replace(/[[\]]/g, '')}](${u})\n\n${x.sort((a, b) => a.zeit - b.zeit).map(m => `> ${m.text.replace(/\s*\n\s*/g, ' ')}\n${m.notiz ? `\n${m.notiz}\n` : ''}`).join('\n')}`).join('\n\n') + '\n'; };
  const offen = () => new Set(L.haupt.modell.tabs().map(t => t.url)), imTab = (l, url, neu) => L.oeffne(url, { von: neu ? undefined : l.id, fenster: L.fensterVon(l.id) });
  Object.assign(L.s, {
    marken(l, t) { return nichts(l) ? [] : G.markenAlle(String(t ?? '')); }, markeAendern(l, id, w) { G.markeAendern(String(id), w ?? {}); for (const x of L.ansichten.m.values()) if (x.marken) L.markenZeigen(x); }, markeWeg(l, id) { G.markeWeg(String(id)); for (const x of L.ansichten.m.values()) if (x.marken) L.markenZeigen(x); },
    markeOeffnen(l, id) { const m = G.marke(String(id)); if (!m) return; const t = L.haupt.modell.tabs().find(t => ohneAnker(t.url) === m.url), k = t ? t.id : imTab(l, m.url), x = L.ansichten.lauf(k); if (x) x.markenSprung = m.id; if (t) { L.fensterVon(l.id)?.aktiviere(k); const y = L.ansichten.lauf(k); if (y) { y.markenSprung = m.id; if (!y.laedt) L.markenZeigen(y); } } },
    markenKopieren(l, t) { const x = G.markenAlle(String(t ?? '')); clipboard.writeText(md(x)); return x.length; }, markenSichern(l, t) { return sichere(l, 'Markierungen', 'md', md(G.markenAlle(String(t ?? '')))); },
    quellen(l) { return nichts(l) ? { liste: [], stile: [] } : { stil: L.einst.zitatStil, stile: Object.entries(STILE), liste: G.quellen().map(q => ({ ...q, beleg: beleg(q, L.einst.zitatStil) })) }; }, quelleStil(l, s) { return L.setze('zitatStil', s); }, quelleWeg(l, id) { G.quelleWeg(String(id)); },
    quelleAendern(l, id, w) { const o = {}; for (const k of ['titel', 'jahr', 'in', 'band', 'heft', 'seiten', 'verlag', 'doi']) if (typeof w?.[k] === 'string') o[k] = w[k].trim().slice(0, 1000); if (o.jahr !== undefined) o.datum = o.jahr; if (typeof w?.autoren === 'string') o.autoren = w.autoren.split(/;\s*/).map(s => s.trim()).filter(Boolean).slice(0, 60).map(s => s.includes(',') ? { n: s.split(/,\s*/)[0], v: s.split(/,\s*/)[1] ?? '' } : { org: s }); G.quelleAendern(String(id), o); },
    quellenKopieren(l, id) { const q = G.quellen().filter(q => !id || q.id === id), h = q.map(x => beleg(x, L.einst.zitatStil)), s = L.einst.zitatStil === 'ieee' && !id ? h.map((x, i) => `[${i + 1}] ${x}`) : id ? h : [...h].sort((a, b) => ohneHtml(a).localeCompare(ohneHtml(b), 'de')); reich(s.map(ohneHtml).join('\n'), s.map(x => `<p>${x}</p>`).join('')); return s.length; },
    quellenSichern(l, art) { const q = G.quellen(); return { bib: () => sichere(l, 'Quellen', 'bib', bibtex(q)), ris: () => sichere(l, 'Quellen', 'ris', ris(q)), xml: () => sichere(l, 'Quellen für Word', 'xml', wordQuellen(q)) }[art]?.() ?? false; }, bibtexKopieren(l, id) { clipboard.writeText(bibtex(G.quellen().filter(q => q.id === id))); },
    faden(l, { tag, url } = {}) { if (nichts(l)) return { privat: true }; if (url) return { weg: G.weg(String(url)) }; const tage = G.spurTage(), t = tage.includes(tag) ? tag : tage[0]; if (!t) return { tage, faeden: [] }; const s = new Date(t + 'T00:00:00').getTime(), e = new Date(s); e.setDate(e.getDate() + 1); return { tage, tag: t, faeden: G.faeden(s, e.getTime()) }; },
    fadenAuf(l, urls, name) { if (nichts(l)) return; const u = (Array.isArray(urls) ? urls : []).filter(web).slice(0, 60); if (!u.length) return; const f = L.fensterVon(l.id), b = f.b, ids = u.map(x => L.haupt.modell.tabNeu({ bereich: b.id, url: x, titel: G.seite(x).titel ?? '' }).id); const o = L.haupt.modell.ordnerNeu(b.id, String(name || 'Faden').slice(0, 60), ids, 'heute'); L.sende(); f.meldung(`${ids.length} Seiten liegen als Gruppe in der Seitenleiste`); return o.id; },
    zeitpunkte(l) { return nichts(l) ? [] : G.zeitpunkte(); }, zeitpunkt(l, z) { if (nichts(l)) return null; const p = G.zeitpunkt(+z), o = offen(); if (!p) return null; for (const b of p.bereiche) { b.da = !!L.haupt.modell.bereich(b.id); b.tabs = b.tabs.map(([url, titel, ort]) => ({ url, titel, ort, icon: G.seite(url).icon ?? null, offen: o.has(url) })); } return p; },
    // Holt Tabs von damals dazu, geschlossen wird nichts. nur = eine Seite oder ein Bereich
    zeitHolen(l, z, { bereich, url } = {}) {
      if (nichts(l)) return 0; const p = G.zeitpunkt(+z), M = L.haupt.modell, o = offen(), f = L.fensterVon(l.id); if (!p) return 0; let n = 0, letzter; for (const b of p.bereiche) { if (bereich && b.id !== bereich) continue; let t = b.tabs.filter(x => !o.has(x[0]) && (!url || x[0] === url)); if (!t.length) continue; let ziel = M.bereich(b.id); if (!ziel) { ziel = M.bereichNeu({ name: b.name, farbe: b.farbe }); if (b.welt) M.bereichAendern(ziel.id, { welt: b.welt }); } for (const [u, titel, ort] of [...t].reverse()) { letzter = M.tabNeu({ bereich: ziel.id, url: u, titel, ort: ort === 'heute' ? 'heute' : ort }); letzter.icon = G.seite(u).icon ?? null; o.add(u); n++; } }
      if (url && letzter) f?.aktiviere(letzter.id); L.fensterNeu(); return n;
    },
  });
  const pflege = L.pflege.bind(L); L.pflege = async (...a) => { G.halteFest(L.haupt.modell.z); return pflege(...a); }; setTimeout(() => { try { G.halteFest(L.haupt.modell.z); } catch { /* schon beendet */ } }, 5000).unref?.();
}
export const WISSEN_STANDARD = { zitatStil: 'din', faden: true }, WISSEN_ERLAUBT = { zitatStil: v => Object.hasOwn(STILE, v) };
export const WISSEN_BEFEHLE = [
  ['tastenklick', 'Klicken ohne Maus', 0, 0, 'tastatur links hints buchstaben'], ['markiere', 'Ausgewählten Text markieren', 0, 0, 'highlight textmarker'], ['markierungen', 'Markierungen ansehen', 0, 0, 'highlights notizen textmarker'], ['zitiere', 'Quelle kopieren (Beleg für diese Seite)', 0, 0, 'zitieren citation literatur bibtex word'], ['quellen', 'Quellen ansehen und ausgeben', 0, 0, 'literatur bibtex zitat word'], ['faden', 'Faden: welche Seite führte wohin', 0, 0, 'karte recherche verlauf baum'], ['wegHierher', 'Wie bin ich auf diese Seite gekommen?', 0, 0, 'faden herkunft'], ['zeitreise', 'Zeitreise: Tabs von gestern oder letzter Woche', 0, 0, 'früher zurückdrehen wiederherstellen'],
];
