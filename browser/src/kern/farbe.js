// Farbwelten: bis zu drei Farben je Bereich werden zu einem Verlauf, auf dem Schrift lesbar bleibt.
export const FARBWELTEN = [
  ['Violett', ['#7b00ff', '#b14dff', '#5b6bff']], ['Abendrot', ['#ff5f6d', '#ffb25e', '#c44dff']], ['Nordlicht', ['#00b894', '#2f80ed', '#8e5bff']], ['Pfirsich', ['#ff8a5c', '#ffc371', '#ff6f91']],
  ['Tiefsee', ['#0f6bff', '#00a8c6', '#5538e8']], ['Wald', ['#2e9e5b', '#a3c644', '#0f8a7a']], ['Kirsche', ['#e0245e', '#ff7aa8', '#8f1fc9']], ['Schiefer', ['#59657a', '#8d9bb0', '#4d5a8f']],
];
export const weltOk = w => !!w && Array.isArray(w.farben) && w.farben.length >= 1 && w.farben.length <= 3 && w.farben.every(f => /^#[0-9a-f]{6}$/i.test(f)) && [w.korn, w.kraft].every(x => Number.isFinite(x) && x >= 0 && x <= 100) && [undefined, true, false].includes(w.verlauf);
const zahl = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = c => '#' + c.map(x => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0')).join('');
export const mische = (a, b, n) => { const x = zahl(a), y = zahl(b); return hex(x.map((c, i) => c * n + y[i] * (1 - n))); };
export const helle = h => { const [r, g, b] = zahl(h).map(c => c / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
export const kontrast = (a, b) => { const [x, y] = [helle(a), helle(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
// Einfarbiges Seitensymbol, das auf aehnlichem Grund verschwindet? Bekommt RGBA-Werte. Bunte Symbole und helle Kacheln bleiben, wie sie sind.
export function symbolton(d) {
  let voll = 0, dunkel = 0, hell = 0; for (let i = 0; i < d.length; i += 4) { const n = d[i + 3] / 255; if (n < .1) continue; const c = [d[i], d[i + 1], d[i + 2]], bunt = Math.max(...c) - Math.min(...c), l = helle(hex(c)); voll += n; if (l < .06 && bunt <= 80) dunkel += n; if (l > .75 && bunt <= 40) hell += n; }
  return !voll ? '' : dunkel / voll >= .9 ? 'nurdunkel' : hell / voll >= .9 && voll / (d.length / 4) < .8 ? 'nurhell' : '';
}
export const T_HELL = '#17151b', T2_HELL = '#5c5865', T_DUNKEL = '#f2f1f4', T2_DUNKEL = '#a8a5af';
// Neutrale Flaechen (Standard, solange ein Bereich keinen Verlauf traegt): Leiste und die hellste Flaeche, auf der Symbole stehen
export const RAND_HELL = '#ecebee', RAND_DUNKEL = '#19181c', KARTE_DUNKEL = '#1f1e23';
// Farbton 0-360, Saettigung und Helligkeit 0-1
export const ausHsl = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return hex([f(0), f(8), f(4)]); };
export const alsHsl = h => { const [r, g, b] = zahl(h).map(c => c / 255), x = Math.max(r, g, b), n = Math.min(r, g, b), d = x - n, l = (x + n) / 2; return [d ? 60 * (x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
// Lebendige Farbwelten: Farbtoene wandern mit der Uhrzeit, morgens und abends waermer, nachts kuehler. Helligkeit und Hauptfarbe bleiben, damit die Schrift lesbar bleibt.
const LAUF = [[0, -26, 1], [5, -16, 1], [7.5, 30, 1.18], [11, 5, 1], [14, -9, 1], [17, 8, 1.05], [20, 36, 1.2], [22.5, -6, 1.05], [24, -26, 1]];
export function drift(stunde) { const s = ((stunde % 24) + 24) % 24, i = LAUF.findIndex(x => x[0] > s), a = LAUF[i - 1], b = LAUF[i], n = (s - a[0]) / (b[0] - a[0]), w = n * n * (3 - 2 * n); return [a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w]; }
// Am Ende auf sRGB begrenzt: Farben knapp ausserhalb zeichnet Chromium mit manchen Grafiktreibern gelb statt hellviolett
export const wandert = (farbe, anteil, [grad, satt]) => `color(from oklch(from ${farbe} l calc(c * ${(1 + (satt - 1) * Math.abs(anteil)).toFixed(3)}) calc(h + ${(grad * anteil).toFixed(1)})) srgb clamp(0, r, 1) clamp(0, g, 1) clamp(0, b, 1))`;
// Zieht eine Farbe zu Weiss oder Schwarz, bis sie sich vom Grund genug abhebt
const hebe = (f, grund, ziel, dunkel) => { for (let i = 0; i < 40 && kontrast(f, grund) < ziel; i++) f = mische(f, dunkel ? '#ffffff' : '#000000', .93); return f; };
// a: Schrift und Linien, f: Flaechen, auf: Schrift auf f, y: gefuelltes Teil der Symbole. Die reine Farbe bleibt, wo immer sie zu sehen ist.
export const akzente = (f, dunkel) => ({ a: hebe(f, dunkel ? KARTE_DUNKEL : RAND_HELL, 4.5, dunkel), f, auf: kontrast(f, '#ffffff') >= 4 ? '#ffffff' : '#141216', y: hebe(f, dunkel ? KARTE_DUNKEL : RAND_HELL, dunkel ? 3 : 2.2, dunkel) });
export function weltFarben({ farben, kraft }, dunkel) {
  const [a, b = a, c = b] = farben, grund = dunkel ? '#0e0d10' : '#ffffff', t2 = dunkel ? T2_DUNKEL : T2_HELL, satt = f => { let n = dunkel ? .1 + kraft / 100 * .38 : .1 + kraft / 100 * .5; while (n > .04 && kontrast(mische(f, grund, n), t2) < 4.5) n -= .02; return mische(f, grund, n); };
  let akzent = a, i = 0; while (i++ < 24 && kontrast(akzent, dunkel ? satt(a) : satt(a)) < 4.5) akzent = mische(akzent, dunkel ? '#ffffff' : '#000000', .9);
  return { v1: satt(a), v2: mische(satt(b), grund, .72), v3: satt(c), ...akzente(a, dunkel), a: akzent };
}
