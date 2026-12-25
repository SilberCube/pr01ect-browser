// Deutet Eingaben der Befehlsleiste: Adresse, Schlagwortsuche, Rechnung oder Websuche.
import { rechneEinheiten, werkstoff } from './einheiten.js';
export const SUCHMASCHINEN = {
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=%s' },
  google: { name: 'Google', url: 'https://www.google.com/search?q=%s' },
  startpage: { name: 'Startpage', url: 'https://www.startpage.com/sp/search?query=%s' },
  ecosia: { name: 'Ecosia', url: 'https://www.ecosia.org/search?q=%s' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=%s' },
};
export const SCHLAGWORTE = {
  w: ['Wikipedia', 'https://de.wikipedia.org/w/index.php?search=%s'], y: ['YouTube', 'https://www.youtube.com/results?search_query=%s'],
  gh: ['GitHub', 'https://github.com/search?q=%s'], m: ['Landkarten', 'https://www.openstreetmap.org/search?query=%s'],
  d: ['Übersetzen', 'https://www.deepl.com/translator#auto/de/%s'], b: ['Bilder', 'https://duckduckgo.com/?iax=images&ia=images&q=%s'],
  leo: ['Wörterbuch', 'https://dict.leo.org/englisch-deutsch/%s'], s: ['Fachartikel', 'https://scholar.google.com/scholar?q=%s'],
};
const fuelle = (vorlage, q) => vorlage.replace('%s', () => encodeURIComponent(q.trim()));
const HOST = /^(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+(?:\p{L}{2,}|xn--[a-z0-9-]+)\.?$/u;
const DATEI = /\.(?:txt|md|js|ts|py|json|pdf|docx?|xlsx?|png|jpe?g|csv|exe|zip|html?|css|java|cpp|step|stl)$/i;

export function alsUrl(text) {
  const t = text.trim(); if (!t || /\s/.test(t)) return null;
  if (/^(https?|file|pr01ect):\/\//i.test(t) || /^about:blank$/i.test(t)) { try { return new URL(t).href; } catch { return null; } }
  if (/^view-source:https?:\/\//i.test(t)) return t;
  const m = /^([^/?#:]+)(:\d{1,5})?([/?#].*)?$/.exec(t); if (!m) return /^\[[0-9a-f:]+\](:\d+)?(\/.*)?$/i.test(t) ? 'http://' + t : null;
  const [, host, port, rest] = m, ip = /^(\d{1,3})(\.\d{1,3}){3}$/.test(host) && host.split('.').every(x => +x < 256);
  if (/^localhost$/i.test(host) || /\.localhost$/i.test(host) || ip) return new URL('http://' + t).href;
  if (!HOST.test(host) || (DATEI.test(host) && !port && !rest && host.split('.').length === 2)) return null;
  try { return new URL('https://' + t).href; } catch { return null; }
}

// Manche Seiten gibt es nur mit www davor (uni-trier.de). Gibt die Adresse zum zweiten Versuch zurueck, oder null.
export function mitWww(url, code) {
  if (![-105, -137, -102, -118, -200].includes(code)) return null; let u; try { u = new URL(url); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || u.pathname !== '/' || u.search || u.username || !/^[^.]+\.[a-z][a-z0-9-]+$/i.test(u.hostname)) return null; u.hostname = 'www.' + u.hostname; return u.href;
}
export function deute(text, { suchmaschine = 'duckduckgo', schlagworte = {} } = {}) {
  const t = text.trim(); if (!t) return null;
  const url = alsUrl(t); if (url) return { art: 'adresse', url };
  if (Object.hasOwn(schlagworte, t.toLowerCase()) && !schlagworte[t.toLowerCase()][1].includes('%s')) return { art: 'adresse', url: schlagworte[t.toLowerCase()][1] };
  const [, k, rest] = /^@?(\S+)\s+(.+)$/s.exec(t) ?? [];
  if (k) { const w = k.toLowerCase(), s = [schlagworte, SCHLAGWORTE].find(l => Object.hasOwn(l, w) && (l[w][1].includes('%s')))?.[w]; if (s) return { art: 'schlagwort', name: s[0], url: fuelle(s[1], rest), begriff: rest }; }
  const g = rechneEinheiten(t), r = g?.text ?? rechne(t), m = werkstoff(t), s = SUCHMASCHINEN[suchmaschine] ?? { name: 'Suche', url: suchmaschine.includes('%s') ? suchmaschine : SUCHMASCHINEN.duckduckgo.url };
  return { art: 'suche', name: s.name, url: fuelle(s.url, t), begriff: t, ...(r !== null && { rechnung: r, ...(g?.auch && { rechnungAuch: g.auch }) }), ...(m && { werkstoff: m }) };
}

// Kleiner Taschenrechner. Eigener Parser, damit nie Code aus einer Eingabe laeuft.
export function rechne(text) {
  const t = text.replace(/^=/, '').replace(/,(?=\d)/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/\*\*/g, '^').replace(/\s+/g, '').toLowerCase();
  if (!/\d|pi/.test(t) || !/[-+*/^%(]/.test(t.replace(/^-/, ''))) return null;
  let i = 0; const F = { sqrt: Math.sqrt, wurzel: Math.sqrt, sin: x => Math.sin(x * Math.PI / 180), cos: x => Math.cos(x * Math.PI / 180), tan: x => Math.tan(x * Math.PI / 180), ln: Math.log, log: Math.log10, abs: Math.abs };
  const summe = () => { let a = produkt(); while (t[i] === '+' || t[i] === '-') a = t[i++] === '+' ? a + produkt() : a - produkt(); return a; };
  const produkt = () => { let a = vorzeichen(); while (t[i] === '*' || t[i] === '/') a = t[i++] === '*' ? a * vorzeichen() : a / vorzeichen(); return a; };
  const vorzeichen = () => { if (t[i] === '-') { i++; return -vorzeichen(); } if (t[i] === '+') { i++; return vorzeichen(); } return potenz(); };
  const potenz = () => { let a = atom(); while (t[i] === '%') { i++; a /= 100; } if (t[i] === '^') { i++; a **= vorzeichen(); } return a; };
  const atom = () => {
    if (t[i] === '(') { i++; const a = summe(); if (t[i++] !== ')') throw 0; return a; }
    const z = /^(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/.exec(t.slice(i)); if (z) { i += z[0].length; return +z[0]; }
    const w = /^[a-z]+/.exec(t.slice(i))?.[0]; if (!w) throw 0; i += w.length; if (w === 'pi') return Math.PI; if (Object.hasOwn(F, w) && t[i] === '(') return F[w](atom()); throw 0;
  };
  try { const a = summe(); if (i !== t.length || !Number.isFinite(a)) return null; return String(+a.toPrecision(12)).replace('.', ','); } catch { return null; }
}

export const hostVon = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
// Macht %C3%A4 lesbar, laesst aber alles Unsichtbare und Richtungswechsel kodiert (sonst liesse sich die Adresse faelschen)
export const lesbar = s => { try { s = decodeURI(s); } catch { /* bleibt kodiert */ } return s.replace(/[\u0000-\u0020\u007f-\u00a0\u00ad\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180e\u2000-\u200f\u2028-\u202f\u205f-\u206f\u2800\u3000\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\uffff]/g, c => { try { return encodeURIComponent(c); } catch { return ''; } }); };
export const kurz = url => { try { const u = new URL(url); return u.host.replace(/^www\./, '') + (u.pathname === '/' ? '' : lesbar(u.pathname)) + lesbar(u.search); } catch { return url; } };
