// Logos fuer Tabs, Kacheln und die Lesezeichenleiste, auch wenn die Seite hier noch nie offen war (etwa nach einem Import).
// Zuerst aus dem eigenen Speicher, sonst direkt von der Webseite selbst: ohne Cookies und ohne fremden Symboldienst.
import { hostVon } from '../kern/adresse.js'; import { leistenBaum } from '../kern/lesezeichen.js'; import { bildArt, iconLinks } from '../kern/logo.js';
const ZUGLEICH = 4, JE_LAUF = 60, MAX = 400_000, web = u => /^https?:/.test(u ?? '');

export function logosEin(L) {
  const S = L.speicher, versucht = new Set(); let laeuft = null;   // versucht: in dieser Sitzung nicht erreichbar
  const laedt = t => { const l = L.ansichten.lauf(t.id); return !!l?.view && !!l.laedt; };   // eine offene Seite meldet ihr Symbol meist selbst, also erst danach
  const fehlt = t => web(t.url) && (!t.icon || !/^data:/.test(t.icon) && !S.icon(t.icon)?.daten?.length);
  const hol = async (s, u) => { const r = await s.fetch(u, { credentials: 'omit', signal: AbortSignal.timeout(10_000) }); if (!r.ok) return null; const b = Buffer.from(await r.arrayBuffer()); return b.length && b.length <= 3e6 ? { b, url: web(r.url) && !new URL(r.url).pathname.startsWith('/netz/') ? r.url : u } : null; };
  const bild = async (s, u) => { const r = await hol(s, u).catch(() => null), art = r && r.b.length <= MAX && bildArt(r.b); return art ? { art, daten: r.b } : null; };
  async function vomNetz(s, url) {
    const o = new URL(url).origin, i = await bild(s, o + '/favicon.ico'); if (i) return i;
    const r = await hol(s, o + '/'); if (!r || hostVon(r.url) !== hostVon(url)) return null;   // fuehrt die Seite woandershin (Anmeldung), waere es das falsche Logo
    for (const u of iconLinks(r.b.toString('utf8'), r.url).slice(0, 3)) { const x = await bild(s, u); if (x) return x; } return null;
  }
  const lauf = async () => {
    const m = L.haupt.modell, offen = new Map(), merke = (url, profil) => { const h = hostVon(url); if (h && !S.logos.has(h) && !versucht.has(h) && !offen.has(h)) offen.set(h, { url, profil }); };
    for (const t of m.tabs()) if (fehlt(t) && !laedt(t)) merke(t.url, m.profilVon(t.id));
    if (L.einst.zeile) { const gehe = l => { for (const b of l) if (b.k) gehe(b.k); else if (web(b.url) && !b.icon) merke(b.url, 'standard'); }; gehe(leistenBaum(S.lesezeichen())); }
    const reihe = [...offen]; let netz = 0;
    await Promise.all(Array.from({ length: ZUGLEICH }, async () => { for (let x; !L.ende && (x = reihe.shift());) { const [h, { url, profil }] = x; try {
      const da = S.logoAusVerlauf(url); if (da) { S.logoSpeichern(h, da.art, da.daten); continue; }
      if (netz++ >= JE_LAUF) continue; const i = await vomNetz(L.sitzungen.hole(L.haupt, profil), url); if (L.ende) return; S.logoSpeichern(h, i?.art ?? '', i?.daten ?? Buffer.alloc(0));
    } catch { versucht.add(h); } } }));
    if (L.ende) return; let neu = offen.size > 0; for (const t of m.tabs()) if (fehlt(t) && !laedt(t)) { const n = S.logo(t.url); if (n && t.icon !== n) { m.tabAendern(t.id, { icon: n }); neu = true; } } if (neu) L.sende();
  };
  L.logosPflege = () => laeuft ??= lauf().catch(e => console.error('Logos:', e.message)).finally(() => { laeuft = null; });
}
