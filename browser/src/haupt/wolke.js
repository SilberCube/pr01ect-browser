// Abgleich auch unterwegs: Die verschluesselten Dateien des Abgleichs liegen zusaetzlich im eigenen Speicher des Nutzers (Nextcloud oder ein anderer WebDAV-Server).
// Der Server sieht nur verschluesselte Dateien. geraete.js und notizabgleich.js arbeiten wie immer mit einem Ordner, dieses Modul haelt ihn mit dem Speicher gleich.
import { app, net, safeStorage } from 'electron'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { adressen, HIER, liesListe } from '../kern/wolke.js';
const KOPF = 'pr01ect-abgleich.json', ART = { '': /^[\w-]{1,60}\.(daten|tresor)$/, notizbuch: /^[\w-]{1,90}\.(seite|datei|baum)$/ }, MAX = 200e6;
export function wolkeEin(L) {
  const sp = L.speicher, G = L.geraete, raus = t => safeStorage.encryptString(t).toString('base64'); let w = sp.lies('wolke'), stand = sp.lies('wolkeStand', {}), fehler = null, ruhe = 0; if (w) try { w.pw = safeStorage.decryptString(Buffer.from(w.pw, 'base64')); } catch { w = null; }
  const ruf = async (z, art, weg, { rumpf, kopf, ms = 20_000 } = {}) => { const s = AbortSignal.timeout(ms), r = await Promise.race([net.fetch(z.url + weg, { method: art, body: rumpf, signal: s, credentials: 'omit', redirect: 'error', cache: 'no-store', headers: { authorization: 'Basic ' + Buffer.from(`${z.nutzer}:${z.pw}`).toString('base64'), 'cache-control': 'no-cache', ...(rumpf && { 'content-type': 'application/octet-stream' }), ...kopf } }), new Promise((_, nein) => { s.addEventListener('abort', () => nein(Error('Zeit'))); })]); if (r.status === 401 || r.status === 403) throw Object.assign(Error('abgelehnt'), { nein: true }); return r; };
  const gut = (r, ...auch) => { if (!r.ok && !auch.includes(r.status)) throw Error('Status ' + r.status); return r; };
  const liste = async (z, weg) => { const r = await ruf(z, 'PROPFIND', weg, { rumpf: Buffer.from('<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:getetag/><d:getlastmodified/><d:getcontentlength/><d:resourcetype/></d:prop></d:propfind>'), kopf: { depth: '1', 'content-type': 'application/xml; charset=utf-8' } }); if (r.status !== 207) throw Object.assign(Error('Status ' + r.status), { status: r.status }); return liesListe(await r.text()); };
  const merkStand = () => sp.schreib('wolkeStand', stand), viele = async (l, f) => { const s = [...l]; let i = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (s.length) { await f(s.shift()); if (++i % 25 === 0) merkStand(); } })); };
  const ort = sub => path.join(G.ordner, sub), datei = (sub, n) => path.join(G.ordner, sub, n), hier = (sub, n) => { try { const s = fs.statSync(datei(sub, n)); return { m: s.mtimeMs, g: s.size }; } catch { return null; } }, neu = (s, o) => !!o && (!s || s.m !== o.m || s.g !== o.g), eigen = n => n.startsWith(G.id + '.'), weg = (sub, n) => `/${sub ? sub + '/' : ''}${encodeURIComponent(n)}`;
  // Holen: alles, was im Speicher neuer ist. Wurde dieselbe Notizseite auch hier geaendert, bekommt der Notizabgleich beide Fassungen zu sehen und hebt die aeltere auf.
  async function hole(sub) {
    const z = w, S = stand[sub] ??= {}; fs.mkdirSync(ort(sub), { recursive: true }); let da; try { da = await liste(z, sub ? `/${sub}/` : '/'); } catch (e) { if (e.status !== 404) throw e; gut(await ruf(z, 'MKCOL', sub ? `/${sub}` : ''), 405); da = new Map(); } for (const n of da.keys()) if (!ART[sub].test(n)) da.delete(n);
    await viele([...da].filter(([n, e]) => { const o = hier(sub, n), s = S[n]; return !o || s?.e !== e && !(eigen(n) && neu(s, o)) && !(n.endsWith('.datei') && (S[n] = { e, ...o })); }), async ([n, e]) => {
      const o = hier(sub, n), r = gut(await ruf(z, 'GET', weg(sub, n), { ms: 120_000 }), 404); if (r.status === 404) return; const b = Buffer.from(await r.arrayBuffer()); if (b.length > MAX) return; if (w !== z) throw Error('beendet'); const p = datei(sub, n);
      if (n.endsWith('.seite') && neu(S[n], hier(sub, n)) && o) { const m = sp.lies('notizAbgleich', {}); m[n.slice(0, -6)] = 0; sp.schreib('notizAbgleich', m); } fs.writeFileSync(p + '.neu', b); fs.renameSync(p + '.neu', p); S[n] = { e, ...hier(sub, n) };
    });
    // Im Speicher geloescht: Ein Geraet hat sich abgemeldet
    if (!sub) for (const n of Object.keys(S)) if (!da.has(n)) { if (!eigen(n) && !neu(S[n], hier(sub, n))) fs.rmSync(datei(sub, n), { force: true }); delete S[n]; } merkStand(); return da;
  }
  // Bringen: was hier neuer ist. Der Server nimmt es nur an, wenn inzwischen niemand anders geschrieben hat, sonst klaert es der naechste Lauf.
  async function bringe(sub, da) {
    const z = w, S = stand[sub]; await viele(fs.readdirSync(ort(sub)).filter(n => ART[sub].test(n) && (!da.has(n) || neu(S[n], hier(sub, n)))), async n => {
      const o = hier(sub, n), alt = da.get(n); if (!o) return; const r = await ruf(z, 'PUT', weg(sub, n), { rumpf: fs.readFileSync(datei(sub, n)), ms: 120_000, kopf: alt === undefined ? { 'if-none-match': '*' } : /^"/.test(alt) ? { 'if-match': alt } : {} }); if (r.status === 412) return; gut(r); if (w !== z) throw Error('beendet'); S[n] = { e: r.headers.get('etag') ?? r.headers.get('oc-etag') ?? null, ...o };
    }); merkStand();
  }
  const mit = async (sub, tu) => {
    if (!w || !G.an || Date.now() < ruhe) return tu(); let da = null, r; const patzer = e => { if (!w) return; console.error('Speicher:', e.message); fehler = e.nein ? 'Der Speicher nimmt das Passwort nicht mehr an.' : 'Der Speicher ist gerade nicht erreichbar.'; if (e.nein) ruhe = Date.now() + 15 * 6e4; };
    try { da = await hole(sub); fehler = null; } catch (e) { patzer(e); } r = await tu(); if (da && w && G.an) try { await bringe(sub, da); } catch (e) { patzer(e); } if (!sub && w) G.fehler = fehler; return r;
  };
  // Laeufe nacheinander; wer waehrend eines Laufs ruft, bekommt den naechsten
  const reihe = tu => { let jetzt = Promise.resolve(), wartet = null; return (...a) => wartet ??= jetzt = jetzt.catch(() => {}).then(() => { wartet = null; return tu(...a); }); };
  const lauf = G.lauf; G.lauf = reihe(() => mit('', () => lauf.call(G))); if (L.notizAbgleich) { const nl = L.notizAbgleich; L.notizAbgleich = reihe(g => g ? nl(g) : mit('notizbuch', () => nl())); }
  const aus = G.aus; G.aus = () => { const z = w, id = G.id; w = null; stand = {}; fehler = null; ruhe = 0; aus.call(G); sp.schreib('wolke', null); sp.schreib('wolkeStand', {}); W.ende = z && id ? Promise.all([`/${id}.daten`, `/${id}.tresor`, `/notizbuch/${id}.baum`].map(n => ruf(z, 'DELETE', n).catch(() => {}))) : null; };
  const W = L.wolke = {
    get an() { return !!w; }, get host() { try { return new URL(w.url).host; } catch { return null; } }, zugang: () => w && { url: w.url, nutzer: w.nutzer, pw: w.pw },
    nimm(z) { if (typeof z?.url !== 'string' || !/^https:\/\//.test(z.url) && !HIER.test(new URL(z.url).hostname)) return; w = { url: z.url, nutzer: String(z.nutzer), pw: String(z.pw) }; stand = {}; ruhe = 0; sp.schreib('wolke', { ...w, pw: raus(w.pw) }); },
    // Ein Geraet wurde entfernt: seine Dateien auch im Speicher loeschen
    async weg(n) { if (!w || !ART[''].test(n)) return; delete stand['']?.[n]; await ruf(w, 'DELETE', '/' + n).catch(() => {}); },
    // Anmeldung pruefen und den Ordner "pr01ect" anlegen. Liefert { url, kopf } oder einen Grund.
    async pruefe(eingabe, nutzer, pw) {
      const l = adressen(eingabe, nutzer); if (!Array.isArray(l)) return l; let grund = 'adresse'; for (const a of l) { const z = { url: a, nutzer, pw }; try { await liste(z, '/'); const o = { ...z, url: a + '/pr01ect' }; gut(await ruf(o, 'MKCOL', ''), 405); const r = gut(await ruf(o, 'GET', '/' + KOPF), 404); return { url: o.url, kopf: r.status === 404 ? null : Buffer.from(await r.arrayBuffer()) }; } catch (e) { if (e.nein) grund = 'zugang'; console.error('Speicher:', e.message); } } return grund;
    },
    async ein(z, kopf, pw, name) {
      const o = path.join(app.getPath('userData'), 'Speicher'), p = path.join(o, KOPF); if (kopf && !await G.passt(kopf, pw)) return 'speicherpw'; if (G.an) { await L.s.geraeteAus({ ktx: L.haupt }); await W.ende; } fs.rmSync(o, { recursive: true, force: true }); fs.mkdirSync(o, { recursive: true }); if (kopf) fs.writeFileSync(p, kopf);
      const r = await G.ein(o, pw, name); if (r !== 'gut') return r; if (!kopf) { const s = await ruf(z, 'PUT', '/' + KOPF, { rumpf: fs.readFileSync(p), kopf: { 'if-none-match': '*' } }).catch(() => null); if (!s?.ok) { G.aus(); return 'speicher'; } } W.nimm(z); await G.lauf(); L.sende(); return 'gut';
    },
  };
  const s = L.s.geraete, jetzt = L.s.geraeteJetzt; Object.assign(L.s, {
    geraete(l) { const d = s(l); return d.privat ? d : { ...d, wolke: W.host }; }, geraeteJetzt(l) { ruhe = 0; return jetzt(l); },
    async wolkeEin(l) {
      if (l.ktx.privat) return null; const f = L.fensterVon(l.id), a = await L.dialog(f, { titel: 'Eigener Speicher', text: `Trage deine Nextcloud oder einen anderen WebDAV-Speicher ein. Bei Nextcloud legst du dafür unter Einstellungen, Sicherheit ein App-Passwort an.${G.an ? ' Die bisherige Verbindung endet damit, ein Handy verbindest du danach neu.' : ''}`, felder: [['url', 'Adresse, zum Beispiel cloud.example.de', 'text'], ['nutzer', 'Benutzername', 'text'], ['pw', 'App-Passwort', 'password']], ja: 'Weiter' }); if (!a) return null; if (!a.url.trim() || !a.nutzer.trim() || !a.pw) return 'angaben';
      f?.meldung('Verbinde …'); const n = a.nutzer.trim(), r = await W.pruefe(a.url, n, a.pw); if (typeof r === 'string') return r; const da = !!r.kopf, b = await L.dialog(f, { titel: da ? 'Mit deinen Geräten verbinden' : 'Abgleich einrichten', text: da ? 'In diesem Speicher gleicht schon ein pr01ect ab. Gib dasselbe Abgleich-Passwort ein.' : 'Alles wird mit diesem Passwort verschlüsselt, bevor es in den Speicher geht. Du brauchst es auf jedem weiteren Gerät. Nimm ein anderes als das deines Speichers.', felder: [['name', 'Name dieses Geräts', 'text', os.hostname()], ['a', 'Passwort für den Abgleich', 'password'], ...(da ? [] : [['b', 'Noch einmal', 'password']])], ja: da ? 'Verbinden' : 'Einrichten' }); if (!b) return null; if (!da && b.a !== b.b) return 'ungleich'; if (b.a.length < 8) return 'kurz';
      try { return await W.ein({ url: r.url, nutzer: n, pw: a.pw }, r.kopf, b.a, b.name.trim().slice(0, 40) || L.T('Gerät')); } catch (e) { console.error('Speicher:', e.message); return 'speicher'; }
    },
  }); if (w && !G.an) w = null;
}
