// Boosts: eigene Farben, Schrift und ausgeblendete Elemente je Website, uebersetzt in CSS.
const SCHRIFT = { serif: 'Georgia, "Iowan Old Style", serif', sans: '"Segoe UI", system-ui, sans-serif', mono: 'Consolas, "Cascadia Code", monospace', lesbar: 'Verdana, "Atkinson Hyperlegible", sans-serif' };
const sauber = s => typeof s === 'string' && s.length < 600 && !/[{}@;]|\/\*|<\//.test(s);
// Eigenes JavaScript eines Boosts, verpackt fuer eine abgeschottete Welt. Laeuft nur auf der Website, fuer die es gedacht ist.
export const boostJs = (b, host) => b && b.an !== false && b.jsAn === true && typeof b.js === 'string' && b.js.trim() ? `(async () => { if (location.hostname.replace(/^www\\./, '') !== ${JSON.stringify(host)}) return ''; try { ${b.js.slice(0, 50_000)}\n } catch (e) { console.error('pr01ect Boost', e); return String(e?.message ?? e); } return ''; })()` : '';
// Abdunkeln: Was fuer eine Website gesetzt ist, geht vor. Sonst gilt die Einstellung fuer alle
const minuten = s => { const [h, m] = String(s).split(':'); return h * 60 + +m; };
export const abends = (von, bis, d = new Date()) => { const a = minuten(von), e = minuten(bis), j = d.getHours() * 60 + d.getMinutes(); return a === e || (a < e ? j >= a && j < e : j >= a || j < e); };
export const dunkelSonst = (e, d) => e.dunkelWann === 'immer' || e.dunkelWann === 'abends' && abends(e.dunkelVon, e.dunkelBis, d);
export const dunkelFuer = (b, e, d) => (b?.an === false ? null : b?.dunkel) ?? dunkelSonst(e, d);
export const boostLeer = w => !w || !(w.dunkel != null || w.ton || w.schrift || w.versteckt?.length || w.css?.trim() || w.js?.trim() || (w.saettigung ?? 100) != 100 || (w.kontrast ?? 100) != 100);
// e: Einstellungen. Ohne sie zaehlt nur, was in b steht
export function boostCss(b, e = null) {
  const dunkel = e ? dunkelFuer(b, e) : !!b?.dunkel && b.an !== false, um = dunkel && e?.dunkelArt !== 'dimmen', hell = !dunkel || !e ? 100 : um ? e.dunkelHell : e.dunkelDimm; if (b?.an === false || !b) { if (!dunkel) return ''; b = {}; } const o = [], z = (v, a, e) => Math.min(e, Math.max(a, +v || 0));
  const f = []; if (um) f.push('invert(.92) hue-rotate(180deg)'); if (b.ton) f.push(`hue-rotate(${z(b.ton, -180, 180)}deg)`); if (b.saettigung != null && +b.saettigung !== 100) f.push(`saturate(${z(b.saettigung, 0, 250)}%)`); if (b.kontrast != null && +b.kontrast !== 100) f.push(`contrast(${z(b.kontrast, 50, 160)}%)`); if (hell !== 100) f.push(`brightness(${z(hell, 30, 100)}%)`);
  // Gedruckt wird ohne Filter. Dialoge und Vollbild liegen ueber der Seite und bekommen vom Filter der Seite nichts ab
  if (f.length) o.push(`@media screen{html{filter:${f.join(' ')} !important;background:#fff}:modal:not(:fullscreen),:popover-open{filter:${f.join(' ')} !important}}`);
  if (um) { const B = ':is(img,video,picture,canvas,iframe,[style*="background-image"])'; o.push(`@media screen{html{scrollbar-color:#5c5c5c #161616}body{scrollbar-color:auto}${B}{filter:${e?.dunkelBilder ? 'brightness(70%) ' : ''}invert(1) hue-rotate(180deg) !important}${B} ${B},:fullscreen,:fullscreen ${B}{filter:none !important}}`); }
  if (Object.hasOwn(SCHRIFT, b.schrift ?? '')) o.push(`body,p,li,a,span,div,td,th,h1,h2,h3,h4,h5,h6,blockquote,button,input,textarea{font-family:${SCHRIFT[b.schrift]} !important}`);
  const v = (b.versteckt ?? []).filter(sauber); for (const s of v) o.push(`${s}{display:none !important}`);
  if (typeof b.css === 'string' && b.css.trim()) o.push(b.css.slice(0, 50_000)); return o.join('\n');
}
