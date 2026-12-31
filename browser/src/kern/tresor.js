// Verschluesselter Tresor fuer Anmeldedaten, Adressen und Karten. Ohne Electron, damit testbar.
// Jeder Eintrag: AES-256-GCM mit eigenem Zufall. Der Tresorschluessel liegt nur verpackt auf der Platte:
// vom Betriebssystem geschuetzt (Windows: an dein Benutzerkonto gebunden), mit deinem Hauptpasswort (scrypt) oder mit einer PIN.
// Eine PIN ist kurz, deshalb liegt ihre Verpackung zusaetzlich im Schutz des Betriebssystems, und Fehlversuche kosten Wartezeit.
import { randomBytes, randomInt, randomUUID, createCipheriv, createDecipheriv, createHash, createHmac, scrypt } from 'node:crypto'; import { parse } from 'tldts-experimental';
const SCRYPT = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
const ableiten = (pw, salz) => new Promise((ok, nein) => scrypt(String(pw).normalize('NFKC'), salz, 32, SCRYPT, (e, k) => e ? nein(e) : ok(k)));
// Unterschrift einer Anfrage zwischen Handy und Rechner
export const zeichen = (k, art, weg, zeit, einmal, rumpf) => createHmac('sha256', k).update([art, weg, zeit, einmal, createHash('sha256').update(rumpf).digest('hex')].join('\n')).digest('base64url');
export const zu = (k, klar, dazu = '') => { const n = randomBytes(12), c = createCipheriv('aes-256-gcm', k, n); c.setAAD(Buffer.from(dazu)); return Buffer.concat([n, c.update(klar), c.final(), c.getAuthTag()]); };
export const auf = (k, b, dazu = '') => { b = Buffer.from(b); const d = createDecipheriv('aes-256-gcm', k, b.subarray(0, 12), { authTagLength: 16 }); d.setAAD(Buffer.from(dazu)); d.setAuthTag(b.subarray(-16)); return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]); };
const wirt = u => { try { const x = new URL(u); return { schema: x.protocol, host: x.hostname.replace(/^www\./, ''), domain: parse(u, { allowPrivateDomains: true }).domain ?? x.hostname, port: x.port }; } catch { return null; } };
const lokal = h => /^(localhost|.*\.localhost|127\.\d+\.\d+\.\d+)$/.test(h);

export class Tresor {
  // schutz: { da, zu(Buffer) -> Buffer, auf(Buffer) -> Buffer } vom Betriebssystem
  constructor(speicher, schutz) { this.s = speicher; this.schutz = schutz; this.k = null; this.e = new Map(); speicher.db.exec('create table if not exists tresor(id text primary key, daten blob not null)'); this.kopf = speicher.lies('tresor'); }
  get offen() { return !!this.k; } get art() { return this.kopf?.art ?? null; }          // null | 'system' | 'passwort' | 'pin'
  get fest() { return this.art === 'passwort' || this.art === 'pin'; }   // verlangt eine Eingabe
  // Oeffnet ohne Rueckfrage, wenn kein Hauptpasswort gesetzt ist. Legt beim ersten Mal den Tresor an.
  still() {
    if (this.k) return true; if (this.fest || !this.schutz.da) return false;
    if (!this.kopf) { const k = randomBytes(32); this.kopf = { art: 'system', schluessel: this.schutz.zu(k).toString('base64') }; this.s.schreib('tresor', this.kopf); this.k = k; return true; }
    try { this.laden(this.schutz.auf(Buffer.from(this.kopf.schluessel, 'base64'))); return true; } catch { return false; }
  }
  laden(k) { const e = new Map(); for (const r of this.s.q('select id,daten from tresor').all()) e.set(r.id, { id: r.id, ...JSON.parse(auf(k, r.daten, r.id)) }); this.k = k; this.e = e; }
  async entsperre(pw) {
    if (!this.fest) return this.still(); if (this.warten > 0) return false; const h = this.kopf, pin = h.art === 'pin'; if (pin) { h.fehl = (h.fehl ?? 0) + 1; h.ab = h.fehl < 5 ? 0 : Date.now() + Math.min(36e5, 30_000 * 2 ** (h.fehl - 5)); this.s.schreib('tresor', h); }   // erst zaehlen, dann pruefen: Abschiessen hilft nicht
    try { const b = Buffer.from(h.schluessel, 'base64'); this.laden(auf(await ableiten(pw, Buffer.from(h.salz, 'base64')), pin ? this.schutz.auf(b) : b, 'pr01ect')); if (pin) this.verziehen(); return true; } catch { return false; }
  }
  // Sekunden bis zum naechsten Versuch
  get warten() { return Math.max(0, Math.ceil(((this.art === 'pin' && this.kopf.ab || 0) - Date.now()) / 1000)); }
  verziehen() { if (!this.kopf.fehl) return; delete this.kopf.fehl; delete this.kopf.ab; this.s.schreib('tresor', this.kopf); }
  // Zweiter Weg: Geraet bestaetigt die Person und gibt den Schluessel frei. g: { zu(k), auf(b, ...) }
  async geraetSetze(g) { if (!this.k || !this.fest) return false; const n = { ...this.kopf }; if (g) n.geraet = Buffer.from(await g.zu(this.k)).toString('base64'); else delete n.geraet; this.kopf = n; this.s.schreib('tresor', n); this.s.leereWal(); return true; }
  async geraetAuf(g, ...x) { if (!this.kopf?.geraet) return false; try { const k = await g.auf(Buffer.from(this.kopf.geraet, 'base64'), ...x); if (!k) return false; if (!this.k) this.laden(k); this.verziehen(); return true; } catch { return false; } }
  sperre() { this.k?.fill(0); this.k = null; this.e = new Map(); }
  // Setzt, aendert oder entfernt (leer) das Hauptpasswort. Die Eintraege bleiben, nur der Schluessel wird neu verpackt.
  async hauptpasswort(neu, pin = false) {
    if (!this.k && this.kopf || pin && !this.schutz.da) return false; this.k ??= randomBytes(32); if (neu) { const salz = randomBytes(16), v = zu(await ableiten(neu, salz), this.k, 'pr01ect'), geraet = this.kopf?.geraet; this.kopf = { art: pin ? 'pin' : 'passwort', salz: salz.toString('base64'), schluessel: (pin ? this.schutz.zu(v) : v).toString('base64'), ...(geraet && { geraet }) }; }
    else { if (!this.schutz.da) return false; this.kopf = { art: 'system', schluessel: this.schutz.zu(this.k).toString('base64') }; } this.s.schreib('tresor', this.kopf); this.s.leereWal(); return true;
  }
  alles(art) { return [...this.e.values()].filter(e => e.art === art); }
  hole(id) { return this.e.get(id); }
  speichere(e) { if (!this.k) return null; const { id = randomUUID().slice(0, 12), ...w } = e, voll = { ...this.e.get(id), ...w, geaendert: Date.now() }; voll.angelegt ??= Date.now(); delete voll.id; this.s.q('insert or replace into tresor values(?,?)').run(id, zu(this.k, JSON.stringify(voll), id)); this.e.set(id, { id, ...voll }); return this.e.get(id); }
  loesche(id) { this.e.delete(id); this.s.q('delete from tresor where id=?').run(id); this.s.leereWal(); }

  // Anmeldedaten, die auf dieser Adresse angeboten werden duerfen: gleiche Hauptdomain (bei github.io, vercel.app und aehnlichen ist jede Unterseite eine eigene), nie von https nach http
  fuer(url) {
    const z = wirt(url); if (!z || !this.k || !/^https?:$/.test(z.schema)) return [];
    return this.alles('login').map(e => { const w = wirt(e.url); if (!w || w.domain !== z.domain || (z.schema === 'http:' && w.schema === 'https:' && !lokal(z.host))) return null; if (lokal(z.host) && w.host !== z.host) return null; return { e, r: (w.host === z.host ? 2 : 0) + (w.port === z.port ? 1 : 0) }; }).filter(Boolean).sort((a, b) => b.r - a.r || (b.e.benutzt ?? 0) - (a.e.benutzt ?? 0)).map(x => x.e);
  }
  // Was tun mit frisch eingegebenen Daten? { art: 'neu' | 'aendern' | 'nichts' }
  vergleiche(url, name, passwort) {
    const l = this.fuer(url), g = l.find(e => e.name === name); if (g) return g.passwort === passwort ? { art: 'nichts', id: g.id } : { art: 'aendern', id: g.id }; if (!name && l.some(e => e.passwort === passwort)) return { art: 'nichts' }; if (!name && l.length === 1) return { art: 'aendern', id: l[0].id }; return { art: 'neu' };
  }
  uebernimm(liste) { let neu = 0, gleich = 0; this.s.buendel(() => { for (const x of liste) { if (!x.passwort || !wirt(x.url)) continue; const da = this.alles('login').find(e => e.url === x.url && e.name === x.name) ?? this.alles('login').find(e => e.name === x.name && wirt(e.url)?.host === wirt(x.url).host); if (da?.passwort === x.passwort) { gleich++; if (x.totp && !da.totp) this.speichere({ id: da.id, totp: x.totp }); continue; } if (da) { if ((x.geaendert ?? 0) > (da.geaendert ?? 0)) { this.speichere({ id: da.id, passwort: x.passwort }); neu++; } else gleich++; continue; } this.speichere({ art: 'login', url: x.url, name: x.name ?? '', passwort: x.passwort, ...(x.totp && { totp: x.totp }), ...(x.notiz && { notiz: x.notiz }) }); neu++; } }); return { neu, gleich }; }
  // Schwache und mehrfach benutzte Passwoerter
  befund() { const n = new Map(); for (const e of this.alles('login')) n.set(e.passwort, (n.get(e.passwort) ?? 0) + 1); return new Map(this.alles('login').map(e => [e.id, { mehrfach: n.get(e.passwort) > 1, schwach: staerke(e.passwort) < 45 }])); }
}

// --- Passwoerter erzeugen und bewerten
export function erzeuge(n = 18) {                  // ohne leicht verwechselbare Zeichen, jede Sorte mindestens einmal
  const S = ['abcdefghijkmnopqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '-_!.+#'], a = S.map(s => s[randomInt(s.length)]), alle = S.join(''); while (a.length < n) a.push(alle[randomInt(alle.length)]); for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a.join('');
}
export function staerke(p) {                       // grobe Schaetzung in Bit
  if (!p) return 0; const r = (/[a-z]/.test(p) ? 26 : 0) + (/[A-Z]/.test(p) ? 26 : 0) + (/\d/.test(p) ? 10 : 0) + (/[^a-zA-Z0-9]/.test(p) ? 30 : 0); let n = 0; for (let i = 0; i < p.length; i++) { const d = i && p.charCodeAt(i) - p.charCodeAt(i - 1); n += i && Math.abs(d) <= 1 ? .25 : 1; }
  if (/passwor[td]|qwert|admin|hallo|schatz|pr01ect|welcome|iloveyou|(19|20)\d\d$/i.test(p)) n = Math.max(1, n - 5); return Math.round(n * Math.log2(r || 1));
}
// Einmalcodes nach RFC 6238
export function totp(geheim, jetzt = Date.now()) {
  let n = 6, t = 30, alg = 'sha1', g = String(geheim).trim(); if (/^otpauth:/i.test(g)) { const u = new URL(g); g = u.searchParams.get('secret') ?? ''; n = +(u.searchParams.get('digits') ?? 6); t = +(u.searchParams.get('period') ?? 30); alg = (u.searchParams.get('algorithm') ?? 'SHA1').toLowerCase().replace('-', ''); }
  g = g.toUpperCase().replace(/[\s=-]/g, ''); if (!g || /[^A-Z2-7]/.test(g) || !['sha1', 'sha256', 'sha512'].includes(alg) || !(n >= 6 && n <= 8) || !(t >= 10 && t <= 120)) return null;
  let bits = ''; for (const c of g) bits += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0'); const k = Buffer.from(bits.match(/.{8}/g)?.map(b => parseInt(b, 2)) ?? []), z = Buffer.alloc(8); z.writeBigUInt64BE(BigInt(Math.floor(jetzt / 1000 / t)));
  const h = createHmac(alg, k).update(z).digest(), o = h.at(-1) & 15; return { code: String((h.readUInt32BE(o) & 0x7fffffff) % 10 ** n).padStart(n, '0'), rest: t - Math.floor(jetzt / 1000) % t };
}
// Steht das Passwort in bekannten Datenlecks? Verschickt nur die ersten 5 von 40 Zeichen des Pruefwerts.
export async function lecks(passwoerter, hole, basis = 'https://api.pwnedpasswords.com/range/') {
  const g = new Map(); for (const p of new Set(passwoerter)) { const h = createHash('sha1').update(p).digest('hex').toUpperCase(); (g.get(h.slice(0, 5)) ?? g.set(h.slice(0, 5), []).get(h.slice(0, 5))).push([h.slice(5), p]); } const o = new Map(), l = [...g];
  while (l.length) await Promise.all(l.splice(0, 8).map(async ([k, v]) => { const r = await hole(basis + k, { headers: { 'Add-Padding': 'true' } }); if (!r.ok) throw Error('Leckpruefung ' + r.status); const m = new Map((await r.text()).split(/\r?\n/).map(z => z.split(':'))); for (const [s, p] of v) o.set(p, +(m.get(s) ?? 0)); })); return o;
}

// --- Dateien anderer Passwortmanager
export function liesCsv(text) {                    // vertraegt Anfuehrungszeichen, Umbrueche im Feld, Komma und Strichpunkt
  text = text.replace(/^\uFEFF/, ''); const t = (text.split('\n')[0].match(/;/g) ?? []).length > (text.split('\n')[0].match(/,/g) ?? []).length ? ';' : ',', z = []; let r = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === t) { r.push(f); f = ''; } else if (c === '\n') { r.push(f.replace(/\r$/, '')); z.push(r); r = []; f = ''; } else f += c; } if (f || r.length) { r.push(f); z.push(r); } return z;
}
export function ausCsv(text) {
  const [kopf, ...z] = liesCsv(text), k = (kopf ?? []).map(x => x.trim().toLowerCase()), i = (...n) => { for (const x of n) { const p = k.indexOf(x); if (p >= 0) return p; } return -1; };
  const u = i('url', 'login_uri', 'website', 'urls', 'web site', 'adresse'), n = i('username', 'login_username', 'user name', 'login', 'benutzername', 'name1'), p = i('password', 'login_password', 'passwort'), t = i('totp', 'login_totp', 'otpauth', 'otp'), m = i('notes', 'note', 'notizen'), g = i('timepasswordchanged'); if (u < 0 || p < 0) return null;
  return z.filter(r => r[p]).map(r => { let url = (r[u] ?? '').split(/[,\n]/)[0].trim(); if (url && !/^\w+:\/\//.test(url)) url = 'https://' + url; try { url = new URL(url).origin + '/'; } catch { url = ''; } return { url, name: n >= 0 ? r[n] ?? '' : '', passwort: r[p], totp: t >= 0 ? r[t] || undefined : undefined, notiz: m >= 0 ? r[m] || undefined : undefined, geaendert: g >= 0 ? +r[g] : 0 }; }).filter(x => /^https?:/.test(x.url));
}
const feld = s => /[",\n\r]/.test(s) || /^[=+@-]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
export const alsCsv = l => 'url,username,password,totp,notes\n' + l.map(e => [e.url, e.name, e.passwort, e.totp ?? '', e.notiz ?? ''].map(x => feld(String(x))).join(',')).join('\n') + '\n';

// --- Verschluesselte Sicherungsdatei
export async function packe(objekt, pw) { const { gzipSync } = await import('node:zlib'), salz = randomBytes(16); return Buffer.concat([Buffer.from('PR01E1'), salz, zu(await ableiten(pw, salz), gzipSync(JSON.stringify(objekt)), 'sicherung')]); }
export async function entpacke(b, pw) { if (b.subarray(0, 6).toString() !== 'PR01E1') throw Error('format'); const { gunzipSync } = await import('node:zlib'); let k; try { k = auf(await ableiten(pw, b.subarray(6, 22)), b.subarray(22), 'sicherung'); } catch { throw Error('passwort'); } return JSON.parse(gunzipSync(k)); }
