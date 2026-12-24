// Abgleich zwischen Rechnern ohne Server: Jedes Geraet schreibt nur seine eigenen Dateien, die neueste Aenderung gewinnt.
import { createHmac } from 'node:crypto';
export const pruef = (schluessel, v) => createHmac('sha256', schluessel).update(JSON.stringify(v)).digest('base64').slice(0, 16);
// Was hat sich hier seit dem letzten Mal geaendert? bild: { k: { h, t } }, h = null heisst geloescht
export function erfasse(bild, jetzt, schluessel, zeitVon, nun = Date.now()) {
  const n = { ...bild }; for (const [k, v] of jetzt) { const h = pruef(schluessel, v); if (n[k]?.h !== h) n[k] = { h, t: n[k] ? nun : zeitVon?.(v) || nun }; } for (const k of Object.keys(n)) if (!jetzt.has(k)) { if (n[k].h !== null) n[k] = { h: null, t: nun }; else if (nun - n[k].t > 180 * 864e5) delete n[k]; } return n;
}
export const paket = (bild, jetzt) => Object.fromEntries(Object.entries(bild).map(([k, { h, t }]) => [k, h === null ? { t } : { t, v: jetzt.get(k) }]));
// Fremde Pakete einarbeiten. Liefert, was hier zu setzen und zu loeschen ist.
export function mische(bild, pakete, schluessel, nun = Date.now()) {
  const n = { ...bild }, setzen = new Map(), loeschen = new Set(); for (const p of pakete) for (const [k, e] of Object.entries(p)) { const t = Math.min(e.t, nun + 3e5), da = n[k], h = e.v === undefined ? null : pruef(schluessel, e.v); if (!Number.isFinite(t) || (da && (da.t > t || da.h === h || (da.t === t && (da.h ?? '') > (h ?? ''))))) continue; if (!da && h === null) { n[k] = { h, t }; continue; } n[k] = { h, t }; if (h === null) { setzen.delete(k); loeschen.add(k); } else { loeschen.delete(k); setzen.set(k, e.v); } } return { bild: n, setzen, loeschen };
}
