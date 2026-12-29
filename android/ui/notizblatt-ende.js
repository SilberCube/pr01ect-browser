
// Verbindung zum Hauptteil (android/haupt/notizen.js), haengt am Ende von notizblatt.js
let P, nr = 0; const offen = new Map(), frag = (was, name) => new Promise(ok => { offen.set(++nr, ok); P.postMessage({ frage: nr, was, name }); });
class Teile { async fetch({ kind, filename }) { const b = await frag(kind, filename); if (!b) throw Error('fehlt: ' + filename); return b; } }
addEventListener('message', e => { if (P || e.data !== 'los') return; P = e.ports[0]; P.onmessage = async ({ data: d }) => { if (d.antwort) { offen.get(d.antwort)?.(d.b); return offen.delete(d.antwort); } try { P.postMessage({ nr: d.nr, w: await blatt[d.f](d.a) }); } catch (x) { P.postMessage({ nr: d.nr, fehler: String(x?.name + ' ' + x?.message) }); } }; });
