// Notizbuch: was auf einer Seite liegen darf und wie es aussieht. Laeuft im Hauptprozess und in der Seite, ohne Electron.
// Alle Masse sind Punkt (1/72 Zoll), wie in OneNote. Ein Strich ist [x, y, halbe Breite] in Hundertsteln, ab dem zweiten Punkt nur die Aenderung.
import { formelHtml, graphSvg } from './formel.js';
export const ARTEN = ['strich', 'form', 'text', 'bild', 'tabelle', 'datei', 'ton', 'band', 'graph'], FORMEN = { linie: 2, pfeil: 2, vieleck: 0, zug: 0, ellipse: 3, kurve: 4 }, PAPIER = ['kariert', 'liniert', 'punkte', 'leer', 'milli', 'cornell', 'noten', 'iso'];
const MAX = 1e6, zahl = v => Number.isFinite(v) && Math.abs(v) < MAX, r2 = v => Math.round(v * 100) / 100, FARBE = /^#[0-9a-f]{6}$/i, KENN = /^[\w-]{4,40}$/;
export const RAND = { x: 36, y: 86.4 };   // hier beginnt der Inhalt einer leeren Seite

export function packe(p) { const o = []; let a = 0, b = 0, c = 0; for (const [x, y, r] of p) { const X = Math.round(x * 100), Y = Math.round(y * 100), R = Math.round(r * 100); o.push(X - a, Y - b, R - c); a = X; b = Y; c = R; } return o; }
export function entpacke(o) { const p = []; let a = 0, b = 0, c = 0; for (let i = 0; i + 2 < o.length; i += 3) p.push([(a += o[i]) / 100, (b += o[i + 1]) / 100, (c += o[i + 2]) / 100]); return p; }
// Weniger Punkte bei gleichem Aussehen: Grenze in Punkt, zaehlt auch die Breite
export function duenn(p, e = .03) {
  if (p.length < 3) return p; const an = new Uint8Array(p.length), st = [[0, p.length - 1]]; an[0] = an[p.length - 1] = 1;
  while (st.length) { const [a, b] = st.pop(), A = p[a], B = p[b], dx = B[0] - A[0], dy = B[1] - A[1], dr = B[2] - A[2], l = dx * dx + dy * dy; let m = e, k = -1; for (let i = a + 1; i < b; i++) { const P = p[i], t = l ? Math.max(0, Math.min(1, ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / l)) : 0, q = Math.hypot(P[0] - A[0] - t * dx, P[1] - A[1] - t * dy, P[2] - A[2] - t * dr); if (q > m) { m = q; k = i; } } if (k > 0) { an[k] = 1; st.push([a, k], [k, b]); } }
  return p.filter((_, i) => an[i]);
}
export const halbeBreite = (b, druck) => b / 2 * (druck * 1.5 + .25);   // wie Windows Ink
// Zittern der Hand und Rauschen des Stifts herausnehmen: gewichtetes Mittel entlang der Bahn, s in Punkt. Anfang und Ende bleiben, der Druck wird staerker geglaettet als der Ort.
export function glatt(p, s) {
  const n = p.length; if (n < 3) return p; const w = [0]; for (let i = 1; i < n; i++) w.push(w[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const L = w[n - 1];
  const mittel = (i, s, von, bis) => { const g = Math.min(3 * s, w[i], L - w[i]), o = [0, 0, 0]; let m = 0; const nimm = k => { const d = (w[k] - w[i]) / s, q = Math.exp(-d * d / 2) * ((w[Math.min(n - 1, k + 1)] - w[Math.max(0, k - 1)]) / 2 + 1e-6); m += q; for (let j = von; j < bis; j++) o[j] += p[k][j] * q; }; nimm(i); for (let k = i - 1; k >= 0 && w[i] - w[k] <= g; k--) nimm(k); for (let k = i + 1; k < n && w[k] - w[i] <= g; k++) nimm(k); return o.slice(von, bis).map(v => v / m); };
  return p.map((q, i) => [...(i && i < n - 1 ? mittel(i, s, 0, 2) : q.slice(0, 2)), ...mittel(i, s * 4, 2, 3)]);
}
// Der Rand eines Strichs als Liste von Vielecken: eine Seite hin, die andere zurueck, Enden rund. Wo sich der Rand in einer engen Kehre
// ueberschlagen wuerde, faengt ein neues Vieleck an. So laufen alle gleich herum, und nirgends heben sich zwei Lagen zu einem Loch auf.
export function umriss(p) {
  p = p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > .004); const n = p.length, H = Math.PI / 2; if (!n) return [];
  const bogen = (o, [x, y, r], von, bis) => { r = Math.max(r, .05); const k = Math.max(2, Math.ceil((bis - von) / (2 * Math.acos(1 - Math.min(.5, .015 / r))))); for (let i = 0; i <= k; i++) { const w = von + (bis - von) * i / k; o.push(x + Math.cos(w) * r, y + Math.sin(w) * r); } };
  if (n === 1) { const o = []; bogen(o, p[0], 0, Math.PI * 2); return [o]; }
  const w = [], l = []; for (let i = 1; i < n; i++) { const x = p[i][0] - p[i - 1][0], y = p[i][1] - p[i - 1][1]; w.push(Math.atan2(y, x)); l.push(Math.hypot(x, y)); }
  const teile = []; let von = 0, mitte = [];   // mitte: Richtung an jeder weichen Stelle
  const fertig = bis => { const o = []; bogen(o, p[von], w[von] + H, w[von] + 3 * H); mitte.forEach((m, k) => { const [x, y, r] = p[von + 1 + k]; o.push(x + Math.cos(m - H) * r, y + Math.sin(m - H) * r); }); bogen(o, p[bis], w[bis - 1] - H, w[bis - 1] + H); for (let k = mitte.length - 1; k >= 0; k--) { const m = mitte[k], [x, y, r] = p[von + 1 + k]; o.push(x + Math.cos(m + H) * r, y + Math.sin(m + H) * r); } teile.push(o); von = bis; mitte = []; };
  for (let i = 1; i < n - 1; i++) { let d = w[i] - w[i - 1]; if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) < .35 && p[i][2] * Math.tan(Math.abs(d) / 2) < .45 * Math.min(l[i - 1], l[i])) mitte.push(w[i - 1] + d / 2); else fertig(i); } fertig(n - 1); return teile;
}
// Zwischenpunkte entlang einer weichen Kurve, damit ein Strich auch stark vergroessert keine Ecken zeigt. Echte Ecken bleiben, gerade Stuecke auch.
export function fein(p) {
  p = p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > .02); const n = p.length; if (n < 3) return p; const ri = []; for (let i = 1; i < n; i++) ri.push(Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]));
  const knick = i => { let d = i > 0 && i < n - 1 ? ri[i] - ri[i - 1] : 0; if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI; return d; }, k = p.map((_, i) => knick(i)), ecke = d => Math.abs(d) > 1.25, o = [p[0]];
  for (let i = 0; i < n - 1; i++) { const a = p[i], b = p[i + 1], ka = ecke(k[i]) ? 0 : k[i], kb = ecke(k[i + 1]) ? 0 : k[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.min(12, Math.ceil(Math.max(Math.abs(ka), Math.abs(kb)) / .07), Math.ceil(l / .08)); if (m > 1) { const wa = ri[i] - ka / 2, wb = ri[i] + kb / 2; for (let j = 1; j < m; j++) { const t = j / m, s = 1 - t, h0 = (1 + 2 * t) * s * s, h1 = t * s * s * l, h2 = t * t * (3 - 2 * t), h3 = -t * t * s * l; o.push([a[0] * h0 + Math.cos(wa) * h1 + b[0] * h2 + Math.cos(wb) * h3, a[1] * h0 + Math.sin(wa) * h1 + b[1] * h2 + Math.sin(wb) * h3, a[2] * s + b[2] * t]); } } o.push(b); }
  return o;
}
// Vielecke als SVG-Pfad, Aenderungen statt Orten: haelt PDF-Vorlagen klein
export const alsPfad = t => t.map(o => { let a = Math.round(o[0] * 100), b = Math.round(o[1] * 100), s = `M${a / 100} ${b / 100}l`; for (let i = 2; i < o.length; i += 2) { const x = Math.round(o[i] * 100), y = Math.round(o[i + 1] * 100); if (x === a && y === b) continue; s += `${(x - a) / 100} ${(y - b) / 100} `; a = x; b = y; } return s + 'z'; }).join('');

// --- Formen
export const pfeilspitze = d => { const [[ax, ay], [bx, by]] = d.p, w = Math.atan2(by - ay, bx - ax), l = Math.min(Math.hypot(bx - ax, by - ay) * .45, 6 + d.b * 3), s = q => [bx - Math.cos(w + q) * l, by - Math.sin(w + q) * l]; return [s(.5), [bx, by], s(-.5)]; };
export const strichPfad = p => `M${p.map(q => `${r2(q[0])} ${r2(q[1])}`).join('L')}`, muster = d => d.st === 2 ? [.01, d.b * 2.2] : [d.b * 3.5, d.b * 2.8];   // gestrichelt und gepunktet
const z = l => l.map(q => q.map(r2).join(' ')).join('L');
export function formPfad(d) {
  const p = d.p; if (d.k === 'linie' || d.k === 'zug') return 'M' + z(p); if (d.k === 'vieleck') return 'M' + z(p) + 'Z'; if (d.k === 'pfeil') return 'M' + z(p) + 'M' + z(pfeilspitze(d)); if (d.k === 'kurve') return `M${z([p[0]])}C${p.slice(1).map(q => q.map(r2).join(' ')).join(' ')}`;
  const [m, a, b] = p, ra = Math.hypot(a[0] - m[0], a[1] - m[1]), rb = Math.hypot(b[0] - m[0], b[1] - m[1]), w = r2(Math.atan2(a[1] - m[1], a[0] - m[0]) * 180 / Math.PI), g = [2 * m[0] - a[0], 2 * m[1] - a[1]], bogen = q => `A${r2(ra)} ${r2(rb)} ${w} 0 1 ${q.map(r2).join(' ')}`; return `M${a.map(r2).join(' ')}${bogen(g)}${bogen(a)}Z`;
}
export function formLinien(d, teile = 48) {
  const p = d.p; if (d.k === 'linie' || d.k === 'zug') return [p]; if (d.k === 'vieleck') return [[...p, p[0]]]; if (d.k === 'pfeil') return [p, pfeilspitze(d)];
  if (d.k === 'kurve') return [Array.from({ length: 33 }, (_, i) => { const t = i / 32, s = 1 - t; return [0, 1].map(k => s * s * s * p[0][k] + 3 * s * s * t * p[1][k] + 3 * s * t * t * p[2][k] + t * t * t * p[3][k]); })];
  const [m, a, b] = p; return [Array.from({ length: teile + 1 }, (_, i) => { const w = i / teile * 2 * Math.PI, c = Math.cos(w), s = Math.sin(w); return [0, 1].map(k => m[k] + (a[k] - m[k]) * c + (b[k] - m[k]) * s); })];
}

// --- Ort und Treffer
const mitteVon = d => [d.x + d.w / 2, d.y + d.h / 2], dreh = (x, y, w, ox, oy) => { const c = Math.cos(w * Math.PI / 180), s = Math.sin(w * Math.PI / 180); return [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c]; }, ecken = d => { const l = [[d.x, d.y], [d.x + d.w, d.y], [d.x, d.y + d.h], [d.x + d.w, d.y + d.h]]; return d.dr ? l.map(q => dreh(...q, d.dr, ...mitteVon(d))) : l; };
const huelle = (p, r = 0) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y, q = r] of p) { if (x - q < a) a = x - q; if (y - q < b) b = y - q; if (x + q > c) c = x + q; if (y + q > d) d = y + q; } return [a, b, c, d]; };
export const kasten = d => d.art === 'strich' ? huelle(entpacke(d.p)) : d.art === 'form' ? huelle(formLinien(d).flat().map(q => [q[0], q[1]]), d.b / 2) : d.dr ? huelle(ecken(d)) : [d.x, d.y, d.x + d.w, d.y + d.h];
export const vereint = l => l.reduce((a, b) => a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b, null), beruehrt = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
export const abstand = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0; return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
export const schneiden = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) > 0 !== s(a, b, d) > 0 && s(c, d, a) > 0 !== s(c, d, b) > 0; };
export const istTinte = d => d.art === 'strich' || d.art === 'form';
export function trifft(d, x, y, r) {
  if (d.art === 'form' && d.v && d.k !== 'linie' && imVieleck(x, y, formLinien(d)[0])) return true;
  if (!istTinte(d)) { if (d.dr) [x, y] = dreh(x, y, -d.dr, ...mitteVon(d)); return x >= d.x - r && x <= d.x + d.w + r && y >= d.y - r && y <= d.y + d.h + r; }
  for (const l of d.art === 'strich' ? [entpacke(d.p)] : formLinien(d)) { if (l.length === 1 && Math.hypot(x - l[0][0], y - l[0][1]) <= r + (l[0][2] ?? 0)) return true; for (let i = 1; i < l.length; i++) if (abstand(x, y, l[i - 1], l[i]) <= r + (l[i][2] ?? d.b / 2)) return true; } return false;
}
export const imVieleck = (x, y, v) => { let i = false; for (let a = 0, b = v.length - 1; a < v.length; b = a++) if (v[a][1] > y !== v[b][1] > y && x < (v[b][0] - v[a][0]) * (y - v[a][1]) / (v[b][1] - v[a][1]) + v[a][0]) i = !i; return i; };
// Eingekreist: der groessere Teil eines Strichs, bei Bild und Text alle Ecken
export function umkreist(d, v) { const p = d.art === 'strich' ? entpacke(d.p) : d.art === 'form' ? formLinien(d)[0] : ecken(d), n = p.filter(q => imVieleck(q[0], q[1], v)).length; return !istTinte(d) ? n === 4 : n > p.length * .6; }
// Vom Lasso beruehrt: bei Tinte jede Stelle, bei Bild und Text alle Ecken
export function imLasso(d, v) {
  if (!istTinte(d)) return umkreist(d, v); if (d.art === 'form' && d.v && trifft(d, ...v[0], 0)) return true; const n = v.length;
  return (d.art === 'strich' ? [entpacke(d.p)] : formLinien(d)).some(l => l.some((q, i) => { if (imVieleck(q[0], q[1], v)) return true; const r = q[2] ?? d.b / 2; for (let k = 0; k < n; k++) { const a = v[k], b = v[(k + 1) % n]; if (abstand(q[0], q[1], a, b) <= r || i && schneiden(l[i - 1], q, a, b)) return true; } return false; }));
}
// Was das Lasso waehlt: alles, was es umschliesst; nur Gestreiftes bleibt dann liegen. Umschliesst es nichts, etwa beim kleinen Kreis am Ende eines
// langen Strichs, zaehlt die Beruehrung, und zwar der Strich, der am weitesten hineinragt, nicht sein gestreifter Nachbar.
export function lasso(l, v) {
  const ganz = l.filter(d => umkreist(d, v)); if (ganz.length) return ganz; const da = l.filter(d => imLasso(d, v)); if (da.length < 2) return da;
  const k = vereint(v.map(q => [q[0], q[1], q[0], q[1]])), s = Math.max(.2, Math.hypot(k[2] - k[0], k[3] - k[1]) / 80), innen = d => { let m = 0; for (const p of d.art === 'strich' ? [entpacke(d.p)] : formLinien(d)) for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], w = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.min(2000, Math.ceil(w / s)); for (let j = 0; j < n; j++) { const t = (j + .5) / n; if (imVieleck(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, v)) m += w / n; } } return m; };
  const t = da.map(innen), m = Math.max(...t); return da.filter((_, i) => t[i] >= m / 2);
}
// Verschieben und gleichmaessig vergroessern um den Punkt (ox, oy)
export function bewege(d, dx, dy, s = 1, ox = 0, oy = 0) {
  const X = x => (x - ox) * s + ox + dx, Y = y => (y - oy) * s + oy + dy; if (d.art === 'strich') { if (s === 1) { const p = d.p.slice(); p[0] += Math.round(dx * 100); p[1] += Math.round(dy * 100); return { ...d, p }; } return { ...d, b: r2(d.b * s), p: packe(entpacke(d.p).map(([x, y, r]) => [X(x), Y(y), r * s])) }; }
  if (d.art === 'form') return { ...d, b: r2(d.b * s), p: d.p.map(([x, y]) => [r2(X(x)), r2(Y(y))]) }; return { ...d, x: r2(X(d.x)), y: r2(Y(d.y)), w: r2(d.w * s), h: r2(d.h * s), ...(d.g && s !== 1 && { g: r2(Math.max(4, d.g * s)) }), ...(d.sp && s !== 1 && { sp: d.sp.map(b => r2(b * s)) }) };
}
export function drehe(d, w, ox, oy) {
  if (d.art === 'strich') return { ...d, p: packe(entpacke(d.p).map(([x, y, r]) => [...dreh(x, y, w, ox, oy), r])) }; if (d.art === 'form') return { ...d, p: d.p.map(q => dreh(...q, w, ox, oy).map(r2)) };
  const [x, y] = dreh(...mitteVon(d), w, ox, oy), n = r2((((d.dr ?? 0) + w) % 360 + 360) % 360), { dr, ...o } = d; return { ...o, x: r2(x - d.w / 2), y: r2(y - d.h / 2), ...(n && { dr: n }) };
}
// Spiegeln an der senkrechten (q = 0) oder waagerechten (q = 1) Mitte; Text bleibt lesbar
export function spiegle(d, q, m) { const um = p => p.map((v, i) => i === q ? 2 * m - v : v); if (d.art === 'strich') return { ...d, p: packe(entpacke(d.p).map(um)) }; if (d.art === 'form') return { ...d, p: d.p.map(p => um(p).map(r2)) }; const c = um(mitteVon(d)), o = { ...d, x: r2(c[0] - d.w / 2), y: r2(c[1] - d.h / 2) }; if (d.art === 'bild') { o.fl = (d.fl ?? 0) ^ (q ? 2 : 1); if (!o.fl) delete o.fl; if (d.dr) o.dr = r2(360 - d.dr); } return o; }
// Radierer, der nur wegnimmt, worueber er faehrt. Liefert die Reste oder null, wenn nichts getroffen ist
export function radiere(d, bahn, r) {
  // Aus einer Form werden freie Striche. Bei einer geschlossenen gehoeren Anfang und Ende zusammen
  if (d.art === 'form') { const teile = []; let traf = false; for (const l of formLinien(d, 192)) { const s = { art: 'strich', f: d.f, b: d.b, ...(d.m && { m: 1 }), ...(d.st && { st: d.st }), ...(d.a && { a: d.a }), ...(d.tz && { tz: d.tz }), p: packe(l.map(q => [q[0], q[1], d.b / 2])) }, n = radiere(s, bahn, r); traf ||= !!n; const a = entpacke(s.p), zu = n?.length > 1 && Math.hypot(a[0][0] - a.at(-1)[0], a[0][1] - a.at(-1)[1]) < .1; if (zu) { const e = entpacke(n[0].p), z = entpacke(n.at(-1).p); if (Math.hypot(e[0][0] - a[0][0], e[0][1] - a[0][1]) < .1 && Math.hypot(z.at(-1)[0] - a[0][0], z.at(-1)[1] - a[0][1]) < .1) { n.pop(); n[0] = { ...n[0], p: packe([...z, ...e.slice(1)]) }; } } teile.push(...(n ?? [s])); } return traf ? teile : d.v && trifftBahn(d, bahn, r) ? [] : null; }
  const fein = [], p = entpacke(d.p); for (let i = 0; i < p.length; i++) { if (i) { const a = p[i - 1], b = p[i], n = Math.min(400, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(.4, r / 4))); for (let k = 1; k < n; k++) fein.push([0, 1, 2].map(j => a[j] + (b[j] - a[j]) * k / n)); } fein.push(p[i]); }
  const weg = q => bahn.length === 1 ? Math.hypot(q[0] - bahn[0][0], q[1] - bahn[0][1]) < r : bahn.some((b, i) => i && abstand(q[0], q[1], bahn[i - 1], b) < r), teile = []; let t = null, getroffen = false; for (const q of fein) if (weg(q)) { getroffen = true; t = null; } else { if (!t) teile.push(t = []); t.push(q); }
  return getroffen ? teile.filter(t => t.length > 1).map(t => ({ art: 'strich', f: d.f, b: d.b, ...(d.m && { m: 1 }), ...(d.st && { st: d.st }), ...(d.a && { a: d.a }), ...(d.tz && { tz: d.tz }), p: packe(duenn(t)) })) : null;
}
export const trifftBahn = (d, bahn, r) => bahn.some(([x, y], i) => { if (!i) return trifft(d, x, y, r); const [a, b] = bahn[i - 1], n = Math.min(60, Math.ceil(Math.hypot(x - a, y - b) / Math.max(1, r))); for (let k = 1; k <= n; k++) if (trifft(d, a + (x - a) * k / n, b + (y - b) * k / n, r)) return true; return false; });

// --- Pruefung vor dem Speichern. Text besteht aus Stuecken [Text, Zeichen aus "biusx", Farbe]; so kommt kein HTML in die Datenbank.
const HTTP = /^(https?:\/\/|mailto:|pr01ect:\/\/notizen\/)/i, SCHRIFT = /^[\w äöüÄÖÜß-]{1,60}$/, form = f => FARBE.test(f ?? '') ? f.toLowerCase() : '';
// Viertes Feld eines Stuecks: u Verweis, h Textmarker, g Groesse, s Schrift, m Formel (der Text ist dann ihre Schreibweise)
export const stuecke = l => (Array.isArray(l) ? l : []).filter(s => Array.isArray(s) && typeof s[0] === 'string' && s[0]).slice(0, 5000).map(s => { const a = [...new Set(String(s[1] ?? '').replace(/[^biusht]/g, ''))].join(''), f = form(s[2]), x = s[3] ?? {}, o = {}; if (HTTP.test(x.u ?? '')) o.u = x.u.slice(0, 2000); if (form(x.h)) o.h = form(x.h); if (x.g >= 4 && x.g <= 200) o.g = r2(+x.g); if (SCHRIFT.test(x.s ?? '')) o.s = x.s; if (x.m) o.m = 1; const t = o.m ? s[0].replaceAll('\n', ' ') : s[0]; return Object.keys(o).length ? [t, a, f, o] : f ? [t, a, f] : a ? [t, a] : [t]; });
// Ein Eintrag je Zeile: k Liste (u Punkte, n Zahlen, a Buchstaben), e Einzug, h Ueberschrift, z Zitat/Code, a Ausrichtung, t Kategorien ("⭐ Wichtig"), x erledigt, zu eingeklappt
export const absatz = a => { const o = {}; if (!a || typeof a !== 'object') return o; if (['u', 'n', 'a'].includes(a.k)) o.k = a.k; if (a.e > 0) o.e = Math.min(9, Math.round(a.e)); if (a.h >= 1 && a.h <= 4) o.h = Math.round(a.h); if (['zitat', 'code'].includes(a.z)) o.z = a.z; if (['m', 'r'].includes(a.a)) o.a = a.a; const t = kategorien(a.t); if (t.length) o.t = t; if (a.x) o.x = 1; if (a.zu) o.zu = 1; return o; };
export const kategorien = t => [...new Set((Array.isArray(t) ? t : []).filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, 60)))].slice(0, 9);
const texte = (o, d) => { o.l = stuecke(d.l); const ab = (Array.isArray(d.ab) ? d.ab : []).slice(0, o.l.reduce((n, s) => n + s[0].split('\n').length - 1, 1)).map(absatz); while (ab.length && !Object.keys(ab.at(-1)).length) ab.pop(); if (ab.length) o.ab = ab; return o; }, reiner = d => d.l.map(s => s[0]).join('') + (d.ab ?? []).flatMap(a => a.t ?? []).map(t => ' ' + t).join('');
export const nurText = d => [d.art === 'text' ? reiner(d) : d.art === 'bild' ? [...(d.o ?? []).map(w => w[0]), d.at ?? ''].join(' ') : d.art === 'tabelle' ? d.zl.map(z => z.map(reiner).join(' ')).join('\n') : d.art === 'datei' || d.art === 'ton' ? d.n : d.art === 'graph' ? d.t.join(' ') : '', ...(d.kat ?? [])].filter(Boolean).join(' ');
export function pruefe(d) {
  if (!d || !ARTEN.includes(d.art) || !KENN.test(d.id ?? '') || !zahl(d.z)) return null; const o = { id: d.id, art: d.art, z: d.z }, kat = kategorien(d.kat); if (kat.length) o.kat = kat; if (d.ok) o.ok = 1; if (Array.isArray(d.tz) && KENN.test(d.tz[0] ?? '') && d.tz[1] >= 0) o.tz = [d.tz[0], Math.round(d.tz[1])];
  if (d.art === 'strich' || d.art === 'form') { if (!FARBE.test(d.f ?? '') || !(d.b > 0 && d.b < 500)) return null; o.f = d.f.toLowerCase(); o.b = r2(d.b); if (d.m) o.m = 1; if (d.st === 1 || d.st === 2) o.st = d.st; if (d.a > 0 && d.a < 1) o.a = r2(d.a); if (d.art === 'form' && form(d.v)) { o.v = form(d.v); if (d.va > 0 && d.va < 1) o.va = r2(d.va); } if (d.fest) o.fest = 1; }
  if (d.art === 'strich') { if (!Array.isArray(d.p) || !d.p.length || d.p.length % 3 || d.p.length > 300_000 || !d.p.every(v => Number.isInteger(v) && Math.abs(v) < MAX * 100)) return null; o.p = d.p; return o; }
  if (d.art === 'form') { const n = Object.hasOwn(FORMEN, d.k ?? '') ? FORMEN[d.k] : -1; if (n < 0 || !Array.isArray(d.p) || (n ? d.p.length !== n : d.p.length < 2 || d.p.length > 64) || !d.p.every(q => Array.isArray(q) && q.length === 2 && q.every(zahl))) return null; o.k = d.k; o.p = d.p.map(q => q.map(r2)); return o; }
  if (![d.x, d.y, d.w, d.h].every(zahl) || d.w <= 0 || d.h <= 0) return null; Object.assign(o, { x: r2(d.x), y: r2(d.y), w: r2(d.w), h: r2(d.h) }); if (d.fest) o.fest = 1; if (d.vorn) o.vorn = 1; if (zahl(d.dr) && d.dr % 360) o.dr = r2((d.dr % 360 + 360) % 360);
  if (d.art === 'bild') { if (!KENN.test(d.d ?? '')) return null; o.d = d.d; if (d.fl > 0 && d.fl < 4) o.fl = Math.round(d.fl); if (Array.isArray(d.zu) && d.zu.length === 4 && d.zu.every(v => v >= 0 && v < 1) && d.zu[0] + d.zu[2] < .98 && d.zu[1] + d.zu[3] < .98) o.zu = d.zu.map(v => Math.round(v * 1e4) / 1e4); if (typeof d.at === 'string' && d.at) o.at = d.at.slice(0, 500); if (Array.isArray(d.o)) o.o = d.o.slice(0, 20_000).filter(w => Array.isArray(w) && typeof w[0] === 'string' && w.length === 5 && w.slice(1).every(zahl)).map(w => [w[0].slice(0, 200), ...w.slice(1).map(v => Math.round(v * 1e4) / 1e4)]); if (/^https?:\/\//.test(d.u ?? '')) o.u = d.u.slice(0, 2000); return o; }
  if (d.art === 'datei' || d.art === 'ton') { if (!KENN.test(d.d ?? '') || typeof d.n !== 'string') return null; o.d = d.d; o.n = d.n.slice(0, 200); if (zahl(d.gr)) o.gr = d.gr; if (d.art === 'ton') { o.da = zahl(d.da) ? Math.max(0, Math.round(d.da)) : 0; if (d.bild) o.bild = 1; } return o; }
  if (d.art === 'band') { o.f = form(d.f) || '#ffd76b'; if (d.auf) o.auf = 1; return o; }
  if (d.art === 'graph') { if (!Array.isArray(d.t) || !Array.isArray(d.b) || d.b.length !== 4 || !d.b.every(zahl) || !(d.b[1] - d.b[0] > 1e-6) || !(d.b[3] - d.b[2] > 1e-6)) return null; o.t = d.t.filter(t => typeof t === 'string' && t.trim()).slice(0, 8).map(t => t.slice(0, 500)); o.b = d.b; return o; }
  if (d.art === 'tabelle') { if (!Array.isArray(d.sp) || !d.sp.length || d.sp.length > 60 || !d.sp.every(b => b >= 8 && b < 5000) || !Array.isArray(d.zl) || !d.zl.length || d.zl.length > 1000 || !d.zl.every(z => Array.isArray(z) && z.length === d.sp.length)) return null; o.sp = d.sp.map(r2); o.w = r2(o.sp.reduce((a, b) => a + b, 0)); o.zl = d.zl.map(z => z.map(c => { const q = texte({}, c ?? {}); if (form(c?.f)) q.f = form(c.f); return q; })); if (d.kopf) o.kopf = 1; if (d.ohne) o.ohne = 1; } else texte(o, d);
  o.g = zahl(d.g) && d.g >= 4 && d.g <= 200 ? r2(d.g) : 11; o.f = FARBE.test(d.f ?? '') ? d.f.toLowerCase() : '#241a33'; if (SCHRIFT.test(d.s ?? '')) o.s = d.s; return o;
}

// --- Darstellung: dieselbe fuer Bildschirm, PDF und Webseite. Alles Fremde ist maskiert.
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const TEXTSTIL = `.ab{min-height:1.2207em;position:relative}.ab[data-v]{padding-left:var(--w)}.ab[data-v]:before{content:attr(data-v);display:inline-block;width:var(--w);margin-left:calc(-1*var(--w));white-space:pre;user-select:none}.ab.h1{font-size:1.45em;color:#1e4e79}.ab.h2{font-size:1.27em;color:#2e75b5}.ab.h3{font-size:1.09em;color:#5b9bd5}.ab.h4{font-size:1.09em;color:#5b9bd5;font-style:italic}.ab.zitat{font-style:italic;color:#595959;border-left:3px solid #c9c3d6;padding-left:8px}.ab.code{font-family:Consolas,'Cascadia Mono',monospace;background:#f3f1f8;padding:0 6px}.ab.x{color:#7a7486;text-decoration:line-through}.ab.weg{display:none}.ma math{font-family:'Cambria Math','STIX Two Math',math;font-size:1.08em}.tb{border-collapse:collapse;table-layout:fixed}.tb td{border:.75px solid #a3a3a3;padding:2px 5px;vertical-align:top;overflow-wrap:anywhere}.tb.ohne td{border-color:transparent}.tb.kopf tr:first-child td{font-weight:700;background:#efeaf8}.dt{display:flex;align-items:center;gap:7px;height:100%;padding:0 9px;border:1px solid #cfc8de;border-radius:7px;background:#faf9fd;font:11px/1.2 Calibri,Carlito,sans-serif;color:#170a2b;overflow:hidden}.dt b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}.dt small{color:#6b6474;font-size:9px;flex:none}.dt span{font-size:17px}.kt{position:absolute;right:100%;top:-2px;margin-right:3px;font:13px/1.2 'Segoe UI Symbol',sans-serif;white-space:nowrap}`;
const ROEM = n => { let o = ''; for (const [w, z] of [[10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]) while (n >= w) { o += z; n -= w; } return o; }, BUCH = n => { let o = ''; while (n > 0) { o = String.fromCharCode(97 + (n - 1) % 26) + o; n = Math.floor((n - 1) / 26); } return o; };
// Zeichen vor jeder Zeile und was eingeklappt ist
export function vorzeichen(ab) { const z = []; let zu = -1; return ab.map(a => { const e = a.e ?? 0, weg = zu >= 0 && e > zu; if (!weg) zu = a.zu ? e : -1; z.length = Math.min(z.length, e + 1); let v = ''; if (a.k === 'n' || a.k === 'a') { const n = z[e] = (z[e] ?? 0) + 1; v = (a.k === 'a' ? BUCH(n) : [n, BUCH(n), ROEM(n)][e % 3]) + '.'; } else { z.length = Math.min(z.length, e); if (a.k === 'u') v = '•◦▪'[e % 3]; } const t = (a.t ?? []).map(q => { const s = q.split(' ')[0]; return s === '☐' && a.x ? '☑' : s; }).join(''); return { v: (a.zu ? '▸' : '') + t + (t && v ? ' ' : '') + v, w: (v ? 14 : 0) + [...t].filter(c => c !== '\ufe0f').length * 17 + (a.zu ? 10 : 0), weg, e }; }); }
export const absatzKlasse = (a, v) => ['ab', a.h && 'h' + a.h, a.z, a.x && 'x', v.weg && 'weg'].filter(Boolean).join(' '), absatzStil = (a, v) => `${v.e ? `margin-left:${v.e * 27}px;` : ''}${v.v ? `--w:${v.w}px;` : ''}${a.a ? `text-align:${a.a === 'm' ? 'center' : 'right'};` : ''}`;
export const zeilenAus = l => { const z = [[]]; for (const s of l) (s[3]?.m ? [s[0]] : s[0].split('\n')).forEach((t, i) => { if (i) z.push([]); if (t) z.at(-1).push([t, ...s.slice(1)]); }); return z; };
export const stueckHtml = ([t, a = '', f, x = {}]) => {
  const c = `${a.includes('b') ? 'font-weight:700;' : ''}${a.includes('i') ? 'font-style:italic;' : ''}${a.includes('u') || a.includes('s') ? `text-decoration:${a.includes('u') ? 'underline ' : ''}${a.includes('s') ? 'line-through' : ''};` : ''}${f ? `color:${f};` : ''}${x.h ? `background-color:${x.h};` : ''}${x.g ? `font-size:${x.g}px;` : ''}${x.s ? `font-family:'${x.s}',Calibri,sans-serif;` : ''}`, st = c ? ` style="${c}"` : ''; if (x.m) return `<span class="ma" contenteditable="false" data-m="${esc(t)}"${st}>${formelHtml(t)}</span>`;
  let o = esc(t); if (a.includes('h')) o = `<sup>${o}</sup>`; if (a.includes('t')) o = `<sub>${o}</sub>`; return x.u ? `<a href="${esc(x.u)}"${st}>${o}</a>` : c ? `<span${st}>${o}</span>` : o;
};
export function textHtml(d) { const z = zeilenAus(d.l), ab = z.map((_, i) => d.ab?.[i] ?? {}), v = vorzeichen(ab); return z.map((l, i) => { const st = absatzStil(ab[i], v[i]); return `<div class="${absatzKlasse(ab[i], v[i])}"${Object.keys(ab[i]).length ? ` data-a="${esc(JSON.stringify(ab[i]))}"` : ''}${v[i].v ? ` data-v="${esc(v[i].v)}"` : ''}${st ? ` style="${st}"` : ''}>${l.map(stueckHtml).join('') || '<br>'}</div>`; }).join(''); }
export const tabelleHtml = d => `<table class="tb${d.kopf ? ' kopf' : ''}${d.ohne ? ' ohne' : ''}" style="width:${d.w}px"><colgroup>${d.sp.map(b => `<col style="width:${b}px">`).join('')}</colgroup><tbody>${d.zl.map(z => `<tr>${z.map(c => `<td${c.f ? ` style="background:${c.f}"` : ''}>${textHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
export const groesseText = b => !(b > 0) ? '' : b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + ' KB' : (b / 1e6).toFixed(1).replace('.', ',') + ' MB', dauerText = ms => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const DATEISYMBOL = n => /\.(docx?|odt|rtf|txt|md)$/i.test(n) ? '📄' : /\.(xlsx?|ods|csv)$/i.test(n) ? '📊' : /\.(pptx?|odp)$/i.test(n) ? '📽' : /\.pdf$/i.test(n) ? '📕' : /\.(zip|7z|rar)$/i.test(n) ? '🗜' : '📎';
// Inhalt eines Dings, das keine Tinte ist. bild(id) liefert die Adresse eines gespeicherten Bilds.
export function dingHtml(d, bild = i => 'pr01ect://notizbild/?i=' + i) {
  if (d.art === 'text') return textHtml(d); if (d.art === 'tabelle') return tabelleHtml(d); if (d.art === 'graph') return graphSvg(d); if (d.art === 'datei' || d.art === 'ton') return `<div class="dt"><span>${d.art === 'ton' ? d.bild ? '🎬' : '🎙' : DATEISYMBOL(d.n)}</span><b>${esc(d.n)}</b><small>${d.art === 'ton' ? dauerText(d.da) : groesseText(d.gr)}</small></div>`; if (d.art !== 'bild') return '';
  const [l, o, r, u] = d.zu ?? [0, 0, 0, 0], b = 1 / (1 - l - r), h = 1 / (1 - o - u); return `<img alt="${esc(d.at ?? '')}" draggable="false" decoding="async" src="${esc(bild(d.d))}" style="position:absolute;width:${r2(b * 100)}%;height:${r2(h * 100)}%;left:${r2(-l * b * 100)}%;top:${r2(-o * h * 100)}%${d.fl ? `;transform:scale(${d.fl & 1 ? -1 : 1},${d.fl & 2 ? -1 : 1})` : ''}">`;
}
export const dingStil = d => `left:${d.x}px;top:${d.y}px;width:${d.w}px;${['text', 'tabelle'].includes(d.art) ? '' : `height:${d.h}px;`}${d.dr ? `transform:rotate(${d.dr}deg);` : ''}${d.art === 'bild' ? 'overflow:hidden;' : ''}${d.art === 'band' ? `background:${d.auf ? 'none' : `repeating-linear-gradient(135deg,#fff3 0 6px,#fff0 6px 12px),${d.f}`};${d.auf ? `box-shadow:inset 0 0 0 1px ${d.f};` : ''}border-radius:3px;` : ''}${d.g ? `font-size:${d.g}px;color:${d.f};${d.s ? `font-family:'${d.s}',Calibri,Carlito,sans-serif;` : ''}` : ''}`;
export const katText = (d, art = 0) => (d.kat ?? []).map(k => { const s = k.split(' ')[0]; return s === '☐' && d.ok ? '☑' : s; }).join('');
export const tinteSvg = d => { const a = d.a ? ` opacity="${d.a}"` : '', st = d.st ? ` stroke-dasharray="${muster(d).map(r2).join(' ')}"` : '', linie = `stroke="${d.f}" stroke-width="${d.b}" stroke-linejoin="round" stroke-linecap="round"${st}${a}`; return d.art === 'form' ? `<path d="${formPfad(d)}" fill="${d.v ?? 'none'}"${d.v && d.va ? ` fill-opacity="${d.va}"` : ''} ${linie}/>` : d.st ? `<path d="${strichPfad(entpacke(d.p))}" fill="none" ${linie}/>` : `<path d="${alsPfad(umriss(fein(entpacke(d.p))))}" fill="${d.f}"${a}/>`; };
// Ein paar Dinge als eigenstaendiges Bild, etwa fuer Lernkarten, Elemente und Vorlagen
export function vorschau(l, rand = 6) { const k = vereint(l.map(kasten)) ?? [0, 0, 100, 60], B = k[2] - k[0] + 2 * rand, H = k[3] - k[1] + 2 * rand, x = k[0] - rand, y = k[1] - rand, s = (g, m) => g.length ? `<svg style="position:absolute;left:0;top:0${m ? ';mix-blend-mode:multiply' : ''}" width="${r2(B)}" height="${r2(H)}" viewBox="${r2(x)} ${r2(y)} ${r2(B)} ${r2(H)}">${g.map(tinteSvg).join('')}</svg>` : '', t = l.filter(istTinte).sort((a, b) => a.z - b.z), rest = l.filter(d => !istTinte(d)).sort((a, b) => a.z - b.z); return { b: B, h: H, html: `${rest.map(d => `<div class="di" style="position:absolute;${dingStil({ ...d, x: r2(d.x - x), y: r2(d.y - y) })}">${dingHtml(d)}</div>`).join('')}${s(t.filter(d => d.m), true)}${s(t.filter(d => !d.m))}` }; }
// Papier als Muster. links, oben, Breite, Hoehe in Punkt
export function papierSvg(art, g, x, y, B, H, f = '#cfe6f5') {
  if (art === 'leer') return ''; const v = Math.ceil(y / g) * g, u = Math.ceil(x / g) * g, L = (d, b = .6, c = f) => `<path d="${d}" stroke="${c}" stroke-width="${b}" fill="none"/>`, waag = (s, ab = v) => { let p = ''; for (let b = ab; b < y + H; b += s) p += `M${r2(x)} ${r2(b)}h${r2(B)}`; return p; }, senk = s => { let p = ''; for (let a = Math.ceil(x / s) * s; a < x + B; a += s) p += `M${r2(a)} ${r2(y)}v${r2(H)}`; return p; };
  if (art === 'punkte') { let p = ''; for (let a = u; a < x + B; a += g) for (let b = v; b < y + H; b += g) p += `M${r2(a)} ${r2(b)}h0`; return `<path d="${p}" stroke="#b9c3d6" stroke-width="1.3" stroke-linecap="round"/>`; } if (art === 'milli') { const m = 72 / 25.4, q = n => waag(n * m, Math.ceil(y / (n * m)) * n * m) + senk(n * m); return L(q(1), .25, '#f3c9b8') + L(q(5), .5, '#eba98d') + L(q(10), .8, '#e08a66'); }
  if (art === 'noten') { let p = ''; for (let b = Math.ceil((y - 30) / 60) * 60; b < y + H; b += 60) for (let i = 0; i < 5; i++) p += `M${r2(x)} ${r2(b + i * 6)}h${r2(B)}`; return L(p, .6, '#8f8a9c'); } if (art === 'iso') { const h = g * Math.sqrt(3), n = [], t = Math.tan(Math.PI / 6); for (let c = Math.floor((y - (x + B) * t) / (h / 1.5)) * h / 1.5; c < y + H + (x + B) * t; c += h / 1.5) n.push(`M${r2(x)} ${r2(c + x * t)}L${r2(x + B)} ${r2(c + (x + B) * t)}M${r2(x)} ${r2(c - x * t)}L${r2(x + B)} ${r2(c - (x + B) * t)}`); return L(n.join('') + senk(h / 1.5 / (2 * t)), .5); }
  if (art === 'cornell') return L(waag(g * 1.5)) + L(`M150 ${r2(y)}V${r2(y + H)}`, 1, '#e79aa5'); return L(waag(g) + (art === 'kariert' ? senk(g) : ''));
}

// --- Umbruch fuer den Druck: in die leerste Zeile der unteren Haelfte. belegt(i) zaehlt, was die halbe Punktzeile i kreuzt;
// Werte unter 1 heissen: frei, aber lieber woanders (etwa eine weisse Zeile mitten in einem Bild).
export function umbrueche(ende, platz, belegt) {
  const s = [0]; while (ende - s.at(-1) > platz + .01 && s.length < 2000) { const u = s.at(-1) + platz; let best = null; for (let i = Math.floor(u * 2); i > (u - platz * .45) * 2; i--) { const v = belegt(i); let g = 0; if (v < 1) while (g < 12 && belegt(i - g - 1) < 1 && belegt(i + g + 1) < 1) g++; const wert = g * 10 - (u - i / 2) * .6 - (v >= 1 ? 100 + v : v * 80); if (!best || wert > best.wert) best = { wert, y: i / 2 }; } s.push(best.y); } return [...s, ende];
}
// Termine aus einer Kalenderdatei (.ics). Zeiten mit Zeitzonenname gelten als Ortszeit. Taegliche und woechentliche Reihen zeigen den naechsten Termin ab jetzt.
export function liesTermine(roh, jetzt = Date.now()) {
  const klar = s => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim(), zeit = w => { const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?/.exec(w ?? ''); return m && (m[7] ? Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5]) : +new Date(m[1], m[2] - 1, m[3], m[4] ?? 0, m[5] ?? 0)); }, o = [];
  for (const teil of String(roh).slice(0, 20e6).replace(/\r?\n[ \t]/g, '').split(/^BEGIN:VEVENT\s*$/m).slice(1)) {
    const e = { leute: [] }, ohne = new Set(); let regel = null, tief = 0; for (const z of teil.split(/^END:VEVENT\s*$/m)[0].split(/\r?\n/)) { if (/^BEGIN:/.test(z)) tief++; if (/^END:/.test(z)) { tief--; continue; } const m = !tief && /^([\w-]+)((?:;[\w-]+=(?:"[^"]*"|[^;:]*))*):(.*)$/.exec(z); if (!m) continue; const w = m[3], cn = /;CN=(?:"([^"]*)"|([^;:]*))/i.exec(m[2]), wer = (cn?.[1] ?? cn?.[2] ?? w.replace(/^mailto:/i, '')).trim(); switch (m[1].toUpperCase()) { case 'SUMMARY': e.name = klar(w); break; case 'LOCATION': e.ort = klar(w); break; case 'DESCRIPTION': e.text = klar(w); break; case 'DTSTART': e.von = zeit(w); e.ganz = !w.includes('T'); break; case 'DTEND': e.bis = zeit(w); break; case 'ORGANIZER': e.leitung = wer; break; case 'ATTENDEE': if (e.leute.length < 200) e.leute.push(wer); break; case 'RRULE': regel = Object.fromEntries(w.split(';').map(q => q.split('='))); break; case 'EXDATE': for (const q of w.split(',')) ohne.add(zeit(q)); } }
    if (!Number.isFinite(e.von)) continue; if (!(e.bis >= e.von)) e.bis = e.von; const tage = { DAILY: 1, WEEKLY: 7 }[regel?.FREQ]; if (regel) e.reihe = true;
    if (tage && !regel.BYDAY?.includes(',')) { const l = e.bis - e.von, ende = zeit(regel.UNTIL) ?? Infinity, d = new Date(e.von); for (let i = 1, v = e.von; i < Math.min(Number(regel.COUNT) || 5000, 5000) && (v + l < jetzt || ohne.has(v)); i++) { d.setDate(d.getDate() + tage * (Number(regel.INTERVAL) || 1)); v = +d; if (v > ende) break; if (!ohne.has(v)) e.von = v; } e.bis = e.von + l; }
    o.push(e); if (o.length >= 5000) break;
  }
  return o.sort((a, b) => a.von - b.von);
}
// Steht so im Importbericht einer Seite. Daran erkennt „Fehlende Bilder nachholen“, wo noch etwas fehlt
export const BILDER_FEHLEN = 'Bilder fehlen, weil OneNote sie noch nicht geladen hat';
