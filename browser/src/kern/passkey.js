// Passkeys (WebAuthn): Schluessel anlegen und Anmeldungen unterschreiben. Der private Schluessel verlaesst den Tresor nie in Richtung Seite.
import { generateKeyPairSync, createHash, createPrivateKey, randomBytes, sign } from 'node:crypto'; import { parse } from 'tldts-experimental';
export const b64 = b => Buffer.from(b).toString('base64url'), aus = s => Buffer.from(String(s ?? ''), 'base64url'), sha = b => createHash('sha256').update(b).digest(), AAGUID = Buffer.from('7b00ff01ec70426081b0a51e5d2c9f34', 'hex');
export function cbor(v) {
  const kopf = (t, n) => n < 24 ? Buffer.from([t << 5 | n]) : n < 256 ? Buffer.from([t << 5 | 24, n]) : Buffer.from([t << 5 | 25, n >> 8, n & 255]);
  if (typeof v === 'number') return v >= 0 ? kopf(0, v) : kopf(1, -1 - v); if (typeof v === 'string') { const b = Buffer.from(v); return Buffer.concat([kopf(3, b.length), b]); } if (v instanceof Uint8Array) return Buffer.concat([kopf(2, v.length), v]); const e = [...v]; return Buffer.concat([kopf(5, e.length), ...e.flatMap(([k, w]) => [cbor(k), cbor(w)])]);
}
// Darf diese Seite Schluessel fuer rpId benutzen? Gleich oder uebergeordnete Domain, aber keine oeffentliche Endung
export function rpOk(origin, rpId) { let u; try { u = new URL(origin); } catch { return null; } const h = u.hostname, r = rpId ?? h; if (u.protocol !== 'https:' && !/^(localhost|.*\.localhost)$/.test(h)) return null; if (/^[\d.]+$|:|\[/.test(h)) return null; if (h === r) return r; if (!h.endsWith('.' + r)) return null; if (r === 'localhost') return r; return parse(r, { allowPrivateDomains: true }).domain ? r : null; }
const klient = (typ, herausforderung, origin) => Buffer.from(JSON.stringify({ type: typ, challenge: herausforderung, origin, crossOrigin: false })), auth = (rp, fl, rest = Buffer.alloc(0)) => Buffer.concat([sha(rp), Buffer.from([fl, 0, 0, 0, 0]), rest]);
// Flags: 1 anwesend, 4 bestaetigt, 8 sicherbar, 16 gesichert, 64 enthaelt den neuen Schluessel
export function lege({ rp, challenge, origin, bestaetigt = false }) {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' }), j = publicKey.export({ format: 'jwk' }), id = randomBytes(16), cose = cbor(new Map([[1, 2], [3, -7], [-1, 1], [-2, aus(j.x)], [-3, aus(j.y)]])), ad = auth(rp, 0x59 | (bestaetigt ? 4 : 0), Buffer.concat([AAGUID, Buffer.from([0, id.length]), id, cose]));
  return { schluessel: privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64'), antwort: { id: b64(id), clientDataJSON: b64(klient('webauthn.create', challenge, origin)), authenticatorData: b64(ad), attestationObject: b64(cbor(new Map([['fmt', 'none'], ['attStmt', new Map()], ['authData', ad]]))), publicKey: b64(publicKey.export({ format: 'der', type: 'spki' })) } };
}
export function melde(e, { challenge, origin, bestaetigt = false }) { const c = klient('webauthn.get', challenge, origin), ad = auth(e.rp, 0x19 | (bestaetigt ? 4 : 0)); return { id: e.cid, clientDataJSON: b64(c), authenticatorData: b64(ad), signature: b64(sign('sha256', Buffer.concat([ad, sha(c)]), createPrivateKey({ key: Buffer.from(e.schluessel, 'base64'), format: 'der', type: 'pkcs8' }))), userHandle: e.nutzer }; }
