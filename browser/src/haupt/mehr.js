// Werkzeuge rund um Tabs, Lesezeichen, Verbindung und Fenster. Haengt sich an L.a (Aktionen), L.o (Oberflaeche) und L.s (eigene Seiten).
import { app, clipboard, dialog, session, shell, powerMonitor, Notification, WebContentsView, screen } from 'electron'; import fs from 'node:fs'; import path from 'node:path'; import qrcode from 'qrcode-generator';
import { hostVon, alsUrl } from '../kern/adresse.js'; import { liesHtml, alsHtml } from '../kern/lesezeichen.js'; import { intern } from './ansichten.js'; import { TASTE_OK } from './tasten.js';

export const DNS = { automatisch: ['Automatisch', 'automatic', []], aus: ['Aus (Netzbetreiber)', 'off', []], quad9: ['Quad9', 'secure', ['https://dns.quad9.net/dns-query']], cloudflare: ['Cloudflare', 'secure', ['https://cloudflare-dns.com/dns-query']], mullvad: ['Mullvad', 'secure', ['https://dns.mullvad.net/dns-query']], dnsforge: ['dnsforge.de', 'secure', ['https://dnsforge.de/dns-query']] };
export const proxyRegel = v => v === 'system' ? { mode: 'system' } : v === 'direkt' ? { mode: 'direct' } : { mode: 'fixed_servers', proxyRules: v, proxyBypassRules: '<local>' };

export const MEHR_STANDARD = { oberflaeche: 'de', immerUebersetzen: [], passwoerter: true, niePasswort: [], tresorSperre: 15, warnen: true, fingerabdruck: false, updates: true, startseite: '', zoomStandard: 0, schriftMin: 0, meldeDownloads: true, schmal: false, zeile: false, cookiesWeg: false, dns: 'automatisch', proxy: 'system', kamera: '', mikro: '', autostart: false, sprachen: ['de', 'en-US'], sortieren: false, regeln: '', akku: true, routen: [], tasten: {}, gesten: false, wischen: true, vorschau: true };
export const MEHR_ERLAUBT = {
  oberflaeche: v => ['de', 'en'].includes(v),
  immerUebersetzen: v => v.every(x => /^[a-z]{2}$/.test(x)),
  niePasswort: v => v.every(x => typeof x === 'string'), tresorSperre: v => v >= 0 && v <= 1440,
  startseite: v => !v || /^https?:\/\//.test(v), zoomStandard: v => v >= -4 && v <= 6, schriftMin: v => v >= 0 && v <= 24, dns: v => Object.hasOwn(DNS, v), proxy: v => /^(system|direkt|((https?|socks[45]?):\/\/)?[\w.-]+:\d{2,5})$/.test(v),
  sprachen: v => v.every(x => /^[a-z]{2}(-[A-Z]{2})?$/.test(x)), regeln: v => v.length < 200_000, routen: v => v.length < 500 && v.every(r => typeof r?.host === 'string' && typeof r.bereich === 'string'), tasten: v => Object.values(v).every(x => x === '' || TASTE_OK(x)), kamera: v => v.length < 300, mikro: v => v.length < 300, leser: v => v.groesse >= 14 && v.groesse <= 30 && (v.breite === undefined || v.breite >= 24 && v.breite <= 80),
};

export const MEHR_BEFEHLE = [
  ['geraete', 'Geräte: Abgleich und Tabs der anderen Rechner', 0, 0, 'sync synchronisieren'], ['erweiterungen', 'Erweiterungen verwalten', 0, 0, 'addons plugins'],  ['pdfBearbeiten', 'PDF markieren und ausfüllen', 0, 0, 'formular unterschreiben beschriften'], ['fotoBearbeiten', 'Bildschirmfoto: Ausschnitt und bearbeiten', 0, 0, 'screenshot zuschneiden pfeil'],  ['passwoerter', 'Passwörter öffnen', 0, 0, 'logins tresor zugangsdaten'],  ['updateSuchen', 'Nach neuer Version suchen', 0, 0, 'update aktualisieren'],
  ['alleNeu', 'Alle Tabs neu laden', 0, 0, 'reload'], ['alleStumm', 'Alle Tabs stummschalten', 0, 0, 'ton mute'], ['doppelteWeg', 'Doppelte Tabs schließen', 0, 0, 'duplikate'], ['insFenster', 'Tab in neues Fenster', 0], ['fensterZurueck', 'Geschlossenes Fenster zurückholen', 0], ['heim', 'Startseite öffnen', 0, 0, 'home'], ['qr', 'QR-Code der Seite zeigen', 0, 0, 'handy teilen'], ['alsMarkdown', 'Adresse als Markdown-Link kopieren', 0, 0, 'link'],
  ['spaeter', 'Für später merken (Leseliste)', 0, 0, 'read later'], ['leistung', 'Leistung der Tabs ansehen', 0, 0, 'speicher taskmanager'], ['schmal', 'Seitenleiste nur mit Symbolen', 0, 0, 'kompakt'], ['zeile', 'Lesezeichenleiste ein oder aus', 0], ['druckvorschau', 'Druckvorschau und PDF', 0, 0, 'drucken'], ['uebersetzen', 'Seite übersetzen oder Original zeigen', 0, 0, 'deutsch englisch sprache translate'], ['kernsaetze', 'Die wichtigsten Sätze zeigen', 0, 0, 'zusammenfassung kurzfassung'], ['alsApp', 'Seite als eigene App anlegen', 0, 0, 'installieren verknüpfung'],
];

export function erweitere(L) {
  const wcVon = f => L.ansichten.wc(f.vorn), tabVon = f => f.ktx.modell.tab(f.aktiv), web = u => /^https?:/.test(u ?? '');
  Object.assign(L, {
    zoomFuer(ktx, h) { return this.zoomVon(ktx)[h] ?? this.einst.zoomStandard; },
    // Einstellungen, die ueber den eigenen Prozess hinaus wirken
    wirke(k) {
      const alle = !k; if (alle || k === 'dns') { const [, secureDnsMode, secureDnsServers] = DNS[this.einst.dns]; app.configureHostResolver({ secureDnsMode, ...(secureDnsServers.length && { secureDnsServers }) }); }
      if (k === 'proxy') for (const s of this.sitzungen.alle.values()) { s.setProxy(proxyRegel(this.einst.proxy)); s.closeAllConnections(); }
      if (k === 'autostart' && process.platform !== 'linux' && app.isPackaged) app.setLoginItemSettings({ openAtLogin: this.einst.autostart });
      if (k === 'sprachen') for (const s of this.sitzungen.alle.values()) try { s.setSpellCheckerLanguages(this.einst.sprachen); } catch { /* nicht verfuegbar */ }
      if (k === 'regeln') this.schutz.eigene(this.einst.regeln); if (k === 'zoomStandard') for (const l of this.ansichten.m.values()) this.ansichten.wc(l.id)?.setZoomLevel(this.zoomFuer(l.ktx, hostVon(l.url ?? '')));
      if (k === 'schmal' || k === 'zeile') for (const f of this.fenster) f.layout();
    },
    route(url) { if (!web(url)) return null; const h = hostVon(url), r = this.einst.routen.find(r => h === r.host || h.endsWith('.' + r.host)); return r && this.haupt.modell.bereich(r.bereich) ? r.bereich : null; },
    fortschritt() { const l = [...this.sitzungen.downloads.values()].filter(d => d.stand === 'laeuft'), g = l.reduce((p, d) => p + (d.groesse || 0), 0), da = l.reduce((p, d) => p + d.da, 0); for (const f of this.fenster) if (f.art === 'haupt' && !f.win.isDestroyed()) f.win.setProgressBar(l.length ? g ? Math.min(1, da / g) : 2 : -1); },
    downloadFertig(d) {
      this.fortschritt(); if (!this.einst.meldeDownloads || !['fertig', 'fehler'].includes(d.stand)) return; const f = this.fenster.find(f => f.ktx.privat === d.privat && f.win.isFocused());
      const text = d.stand === 'fertig' ? `${d.name} ist fertig` : `${d.name} ließ sich nicht laden`; if (f) return f.meldung(text, d.stand === 'fertig' ? { text: 'Öffnen', ruf: 'downloadOeffnen', arg: d.id } : null);
      if (Notification.isSupported() && !d.privat && !process.env.PR01ECT_TEST) { const n = new Notification({ title: 'Download', body: this.T(text) }); n.on('click', () => { const x = this.fenster[0]; x?.win.show(); if (x) this.a.downloads(x); }); n.show(); }
    },
    // Kleine Anzeige ueber der Seite: Linkziel und Tab-Vorschau. Nimmt nie den Fokus.
    schwebe(f, d) {
      if (f.win.isDestroyed()) return; clearTimeout(f.schwebeUhr); if (!d) { f.schwebeUhr = setTimeout(() => { if (f.schwebt && !f.win.isDestroyed()) { f.win.contentView.removeChildView(f.schwebt); f.schwebt = null; } }, 60); return; }
      if (!f.schwebeView) { const v = f.schwebeView = new WebContentsView({ webPreferences: { preload: f.PRE, session: this.internSitzung, sandbox: true, contextIsolation: true, nodeIntegration: false, focusOnNavigation: false } }); v.setBackgroundColor('#00000000'); f.schwebeBereit = v.webContents.loadURL('pr01ect://schwebe/').catch(() => {}); }
      const v = f.schwebeView, [W, H] = f.win.getContentSize(), r = f.voll ? { x: 0, y: 0, width: W, height: H } : f.inhalt; f.schwebeBereit.then(() => { if (!f.win.isDestroyed()) v.webContents.send('ereignis', { ...d, dunkel: f.dunkel() }); });
      if (d.art === 'ziel') { const w = Math.round(Math.min(r.width * .6, 30 + d.text.length * 7.4)), z = screen.getCursorScreenPoint(), g = f.win.getContentBounds(), unten = z.y - g.y > r.y + r.height - 46 && z.x - g.x < r.x + w + 20; v.setBounds({ x: unten ? r.x + r.width - w : r.x, y: r.y + r.height - 30, width: w, height: 30 }); } else v.setBounds({ x: r.x + 4, y: Math.max(8, Math.min(H - 220, d.y - 20)), width: 296, height: d.bild ? 216 : 74 });
      if (f.schwebt !== v) { f.win.contentView.addChildView(v); f.schwebt = v; if (f.spaehDa && d.art === 'ziel') f.win.contentView.addChildView(f.spaehView); if (f.modus) f.win.contentView.addChildView(f.overlay); }
    },
    // Vorschaubild, solange der Tab zu sehen ist. Verborgene Seiten zeichnet Chromium nicht.
    async bildMerken(l) { const w = l && this.ansichten.wc(l.id); if (!w || l.intern || l.nimmt || Date.now() - (l.bildZeit ?? 0) < 4000 || !this.fensterVon(l.id)?.zeigtTab(l.id) || !this.einst.vorschau) return; l.nimmt = true; l.bildZeit = Date.now(); const url = l.url; try { const b = await Promise.race([w.capturePage(), new Promise((_, r) => setTimeout(r, 1500))]); if (!b.isEmpty() && l.url === url) l.bild = b.resize({ width: 560 }).toJPEG(72).toString('base64'); } catch { /* gerade verdeckt */ } l.nimmt = false; if (l.bild) l.bild = l.bild.startsWith('data:') ? l.bild : 'data:image/jpeg;base64,' + l.bild; },
    async seitendatenWeg(ktx, profil, url) {
      const s = this.sitzungen.hole(ktx, profil), h = new URL(url).hostname, { hauptdomain } = await import('../kern/schutz.js'), d = hauptdomain(url) || h; let n = 0;
      for (const c of await s.cookies.get({})) { const cd = c.domain.replace(/^\./, ''); if (cd === d || cd.endsWith('.' + d)) { n++; await s.cookies.remove(`${c.secure ? 'https' : 'http'}://${cd}${c.path}`, c.name).catch(() => {}); } }
      for (const p of ['https', 'http']) for (const x of new Set([h, d, 'www.' + d])) await s.clearStorageData({ origin: `${p}://${x}${new URL(url).port ? ':' + new URL(url).port : ''}` }).catch(() => {}); return n;
    },
    async allesCookiesWeg() { for (const b of this.haupt.modell.z.bereiche) await this.sitzungen.hole(this.haupt, b.profil).clearStorageData(); },
    zaehle(host) { this.gezaehlt ??= { n: 0, h: {} }; this.gezaehlt.n++; this.gezaehlt.h[host] = (this.gezaehlt.h[host] ?? 0) + 1; },
    zaehlerSichern() { if (!this.gezaehlt) return; const { n, h } = this.gezaehlt; this.gezaehlt = null; const b = this.speicher.lies('bericht', { seit: Date.now(), tage: {}, hosts: {} }), t = new Date().toISOString().slice(0, 10); b.tage[t] = (b.tage[t] ?? 0) + n; for (const k in h) b.hosts[k] = (b.hosts[k] ?? 0) + h[k]; b.tage = Object.fromEntries(Object.entries(b.tage).sort().slice(-60)); b.hosts = Object.fromEntries(Object.entries(b.hosts).sort((x, y) => y[1] - x[1]).slice(0, 200)); this.speicher.schreib('bericht', b); },
  });
  try { powerMonitor.on('on-battery', () => { L.amAkku = true; L.pflege(); }); powerMonitor.on('on-ac', () => { L.amAkku = false; }); L.amAkku = powerMonitor.isOnBatteryPower(); } catch { /* ohne Akku */ }

  Object.assign(L.a, {
    alleNeu(f) { for (const id of this.reihe(f)) { const w = L.ansichten.wc(id); if (w) w.reload(); } }, alleStumm(f) { const l = [...L.ansichten.m.values()].filter(l => l.ktx === f.ktx && l.view), an = l.some(x => !x.stumm); for (const x of l) { x.stumm = an; L.ansichten.wc(x.id)?.setAudioMuted(an); } L.sende(); f.meldung(an ? 'Alle Tabs sind stumm' : 'Ton ist wieder an'); },
    async doppelteWeg(f) { const da = new Set(), weg = [], m = f.ktx.modell; for (const id of [f.aktiv, ...m.alleTabs(f.b.fest), ...m.alleTabs(f.b.heute)]) { const t = m.tab(id); if (!t || !web(t.url)) continue; if (da.has(t.url) && id !== f.aktiv && m.finde(id).ort === 'heute') weg.push(id); da.add(t.url); } for (const id of weg) await L.schliesse(id, f); f.meldung(weg.length ? `${weg.length} doppelte Tabs geschlossen` : 'Keine doppelten Tabs gefunden'); },
    insFenster(f, id = f.aktiv) { if (f.art === 'mini' || !id) return; const rest = this.reihe(f).filter(x => x !== id); if (f.aktiv === id) f.akt[f.b.id] = null; const n = L.fensterAuf(f.ktx, { bereich: f.bereich, aktiv: id }); if (rest.length && !f.aktiv) L.sende(); return n; },
    fensterZurueck(f) { const o = L.geschlosseneFenster?.pop(); if (!o) return f.meldung('Kein geschlossenes Fenster in dieser Sitzung.'); L.fensterAuf(L.haupt, o); },
    qr(f) { const t = tabVon(f); if (!t || !web(t.url)) return; try { const q = qrcode(0, 'M'); q.addData(t.url); q.make(); L.dialog(f, { titel: 'Mit dem Handy öffnen', bild: q.createDataURL(6, 12), text: t.url.length > 90 ? t.url.slice(0, 90) + ' …' : t.url }); } catch { f.meldung('Die Adresse ist zu lang für einen QR-Code.'); } },
    alsMarkdown(f) { const t = tabVon(f); if (t) { clipboard.writeText(`[${(t.titel || t.url).replace(/([[\]])/g, '\\$1')}](${t.url.replace(/\)/g, '%29')})`); f.meldung('Als Markdown-Link kopiert'); } },
    spaeter(f) { const t = tabVon(f); if (f.ktx.privat) return f.meldung('Im privaten Fenster werden keine Lesezeichen gespeichert.'); if (t && web(t.url)) { L.speicher.merke({ url: t.url, titel: t.titel, ordner: 'Leseliste' }); L.sende(); f.meldung('Steht in der Leseliste', { text: 'Ansehen', ruf: 'lesezeichen' }); } },
    leistung(f) { L.oeffne('pr01ect://leistung/', { fenster: f }); }, schmal() { L.setze('schmal', !L.einst.schmal); }, zeile() { L.setze('zeile', !L.einst.zeile); }, heim(f) { if (L.einst.startseite) f.aktiv ? L.ansichten.laden(f.aktiv, L.einst.startseite, f.ktx) : L.oeffne(L.einst.startseite, { fenster: f }); else this.neu(f); },
    async druckvorschau(f) {
      const w = wcVon(f); if (!w) return; const r = await L.dialog(f, { titel: 'Druckvorschau', text: 'pr01ect öffnet das Ergebnis als PDF. Dort kannst du es drucken oder speichern.', felder: [['format', 'Papier', ['A4', 'A5', 'A3', 'Letter']], ['skala', 'Größe in Prozent', 'number', 100], ['seiten', 'Seiten (leer = alle, zum Beispiel 1-3)', 'text']], schalter: [['quer', 'Querformat', false], ['farbe', 'Hintergründe drucken', true], ['kopf', 'Titel und Seitenzahl', false]], ja: 'Vorschau' }); if (!r) return;
      try { const b = await w.printToPDF({ pageSize: r.format, landscape: !!r.quer, printBackground: !!r.farbe, scale: Math.max(.1, Math.min(2, (+r.skala || 100) / 100)), pageRanges: /^[\d, -]*$/.test(r.seiten) ? r.seiten.replace(/ /g, '') : '', displayHeaderFooter: !!r.kopf, ...(r.kopf && { headerTemplate: '<div style="font-size:8px;margin:0 12mm" class="title"></div>', footerTemplate: '<div style="font-size:8px;margin:0 12mm"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' }) });
        const o = path.join(app.getPath('temp'), 'pr01ect-Druck'); fs.mkdirSync(o, { recursive: true, mode: 0o700 }); for (const n of fs.readdirSync(o)) if (Date.now() - fs.statSync(path.join(o, n)).mtimeMs > 36e5) fs.rmSync(path.join(o, n), { force: true }); const p = path.join(o, `${(w.getTitle() || 'Seite').replace(/[^\p{L}\p{N} ._-]/gu, '_').slice(0, 60)} ${Date.now() % 1e6}.pdf`); fs.writeFileSync(p, b); L.oeffne(new URL('file://' + (process.platform === 'win32' ? '/' : '') + p.replace(/\\/g, '/').split('/').map((x, i) => i === 0 && /^\w:$/.test(x) ? x : encodeURIComponent(x)).join('/')).href, { von: f.aktiv }); return p;
      } catch (e) { f.meldung('Die Vorschau ließ sich nicht erzeugen. Stimmen die Seitenzahlen?'); }
    },
    async alsApp(f) {
      const t = tabVon(f); if (!t || !web(t.url)) return; const r = await L.dialog(f, { titel: 'Als eigene App anlegen', text: 'Legt eine Verknüpfung auf den Desktop. Sie öffnet die Seite in einem eigenen Fenster ohne Tabs.', felder: [['name', 'Name', 'text', (t.titel || hostVon(t.url)).slice(0, 40)]], ja: 'Anlegen' }); if (!r?.name?.trim()) return;
      const n = r.name.trim().replace(/[\\/:*?"<>|]/g, '_').slice(0, 60), o = app.getPath('desktop'); if (process.platform === 'win32') { const ok = shell.writeShortcutLink(path.join(o, n + '.lnk'), 'create', { target: process.execPath, args: `"--app=${t.url.replace(/"/g, '%22')}"`, description: t.url, icon: process.execPath, iconIndex: 0 }); f.meldung(ok ? 'Verknüpfung liegt auf dem Desktop' : 'Das hat nicht geklappt.'); }
      else { fs.mkdirSync(o, { recursive: true }); fs.writeFileSync(path.join(o, n + '.desktop'), `[Desktop Entry]\nType=Application\nName=${n}\nExec="${process.execPath}" "--app=${t.url.replace(/["\\`$\n]/g, encodeURIComponent)}"\n`, { mode: 0o755 }); f.meldung('Verknüpfung liegt auf dem Desktop'); }
    },
  });

  const MEDIEN = `(()=>{const m=[...document.querySelectorAll('video,audio')],l=m.filter(x=>!x.paused&&!x.ended);if(l.length){globalThis.pr01ectMedien=l;l.forEach(x=>x.pause())}else (globalThis.pr01ectMedien?.filter(x=>x.isConnected)??m.filter(x=>x.currentTime>0).slice(0,1)).forEach(x=>x.play().catch(()=>{}))})()`;
  Object.assign(L.o, {
    medien(f, id) { const w = L.ansichten.wc(id); if (w) for (const r of w.mainFrame.framesInSubtree) r.executeJavaScript(MEDIEN, true).catch(() => {}); },
    async mehrSchliessen(f, ids) { for (const id of ids) if (f.ktx.modell.tab(id)) await L.schliesse(id, f); },
    mehrMenue(f, ids) {
      const m = f.ktx.modell; ids = ids.filter(i => m.tab(i)); if (!ids.length) return; const alle = z => { for (const id of ids) this.verschiebe(f, id, z); }, T = { type: 'separator' };
      f.menue([{ label: `${ids.length} Tabs`, enabled: false }, T, { label: 'Neu laden', click: () => ids.forEach(i => L.ansichten.wc(i)?.reload()) }, { label: 'Anheften', click: () => alle({ bereich: f.bereich, ort: 'fest' }) }, { label: 'Unter Heute ablegen', click: () => alle({ bereich: f.bereich, ort: 'heute' }) }, { label: 'Zu neuer Gruppe zusammenfassen', click: () => { const x = m.ordnerNeu(f.bereich, 'Neue Gruppe', ids, 'heute'); L.fensterNeu(); f.sag({ art: 'umbenennen', id: x.id }); } }, { label: 'In neuen Ordner', click: () => { const x = m.ordnerNeu(f.bereich, 'Neuer Ordner', ids); L.fensterNeu(); f.sag({ art: 'umbenennen', id: x.id }); } },
        m.z.bereiche.length > 1 && { label: 'In Bereich verschieben', submenu: m.z.bereiche.filter(b => b.id !== f.bereich).map(b => ({ label: b.name, click: () => alle({ bereich: b.id, ort: 'heute' }) })) }, ids.length <= 4 && { label: 'Nebeneinander zeigen', click: () => { for (const id of ids.slice(1)) m.teile(ids[0], id); f.aktiviere(ids[0]); } }, { label: 'Alle als Lesezeichen merken', enabled: !f.ktx.privat, click: () => { for (const i of ids) { const t = m.tab(i); if (web(t.url)) L.speicher.merke({ url: t.url, titel: t.titel }); } L.sende(); } }, { label: 'Adressen kopieren', click: () => clipboard.writeText(ids.map(i => m.tab(i).url).join('\n')) }, T, { label: `${ids.length} Tabs schließen`, click: () => this.mehrSchliessen(f, ids) }]);
    },
    downloadOeffnen(f, id) { return L.s.download(null, id, 'oeffnen', f); },
    async seite(f) { const t = f.bild().tab; if (!web(t?.url)) return null; const h = new URL(t.url), c = L.sitzungen.zertifikate.get(h.hostname), l = L.ansichten.lauf(f.aktiv); return { zertifikat: h.protocol === 'https:' && c ? { von: c.issuerName, fuer: c.subjectName, bis: c.validExpiry * 1000, abdruck: c.fingerprint } : null, rechte: f.ktx.privat ? [] : L.speicher.rechte().filter(r => r.host === h.host && r.profil === l?.profil) }; },
    zertifikat(f) { const h = hostVon(f.bild().tab?.url ?? ''), c = [...L.sitzungen.zertifikate].find(([k]) => k.replace(/^www\./, '') === h)?.[1]; if (c && process.platform !== 'linux') dialog.showCertificateTrustDialog(f.win, { certificate: c, message: h }); },
    recht(f, r, wert) { if (f.ktx.privat) return; const l = L.ansichten.lauf(f.aktiv), u = new URL(l.url); L.speicher.rechtSpeichern(u.host, l.profil, String(r), wert === null ? null : !!wert); },
    async datenWeg(f) { const l = L.ansichten.lauf(f.aktiv); if (!web(l?.url)) return; const n = await L.seitendatenWeg(l.ktx, l.profil, l.url); f.schliesseOverlay(); wcVon(f)?.reload(); f.meldung(`Daten von ${hostVon(l.url)} gelöscht (${n} Cookies)`); return n; },
    bildMerken(f) { return L.bildMerken(L.ansichten.lauf(f.aktiv)); },
    vorschau(f, id, y) {
      if (!id || !L.einst.vorschau || f.belegt) return L.schwebe(f, null); const t = f.ktx.modell.tab(id), l = L.ansichten.lauf(id); if (!t || id === f.aktiv) return L.schwebe(f, null); L.schwebe(f, { art: 'vorschau', titel: t.name ?? t.titel, text: hostVon(t.url), bild: l?.bild ?? null, y: +y || 100 });
    }, vorschauWeg(f) { L.schwebe(f, null); },
    lesezeichenOeffnen(f, url, hinten) { if (!web(url)) return; if (hinten || !f.aktiv) L.oeffne(url, { fenster: f, hinten: !!hinten }); else L.ansichten.laden(f.aktiv, url, f.ktx); },
  });

  Object.assign(L.s, {
    tasteFangen() { L.faengt?.(null); return new Promise(ok => { L.faengt = ok; setTimeout(() => { if (L.faengt === ok) { L.faengt = null; ok(null); } }, 15_000); }); },
    async lesezeichenExport(l) { const r = await dialog.showSaveDialog(L.fensterVon(l.id)?.win, { defaultPath: path.join(app.getPath('documents'), 'Lesezeichen.html') }); if (r.canceled) return null; const b = L.speicher.lesezeichen(); fs.writeFileSync(r.filePath, alsHtml(b)); return b.length; },
    async lesezeichenImport(l) { const r = await dialog.showOpenDialog(L.fensterVon(l.id)?.win, { properties: ['openFile'], filters: [{ name: 'Lesezeichen', extensions: ['html', 'htm'] }] }); if (r.canceled) return null; const b = liesHtml(fs.readFileSync(r.filePaths[0], 'utf8')); L.speicher.buendel(() => b.forEach(x => L.speicher.merke(x))); L.sende(); return b.length; },
    async einstExport(l) { const r = await dialog.showSaveDialog(L.fensterVon(l.id)?.win, { defaultPath: path.join(app.getPath('documents'), 'pr01ect-Einstellungen.json') }); if (r.canceled) return false; fs.writeFileSync(r.filePath, JSON.stringify({ pr01ect: 1, einstellungen: L.einst, boosts: L.speicher.boosts(), zoom: L.zoom }, null, 1)); return true; },
    async einstImport(l) { const r = await dialog.showOpenDialog(L.fensterVon(l.id)?.win, { properties: ['openFile'], filters: [{ name: 'pr01ect-Einstellungen', extensions: ['json'] }] }); if (r.canceled) return null; return L.einstEin(fs.readFileSync(r.filePaths[0], 'utf8')); },
    leistung() { const p = new Map(L.metriken().map(m => [m.pid, m])), l = []; for (const x of L.ansichten.m.values()) { const w = L.ansichten.wc(x.id), t = x.ktx.modell.tab(x.id); if (!t || x.ktx.privat) continue; const m = w && p.get(w.getOSProcessId()); l.push({ id: x.id, titel: t.name ?? t.titel, url: t.url, icon: t.icon, wach: !!w, mb: m ? Math.round(m.memory.workingSetSize / 1024) : 0, cpu: m ? +m.cpu.percentCPUUsage.toFixed(1) : 0, pid: m?.pid, vorn: L.sichtbar().has(x.id) }); } return { tabs: l.sort((a, b) => b.mb - a.mb), gesamt: Math.round([...p.values()].reduce((s, m) => s + (m.memory.privateBytes ?? m.memory.workingSetSize), 0) / 1024), akku: !!L.amAkku }; },
    async schlafen(l, id) { return L.ansichten.schlafe(String(id)); }, bericht() { L.zaehlerSichern(); return L.speicher.lies('bericht', null); }, berichtWeg() { L.gezaehlt = null; L.speicher.schreib('bericht', { seit: Date.now(), tage: {}, hosts: {} }); },
    zumTab(l, id) { const f = L.fensterVon(l.id); if (L.haupt.modell.tab(String(id))) f?.aktiviere(String(id)); }, ordnerNeuerName(l, alt, neu) { const n = String(neu).split('/').map(x => x.trim()).filter(Boolean).join(' / '); if (n) L.speicher.ordnerUmbenennen(String(alt), n); L.sende(); }, ordnerWeg(l, o) { L.speicher.ordnerWeg(String(o)); L.sende(); },
    routeWeg(l, h) { L.setze('routen', L.einst.routen.filter(r => r.host !== h)); }, sprachen() { try { return L.sitzungen.hole(L.haupt, 'standard').availableSpellCheckerLanguages; } catch { return ['de', 'en-US']; } },
  });
  L.metriken = () => app.getAppMetrics();
  L.einstEin = text => { let j; try { j = JSON.parse(text); } catch { return false; } if (j?.pr01ect !== 1) return false; for (const [k, v] of Object.entries(j.einstellungen ?? {})) L.setze(k, v); for (const { host, ...b } of j.boosts ?? []) if (/^[\w.-]+$/.test(host)) L.speicher.boostSpeichern(host, { ...b, jsAn: false });   /* fremde Datei: Skripte nie ungefragt einschalten */ return true; };
}
