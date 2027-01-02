// Ein Fenster: unten die Oberflaeche (Leiste + Werkzeugzeile), darueber die Webseiten, ganz oben das Overlay.
import { kursUrl } from '../kern/moodle.js'; import { BrowserWindow, WebContentsView, Menu, clipboard, screen, nativeTheme } from 'electron'; import path from 'node:path';
import { hostVon, SUCHMASCHINEN } from '../kern/adresse.js'; import { leistenBaum, leisteFuer } from '../kern/lesezeichen.js'; import { intern } from './ansichten.js'; import { gleite, stelle, halt, NORMAL } from './gleiten.js';
export const KOPF = 44, RAND = 8, MINI_KOPF = 40, SCHATTEN = 26, WEGZEIT = 180;
const PRE = path.join(import.meta.dirname, '../preload/intern.cjs');
const OVERLAY = { leiste: null, suche: f => ({ width: 436, height: 76, x: f.inhalt.x + f.inhalt.width - 440, y: f.inhalt.y }), schild: f => ({ width: 364, height: Math.min(f.modus.h ?? 330, f.inhalt.height), x: f.kompakt ? f.inhalt.x : f.inhalt.x + f.inhalt.width - 368, y: f.inhalt.y }), welt: f => ({ width: 348, height: Math.min(f.modus.h ?? 520, f.inhalt.height), x: f.inhalt.x, y: Math.max(f.inhalt.y, f.inhalt.y + f.inhalt.height - (f.modus.h ?? 520)) }), merken: f => ({ width: 364, height: Math.min(f.modus.h ?? 250, f.inhalt.height), x: f.inhalt.x + f.inhalt.width - 368, y: f.inhalt.y }), boost: f => ({ width: 336, height: Math.min(f.modus.h ?? 560, f.inhalt.height), x: f.inhalt.x + f.inhalt.width - 340, y: f.inhalt.y }), dialog: null, hinweis: f => { const [W] = f.win.getContentSize(), w = Math.min(520, W); return { width: w, height: 84, x: Math.round((W - w) / 2), y: 12 }; } };

export class Fenster {
  constructor(L, ktx, { art = 'haupt', bereich, aktiv, grenzen = {}, max = false } = {}) {
    Object.assign(this, { L, ktx, art, bereich: bereich ?? ktx.modell.z.bereiche[0].id, akt: {}, sicht: [], zu: false, spaeh: false, voll: null, modus: null, id: ++Fenster.n, inhalt: { x: 0, y: 0, width: 0, height: 0 } }); if (aktiv !== undefined) this.akt[this.bereich] = aktiv;
    const mini = art === 'mini', dunkel = this.dunkel(); this.kompakt = !mini && !L.einst.oben;   // Adresse und Fensterknoepfe in der Seitenleiste
    this.win = new BrowserWindow({ width: 1320, height: 860, ...grenzen, minWidth: mini ? 340 : 620, minHeight: mini ? 240 : 420, show: false, title: 'pr01ect', backgroundColor: dunkel ? '#140a24' : '#f1e9ff', titleBarStyle: 'hidden', ...(process.platform !== 'darwin' && !this.kompakt && { titleBarOverlay: this.knopfFarben(mini) }),
      webPreferences: { preload: PRE, session: L.internSitzung, sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false } });
    this.ui = this.win.webContents; this.overlay = new WebContentsView({ webPreferences: { preload: PRE, session: L.internSitzung, sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false } }); this.overlay.setBackgroundColor('#00000000');
    for (const wc of [this.ui, this.overlay.webContents]) this.eigen(wc);
    this.bereit = Promise.all([this.ui.loadURL(mini ? 'pr01ect://mini/' : 'pr01ect://leiste/'), this.overlay.webContents.loadURL('pr01ect://ueber/')]).catch(() => {});
    this.ui.on('did-finish-load', () => { if (this.win.isVisible()) return this.sende(); if (max) this.win.maximize(); this.win.show(); this.sende(); setTimeout(() => { this.randBereit(); if (this.zu && !this.win.isDestroyed()) this.spaehVor(); }, 1500).unref?.(); });
    for (const e of ['focus', 'blur']) this.win.on(e, () => this.sende()); this.win.on('blur', () => { if (this.modus?.art === 'menue') this.schliesseOverlay(false); }); for (const e of ['resize', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen', 'restore']) this.win.on(e, () => { this.layout(); this.sende(); L.fensterMerken(); });
    this.win.on('move', () => L.fensterMerken()); this.win.on('focus', () => { L.letztes = this; }); this.win.on('query-session-end', () => { this.geprueft = true; }); this.win.on('close', e => { if (!this.geprueft && L.schliessFrage(this)) return e.preventDefault(); this.zuletztAktiv = this.aktiv; this.zuletztGrenzen = this.win.getNormalBounds(); this.zuGeht = true; L.fensterMerken(true); }); this.win.on('closed', () => L.fensterZu(this));
    if (process.platform === 'win32') this.win.on('app-command', (_, c) => { if (c === 'browser-backward') L.a.zurueck(this); if (c === 'browser-forward') L.a.vor(this); });
  }
  static n = 0; PRE = PRE;
  eigen(wc) { wc.on('will-navigate', e => e.preventDefault()); wc.setWindowOpenHandler(() => ({ action: 'deny' })); this.L.tasten(wc, () => this); wc.setZoomFactor(1); }
  dunkel() { return this.ktx.privat || nativeTheme.shouldUseDarkColors; }
  knopfFarben(mini = this.art === 'mini') { return { color: '#00000000', symbolColor: this.dunkel() ? '#f2f1f4' : '#17151b', height: (mini ? MINI_KOPF : KOPF) - 2 }; }
  get b() { return this.ktx.modell.bereich(this.bereich) ?? this.ktx.modell.z.bereiche[0]; }
  // Jedes Fenster merkt sich seinen eigenen Tab je Bereich; sonst gilt der zuletzt im Bereich benutzte
  get aktiv() {
    if (this.art === 'mini') return this.miniTab; const b = this.b; if (!Object.hasOwn(this.akt, b.id)) return b.aktiv; const k = this.akt[b.id]; if (k === null) return null;
    const o = this.ktx.modell.finde(k); if (o && (o.bereich ? o.bereich === b : this.ktx.modell.kachelIn(k, b))) return k; delete this.akt[b.id]; return b.aktiv;
  }
  get leiste() { return this.L.einst.schmal ? 64 : this.kompakt ? Math.max(236, this.L.einst.breite) : this.L.einst.breite; }
  get breite() { return this.art === 'mini' || this.zu ? 0 : this.leiste; }
  get kopf() { return this.art === 'mini' ? MINI_KOPF : (this.kompakt ? RAND : KOPF) + (this.L.einst.zeile && !this.ktx.privat ? 32 : 0); }

  // --- Anordnung
  layout(gleiten) {
    if (this.fuell) this.L.fuellZu(this);
    if (this.win.isDestroyed()) return; const [W, H] = this.win.getContentSize(), k = this.kopf, w = this.breite, l = w || RAND;
    this.inhalt = { x: l, y: k, width: Math.max(100, W - l - RAND), height: Math.max(100, H - k - RAND) };
    if (this.voll) { const v = this.voll === this.peek?.id ? this.L.ansichten.lauf(this.voll)?.view : this.sicht.find(s => s.id === this.voll)?.view; if (v) { v.setBorderRadius(0); halt(v); v.setBounds({ x: 0, y: 0, width: W, height: H }); this.win.contentView.addChildView(v); if (this.modus) this.win.contentView.addChildView(this.overlay); } }
    else { this.rechtecke = this.teile(this.inhalt); const nr = this.split()?.id ?? null, neu = this.geteilt !== undefined && this.geteilt !== this.sicht.length + ':' + nr && (this.warSicht ?? []).some(id => this.sicht.some(s => s.id === id)); this.geteilt = this.sicht.length + ':' + nr;
      this.sicht.forEach((s, i) => { const r = this.rechtecke[i]; if (!r) return; s.view.setBorderRadius(12); /* geteilte Ansicht: die neue Seite kommt von rechts, die alte rueckt */ if (s.view === LEER) return; const dazu = neu && !this.warSicht.includes(s.id); gleiten || neu ? gleite(s.view, r, { von: dazu ? { ...r, x: W + 10 } : undefined }) : stelle(s.view, r); }); if (gleiten || neu) this.deckeRand(W, H); this.warSicht = this.sicht.map(s => s.id); this.L.peekLage?.(this, gleiten); }
    if (this.spaehView) this.spaehView.setBounds({ x: 0, y: 0, width: this.leiste + SCHATTEN, height: H });
    if (this.modus) { const f = OVERLAY[this.modus.art]; this.overlay.setBounds(f ? f(this) : { x: 0, y: 0, width: W, height: H }); }
  }
  split() { return this.art === 'mini' ? null : this.ktx.modell.geteiltMit(this.aktiv); }
  teile({ x, y, width, height }) {
    const s = this.split(); if (!s) return [{ x, y, width, height }]; const n = s.kinder.length, g = RAND, a = s.anteile;
    if (n === 4) { const w1 = Math.round((width - g) * a[0] / (a[0] + a[1])), h1 = Math.round((height - g) * a[2] / (a[2] + a[3])); return [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => ({ x: x + i * (w1 + g), y: y + j * (h1 + g), width: i ? width - g - w1 : w1, height: j ? height - g - h1 : h1 })); }
    const sum = a.reduce((p, c) => p + c, 0), frei = width - g * (n - 1); let px = x; return a.map((q, i) => { const w = i === n - 1 ? x + width - px : Math.round(frei * q / sum), r = { x: px, y, width: w, height }; px += w + g; return r; });
  }
  // Bringt die sichtbaren Ansichten auf den Stand des Modells
  zeige() {
    if (this.win.isDestroyed() || this.zuGeht) return; const { ansichten } = this.L, s = this.split(), ids = s ? [...s.kinder] : this.aktiv ? [this.aktiv] : [], neu = [];
    this.zeigtFehler = null; for (const a of this.sicht) if (!ids.includes(a.id)) this.L.videoRaus?.(a.id);
    for (const id of ids) { const anderes = this.L.fenster.find(f => f !== this && f.sicht.some(q => q.id === id)); if (anderes) { if (this.L.letztes !== this) { neu.push({ id, view: null }); if (id === this.aktiv) this.fremd = id; continue; } anderes.gestohlen(id); }
      const l = this.art === 'mini' ? ansichten.lauf(id) : ansichten.lauf(id)?.fehler ? ansichten.lauf(id) : ansichten.hole(id, this.ktx); if (l?.fehler) { this.zeigtFehler = id; neu.push({ id, view: null }); } else if (l?.view) neu.push({ id, view: l.view }); }
    let weg = false; for (const a of this.sicht) if (a.view && a.view !== LEER && !neu.some(q => q.view === a.view)) { this.win.contentView.removeChildView(a.view); weg = true; } else if (a.view === LEER) weg = true;
    const kinder = this.win.contentView.children; for (const q of neu) if (q.view && !kinder.includes(q.view)) this.win.contentView.addChildView(q.view);
    if (this.voll && this.voll !== this.peek?.id && !neu.some(q => q.id === this.voll)) this.voll = null;
    const alle = neu; this.sicht = alle.map(q => q.view ? q : { id: q.id, view: LEER }); this.stapel(); for (const id of ids) this.L.videoRein?.(id);
    this.layout(); this.titel(); this.sende();
    // Verschwindet die Seite unter den Fingern (Fehler, Absturz) oder kommt sie zurueck, darf die Tastatur nicht ins Leere gehen
    if (weg && !this.belegt && this.win.isFocused() && !this.overlay.webContents.isFocused()) this.fokus();
    const l = ansichten.lauf(this.aktiv); if (l?.wartet && this.zeigtTab(l.id)) { const w = l.wartet; l.wartet = null; setImmediate(w); }
  }
  // Waehrend Seiten gleiten, liegt der Fensterrand als eigener Streifen darueber
  randBereit() { if (this.art !== 'mini' && !this.win.isDestroyed() && !this.randView) { const v = this.randView = new WebContentsView({ webPreferences: { preload: PRE, session: this.L.internSitzung, sandbox: true, contextIsolation: true, nodeIntegration: false, focusOnNavigation: false } }); v.setBackgroundColor('#00000000'); this.eigen(v.webContents); v.webContents.loadURL('pr01ect://rand/').then(() => this.sende(), () => {}); } }
  deckeRand(W, H) {
    if (this.art === 'mini' || this.voll || nativeTheme.prefersReducedMotion) return; this.randBereit(); this.randView.setBounds({ x: W - 20, y: 0, width: 20, height: H }); this.randDa = true; this.stapel(); clearTimeout(this.randUhr); this.randUhr = setTimeout(() => { this.randDa = false; if (!this.win.isDestroyed()) this.win.contentView.removeChildView(this.randView); }, NORMAL + 40);
  }
  // Reihenfolge von unten nach oben: Seite, Peek, schwebende Leiste, Overlay
  stapel() { const k = this.win.contentView; if (this.randDa) k.addChildView(this.randView); this.L.peekStapel?.(this); if (this.spaehDa) k.addChildView(this.spaehView); if (this.modus || this.ovGeht) k.addChildView(this.overlay); }
  // Versteckte Seitenleiste gleitet ueber die Seite, ohne sie zu verschieben
  spaehe(an, halten = 0) {
    if (this.win.isDestroyed() || this.art === 'mini' || an && (!this.zu || this.voll)) return; clearTimeout(this.spaehUhr); if (an && halten) this.spaehUhr = setTimeout(() => this.spaehe(false), halten);
    if (this.spaeh === an) return; if (!an && this.modus?.art === 'menue') { this.spaehUhr = setTimeout(() => { if (!this.win.isDestroyed() && screen.getCursorScreenPoint().x - this.win.getContentBounds().x > this.leiste) this.spaehe(false); else if (this.modus) this.spaehe(false); }, 500); return; } this.spaeh = an; if (!an) { this.sende(); setTimeout(() => { if (!this.spaeh && this.spaehDa && !this.win.isDestroyed()) { this.win.contentView.removeChildView(this.spaehView); this.spaehDa = false; if (this.win.isFocused() && !this.belegt) this.fokus(); } }, 230); return; }
    this.spaehVor(); this.spaehDa = true; this.layout(); this.stapel(); this.spaehBereit.then(() => { if (this.spaeh) this.sende(); });
  }
  // Schon beim Verstecken der Leiste geladen, damit sie auch beim ersten Mal hereingleitet
  spaehVor() {
    if (!this.spaehView) { this.spaehView = new WebContentsView({ webPreferences: { preload: PRE, session: this.L.internSitzung, sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false, focusOnNavigation: false } }); this.spaehView.setBackgroundColor('#00000000'); this.eigen(this.spaehView.webContents); this.spaehBereit = this.spaehView.webContents.loadURL('pr01ect://leiste/?schwebt').catch(() => {}); this.spaehBereit.then(() => this.sende()); }
  }
  sag(d) {
    // Ein Namensfeld braucht die Tastatur. Nach einem Menue liegt sie sonst bei der Webseite, und der Name landet dort
    if (d.art === 'umbenennen') { if (this.kompakt && this.zu && !this.voll && !this.spaeh) this.spaehe(true, 8000); const v = this.kompakt && this.zu && this.spaehView; if (v && !v.webContents.isDestroyed()) this.spaehBereit.then(() => v.webContents.focus()); else this.ui.focus(); }
    this.ui.send('ereignis', d); if (this.spaehView && !this.spaehView.webContents.isDestroyed()) this.spaehBereit.then(() => this.spaehView.webContents.send('ereignis', d)); }
  get belegt() { return !!this.modus && !this.modus.ruhig; }
  get vorn() { return this.peekDa && this.peek ? this.peek.id : this.aktiv; }
  zeigtTab(id) { return !!this.peekDa && this.peek?.id === id || this.sicht.some(s => s.id === id && s.view !== LEER); }
  gestohlen(id) { const s = this.sicht.find(q => q.id === id); if (s?.view && s.view !== LEER) this.win.contentView.removeChildView(s.view); this.sicht = this.sicht.map(q => q.id === id ? { id, view: LEER } : q); this.fremd = id; this.sende(); }
  entferneAnsicht(v) { if (!this.win.isDestroyed() && this.peek && this.L.ansichten.lauf(this.peek.id)?.view === null) this.win.contentView.removeChildView(v); if (!this.win.isDestroyed() && this.sicht.some(s => s.view === v)) { this.win.contentView.removeChildView(v); this.sicht = this.sicht.map(s => s.view === v ? { id: s.id, view: LEER } : s); } }
  titel() { const t = this.ktx.modell.tab(this.aktiv); this.win.setTitle((t?.titel ? t.titel + ' – ' : '') + 'pr01ect' + (this.ktx.privat ? ' (privat)' : '')); }
  aktiviere(id, fokus = true) {
    if (this.art === 'mini') return; const o = this.ktx.modell.finde(id); if (id && !o) return; if (o?.bereich && this.L.fokusHaelt?.(this, o.bereich.id)) return this.sende(); if (o?.bereich && o.bereich.id !== this.bereich) this.bereich = o.bereich.id; else if (o?.ort === 'favoriten' && !this.ktx.modell.kachelIn(id, this.b)) this.bereich = this.ktx.modell.z.bereiche.find(b => this.ktx.modell.kachelIn(id, b))?.id ?? this.bereich;
    this.fremd = null; this.L.letztes = this; this.L.fuellZu?.(this); if (this.modus?.art === 'merken') this.schliesseOverlay(false); this.akt[this.bereich] = id; this.ktx.modell.aktiviere(this.bereich, id); this.L.verlaufTabs(id); this.L.notizMit?.(this, id); this.zeige(); this.L.notizEinzeln?.(this, id); if (fokus && id) this.fokus();
  }
  fokusTab(id) { if (this.modus && ['schild', 'boost'].includes(this.modus.art) && !this.modus.halten) this.schliesseOverlay(false); if (this.art !== 'mini' && this.aktiv !== id && this.split()?.kinder.includes(id)) { this.akt[this.bereich] = id; this.ktx.modell.aktiviere(this.bereich, id); this.titel(); this.sende(); } }
  fokus() { const wc = this.L.ansichten.wc(this.vorn); if (this.belegt || this.win.isDestroyed()) return; if (wc && this.zeigtTab(this.vorn)) wc.focus(); else this.ui.focus(); }
  vollbild(id) { this.voll = id; if (!id && this.win.isFullScreen() && !this.f11) this.win.setFullScreen(false); this.zeige(); if (id && !this.belegt) { const h = hostVon(this.L.ansichten.lauf(id)?.url ?? '') || 'Die Seite'; this.oeffne('hinweis', { ruhig: true, text: h }); const m = this.modus; setTimeout(() => { if (this.modus === m && !this.win.isDestroyed()) this.schliesseOverlay(false); }, 3500); } else if (!id && this.modus?.ruhig) this.schliesseOverlay(false); }

  // --- Overlay
  oeffne(art, daten = {}) { clearTimeout(this.ovGeht); this.ovGeht = null; const alt = this.modus; this.modus = null; alt?.beiSchluss?.(); this.modus = { art, ...daten }; this.win.contentView.addChildView(this.overlay); this.overlay.setVisible(true); this.layout(); { const { kandidat, ...m } = this.modus; this.overlay.webContents.send('modus', m); } if (!daten.ruhig) this.overlay.webContents.focus(); this.sende(); }
  schliesseOverlay(fokus = true) { if (!this.modus) return; const m = this.modus; this.modus = null; /* blendet noch aus */ clearTimeout(this.ovGeht); this.ovGeht = setTimeout(() => { this.ovGeht = null; if (!this.modus && !this.win.isDestroyed()) this.win.contentView.removeChildView(this.overlay); }, WEGZEIT); this.overlay.webContents.send('modus', null); if (m.art === 'suche') this.L.ansichten.wc(this.vorn)?.stopFindInPage('keepSelection'); m.beiSchluss?.(); if (fokus) this.fokus(); this.sende(); }
  gefunden(r) { if (r.finalUpdate) this.overlay.webContents.send('ereignis', { art: 'gefunden', nr: r.activeMatchOrdinal, von: r.matches }); }
  meldung(text, aktion) { if (this.kompakt && this.zu && !this.voll) this.spaehe(true, 4200); this.sag({ art: 'meldung', text, aktion }); }

  // --- Was die Oberflaeche sieht
  sende(sofort) { if (this.win.isDestroyed() || this.wartet) return; this.wartet = true; setTimeout(() => { this.wartet = false; if (this.win.isDestroyed()) return; const b = this.bild(); this.ui.send('zustand', b); this.overlay.webContents.send('zustand', b); if (this.spaehView && !this.spaehView.webContents.isDestroyed()) this.spaehView.webContents.send('zustand', b); for (const v of [this.peekRahmen, this.randView]) if (v && !v.webContents.isDestroyed()) v.webContents.send('zustand', b); this.L.faerbeSeiten(this.ktx); if (this.kompakt && this.zu && b.fragen.length && !this.spaeh) this.spaehe(true); }, sofort ? 0 : 16); }
  bild() {
    const { L, ktx } = this, z = ktx.modell.z, lauf = {}, akt = this.aktiv, t = this.art === 'mini' ? L.ansichten.lauf(this.miniTab) : ktx.modell.tab(akt);
    const erw = !ktx.privat && L.erweiterungen.liste.some(e => e.an);
    for (const [id, l] of L.ansichten.m) if (l.ktx === ktx) lauf[id] = { wach: !!l.view, laedt: !!l.laedt, zurueck: !!l.zurueck, vor: !!l.vor, audio: !!l.audio, stumm: !!l.stumm, blockiert: l.blockiert, sperren: id === akt ? l.sperren : undefined, fehler: l.fehler, leser: !!l.leser, dunkel: !!L.dunkel(l), lesbar: !!l.lesbar, pdf: !!l.pdf, kurs: id === akt && !ktx.privat && !!kursUrl(l.url), sprache: l.sprache && l.sprache !== L.sprache.ziel && this.L.sprache.moeglich(l.sprache) ? l.ueber ? 'an' : 'da' : null, popups: l.popups.length, medien: l.view && l.klang && l.medien && !L.medienStill(ktx, l.url) && (l.audio || l.medien === 'pause' || l.stumm) ? l.medien : null, haengt: !!l.haengt };
    const { anmeldung, ablenkung, ...einst } = L.einst, live = {}; for (const id in z.knoten) { const n = z.knoten[id]; if (n.art !== 'tab' || !n.heimat && !n.kachel) continue; const zahl = L.zahlImTitel(n), k = n.heimat && !ktx.privat ? L.kachelText(n) : null; if (zahl || k) live[id] = { zahl, ...k }; }
    return { fenster: { id: this.id, art: this.art, privat: ktx.privat, dunkel: this.dunkel(), bereich: this.b.id, aktiv: akt, erw, breite: this.leiste, schmal: L.einst.schmal, kompakt: this.kompakt, max: this.win.isMaximized(), update: L.update?.bereit || L.update?.seite ? { version: L.update.version, bereit: !!L.update.bereit } : null, vorn: this.win.isFocused(), zeile: L.einst.zeile && !ktx.privat && this.art !== 'mini', zu: this.zu, spaeh: this.spaeh, voll: !!this.voll, inhalt: this.inhalt, rahmen: this.rechtecke, split: this.split()?.id ?? null, fremd: this.fremd === akt ? akt : null, modus: this.modus?.art ?? null, tempo: L.tempoVon(ktx, t?.url), zoom: Math.round(100 * 1.2 ** L.zoomFuer(ktx, hostVon(t?.url ?? ''))) },
      bereiche: this.probe ? z.bereiche.map(b => b.id === this.probe.id ? { ...b, welt: this.probe.welt } : b) : z.bereiche, knoten: z.knoten, favoriten: ktx.modell.kacheln(this.b.id), tab: t ? { url: t.url, titel: t.titel, icon: t.icon } : null, gemerkt: !!t && !ktx.privat && L.speicher.gemerkt(t.url), boost: !!t && !!L.boostVon(ktx, hostVon(t.url)), ausnahme: !!t && L.ausnahmen(ktx).includes(hostVon(t.url)), unsicher: !!t && t.url.startsWith('https:') && L.sitzungen.zertifikatErlaubt.has(hostVon(t.url)),
      peek: this.peekDa && this.peek ? (l => l && { url: l.url, titel: l.titel, laedt: !!l.laedt, fehler: !!l.fehler, wartet: !this.peek.bereit && !l.fehler, r: (k => ({ ...k, x: k.x - this.inhalt.x, y: k.y - this.inhalt.y }))(L.peekKarte(this)) })(L.ansichten.lauf(this.peek.id)) : null,
      lauf, live, konto: ktx.privat ? null : L.wolke?.konto ?? null, stunde: L.einst.farbdrift ? L.uhrzeit() : null, fokus: !ktx.privat && L.fokus.an, zeile: L.einst.zeile && !ktx.privat ? leisteFuer(leistenBaum(L.speicher.lesezeichen()), L.speicher.leisteOrte(), this.b.id, z.bereiche).slice(0, 60).map(({ k, ...x }) => x) : [], fragen: L.ansichten.fragen.filter(f => f.tab === akt || this.split()?.kinder.includes(f.tab)).map(({ antwort, ...f }) => f), downloads: L.sitzungen.downloadListe(ktx.privat).slice(0, 6), einst, archiv: z.archiv.length, suchname: SUCHMASCHINEN[L.einst.suchmaschine]?.name ?? 'Websuche', plattform: process.platform };
  }

  // --- Kontextmenues
  menue(vorlage, ort) { const T = this.L.T, u = l => l.filter(Boolean).map(x => ({ ...x, ...(x.label && { label: x.roh ? x.label.replace(/&/g, '&&') : T(x.label) }), ...(Array.isArray(x.submenu) && { submenu: u(x.submenu) }) })); const l = u(vorlage); if (process.platform === 'darwin' || this.L.einst.systemMenue || this.modus?.art === 'dialog') return void Menu.buildFromTemplate(l).popup({ window: this.win });
    // Eigenes Menue im Aussehen des Browsers. Rollen (Kopieren, Einfuegen ...) gelten der Seite, die vorher dran war.
    if (this.modus) this.schliesseOverlay(false); const z = screen.getCursorScreenPoint(), g = this.win.getContentBounds(), p = ort ?? { x: z.x - g.x, y: z.y - g.y }; this.menueTun = []; const aus = l => l.map(x => x.type === 'separator' ? { strich: true } : { label: x.label?.replace(/&&/g, '&'), bild: x.bild, aus: x.enabled === false, an: x.type === 'checkbox' || x.type === 'radio' ? !!x.checked : undefined, ...(x.submenu ? { unter: aus(x.submenu) } : { nr: this.menueTun.push(x) - 1 }) });
    this.oeffne('menue', { x: Math.round(p.x), y: Math.round(p.y), l: aus(l) }); }
  // Antwort des Menues: Eintrag, Schliessen oder ein Rechtsklick daneben, der ein neues Menue oeffnet
  menueZu(nr, rechts, hinten) {
    if (this.modus?.art !== 'menue') return; const x = this.menueTun?.[nr]; this.schliesseOverlay(); if (x && x.enabled !== false) { const w = this.L.ansichten.wc(this.vorn); if (x.role) w?.[x.role]?.(); else x.click?.({ checked: !x.checked }, this.win, { ctrlKey: !!hinten }); return; }
    if (rechts) { const i = this.sicht.findIndex((s, i) => { const r = this.rechtecke[i]; return r && s.view !== LEER && rechts.x >= r.x && rechts.x < r.x + r.width && rechts.y >= r.y && rechts.y < r.y + r.height; }), r = this.rechtecke[i], w = i < 0 ? this.ui : this.sicht[i].view.webContents; setTimeout(() => { if (!this.win.isDestroyed()) for (const type of ['mouseDown', 'mouseUp']) w.sendInputEvent({ type, button: 'right', clickCount: 1, x: Math.round(rechts.x - (i < 0 ? 0 : r.x)), y: Math.round(rechts.y - (i < 0 ? 0 : r.y)) }); }, 60); } }
  seitenmenue(l, p, marke, tabelle) {
    const { L } = this, wc = l.view.webContents, a = L.a, T = { type: 'separator' }, text = p.selectionText.trim(), kurzT = text.length > 24 ? text.slice(0, 24) + '…' : text, web = /^https?:/.test(p.linkURL), erw = L.erweiterungen.punkte(this, l, p), marken = p.isEditable ? [] : L.markenMenue(this, l, text, marke);
    this.menue([
      ...marken, marken.length > 0 && T,
      ...p.dictionarySuggestions.slice(0, 5).map(w => ({ label: w, click: () => wc.replaceMisspelling(w) })), p.misspelledWord && { label: 'Zum Wörterbuch hinzufügen', click: () => wc.session.addWordToSpellCheckerDictionary(p.misspelledWord) }, p.misspelledWord && T,
      web && { label: 'Link in neuem Tab', click: () => L.oeffne(p.linkURL, { von: l.id, hinten: true }) }, web && this.art === 'haupt' && !/^peek-/.test(l.id) && { label: 'Link als Vorschau öffnen', click: () => L.peekAuf(this, p.linkURL, l) }, web && this.art !== 'mini' && { label: 'Link daneben öffnen (geteilt)', click: () => a.daneben(this, p.linkURL) }, web && { label: 'Link im Mini-Fenster', click: () => L.miniFenster(p.linkURL, l.ktx, l.profil) }, web && !l.ktx.privat && { label: 'Link im privaten Fenster', click: () => L.privatesFenster(p.linkURL) }, p.linkURL && { label: 'Linkadresse kopieren', click: () => clipboard.writeText(p.linkURL.replace(/^mailto:/, '')) }, web && { label: 'Link speichern', click: () => wc.downloadURL(p.linkURL) }, p.linkURL && T,
      p.mediaType === 'image' && { label: 'Bild in neuem Tab', click: () => L.oeffne(p.srcURL, { von: l.id, hinten: true }) }, p.mediaType === 'image' && { label: 'Bild kopieren', click: () => wc.copyImageAt(p.x, p.y) }, p.mediaType === 'image' && { label: 'Bild speichern', click: () => wc.downloadURL(p.srcURL) }, p.mediaType === 'image' && /^https?:/.test(p.srcURL) && { label: 'Bildadresse kopieren', click: () => clipboard.writeText(p.srcURL) }, p.mediaType === 'image' && /^https?:/.test(p.srcURL) && { label: 'Mit Google nach diesem Bild suchen', click: () => L.oeffne('https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(p.srcURL), { von: l.id }) }, p.mediaType === 'image' && T, p.mediaType === 'video' && { label: 'Bild im Bild', click: () => a.bildImBild(this) }, p.mediaType === 'video' && !l.intern && { label: 'Video-Tempo', submenu: L.tempoMenue(l) }, p.mediaType === 'video' && T, tabelle && L.tabellenMenue(this, l, tabelle), tabelle && T,
      p.isEditable && { role: 'undo', label: 'Rückgängig' }, p.isEditable && { role: 'cut', label: 'Ausschneiden', enabled: p.editFlags.canCut }, (text || p.isEditable) && { role: 'copy', label: 'Kopieren', enabled: p.editFlags.canCopy }, p.isEditable && { role: 'paste', label: 'Einfügen' }, p.isEditable && { label: 'Ohne Formatierung einfügen', click: () => wc.pasteAndMatchStyle() }, text && !p.isEditable && { label: `Suchen: „${kurzT.replace(/&/g, '&&')}“`, click: () => L.oeffne(L.suchUrl(text), { von: l.id }) }, text && !p.isEditable && { label: 'Auswahl übersetzen', click: () => a.auswahlUebersetzen(this, text) }, (text || p.isEditable) && T,
      !text && !p.linkURL && !p.isEditable && p.mediaType === 'none' && { label: 'Zurück', enabled: !!l.zurueck, click: () => a.zurueck(this) }, !text && !p.linkURL && !p.isEditable && p.mediaType === 'none' && { label: 'Vor', enabled: !!l.vor, click: () => a.vor(this) }, !text && !p.linkURL && !p.isEditable && { label: 'Neu laden', click: () => a.neuLaden(this) }, !text && !p.linkURL && !p.isEditable && T,
      !l.intern && !l.ktx.privat && { label: 'Ins Notizbuch', submenu: [text && { label: 'Markierten Text', click: () => a.notizAuswahl(this) }, { label: 'Sichtbarer Bereich als Bild', click: () => a.notizFoto(this) }, { label: 'Ganze Webseite als Blätter', click: () => a.notizDruckbild(this) }].filter(Boolean) }, { label: 'Leseansicht', click: () => a.leser(this), enabled: !l.intern }, !l.intern && /^https?:/.test(l.url) && { label: 'Seite abdunkeln', type: 'checkbox', checked: L.dunkel(l), click: () => a.abdunkeln(this, l) }, { label: 'Bildschirmfoto', submenu: [{ label: 'Sichtbarer Bereich', click: () => a.foto(this) }, { label: 'Ganze Seite', click: () => a.foto(this, true) }, { label: 'Ausschnitt und bearbeiten', click: () => a.fotoBearbeiten(this) }] }, { label: 'Seite speichern', click: () => a.speichern(this) }, { label: 'Drucken', click: () => a.drucken(this) }, L.geraete.an && !l.intern && !l.ktx.privat && L.geraete.liste().length > 0 && { label: 'An Gerät senden', submenu: L.geraete.liste().map(g => ({ label: g.name, click: () => a.anGeraet(this, g.id) })) }, ...(erw.length ? [T, ...erw] : []), T, { label: 'Untersuchen', click: () => { wc.inspectElement(p.x, p.y); } },
    ]);
  }
}
// Platzhalter, wenn die Oberflaeche selbst etwas zeigt (Fehler, Tab in anderem Fenster)
const LEER = { setBounds() {}, setBorderRadius() {}, webContents: null };
