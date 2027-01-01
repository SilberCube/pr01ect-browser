// PDF markieren, beschriften, unterschreiben und Formulare ausfuellen. Anzeige und Speichern: Mozillas pdf.js
import { html, render, T as Ue } from './preact.js'; import './farbwahl.js'; import { I, farbklasse } from './teile.js';
const { ruf } = window.pr01ect, id = new URLSearchParams(location.search).get('id'), $ = i => document.getElementById(i); document.documentElement.classList.add(farbklasse('violett'));
const p = globalThis.pdfjsLib = await import('./lib/build/pdf.min.mjs'), V = await import('./lib/web/pdf_viewer.mjs'); p.GlobalWorkerOptions.workerSrc = 'lib/build/pdf.worker.min.mjs';
const A = p.AnnotationEditorType, W = p.AnnotationEditorParamsType, FARBEN = ['#ffe066', '#b2f2bb', '#a5d8ff', '#ffc9de', '#d0b0ff'];
const S = { art: A.NONE, seite: 1, seiten: 0, farbe: FARBEN[0], stift: '#7b00ff', dicke: 3, groesse: 14, offen: false }; let doc, uhr;
const melde = (t, ms = 3500) => { $('melde').textContent = Ue(t); clearTimeout(uhr); if (ms) uhr = setTimeout(() => { $('melde').textContent = ''; }, ms); };
const bus = new V.EventBus(), links = new V.PDFLinkService({ eventBus: bus, externalLinkTarget: V.LinkTarget.BLANK, externalLinkRel: 'noopener noreferrer' }), suche = new V.PDFFindController({ eventBus: bus, linkService: links });
const viewer = new V.PDFViewer({ container: $('fall'), viewer: $('viewer'), eventBus: bus, linkService: links, findController: suche, annotationMode: p.AnnotationMode.ENABLE_FORMS, annotationEditorMode: A.NONE, annotationEditorHighlightColors: FARBEN.map((f, i) => ['yellow', 'green', 'blue', 'pink', 'violet'][i] + '=' + f).join(','), imageResourcesPath: 'lib/web/images/', l10n: new V.GenericL10n('de') }); links.setViewer(viewer);
const setze = o => { Object.assign(S, o); zeichne(); }, param = (type, value) => bus.dispatch('switchannotationeditorparams', { source: window, type, value });
const werkzeug = a => { viewer.annotationEditorMode = { mode: S.art === a ? A.NONE : a }; }, stil = () => { if (S.art === A.HIGHLIGHT) param(W.HIGHLIGHT_COLOR, S.farbe); if (S.art === A.INK) { param(W.INK_COLOR, S.stift); param(W.INK_THICKNESS, S.dicke); } if (S.art === A.FREETEXT) { param(W.FREETEXT_COLOR, S.stift); param(W.FREETEXT_SIZE, S.groesse); } };
const inhalt = async () => { viewer.annotationEditorMode = { mode: A.NONE }; await new Promise(r => setTimeout(r, 60)); return doc.annotationStorage.size ? doc.saveDocument() : doc.getData(); };
async function sichern(wahl) { try { const b = await inhalt(), r = await ruf('pdfSichern', id, b, wahl); if (r?.fehler) return melde(r.fehler, 6000); if (r) { setze({ offen: false }); melde(`Gespeichert: ${r.name}`); } } catch (e) { console.error(e); melde('Das Speichern hat nicht geklappt.', 6000); } }
const T = (a, n, l) => html`<button class=${'t ' + (S.art === a ? 'an' : '')} aria-pressed=${S.art === a} onClick=${() => werkzeug(a)}><${I} n=${n} />${l}</button>`, K = (n, l, f) => html`<button class="t" title=${l} aria-label=${l} onClick=${f}><${I} n=${n} /></button>`;
function zeichne() {
  render(html`${T(A.HIGHLIGHT, 'marker', 'Markieren')}${T(A.FREETEXT, 'text', 'Text')}${T(A.INK, 'pinsel', 'Zeichnen')}${T(A.STAMP, 'bild', 'Bild')}
    ${S.art === A.HIGHLIGHT && FARBEN.map(f => html`<button class=${'farbe ' + (S.farbe === f ? 'an' : '')} style=${'background:' + f} aria-label=${'Farbe ' + f} onClick=${() => { setze({ farbe: f }); stil(); }}></button>`)}
    ${[A.INK, A.FREETEXT].includes(S.art) && html`<input type="color" aria-label="Farbe" value=${S.stift} onInput=${e => { setze({ stift: e.target.value }); stil(); }} /><input type="range" aria-label=${S.art === A.INK ? 'Strichstärke' : 'Schriftgröße'} min=${S.art === A.INK ? 1 : 8} max=${S.art === A.INK ? 20 : 48} value=${S.art === A.INK ? S.dicke : S.groesse} onInput=${e => { setze(S.art === A.INK ? { dicke: +e.target.value } : { groesse: +e.target.value }); stil(); }} />`}
    <span class="luecke"></span><input type="number" aria-label="Seite" min="1" max=${S.seiten} value=${S.seite} onChange=${e => { viewer.currentPageNumber = Math.max(1, Math.min(S.seiten, +e.target.value || 1)); }} /><span>von ${S.seiten}</span>${K('minus', 'Kleiner', () => viewer.decreaseScale())}${K('plus', 'Größer', () => viewer.increaseScale())}
    <button class="leicht" onClick=${async () => ruf('pdfDrucken', id, await inhalt())}>Drucken</button><button class="leicht" onClick=${() => sichern(true)}>Speichern unter</button><button class=${S.offen ? 'voll' : 'leicht'} onClick=${() => sichern(false)}>Speichern</button>`, $('leiste'));
}
bus.on('pagesinit', () => { viewer.currentScaleValue = 'auto'; }); bus.on('pagechanging', e => setze({ seite: e.pageNumber })); bus.on('annotationeditormodechanged', e => { setze({ art: e.mode }); stil(); });
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (e.ctrlKey && !e.altKey && k === 's') { e.preventDefault(); sichern(e.shiftKey); } });
addEventListener('beforeunload', e => { if (S.offen) e.preventDefault(); });
zeichne(); const x = id && await ruf('pdfHolen', id);
if (!x) melde('Dieses PDF ist nicht mehr geladen. Öffne die Datei noch einmal und wähle dort „PDF bearbeiten“.', 0);
else {
  document.title = x.name; const auf = p.getDocument({ data: new Uint8Array(x.b), cMapUrl: 'pr01ect://pdf/lib/cmaps/', cMapPacked: true, standardFontDataUrl: 'pr01ect://pdf/lib/standard_fonts/', wasmUrl: 'pr01ect://pdf/lib/wasm/', iccUrl: 'pr01ect://pdf/lib/iccs/', enableXfa: false, isEvalSupported: false });
  auf.onPassword = (setz, grund) => { const w = prompt(Ue(grund === 2 ? 'Das Passwort war falsch. Noch einmal:' : 'Dieses PDF ist mit einem Passwort geschützt:')); if (w === null) { auf.destroy(); melde('Ohne Passwort lässt sich dieses PDF nicht öffnen.', 0); } else setz(w); };
  try { doc = await auf.promise; links.setDocument(doc); suche.setDocument(doc); viewer.setDocument(doc); setze({ seiten: doc.numPages }); doc.annotationStorage.onSetModified = () => setze({ offen: true }); window.pdfTest = { viewer, doc, A }; } catch (e) { console.error(e); melde('Dieses PDF ist beschädigt oder nicht lesbar.', 0); }
}
