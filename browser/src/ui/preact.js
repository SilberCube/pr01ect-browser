// Preact und htm, dazwischen die Uebersetzung fester Texte. sprache.js liefert der Hauptprozess (null = Deutsch).
export * from './preact-kern.js'; import { h } from './preact-kern.js'; import htm from './htm.js'; import { BUCH } from './sprache.js'; import { uebersetzer } from './text.js';
export const T = uebersetzer(BUCH); const TITEL = ['title', 'aria-label', 'aria-description', 'placeholder', 'alt', 'l', 'p'], kind = c => typeof c === 'string' ? T(c) : Array.isArray(c) ? c.map(kind) : c;
export const html = htm.bind(BUCH ? (typ, a, ...k) => { if (a && !a['data-roh']) for (const t of TITEL) if (typeof a[t] === 'string') a[t] = T(a[t]); return h(typ, a, ...(a?.['data-roh'] ? k : k.map(kind))); } : h);
if (BUCH) { document.documentElement.lang = 'en'; document.title = T(document.title); for (const n of ['toLocaleDateString', 'toLocaleTimeString', 'toLocaleString']) { const o = Date.prototype[n]; Date.prototype[n] = function (_, x) { return o.call(this, 'en-GB', x); }; } }
