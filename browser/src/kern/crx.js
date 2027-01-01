// Chrome-Erweiterungen auspacken: ZIP lesen, CRX3-Unterschrift pruefen. Ohne Abhaengigkeiten.
import { inflateRawSync } from 'node:zlib'; import { createHash, verify, createPublicKey } from 'node:crypto'; import path from 'node:path'; import fs from 'node:fs';
export function liesZip(b) {
  let e = b.length - 22; while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw Error('kein ZIP'); let n = b.readUInt16LE(e + 10), p = b.readUInt32LE(e + 16), summe = 0; const o = [];
  for (; n--;) { if (b.readUInt32LE(p) !== 0x02014b50) throw Error('ZIP beschaedigt'); const art = b.readUInt16LE(p + 10), gross = b.readUInt32LE(p + 20), voll = b.readUInt32LE(p + 24), nl = b.readUInt16LE(p + 28), el = b.readUInt16LE(p + 30), kl = b.readUInt16LE(p + 32), ort = b.readUInt32LE(p + 42), name = b.toString('utf8', p + 46, p + 46 + nl); p += 46 + nl + el + kl; if (name.endsWith('/')) continue; if ((summe += voll) > 400e6) throw Error('zu gross');
    const start = ort + 30 + b.readUInt16LE(ort + 26) + b.readUInt16LE(ort + 28), roh = b.subarray(start, start + gross); o.push({ name, daten: art === 0 ? roh : art === 8 ? inflateRawSync(roh, { maxOutputLength: Math.max(1, voll) }) : (() => { throw Error('ZIP: Verfahren ' + art); })() }); } return o;
}
const proto = b => { const o = []; let p = 0; const zahl = () => { let n = 0, s = 1; for (;;) { const c = b[p++]; n += (c & 127) * s; if (c < 128) return n; s *= 128; } }; while (p < b.length) { const k = zahl(), f = Math.floor(k / 8), w = k & 7; if (w === 2) { const l = zahl(); o.push([f, b.subarray(p, p + l)]); p += l; } else if (w === 0) zahl(); else if (w === 1) p += 8; else p += 4; } return o; };
export const kennung = schluessel => [...createHash('sha256').update(schluessel).digest().subarray(0, 16)].map(x => String.fromCharCode(97 + (x >> 4), 97 + (x & 15))).join('');
// Liefert { zip, schluessel, id }. Wirft, wenn die Unterschrift nicht stimmt.
export function liesCrx(b) {
  if (b.toString('latin1', 0, 4) !== 'Cr24') return { zip: b, schluessel: null, id: null }; if (b.readUInt32LE(4) !== 3) throw Error('CRX-Fassung'); const l = b.readUInt32LE(8), kopf = proto(b.subarray(12, 12 + l)), zip = b.subarray(12 + l), daten = kopf.find(([f]) => f === 10000)?.[1]; if (!daten) throw Error('CRX ohne Unterschrift');
  const id = proto(daten).find(([f]) => f === 1)[1], idText = [...id].map(x => String.fromCharCode(97 + (x >> 4), 97 + (x & 15))).join(''), laenge = Buffer.alloc(4); laenge.writeUInt32LE(daten.length); const text = Buffer.concat([Buffer.from('CRX3 SignedData\0'), laenge, daten, zip]);
  for (const [f, x] of kopf) if (f === 2) { const m = new Map(proto(x)), k = m.get(1); if (kennung(k) === idText && verify('sha256', text, createPublicKey({ key: k, format: 'der', type: 'spki' }), m.get(2))) return { zip, schluessel: k.toString('base64'), id: idText }; } throw Error('CRX: Unterschrift stimmt nicht');
}
export function packeAus(b, ziel) {
  const { zip, schluessel, id } = liesCrx(b), l = liesZip(zip); if (!l.some(d => d.name === 'manifest.json')) throw Error('kein Manifest'); fs.rmSync(ziel, { recursive: true, force: true }); for (const { name, daten } of l) { const p = path.resolve(ziel, name); if (!p.startsWith(path.resolve(ziel) + path.sep)) throw Error('Pfad ausserhalb'); if (name.startsWith('_metadata/')) continue; fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, daten); }
  if (schluessel) { const p = path.join(ziel, 'manifest.json'), m = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '')); m.key = schluessel; fs.writeFileSync(p, JSON.stringify(m)); } return id;
}
// Muster wie *://*.beispiel.de/* ; nur fuer Seiten, die Erweiterungen sehen duerfen
export const trifft = (muster, adresse) => { let u; try { u = new URL(adresse); } catch { return false; } return [muster].flat().some(m => { if (m === '<all_urls>') return /^(https?|file|ftp):$/.test(u.protocol); const z = /^(\*|[a-z-]+):\/\/([^/]*)(\/.*)$/.exec(String(m)); if (!z) return false; const [, art, host, pfad] = z;
  return (art === '*' ? /^https?:$/.test(u.protocol) : art + ':' === u.protocol) && (host === '*' || (host.startsWith('*.') ? ('.' + u.hostname).endsWith(host.slice(1)) : host === u.hostname || host === u.host)) && stueckweise(pfad, u.pathname + u.search); }); };
const stueckweise = (m, t) => { const [erst, ...rest] = m.split('*'); if (!rest.length) return m === t; if (!t.startsWith(erst)) return false; let i = erst.length; const letzt = rest.pop(); for (const r of rest) { const j = t.indexOf(r, i); if (j < 0) return false; i = j + r.length; } return t.length - letzt.length >= i && t.endsWith(letzt); };
// Treffer aus der Suchseite des Chrome Web Store: Die Daten stehen dort als JSON im Quelltext. null: Die Seite sieht anders aus als erwartet
export function liesSuche(html) {
  const o = new Map(); let da = false; const geh = x => { if (!Array.isArray(x)) return; if (typeof x[0] !== 'string' || !/^[a-p]{32}$/.test(x[0]) || typeof x[2] !== 'string') return x.forEach(geh);
    if (!o.has(x[0])) o.set(x[0], { id: x[0], name: x[2].slice(0, 80), text: typeof x[6] === 'string' ? x[6].replace(/\s+/g, ' ').slice(0, 200) : '', bild: /^https:\/\/lh3\.googleusercontent\.com\/[\w-]+$/.test(x[1]) ? x[1] : null, sterne: x[4] > 0 && Number(x[3]) || 0, nutzer: Number(x[14]) || 0 }); };
  for (const m of String(html).matchAll(/AF_initDataCallback\(\{key: '[^']*', hash: '[^']*', data:([\s\S]*?), sideChannel: \{\}\}\);/g)) try { const d = JSON.parse(m[1]); da = true; geh(d); } catch { /* anderer Block */ }
  return da ? [...o.values()].slice(0, 20) : null;
}
export function liesManifest(o) {
  const m = JSON.parse(fs.readFileSync(path.join(o, 'manifest.json'), 'utf8').replace(/^\uFEFF/, '')); let t = {}; for (const s of ['de', m.default_locale, 'en']) try { t = JSON.parse(fs.readFileSync(path.join(o, '_locales', s, 'messages.json'), 'utf8').replace(/^\uFEFF/, '')); break; } catch { /* naechste Sprache */ }
  const klein = Object.fromEntries(Object.entries(t).map(([k, v]) => [k.toLowerCase(), v.message])), text = s => String(s ?? '').replace(/__MSG_(\w+)__/g, (_, k) => klein[k.toLowerCase()] ?? k); const a = m.action ?? m.browser_action ?? {};
  const seiten = [...(m.host_permissions ?? []), ...(m.permissions ?? []).filter(p => /:\/\/|<all_urls>/.test(p)), ...(m.content_scripts ?? []).flatMap(c => c.matches ?? [])]; return { name: text(m.name).slice(0, 80), text: text(m.description).slice(0, 300), version: String(m.version), mv: m.manifest_version, popup: a.default_popup ?? null, knopf: !!(m.action ?? m.browser_action) && !a.default_popup, optionen: m.options_ui?.page ?? m.options_page ?? null, alles: seiten.some(s => /<all_urls>|:\/\/\*\/|^\*:\/\/\*/.test(s)), seiten: [...new Set(seiten)].slice(0, 12), rechte: (m.permissions ?? []).filter(p => !/:\/\//.test(p)) };
}
