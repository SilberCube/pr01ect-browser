// Das Fenster auf dem Handy: gleiche Logik wie am Rechner, andere Anordnung. Unten die Leiste, darueber die Seite, Tabs und Menue als Blaetter.
import { Fenster as Basis } from '@browser/haupt/fenster.js'; import { masse, clipboard } from '../schicht/electron.js'; import { ruf } from '../schicht/nativ.js'; import { hostVon } from '@browser/kern/adresse.js';
export const BALKEN = 58, KLEIN = 26, LUFT = 8;
const UNTEN = new Set(['schild', 'welt', 'merken', 'boost', 'suche']);   // kleine Blaetter: Die Seite darueber bleibt bedienbar
export class Fenster extends Basis {
  constructor(L, ktx, o = {}) { super(L, ktx, o); this.zu = true; this.overlay.vorn = true; this.kompakt = true; this.blatt = null; this.klein = false; }
  get leiste() { return masse.w; } get breite() { return 0; } get kopf() { return masse.oben; }
  get tippt() { return masse.tastatur > 0 && this.zu && !this.blatt && !this.belegt; }
  get quer() { return masse.w > masse.h; }
  randBereit() {} deckeRand() {} spaehVor() {} spaehe() {}
  layout() {
    if (this.win.isDestroyed()) return; if (this.fuell) this.zu && !this.blatt && !this.belegt ? this.L.fuellLage(this) : this.L.fuellZu(this); const { w: W, h: H, oben, unten, links, rechts, tastatur } = masse, C = this.win.contentView; this.win.zuUi = !!(!this.zu || this.blatt || !this.L.einst.eingerichtet && !this.ktx.privat);
    const b = this.tippt ? tastatur : (this.klein ? KLEIN : BALKEN) + unten; this.inhalt = { x: links, y: oben, width: W - links - rechts, height: Math.max(120, H - oben - b) };
    this.win.spiel = !this.voll && !this.tippt && this.L.einst.leisteWeg ? { unten: this.inhalt.y + this.inhalt.height, weit: BALKEN - KLEIN, klein: this.klein } : null;   // die Flaeche der Seite bleibt gleich gross, die Leiste liegt darueber
    if (this.voll) { const v = this.voll === this.peek?.id ? this.L.ansichten.lauf(this.voll)?.view : this.sicht.find(s => s.id === this.voll)?.view; if (v) { v.setBorderRadius(0); v.setBounds({ x: 0, y: 0, width: W, height: H }); C.addChildView(v); if (this.modus) C.addChildView(this.overlay); } }
    else { this.rechtecke = this.teile(this.inhalt); this.sicht.forEach((s, i) => { const r = this.rechtecke[i]; if (r) { s.view.setBorderRadius(16); s.view.setBounds(r); } }); this.L.peekLage?.(this); }
    if (this.modus && tastatur > 0) this.modus.tastaturDa = true;   // ab jetzt entscheidet der Mensch, ob sie offen bleibt
    if (this.modus) { const a = this.modus.art, h = H - tastatur; if (a === 'hinweis') this.overlay.setBounds({ x: 0, y: oben, width: W, height: 84 }); else if (UNTEN.has(a)) { const g = a === 'suche' ? 72 : Math.min((this.modus.h ?? 330) - 26, h - oben - 90), u = tastatur || unten; this.overlay.setBounds({ x: 0, y: H - u - g, width: W, height: g + (tastatur ? 0 : unten) }); } else this.overlay.setBounds({ x: 0, y: 0, width: W, height: h }); }
    this.win.deckel = this.voll ? [] : [{ x: 0, y: this.inhalt.y + this.inhalt.height, w: W, h: H }, { x: 0, y: 0, w: W, h: oben }, ...this.teilerStreifen()];
  }
  // Hochkant liegen geteilte Seiten uebereinander, quer nebeneinander
  teile(r) { if (this.quer || !this.split() || this.split().kinder.length === 4) return super.teile(r); return super.teile({ x: r.y, y: r.x, width: r.height, height: r.width }).map(q => ({ x: q.y, y: q.x, width: q.height, height: q.width })); }
  teilerStreifen() { if (this.peekDa) return []; const r = this.rechtecke ?? [], n = this.split()?.kinder.length ?? 1; if (n < 2 || n === 4) return []; return r.slice(0, -1).map(q => this.quer ? { x: q.x + q.width - 6, y: q.y, w: 20, h: q.height } : { x: q.x, y: q.y + q.height - 6, w: q.width, h: 20 }); }
  zeige() { this.klein = false; super.zeige(); } aktiviere(id, fokus) { const war = this.aktiv; super.aktiviere(id, fokus); if (war !== id) { this.zu = true; this.blatt = null; this.layout(); this.sende(true); } }
  oeffne(art, daten) { this.klein = false; if (art !== 'hinweis') ruf('tastaturWeg'); if (!['menue', 'dialog'].includes(art)) this.zu = true; this.blatt = null; super.oeffne(art, daten); if (this.modus) this.holeTastatur(this.modus); } schliesseOverlay(f) { super.schliesseOverlay(f); this.layout(); }
  // Android oeffnet die Tastatur beim Fokus nur einmal, und das geht auf langsamen Handys manchmal verloren. Steht der Cursor in einem Feld und sie war noch nicht da, noch einmal bitten.
  holeTastatur(m, n = 0) { setTimeout(async () => { const offen = () => n < 8 && this.modus === m && !m.tastaturDa && !this.win.isDestroyed(); if (!offen()) return; const feld = await this.overlay.webContents.executeJavaScript("!!document.activeElement?.matches('textarea,input:not([type=checkbox],[type=radio],[type=range],[type=color],[type=button],[type=file])')").catch(() => false); if (!offen()) return; if (feld) ruf('tastaturAuf'); this.holeTastatur(m, n + 1); }, 700); }
  schrumpfe(an) { if (this.klein === an || an && (this.modus || !this.zu || this.blatt || this.peekDa || this.voll || this.tippt || this.fuell)) return; this.klein = an; this.layout(); this.sende(true); }
  tafel(was) { this.klein = false; const zu = was === 'tabs' ? !this.zu : this.blatt === was; if (this.modus) this.schliesseOverlay(false); this.zu = !(was === 'tabs' && !zu); this.blatt = was && was !== 'tabs' && !zu ? was : null; ruf('tastaturWeg'); this.layout(); this.sende(true); if (this.zu && !this.blatt) this.fokus(); }
  bild() { const b = super.bild(); if (b.peek) b.peek.r = this.L.peekKarte(this); const l = this.L.ansichten.lauf(this.aktiv), f = b.fenster; Object.assign(f, { zu: this.zu, blatt: this.blatt, klein: this.klein, tippt: this.tippt, kompakt: true, breite: masse.w, schmal: false, zeile: false, masse: { ...masse }, quer: this.quer, privatOffen: this.L.fenster.some(x => x.ktx.privat), titel: l?.titel ?? '', kannPip: !!l?.medien, bild: Object.fromEntries((this.sicht ?? []).map(s => [s.id, this.L.ansichten.lauf(s.id)?.bild ?? null])), da: Object.fromEntries((this.sicht ?? []).map(s => [s.id, !!s.view.seite && !!this.L.ansichten.lauf(s.id)?.gemalt])), update: this.L.update?.bereit ? this.L.update.version : null, handys: this.L.geraete?.an ? this.L.geraete.liste().length : 0, desktop: !!l?.desktop }); if (f.art === 'mini' && b.tab) f.miniHost = hostVon(b.tab.url); return b; }
  // Langer Druck auf Link oder Bild: Vorschau und Teilen zuerst, was es auf dem Handy nicht gibt faellt weg
  menue(l, ort) { const weg = new Set(['Untersuchen', 'Link im Mini-Fenster', 'In neues Fenster', 'Neues Mini-Fenster', 'Größer']); super.menue(l.filter(x => x && !weg.has(x.label)), ort); }
  seitenmenue(l, p, marke) {
    const { L } = this, web = /^https?:/.test(p.linkURL), alt = this.menue; this.menue = v => { this.menue = alt; const a = web ? [{ label: 'Vorschau', click: () => L.peekAuf(this, p.linkURL, l) }, { label: 'Link teilen …', click: () => ruf('teilen', { url: p.linkURL, text: p.linkText }) }] : p.mediaType === 'image' ? [{ label: 'Bild teilen …', click: () => ruf('teilen', { url: p.srcURL }) }] : []; this.kopfzeile = web ? p.linkURL : p.mediaType === 'image' ? p.srcURL : ''; if (web || p.mediaType === 'image') { const i = v.findIndex(x => x?.label === 'Leseansicht'); if (i > 0) v = v.slice(0, i); while (v.length && (!v.at(-1) || v.at(-1).type === 'separator')) v.pop(); } this.menue([...a, ...v]); }; super.seitenmenue(l, p, marke); if (this.menue !== alt) this.menue = alt;
  }
  knopfFarben() { return {}; }
}
Fenster.prototype.kopiere = t => clipboard.writeText(t);
