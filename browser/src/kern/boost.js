// Boosts: eigene Farben, Schrift und ausgeblendete Elemente je Website, uebersetzt in CSS.
const SCHRIFT = { serif: 'Georgia, "Iowan Old Style", serif', sans: '"Segoe UI", system-ui, sans-serif', mono: 'Consolas, "Cascadia Code", monospace', lesbar: 'Verdana, "Atkinson Hyperlegible", sans-serif' };
const sauber = s => typeof s === 'string' && s.length < 600 && !/[{}@;]|\/\*|<\//.test(s);
// Eigenes JavaScript eines Boosts, verpackt fuer eine abgeschottete Welt. Laeuft nur auf der Website, fuer die es gedacht ist.
export const boostJs = (b, host) => b && b.an !== false && b.jsAn === true && typeof b.js === 'string' && b.js.trim() ? `(async () => { if (location.hostname.replace(/^www\\./, '') !== ${JSON.stringify(host)}) return ''; try { ${b.js.slice(0, 50_000)}\n } catch (e) { console.error('pr01ect Boost', e); return String(e?.message ?? e); } return ''; })()` : '';
export function boostCss(b) {
  if (!b || b.an === false) return ''; const o = [], z = (v, a, e) => Math.min(e, Math.max(a, +v || 0));
  const f = []; if (b.dunkel) f.push('invert(.92) hue-rotate(180deg)'); if (b.ton) f.push(`hue-rotate(${z(b.ton, -180, 180)}deg)`); if (b.saettigung != null && +b.saettigung !== 100) f.push(`saturate(${z(b.saettigung, 0, 250)}%)`); if (b.kontrast != null && +b.kontrast !== 100) f.push(`contrast(${z(b.kontrast, 50, 160)}%)`);
  if (f.length) o.push(`html{filter:${f.join(' ')} !important;background:#fff}`);
  if (b.dunkel) o.push('img,video,picture,canvas,iframe,[style*="background-image"]{filter:invert(1) hue-rotate(180deg) !important}picture img{filter:none !important}');
  if (Object.hasOwn(SCHRIFT, b.schrift ?? '')) o.push(`body,p,li,a,span,div,td,th,h1,h2,h3,h4,h5,h6,blockquote,button,input,textarea{font-family:${SCHRIFT[b.schrift]} !important}`);
  const v = (b.versteckt ?? []).filter(sauber); for (const s of v) o.push(`${s}{display:none !important}`);
  if (typeof b.css === 'string' && b.css.trim()) o.push(b.css.slice(0, 50_000)); return o.join('\n');
}
