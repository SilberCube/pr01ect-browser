// Vorschlagsliste an einem Eingabefeld
import { html, render } from './preact.js'; import { I, farbklasse, farbstil } from './teile.js';
const N = { login: 'schluessel', entsperren: 'schluessel', erzeugt: 'blitz', code: 'uhr', adresse: 'haus', karte: 'karte' };
document.addEventListener('contextmenu', e => e.preventDefault());
const L = document.getElementById('l'); L.className = 'weg'; window.pr01ect.auf('ereignis', d => { L.className = d ? '' : 'weg'; if (!d) return; document.documentElement.className = (d.dunkel ? 'dunkel ' : '') + farbklasse(d.farbe); document.documentElement.style.cssText = farbstil(d.farbe); render(d.eintraege.map((e, i) => html`<li key=${i} role="option" aria-selected=${i === d.an} class=${i === d.an ? 'an' : ''} onMouseDown=${x => x.preventDefault()} onClick=${() => window.pr01ect.ruf('waehle', i)}><${I} n=${N[e.was]} /><div><b data-roh>${e.titel}</b><small>${e.unter}</small></div></li>`), document.getElementById('l')); });
