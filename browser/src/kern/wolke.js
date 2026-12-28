// WebDAV-Speicher: Adresse deuten und Dateiliste lesen
export const HIER = /^(localhost|127\.0\.0\.1|\[::1\])$/;
const klar = t => t.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&amp;/g, '&');
// Antwort auf PROPFIND: Name und Fassung (ETag) jeder Datei. Die Vorsilben (d:, D:, keine) waehlt jeder Server anders.
export function liesListe(xml) {
  const m = new Map(), feld = (t, n) => { const r = new RegExp(`<(?:[\\w-]+:)?${n}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?${n}>`, 'i').exec(t); return r ? klar(r[1].replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '').trim()) : ''; };
  for (const t of xml.split(/<(?:[\w-]+:)?response(?=[\s>])/i).slice(1)) { if (/<(?:[\w-]+:)?collection[\s/>]/i.test(t)) continue; let n; try { n = decodeURIComponent(feld(t, 'href').split('/').pop()); } catch { continue; } if (n) m.set(n, feld(t, 'getetag') || `${feld(t, 'getlastmodified')} ${feld(t, 'getcontentlength')}`); } return m;
}
// Welche Adressen kommen in Frage? Wer nur die Adresse seiner Nextcloud eintippt, soll nicht nach dem WebDAV-Pfad suchen muessen.
export function adressen(eingabe, nutzer) {
  let u; try { u = new URL(/^[a-z]+:\/\//i.test(eingabe.trim()) ? eingabe.trim() : 'https://' + eingabe.trim()); } catch { return 'adresse'; } if (u.protocol !== 'https:' && !(u.protocol === 'http:' && HIER.test(u.hostname))) return 'https';
  const a = u.origin + u.pathname.replace(/\/(index\.php.*|apps\/.*|login\/?)?$/, '').replace(/\/+$/, ''); return /dav/i.test(u.pathname) ? [a] : [`${a}/remote.php/dav/files/${encodeURIComponent(nutzer)}`, `${a}/remote.php/webdav`, a];
}
