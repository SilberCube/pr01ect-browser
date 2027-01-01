// Eigene Farbauswahl statt Chromiums Fenster. Wer eine freie Farbe braucht, schreibt weiter <input type="color"> und bekommt wie gewohnt
// input (waehrend des Ziehens) und change (wenn die Farbe steht). Dieses Modul faengt nur den Klick darauf ab.
import { T } from './preact.js';
const klemme = (v, a, b) => Math.max(a, Math.min(b, v)), zwei = v => Math.round(klemme(v, 0, 1) * 255).toString(16).padStart(2, '0');
export const ausHsv = (h, s, v) => '#' + [5, 3, 1].map(n => { const q = (n + h / 60) % 6; return zwei(v - v * s * Math.max(0, Math.min(q, 4 - q, 1))); }).join('');
export const alsHsv = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), v = Math.max(r, g, b), d = v - Math.min(r, g, b); return [d ? 60 * (v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, v ? d / v : 0, v]; };
// OKLCH nach sRGB. Was ausserhalb liegt, verliert Saettigung statt Farbton
const ausOklch = (L, C, H) => { const w = H * Math.PI / 180; for (let c = C; ; c -= .004) {
  const a = Math.max(0, c) * Math.cos(w), b = Math.max(0, c) * Math.sin(w), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  const r = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
  if (c <= 0 || r.every(v => v > -.0005 && v < 1.0005)) return '#' + r.map(v => zwei(v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)).join('');
} };
const TOENE = [['Rot', 22], ['Orange', 50], ['Gelb', 85], ['Hellgrün', 125], ['Grün', 155], ['Türkis', 195], ['Hellblau', 240], ['Blau', 265], ['Violett', 295], ['Pink', 350]], STUFEN = [[.93, .05], [.84, .1], [.73, .16], [.61, .22], [.49, .26], [.36, .18]];
// Zehn Spalten: eine Zeile Grau, sechs Zeilen Farbe von hell nach dunkel; #7b00ff steht genau so darin
export const PALETTE = [...Array.from({ length: 10 }, (_, i) => i === 0 ? ['#ffffff', 'Weiß'] : i === 9 ? ['#000000', 'Schwarz'] : [ausOklch(1 - i * .092, .006, 295), 'Grau', i]), ...STUFEN.flatMap(([l, c], z) => TOENE.map(([n, h]) => [z === 4 && n === 'Violett' ? '#7b00ff' : ausOklch(l, c, h), n, z + 1]))];
const MERK = 'farben-zuletzt', gueltig = c => /^#[0-9a-f]{6}$/.test(c), zuletzt = () => { try { return JSON.parse(localStorage.getItem(MERK)).filter(gueltig).slice(0, 5); } catch { return []; } };
const PIPETTE = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path class="y" d="M14 3.5L20.5 10L17.5 13L11 6.5Z"/><path d="M12.5 8L4 16.500V20H7.500L16 11.500"/></svg>';
let offen = null;

function oeffne(feld, tastatur) {
  const e = document.createElement('div'), q = s => e.querySelector(s), war = feld.value, nr = offen = { feld, e };
  let f = war, [h, s, v] = alsHsv(f), auswahl = null;
  const knopf = ([c, n, i]) => `<button type="button" data-c="${c}" style="background:${c}" aria-label="${T(n)}${i ? ' ' + i : ''}"></button>`, letzte = zuletzt();
  e.className = 'farbwahl'; e.popover = 'manual'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', T('Eigene Farbe'));
  e.innerHTML = `<div class="um" role="tablist"><button type="button" role="tab" data-um="pal">${T('Palette')}</button><button type="button" role="tab" data-um="misch">${T('Mischen')}</button></div>
    <div class="pal" role="group" aria-label="${T('Palette')}">${PALETTE.map(knopf).join('')}</div>
    <div class="misch"><div class="sv" tabindex="0" role="slider" aria-label="${T('Sättigung und Helligkeit')}"><i></i></div><div class="ton" tabindex="0" role="slider" aria-label="${T('Farbton')}" aria-valuemin="0" aria-valuemax="360"><i></i></div></div>
    <div class="wert"><i></i><input class="hex" aria-label="${T('Farbwert')}" spellcheck="false" autocomplete="off" maxlength="7">${window.EyeDropper ? `<button type="button" class="pip" title="${T('Farbe vom Bildschirm nehmen')}" aria-label="${T('Farbe vom Bildschirm nehmen')}">${PIPETTE}</button>` : ''}</div>
    ${letzte.length ? `<div class="zul" role="group" aria-label="${T('Zuletzt')}"><small>${T('Zuletzt')}</small>${letzte.map(c => `<button type="button" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>` : ''}`;

  const male = () => {
    const hex = q('.hex'); q('.wert i').style.background = f; hex.value = f.toUpperCase(); hex.removeAttribute('aria-invalid');
    for (const b of e.querySelectorAll('[data-c]')) { b.classList.toggle('an', b.dataset.c === f); b.setAttribute('aria-pressed', b.dataset.c === f); }
    const voll = ausHsv(h % 360, 1, 1), sv = q('.sv'), ton = q('.ton'); sv.style.setProperty('--ton', voll); sv.firstChild.style.cssText = `left:${s * 100}%;top:${(1 - v) * 100}%;background:${f}`; ton.firstChild.style.cssText = `left:calc(11px + (100% - 22px)*${h / 360});background:${voll}`;
    sv.setAttribute('aria-valuenow', Math.round(s * 100)); sv.setAttribute('aria-valuetext', `${Math.round(s * 100)} %, ${Math.round(v * 100)} %`); ton.setAttribute('aria-valuenow', Math.round(h));
  };
  const melde = (...arten) => { if (!feld.isConnected) return; feld.value = f; for (const a of arten) feld.dispatchEvent(new Event(a, { bubbles: true })); };
  const setze = c => { f = c; const n = alsHsv(c); if (n[1] && n[2]) h = n[0]; s = n[1]; v = n[2]; male(); melde('input', 'change'); };
  const mische = () => { f = ausHsv(h % 360, s, v); male(); };
  const um = a => { for (const x of ['pal', 'misch']) { q('.' + x).hidden = x !== a; q(`[data-um=${x}]`).setAttribute('aria-selected', x === a); } };
  for (const b of e.querySelectorAll('[data-um]')) b.onclick = () => um(b.dataset.um);

  const zug = (el, tu, tasten) => {
    const los = x => { const r = el.getBoundingClientRect(); tu(klemme((x.clientX - r.left) / r.width, 0, 1), klemme((x.clientY - r.top) / r.height, 0, 1)); mische(); melde('input'); }; let zieht = false;
    el.onpointerdown = x => { if (x.button) return; zieht = true; el.setPointerCapture(x.pointerId); los(x); }; el.onpointermove = x => zieht && los(x); el.onpointerup = el.onpointercancel = () => { if (zieht) { zieht = false; melde('change'); } };
    el.addEventListener('keydown', x => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[x.key]; if (d) { x.preventDefault(); tasten(...d); mische(); melde('input', 'change'); } });
  };
  zug(q('.sv'), (x, y) => { s = x; v = 1 - y; }, (x, y) => { s = klemme(s + x * .02, 0, 1); v = klemme(v + y * .02, 0, 1); });
  zug(q('.ton'), x => { h = x * 360; }, (x, y) => { h = klemme(h + (x || y) * 4, 0, 360); });
  e.addEventListener('click', x => { const c = x.target.closest('[data-c]')?.dataset.c; if (c) setze(c); });

  // Der Farbwert gilt mit Enter oder beim Verlassen. Vorher kommt eine markierte Textstelle zurueck, damit sie die Farbe bekommt
  const hex = q('.hex'), gelesen = () => { const t = hex.value.trim().replace(/^#?/, '#').toLowerCase(); return gueltig(t) ? t : null; };
  hex.oninput = () => { const t = gelesen(); hex.toggleAttribute('aria-invalid', !t); if (!t) hex.setAttribute('aria-invalid', 'true'); else q('.wert i').style.background = t; };
  let nimmt = false; const nimm = () => { if (nimmt) return; const t = gelesen(), a = auswahl; auswahl = null; if (a?.el.isConnected) { nimmt = true;   /* focus() loest hier noch einmal change aus */ a.el.focus({ preventScroll: true }); const g = getSelection(); g.removeAllRanges(); g.addRange(a.r); nimmt = false; } if (t && t !== f) setze(t); else male(); };
  hex.onpointerdown = () => { const g = getSelection(), el = document.activeElement; if (el?.isContentEditable && g.rangeCount) auswahl = { el, r: g.getRangeAt(0).cloneRange() }; };
  hex.onchange = nimm; hex.addEventListener('keydown', x => { if (x.key === 'Enter') { x.preventDefault(); nimm(); } });
  if (q('.pip')) q('.pip').onclick = async () => { try { const { sRGBHex } = await new EyeDropper().open(); if (offen === nr) setze(sRGBHex.toLowerCase()); } catch { /* abgebrochen */ } };

  // Der Fokus bleibt, wo er war (markierter Text im Notizbuch), und Tasten hier drin gehen die Seite nichts an
  e.addEventListener('mousedown', x => { if (x.target !== hex) x.preventDefault(); }); e.addEventListener('keydown', x => x.stopPropagation());
  nr.zu = () => { if (document.activeElement === hex) nimm(); offen = null; const drin = e.contains(document.activeElement); e.remove(); if (drin && feld.isConnected) feld.focus({ preventScroll: true }); if (f !== war) try { localStorage.setItem(MERK, JSON.stringify([f, ...zuletzt().filter(c => c !== f)].slice(0, 5))); } catch { /* nur Bequemlichkeit */ } };
  um('pal'); male(); document.body.append(e); e.showPopover?.();
  const a = feld.getBoundingClientRect(), b = e.offsetWidth, t = e.offsetHeight, unten = a.bottom + 10, m = feld.closest('.auswahl')?.getBoundingClientRect(), neben = m && (m.right + b + 16 <= innerWidth ? m.right + 8 : m.left - b - 8);
  if (neben >= 8) { e.style.left = neben + 'px'; e.style.top = klemme(m.top, 8, Math.max(8, innerHeight - t - 8)) + 'px'; }   // aus einem Menue heraus daneben, damit es lesbar bleibt
  else { e.style.left = klemme(a.left + a.width / 2 - b / 2, 8, Math.max(8, innerWidth - b - 8)) + 'px'; e.style.top = (unten + t <= innerHeight - 8 ? unten : a.top - t - 10 >= 8 ? a.top - t - 10 : Math.max(8, innerHeight - t - 8)) + 'px'; }
  if (tastatur) (q('.pal .an') ?? q('.pal button')).focus();
}

const zu = () => offen?.zu();
const klick = (f, tastatur) => { const war = offen?.feld; zu(); if (war !== f) oeffne(f, tastatur); }, istFeld = e => e.target.matches?.('input[type=color]');
addEventListener('click', e => { if (istFeld(e)) { e.preventDefault(); klick(e.target); } }, true);
addEventListener('pointerdown', e => {
  if (!offen || offen.e.contains(e.target) || offen.feld === e.target || [...offen.feld.labels ?? []].some(l => l.contains(e.target))) return;
  zu(); if (e.target.classList?.contains('grund')) addEventListener('mousedown', x => x.stopImmediatePropagation(), { capture: true, once: true });   // erst die Farbauswahl schliessen, nicht gleich den Dialog dahinter
}, true);
addEventListener('keydown', e => { if (offen && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); zu(); } else if (istFeld(e) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) klick(e.target, true); } }, true);
addEventListener('resize', zu);
