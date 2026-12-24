// Ein Fenster: unten die Oberflaeche (Leiste + Werkzeugzeile), darueber die Webseiten, ganz oben das Overlay.
import { BrowserWindow, WebContentsView, Menu, clipboard, screen, nativeTheme } from 'electron'; import path from 'node:path';
import { hostVon, SUCHMASCHINEN } from '../kern/adresse.js'; import { intern } from './ansichten.js';
export const KOPF = 44, RAND = 8, MINI_KOPF = 40, SCHATTEN = 26, GLEITEN = { duration: 190, easing: 'ease-out' };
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
    this.ui.on('did-finish-load', () => { if (this.win.isVisible()) return this.sende(); if (max) this.win.maximize(); this.win.show(); this.sende(); });
    for (const e of ['focus', 'blur']) this.win.on(e, () => this.sende()); for (const e of ['resize', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen', 'restore']) this.win.on(e, () => { this.layout(); this.sende(); L.fensterMerken(); });
    this.win.on('move', () => L.fensterMerken()); this.win.on('focus', () => { L.letztes = this; }); this.win.on('query-session-end', () => { this.geprueft = true; }); this.win.on('close', e => { if (!this.geprueft && L.schliessFrage(this)) return e.preventDefault(); this.zuletztAktiv = this.aktiv; this.zuletztGrenzen = this.win.getNormalBounds(); this.zuGeht = true; L.fensterMerken(true); }); this.win.on('closed', () => L.fensterZu(this));
    if (process.platform === 'win32') this.win.on('app-command', (_, c) => { if (c === 'browser-backward') L.a.zurueck(this); if (c === 'browser-forward') L.a.vor(this); });
  }
  static n = 0; PRE = PRE;
  eigen(wc) { wc.on('will-navigate', e => e.preventDefault()); wc.setWindowOpenHandler(() => ({ action: 'deny' })); this.L.tasten(wc, () => this); wc.setZoomFactor(1); }
  dunkel() { return this.ktx.privat || nativeTheme.shouldUseDarkColors; }
  knopfFarben(mini = this.art === 'mini') { return { color: '#00000000', symbolColor: this.dunkel() ? '#f1ebfa' : '#170a2b', height: (mini ? MINI_KOPF : KOPF) - 2 }; }
  get b() { return this.ktx.modell.bereich(this.bereich) ?? this.ktx.modell.z.bereiche[0]; }
  // Jedes Fenster merkt sich seinen eigenen Tab je Bereich; sonst gilt der zuletzt im Bereich benutzte
  get aktiv() {
    if (this.art === 'mini') return this.miniTab; const b = this.b; if (!Object.hasOwn(this.akt, b.id)) return b.aktiv; const k = this.akt[b.id]; if (k === null) return null;
    const o = this.ktx.modell.finde(k); if (o && (o.bereich ? o.bereich === b : o.profil === b.profil)) return k; delete this.akt[b.id]; return b.aktiv;
  }
  get leiste() { return this.L.einst.schmal ? 64 : this.kompakt ? Math.max(236, this.L.einst.breite) : this.L.einst.breite; }
  get breite() { return this.art === 'mini' || this.zu ? 0 : this.leiste; }
  get kopf() { return this.art === 'mini' ? MINI_KOPF : (this.kompakt ? RAND : KOPF) + (this.L.einst.zeile && !this.ktx.privat ? 32 : 0); }

  // --- Anordnung
  layout(gleiten) {
    if (this.fuell) this.L.fuellZu(this);
    if (this.win.isDestroyed()) return; const [W, H] = this.win.getContentSize(), k = this.kopf, w = this.breite, l = w || RAND;
    this.inhalt = { x: l, y: k, width: Math.max(100, W - l - RAND), height: Math.max(100, H - k - RAND) };
    if (this.voll) { const v = this.voll === this.peek?.id ? this.L.ansichten.lauf(this.voll)?.view : this.sicht.find(s => s.id === this.voll)?.view; if (v) { v.setBorderRadius(0); v.setBounds({ x: 0, y: 0, width: W, height: H }); this.win.contentView.addChildView(v); if (this.modus) this.win.contentView.addChildView(this.overlay); } }
    else { this.rechtecke = this.teile(this.inhalt); this.sicht.forEach((s, i) => { const r = this.rechtecke[i]; if (!r) return; s.view.setBorderRadius(12); s.view.setBounds(r, gleiten ? { animate: GLEITEN } : undefined); }); this.L.peekLage?.(this, gleiten); }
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
  // Reihenfolge von unten nach oben: Seite, Peek, schwebende Leiste, Overlay
  stapel() { const k = this.win.contentView; this.L.peekStapel?.(this); if (this.spaehDa) k.addChildView(this.spaehView); if (this.modus) k.addChildView(this.overlay); }
  // Versteckte Seitenleiste gleitet ueber die Seite, ohne sie zu verschieben
  spaehe(an, halten = 0) {
    if (this.win.isDestroyed() || this.art === 'mini' || an && (!this.zu || this.voll)) return; clearTimeout(this.spaehUhr); if (an && halten) this.spaehUhr = setTimeout(() => this.spaehe(false), halten);
    if (this.spaeh === an) return; this.spaeh = an; if (!an) { this.sende(); setTimeout(() => { if (!this.spaeh && this.spaehDa && !this.win.isDestroyed()) { this.win.contentView.removeChildView(this.spaehView); this.spaehDa = false; if (this.win.isFocused() && !this.belegt) this.fokus(); } }, 230); return; }
    if (!this.spaehView) { this.spaehView = new WebContentsView({ webPreferences: { preload: PRE, session: this.L.internSitzung, sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false, focusOnNavigation: false } }); this.spaehView.setBackgroundColor('#00000000'); this.eigen(this.spaehView.webContents); this.spaehBereit = this.spaehView.webContents.loadURL('pr01ect://leiste/?schwebt').catch(() => {}); this.spaehBereit.then(() => this.sende()); }
    this.spaehDa = true; this.layout(); this.stapel(); this.sende();
  }
  sag(d) { this.ui.send('ereignis', d); if (this.spaehView && !this.spaehView.webContents.isDestroyed()) this.spaehBereit.then(() => this.spaehView.webContents.send('ereignis', d)); }
  get belegt() { return !!this.modus && !this.modus.ruhig; }
  get vorn() { return this.peekDa && this.peek ? this.peek.id : this.aktiv; }
  zeigtTab(id) { return !!this.peekDa && this.peek?.id === id || this.sicht.some(s => s.id === id && s.view !== LEER); }
  gestohlen(id) { const s = this.sicht.find(q => q.id === id); if (s?.view && s.view !== LEER) this.win.contentView.removeChildView(s.view); this.sicht = this.sicht.map(q => q.id === id ? { id, view: LEER } : q); this.fremd = id; this.sende(); }
  entferneAnsicht(v) { if (!this.win.isDestroyed() && this.peek && this.L.ansichten.lauf(this.peek.id)?.view === null) this.win.contentView.removeChildView(v); if (!this.win.isDestroyed() && this.sicht.some(s => s.view === v)) { this.win.contentView.removeChildView(v); this.sicht = this.sicht.map(s => s.view === v ? { id: s.id, view: LEER } : s); } }
  titel() { const t = this.ktx.modell.tab(this.aktiv); this.win.setTitle((t?.titel ? t.titel + ' – ' : '') + 'pr01ect' + (this.ktx.privat ? ' (privat)' : '')); }
  aktiviere(id, fokus = true) {
    if (this.art === 'mini') return; const o = this.ktx.modell.finde(id); if (id && !o) return; if (o?.bereich && o.bereich.id !== this.bereich) this.bereich = o.bereich.id; else if (o?.ort === 'favoriten' && this.b.profil !== o.profil) this.bereich = this.ktx.modell.z.bereiche.find(b => b.profil === o.profil)?.id ?? this.bereich;
    this.fremd = null; this.L.letztes = this; this.L.fuellZu?.(this); if (this.modus?.art === 'merken') this.schliesseOverlay(false); this.akt[this.bereich] = id; this.ktx.modell.aktiviere(this.bereich, id); this.L.verlaufTabs(id); this.zeige(); if (fokus && id) this.fokus();
  }
  fokusTab(id) { if (this.modus && ['schild', 'boost'].includes(this.modus.art) && !this.modus.halten) this.schliesseOverlay(false); if (this.art !== 'mini' && this.aktiv !== id && this.split()?.kinder.includes(id)) { this.akt[this.bereich] = id; this.ktx.modell.aktiviere(this.bereich, id); this.titel(); this.sende(); } }
  fokus() { const wc = this.L.ansichten.wc(this.vorn); if (this.belegt || this.win.isDestroyed()) return; if (wc && this.zeigtTab(this.vorn)) wc.focus(); else this.ui.focus(); }
  vollbild(id) { this.voll = id; if (!id && this.win.isFullScreen() && !this.f11) this.win.setFullScreen(false); this.zeige(); if (id && !this.belegt) { const h = hostVon(this.L.ansichten.lauf(id)?.url ?? '') || 'Die Seite'; this.oeffne('hinweis', { ruhig: true, text: h }); const m = this.modus; setTimeout(() => { if (this.modus === m && !this.win.isDestroyed()) this.schliesseOverlay(false); }, 3500); } else if (!id && this.modus?.ruhig) this.schliesseOverlay(false); }

  // --- Overlay
  oeffne(art, daten = {}) { const alt = this.modus; this.modus = null; alt?.beiSchluss?.(); this.modus = { art, ...daten }; this.win.contentView.addChildView(this.overlay); this.overlay.setVisible(true); this.layout(); { const { kandidat, ...m } = this.modus; this.overlay.webContents.send('modus', m); } if (!daten.ruhig) this.overlay.webContents.focus(); this.sende(); }
  schliesseOverlay(fokus = true) { if (!this.modus) return; const m = this.modus; this.modus = null; this.win.contentView.removeChildView(this.overlay); this.overlay.webContents.send('modus', null); if (m.art === 'suche') this.L.ansichten.wc(this.vorn)?.stopFindInPage('keepSelection'); m.beiSchluss?.(); if (fokus) this.fokus(); this.sende(); }
  gefunden(r) { if (r.finalUpdate) this.overlay.webContents.send('ereignis', { art: 'gefunden', nr: r.activeMatchOrdinal, von: r.matches }); }
  meldung(text, aktion) { if (this.kompakt && this.zu && !this.voll) this.spaehe(true, 4200); this.sag({ art: 'meldung', text, aktion }); }

  // --- Was die Oberflaeche sieht
  sende() { if (this.win.isDestroyed() || this.wartet) return; this.wartet = true; setTimeout(() => { this.wartet = false; if (this.win.isDestroyed()) return; const b = this.bild(); this.ui.send('zustand', b); this.overlay.webContents.send('zustand', b); if (this.spaehView && !this.spaehView.webContents.isDestroyed()) this.spaehView.webContents.send('zustand', b); if (this.peekRahmen && !this.peekRahmen.webContents.isDestroyed()) this.peekRahmen.webContents.send('zustand', b); if (this.kompakt && this.zu && b.fragen.length && !this.spaeh) this.spaehe(true); }, 16); }
  bild() {
    const { L, ktx } = this, z = ktx.modell.z, lauf = {}, akt = this.aktiv, t = this.art === 'mini' ? L.ansichten.lauf(this.miniTab) : ktx.modell.tab(akt);
    const erw = !ktx.privat && L.erweiterungen.liste.some(e => e.an);
    for (const [id, l] of L.ansichten.m) if (l.ktx === ktx) lauf[id] = { wach: !!l.view, laedt: !!l.laedt, zurueck: !!l.zurueck, vor: !!l.vor, audio: !!l.audio, stumm: !!l.stumm, blockiert: l.blockiert, sperren: id === akt ? l.sperren : undefined, fehler: l.fehler, leser: !!l.leser, lesbar: !!l.lesbar, pdf: !!l.pdf, sprache: l.sprache && l.sprache !== L.sprache.ziel && this.L.sprache.moeglich(l.sprache) ? l.ueber ? 'an' : 'da' : null, popups: l.popups.length, medien: l.view && l.medien && (l.audio || l.medien === 'pause' || l.stumm) ? l.medien : null, haengt: !!l.haengt };
    const { anmeldung, ...einst } = L.einst;
    return { fenster: { id: this.id, art: this.art, privat: ktx.privat, dunkel: this.dunkel(), bereich: this.b.id, aktiv: akt, erw, breite: this.leiste, schmal: L.einst.schmal, kompakt: this.kompakt, max: this.win.isMaximized(), vorn: this.win.isFocused(), zeile: L.einst.zeile && !ktx.privat && this.art !== 'mini', zu: this.zu, spaeh: this.spaeh, voll: !!this.voll, inhalt: this.inhalt, rahmen: this.rechtecke, split: this.split()?.id ?? null, fremd: this.fremd === akt ? akt : null, modus: this.modus?.art ?? null, zoom: Math.round(100 * 1.2 ** L.zoomFuer(ktx, hostVon(t?.url ?? ''))) },
      bereiche: this.probe ? z.bereiche.map(b => b.id === this.probe.id ? { ...b, welt: this.probe.welt } : b) : z.bereiche, knoten: z.knoten, favoriten: z.favoriten[this.b.profil] ?? [], tab: t ? { url: t.url, titel: t.titel, icon: t.icon } : null, gemerkt: !!t && !ktx.privat && L.speicher.gemerkt(t.url), boost: !!t && !!L.boostVon(ktx, hostVon(t.url)), ausnahme: !!t && L.ausnahmen(ktx).includes(hostVon(t.url)), unsicher: !!t && t.url.startsWith('https:') && L.sitzungen.zertifikatErlaubt.has(hostVon(t.url)),
      peek: this.peekDa && this.peek ? (l => l && { url: l.url, titel: l.titel, laedt: !!l.laedt, fehler: !!l.fehler, r: (k => ({ ...k, x: k.x - this.inhalt.x, y: k.y - this.inhalt.y }))(L.peekKarte(this)) })(L.ansichten.lauf(this.peek.id)) : null,
      lauf, zeile: L.einst.zeile && !ktx.privat ? L.speicher.lesezeichen().filter(b => !b.ordner || b.ordner.split(' / ')[0] === 'Symbolleiste').slice(0, 40).map(({ url, titel, icon }) => ({ url, titel, icon })) : [], fragen: L.ansichten.fragen.filter(f => f.tab === akt || this.split()?.kinder.includes(f.tab)).map(({ antwort, ...f }) => f), downloads: L.sitzungen.downloadListe(ktx.privat).slice(0, 6), einst, archiv: z.archiv.length, suchname: SUCHMASCHINEN[L.einst.suchmaschine]?.name ?? 'Websuche', plattform: process.platform };
  }

  // --- Kontextmenues
  menue(vorlage) { const T = this.L.T, u = l => l.filter(Boolean).map(x => ({ ...x, ...(x.label && { label: T(x.label) }), ...(Array.isArray(x.submenu) && { submenu: u(x.submenu) }) })); Menu.buildFromTemplate(u(vorlage)).popup({ window: this.win }); }
  seitenmenue(l, p) {
    const { L } = this, wc = l.view.webContents, a = L.a, T = { type: 'separator' }, text = p.selectionText.trim(), kurzT = text.length > 24 ? text.slice(0, 24) + '…' : text, web = /^https?:/.test(p.linkURL);
    this.menue([
      ...p.dictionarySuggestions.slice(0, 5).map(w => ({ label: w, click: () => wc.replaceMisspelling(w) })), p.misspelledWord && { label: 'Zum Wörterbuch hinzufügen', click: () => wc.session.addWordToSpellCheckerDictionary(p.misspelledWord) }, p.misspelledWord && T,
      web && { label: 'Link in neuem Tab', click: () => L.oeffne(p.linkURL, { von: l.id, hinten: true }) }, web && this.art !== 'mini' && { label: 'Link daneben öffnen (geteilt)', click: () => a.daneben(this, p.linkURL) }, web && { label: 'Link im Mini-Fenster', click: () => L.miniFenster(p.linkURL, l.ktx, l.profil) }, web && !l.ktx.privat && { label: 'Link im privaten Fenster', click: () => L.privatesFenster(p.linkURL) }, p.linkURL && { label: 'Linkadresse kopieren', click: () => clipboard.writeText(p.linkURL.replace(/^mailto:/, '')) }, web && { label: 'Link speichern', click: () => wc.downloadURL(p.linkURL) }, p.linkURL && T,
      p.mediaType === 'image' && { label: 'Bild in neuem Tab', click: () => L.oeffne(p.srcURL, { von: l.id, hinten: true }) }, p.mediaType === 'image' && { label: 'Bild kopieren', click: () => wc.copyImageAt(p.x, p.y) }, p.mediaType === 'image' && { label: 'Bild speichern', click: () => wc.downloadURL(p.srcURL) }, p.mediaType === 'image' && /^https?:/.test(p.srcURL) && { label: 'Bildadresse kopieren', click: () => clipboard.writeText(p.srcURL) }, p.mediaType === 'image' && /^https?:/.test(p.srcURL) && { label: 'Mit Google nach diesem Bild suchen', click: () => L.oeffne('https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(p.srcURL), { von: l.id }) }, p.mediaType === 'image' && T, p.mediaType === 'video' && { label: 'Bild im Bild', click: () => a.bildImBild(this) }, p.mediaType === 'video' && T,
      p.isEditable && { role: 'undo', label: 'Rückgängig' }, p.isEditable && { role: 'cut', label: 'Ausschneiden', enabled: p.editFlags.canCut }, (text || p.isEditable) && { role: 'copy', label: 'Kopieren', enabled: p.editFlags.canCopy }, p.isEditable && { role: 'paste', label: 'Einfügen' }, p.isEditable && { label: 'Ohne Formatierung einfügen', click: () => wc.pasteAndMatchStyle() }, text && !p.isEditable && { label: `Suchen: „${kurzT.replace(/&/g, '&&')}“`, click: () => L.oeffne(L.suchUrl(text), { von: l.id }) }, text && !p.isEditable && { label: 'Auswahl übersetzen', click: () => a.auswahlUebersetzen(this, text) }, (text || p.isEditable) && T,
      !text && !p.linkURL && !p.isEditable && p.mediaType === 'none' && { label: 'Zurück', enabled: !!l.zurueck, click: () => a.zurueck(this) }, !text && !p.linkURL && !p.isEditable && p.mediaType === 'none' && { label: 'Vor', enabled: !!l.vor, click: () => a.vor(this) }, !text && !p.linkURL && !p.isEditable && { label: 'Neu laden', click: () => a.neuLaden(this) }, !text && !p.linkURL && !p.isEditable && T,
      { label: 'Leseansicht', click: () => a.leser(this), enabled: !l.intern }, { label: 'Bildschirmfoto', submenu: [{ label: 'Sichtbarer Bereich', click: () => a.foto(this) }, { label: 'Ganze Seite', click: () => a.foto(this, true) }, { label: 'Ausschnitt und bearbeiten', click: () => a.fotoBearbeiten(this) }] }, { label: 'Seite speichern', click: () => a.speichern(this) }, { label: 'Drucken', click: () => a.drucken(this) }, L.geraete.an && !l.intern && !l.ktx.privat && L.geraete.liste().length > 0 && { label: 'An Gerät senden', submenu: L.geraete.liste().map(g => ({ label: g.name, click: () => a.anGeraet(this, g.id) })) }, T, { label: 'Untersuchen', click: () => { wc.inspectElement(p.x, p.y); } },
    ]);
  }
}
// Platzhalter, wenn die Oberflaeche selbst etwas zeigt (Fehler, Tab in anderem Fenster)
const LEER = { setBounds() {}, setBorderRadius() {}, webContents: null };
