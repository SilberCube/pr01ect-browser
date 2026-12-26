// Weiche Listen: Neue Zeilen blenden ein, entfernte aus, alle anderen gleiten an ihren Platz. Nur transform und opacity, damit nichts ruckelt.
import { html, useLayoutEffect, useRef, useState } from './preact.js';
export const ruhig = matchMedia('(prefers-reduced-motion:reduce)'), KURVE = 'cubic-bezier(.22,.9,.28,1)', WEG = 'cubic-bezier(.4,0,1,1)', NORMAL = 200, RAUS = 140;   // wie --weich, --weg, --normal und --raus in basis.css
export function Bewegt({ klasse, wer, children }) {
  const r = useRef(), geister = useRef(), war = useRef({ wer: null, m: new Map() });
  useLayoutEffect(() => {
    const m = new Map(), alt = war.current; for (const e of r.current.querySelectorAll('[data-k]')) m.set(e.dataset.k, { e, o: e.offsetTop, h: e.offsetHeight }); war.current = { wer, m };
    if (alt.wer !== wer || ruhig.matches || document.hidden) return; let n = 0; const oben = r.current.scrollTop - 60, unten = oben + r.current.clientHeight + 120, da = x => x.o > oben && x.o < unten;
    for (const [k, x] of m) { const a = alt.m.get(k); if (!a) { if (da(x) && n++ < 24) x.e.animate([{ opacity: 0, transform: 'translateY(-6px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: NORMAL, easing: KURVE }); } else if (a.o !== x.o && (da(a) || da(x))) { const jetzt = new DOMMatrixReadOnly(getComputedStyle(x.e).transform).m42; for (const y of x.e.getAnimations()) if (y.id === 'gleiten') y.cancel(); x.e.animate([{ transform: `translateY(${a.o + jetzt - x.o}px)` }, { transform: 'none' }], { duration: NORMAL, easing: KURVE, id: 'gleiten' }); } }
    for (const [k, x] of alt.m) if (!m.has(k) && k[0] !== '_' && da(x) && n++ < 24 && !x.e.isConnected) { const g = x.e.cloneNode(true); for (const y of [g, ...g.querySelectorAll('[data-tab],[id],[role]')]) for (const a of ['data-tab', 'data-k', 'id', 'role', 'tabindex']) y.removeAttribute(a); g.className += ' geist'; g.style.top = x.o + 'px'; geister.current.append(g); g.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateX(-14px)' }], { duration: RAUS, easing: WEG, fill: 'forwards' }).finished.catch(() => {}).then(() => g.remove()); }
  });
  return html`<div class=${klasse} ref=${r}>${children}<div class="geister" aria-hidden="true" ref=${geister} /></div>`;
}
// Setzt ein schon verschobenes Element optisch an den alten Platz und laesst es von dort gleiten, auch mitten in einer Bewegung
export function ruecke(e, d) { if (ruhig.matches || document.hidden) return; const jetzt = new DOMMatrixReadOnly(getComputedStyle(e).transform).m42; for (const y of e.getAnimations()) if (y.id === 'ruecken') y.cancel(); e.animate([{ transform: `translateY(${d + jetzt}px)` }, { transform: 'none' }], { duration: NORMAL, easing: KURVE, id: 'ruecken' }); }
// Was aus der Liste faellt, bleibt noch kurz stehen und blendet aus, statt zu verschwinden
export function Nach({ l, k, z }) {
  const war = useRef([]), [, neu] = useState(0), da = new Set(l.map(k)); for (const x of war.current) if (!da.has(k(x.e)) && !x.weg) { x.weg = ruhig.matches ? 1 : performance.now() + NORMAL; setTimeout(() => neu(n => n + 1), NORMAL + 10); }
  const alt = war.current.filter(x => x.weg && !da.has(k(x.e)) && x.weg > performance.now()); war.current = [...l.map(e => ({ e })), ...alt]; return war.current.map(x => z(x.e, x.weg ? 'weg' : ''));
}
