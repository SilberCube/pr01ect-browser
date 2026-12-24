// Was auf einem Easel liegen darf. Prueft jede Flaeche vor dem Speichern, ohne Electron.
export const ARTEN = ['text', 'zettel', 'bild', 'rechteck', 'ellipse', 'pfeil', 'strich', 'link'];
const zahl = v => Number.isFinite(v) && Math.abs(v) < 1e6, r1 = v => Math.round(v * 10) / 10;
export function pruefeDinge(l) {
  if (!Array.isArray(l) || l.length > 5000) return null; const da = new Set();
  return l.filter(d => d && ARTEN.includes(d.art) && [d.x, d.y, d.w, d.h].every(zahl) && typeof d.id === 'string' && !da.has(d.id) && da.add(d.id)).map(d => ({ id: d.id.slice(0, 40), art: d.art, x: r1(d.x), y: r1(d.y), w: r1(d.w), h: r1(d.h),
    ...(typeof d.text === 'string' && { text: d.text.slice(0, 20_000) }), ...(/^#[0-9a-f]{6}$/i.test(d.farbe ?? '') && { farbe: d.farbe }), ...(zahl(d.dicke) && { dicke: Math.max(1, Math.min(60, d.dicke)) }), ...(/^[\w-]{4,40}$/.test(d.bild ?? '') && { bild: d.bild }), ...(/^https?:\/\//.test(d.url ?? '') && { url: d.url.slice(0, 2000) }),
    ...(Array.isArray(d.punkte) && { punkte: d.punkte.slice(0, 20_000).filter(p => Array.isArray(p) && zahl(p[0]) && zahl(p[1])).map(p => [r1(p[0]), r1(p[1])]) }) }));
}
// Umschliessendes Rechteck, auch fuer Pfeile mit negativer Breite
export const kasten = d => ({ x: Math.min(d.x, d.x + d.w), y: Math.min(d.y, d.y + d.h), w: Math.abs(d.w), h: Math.abs(d.h) });
export const huelle = l => { if (!l.length) return null; const k = l.map(kasten), x = Math.min(...k.map(q => q.x)), y = Math.min(...k.map(q => q.y)); return { x, y, w: Math.max(...k.map(q => q.x + q.w)) - x, h: Math.max(...k.map(q => q.y + q.h)) - y }; };
// Weiche Linie durch die Punkte eines Strichs
export const linie = p => p.length < 3 ? p.map((q, i) => (i ? 'L' : 'M') + q.join(' ')).join('') + (p.length === 1 ? 'l.1 0' : '') : 'M' + p[0].join(' ') + p.slice(1, -1).map((q, i) => `Q${q.join(' ')} ${(q[0] + p[i + 2][0]) / 2} ${(q[1] + p[i + 2][1]) / 2}`).join('') + 'L' + p.at(-1).join(' ');
export const pfeilkopf = (w, h, dicke) => { const g = Math.atan2(h, w), k = 10 + dicke * 2.4, p = d => [w - Math.cos(g + d) * k, h - Math.sin(g + d) * k]; return { ende: [w - Math.cos(g) * k * .6, h - Math.sin(g) * k * .6], a: p(-.45), b: p(.45) }; };
