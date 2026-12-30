// Je Profil eine Chromium-Sitzung mit eigenen Cookies. Hier haengen Blocker, HTTPS, Cookies, Rechte, Downloads.
import { session, app } from 'electron'; import path from 'node:path'; import fs from 'node:fs'; import { randomUUID } from 'node:crypto';
import { drittanbieter, lokalerHost, ohneSpuren } from '../kern/schutz.js'; import { hostVon } from '../kern/adresse.js'; import { proxyRegel } from './mehr.js'; import { dateiname, sorte } from '../kern/datei.js';

// Cookies eingebetteter Dienste gelten nur auf der Seite, in der sie stecken (wie der vollstaendige Cookie-Schutz von Firefox)
export const getrennt = c => /;\s*partitioned/i.test(c) || !/;\s*secure/i.test(c) ? c : c.replace(/;\s*samesite=\w+/i, '') + '; SameSite=None; Partitioned';
const FREI = new Set(['hid', 'serial', 'usb', 'fullscreen', 'pointerLock', 'clipboard-sanitized-write', 'window-management', 'speaker-selection']);
export const FRAGBAR = { notifications: 'Benachrichtigungen senden', geolocation: 'deinen Standort abrufen', media: 'Kamera oder Mikrofon benutzen', 'clipboard-read': 'die Zwischenablage lesen', midi: 'MIDI-Geräte benutzen', openExternal: 'ein anderes Programm öffnen', 'storage-access': 'auf ihre Cookies zugreifen', idle: 'erkennen, ob du aktiv bist' };

export class Sitzungen {
  constructor(L) { this.L = L; this.alle = new Map(); this.httpErlaubt = new Set(); this.angehoben = new Map(); this.zertifikatErlaubt = new Set(); this.downloads = new Map(); this.wieder = new Map(); this.zertifikate = new Map(); }
  name(ktx, profil) { return ktx.privat ? `privat-${ktx.id}` : profil === 'standard' ? 'persist:web' : `persist:web-${profil}`; }
  hole(ktx, profil) {
    const n = this.name(ktx, profil); let s = this.alle.get(n); if (!s) { s = session.fromPartition(n); this.alle.set(n, s); this.richteEin(s, ktx, profil); } return s;
  }
  static ua() { return app.userAgentFallback.replace(/\s(?:Electron|pr01ect|pr01ect)\/\S+/gi, '').replace(/(Chrome\/\d+)[\d.]*/, '$1.0.0.0'); }   // wie andere Chromium-Browser nur die Hauptnummer
  // Google laesst nur Browser anmelden, die sich mit eigenem Namen melden und nicht als Chrome auftreten. Dort steht deshalb die volle Kennung samt pr01ect und Electron
  static offen = new Set(['accounts.google.com']); static nennt(url) { return !!app.userAgentFallback && Sitzungen.offen.has(hostVon(url)); } static uaFuer(url) { return Sitzungen.nennt(url) ? app.userAgentFallback : Sitzungen.ua(); }
  // Angaben zum Browser, die Chromium sonst selbst mitschickt; Electron laesst sie bei eigener Kennung weg. Ehrlich: Chromium, nicht Google Chrome.
  static hinweise = { 'sec-ch-ua': `"Not:A-Brand";v="8", "Chromium";v="${process.versions.chrome.split('.')[0]}"`, 'sec-ch-ua-mobile': '?0', 'sec-ch-ua-platform': { win32: '"Windows"', darwin: '"macOS"' }[process.platform] ?? '"Linux"' };
  ausnahme(url, ktx) { return !this.L.einst.blocker || this.L.ausnahmen(ktx).includes(hostVon(url)); }

  richteEin(s, ktx, profil) {
    const { L } = this, seite = d => { try { return d.webContents && !d.webContents.isDestroyed() ? d.webContents.getURL() : ''; } catch { return ''; } };
    s.setUserAgent(Sitzungen.ua(), 'de-DE,de,en-US,en'); if (L.einst.proxy !== 'system') s.setProxy(proxyRegel(L.einst.proxy)); s.setCertificateVerifyProc((r, cb) => { if (this.zertifikate.size > 500) this.zertifikate.clear(); this.zertifikate.set(r.hostname, r.certificate); cb(-3); });   // -3: Chromium entscheidet
    try { s.setSpellCheckerLanguages(L.einst.sprachen); } catch { /* nicht verfuegbar */ }
    s.webRequest.onBeforeRequest((d, cb) => {
      try {
        if (d.resourceType === 'mainFrame') {
          let url = d.url; if (d.method === 'GET') {
            if (L.einst.spuren) url = ohneSpuren(url) ?? url;
            const u = new URL(url), h = u.hostname, wc = d.webContents?.id;
            if (u.protocol === 'http:' && L.einst.https && !this.httpErlaubt.has(h) && !lokalerHost(h)) {
              const v = this.angehoben.get(wc); if (!(v && v.url === url && Date.now() - v.zeit < 8000)) { this.angehoben.set(wc, { url, host: h, zeit: Date.now() }); u.protocol = 'https:'; url = u.href; }
              else { L.ansichten.nurUnsicher(wc, url); return cb({ cancel: true }); }
            }
          } if (L.istGefahr(d.url)) { L.ansichten.gefahr(d.webContents?.id, d.url); return cb({ cancel: true }); } if (L.fokus.sperrt(d.url)) { L.ansichten.imFokus(d.webContents?.id, d.url); return cb({ cancel: true }); }
          if (url !== d.url) return cb({ redirectURL: url }); const x = ktx.privat ? null : L.sperrregeln?.pruefe(s, d); return cb(x?.sperre ? { cancel: true } : x?.umleiten ? { redirectURL: x.umleiten } : {});
        }
        if (d.resourceType === 'subFrame' && L.istGefahr(d.url)) return cb({ cancel: true }); const quelle = seite(d) || d.referrer, r = !quelle || this.ausnahme(quelle, ktx) ? null : L.schutz.pruefe({ id: d.id, url: d.url, quelle, typ: d.resourceType });
        if (!r) { const x = ktx.privat ? null : L.sperrregeln?.pruefe(s, d); if (x?.sperre && d.webContents) L.ansichten.gesperrt(d.webContents.id, d.url); return cb(x?.sperre ? { cancel: true } : x?.umleiten ? { redirectURL: x.umleiten } : {}); }
        if (d.webContents) L.ansichten.gesperrt(d.webContents.id, d.url); cb(r.umleiten ? { redirectURL: r.umleiten } : { cancel: true });
      } catch (e) { console.error('Filter', e); cb({}); }
    });
    const fremd = d => L.einst.dritt && d.resourceType !== 'mainFrame' && drittanbieter(seite(d) || d.referrer, d.url) && (L.sperreAktiv || !L.ausnahmen(ktx).includes(hostVon(seite(d))));
    // Jeder Filter muss antworten, auch wenn darin etwas schiefgeht: Ohne Antwort bliebe die Seite fuer immer stehen
    const sicher = f => (d, cb) => { let fertig = false; const gib = x => { if (!fertig) { fertig = true; cb(x); } }; try { f(d, gib); } catch (e) { console.error('Filter', e); gib({}); } };
    s.webRequest.onBeforeSendHeaders(sicher((d, cb) => { if (d.resourceType === 'mainFrame' && d.webContents) { const l = L.ansichten.vonWc(d.webContents.id); if (l) l.unterwegs = true; } const h = d.requestHeaders; if (/^https:|^http:\/\/(localhost|127\.0\.0\.1|[^/:]+\.localhost)[:/]/.test(d.url) && !Object.keys(h).some(k => k.toLowerCase() === 'sec-ch-ua')) Object.assign(h, Sitzungen.hinweise); const nennt = Sitzungen.nennt(d.url); for (const k in h) if (k.toLowerCase() === 'user-agent' && (nennt || h[k] === app.userAgentFallback)) h[k] = Sitzungen.uaFuer(d.url); if (L.einst.blocker && !nennt) h['Sec-GPC'] = '1'; if (!L.sperreAktiv && fremd(d)) for (const k in h) if (k.toLowerCase() === 'cookie') delete h[k]; if (!ktx.privat) L.sperrregeln?.kopf(s, d, 'requestHeaders', h); cb({ requestHeaders: h }); }));
    s.webRequest.onHeadersReceived(sicher((d, cb) => { if (d.resourceType === 'mainFrame' && d.webContents) { const l = L.ansichten.vonWc(d.webContents.id); if (l) l.geheim = Object.entries(d.responseHeaders ?? {}).some(([k, v]) => k.toLowerCase() === 'cache-control' && /no-store/i.test(String(v))); } if (!d.responseHeaders) return cb({}); const h = { ...d.responseHeaders }, anders = !ktx.privat && L.sperrregeln?.kopf(s, d, 'responseHeaders', h); if (!fremd(d)) return cb(anders ? { responseHeaders: h } : {}); for (const k in h) if (k.toLowerCase() === 'set-cookie') { if (L.sperreAktiv) h[k] = [].concat(h[k]).map(getrennt); else delete h[k]; } cb({ responseHeaders: h }); }));

    const kennung = o => { try { return new URL(o).host; } catch { return ''; } }, merk = ktx.privat ? new Map() : null, heute = new Set();   // heute: ohne "Merken" erlaubt, gilt bis zum Beenden
    const lese = (h, r) => heute.has(h + r) ? true : merk ? merk.get(h + r) ?? null : ktx.speicher.recht(h, profil, r);
    s.pr01ectRecht = (url, r) => lese(kennung(url), r);
    L.geraeteWahl(s); if (!ktx.privat) L.erweiterungen.fuer(s);
    s.setPermissionCheckHandler((wc, recht, origin) => !(recht === 'notifications' && L.fokus.an) && (FREI.has(recht) || lese(kennung(origin), recht) === true));
    s.setPermissionRequestHandler((wc, recht, cb, d) => {
      if (FREI.has(recht)) return cb(true); if (!Object.hasOwn(FRAGBAR, recht)) return cb(false);
      const h = kennung(d.requestingUrl ?? wc.getURL()), w = lese(h, recht); if (w !== null && recht !== 'openExternal') return cb(w);
      let ziel = ''; if (recht === 'openExternal') { try { ziel = new URL(d.externalURL).protocol; } catch { /* leer */ } if (!ziel || /^(file|javascript|data|vbscript|ms-msdt|search-ms|search|pr01ect|chrome|devtools|about|view-source|blob|filesystem):/i.test(ziel)) return cb(false); }
      const was = recht === 'media' ? (d.mediaTypes?.includes('video') ? d.mediaTypes.includes('audio') ? 'Kamera und Mikrofon benutzen' : 'die Kamera benutzen' : 'das Mikrofon benutzen') : ziel ? `ein anderes Programm öffnen (${ziel})` : FRAGBAR[recht];
      L.ansichten.frage(wc.id, { host: h, was, antwort: (ja, merken) => { cb(ja); if (ja && !merken && recht === 'notifications') heute.add(h + recht); if (merken && recht !== 'openExternal') merk ? merk.set(h + recht, ja) : ktx.speicher.rechtSpeichern(h, profil, recht, ja); } });
    });
    s.setDisplayMediaRequestHandler((r, cb) => L.bildschirmTeilen(r, cb), { useSystemPicker: true });
    s.on('will-download', (e, item, wc) => { if (this.zuviele(wc)) { e.preventDefault(); return; } if (L.istGefahr(item.getURL())) { e.preventDefault(); const l = wc && L.ansichten.vonWc(wc.id), f = (l && L.fensterVon(l.id)) ?? L.letztes; return f?.meldung(`Gesperrt: ${hostVon(item.getURL())} steht auf der Warnliste für Schadsoftware.`); } this.download(item, wc, ktx, profil); });
  }

  // Ohne frischen Klick darf eine Seite einen Download starten, mit Klick zehn
  zuviele(wc) {
    const l = wc && this.L.ansichten.vonWc(wc.id); if (!l) return false; const k = l.eingabe ?? 0; if (l.dlKlick !== k) { l.dlKlick = k; l.dlZahl = 0; }
    if (++l.dlZahl <= (Date.now() - k < 5000 ? 10 : 1)) return false; if (l.dlGemeldet !== k) { l.dlGemeldet = k; this.L.fensterVon(l.id)?.meldung('Diese Seite wollte viele Dateien laden. Weitere Downloads sind gesperrt.'); } return true;
  }
  download(item, wc, ktx, profil = 'standard') {
    const alt = this.wieder.get(item.getSavePath()); if (alt) { this.wieder.delete(item.getSavePath()); this.verfolge(item, alt, alt.rest.teil, alt.datei, ktx); item.resume(); return; }
    const { L } = this, name = dateiname(item.getFilename()), basis = L.einst.downloadOrt || app.getPath('downloads'), ordner = L.einst.sortieren ? path.join(basis, sorte(name)) : basis, id = randomUUID().slice(0, 8);
    const { name: n, ext } = path.parse(name); let ziel = path.join(ordner, name); for (let i = 1; [ziel, ziel + '.teil', ziel + '.teil.rest'].some(p => fs.existsSync(p)) || [...this.downloads.values()].some(d => d.datei === ziel && d.stand === 'laeuft'); i++) ziel = path.join(ordner, `${n} (${i})${ext}`);
    let teil = null; if (L.einst.downloadFragen) item.setSaveDialogOptions({ defaultPath: ziel }); else { teil = ziel + '.teil'; fs.mkdirSync(ordner, { recursive: true }); item.setSavePath(teil); }
    const d = { id, url: item.getURL().slice(0, 2000), datei: ziel, name: path.basename(ziel), groesse: item.getTotalBytes(), da: 0, stand: 'laeuft', zeit: Date.now(), privat: ktx.privat }; if (teil) d.rest = { teil, kette: item.getURLChain(), art: item.getMimeType(), etag: item.getETag(), geaendert: item.getLastModifiedTime(), beginn: item.getStartTime(), profil }; this.verfolge(item, d, teil, ziel, ktx); L.ansichten.downloadBegonnen(wc);
  }
  verfolge(item, d, teil, ziel, ktx) {
    const { L } = this, { id } = d; d.item = item; d.stand = 'laeuft'; this.downloads.set(id, d);
    const merke = () => { if (!ktx.privat) ktx.speicher.downloadSpeichern(d); L.sende(); };
    item.on('updated', (_, z) => { d.da = item.getReceivedBytes(); d.groesse = item.getTotalBytes(); d.pause = item.isPaused(); d.fortsetzbar = z === 'interrupted' && item.canResume(); if (!teil && item.getSavePath()) { d.datei = item.getSavePath(); d.name = path.basename(d.datei); } L.fortschritt(); L.sende(); });
    item.once('done', (_, z) => { if (L.ende && teil && z !== 'completed') return;   // beim Beenden: Rest bleibt fuer spaeter
      d.stand = z === 'completed' ? 'fertig' : z === 'cancelled' ? 'abgebrochen' : 'fehler'; if (!teil) d.datei = item.getSavePath() || d.datei; else if (z === 'completed') try { fs.renameSync(teil, ziel); } catch { d.datei = teil; } else fs.rmSync(teil, { force: true }); d.name = path.basename(d.datei); d.groesse = d.da = item.getReceivedBytes(); d.item = null; if (d.stand === 'fertig' || d.stand === 'abgebrochen') d.rest = null; if (z === 'cancelled' && !item.getSavePath()) this.downloads.delete(id); merke(); if (d.stand === 'fertig') L.herkunft(d); L.downloadFertig(d); }); merke();
  }
  // Beenden mitten im Laden: zweiter Name fuer den angefangenen Rest, denn Chromium raeumt den ersten weg
  resteSichern() { for (const d of this.downloads.values()) if (d.stand === 'laeuft' && d.rest && !d.privat) { try { d.item?.pause(); } catch { /* schon weg */ } const r = d.rest.teil + '.rest'; try { fs.rmSync(r, { force: true }); fs.linkSync(d.rest.teil, r); } catch { try { fs.copyFileSync(d.rest.teil, r); } catch { /* nichts da */ } } } }
  restDa(d) { return !!d.rest && [d.rest.teil + '.rest', d.rest.teil].some(p => { try { return fs.statSync(p).size > 0; } catch { return false; } }); }
  setzeFort(d, ktx) {
    if (!this.restDa(d)) return false; const { teil, kette, art, etag, geaendert, beginn, profil } = d.rest; try { if (fs.existsSync(teil + '.rest')) { fs.rmSync(teil, { force: true }); fs.renameSync(teil + '.rest', teil); }   /* beide Namen koennen dieselbe Datei meinen */ } catch { return false; }
    const da = fs.statSync(teil).size, x = { ...d, name: path.basename(d.datei), da, privat: false }; this.wieder.set(teil, x); this.hole(ktx, profil).createInterruptedDownload({ path: teil, urlChain: kette, mimeType: art, offset: da, length: d.groesse || 0, eTag: etag || undefined, lastModified: geaendert || undefined, startTime: beginn }); return true;
  }
  downloadListe(privat) { return [...this.downloads.values()].filter(d => d.privat === privat).map(({ item, ...d }) => d).reverse(); }
  async leeren(ktx, was) {
    const s = [...this.alle].filter(([n]) => n.startsWith('persist:') !== ktx.privat).map(x => x[1]);
    for (const b of ktx.modell.z.bereiche) s.push(this.hole(ktx, b.profil));
    for (const x of new Set(s)) { if (was.cookies) await x.clearStorageData(); if (was.cache) { await x.clearCache(); await x.clearCodeCaches({}); } }
  }
}
