// Warnliste fuer Betrug und Schadsoftware. Als sortierte 52-Bit-Pruefwerte: 250.000 Adressen brauchen so nur 2 MB.
export const GEFAHR_LISTEN = ['https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/tif.medium-onlydomains.txt', 'https://raw.githubusercontent.com/openphish/public_feed/refs/heads/main/feed.txt'];
// Dienste, bei denen jeder eigene Seiten anlegen kann: hier zaehlt nur die genaue Adresse, nie der ganze Dienst
const GETEILT = /(^|\.)(google|github|gitlab|microsoft|live|dropbox|weebly|wixsite|blogspot|netlify|vercel|pages|workers|firebaseapp|web|amazonaws|cloudfront|azurewebsites|windows|notion|canva|bit|t|tinyurl|discord|telegram|facebook|instagram|linkedin|youtube|twitter|x|cloudflare|squarespace|wordpress|sharepoint|office|icloud|apple|adobe|mediafire|mega|archive|ipfs|webflow|framer|glitch|replit|herokuapp|render|fly|godaddysites|square|shopify|myshopify)\.(com|net|org|io|app|dev|site|ly|co|me|gg|nz|link|page|goog|us|is|so)$/;
export function pruefwert(s) {                     // cyrb53
  let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return 4294967296 * (2097151 & b) + (a >>> 0);
}
const seite = url => { const u = new URL(url); return u.host.replace(/^www\./, '') + u.pathname.replace(/\/+$/, ''); };
export class Gefahr {
  constructor(bytes) { this.w = new Float64Array(0); if (bytes?.byteLength && bytes.byteLength % 8 === 0) this.w = new Float64Array(new Uint8Array(bytes).buffer); }
  static aus(texte) {
    const m = new Set(); for (const t of texte) for (const roh of t.split('\n')) {
      const z = roh.trim().toLowerCase(); if (!z || /^[#!\[]/.test(z)) continue;
      if (/^https?:\/\//.test(z)) { try { const u = new URL(roh.trim()), h = u.hostname.replace(/^www\./, ''); m.add(pruefwert('/' + seite(roh.trim()))); if (!GETEILT.test(h) && u.pathname === '/') m.add(pruefwert(h)); } catch { /* unlesbar */ } }
      else if (/^[a-z0-9.-]+\.[a-z0-9-]+$/.test(z) && !(GETEILT.test(z) && z.split('.').length === 2)) m.add(pruefwert(z.replace(/^www\./, '')));
    } const g = new Gefahr(); g.w = Float64Array.from(m).sort(); return g;
  }
  bytes() { return Buffer.from(this.w.buffer, this.w.byteOffset, this.w.byteLength); }
  hat(s) { const x = pruefwert(s); let a = 0, b = this.w.length - 1; while (a <= b) { const m = (a + b) >> 1, y = this.w[m]; if (y === x) return true; if (y < x) a = m + 1; else b = m - 1; } return false; }
  pruefe(url) { if (!this.w.length || !/^https?:/.test(url)) return false; let h; try { h = new URL(url).hostname.replace(/^www\./, ''); if (this.hat('/' + seite(url))) return true; } catch { return false; } const t = h.split('.'); for (let i = 0; i < t.length - 1; i++) if (this.hat(t.slice(i).join('.'))) return true; return false; }
}
// Neuere Version? Vergleicht 0.10.2 mit 0.9.1 als Zahlen
export const neuer = (a, b) => { const p = v => String(v).replace(/^v/, '').split('.').map(x => parseInt(x, 10) || 0), x = p(a), y = p(b); for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0); return false; };
