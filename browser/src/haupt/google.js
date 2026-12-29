// Google Drive als Speicher hinter wolke.js. pr01ect sieht dort nur seinen eigenen versteckten Bereich (drive.appdata), Google sieht nur verschluesselte Dateien.
// Drive kennt kein „nur schreiben, wenn unveraendert“. Deshalb wird nie ueberschrieben: Erst entsteht eine neue Datei, dann verschwinden die, die beim letzten Blick da waren.
// Haben zwei Geraete zugleich geschrieben, stehen beide Dateien da und keine Fassung geht verloren.
import { net, shell } from 'electron'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { createHash, randomBytes } from 'node:crypto';
const RECHT = 'https://www.googleapis.com/auth/drive.appdata', b64 = b => b.toString('base64url');
export function googleEin(L) {
  const A = L.google = { app: { id: '', geheim: '' }, orte: { an: 'https://accounts.google.com/o/oauth2/v2/auth', marke: 'https://oauth2.googleapis.com/token', drive: 'https://www.googleapis.com' }, get da() { return !!A.app.id; } }; try { A.app = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../daten/google.json'), 'utf8')); } catch { /* dann ohne Google */ }
  const karten = new WeakMap(), marken = new WeakMap(); let ende = null;
  const hol = async (url, o = {}, ms = 20_000) => { const s = AbortSignal.timeout(ms); return Promise.race([net.fetch(url, { ...o, signal: s, credentials: 'omit', redirect: 'error', cache: 'no-store' }), new Promise((_, nein) => { s.addEventListener('abort', () => nein(Error('Zeit'))); })]); };
  const marke = async felder => { const r = await hol(A.orte.marke, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: A.app.id, ...(A.app.geheim && { client_secret: A.app.geheim }), ...felder }).toString() }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error('Google: ' + (j.error ?? r.status)), { nein: ['invalid_grant', 'invalid_client', 'unauthorized_client'].includes(j.error) }); return j; };
  // Der kurze Zugangsschluessel gilt eine Stunde und bleibt im Arbeitsspeicher
  const zugang = async (z, neu) => { const m = marken.get(z); if (m && !neu && m.bis > Date.now()) return m.t; const j = await marke({ grant_type: 'refresh_token', refresh_token: z.pw }); marken.set(z, { t: j.access_token, bis: Date.now() + (j.expires_in - 120) * 1000 }); return j.access_token; };
  const ruf = async (z, art, weg, { rumpf, kopf, ms, ganz } = {}, noch = true) => {
    const r = await hol(ganz ?? A.orte.drive + weg, { method: art, body: rumpf, headers: { authorization: 'Bearer ' + await zugang(z), ...kopf } }, ms); if (r.ok) return r; if (r.status === 401) { if (!noch) throw Object.assign(Error('abgelehnt'), { nein: true }); await zugang(z, true); return ruf(z, art, weg, { rumpf, kopf, ms, ganz }, false); }
    if (r.status === 404) return r; const j = await r.json().catch(() => null), g = j?.error?.errors?.[0]?.reason ?? ''; throw Object.assign(Error(`Google Drive: ${r.status} ${g}`), { voll: g === 'storageQuotaExceeded', nein: r.status === 403 && /insufficient|authError|accessNotConfigured/i.test(g) });
  };
  const name = (sub, n) => sub ? `${sub}/${n}` : n, alle = async z => { const m = new Map(); let seite = ''; do { const j = await (await ruf(z, 'GET', `/drive/v3/files?${new URLSearchParams({ spaces: 'appDataFolder', pageSize: '1000', fields: 'nextPageToken,files(id,name,createdTime)', ...(seite && { pageToken: seite }) })}`)).json(); for (const f of j.files ?? []) m.set(f.name, [...m.get(f.name) ?? [], { id: f.id, z: f.createdTime }]); seite = j.nextPageToken; } while (seite); for (const l of m.values()) l.sort((a, b) => a.z < b.z ? 1 : a.z > b.z ? -1 : a.id < b.id ? 1 : -1); karten.set(z, m); return m; };   // je Name die neueste zuerst
  const lade = async (z, id) => { const r = await ruf(z, 'GET', `/drive/v3/files/${encodeURIComponent(id)}?alt=media`, { ms: 120_000 }); return r.status === 404 ? null : Buffer.from(await r.arrayBuffer()); }, loesche = (z, id) => ruf(z, 'DELETE', '/drive/v3/files/' + encodeURIComponent(id));
  const lege = async (z, n, b) => {
    const o = Buffer.from(JSON.stringify({ name: n, parents: ['appDataFolder'] })), U = '/upload/drive/v3/files?fields=id,createdTime&uploadType='; let r;
    if (b.length < 4.5e6) { const t = 'pr01ect' + randomBytes(12).toString('hex'); r = await ruf(z, 'POST', U + 'multipart', { ms: 120_000, kopf: { 'content-type': `multipart/related; boundary=${t}` }, rumpf: Buffer.concat([Buffer.from(`--${t}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`), o, Buffer.from(`\r\n--${t}\r\nContent-Type: application/octet-stream\r\n\r\n`), b, Buffer.from(`\r\n--${t}--`)]) }); }
    else { const a = await ruf(z, 'POST', U + 'resumable', { rumpf: o, kopf: { 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': 'application/octet-stream', 'x-upload-content-length': String(b.length) } }), ganz = a.headers.get('location'); if (!ganz || new URL(ganz).origin !== new URL(A.orte.drive).origin) throw Error('Google Drive: kein Ort zum Hochladen'); r = await ruf(z, 'PUT', '', { ganz, rumpf: b, ms: 600_000, kopf: { 'content-type': 'application/octet-stream' } }); }
    const j = r.ok ? await r.json() : {}; if (!j.id) throw Error('Google Drive: nicht abgelegt'); return { id: j.id, z: j.createdTime };
  };
  A.speicher = {
    async liste(z, sub) { const m = new Map(); for (const [n, l] of await alle(z)) { const i = n.indexOf('/'); if (sub ? n.startsWith(sub + '/') : i < 0) m.set(n.slice(i + 1), l.map(x => x.id).join('+')); } return m; },
    // Neue Fassungen einer Datei. haupt: die neueste, neben: zugleich entstandene, bekannt: nichts Neues dabei
    async hole(z, sub, n, war, fehlt) { const l = karten.get(z)?.get(name(sub, n)) ?? [], alt = new Set((war ?? '').split('+')), neu = l.filter(x => !alt.has(x.id)); if (!neu.length && !fehlt) return { bekannt: true }; const erg = { haupt: null, neben: [], streit: !!war && l.some(x => alt.has(x.id)) }; if (!l.length) return erg; if (fehlt || neu[0] === l[0]) erg.haupt = await lade(z, l[0].id); if (n.endsWith('.seite')) for (const x of neu) if (x !== l[0]) { const b = await lade(z, x.id); if (b) erg.neben.push(b); } return erg; },
    async bringe(z, sub, n, b, alt) { const j = await lege(z, name(sub, n), b); for (const id of (alt ?? '').split('+')) if (id) await loesche(z, id).catch(e => { if (e.nein) throw e; }); return { e: j.id }; },
    async weg(z, sub, n) { for (const x of (karten.get(z) ?? await alle(z)).get(name(sub, n)) ?? []) await loesche(z, x.id); },
    async kopf(z, n) { const l = (await alle(z)).get(n); return l ? lade(z, l.at(-1).id) : null; },   // der aelteste gilt
    async kopfLege(z, n, b) { const j = await lege(z, n, b), l = (await alle(z)).get(n) ?? []; if (l.at(-1)?.id === j.id) return true; await loesche(z, j.id).catch(() => {}); return false; },
  };
  // Anmelden im Standardbrowser. Die Antwort kommt an einen Anschluss, der nur auf diesem Rechner und nur fuer diese eine Anmeldung offen ist.
  A.anmelden = async () => {
    ende?.(); const pruefer = b64(randomBytes(48)), stand = b64(randomBytes(24)), s = http.createServer(); await new Promise((ok, nein) => { s.on('error', nein); s.listen(0, '127.0.0.1', ok); }); const heim = `http://127.0.0.1:${s.address().port}`; let uhr;
    try {
      const code = await new Promise((ok, nein) => {
        ende = () => nein(Object.assign(Error('abgebrochen'), { ab: true })); uhr = setTimeout(ende, 5 * 6e4);
        s.on('request', (q, r) => { const u = new URL(q.url, heim), p = u.searchParams; if (u.pathname !== '/' || p.get('state') !== stand) { r.writeHead(404); return r.end(); } const gut = p.has('code'); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', connection: 'close' }); r.end(`<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>pr01ect</title><style>:root{color-scheme:light dark}body{font:17px/1.6 system-ui;display:grid;place-content:center;height:90vh;margin:0 24px;text-align:center}</style><p>${L.T(gut ? 'Angemeldet. Weiter geht es in pr01ect, diesen Tab kannst du schließen.' : 'Die Anmeldung wurde abgebrochen.')}`, () => gut ? ok(p.get('code')) : ende()); });
        A.oeffne(`${A.orte.an}?${new URLSearchParams({ client_id: A.app.id, redirect_uri: heim, response_type: 'code', scope: RECHT, code_challenge: b64(createHash('sha256').update(pruefer).digest()), code_challenge_method: 'S256', state: stand, prompt: 'select_account' })}`);
      });
      const j = await marke({ grant_type: 'authorization_code', code, code_verifier: pruefer, redirect_uri: heim }); if (!j.refresh_token || j.scope && !j.scope.split(' ').includes(RECHT)) return 'googleRecht';
      const z = { art: 'google', pw: j.refresh_token, nutzer: '' }; marken.set(z, { t: j.access_token, bis: Date.now() + (j.expires_in - 120) * 1000 }); z.nutzer = String((await ruf(z, 'GET', '/drive/v3/about?fields=user(emailAddress)').then(r => r.json()).catch(() => null))?.user?.emailAddress ?? '').slice(0, 200); return z;
    } finally { clearTimeout(uhr); ende = null; s.close(); setTimeout(() => s.closeAllConnections?.(), 1500).unref?.(); }
  };
  A.abbrechen = () => ende?.(); A.oeffne = u => shell.openExternal(u);
}
