// Schmale Bruecke zur Kotlin-Seite: ruf() antwortet sofort, frag() spaeter, Ereignisse kommen ueber globalThis.pr01ectNativ herein.
const P = globalThis.pr01ectP, offen = new Map(), hoerer = new Map(); let nr = 0;
export const ruf = (name, d = {}) => { const r = JSON.parse(P.ruf(name, JSON.stringify(d)) || 'null'); if (r && r.fehler !== undefined && r.code !== undefined) throw Object.assign(new Error(`${r.code}: ${r.fehler}`), { code: r.code }); return r; };
export const frag = (name, d = {}) => new Promise((ok, nein) => { const n = ++nr; offen.set(n, { ok, nein }); try { ruf(name, { ...d, nr: n }); } catch (e) { offen.delete(n); nein(e); } });
export const auf = (art, f) => { hoerer.set(art, f); };
globalThis.pr01ectNativ = (art, d) => { try { if (art === 'antwort') { const o = offen.get(d.nr); if (!o) return; offen.delete(d.nr); return d.fehler ? o.nein(Object.assign(new Error(d.fehler), { code: d.code })) : o.ok(d.wert); } hoerer.get(art)?.(d); } catch (e) { console.error('Ereignis', art, e); } };
export const INFO = ruf('info');
