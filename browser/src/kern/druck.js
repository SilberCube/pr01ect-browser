// Papier in Millimetern, hochkant
export const BLATT = { A4: [210, 297], A5: [148, 210], A3: [297, 420], A6: [105, 148], B5: [176, 250], Letter: [215.9, 279.4], Legal: [215.9, 355.6] };
// "1-3, 5, 8-" -> [[1,3],[5,5],[8,max]]; leer heisst alle, Unsinn null
export function liesSeiten(text, max) {
  const t = String(text ?? '').trim(); if (!t) return [[1, max]]; const o = []; for (const s of t.split(/[,;]/).map(x => x.trim()).filter(Boolean)) { const m = /^(\d*)\s*(?:([-–])\s*(\d*))?$/.exec(s); if (!m || (!m[1] && !m[3])) return null; const a = m[1] ? +m[1] : 1, b = m[2] ? (m[3] ? +m[3] : max) : a; if (a < 1 || b < a || a > max) return null; o.push([a, Math.min(b, max)]); }
  o.sort((x, y) => x[0] - y[0]); const r = []; for (const x of o) { const l = r.at(-1); if (l && x[0] <= l[1] + 1) l[1] = Math.max(l[1], x[1]); else r.push(x); } return r.length ? r : null;
}
