// Bereiche, angeheftete Tabs, Ordner und Kacheln als flache Liste fuer den Abgleich, und zurueck.
// Jeder Eintrag traegt eine Kennung, die auf allen Geraeten gleich ist (sid). Die eigenen ids bleiben, daran haengen offene Seiten und Anmeldungen.
import { farbeOk } from './modell.js'; import { weltOk } from './farbe.js';
export const sid = n => n.sid ?? n.id; const web = u => typeof u === 'string' && /^https?:\/\//.test(u), text = t => typeof t === 'string' && t.length < 5000;
const favOrt = (m, p) => p === 'standard' ? p : sid(m.z.bereiche.find(b => b.profil === p) ?? { id: p });
export function stand(m) {
  const s = new Map(), lauf = (liste, wo) => { let i = 0; const geh = l => { for (const k of l) { const n = m.knoten(k); if (!n) continue; if (n.art === 'split') geh(n.kinder); else if (n.art === 'ordner') { s.set('t ' + sid(n), { art: 'ordner', name: n.name, in: wo, ort: i++ }); lauf(n.kinder, 'o ' + sid(n)); } else if (web(n.heimat ?? n.url)) { if (n.titel) n.tt ??= n.titel; s.set('t ' + sid(n), { art: 'tab', url: n.heimat ?? n.url, name: n.name ?? null, titel: n.tt ?? '', in: wo, ort: i++, ...(wo[0] === 'f' && n.zeig && { zeig: n.zeig === 'alle' ? 'alle' : sid(m.bereich(n.zeig) ?? { id: n.zeig }) }) }); } } }; geh(liste); };
  m.z.bereiche.forEach((b, i) => { s.set('b ' + sid(b), { name: b.name, farbe: b.farbe, symbol: b.symbol, welt: b.welt ?? null, eigen: b.profil !== 'standard', ort: i }); lauf(b.fest, 'b ' + sid(b)); }); for (const p in m.z.favoriten) lauf(m.z.favoriten[p], 'f ' + favOrt(m, p)); return s;
}
// Erstes Zusammentreffen: Gleiches gilt als dasselbe, sonst staende danach alles doppelt da
export function gleiche(m, fern) {
  const B = [...fern].filter(([k]) => k[0] === 'b').sort((a, b) => a[1].ort - b[1].ort), T = [...fern].filter(([k]) => k[0] === 't'), frei = m.z.bereiche.filter(b => !fern.has('b ' + sid(b))), klein = t => String(t).trim().toLowerCase(), weg = new Set();
  for (const [k, v] of B) { if (m.z.bereiche.some(b => 'b ' + sid(b) === k)) continue; const b = frei.find(b => !weg.has(b) && klein(b.name) === klein(v.name) && (b.profil !== 'standard') === !!v.eigen); if (b) { b.sid = k.slice(2); weg.add(b); } }
  // Ein frischer Browser hat nur seinen leeren Anfangsbereich, der wird zum ersten der anderen
  const [b] = m.z.bereiche; if (m.z.bereiche.length === 1 && !weg.has(b) && frei.includes(b) && ['Zuhause', 'Home'].includes(b.name) && !b.fest.length && !Object.values(m.z.favoriten).some(l => l.length)) { const x = B.find(([, v]) => !!v.eigen === (b.profil !== 'standard')); if (x) b.sid = x[0].slice(2); }
  for (let n = 0, neu = true; neu && n < 12; n++) { neu = false; const hier = stand(m), mein = new Map([...hier].filter(([k]) => k[0] === 't' && !fern.has(k)).map(([k, v]) => [JSON.stringify([v.in, v.art, v.art === 'tab' ? v.url : klein(v.name)]), k.slice(2)])); for (const [k, v] of T) { if (hier.has(k)) continue; const s = JSON.stringify([v.in, v.art, v.art === 'tab' ? v.url : klein(v.name)]), da = mein.get(s); if (!da) continue; mein.delete(s); const x = Object.values(m.z.knoten).find(x => sid(x) === da); if (x) { x.sid = k.slice(2); neu = true; } } }
}
// Aenderungen anderer Geraete uebernehmen. lebt(id): Seite ist hier gerade offen. bereichWeg(id): Bereich samt offenen Seiten schliessen
export async function wende(m, setzen, loeschen, { lebt = () => false, bereichWeg = async id => m.bereichLoeschen(id) } = {}) {
  const B = k => m.z.bereiche.find(b => sid(b) === k), K = k => Object.values(m.z.knoten).find(n => sid(n) === k), ortVon = new Map(); let neu = false;
  for (const [k, v] of setzen) if (k[0] === 'b') { if (!text(v.name) || !farbeOk(v.farbe) || !text(v.symbol)) continue; const b = B(k.slice(2)) ?? Object.assign(m.bereichNeu({ getrennt: !!v.eigen }), { sid: k.slice(2) }); m.bereichAendern(b.id, { name: v.name, farbe: v.farbe, symbol: v.symbol, welt: weltOk(v.welt) ? v.welt : null }); neu = true; ortVon.set(b, v.ort); }
  if (ortVon.size) { const alt = new Map(m.z.bereiche.map((b, i) => [b, i])), o = b => ortVon.get(b) ?? alt.get(b); m.z.bereiche.sort((a, b) => o(a) - o(b) || (sid(a) < sid(b) ? -1 : 1)); }
  const ziel = v => { const [art, x] = [v.in?.[0], v.in?.slice(2)]; if (art === 'b') { const b = B(x); return b && { b, ort: 'fest', liste: b.fest }; } if (art === 'o') { const n = K(x), o = n?.art === 'ordner' && m.finde(n.id); return o && o.ort === 'fest' ? { b: o.bereich, ort: n.id, liste: n.kinder } : null; } if (art === 'f') { const b = x === 'standard' ? m.z.bereiche.find(b => b.profil === 'standard') : B(x); return b && { b, ort: 'favoriten', liste: m.favoriten(b.profil) }; } return null; };
  const listen = new Set(), orte = new Map(); let rest = [...setzen].filter(([k, v]) => k[0] === 't' && (v.art === 'ordner' ? text(v.name) : v.art === 'tab' && web(v.url)));
  // Ordner in Ordnern: so oft herum, bis nichts mehr dazukommt
  for (let n = -1; rest.length && rest.length !== n;) { n = rest.length; rest = rest.filter(([k, v]) => {
    const z = ziel(v); if (!z || v.art === 'ordner' && z.ort === 'favoriten') return true; const s = k.slice(2); let x = K(s); if (x && x.art !== v.art) return false;
    if (!x) { x = v.art === 'ordner' ? m.ordnerNeu(z.b.id, v.name) : m.tabNeu({ bereich: z.b.id, url: v.url, titel: v.titel ?? '', ort: z.ort === 'favoriten' ? 'favoriten' : 'fest' }); x.sid = s; if (v.titel) x.tt = v.titel; }
    const o = m.finde(x.id), hat = o.eltern?.art === 'split' ? m.finde(o.eltern.id).liste : o.liste; if (hat !== z.liste && !m.verschiebe(x.id, { bereich: z.b.id, ort: z.ort })) return true;
    if (v.art === 'ordner') m.ordnerAendern(x.id, { name: v.name }); else { if (x.heimat !== v.url) { if (!lebt(x.id)) x.url = v.url; x.heimat = v.url; } if (v.name) x.name = v.name; else delete x.name; if (v.titel) x.tt = v.titel; if (z.ort === 'favoriten') m.kachelZeig(x.id, v.zeig === 'alle' ? 'alle' : text(v.zeig) ? B(v.zeig)?.id : null); }
    orte.set(x.id, v.ort); listen.add(z.liste); neu = true; return false; }); }
  for (const l of listen) { let i = 0; const o = new Map(); for (const k of l) { const n = m.knoten(k), kinder = n.art === 'split' ? n.kinder : [k]; o.set(k, orte.get(kinder[0]) ?? i); i += kinder.length; } l.sort((a, b) => o.get(a) - o.get(b) || (sid(m.knoten(a)) < sid(m.knoten(b)) ? -1 : 1)); }
  // Geloeschtes: Was hier gerade offen ist, rutscht nach „Heute“, statt vor den Augen zu verschwinden
  for (const k of loeschen) if (k[0] === 't') { const n = K(k.slice(2)), o = n?.art === 'tab' && m.finde(n.id); if (!o || o.ort === 'heute') continue; if (lebt(n.id)) m.verschiebe(n.id, { bereich: (o.bereich ?? m.z.bereiche.find(b => b.profil === o.profil))?.id, ort: 'heute', index: 0 }); else { for (const b of m.z.bereiche) if (b.aktiv === n.id) b.aktiv = null; m.entferne(n.id); } neu = true; }
  for (const k of loeschen) if (k[0] === 't') { const n = K(k.slice(2)); if (n?.art === 'ordner' && m.finde(n.id)?.ort === 'fest') { m.ordnerAufloesen(n.id); neu = true; } }
  for (const k of loeschen) if (k[0] === 'b') { const b = B(k.slice(2)); if (b && await bereichWeg(b.id)) neu = true; }
  if (neu) m.geaendert(); return neu;
}
