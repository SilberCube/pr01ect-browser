// Gespeicherte Logins aus Firefox: logins.json, verschluesselt mit dem Schluessel aus key4.db (NSS). Nur lesend, auf Kopien.
import { createHash, createHmac, createDecipheriv, pbkdf2Sync } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
import { mitKopie } from './import.js';
// Kleiner DER-Leser: [Art, Inhalt] oder verschachtelt
function der(b, i = 0) { const art = b[i++]; let n = b[i++]; if (n & 128) { let k = n & 127; n = 0; while (k--) n = n * 256 + b[i++]; } const c = b.subarray(i, i + n); if (art & 32) { const k = []; let p = 0; while (p < c.length) { const x = der(c, p); k.push(x); p = x.ende; } return { art, k, ende: i + n }; } return { art, c, ende: i + n }; }
const OID = { pbes2: '2a864886f70d01050d', sha1des: '2a864886f70d010c050103', aes256: '60864801650304012a', des3: '2a864886f70d0307' }, hex = b => b.toString('hex');
const loese = (art, k, iv, c) => { const d = createDecipheriv(art, k, iv); return Buffer.concat([d.update(c), d.final()]); };
// Neues Firefox (2026) nimmt bei gesetztem Hauptpasswort ein 48 Byte langes Salz und SHA-384
function pbe(salzG, pw, b) {
  const w = der(b), [algo, daten] = w.k, oid = hex(algo.k[0].c), hp = createHash(salzG.length === 48 ? 'sha384' : 'sha1').update(Buffer.concat([salzG, Buffer.from(pw, 'utf8')])).digest();
  if (oid === OID.pbes2) { const [kdf, enc] = algo.k[1].k, p = kdf.k[1].k, runden = parseInt(hex(p[1].c), 16), laenge = p[2]?.art === 2 ? parseInt(hex(p[2].c), 16) : 32, k = pbkdf2Sync(hp, p[0].c, runden, laenge, 'sha256'), ivRoh = enc.k[1].c, iv = ivRoh.length === 14 ? Buffer.concat([Buffer.from([4, 14]), ivRoh]) : ivRoh; return loese('aes-256-cbc', k, iv, daten.c); }
  if (oid === OID.sha1des) { const es = algo.k[1].k[0].c, chp = createHash('sha1').update(Buffer.concat([hp, es])).digest(), pes = Buffer.concat([es, Buffer.alloc(20)]).subarray(0, 20), h = (...x) => createHmac('sha1', chp).update(Buffer.concat(x)).digest(), k1 = h(pes, es), tk = h(pes), k = Buffer.concat([k1, h(tk, es)]); return loese('des-ede3-cbc', k.subarray(0, 24), k.subarray(32, 40), daten.c); }
  throw Error('unbekanntes Verfahren');
}
function schluessel(ordner, pw) {
  return mitKopie(path.join(ordner, 'key4.db'), db => {
    const m = db.prepare("select item1,item2 from metaData where id='password'").get(); if (!m) throw Error('kein Schluessel'); const salz = Buffer.from(m.item1); let p; try { p = pbe(salz, pw, Buffer.from(m.item2)); } catch { throw Error('hauptpasswort'); } if (!p.toString('latin1').startsWith('password-check')) throw Error('hauptpasswort');
    const o = []; for (const r of db.prepare('select a11,a102 from nssPrivate').all()) if (r.a11) try { o.push(pbe(salz, pw, Buffer.from(r.a11))); } catch { /* anderer Eintrag */ } if (!o.length) throw Error('kein Schluessel'); return o;
  });
}
const entschluessle = (ks, b64) => { const w = der(Buffer.from(b64, 'base64')), [, algo, c] = w.k, oid = hex(algo.k[0].c), iv = algo.k[1].c; for (const k of ks) try { if (oid === OID.des3 && k.length >= 24) return loese('des-ede3-cbc', k.subarray(0, 24), iv, c.c).toString('utf8'); if (oid === OID.aes256 && k.length === 32) return loese('aes-256-cbc', k, iv, c.c).toString('utf8'); } catch { /* naechster Schluessel */ } throw Error('unlesbar'); };
export const hatLogins = o => fs.existsSync(path.join(o, 'logins.json')) && fs.existsSync(path.join(o, 'key4.db'));
export function liesLogins(ordner, pw = '') {
  const ks = schluessel(ordner, pw), o = []; let fehler = 0; for (const l of JSON.parse(fs.readFileSync(path.join(ordner, 'logins.json'), 'utf8')).logins ?? []) { if (!/^https?:/.test(l.hostname ?? '')) continue; try { o.push({ url: l.hostname + '/', name: entschluessle(ks, l.encryptedUsername), passwort: entschluessle(ks, l.encryptedPassword), geaendert: l.timePasswordChanged ?? 0 }); } catch { fehler++; } } return { logins: o, fehler };
}
