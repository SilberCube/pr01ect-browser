// Warnliste, Updates, Herkunftsvermerk an Downloads, Selbstreparatur
import { app, net } from 'electron'; import fs from 'node:fs'; import path from 'node:path'; import { createHash, randomBytes } from 'node:crypto'; import { spawn } from 'node:child_process';
import { Gefahr, GEFAHR_LISTEN, neuer } from '../kern/gefahr.js'; import { Speicher } from '../kern/speicher.js'; import { hauptdomain } from '../kern/schutz.js';

export const UPDATE_QUELLE = 'https://api.github.com/repos/SilberCube/pr01ect-browser/releases/latest';
const datei = n => path.join(app.getPath('userData'), n), schreibe = (n, b) => { fs.writeFileSync(datei(n) + '.neu', b); fs.renameSync(datei(n) + '.neu', datei(n)); };

export function sichere(L) {
  try { L.gefahr = new Gefahr(fs.readFileSync(datei('gefahr.bin'))); } catch { L.gefahr = new Gefahr(); } L.trotzdem = new Set(); const samen = randomBytes(8).toString('hex');
  Object.assign(L, {
    // Fester Zufall je Seite und Sitzung: dieselbe Seite sieht immer denselben Abdruck, zwei Seiten verschiedene
    samen: url => parseInt(createHash('sha256').update(samen + hauptdomain(url)).digest('hex').slice(0, 7), 16),
    istGefahr(url) { if (!this.einst.warnen) return false; let h; try { h = new URL(url).host; } catch { return false; } return !this.trotzdem.has(h) && this.gefahr.pruefe(url); },
    async gefahrErneuern(zwang) {
      if (!zwang && (!this.einst.warnen || Date.now() - this.speicher.lies('gefahrZeit', 0) < 12 * 36e5)) return false;
      try { const t = await Promise.all(this.gefahrListen.map(async u => { try { const r = await net.fetch(u, { credentials: 'omit' }); return r.ok ? await r.text() : ''; } catch { return ''; } })); const g = Gefahr.aus(t); if (g.w.length < Math.max(this.gefahrMin, this.gefahr.w.length / 4)) return false; this.gefahr = g; schreibe('gefahr.bin', g.bytes()); this.speicher.schreib('gefahrZeit', Date.now()); return true; } catch (e) { console.error('Warnliste:', e.message); return false; }
    }, gefahrListen: GEFAHR_LISTEN, gefahrMin: 1000,

    // --- Updates: neue Version leise laden, pruefen und beim Beenden einspielen
    update: null, updateQuelle: UPDATE_QUELLE, updatePlattform: process.platform,
    // Jede Minute gefragt, sucht aber nur stuendlich, nach einem Fehlschlag (kein Netz) schon nach zehn Minuten. Nach dem Aufwachen des Rechners ist die Stunde meist um, dann sofort.
    async updateTakt(jetzt = Date.now()) {
      if (this.updateLaeuft || jetzt < (this.updateNaechste ?? 0)) return false; this.updateLaeuft = true; let r = null; try { r = await this.updateSuchen(); } catch { r = { fehler: 'netz' }; } finally { this.updateLaeuft = false; } this.updateNaechste = jetzt + (r?.fehler ? 10 : 60) * 60_000; return true;
    },
    async updateSuchen(zwang) {
      if (!zwang && (!this.einst.updates || (!app.isPackaged && !process.env.PR01ECT_TEST))) return null; if (this.update?.laedt) return this.update; const ziel = datei('Update');
      try {
        const r = await net.fetch(this.updateQuelle, { credentials: 'omit', headers: { accept: 'application/vnd.github+json' } }); if (!r.ok) return { fehler: r.status === 404 ? 'quelle' : 'netz' }; const v = await r.json(), version = String(v.tag_name ?? '').replace(/^v/, ''); this.speicher.schreib('updateZeit', Date.now());
        if (!/^\d+\.\d+\.\d+$/.test(version) || !neuer(version, app.getVersion())) return { aktuell: true }; if (this.update?.version === version && this.update.bereit) return this.update;
        if (this.updatePlattform !== 'win32') { const neu = this.update?.version !== version; this.update = { version, seite: /^https:\/\/github\.com\//.test(v.html_url) ? v.html_url : null }; if (neu && this.update.seite) { this.sende(); if (!zwang) for (const f of this.fenster) f.meldung(`Version ${version} ist da`, { text: 'Ansehen', ruf: 'updateSeite' }); } return this.update; }
        const a = v.assets?.find(a => /^pr01ect-[\d.]+-Installer\.exe$/.test(a.name)), soll = /^sha256:([0-9a-f]{64})$/.exec(a?.digest ?? '')?.[1]; if (!a || !soll) return { fehler: 'pruefsumme' };
        this.update = { version, laedt: true }; const p = path.join(ziel, a.name); fs.mkdirSync(ziel, { recursive: true }); for (const n of fs.readdirSync(ziel)) if (n !== a.name) fs.rmSync(path.join(ziel, n), { force: true, recursive: true });
        const gut = () => fs.existsSync(p) && createHash('sha256').update(fs.readFileSync(p)).digest('hex') === soll;
        if (!gut()) { const d = await net.fetch(a.browser_download_url, { credentials: 'omit' }); if (!d.ok) throw Error('Download ' + d.status); const f = fs.createWriteStream(p + '.teil'), h = createHash('sha256'); for await (const s of d.body) { h.update(s); if (!f.write(s)) await new Promise(r => f.once('drain', r)); } await new Promise((ok, nein) => { f.once('error', nein); f.end(ok); }); if (h.digest('hex') !== soll) { fs.rmSync(p + '.teil', { force: true }); this.update = null; return { fehler: 'pruefsumme' }; } fs.renameSync(p + '.teil', p); }
        this.update = { version, bereit: true, datei: p, soll }; this.sende(); for (const f of this.fenster) f.meldung(`pr01ect ${version} ist bereit`, { text: 'Neu starten', ruf: 'updateJetzt' }); return this.update;
      } catch (e) { console.error('Update:', e.message); this.update = null; return { fehler: 'netz' }; }
    },
    // Unmittelbar vor dem Start noch einmal pruefen: die Datei lag inzwischen im Benutzerordner
    updateStarten(neustart, starte = (p, a) => spawn(p, a, { detached: true, stdio: 'ignore' }).unref()) {
      const u = this.update; if (!u?.bereit) return false; try { if (createHash('sha256').update(fs.readFileSync(u.datei)).digest('hex') !== u.soll) { fs.rmSync(u.datei, { force: true }); this.update = null; return false; } starte(u.datei, ['/S', ...(neustart ? ['/START'] : [])]); u.bereit = false; return true; } catch (e) { console.error('Update:', e.message); return false; }
    },
    // Windows prueft Dateien aus dem Internet nur, wenn dieser Vermerk daran haengt (SmartScreen, geschuetzte Ansicht in Office)
    herkunft(d) { if (process.platform !== 'win32') return; try { fs.writeFileSync(d.datei + ':Zone.Identifier', `[ZoneTransfer]\r\nZoneId=3\r\n${d.privat ? '' : `HostUrl=${d.url.split(/[?#]/)[0].replace(/[\r\n]/g, '')}\r\n`}`); } catch { /* Laufwerk ohne NTFS */ } },
  });
  Object.assign(L.a, { updateJetzt() { L.neustart = true; app.quit(); }, async updateSuchen(f) { f.meldung('Suche nach einer neuen Version …'); const r = await L.updateSuchen(true); if (!r?.bereit) f.meldung(r?.aktuell ? 'pr01ect ist aktuell' : r?.seite ? `Version ${r.version} ist da` : r?.laedt ? 'Die neue Version wird gerade geladen' : r?.fehler === 'quelle' ? 'Die Update-Quelle ist noch nicht eingerichtet.' : 'Die neue Version war nicht zu laden.', r?.seite ? { text: 'Ansehen', ruf: 'updateSeite' } : null); }, updateSeite(f) { if (L.update?.seite) L.oeffne(L.update.seite, { fenster: f }); } });
  Object.assign(L.s, { async updateSuchen() { const r = await L.updateSuchen(true); return r && { ...r, datei: undefined }; }, updateJetzt() { L.a.updateJetzt(); }, async gefahrErneuern() { return L.gefahrErneuern(true); } });
}

// --- Selbstreparatur
// Oeffnet die Datenbank. Ist sie beschaedigt, kommt die letzte Tagessicherung zum Einsatz, die kaputte Datei bleibt daneben liegen.
export function oeffneSpeicher(ordner, gepruefteEnde) {
  const p = path.join(ordner, 'pr01ect.db'), s = path.join(ordner, 'pr01ect.sicher.db'), auf = tief => { const x = new Speicher(p); try { x.lies('zustand'); if (tief) { const r = x.db.prepare('pragma quick_check(1)').get(); if (Object.values(r)[0] !== 'ok') throw Error('beschaedigt'); } return x; } catch (e) { try { x.zu(); } catch { /* schon zu */ } throw e; } };
  try { return { speicher: auf(!gepruefteEnde) }; } catch (e) {
    console.error('Datenbank beschaedigt:', e.message); const weg = `${p}.kaputt-${Date.now()}`; for (const x of ['', '-wal', '-shm']) try { fs.renameSync(p + x, weg + x); } catch { try { fs.copyFileSync(p + x, weg + x); } catch { /* gibt es nicht */ } }
    if (fs.existsSync(s)) try { fs.copyFileSync(s, p); return { speicher: auf(true), geheilt: 'sicherung' }; } catch { for (const x of ['', '-wal', '-shm']) fs.rmSync(p + x, { force: true }); } return { speicher: auf(false), geheilt: 'neu' };
  }
}
export function tagessicherung(L) { const s = datei('pr01ect.sicher.db'); try { if (Date.now() - fs.statSync(s).mtimeMs < 864e5) return false; } catch { /* erste Sicherung */ } try { fs.rmSync(s + '.neu', { force: true }); L.speicher.db.exec(`vacuum into '${(s + '.neu').replace(/'/g, "''")}'`); fs.renameSync(s + '.neu', s); return true; } catch (e) { console.error('Sicherung:', e.message); return false; } }
// Zaehlt Starts, die nicht zu Ende kamen. Ab dem dritten in Folge: ohne die alten Tabs vorn oeffnen.
export function startwache() { const f = datei('start.txt'); let n = 0; try { n = +fs.readFileSync(f, 'utf8') || 0; } catch { /* erster Start */ } fs.writeFileSync(f, String(n + 1)); return { sauber: n === 0, vorsichtig: n >= 3, gut: () => { try { fs.writeFileSync(f, '1'); } catch { /* egal */ } }, ende: () => { try { fs.writeFileSync(f, '0'); } catch { /* egal */ } } }; }
