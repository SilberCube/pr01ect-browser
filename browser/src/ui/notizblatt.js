// Zeichnet PDF-Blaetter fuers Notizbuch. Laeuft in einem versteckten Fenster ohne Bruecke: Ein boesartiges PDF erreicht hier nichts.
import * as p from './lib/build/pdf.min.mjs'; p.GlobalWorkerOptions.workerSrc = 'lib/build/pdf.worker.min.mjs'; let doc;
const FEIN = 220 / 72, GRENZE = 12e6, r4 = v => Math.round(v * 1e4) / 1e4, alsText = b => new Promise((gut, schlecht) => { const l = new FileReader(); l.onload = () => gut(l.result.split(',')[1]); l.onerror = schlecht; l.readAsDataURL(b); }), form = (c, a, q) => new Promise(r => c.toBlob(r, a, q));
globalThis.blatt = {
  async auf(i) { const r = await fetch('datei?i=' + encodeURIComponent(i)); if (!r.ok) throw Error('weg'); const wo = s => new URL('lib/' + s, location.href).href; doc = await p.getDocument({ data: new Uint8Array(await r.arrayBuffer()), cMapUrl: wo('cmaps/'), cMapPacked: true, standardFontDataUrl: wo('standard_fonts/'), wasmUrl: wo('wasm/'), iccUrl: wo('iccs/'), enableXfa: false, isEvalSupported: false }).promise; return doc.numPages; },
  // Womit faengt es an, quer oder hoch, wie lang: fuer moodle.js
  async kopf() { let t = '', quer = false; for (let n = 1; n <= Math.min(2, doc.numPages) && t.length < 20; n++) { const s = await doc.getPage(n), v = s.getViewport({ scale: 1 }); quer = v.width > v.height; t += (await s.getTextContent()).items.map(x => x.str ?? '').join(' ').replace(/\s+/g, ' ').trim().slice(0, 600); } return { kopf: t.slice(0, 600), quer, seiten: doc.numPages }; },
  async seite(n) {
    const s = await doc.getPage(n), v = s.getViewport({ scale: 1 }), m = Math.min(FEIN, Math.sqrt(GRENZE / (v.width * v.height))), c = document.createElement('canvas'), g = s.getViewport({ scale: m }); c.width = Math.round(g.width); c.height = Math.round(g.height); await s.render({ canvasContext: c.getContext('2d', { alpha: false }), canvas: c, viewport: g, background: '#fff', intent: 'print' }).promise;
    let b = await form(c, 'image/png'); if (b.size > 2.5e6) b = await form(c, 'image/jpeg', .92); const o = [];
    // Woerter samt Lage, damit Suche und PDF-Export den Text kennen. Schraeg stehendes bleibt weg.
    for (const t of (await s.getTextContent()).items) { if (!t.str?.trim() || !t.width) continue; const [a, d, , , x, y] = p.Util.transform(v.transform, t.transform), gr = Math.hypot(a, d); if (Math.abs(d) > gr * .1 || a < 0) continue; const je = t.width / t.str.length; for (const w of t.str.matchAll(/\S+/g)) if (o.length < 8000) { const h = gr / .9; o.push([w[0], r4((x + w.index * je) / v.width), r4((y - h * .8) / v.height), r4(w[0].length * je / v.width), r4(h / v.height)]); } }
    s.cleanup(); return { b: await alsText(b), w: Math.round(v.width * 100) / 100, h: Math.round(v.height * 100) / 100, o };
  },
};
