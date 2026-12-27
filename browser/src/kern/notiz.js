// Notizbuch: was auf einer Seite liegen darf und wie es aussieht. Laeuft im Hauptprozess und in der Seite, ohne Electron.
// Alle Masse sind Punkt (1/72 Zoll), wie in OneNote. Ein Strich ist [x, y, halbe Breite] in Hundertsteln, ab dem zweiten Punkt nur die Aenderung.
export const ARTEN = ['strich', 'form', 'text', 'bild'], FORMEN = { linie: 2, pfeil: 2, vieleck: 0, zug: 0, ellipse: 3, kurve: 4 }, PAPIER = ['kariert', 'liniert', 'punkte', 'leer'];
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
// Der Rand eines Strichs als ein Vieleck: eine Seite hin, die andere zurueck, Enden und Ecken rund
export function umriss(p) {
  const o = []; p = p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > .004); const n = p.length; if (!n) return o;
  const bogen = (x, y, r, von, bis) => { const k = Math.max(1, Math.ceil(Math.abs(bis - von) / (r < 1.5 ? .6 : .3))); for (let i = 0; i <= k; i++) { const w = von + (bis - von) * i / k; o.push(x + Math.cos(w) * r, y + Math.sin(w) * r); } };
  if (n === 1) { bogen(p[0][0], p[0][1], Math.max(p[0][2], .05), 0, Math.PI * 2); return o; }
  const w = []; for (let i = 1; i < n; i++) w.push(Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]));
  const seite = (i, a, b) => { const [x, y, r] = p[i]; let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; if (d > .35) bogen(x, y, r, a - Math.PI / 2, a - Math.PI / 2 + d); else if (d < -.35) { o.push(x + Math.cos(a - Math.PI / 2) * r, y + Math.sin(a - Math.PI / 2) * r, x, y, x + Math.cos(b - Math.PI / 2) * r, y + Math.sin(b - Math.PI / 2) * r); } else { const m = a + d / 2 - Math.PI / 2; o.push(x + Math.cos(m) * r, y + Math.sin(m) * r); } };
  o.push(p[0][0] + Math.cos(w[0] - Math.PI / 2) * p[0][2], p[0][1] + Math.sin(w[0] - Math.PI / 2) * p[0][2]); for (let i = 1; i < n - 1; i++) seite(i, w[i - 1], w[i]);
  bogen(p[n - 1][0], p[n - 1][1], p[n - 1][2], w[n - 2] - Math.PI / 2, w[n - 2] + Math.PI / 2); for (let i = n - 2; i > 0; i--) seite(i, w[i] + Math.PI, w[i - 1] + Math.PI); bogen(p[0][0], p[0][1], p[0][2], w[0] + Math.PI / 2, w[0] + Math.PI * 1.5); return o;
}
// Vieleck als SVG-Pfad, Aenderungen statt Orten: haelt PDF-Vorlagen klein
export function alsPfad(o) { if (!o.length) return ''; let a = Math.round(o[0] * 100), b = Math.round(o[1] * 100), s = `M${a / 100} ${b / 100}l`; for (let i = 2; i < o.length; i += 2) { const x = Math.round(o[i] * 100), y = Math.round(o[i + 1] * 100); if (x === a && y === b) continue; s += `${(x - a) / 100} ${(y - b) / 100} `; a = x; b = y; } return s + 'z'; }

// --- Formen
export const pfeilspitze = d => { const [[ax, ay], [bx, by]] = d.p, w = Math.atan2(by - ay, bx - ax), l = Math.min(Math.hypot(bx - ax, by - ay) * .45, 6 + d.b * 3), s = q => [bx - Math.cos(w + q) * l, by - Math.sin(w + q) * l]; return [s(.5), [bx, by], s(-.5)]; };
const z = l => l.map(q => q.map(r2).join(' ')).join('L');
export function formPfad(d) {
  const p = d.p; if (d.k === 'linie' || d.k === 'zug') return 'M' + z(p); if (d.k === 'vieleck') return 'M' + z(p) + 'Z'; if (d.k === 'pfeil') return 'M' + z(p) + 'M' + z(pfeilspitze(d)); if (d.k === 'kurve') return `M${z([p[0]])}C${p.slice(1).map(q => q.map(r2).join(' ')).join(' ')}`;
  const [m, a, b] = p, ra = Math.hypot(a[0] - m[0], a[1] - m[1]), rb = Math.hypot(b[0] - m[0], b[1] - m[1]), w = r2(Math.atan2(a[1] - m[1], a[0] - m[0]) * 180 / Math.PI), g = [2 * m[0] - a[0], 2 * m[1] - a[1]], bogen = q => `A${r2(ra)} ${r2(rb)} ${w} 0 1 ${q.map(r2).join(' ')}`; return `M${a.map(r2).join(' ')}${bogen(g)}${bogen(a)}Z`;
}
export function formLinien(d) {
  const p = d.p; if (d.k === 'linie' || d.k === 'zug') return [p]; if (d.k === 'vieleck') return [[...p, p[0]]]; if (d.k === 'pfeil') return [p, pfeilspitze(d)];
  if (d.k === 'kurve') return [Array.from({ length: 33 }, (_, i) => { const t = i / 32, s = 1 - t; return [0, 1].map(k => s * s * s * p[0][k] + 3 * s * s * t * p[1][k] + 3 * s * t * t * p[2][k] + t * t * t * p[3][k]); })];
  const [m, a, b] = p; return [Array.from({ length: 49 }, (_, i) => { const w = i / 24 * Math.PI, c = Math.cos(w), s = Math.sin(w); return [0, 1].map(k => m[k] + (a[k] - m[k]) * c + (b[k] - m[k]) * s); })];
}

// --- Ort und Treffer
const huelle = (p, r = 0) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y, q = r] of p) { if (x - q < a) a = x - q; if (y - q < b) b = y - q; if (x + q > c) c = x + q; if (y + q > d) d = y + q; } return [a, b, c, d]; };
export const kasten = d => d.art === 'strich' ? huelle(entpacke(d.p)) : d.art === 'form' ? huelle(formLinien(d).flat().map(q => [q[0], q[1]]), d.b / 2) : [d.x, d.y, d.x + d.w, d.y + d.h];
export const vereint = l => l.reduce((a, b) => a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b, null), beruehrt = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
export const abstand = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0; return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
export function trifft(d, x, y, r) {
  if (d.art === 'text' || d.art === 'bild') return x >= d.x - r && x <= d.x + d.w + r && y >= d.y - r && y <= d.y + d.h + r;
  for (const l of d.art === 'strich' ? [entpacke(d.p)] : formLinien(d)) { if (l.length === 1 && Math.hypot(x - l[0][0], y - l[0][1]) <= r + (l[0][2] ?? 0)) return true; for (let i = 1; i < l.length; i++) if (abstand(x, y, l[i - 1], l[i]) <= r + (l[i][2] ?? d.b / 2)) return true; } return false;
}
export const imVieleck = (x, y, v) => { let i = false; for (let a = 0, b = v.length - 1; a < v.length; b = a++) if (v[a][1] > y !== v[b][1] > y && x < (v[b][0] - v[a][0]) * (y - v[a][1]) / (v[b][1] - v[a][1]) + v[a][0]) i = !i; return i; };
// Eingekreist: der groessere Teil eines Strichs, bei Bild und Text alle Ecken
export function umkreist(d, v) { const p = d.art === 'strich' ? entpacke(d.p) : d.art === 'form' ? formLinien(d)[0] : [[d.x, d.y], [d.x + d.w, d.y], [d.x, d.y + d.h], [d.x + d.w, d.y + d.h]], n = p.filter(q => imVieleck(q[0], q[1], v)).length; return d.art === 'bild' || d.art === 'text' ? n === 4 : n > p.length * .6; }
// Verschieben und gleichmaessig vergroessern um den Punkt (ox, oy)
export function bewege(d, dx, dy, s = 1, ox = 0, oy = 0) {
  const X = x => (x - ox) * s + ox + dx, Y = y => (y - oy) * s + oy + dy; if (d.art === 'strich') { if (s === 1) { const p = d.p.slice(); p[0] += Math.round(dx * 100); p[1] += Math.round(dy * 100); return { ...d, p }; } return { ...d, b: r2(d.b * s), p: packe(entpacke(d.p).map(([x, y, r]) => [X(x), Y(y), r * s])) }; }
  if (d.art === 'form') return { ...d, b: r2(d.b * s), p: d.p.map(([x, y]) => [r2(X(x)), r2(Y(y))]) }; return { ...d, x: r2(X(d.x)), y: r2(Y(d.y)), w: r2(d.w * s), h: r2(d.h * s), ...(d.art === 'text' && s !== 1 && { g: r2(Math.max(4, d.g * s)) }) };
}
// Radierer, der nur wegnimmt, worueber er faehrt. Liefert die Reste oder null, wenn nichts getroffen ist
export function radiere(d, bahn, r) {
  if (d.art !== 'strich') return trifftBahn(d, bahn, r) ? [] : null; const fein = [], p = entpacke(d.p); for (let i = 0; i < p.length; i++) { if (i) { const a = p[i - 1], b = p[i], n = Math.min(400, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(.4, r / 4))); for (let k = 1; k < n; k++) fein.push([0, 1, 2].map(j => a[j] + (b[j] - a[j]) * k / n)); } fein.push(p[i]); }
  const weg = q => bahn.length === 1 ? Math.hypot(q[0] - bahn[0][0], q[1] - bahn[0][1]) < r : bahn.some((b, i) => i && abstand(q[0], q[1], bahn[i - 1], b) < r), teile = []; let t = null, getroffen = false; for (const q of fein) if (weg(q)) { getroffen = true; t = null; } else { if (!t) teile.push(t = []); t.push(q); }
  return getroffen ? teile.filter(t => t.length > 1).map(t => ({ art: 'strich', f: d.f, b: d.b, ...(d.m && { m: 1 }), p: packe(duenn(t)) })) : null;
}
export const trifftBahn = (d, bahn, r) => bahn.some(([x, y], i) => { if (!i) return trifft(d, x, y, r); const [a, b] = bahn[i - 1], n = Math.min(60, Math.ceil(Math.hypot(x - a, y - b) / Math.max(1, r))); for (let k = 1; k <= n; k++) if (trifft(d, a + (x - a) * k / n, b + (y - b) * k / n, r)) return true; return false; });

// --- Pruefung vor dem Speichern. Text besteht aus Stuecken [Text, Zeichen aus "biusx", Farbe]; so kommt kein HTML in die Datenbank.
export const stuecke = l => (Array.isArray(l) ? l : []).filter(s => Array.isArray(s) && typeof s[0] === 'string' && s[0]).slice(0, 5000).map(s => { const a = String(s[1] ?? '').replace(/[^bius]/g, ''), f = FARBE.test(s[2] ?? '') ? s[2].toLowerCase() : ''; return f ? [s[0], a, f] : a ? [s[0], a] : [s[0]]; });
export const nurText = d => d.art === 'text' ? d.l.map(s => s[0]).join('') : d.art === 'bild' ? (d.o ?? []).map(w => w[0]).join(' ') : '';
export function pruefe(d) {
  if (!d || !ARTEN.includes(d.art) || !KENN.test(d.id ?? '') || !zahl(d.z)) return null; const o = { id: d.id, art: d.art, z: d.z };
  if (d.art === 'strich' || d.art === 'form') { if (!FARBE.test(d.f ?? '') || !(d.b > 0 && d.b < 500)) return null; o.f = d.f.toLowerCase(); o.b = r2(d.b); if (d.m) o.m = 1; }
  if (d.art === 'strich') { if (!Array.isArray(d.p) || !d.p.length || d.p.length % 3 || d.p.length > 300_000 || !d.p.every(v => Number.isInteger(v) && Math.abs(v) < MAX * 100)) return null; o.p = d.p; return o; }
  if (d.art === 'form') { const n = Object.hasOwn(FORMEN, d.k ?? '') ? FORMEN[d.k] : -1; if (n < 0 || !Array.isArray(d.p) || (n ? d.p.length !== n : d.p.length < 2 || d.p.length > 64) || !d.p.every(q => Array.isArray(q) && q.length === 2 && q.every(zahl))) return null; o.k = d.k; o.p = d.p.map(q => q.map(r2)); return o; }
  if (![d.x, d.y, d.w, d.h].every(zahl) || d.w <= 0 || d.h <= 0) return null; Object.assign(o, { x: r2(d.x), y: r2(d.y), w: r2(d.w), h: r2(d.h) });
  if (d.art === 'bild') { if (!KENN.test(d.d ?? '')) return null; o.d = d.d; if (d.fest) o.fest = 1; if (Array.isArray(d.o)) o.o = d.o.slice(0, 20_000).filter(w => Array.isArray(w) && typeof w[0] === 'string' && w.length === 5 && w.slice(1).every(zahl)).map(w => [w[0].slice(0, 200), ...w.slice(1).map(v => Math.round(v * 1e4) / 1e4)]); if (/^https?:\/\//.test(d.u ?? '')) o.u = d.u.slice(0, 2000); return o; }
  o.l = stuecke(d.l); o.g = zahl(d.g) && d.g >= 4 && d.g <= 200 ? r2(d.g) : 11; o.f = FARBE.test(d.f ?? '') ? d.f.toLowerCase() : '#241a33'; if (/^[\w äöüÄÖÜß-]{1,60}$/.test(d.s ?? '')) o.s = d.s; return o;
}

// --- Umbruch fuer den Druck: in die leerste Zeile der unteren Haelfte. belegt(i) zaehlt, was die halbe Punktzeile i kreuzt;
// Werte unter 1 heissen: frei, aber lieber woanders (etwa eine weisse Zeile mitten in einem Bild).
export function umbrueche(ende, platz, belegt) {
  const s = [0]; while (ende - s.at(-1) > platz + .01 && s.length < 2000) { const u = s.at(-1) + platz; let best = null; for (let i = Math.floor(u * 2); i > (u - platz * .45) * 2; i--) { const v = belegt(i); let g = 0; if (v < 1) while (g < 12 && belegt(i - g - 1) < 1 && belegt(i + g + 1) < 1) g++; const wert = g * 10 - (u - i / 2) * .6 - (v >= 1 ? 100 + v : v * 80); if (!best || wert > best.wert) best = { wert, y: i / 2 }; } s.push(best.y); } return [...s, ende];
}
