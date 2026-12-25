// In jeder Webseite, in der abgeschotteten Welt der Erweiterung. Verbindet die Seite mit dem Hauptteil und fuehrt dessen Auftraege aus.
import { zustand, sag, setzePort, empfang } from './electron.js'; import '@browser/preload/web.cjs'; import { bleibtImTab } from '@browser/kern/arcregel.js';
const oben = window === top, web = /^(https?|file):$/.test(location.protocol); let port = null;
if (web) {
  const an = () => {
    port = browser.runtime.connectNative('pr01ect'); port.onMessage.addListener(({ j }) => { const d = JSON.parse(j); if (d.js !== undefined) return lauf(d); if (d.css) return void browser.runtime.sendMessage({ css: d.css }).catch(() => {}); if (d.cssWeg) return void browser.runtime.sendMessage({ cssWeg: d.cssWeg }).catch(() => {}); if (d.politik) { zustand.politik = d.politik; return; } empfang(d); });
    const p = port; p.onDisconnect.addListener(() => { if (port === p) { setzePort(null); port = null; } }); port.postMessage({ j: JSON.stringify({ da: true, url: location.href, oben }) }); setzePort(port);
    if (oben) browser.runtime.sendMessage({ wer: true }).then(tab => sag({ tab }), () => {});
  };
  async function lauf({ js, nr }) { let r; try { const w = await (0, eval)(js); r = { jsNr: nr, wert: w === undefined ? null : JSON.parse(JSON.stringify(w)) }; } catch (e) { r = { jsNr: nr, fehler: String(e?.message ?? e) }; } sag(r); }
  // Beim Zurueckblaettern kommt die Seite samt diesem Skript aus dem Speicher, die alte Leitung ist dann tot
  addEventListener('pagehide', e => { if (e.persisted) { setzePort(null); try { port?.disconnect(); } catch { /* schon zu */ } port = null; } });
  an(); addEventListener('pageshow', e => { if (e.persisted) { an(); sag({ fertig: true }); if (oben) icons(); } });
  const icons = () => { const l = [...document.querySelectorAll('link[rel~=icon],link[rel=apple-touch-icon]')].map(x => x.href).filter(x => /^(https?|data):/.test(x)); if (/^http/.test(location.protocol)) l.push(location.origin + '/favicon.ico'); sag({ icons: l.slice(0, 6), url: location.href }); };
  const fertig = () => { sag({ fertig: true }); if (!oben) return; icons(); let u; new MutationObserver(l => { if (l.some(m => [...m.addedNodes, m.target].some(n => n.nodeName === 'LINK'))) { clearTimeout(u); u = setTimeout(icons, 400); } }).observe(document.head ?? document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] }); }; document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fertig, { once: true }) : fertig();
  // Links aus angehefteten Tabs auf fremde Seiten: als Karte zeigen
  zustand.link = (url, umschalt) => { const p = zustand.politik; if (!p?.peek || !p.fest || umschalt) return false; if (haupt(url) === p.domain || bleibtImTab(url)) return false; sag({ kanal: 'web:link', a: [url, true] }); return true; };
  const haupt = u => { const t = new URL(u).hostname.split('.'); for (let i = Math.max(0, t.length - 4); i < t.length - 1; i++) { const d = t.slice(i).join('.'); if (d === zustand.politik.domain) return d; } return null; };
  // Werbung ausblenden: Regeln kennt der Hintergrund
  if (/^http/.test(location.protocol)) browser.runtime.sendMessage({ kosmetik: location.href, oben }).then(l => { for (const t of l ?? []) { const s = document.createElement('script'); s.textContent = `try{${t}\n}catch{}`; (document.head ?? document.documentElement).append(s); s.remove(); } }, () => {});
}
