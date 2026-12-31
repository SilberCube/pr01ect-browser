// Entscheidet je Anfrage: durchlassen, sperren, umleiten. Ohne Electron, damit testbar.
import { FiltersEngine, Request } from '@ghostery/adblocker'; import { parse } from 'tldts-experimental'; import { eigeneZustimmung } from './zustimmung.js';
const TYP = { mainFrame: 'main_frame', subFrame: 'sub_frame', stylesheet: 'stylesheet', script: 'script', image: 'image', font: 'font', object: 'object', xhr: 'xmlhttprequest', ping: 'ping', cspReport: 'csp_report', media: 'media', webSocket: 'websocket', other: 'other' };
const SPUREN = /^(utm_\w+|fbclid|gclid|gclsrc|dclid|msclkid|mc_eid|igshid|yclid|_hsenc|_hsmi|vero_id|wickedid|oly_enc_id|oly_anon_id|__s|twclid|ttclid|srsltid|gad_source|wbraid|gbraid)$/i;

export const hauptdomain = url => { const p = parse(url, { allowPrivateDomains: true }); return p.domain ?? p.hostname ?? ''; };
export const drittanbieter = (a, b) => !!a && !!b && hauptdomain(a) !== hauptdomain(b);
export const lokalerHost = h => /^(localhost|.*\.localhost|.*\.local|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\])$/i.test(h) || !h.includes('.');
export function ohneSpuren(url) {
  if (!url.includes('?')) return null; const u = new URL(url); let n = 0;
  for (const k of [...u.searchParams.keys()]) if (SPUREN.test(k)) n++; if (!n) return null;
  u.search = u.search.slice(1).split('&').filter(p => { let k = p.split('=')[0]; try { k = decodeURIComponent(k); } catch { /* unveraendert */ } return !SPUREN.test(k); }).join('&'); return u.href;
}
export class Schutz {
  constructor(bytes) { this.laden(bytes); }
  laden(bytes) { this.bytes = bytes; this.m = bytes ? FiltersEngine.deserialize(bytes) : FiltersEngine.empty(); if (this.regeln) this.eigene(this.regeln); }
  // Eigene Regeln des Nutzers (Schreibweise wie bei uBlock Origin) kommen obendrauf
  eigene(text = '') { if (this.dabei) { this.dabei = false; this.regeln = ''; this.laden(this.bytes); } this.regeln = text; const z = text.split('\n').map(x => x.trim()).filter(x => x && !x.startsWith('!')); if (z.length) { this.m.updateFromDiff({ added: z }); this.dabei = true; } }
  pruefe({ id = '0', url, quelle, typ }) {
    if (!/^(https?|wss?):/.test(url) || typ === 'mainFrame') return null;
    const r = this.m.match(Request.fromRawDetails({ requestId: String(id), url, sourceUrl: quelle, type: TYP[typ] ?? 'other' }));
    return r.redirect ? { umleiten: r.redirect.dataUrl } : r.match ? { sperren: true } : null;
  }
  kosmetik(url) {
    const p = parse(url); if (!p.hostname) return { css: '', skripte: [] };
    const k = this.m.getCosmeticsFilters({ url, hostname: p.hostname, domain: p.domain ?? '', getBaseRules: true, getInjectionRules: true, getExtendedRules: false, getRulesFromDOM: false, getRulesFromHostname: true });
    return k.active === false ? { css: '', skripte: [] } : { css: k.styles ?? '', skripte: eigeneZustimmung(k.scripts) };
  }
}
