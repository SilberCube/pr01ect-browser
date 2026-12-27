// Hintergrund der eingebauten Erweiterung: Werbeblocker (gleiche Listen und gleicher Kern wie am Rechner) und Stil-Dienst
import { FiltersEngine, Request } from '@ghostery/adblocker'; import { parse } from 'tldts-experimental'; import { baue } from '@browser/kern/listen.js'; import { eigeneZustimmung } from '@browser/kern/zustimmung.js';
let maschine = null, politik = { an: true, ausnahmen: [], regeln: '' }, basis = null, port = null, uhr = 0; const oben = new Map(), stau = new Map(), db = new Promise((ok, nein) => { const r = indexedDB.open('filter', 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); });
const speicher = async (w, ...a) => { const d = await db; return new Promise((ok, nein) => { const r = d.transaction('d', w === 'get' ? 'readonly' : 'readwrite').objectStore('d')[w](...a); r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); }); };
const lade = b => { const m = FiltersEngine.deserialize(b), z = (politik.regeln ?? '').split('\n').map(x => x.trim()).filter(x => x && !x.startsWith('!')); if (z.length) m.updateFromDiff({ added: z }); maschine = m; basis = b; };
const bereit = (async () => { let b = null; try { b = await speicher('get', 'filter.bin'); if (b) lade(new Uint8Array(b)); } catch { b = null; } if (!b) lade(new Uint8Array(await (await fetch(browser.runtime.getURL('filter.bin'))).arrayBuffer())); })().catch(e => console.error('Filter', String(e)));
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } }, frei = u => !politik.an || politik.ausnahmen.includes(host(u));
// Als Text: Gecko verwirft auf dem Weg zur App gemischte und verschachtelte Listen
const sag = d => port?.postMessage({ j: JSON.stringify(d) });
const melde = (tab, url) => { if (!stau.has(tab)) stau.set(tab, []); const l = stau.get(tab); if (l.length < 300) l.push(url.slice(0, 300)); uhr ||= setTimeout(() => { uhr = 0; for (const [tab, l] of stau) sag({ gesperrt: { tab, l } }); stau.clear(); }, 250); };
browser.webRequest.onBeforeRequest.addListener(d => {
  if (d.type === 'main_frame') { oben.set(d.tabId, d.url); return; } if (!maschine || !politik.an) return; const top = d.frameAncestors?.at(-1)?.url ?? (d.type === 'sub_frame' ? d.documentUrl : null) ?? oben.get(d.tabId) ?? d.documentUrl ?? ''; if (frei(top) || !/^(https?|wss?):/.test(d.url)) return;
  const r = maschine.match(Request.fromRawDetails({ requestId: d.requestId, url: d.url, sourceUrl: d.documentUrl ?? d.originUrl ?? top, type: d.type })); if (r.redirect) { melde(d.tabId, d.url); return { redirectUrl: r.redirect.dataUrl }; } if (r.match) { melde(d.tabId, d.url); return { cancel: true }; }
}, { urls: ['<all_urls>'] }, ['blocking']);
browser.tabs.onRemoved.addListener(t => oben.delete(t));
browser.runtime.onMessage.addListener((m, s) => {
  if (m.wer) return Promise.resolve(s.tab?.id ?? null); const o = { frameId: s.frameId, matchAboutBlank: true, runAt: 'document_start' };
  if (m.css) return browser.tabs.insertCSS(s.tab.id, { ...o, code: m.css }); if (m.cssWeg) return browser.tabs.removeCSS(s.tab.id, { code: m.cssWeg, frameId: s.frameId });
  if (m.kosmetik) return bereit.then(async () => { const top = m.oben ? m.kosmetik : s.tab?.url ?? oben.get(s.tab?.id) ?? m.kosmetik; if (!maschine || frei(top)) return []; const p = parse(m.kosmetik); if (!p.hostname) return []; const k = maschine.getCosmeticsFilters({ url: m.kosmetik, hostname: p.hostname, domain: p.domain ?? '', getBaseRules: true, getInjectionRules: true, getExtendedRules: false, getRulesFromDOM: false, getRulesFromHostname: true }); if (k.active === false) return []; if (k.styles) browser.tabs.insertCSS(s.tab.id, { ...o, code: k.styles, cssOrigin: 'user' }).catch(() => {}); return eigeneZustimmung(k.scripts); });
});
const verbinde = () => { port = browser.runtime.connectNative('pr01ect'); port.onDisconnect.addListener(() => { port = null; setTimeout(verbinde, 1000); }); port.onMessage.addListener(async ({ j }) => { const d = JSON.parse(j);
  if (d.politik) { const neu = d.politik.regeln !== politik.regeln; politik = d.politik; await bereit; if (neu && basis) lade(basis); }
  if (d.erneuern) try { const { maschine: m } = await baue(FiltersEngine, u => fetch(u, { credentials: 'omit' })), b = m.serialize(); await speicher('put', b, 'filter.bin'); lade(b); sag({ filterZeit: Date.now() }); } catch (e) { sag({ filterFehler: String(e?.message ?? e) }); }
}); sag({ bereit: true }); }; verbinde();
