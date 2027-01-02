// Verwaltet die echten Chromium-Ansichten hinter den Tabs: erzeugen, laden, schlafen legen, aufwecken.
import { WebContentsView, dialog, nativeTheme } from 'electron'; import path from 'node:path'; import fs from 'node:fs'; import { randomUUID } from 'node:crypto';
import { hostVon, kurz, mitWww } from '../kern/adresse.js'; import { boostCss, boostJs, dunkelFuer } from '../kern/boost.js'; import { Sitzungen } from './sitzungen.js'; import { SEITENTEXT, BERUEHRT, VERGLEICH, RAHMEN, leser } from './skripte.js';
const PRE = n => path.join(import.meta.dirname, '../preload', n), WELT = 991; export { WELT };
export const BOX = (L, o) => ({ ...o, message: L.T(o.message), ...(o.detail && { detail: L.T(o.detail) }), buttons: o.buttons.map(b => L.T(b)) });
export const intern = url => /^pr01ect:/i.test(url);

export class Ansichten {
  constructor(L) { this.L = L; this.m = new Map(); this.fragen = []; this.icons = new Map(); }
  lauf(id) { return this.m.get(id); }
  vonWc(wcId) { for (const l of this.m.values()) if (l.wcId === wcId) return l; }
  wc(id) { const l = this.m.get(id), w = l?.view?.webContents; return w && !w.isDestroyed() ? w : null; }

  neu(id, ktx, profil, url, extra = {}) {
    const l = this.m.get(id) ?? { id, ktx, blockiert: 0, sperren: {}, popups: [], fehler: null, url }; l.profil = profil; l.ktx = ktx; l.intern = intern(url); this.m.set(id, l);
    const s = l.intern ? this.L.internSitzung : this.L.sitzungen.hole(ktx, profil);
    l.view = new WebContentsView({ ...extra, webPreferences: { ...extra.webPreferences, ...(!extra.webContents && { session: s }), preload: PRE(l.intern ? 'intern.cjs' : 'web.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, nodeIntegrationInSubFrames: !l.intern, webviewTag: false, spellcheck: true, safeDialogs: true, focusOnNavigation: false, autoplayPolicy: 'document-user-activation-required', ...(this.L.einst.schriftMin && { minimumFontSize: this.L.einst.schriftMin }), navigateOnDragDrop: false } });
    l.view.setBorderRadius(12); l.grund = !extra.webContents && (ktx.privat || nativeTheme.shouldUseDarkColors); l.view.setBackgroundColor(l.grund ? '#121114' : '#ffffff'); l.wcId = l.view.webContents.id; this.verdrahte(l, l.view.webContents); return l;
  }
  // Seitenaufruf starten, aber erst wenn die Erweiterungen dieser Sitzung geladen sind (hoechstens 6 s)
  los(l, tu, wieder = tu) {
    const wc = l.view.webContents, p = l.intern ? null : wc.session.pr01ectBereit; if (!l.intern) { const roh = tu; tu = w => { roh(w); this.wache(l, w, wieder); }; } if (!p) return tu(wc); l.laedt = true; this.L.sende(); let t;
    Promise.race([p, new Promise(r => { t = setTimeout(r, 6000); })]).then(() => { clearTimeout(t); if (!wc.isDestroyed()) tu(wc); });
  }
  // Selten bleibt ein Aufruf in Chromium stecken, bevor ueberhaupt eine Anfrage das Geraet verlaesst. Dann noch einmal, hoechstens zweimal. Langsame Server betrifft das nicht: Dort ist die Anfrage schon unterwegs.
  wache(l, wc, wieder, mal = 0) {
    const nr = l.wacheNr = (l.wacheNr ?? 0) + 1; l.unterwegs = false; setTimeout(() => { if (l.wacheNr !== nr || l.unterwegs || l.view?.webContents !== wc || wc.isDestroyed() || l.fehler || !wc.isLoadingMainFrame()) return; console.error('Seitenaufruf steckt fest, neuer Versuch'); wc.stop(); setImmediate(() => { if (l.wacheNr !== nr || wc.isDestroyed()) return; wieder(wc); if (mal < 1) this.wache(l, wc, wieder, mal + 1); }); }, this.L.wacheMs ?? 8000).unref?.();
  }
  // Sorgt dafuer, dass der Tab eine lebende Ansicht hat
  hole(id, ktx) {
    const l = this.m.get(id); if (l?.view && !l.view.webContents?.isDestroyed()) return l; const t = ktx.modell.tab(id); if (!t) return null;
    const n = this.neu(id, ktx, ktx.modell.profilVon(id), t.url), h = n.schlaf ?? (ktx.privat || n.intern ? null : ktx.speicher.navLesen(t.alt ?? id)); n.schlaf = null;
    const e = h?.entries?.[h.index];
    this.los(n, wc => { if (e && e.url === t.url) wc.navigationHistory.restore(h).catch(() => {}); else wc.loadURL(t.url).catch(() => {}); }, wc => e && e.url === t.url && wc.navigationHistory.getEntryAtIndex(wc.navigationHistory.getActiveIndex())?.url ? wc.reload() : wc.loadURL(t.url).catch(() => {})); return n;
  }
  laden(id, url, ktx) {
    const l = this.m.get(id); if (l) { l.fehler = null; l.blockiert = 0; l.getippt = true; }
    if (!l?.view || l.view.webContents.isDestroyed() || l.intern !== intern(url)) { if (l?.view) this.zerstoere(id, true); ktx.modell.tabAendern(id, { url }); if (l) l.schlaf = null; this.hole(id, ktx); this.L.fensterNeu(); }
    else this.los(l, wc => wc.loadURL(url).catch(() => {}));
  }
  zerstoere(id, behalten = false) { const l = this.m.get(id); if (!l) return; const v = l.view; l.view = null; l.wcId = null; this.fragen = this.fragen.filter(f => f.tab !== id || (f.antwort(false), false)); if (!behalten) this.m.delete(id); if (v) { for (const f of this.L.fenster) f.entferneAnsicht(v); if (v.webContents && !v.webContents.isDestroyed()) { v.webContents.removeAllListeners('destroyed'); v.webContents.close(); } } }
  // Schliesst mit Rueckfrage der Seite ("Aenderungen verwerfen?"). Liefert false, wenn der Nutzer bleiben will.
  schliesse(id) {
    const l = this.m.get(id), wc = this.wc(id); if (!wc) { this.m.delete(id); return Promise.resolve(true); }
    return new Promise(ok => { let t; const fertig = r => { clearTimeout(t); l.bleibt = null; if (r) this.zerstoere(id); ok(r); }; l.bleibt = () => fertig(false); wc.removeAllListeners('destroyed'); wc.once('destroyed', () => fertig(true)); t = setTimeout(() => fertig(true), 2000); wc.close({ waitForBeforeUnload: true }); });
  }
  // Stehen in diesem Tab Eingaben, die beim Schliessen verloren gingen? Antwortet die Seite nicht, gilt sie als beschaeftigt.
  async ungespeichert(id) {
    const l = this.m.get(id), wc = this.wc(id); if (!wc || l.intern || l.fehler) return false; const ja = p => p.then(r => !!r, () => false);
    const p = [ja(wc.executeJavaScriptInIsolatedWorld(999, [{ code: BERUEHRT }])), ja(wc.executeJavaScriptInIsolatedWorld(WELT, [{ code: VERGLEICH }]))];
    if (l.eingabe) try { for (const f of wc.mainFrame.framesInSubtree) if (f !== wc.mainFrame) p.push(ja(f.executeJavaScript(RAHMEN))); } catch { /* Rahmen gerade weg */ }
    return Promise.race([Promise.all(p).then(r => r.some(Boolean)), new Promise(r => setTimeout(r, 1500, true))]);
  }
  async schlafe(id) {
    const l = this.m.get(id), wc = this.wc(id); if (!wc || l.intern || l.ktx.modell.tab(id)?.immer || wc.isCurrentlyAudible() || wc.isDevToolsOpened() || l.laedt) return false;
    if (await this.ungespeichert(id)) return false; if (this.wc(id) !== wc || this.L.sichtbar().has(id)) return false;
    const n = wc.navigationHistory; l.schlaf = { index: n.getActiveIndex(), entries: n.getAllEntries() }; this.zerstoere(id, true); this.L.sende(); return true;
  }
  gesperrt(wcId, url) { const l = this.vonWc(wcId); if (!l) return; l.blockiert++; const h = hostVon(url); l.sperren[h] = (l.sperren[h] ?? 0) + 1; if (!l.ktx.privat) this.L.zaehle(h); this.L.sende(); }
  nurUnsicher(wcId, url) { const l = this.vonWc(wcId); if (l) setImmediate(() => { l.fehler = { art: 'http', url, host: hostVon(url) }; l.laedt = false; this.L.fensterNeu(); }); }
  imFokus(wcId, url) { const l = this.vonWc(wcId); if (l) l.fokusUrl = url, setImmediate(() => { l.fehler = this.L.fokus.schild(url); l.laedt = false; this.L.fensterNeu(); }); }
  gefahr(wcId, url) { const l = this.vonWc(wcId); if (l) { l.gewarnt = url; setImmediate(() => { l.fehler = { art: 'gefahr', url, host: hostVon(url) }; l.laedt = false; this.L.fensterNeu(); }); } }
  frage(wcId, f) { const l = this.vonWc(wcId); if (!l) return f.antwort(false); this.fragen.push({ id: randomUUID().slice(0, 8), tab: l.id, ...f }); this.L.sende(); }
  downloadBegonnen(wc) { const l = wc && this.vonWc(wc.id); if (l && !wc.isDestroyed() && /^(about:blank)?$/.test(wc.getURL()) && !wc.navigationHistory.canGoBack()) setTimeout(() => { if (this.m.get(l.id) === l) this.L.tabWeg(l.id); }, 50); }

  verdrahte(l, wc) {
    const { L } = this, tab = () => l.ktx.modell.tab(l.id), sp = () => l.ktx.privat ? null : l.ktx.speicher, setze = w => { if (tab()) l.ktx.modell.tabAendern(l.id, w); else Object.assign(l, w); L.sende(); };
    const nav = () => { if (wc.isDestroyed()) return; const n = wc.navigationHistory; l.zurueck = n.canGoBack(); l.vor = n.canGoForward(); if (!l.intern && tab()) sp()?.navSpeichern(l.id, { index: Math.min(29, n.getActiveIndex()), entries: n.getAllEntries().slice(Math.max(0, n.getActiveIndex() - 29), n.getActiveIndex() + 11).map(e => ({ url: e.url, title: e.title })) }); };
    L.tasten(wc, () => L.fensterVon(l.id));
    wc.on('did-navigate', (_, u) => { if (l.intern || !wc.getUserAgent) return; const ua = Sitzungen.uaFuer(u); if (wc.getUserAgent() !== ua) wc.setUserAgent(ua); });   // im Seitenskript derselbe Name wie in der Kopfzeile. Nicht frueher: Mitten in einer Weiterleitung stuerzt Electron dabei ab
    wc.on('did-start-navigation', d => { if (d.isMainFrame && !d.isSameDocument) { l.blockiert = 0; l.sperren = {}; l.popups = []; l.fehler = null; l.bild = null; l.medien = null; l.klang = false; clearTimeout(l.klangUhr); l.klangUhr = null; l.leser = false; l.lesbar = false; l.pdf = false; l.ueberWeiter = l.ueber ?? l.ueberWeiter; l.ueber = null; l.sprache = null; l.stille = false; l.dialoge = 0; this.fragen = this.fragen.filter(f => f.tab !== l.id || (f.antwort(false), false)); for (const f of L.fenster) if (f.zeigtFehler === l.id) L.fensterNeu(); } });
    for (const n of ['did-navigate', 'did-navigate-start']) wc.on(n, () => { l.unterwegs = true; });   // das zweite meldet nur das Handy wc.on('did-start-loading', () => { l.laedt = true; L.sende(); });
    wc.on('did-stop-loading', () => { l.laedt = false; nav(); L.sende(); this.nachbereiten(l, wc); });
    wc.on('did-navigate', (_, url, code) => {
      if (l.grund && !l.intern) { l.grund = false; l.view?.setBackgroundColor('#ffffff'); }   // Seiten ohne eigenen Hintergrund erwarten Weiss
      // Nicht jede Seite meldet ihr Symbol nach jedem Wechsel neu, etwa nach einer Anmeldung. Bis dahin gilt das bisherige derselben Website oder ihr gespeichertes Logo
      const vor = tab() ?? l, symbol = vor.icon && hostVon(vor.url ?? '') === hostVon(url) ? vor.icon : sp()?.logo(url) ?? null;
      if (l.www) { const n = wc.navigationHistory, i = n.getActiveIndex() - 1; if (i >= 0 && n.getEntryAtIndex(i)?.url === l.www.alt) n.removeEntryAtIndex(i); } l.url = url; l.www = null; l.festgelegt = true; l.icon = symbol; { const f = L.fensterVon(l.id); if (f?.fuell?.l === l) L.fuellZu(f); } L.sitzungen.angehoben.delete(wc.id); setze({ url, icon: symbol, zuletzt: tab()?.zuletzt }); nav();
      if (/^https?:/.test(url)) { if (code < 400) { sp()?.besuch(url, ''); L.spurNach(l, url); } wc.setZoomLevel(L.zoomFuer(l.ktx, hostVon(url))); this.boostAnwenden(l); const k = L.sitzungen.ausnahme(url, l.ktx) ? null : L.schutz.kosmetik(url); if (k?.css) wc.insertCSS(k.css, { cssOrigin: 'user' }).catch(() => {}); }
    });
    wc.on('dom-ready', () => { this.boostSkript(l); L.markenZeigen(l); });
    wc.on('did-navigate-in-page', (_, url, haupt) => { if (!haupt) return; if (url.split('#')[0] !== l.url.split('#')[0]) { sp()?.besuch(url, ''); L.spurNach(l, url); setTimeout(() => L.markenZeigen(l), 600); clearTimeout(l.spaeter); l.spaeter = setTimeout(() => this.nachbereiten(l, wc), 2500); } l.url = url; setze({ url }); nav(); });
    wc.on('page-title-updated', (_, titel) => { setze({ titel }); if (/^https?:/.test(l.url)) sp()?.titel(l.url, titel); });
    wc.on('page-favicon-updated', (_, u) => { const url = u.find(x => /^https?:/.test(x)) ?? u[0]; if (url) this.iconHolen(l, wc, url, setze); });
    wc.on('did-fail-load', (_, code, text, url, haupt) => {
      if (!haupt || code === -3 || code === -27) return;
      const w = l.gewarnt !== url && l.fokusUrl !== url && l.www?.alt !== url && mitWww(url, code); if (w) { l.www = { alt: url, neu: w }; setImmediate(() => { if (!wc.isDestroyed() && l.www?.neu === w) wc.loadURL(w).catch(() => {}); }); return; }
      if (l.www) { if (l.www.neu === url) url = l.www.alt; l.www = null; } const a = L.sitzungen.angehoben.get(wc.id), h = hostVon(url); l.laedt = false;
      l.fehler = code === -20 && l.gewarnt === url ? { art: 'gefahr', url, host: h } : code === -20 && l.fokusUrl === url && this.L.fokus.sperrt(url) ? this.L.fokus.schild(url) : a && hostVon(a.url) === h && ![-105, -137, -106, -21].includes(code) ? { art: 'http', url: a.url, host: h } : { art: code <= -200 && code > -300 ? 'zertifikat' : code === -105 || code === -137 ? 'name' : code === -106 || code === -21 ? 'offline' : 'netz', code, text, url, host: h };
      setze({ url }); L.fensterNeu();
    });
    wc.on('render-process-gone', (_, d) => { if (d.reason === 'clean-exit') return; l.laedt = false; l.fehler = { art: 'absturz', url: l.url, host: hostVon(l.url), text: d.reason }; L.fensterNeu(); });
    wc.on('unresponsive', () => { l.haengt = true; L.sende(); }); wc.on('responsive', () => { l.haengt = false; L.sende(); });
    // In die Leiste kommt nur, was laenger als fuenf Sekunden zu hoeren ist. Der Ton einer neuen Nachricht ist keine Musik
    const klang = () => { const an = l.medien === 'laeuft' && (l.audio || l.stumm); if (!an) { clearTimeout(l.klangUhr); l.klangUhr = null; } else if (!l.klang) l.klangUhr ??= setTimeout(() => { l.klangUhr = null; if (this.m.get(l.id) !== l) return; l.klang = true; L.sende(); }, 5000); L.sende(); };
    wc.on('audio-state-changed', e => { l.audio = e.audible; klang(); });
    wc.on('media-started-playing', () => { l.medien = 'laeuft'; klang(); }); wc.on('media-paused', () => { if (l.medien) l.medien = 'pause'; klang(); });
    wc.on('focus', () => L.fensterVon(l.id)?.fokusTab(l.id));
    wc.on('input-event', (_, e) => { if (/^(mouseDown|keyDown|rawKeyDown|gestureTap|touchStart)$/.test(e.type)) l.eingabe = Date.now(); if (e.type === 'mouseDown') { l.maus = { x: e.x, y: e.y }; const f = L.fensterVon(l.id); if (f?.fuell) L.fuellZu(f); } });
    wc.on('enter-html-full-screen', () => L.fensterVon(l.id)?.vollbild(l.id)); wc.on('leave-html-full-screen', () => L.fensterVon(l.id)?.vollbild(null));
    wc.on('context-menu', async (_, p) => { const [marke, tabelle] = await Promise.all([L.markeBei(l, p.x, p.y), p.isEditable ? null : L.tabelleBei?.(l, p.x, p.y)]); L.fensterVon(l.id)?.seitenmenue(l, p, marke, tabelle); });
    wc.on('found-in-page', (_, r) => L.fensterVon(l.id)?.gefunden(r));
    wc.on('destroyed', () => { if (this.m.get(l.id) === l && l.wcId === wc.id) L.tabWeg(l.id); });
    L.bluetooth(wc); wc.on('will-prevent-unload', e => { const f = L.fensterVon(l.id), r = dialog.showMessageBoxSync(f?.win, BOX(L, { type: 'question', message: 'Seite verlassen?', detail: 'Eingaben auf dieser Seite gehen möglicherweise verloren.', buttons: ['Verlassen', 'Bleiben'], defaultId: 1, cancelId: 1 })); if (r === 0) e.preventDefault(); else l.bleibt?.(); });
    // Eigene Dialoge fuer alert/confirm: immer mit Absender und nur ueber dem Tab, der gerade zu sehen ist
    if (wc.listenerCount('-run-dialog') === 1) { wc.removeAllListeners('-run-dialog'); wc.on('-run-dialog', (info, cb) => this.seitendialog(l, wc, info, cb)); }
    wc.on('login', (e, d, info, cb) => { e.preventDefault(); L.anmelden(l, info, cb); });
    wc.on('update-target-url', (_, u) => { const f = L.fensterVon(l.id); if (f) L.schwebe(f, u ? { art: 'ziel', text: kurz(u).slice(0, 300) } : null); });
    wc.on('will-attach-webview', e => e.preventDefault());
    if (l.intern) {
      wc.on('will-navigate', e => { if (!intern(e.url)) { e.preventDefault(); L.oeffne(e.url, { von: l.id }); } }); wc.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) L.oeffne(url, { von: l.id }); return { action: 'deny' }; });
    } else {
      wc.on('will-navigate', e => { if (/^(pr01ect|chrome|devtools):/i.test(e.url) || L.peekStatt?.(l, e.url)) e.preventDefault(); });
      wc.setWindowOpenHandler(d => {
        if (!/^(https?:|about:blank|blob:|$)/i.test(d.url)) return { action: 'deny' };
        if (Date.now() - (l.eingabe ?? 0) > 5000) { l.popups.push(d.url); L.sende(); return { action: 'deny' }; } if (L.peekStatt?.(l, d.url)) return { action: 'deny' }; l.eingabe = 1;   // ein Klick, ein Fenster
        return { action: 'allow', outlivesOpener: true, createWindow: o => L.uebernehme(o, l, d) };
      });
    }
  }
  async seitendialog(l, wc, info, cb) {
    let w = 'Diese Seite'; try { w = new URL(info.frame.url).host || w; } catch { /* Rahmen ohne Adresse */ } if (l.stille || !['alert', 'confirm'].includes(info.dialogType)) return cb(false, '');
    if (!this.L.fensterVon(l.id)?.zeigtTab(l.id)) await new Promise(ok => { const alt = l.wartet; l.wartet = () => { alt?.(); ok(); }; this.L.sende(); });
    if (wc.isDestroyed()) return; const f = this.L.fensterVon(l.id), frage = info.dialogType === 'confirm'; l.dialoge = (l.dialoge ?? 0) + 1; if (!f) return cb(false, '');
    const r = await dialog.showMessageBox(f.win, BOX(this.L, { message: `${w} meldet:`, detail: String(info.messageText).slice(0, 2000), buttons: frage ? ['OK', 'Abbrechen'] : ['OK'], defaultId: 0, cancelId: frage ? 1 : 0, noLink: true, ...(l.dialoge > 1 && { checkboxLabel: 'Keine weiteren Meldungen dieser Seite' }) })); if (r.checkboxChecked) l.stille = true; if (!wc.isDestroyed()) cb(r.response === 0, '');
  }
  async nachbereiten(l, wc) {
    if (/^file:.*\.pdf([?#]|$)/i.test(l.url) && !l.fehler) { l.pdf = true; this.L.sende(); }
    if (wc.isDestroyed() || l.intern || l.ktx.privat && !l.view || !/^https?:/.test(l.url) || l.fehler) return; const url = l.url;
    await new Promise(r => setTimeout(r, 900)); if (wc.isDestroyed() || l.url !== url) return;
    const r = await wc.executeJavaScriptInIsolatedWorld(WELT, [{ code: SEITENTEXT }]).catch(() => null); if (!r || wc.isDestroyed() || l.url !== url) return;
    this.L.bildMerken(l); this.L.nachSeite(l, r.pw); this.L.nachSprache(l, r); if (r.typ === 'application/pdf') { l.pdf = true; this.L.sende(); } if (l.lesbar !== r.lesbar) { l.lesbar = r.lesbar; this.L.sende(); } const { L } = this;
    if (!l.ktx.privat && !l.geheim && L.einst.logbuch && !r.heikel && r.text.length > 200 && !L.einst.logbuchAus.includes(hostVon(url))) l.ktx.speicher.notiere(url, wc.getTitle(), r.text);
  }
  async iconHolen(l, wc, url, setze) {
    try {
      if (!this.icons.has(url) && !(!l.ktx.privat && l.ktx.speicher.icon(url))) {
        const r = await (/^data:/.test(url) ? fetch(url) : l.intern ? null : wc.session.fetch(url)); if (!r?.ok) return; const art = (r.headers.get('content-type') ?? '').split(';')[0], b = Buffer.from(await r.arrayBuffer());
        if (!b.length || b.length > 400_000 || !/^image\/|octet-stream|^$/.test(art)) return; const a = /^image\//.test(art) ? art : 'image/x-icon'; if (url.length > 2000 || l.ktx.privat) this.icons.set(url, { art: a, daten: b }); else l.ktx.speicher.iconSpeichern(url, a, b);
      }
      if (wc.isDestroyed()) return; setze({ icon: url }); if (!l.ktx.privat && url.length <= 2000) l.ktx.speicher.titel(l.url, wc.getTitle(), url);
    } catch { /* Symbol fehlt eben */ }
  }
  icon(url) { return this.icons.get(url) ?? this.L.speicher.icon(url); }

  // --- Seitenwerkzeuge
  // Eigene Skripte laufen in einer eigenen Welt: Die Seite kommt nicht an sie heran, und sie nicht an pr01ect
  boostSkript(l) { const wc = l.view?.webContents, h = hostVon(l.url ?? ''), js = !l.intern && wc && !wc.isDestroyed() && /^https?:/.test(l.url) ? boostJs(this.L.boostVon(l.ktx, h), h) : ''; if (js) wc.executeJavaScriptInIsolatedWorld(1008, [{ code: js }]).then(f => { l.boostFehler = f || null; }, () => {}); }
  async boostAnwenden(l) {
    const wc = l.view?.webContents; if (!wc || wc.isDestroyed() || l.intern) return; const alt = l.boostKey; l.boostKey = null; if (alt) wc.removeInsertedCSS(alt).catch(() => {});
    const nr = l.boostNr = (l.boostNr ?? 0) + 1, b = l.boostVorschau ?? this.L.boostVon(l.ktx, hostVon(l.url)), e = /^https?:/.test(l.url) ? this.L.einst : null, css = boostCss(b, e), nacht = !!e && e.dunkelArt !== 'dimmen' && dunkelFuer(b, e);
    if (nacht !== !!l.nacht) { l.nacht = nacht; l.view.setBackgroundColor?.(nacht ? '#141414' : '#ffffff'); }   // kein weisser Blitz zwischen zwei Seiten
    if (!css) return; const k = await wc.insertCSS(css, { cssOrigin: 'user' }).catch(() => null); if (l.boostNr === nr) l.boostKey = k; else if (k && !wc.isDestroyed()) wc.removeInsertedCSS(k).catch(() => {});   // inzwischen kam schon die naechste Aenderung
  }
  skript(id, code, welt = true) { const wc = this.wc(id); return wc ? (welt ? wc.executeJavaScriptInIsolatedWorld(WELT, [{ code }], true) : wc.executeJavaScript(code, true)).catch(() => null) : Promise.resolve(null); }
  get leseCode() { return this.leseCodeMerk ??= fs.readFileSync(path.join(import.meta.dirname, '../../node_modules/@mozilla/readability/Readability.js'), 'utf8').replace(/if \(typeof module[\s\S]*$/, ''); }
  async leser(id) {
    const l = this.lauf(id), wc = this.wc(id); if (!wc || l.intern) return; 
    const r = await this.skript(id, leser(this.leseCode, this.L.einst.leser, this.L.T)); l.leser = r === 'an'; this.L.sende(); return r;
  }
}
