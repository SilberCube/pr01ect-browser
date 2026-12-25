// Ersatz fuer den Electron-Teil von web.cjs in der eingebauten Erweiterung: gleiche Kanaele, anderer Weg
const hoert = new Map(), warten = new Map(); let nr = 0, port = null; const stau = [];
export const zustand = { politik: null, link: () => false }, sag = d => { if (port) port.postMessage({ j: JSON.stringify(d) }); else stau.push(d); };
export const setzePort = p => { port = p; if (p) for (const d of stau.splice(0)) p.postMessage({ j: JSON.stringify(d) }); };
export const empfang = d => { if (d.kanal) for (const f of hoert.get(d.kanal) ?? []) f({}, d.d); else if (d.ruf) { const o = warten.get(d.ruf); warten.delete(d.ruf); d.fehler ? o?.nein(Error(d.fehler)) : o?.ok(d.wert); } };
export const ipcRenderer = { send: (kanal, ...a) => sag({ kanal, a }), invoke: (kanal, ...a) => new Promise((ok, nein) => { warten.set(++nr, { ok, nein }); sag({ kanal, a, ruf: nr }); }), on(k, f) { if (!hoert.has(k)) hoert.set(k, []); hoert.get(k).push(f); }, sendSync: (k, ...a) => k === 'web:link' ? zustand.link(...a) : k === 'web:start' ? { skripte: [], passkeys: true } : null };
export const webFrame = { executeJavaScript: async () => {} };
// Passkeys: Der Teil in der Welt der Seite (schluessel.js) spricht ueber Ereignisse mit uns
export const contextBridge = { executeInMainWorld({ args: [ruf, stopp] }) { document.addEventListener('pr01ect-pk', e => { let d; try { d = JSON.parse(e.detail); } catch { return; } if (d.stopp !== undefined) return stopp(d.stopp); const gib = r => document.dispatchEvent(new CustomEvent('pr01ect-pk-' + d.id, { detail: JSON.stringify(r) })); if (zustand.politik && !zustand.politik.passkeys) return gib({ nativ: true }); ruf(d.was, d.d).then(r => gib(r ?? { nativ: true }), () => gib({ nativ: true })); }); } };
