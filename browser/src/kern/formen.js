// Formerkennung: macht aus einem freihaendigen Strich Linie, Pfeil, Ellipse, Kreis, Dreieck, Rechteck, Vieleck, Winkelzug oder Kurve.
// Rein rechnerisch, ohne Modell. Aufgerufen wird sie nur, wenn der Stift am Ende des Strichs stillhaelt.
const { hypot, abs, atan2, cos, sin, PI, min, max, sqrt, round } = Math;
const weit = (a, b) => hypot(a[0] - b[0], a[1] - b[1]), laenge = p => { let l = 0; for (let i = 1; i < p.length; i++) l += weit(p[i - 1], p[i]); return l; };
// n Punkte in gleichen Abstaenden
function gleich(p, n) { const L = laenge(p), o = [p[0]], s = L / (n - 1); let rest = s; for (let i = 1; i < p.length; i++) { let a = p[i - 1], d = weit(a, p[i]); while (d >= rest && o.length < n - 1) { const t = rest / d; a = [a[0] + (p[i][0] - a[0]) * t, a[1] + (p[i][1] - a[1]) * t]; o.push(a); d -= rest; rest = s; } rest -= d; } o.push(p.at(-1)); return o; }
const lot = (q, a, b) => { const l = weit(a, b) || 1e-9; return ((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) / l; };
const strecke = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? max(0, min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l)) : 0; return hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); };
// Beste Gerade durch Punkte: Schwerpunkt und Richtung
function gerade(p) { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } x /= p.length; y /= p.length; let a = 0, b = 0, c = 0; for (const q of p) { const u = q[0] - x, v = q[1] - y; a += u * u; b += u * v; c += v * v; } const w = .5 * atan2(2 * b, a - c); return [x, y, cos(w), sin(w)]; }
const schnitt = (g, h) => { const d = g[2] * h[3] - g[3] * h[2]; if (abs(d) < .12) return null; const t = ((h[0] - g[0]) * h[3] - (h[1] - g[1]) * h[2]) / d; return [g[0] + g[2] * t, g[1] + g[3] * t]; };

// Ecken durch Weglassen: immer die Ecke, die am wenigsten Flaeche ausmacht
function ecken(p, n, zu) {
  const e = p.map((q, i) => i), fl = k => { const a = p[e[(k - 1 + e.length) % e.length]], b = p[e[k]], c = p[e[(k + 1) % e.length]]; return abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])); };
  const w = e.map((_, k) => !zu && (!k || k === e.length - 1) ? Infinity : fl(k)); while (e.length > n) { let m = 0; for (let k = 1; k < w.length; k++) if (w[k] < w[m]) m = k; e.splice(m, 1); w.splice(m, 1); for (const k of [m - 1, m]) { const i = (k + e.length) % e.length; if (zu || (i && i !== e.length - 1)) w[i] = fl(i); } } return e;
}
// Seiten an die Punkte dazwischen anpassen, neue Ecken sind ihre Schnittpunkte
function glaette(p, e, zu, d) {
  const n = e.length, m = zu ? n : n - 1, g = [], t = []; for (let k = 0; k < m; k++) { const a = e[k], b = e[(k + 1) % n], s = []; for (let i = a; ; i = (i + 1) % p.length) { s.push(p[i]); if (i === b) break; } t.push(s); const c = max(1, round(s.length * .14)); g.push(gerade(s.length > 6 ? s.slice(c, -c) : s)); }
  const o = e.map((i, k) => { if (!zu && (!k || k === n - 1)) { const h = g[k ? k - 1 : 0], q = p[i], s = (q[0] - h[0]) * h[2] + (q[1] - h[1]) * h[3]; return [h[0] + h[2] * s, h[1] + h[3] * s]; } const q = schnitt(g[(k - 1 + m) % m], g[k % m]); return q && weit(q, p[i]) < d * .2 ? q : p[i]; });
  let f = 0, z = 0; t.forEach((s, k) => { for (const q of s) { f += strecke(q, o[k], o[(k + 1) % n]) ** 2; z++; } }); return { o, f: sqrt(f / z) / d };
}
function ellipse(p, d) {
  let A = 0, x = 0, y = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], k = a[0] * b[1] - b[0] * a[1]; A += k; x += (a[0] + b[0]) * k; y += (a[1] + b[1]) * k; } if (abs(A) < 1e-6) return null; x /= 3 * A; y /= 3 * A;
  let xx = 0, yy = 0, xy = 0; for (let i = 0; i < p.length; i++) { const a = [p[i][0] - x, p[i][1] - y], q = p[(i + 1) % p.length], b = [q[0] - x, q[1] - y], k = a[0] * b[1] - b[0] * a[1]; xx += k * (a[0] ** 2 + a[0] * b[0] + b[0] ** 2); yy += k * (a[1] ** 2 + a[1] * b[1] + b[1] ** 2); xy += k * (a[0] * b[1] + 2 * a[0] * a[1] + 2 * b[0] * b[1] + b[0] * a[1]); }
  xx /= 6 * A; yy /= 6 * A; xy /= 12 * A; const m = (xx + yy) / 2, s = hypot((xx - yy) / 2, xy); if (m - s <= 0) return null; const a = 2 * sqrt(m + s), b = 2 * sqrt(m - s), w = .5 * atan2(2 * xy, xx - yy), c = cos(w), n = sin(w); let f = 0; for (const q of p) { const u = (q[0] - x) * c + (q[1] - y) * n, v = -(q[0] - x) * n + (q[1] - y) * c, r = hypot(u / a, v / b); f += ((r - 1) * hypot(u, v) / (r || 1)) ** 2; } return { x, y, a, b, w, f: sqrt(f / p.length) / d };
}
// Ecken, die keine sind: fast gestreckt oder dicht an der naechsten
const zuviel = (o, zu, d) => o.some((q, i) => { const n = o.length; if (!zu && i === n - 1) return false; const b = o[(i + 1) % n]; if (weit(q, b) < d * .11) return true; if (!zu && !i) return false; const a = o[(i - 1 + n) % n], u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]]; return abs(atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) < .42; });
const rund = w => { const v = round(w / (PI / 2)) * PI / 2; return abs(w - v) < .13 ? v : w; };   // fast waagerecht oder senkrecht: ganz
function alsEllipse(e) { let { x, y, a, b, w } = e; if (b / a > .86) { a = b = sqrt(a * b); w = 0; } else w = rund(w); return { k: 'ellipse', p: [[x, y], [x + cos(w) * a, y + sin(w) * a], [x - sin(w) * b, y + cos(w) * b]] }; }
function alsRechteck(o) {
  const w4 = o.map((q, i) => { const a = o[(i + 3) % 4], b = o[(i + 1) % 4], u = [a[0] - q[0], a[1] - q[1]], v = [b[0] - q[0], b[1] - q[1]]; return abs(atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])); }); if (w4.some(w => abs(w - PI / 2) > .33)) return null;
  let s = 0, c = 0; o.forEach((q, i) => { const b = o[(i + 1) % 4], l = weit(q, b), w = 4 * atan2(b[1] - q[1], b[0] - q[0]); s += sin(w) * l; c += cos(w) * l; }); const w = rund(atan2(s, c) / 4), C = cos(w), S = sin(w), u = o.map(q => q[0] * C + q[1] * S).sort((a, b) => a - b), v = o.map(q => -q[0] * S + q[1] * C).sort((a, b) => a - b); let x0 = (u[0] + u[1]) / 2, x1 = (u[2] + u[3]) / 2, y0 = (v[0] + v[1]) / 2, y1 = (v[2] + v[3]) / 2;
  const B = x1 - x0, H = y1 - y0; if (abs(B / H - 1) < .09) { const g = (B + H) / 4, x = (x0 + x1) / 2, y = (y0 + y1) / 2; x0 = x - g; x1 = x + g; y0 = y - g; y1 = y + g; } return { k: 'vieleck', p: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([a, b]) => [a * C - b * S, a * S + b * C]) };
}
// Fast waagerechte und senkrechte Seiten ganz gerade stellen
function richte(o, zu) { o = o.map(q => q.slice()); for (let i = 0; i < (zu ? o.length : o.length - 1); i++) { const a = o[i], b = o[(i + 1) % o.length], w = abs(atan2(b[1] - a[1], b[0] - a[0])); if (w < .1 || w > PI - .1) a[1] = b[1] = (a[1] + b[1]) / 2; else if (abs(w - PI / 2) < .1) a[0] = b[0] = (a[0] + b[0]) / 2; } return o; }
function alsLinie(a, b, k = 'linie') { const w = atan2(b[1] - a[1], b[0] - a[0]), v = round(w / (PI / 4)) * PI / 4, l = weit(a, b); if (abs(w - v) < .06) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (k === 'pfeil') return { k, p: [[b[0] - cos(v) * l, b[1] - sin(v) * l], b.slice()] }; a = [m[0] - cos(v) * l / 2, m[1] - sin(v) * l / 2]; b = [m[0] + cos(v) * l / 2, m[1] + sin(v) * l / 2]; } return { k, p: [a.slice(), b.slice()] }; }
// Schaft bis zur Spitze, danach eine Zacke auf jeder Seite
function pfeil(q) {
  const a = q[0], m = max(...q.map(p => weit(a, p))); let t = q.findIndex(p => weit(a, p) > m * .95); while (t < q.length - 1 && weit(a, q[t + 1]) > weit(a, q[t])) t++; const s = weit(a, q[t]); if (t < q.length * .4 || t > q.length * .93) return null; for (let i = 0; i <= t; i++) if (abs(lot(q[i], a, q[t])) > s * .07) return null; if (laenge(q.slice(0, t + 1)) > s * 1.12) return null;
  let l = 0, r = 0, zurueck = 0; for (let i = t + 1; i < q.length; i++) { const v = lot(q[i], a, q[t]); l = max(l, v); r = max(r, -v); zurueck = max(zurueck, weit(q[i], q[t])); } return min(l, r) > s * .035 && min(l, r) > max(l, r) * .25 && zurueck < s * .6 ? alsLinie(a, q[t], 'pfeil') : null;
}
function kurve(q, d) {
  const n = q.length - 1, A = q[0], D = q[n]; let t = q.map((_, i) => i / n), B, C; const ort = u => { const v = 1 - u; return [0, 1].map(k => v ** 3 * A[k] + 3 * v * v * u * B[k] + 3 * v * u * u * C[k] + u ** 3 * D[k]); };
  for (let runde = 0; runde < 6; runde++) { let bb = 0, bc = 0, cc = 0; const x = [0, 0], y = [0, 0]; q.forEach((p, i) => { const u = t[i], v = 1 - u, b = 3 * v * v * u, c = 3 * v * u * u; bb += b * b; bc += b * c; cc += c * c; for (const k of [0, 1]) { const r = p[k] - v ** 3 * A[k] - u ** 3 * D[k]; x[k] += b * r; y[k] += c * r; } }); const det = bb * cc - bc * bc; if (abs(det) < 1e-9) return null; B = [0, 1].map(k => (x[k] * cc - y[k] * bc) / det); C = [0, 1].map(k => (y[k] * bb - x[k] * bc) / det);
    t = t.map((u, i) => { if (!i || i === n) return u; const v = 1 - u, p = ort(u), a = [0, 1].map(k => 3 * v * v * (B[k] - A[k]) + 6 * v * u * (C[k] - B[k]) + 3 * u * u * (D[k] - C[k])), g = a[0] ** 2 + a[1] ** 2; return g ? max(0, min(1, u - ((p[0] - q[i][0]) * a[0] + (p[1] - q[i][1]) * a[1]) / g)) : u; }); }
  let f = 0; q.forEach((p, i) => { f += weit(p, ort(t[i])) ** 2; }); return { k: 'kurve', p: [A, B, C, D], f: sqrt(f / q.length) / d };
}
export function erkenne(roh) {
  const p = []; for (const q of roh) if (!p.length || weit(q, p.at(-1)) > .05) p.push([q[0], q[1]]); if (p.length < 2) return null; const xs = p.map(q => q[0]), ys = p.map(q => q[1]), d = hypot(max(...xs) - min(...xs), max(...ys) - min(...ys)), L = laenge(p); if (d < 9) return null;
  let q = gleich(p, 96); const a = q[0], b = q[95], s = weit(a, b); let ab = 0; for (const v of q) ab = max(ab, abs(lot(v, a, b))); if (s > d * .9 && ab < s * .055 && L < s * 1.12) return alsLinie(a, b); const f = pfeil(q); if (f) return f;
  // Geschlossen? Ueberstehende Enden abschneiden
  let zu = null; if (L > d * 1.7) { let best = d * .24; for (let i = 0; i < 15; i++) for (let j = 78; j < 96; j++) { const w = weit(q[i], q[j]) + ((i + 95 - j) / 96) * d * .12; if (w < best) { best = w; zu = [i, j]; } } }
  if (zu) {
    q = gleich([...q.slice(zu[0], zu[1] + 1), q[zu[0]]], 97).slice(0, 96); const e = ellipse(q, d), v = []; for (let n = 3; n <= 8; n++) v.push({ n, ...glaette(q, ecken(q, n, true), true, d) });
    let best = null; for (const x of v) { const w = x.f + (x.n - 3) * .0022 + (x.n > 3 && zuviel(x.o, true, d) ? .02 : 0); if (!best || w < best.w) best = { ...x, w }; } if (e && e.f < .035 && e.f + .0025 < best.w) return alsEllipse(e); if (best.f > .03) return e && e.f < .045 ? alsEllipse(e) : null;
    if (best.n === 4) { const r = alsRechteck(best.o); if (r) return r; } return { k: 'vieleck', p: richte(best.o, true) };
  }
  const k = kurve(q, d); let z = null; for (let n = 3; n <= 6; n++) { const x = glaette(q, ecken(q, n, false), false, d), w = x.f + (n - 3) * .003 + (n > 3 && zuviel(x.o, false, d) ? .02 : 0); if (!z || w < z.w) z = { ...x, w }; } if (z.f < .02 && (!k || z.w < k.f * .8)) return { k: 'zug', p: richte(z.o, false) }; return k && k.f < .02 ? { k: 'kurve', p: k.p } : null;
}
