// Rahmen um die schwebende Karte: abgedunkelte Seite und drei Knoepfe
import { html, render } from './preact.js'; import { I, faerbe, host } from './teile.js'; const { ruf, auf } = window.pr01ect; let r = null, w = document.getElementById('app');
const Kn = ({ n, l, f }) => html`<button title=${l} aria-label=${l} onClick=${f}><${I} n=${n} /></button>`;
auf('zustand', z => { faerbe(z.fenster, z.bereiche, z.stunde); const p = z.peek; r = p?.r ?? r; if (!r) return;
  render(html`<div class="dunst ${p ? '' : 'weg'}" onMouseDown=${e => e.target === e.currentTarget && ruf('peekZu')} onKeyDown=${e => e.key === 'Escape' && ruf('peekZu')}><div class="schein" style=${`left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px`}>${p?.fehler && html`<div role="alert"><h2>Die Seite lässt sich hier nicht zeigen</h2><p>${host(p.url)}</p><button class="voll" onClick=${() => ruf('peekTab')}>Als Tab öffnen</button></div>`}</div>
    <div class="knoepfe" style=${`left:${r.x + r.width + 12}px;top:${r.y}px`}><${Kn} n="x" l="Schließen (Strg+W)" f=${() => ruf('peekZu')} /><${Kn} n="fenster" l="Als Tab öffnen" f=${() => ruf('peekTab')} /><${Kn} n="teilen" l="Daneben legen" f=${() => ruf('peekTab', true)} /></div></div>`, w); });
ruf('zustand');
