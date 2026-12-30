// Zustand des Browsers als reine Daten: Bereiche, Tabs, Ordner, geteilte Ansichten, Archiv.
// Kein Electron hier drin, damit jede Regel ohne Fenster testbar ist.
import { randomUUID } from 'node:crypto';

export const FARBEN = ['violett', 'tanne', 'ziegel', 'hafen', 'senf', 'pflaume', 'fjord', 'moos', 'graphit'];
export const farbeOk = f => FARBEN.includes(f) || /^#[0-9a-f]{6}$/i.test(f ?? '');
const id = () => randomUUID().slice(0, 8);
const ARCHIV_MAX = 2000;

export class Modell {
  constructor(zustand, geaendert = () => {}) {
    this.z = zustand ?? Modell.leer(); this.geaendert = geaendert; this.pruefe();
  }
  static leer() {
    const b = { id: id(), name: 'Zuhause', farbe: 'violett', symbol: 'haus', profil: 'standard', fest: [], heute: [], aktiv: null };
    return { version: 1, bereiche: [b], knoten: {}, favoriten: {}, archiv: [] };
  }
  // Repariert Verweise ins Leere, z. B. nach einer von Hand geaenderten Datei
  pruefe() {
    const z = this.z, gesehen = new Set();
    const filtere = l => l.filter(k => { if (!z.knoten[k] || gesehen.has(k)) return false; gesehen.add(k); const n = z.knoten[k]; if (n.kinder) n.kinder = filtere(n.kinder); return true; });
    for (const b of z.bereiche) { b.fest = filtere(b.fest); b.heute = filtere(b.heute); }
    for (const p in z.favoriten) z.favoriten[p] = filtere(z.favoriten[p]);
    for (const k in z.knoten) if (!gesehen.has(k)) delete z.knoten[k];
    for (const n of Object.values(z.knoten)) if (n.zeig && n.zeig !== 'alle' && !this.bereich(n.zeig)) delete n.zeig;
    for (const b of z.bereiche) if (b.aktiv && !this.tab(b.aktiv)) b.aktiv = null;
  }

  knoten(k) { return this.z.knoten[k]; }
  tab(k) { const n = this.z.knoten[k]; return n?.art === 'tab' ? n : undefined; }
  bereich(k) { return this.z.bereiche.find(b => b.id === k); }
  tabs() { return Object.values(this.z.knoten).filter(n => n.art === 'tab'); }
  favoriten(profil) { return (this.z.favoriten[profil] ??= []); }
  // Wo erscheint eine Kachel? zeig: 'alle', die id eines einzigen Bereichs, oder nichts: ueberall, wo dieselben Logins gelten. Sie bleibt dabei ein Tab mit ihren eigenen Logins
  kachelIn(k, b) { const n = this.z.knoten[k]; if (n?.zeig) return n.zeig === 'alle' || n.zeig === b.id; return !!this.z.favoriten[b.profil]?.includes(k); }
  kacheln(bereich) { const b = this.bereich(bereich); if (!b) return []; const eigen = this.z.favoriten[b.profil] ?? []; return [...eigen, ...Object.values(this.z.favoriten).filter(l => l !== eigen).flat()].filter(k => this.kachelIn(k, b)); }
  kachelZeig(k, zeig) { const n = this.tab(k); if (!n || this.finde(k)?.ort !== 'favoriten') return; if (zeig === 'alle' || this.bereich(zeig)) n.zeig = zeig; else delete n.zeig; for (const b of this.z.bereiche) if (b.aktiv === k && !this.kachelIn(k, b)) b.aktiv = null; this.geaendert(); }
  // Platz in der sichtbaren Reihe -> Platz in der Liste, in der die Kachel wirklich steht
  kachelPlatz(bereich, liste, index) { return this.kacheln(bereich).slice(index).map(k => liste.indexOf(k)).find(i => i >= 0) ?? liste.length; }

  // Wo steckt ein Knoten? { liste, index, ort: 'fest'|'heute'|'favoriten', eltern, bereich, profil }
  finde(k) {
    const suche = (liste, rest, eltern = null) => {
      const index = liste.indexOf(k); if (index >= 0) return { liste, index, eltern, ...rest };
      for (const c of liste) { const n = this.z.knoten[c]; if (n?.kinder) { const r = suche(n.kinder, rest, n); if (r) return r; } }
    };
    for (const b of this.z.bereiche) for (const ort of ['fest', 'heute']) { const r = suche(b[ort], { ort, bereich: b, profil: b.profil }); if (r) return r; }
    for (const profil in this.z.favoriten) { const r = suche(this.z.favoriten[profil], { ort: 'favoriten', bereich: null, profil }); if (r) return r; }
  }
  profilVon(k) { return this.finde(k)?.profil ?? 'standard'; }
  geteiltMit(k) { const o = this.finde(k); return o?.eltern?.art === 'split' ? o.eltern : null; }

  // --- Bereiche
  bereichNeu({ name = 'Neuer Bereich', farbe, symbol = 'kreis', getrennt = true } = {}) {
    const b = { id: id(), name, farbe: farbe ?? FARBEN[this.z.bereiche.length % FARBEN.length], symbol, profil: 'standard', fest: [], heute: [], aktiv: null };
    if (getrennt) b.profil = b.id; this.z.bereiche.push(b); this.geaendert(); return b;
  }
  bereichAendern(k, werte) { const b = this.bereich(k); if (!b) return; if ('farbe' in werte && werte.farbe !== b.farbe && !('welt' in werte)) delete b.welt; for (const f of ['name', 'farbe', 'symbol', 'welt']) if (f in werte) b[f] = werte[f]; if (!b.welt) delete b.welt; this.geaendert(); }
  bereichVerschieben(k, index) { const l = this.z.bereiche, i = l.findIndex(b => b.id === k); if (i < 0) return; const [b] = l.splice(i, 1); l.splice(Math.max(0, Math.min(index, l.length)), 0, b); this.geaendert(); }
  bereichLoeschen(k) {
    if (this.z.bereiche.length < 2) return false; const b = this.bereich(k); if (!b) return false;
    for (const n of [...this.alleTabs(b.heute), ...this.alleTabs(b.fest)]) this.archiviere(n, b.id);
    this.z.bereiche = this.z.bereiche.filter(x => x !== b);
    if (!this.z.bereiche.some(x => x.profil === b.profil)) { const bleibt = this.favoriten(b.profil).filter(n => { const w = this.z.knoten[n]?.zeig; return w === 'alle' || w && this.bereich(w); }); delete this.z.favoriten[b.profil]; if (bleibt.length) this.favoriten(this.z.bereiche[0].profil).push(...bleibt); }   // was auch anderswo steht, ueberlebt
    this.pruefe(); this.geaendert(); return true;
  }
  alleTabs(liste) { return liste.flatMap(k => { const n = this.z.knoten[k]; return !n ? [] : n.art === 'tab' ? [k] : this.alleTabs(n.kinder); }); }

  // --- Tabs
  tabNeu({ bereich, url, titel = '', nach = null, ort = 'heute' }) {
    const b = this.bereich(bereich) ?? this.z.bereiche[0];
    const t = { id: id(), art: 'tab', url, titel, icon: null, zuletzt: Date.now() };
    if (ort !== 'heute') t.heimat = url;
    this.z.knoten[t.id] = t; const liste = ort === 'favoriten' ? this.favoriten(b.profil) : b[ort];
    const n = nach && this.finde(nach); let i = 0; if (n?.eltern?.art === 'ordner' && n.ort === ort && n.bereich === b) { n.liste.splice(n.index + 1, 0, t.id); this.geaendert(); return t; }   // Kindtabs erscheinen direkt unter ihrem Ursprung, sonst oben
    if (n && n.liste === liste) i = n.index + 1; else if (n?.eltern?.art === 'split' && liste.includes(n.eltern.id)) i = liste.indexOf(n.eltern.id) + 1;
    else if (ort !== 'heute') i = liste.length;
    liste.splice(i, 0, t.id); this.geaendert(); return t;
  }
  tabAendern(k, werte) { const t = this.tab(k); if (!t) return; let neu = false; for (const f in werte) if (t[f] !== werte[f]) { t[f] = werte[f]; neu = true; } if (neu) this.geaendert(); }
  aktiviere(bereich, k) { const b = this.bereich(bereich); if (!b) return; b.aktiv = k; const t = this.tab(k); if (t) t.zuletzt = Date.now(); this.geaendert(); }

  ordnerNeu(bereich, name = 'Neuer Ordner', kinder = [], ort = 'fest') {
    const b = this.bereich(bereich), o = { id: id(), art: 'ordner', name, offen: true, kinder: [] };
    this.z.knoten[o.id] = o; if (ort === 'heute') { const p = kinder[0] && this.finde(kinder[0]), i = p?.liste === b.heute ? p.index : 0; b.heute.splice(i, 0, o.id); } else b.fest.push(o.id); for (const k of kinder) this.verschiebe(k, { bereich, ort: o.id }); this.geaendert(); return o;
  }
  ordnerAendern(k, werte) { const o = this.knoten(k); if (o?.art !== 'ordner') return; for (const f of ['name', 'offen']) if (f in werte) o[f] = werte[f]; this.geaendert(); }
  ordnerAufloesen(k) { const o = this.finde(k), n = this.knoten(k); if (n?.art !== 'ordner') return; o.liste.splice(o.index, 1, ...n.kinder); delete this.z.knoten[k]; this.geaendert(); }

  // ziel: { bereich, ort: 'fest'|'heute'|'favoriten'|ordnerId, index }
  // Lose Tabs unter "Heute" nach Webseite buendeln, ab drei gleichen. schluessel(url) sagt, was zusammengehoert.
  ordne(bereich, schluessel) {
    const b = this.bereich(bereich), g = new Map(), neu = [], vorher = [...b.heute]; for (const k of b.heute) { const t = this.tab(k), s = t && schluessel(t.url); if (s) g.set(s, [...g.get(s) ?? [], k]); }
    for (const [s, l] of g) { const da = b.heute.find(k => this.knoten(k).art === 'ordner' && this.knoten(k).seite === s); if (da) for (const k of l) this.verschiebe(k, { bereich, ort: da }); else if (l.length > 2) { const n = s.replace(/\.[^.]+$|\.(co|com|org)\.\w+$/, ''), o = this.ordnerNeu(bereich, n[0].toUpperCase() + n.slice(1), l, 'heute'); o.seite = s; neu.push(o.id); } }
    this.geaendert(); return { neu, vorher };
  }
  ordneZurueck(bereich, { neu, vorher }) { const b = this.bereich(bereich); if (!b) return; for (const [i, k] of vorher.entries()) if (this.knoten(k) && this.finde(k)?.bereich?.id === bereich && this.finde(k).ort !== 'fest') this.verschiebe(k, { bereich, ort: 'heute', index: i }); for (const o of neu) if (this.knoten(o) && !this.knoten(o).kinder.length) this.entferne(o); this.geaendert(); }
  verschiebe(k, { bereich, ort, index = Infinity }) {
    const n = this.knoten(k), o = this.finde(k); if (!n || !o) return false;
    const b = this.bereich(bereich) ?? o.bereich ?? this.z.bereiche[0], ordner = this.knoten(ort);
    if (ordner && (ordner.art !== 'ordner' || k === ort || this.enthaelt(n, ort))) return false;
    if (n.art === 'ordner' && ort === 'favoriten') return false;
    if (n.art === 'split' && ort === 'favoriten') return false;
    const ziel = ordner ? ordner.kinder : ort === 'favoriten' ? this.favoriten(b.profil) : b[ort]; if (!ziel) return false;
    if (ziel === o.liste && o.index < index) index--;
    o.liste.splice(o.index, 1); ziel.splice(Math.max(0, Math.min(index, ziel.length)), 0, k);
    if (o.eltern?.art === 'split') this.splitAufraeumen(o.eltern); this.leereGruppe(o);
    if (ort !== 'favoriten') delete n.zeig; const fest = this.finde(k).ort !== 'heute';
    for (const t of this.alleTabs([k])) { const x = this.tab(t); if (fest) x.heimat ??= x.url; else { delete x.heimat; delete x.name; } x.zuletzt = Date.now(); }
    for (const q of this.z.bereiche) if (q !== b && ort !== 'favoriten' && this.alleTabs([k]).includes(q.aktiv)) q.aktiv = null;
    this.geaendert(); return true;
  }
  // Eine Gruppe unter Heute verschwindet mit ihrem letzten Tab
  leereGruppe(o) { if (o.eltern?.art !== 'ordner' || o.ort !== 'heute' || o.eltern.kinder.length) return; const p = this.finde(o.eltern.id); if (p) { p.liste.splice(p.index, 1); delete this.z.knoten[o.eltern.id]; this.leereGruppe(p); } }
  enthaelt(n, k) { return !!n.kinder?.some(c => c === k || this.enthaelt(this.knoten(c), k)); }

  // --- Geteilte Ansicht
  teile(a, neu) {                                   // legt neu neben a
    if (a === neu || !this.tab(a) || !this.tab(neu)) return null;
    let s = this.geteiltMit(a); if (s?.kinder.includes(neu)) return s;
    const oa = this.finde(a); if ((s && s.kinder.length >= 4) || oa.ort === 'favoriten') return null;
    const on = this.finde(neu); if (on.profil !== oa.profil) return null;
    on.liste.splice(on.index, 1); if (on.eltern?.art === 'split') this.splitAufraeumen(on.eltern);
    if (!s) { const p = this.finde(a); s = { id: id(), art: 'split', kinder: [a], anteile: [1] }; this.z.knoten[s.id] = s; p.liste.splice(p.index, 1, s.id); }
    s.kinder.splice(s.kinder.indexOf(a) + 1, 0, neu); s.anteile = s.kinder.map(() => 1);
    const t = this.tab(neu); if (oa.ort === 'fest') t.heimat ??= t.url; else delete t.heimat;
    this.geaendert(); return s;
  }
  loese(k) { const o = this.finde(k); if (o?.eltern?.art !== 'split') return; const s = o.eltern, p = this.finde(s.id); o.liste.splice(o.index, 1); p.liste.splice(p.index + 1, 0, k); this.splitAufraeumen(s); this.geaendert(); }
  anteile(k, werte) { const s = this.knoten(k); if (s?.art === 'split' && werte.length === s.kinder.length) { s.anteile = werte.map(w => Math.max(0.15, Math.min(4, +w || 1))); this.geaendert(); } }
  splitAufraeumen(s) {
    s.anteile = s.kinder.map(() => 1); if (s.kinder.length > 1) return;
    const p = this.finde(s.id); if (p) p.liste.splice(p.index, 1, ...s.kinder); delete this.z.knoten[s.id];
  }

  // --- Schliessen, Archiv
  // Angeheftete Tabs und Favoriten werden nicht geloescht, sondern gehen auf ihre Heimatseite zurueck.
  schliesse(k, { endgueltig = false } = {}) {
    const o = this.finde(k), t = this.tab(k); if (!o || !t) return { naechster: null, geloescht: false };
    let naechster = null;
    if (o.bereich) {
      if (o.eltern?.art === 'split') naechster = o.liste[o.index + 1] ?? o.liste[o.index - 1];
      else { const reihe = this.alleTabs(o.bereich.heute), i = reihe.indexOf(k); naechster = i >= 0 ? reihe[i + 1] ?? reihe[i - 1] ?? null : null; }
    }
    if (o.ort !== 'heute' && !endgueltig) {
      if (o.eltern?.art === 'split') { this.loese(k); } t.url = t.heimat ?? t.url;
      for (const b of this.z.bereiche) if (b.aktiv === k) b.aktiv = naechster; this.geaendert(); return { naechster, geloescht: false };
    }
    this.archiviere(k, o.bereich?.id ?? null); this.entferne(k);
    for (const b of this.z.bereiche) if (b.aktiv === k) b.aktiv = naechster;
    this.geaendert(); return { naechster, geloescht: true };
  }
  entferne(k) { const o = this.finde(k); if (!o) return; o.liste.splice(o.index, 1); delete this.z.knoten[k]; if (o.eltern?.art === 'split') this.splitAufraeumen(o.eltern); this.leereGruppe(o); }
  archiviere(k, bereich) {
    const t = this.tab(k); if (!t || /^(pr01ect|about):/.test(t.url)) return;
    this.z.archiv.unshift({ id: id(), tab: k, url: t.url, titel: t.titel, icon: t.icon, bereich, zeit: Date.now() }); this.z.archiv.length = Math.min(this.z.archiv.length, ARCHIV_MAX);
  }
  zurueckholen(archivId = this.z.archiv[0]?.id, bereich) {
    const i = this.z.archiv.findIndex(a => a.id === archivId); if (i < 0) return null; const [a] = this.z.archiv.splice(i, 1);
    const t = this.tabNeu({ bereich: this.bereich(a.bereich) ? a.bereich : bereich, url: a.url, titel: a.titel }); t.icon = a.icon; t.alt = a.tab; this.geaendert(); return t;
  }
  // Tabs unter "Heute", die laenger als `stunden` ruhen, wandern ins Archiv. geschuetzt: gerade sichtbar oder mit Ton
  raeumeAuf(stunden, geschuetzt = new Set(), jetzt = Date.now()) {
    if (!(stunden > 0)) return []; const weg = [];
    for (const b of this.z.bereiche) for (const k of this.alleTabs(b.heute)) { const t = this.tab(k); if (jetzt - t.zuletzt > stunden * 36e5 && !geschuetzt.has(k)) { this.archiviere(k, b.id); this.entferne(k); if (b.aktiv === k) b.aktiv = null; weg.push(k); } }
    if (weg.length) this.geaendert(); return weg;
  }
}
