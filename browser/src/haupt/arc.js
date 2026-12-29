// Peek (Link als schwebende Karte ueber der Seite) und Videos, die beim Tabwechsel als kleines Fenster weiterlaufen.
import { WebContentsView, ipcMain } from 'electron'; import { randomUUID } from 'node:crypto'; import { hauptdomain } from '../kern/schutz.js'; import { hostVon } from '../kern/adresse.js'; import { gleite, stelle, GEHT, RUHIG } from './gleiten.js'; import { BILD_AUTO, BILD_ZURUECK } from './skripte.js';
const GEMALT = `new Promise(r => { const f = () => requestAnimationFrame(() => r(1)); try { new PerformanceObserver(l => { if (l.getEntriesByName('first-contentful-paint').length) f(); }).observe({ type: 'paint', buffered: true }); } catch { f(); } setTimeout(r, 4000); })`;
export const ARC_STANDARD = { peek: true, pipAuto: true };
// Anmelden und Bezahlen braucht den Tab selbst, sonst kommt die Seite nicht zurueck
// Google, YouTube und andere fuehren ueber eine eigene Adresse nach draussen (/url?q=https://...). Es zaehlt, wohin es wirklich geht.
export const umleitungsziel = u => { try { const x = new URL(u); if (/\/(url|redirect|l\.php|out|leave|link|safelink\w*)?\/?$/i.test(x.pathname)) for (const v of x.searchParams.values()) if (/^https?:\/\/[^/]+\./i.test(v)) return v; } catch { /* keine Adresse */ } return u; };
export const bleibtImTab = u => /(^|[./_?&=-])(log-?in|sign-?in|sign-?up|anmeld\w*|auth\w*|oauth2?|sso|idp|shibboleth|saml2?|accounts?|checkout|pay|payment|kasse)([./_?&=-]|$)/i.test(u.replace(/^https?:\/\//, ''));
export function arcEin(L) {
  const web = u => /^https?:/.test(u ?? '');
  Object.assign(L, {
    peekWill(l, url, umschalt) {
      if (!this.einst.peek || !web(url) || !web(l?.url) || /^(peek|mini)-/.test(l.id)) return false; const f = this.fensterVon(l.id); if (f?.art !== 'haupt') return false; if (umschalt) return true;
      const o = l.ktx.modell.finde(l.id), ziel = umleitungsziel(url); return !!o && o.ort !== 'heute' && hauptdomain(ziel) !== hauptdomain(l.url) && !bleibtImTab(ziel);
    },
    // Die Seite geht selbst zu einem Link: nur als Karte, wenn er gerade wirklich angeklickt wurde. Anmeldungen per Formular oder Skript bleiben so im Tab.
    peekStatt(l, url) {
      const k = l.klickLink, f = this.fensterVon(l.id); if (!k || k.url !== url || Date.now() - k.zeit > 1500 || !f || !this.peekWill(l, url, false)) return false;
      l.klickLink = null; setImmediate(() => { if (!f.win.isDestroyed()) this.peekAuf(f, url, l); }); return true;
    },
    peekAuf(f, url, l) {
      this.peekZu(f, true); const id = 'peek-' + randomUUID().slice(0, 8), n = this.ansichten.neu(id, l.ktx, l.profil, url); n.herkunft = l.url; f.peek = { id, von: l.id, neu: true, bereit: process.platform === 'android' }; if (!f.peek.bereit) this.peekWarte(f, n, id);
      if (!f.peekRahmen) { const v = f.peekRahmen = new WebContentsView({ webPreferences: { preload: f.PRE, session: this.internSitzung, sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false, focusOnNavigation: false } }); v.setBackgroundColor('#00000000'); v.setBorderRadius(12); f.eigen(v.webContents); v.webContents.loadURL('pr01ect://peek/').then(() => f.sende(), () => {}); }
      f.peek.rahmen = f.peekRahmen; this.ansichten.los(n, wc => wc.loadURL(url, { httpReferrer: l.url }).catch(() => {})); f.stapel(); f.fokus(); f.sende(); return id;
    },
    // Die Karte faehrt erst hoch, wenn die Seite etwas zeigt. Bis dahin liegt sie unter dem Fensterrand und zeichnet schon, sonst staende dort ein leeres, im Dunkeln schwarzes Feld.
    peekWarte(f, l, id) {
      const wc = l.view.webContents, gilt = () => f.peek?.id === id && !f.peek.bereit && !f.win.isDestroyed() && !wc.isDestroyed(), zeig = () => { if (gilt()) { f.peek.bereit = true; this.peekLage(f); f.sende(); } };
      wc.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'Escape' && gilt()) { e.preventDefault(); this.peekZu(f, true); } });
      wc.on('did-navigate', () => { if (gilt()) wc.mainFrame.executeJavaScript(GEMALT).catch(() => {}).then(zeig); });
      wc.on('did-stop-loading', () => { if (gilt()) setTimeout(() => { if (!gilt() || wc.isLoading()) return; if (l.festgelegt || l.fehler) zeig(); else this.peekZu(f, true); }, l.festgelegt ? 300 : 1000); });   // nichts angekommen, etwa weil der Link eine Datei laedt
    },
    peekZu(f, sofort) {
      const p = f.peek; if (!p) return; f.peek = null; f.peekDa = false; if (f.voll === p.id) { f.voll = null; sofort = true; } if (f.win.isDestroyed()) { this.ansichten.zerstoere(p.id); if (sofort) f.peekRahmen?.webContents?.close(); return; }
      const v = this.ansichten.lauf(p.id)?.view, k = this.peekKarte(f); if (sofort || !v) this.ansichten.zerstoere(p.id); else { v.webContents.setAudioMuted(true); gleite(v, { ...k, y: f.win.getContentSize()[1] + 20 }, { kurve: GEHT }); }
      f.sende(); const weg = () => { this.ansichten.zerstoere(p.id); if (!f.peek && !f.win.isDestroyed()) f.win.contentView.removeChildView(f.peekRahmen); }; sofort ? weg() : setTimeout(weg, 220); if (!f.zuGeht) f.fokus();
    },
    peekKarte(f) { const r = f.inhalt, w = Math.round(Math.min(r.width - 132, Math.max(r.width * .8, 420))), x = r.x + Math.round((r.width - w) / 2); return { x, y: r.y + 20, width: Math.max(200, w), height: Math.max(120, r.height - 40) }; },
    peekLage(f, gleiten) {
      const v = f.peek && this.ansichten.lauf(f.peek.id)?.view; if (!v || !f.peekDa) return; const k = this.peekKarte(f); gleiten ? gleite(f.peekRahmen, f.inhalt) : stelle(f.peekRahmen, f.inhalt); v.setBorderRadius(12);
      if (!f.peek.bereit) return stelle(v, { ...k, y: f.win.getContentSize()[1] + 20 });
      if (f.peek.neu) { f.peek.neu = false; gleite(v, k, { von: { ...k, y: f.win.getContentSize()[1] + 20 }, ms: RUHIG, warte: 45 }); } else gleiten ? gleite(v, k) : stelle(v, k);
    },
    peekStapel(f) {
      const p = f.peek; if (!p) return; const l = this.ansichten.lauf(p.id); if (!l || !f.ktx.modell.tab(p.von)) return this.peekZu(f, true); const k = f.win.contentView, da = f.zeigtTab(p.von) && !f.voll;
      if (da) { f.peekDa = true; k.addChildView(f.peekRahmen); if (l.view && !l.fehler) k.addChildView(l.view); else if (l.view) k.removeChildView(l.view); this.peekLage(f); } else if (f.voll === p.id) f.peekDa = true; else { f.peekDa = false; k.removeChildView(f.peekRahmen); if (l.view) k.removeChildView(l.view); }
    },
    // Aus der Karte wird ein Tab, ohne neu zu laden
    peekTab(f, teilen) {
      const p = f.peek, l = p && this.ansichten.lauf(p.id); if (!l) return; if (l.view) f.win.contentView.removeChildView(l.view); f.peek = null; f.peekDa = false; f.win.contentView.removeChildView(f.peekRahmen); const m = f.ktx.modell, url = l.fehler?.url ?? l.url;
      const t = m.tabNeu({ bereich: f.b.id, url, titel: l.titel ?? '' }); t.icon = l.icon ?? null; this.ansichten.m.delete(l.id); l.id = t.id; this.ansichten.m.set(t.id, l); if (teilen) m.teile(p.von, t.id); const v = l.view, von = v?.getBounds(); f.aktiviere(t.id); if (v && !teilen) { const nach = v.getBounds(); gleite(v, nach, { von }); f.deckeRand(...f.win.getContentSize()); } return t.id;
    },
    // Laeuft im verlassenen Tab ein Video mit Ton, zeigt Chromium es als kleines Fenster weiter
    async videoRaus(id) {
      const l = this.ansichten.lauf(id), w = this.ansichten.wc(id); if (!this.einst.pipAuto || !w || !l.audio || l.stumm || l.intern || l.pip) return; l.pip = 'fragt';
      for (const r of w.mainFrame.framesInSubtree) { const a = await Promise.race([r.executeJavaScript(BILD_AUTO, true).catch(() => null), new Promise(x => setTimeout(x, 1500, null))]); if (a === 'an') { l.pip = 'an'; if (this.fensterVon(id)?.zeigtTab(id)) this.videoRein(id); return; } } l.pip = null;
    },
    videoRein(id) { const l = this.ansichten.lauf(id), w = this.ansichten.wc(id); if (l?.pip !== 'an' || !w) return; l.pip = null; for (const r of w.mainFrame.framesInSubtree) r.executeJavaScript(BILD_ZURUECK, true).catch(() => {}); },
  });
  ipcMain.on('web:esc', e => { const l = L.ansichten.vonWc(e.sender.id), f = l && L.fenster.find(f => f.peekDa && f.peek?.id === l.id); if (f) L.peekZu(f); else if (l?.leser) L.ansichten.leser(l.id); });
  ipcMain.on('web:leserAus', e => { const l = L.ansichten.vonWc(e.sender.id); if (l?.leser && e.senderFrame === e.sender.mainFrame) L.ansichten.leser(l.id); });
  ipcMain.on('web:klick', (e, url) => { const l = typeof url === 'string' && L.ansichten.vonWc(e.sender.id); if (l) l.klickLink = { url, zeit: Date.now() }; });
  ipcMain.on('web:link', (e, url, umschalt) => { let ja = false; try { const l = typeof url === 'string' && L.ansichten.vonWc(e.sender.id), f = l && L.fensterVon(l.id); if (f && Date.now() - (l.eingabe ?? 0) < 4000 && L.peekWill(l, url, umschalt === true)) { ja = true; setImmediate(() => { if (!f.win.isDestroyed()) L.peekAuf(f, url, l); }); } } catch (x) { console.error(x); } e.returnValue = ja; });   // erst hier: Electron schickt die Antwort beim ersten Setzen ab
  Object.assign(L.o, { peekZu(f) { L.peekZu(f); }, peekTab(f, teilen) { L.peekTab(f, teilen === true); } });
  L.o.ordneZurueck = f => { const r = L.geordnet; if (r) { L.geordnet = null; f.ktx.modell.ordneZurueck(r.bereich, r); L.fensterNeu(); } };
  L.a.ordne = f => { const b = f.b.id, r = f.ktx.modell.ordne(b, u => web(u) ? hauptdomain(u) : null); if (!r.neu.length) return f.meldung('Hier gibt es nichts zu gruppieren: Es braucht drei lose Tabs derselben Webseite.'); L.geordnet = { ...r, bereich: b }; L.fensterNeu(); f.meldung(r.neu.length === 1 ? '1 Gruppe angelegt' : `${r.neu.length} Gruppen angelegt`, { text: 'Rückgängig', ruf: 'ordneZurueck' }); };
  Object.assign(L.a, { peekAlsTab(f) { if (f.peekDa) L.peekTab(f); else f.meldung('Hier schwebt gerade keine Vorschau.'); } });
}
