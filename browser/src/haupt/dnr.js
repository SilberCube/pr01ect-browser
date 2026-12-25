// Verbindet die Sperrregeln der Erweiterungen mit den Sitzungen: Regeln laden, je Bereich merken, Anfragen entscheiden.
import fs from 'node:fs'; import path from 'node:path'; import { Satz, ART, anfrage, entscheide, umleitung, koepfe } from '../kern/dnr.js';
const MAX = 60_000;
export class Sperrregeln {
  constructor(L) { this.L = L; this.je = new WeakMap(); this.fest = new Map(); this.rahmen = new Map(); }
  nutzt(e) { return e.an && e.rechte?.some(r => /^declarativeNetRequest/.test(r)); }
  manifest(e) { const k = e.pfad; if (e.dnrM?.k === k) return e.dnrM.l; let l = []; try { const m = JSON.parse(fs.readFileSync(path.join(e.pfad, 'manifest.json'), 'utf8').replace(/^\uFEFF/, '')); l = (m.declarative_net_request?.rule_resources ?? []).filter(r => typeof r?.path === 'string' && !path.relative(e.pfad, path.join(e.pfad, r.path)).startsWith('..')); } catch { /* unlesbar */ } Object.defineProperty(e, 'dnrM', { value: { k, l }, enumerable: false, configurable: true }); return l; }
  datei(e) { return path.join(path.dirname(e.pfad), `regeln-${e.nr}.json`); }
  gemerkt(e) { if (!e.dnrG) { let g = {}; try { g = JSON.parse(fs.readFileSync(this.datei(e), 'utf8')); } catch { /* noch nichts */ } Object.defineProperty(e, 'dnrG', { value: g, enumerable: false, configurable: true, writable: true }); } return e.dnrG; }
  sichere(e) { clearTimeout(e.dnrUhr); Object.defineProperty(e, 'dnrUhr', { value: setTimeout(() => { try { fs.writeFileSync(this.datei(e) + '.neu', JSON.stringify(e.dnrG)); fs.renameSync(this.datei(e) + '.neu', this.datei(e)); } catch (x) { console.error('Regeln:', x.message); } }, 200), enumerable: false, configurable: true, writable: true }); }
  name(s) { return [...this.L.sitzungen.alle].find(([, x]) => x === s)?.[0] ?? ''; }
  festSatz(e, r) { const k = path.join(e.pfad, r.path); let s = this.fest.get(k); if (!s) { let l = []; try { l = JSON.parse(fs.readFileSync(k, 'utf8').replace(/^\uFEFF/, '')); } catch (x) { console.error('Regeln:', e.name, r.id, x.message); } s = new Satz(Array.isArray(l) ? l : [], r.id, true); this.fest.set(k, s); } return s; }
  // Stand einer Erweiterung in einer Sitzung
  stand(e, s) {
    let m = this.je.get(s); if (!m) this.je.set(s, m = new Map()); let z = m.get(e.nr); if (z?.pfad === e.pfad) return z; const n = this.name(s), g = this.gemerkt(e)[n] ?? {}, l = this.manifest(e), an = new Set(z?.an ?? g.an ?? l.filter(r => r.enabled !== false).map(r => r.id)); z = { pfad: e.pfad, n, an, dyn: new Satz(g.dyn ?? [], '_dynamic', true), sitz: z?.sitz ?? new Satz([], '_session') }; m.set(e.nr, z); return z;
  }
  saetze(e, s) { const z = this.stand(e, s); return z.saetze ??= [...this.manifest(e).filter(r => z.an.has(r.id)).map(r => this.festSatz(e, r)), z.dyn, z.sitz].filter(x => x.roh.size); }
  merke(e, z) { this.gemerkt(e)[z.n] = { an: [...z.an], dyn: [...z.dyn.roh.values()] }; this.sichere(e); }
  weg(e) { fs.rmSync(this.datei(e), { force: true }); }
  aendere(alt, o, name) { const m = new Map(alt.roh); for (const i of o?.removeRuleIds ?? []) m.delete(i); for (const r of o?.addRules ?? []) { if (m.has(r.id)) throw Error(`Rule with id ${r.id} does not have a unique ID.`); m.set(r.id, r); } if (m.size > MAX) throw Error('Dynamic rule count exceeded.'); return new Satz([...m.values()], name); }
  ruf(e, s, was, o) {
    if (!this.nutzt(e)) throw Error('declarativeNetRequest nicht erlaubt'); const z = this.stand(e, s), l = this.manifest(e), nur = (satz, f) => { const r = [...satz.roh.values()]; return f?.ruleIds ? r.filter(x => f.ruleIds.includes(x.id)) : r; };
    if (was === 'getDynamicRules') return nur(z.dyn, o); if (was === 'getSessionRules') return nur(z.sitz, o); if (was === 'getEnabledRulesets') return [...z.an];
    if (was === 'updateDynamicRules') { z.dyn = this.aendere(z.dyn, o, '_dynamic'); z.saetze = null; this.merke(e, z); return; } if (was === 'updateSessionRules') { z.sitz = this.aendere(z.sitz, o, '_session'); z.saetze = null; return; }
    if (was === 'updateEnabledRulesets') { const da = new Set(l.map(r => r.id)); for (const i of [...(o?.disableRulesetIds ?? []), ...(o?.enableRulesetIds ?? [])]) if (!da.has(i)) throw Error(`Invalid ruleset id: ${i}.`); for (const i of o?.disableRulesetIds ?? []) z.an.delete(i); for (const i of o?.enableRulesetIds ?? []) z.an.add(i); z.saetze = null; this.merke(e, z); return; }
    if (was === 'isRegexSupported') { try { new RegExp(o?.regex ?? ''); return { isSupported: true }; } catch { return { isSupported: false, reason: 'syntaxError' }; } }
    if (was === 'testMatchOutcome') { try { const x = entscheide(this.saetze(e, s), anfrage({ url: o.url, art: o.type, von: o.initiator, oben: o.topUrl, wie: o.method, tab: o.tabId ?? -1 })); return { matchedRules: x?.id ? [{ ruleId: x.id, rulesetId: x.quelle }] : [] }; } catch { return { matchedRules: [] }; } } throw Error('unbekannt');
  }
  // Wer fragt an: Rahmen, in dem die Anfrage entsteht, und die Seite darueber
  wer(d) { let von = '', oben = '', r = null; try { r = d.frame; oben = r?.top?.url ?? ''; von = d.resourceType === 'mainFrame' ? '' : d.resourceType === 'subFrame' ? r?.parent?.url ?? '' : r?.url ?? ''; } catch { /* Rahmen ist weg */ } if (!/^https?:/.test(von)) von = d.resourceType === 'mainFrame' ? '' : d.referrer || oben || ''; return { von, oben: d.resourceType === 'mainFrame' ? d.url : oben || von, r }; }
  frei(e, d, r) { try { for (let x = d.resourceType === 'subFrame' ? r?.parent : r; x; x = x.parent) { const p = this.rahmen.get(`${e.nr}:${x.processId}:${x.routingId}:${x.url}`); if (p) return p; } } catch { /* weg */ } return d.webContents ? this.rahmen.get(`${e.nr}:${d.webContents.id}`) ?? 0 : 0; }
  aktive(s) { return this.L.erweiterungen?.liste.filter(e => this.nutzt(e) && e.id) ?? []; }
  pruefe(s, d) {
    if (!/^(https?|wss?):/.test(d.url)) return null; let raus = null; const l = this.aktive(s); if (!l.length) return null; const w = this.wer(d), q = anfrage({ url: d.url, art: ART[d.resourceType] ?? 'other', von: w.von, oben: w.oben, wie: d.method, tab: d.webContents?.id ?? -1 }); if (/^chrome-extension:/.test(w.von)) return null;
    for (const e of l) { const haupt = d.resourceType === 'mainFrame', x = entscheide(this.saetze(e, s), q, haupt ? 0 : this.frei(e, d, w.r)); if (haupt && d.webContents) { const k = `${e.nr}:${d.webContents.id}`; x?.tu === 'allowAllRequests' ? this.rahmen.set(k, x.p) : this.rahmen.delete(k); if (this.rahmen.size > 2000) this.rahmen.clear(); } if (!x) continue; if (x.tu === 'block') return { sperre: true, e }; if ((x.tu === 'redirect' || x.tu === 'upgradeScheme') && !raus) { const u = umleitung(x, d.url, `chrome-extension://${e.id}/`); if (u && u !== d.url) raus = { umleiten: u, e }; } } return raus;
  }
  kopf(s, d, welche, h) { if (!/^(https?|wss?):/.test(d.url)) return false; let neu = false, q, w; for (const e of this.aktive(s)) { const l = this.saetze(e, s); if (!l.some(x => x.koepfe)) continue; w ??= this.wer(d); q ??= anfrage({ url: d.url, art: ART[d.resourceType] ?? 'other', von: w.von, oben: w.oben, wie: d.method, tab: d.webContents?.id ?? -1 }); neu = koepfe(l, q, welche, h, d.resourceType === 'mainFrame' ? 0 : this.frei(e, d, w.r)) || neu; } return neu; }
}
