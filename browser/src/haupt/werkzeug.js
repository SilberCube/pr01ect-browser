// Werkzeugseiten: PDF markieren und ausfuellen (pr01ect://pdf), Bildschirmfoto bearbeiten (pr01ect://foto)
import { app, clipboard, dialog, nativeImage } from 'electron'; import fs from 'node:fs'; import path from 'node:path'; import { randomUUID } from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { dateiname } from '../kern/datei.js';
const GRENZE = 300e6, istPdf = b => b.subarray(0, 1024).includes('%PDF-');
export function werkzeugEin(L) {
  const ablage = L.ablage = new Map(), wc = f => f.aktiv && L.ansichten.wc(f.aktiv);                    // Inhalte warten hier, bis die Seite sie abholt
  const lege = x => { const id = randomUUID().slice(0, 12); ablage.set(id, x); while (ablage.size > 12) ablage.delete(ablage.keys().next().value); return id; }, meins = (l, id, art) => { const x = ablage.get(String(id)); return x?.art === art ? x : null; };
  const ziel = async (l, vorschlag, art) => { const r = await dialog.showSaveDialog(L.fensterVon(l.id)?.win, { defaultPath: vorschlag, filters: [{ name: art.toUpperCase(), extensions: [art] }] }); return r.canceled ? null : r.filePath; };
  const jetzt = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}.${z(d.getMinutes())}.${z(d.getSeconds())}`; };
  // Das PDF im aktuellen Tab, so wie es der Server geschickt hat
  L.holePdf = async f => {
    const w = wc(f), l = w && L.ansichten.lauf(f.aktiv); if (!w || l.intern) return; const url = w.getURL();
    if (await w.executeJavaScript('document.contentType').catch(() => '') !== 'application/pdf') return f.meldung('In diesem Tab ist kein PDF geöffnet.');
    let b, pfad = null; try { if (url.startsWith('file:')) { pfad = fileURLToPath(url.split(/[?#]/)[0]); if (fs.statSync(pfad).size > GRENZE) throw Error('zu gross'); b = fs.readFileSync(pfad); } else { const r = await w.session.fetch(url, { credentials: 'include' }); if (!r.ok || +r.headers.get('content-length') > GRENZE) throw Error('Antwort ' + r.status); b = Buffer.from(await r.arrayBuffer()); } if (!istPdf(b)) throw Error('kein PDF'); }
    catch (e) { console.error('PDF holen:', e.message); return f.meldung('Dieses PDF ließ sich nicht holen. Speichere es und öffne die Datei.'); }
    const name = dateiname(pfad ? path.basename(pfad) : decodeURIComponent(new URL(url).pathname.split('/').pop() || 'Dokument.pdf').replace(/(\.pdf)?$/i, '.pdf')); return { b, name, pfad, profil: l.profil };
  };
  Object.assign(L.a, {
    async pdfBearbeiten(f) { const x = await L.holePdf(f); if (x) return L.oeffne('pr01ect://pdf/?id=' + lege({ art: 'pdf', ...x }), { von: f.aktiv, fenster: f }); },
    async fotoBearbeiten(f) { const w = wc(f); if (!w) return; const b = (await w.capturePage()).toPNG(); L.oeffne('pr01ect://foto/?id=' + lege({ art: 'foto', b, url: f.ktx.privat ? '' : w.getURL() }), { von: f.aktiv, fenster: f }); },
    fotoOeffnen(f, p) { if (p !== L.letztesFoto) return; L.oeffne('pr01ect://foto/?id=' + lege({ art: 'foto', b: fs.readFileSync(p) }), { von: f.aktiv, fenster: f }); },
  });
  Object.assign(L.s, {
    pdfHolen(l, id) { const x = meins(l, id, 'pdf'); return x && { b: x.b, name: x.name }; },
    async pdfSichern(l, id, b, wahl) {
      const x = meins(l, id, 'pdf'); b = Buffer.from(b ?? []); if (!x || !istPdf(b)) return null; const p = !wahl && x.gesichert ? x.gesichert : await ziel(l, x.pfad ?? path.join(L.einst.downloadOrt || app.getPath('downloads'), x.name), 'pdf'); if (!p) return null;
      const t = p + '.pr01ect-neu'; try { fs.writeFileSync(t, b); fs.renameSync(t, p); } catch (e) { fs.rmSync(t, { force: true }); return { fehler: e.code === 'EBUSY' || e.code === 'EPERM' ? 'Die Datei ist gerade in einem anderen Programm offen.' : 'Die Datei ließ sich nicht schreiben.' }; } x.gesichert = p; x.b = b; return { name: path.basename(p) };   // erst neben die Datei schreiben: nie ein halbes PDF
    },
    async pdfDrucken(l, id, b) { const x = meins(l, id, 'pdf'); b = Buffer.from(b ?? []); if (!x || !istPdf(b)) return; const o = path.join(app.getPath('temp'), 'pr01ect-Druck'); fs.mkdirSync(o, { recursive: true, mode: 0o700 }); const p = path.join(o, `${randomUUID().slice(0, 6)} ${x.name}`); fs.writeFileSync(p, b); L.oeffne(L.dateiUrl(p), { von: l.id }); },
    fotoHolen(l, id) { return meins(l, id, 'foto')?.b ?? null; }, fotoKopieren(l, b) { const i = nativeImage.createFromBuffer(Buffer.from(b)); if (i.isEmpty()) return false; clipboard.writeImage(i); return true; },
    async fotoSichern(l, b) { b = Buffer.from(b); if (nativeImage.createFromBuffer(b).isEmpty()) return null; const p = await ziel(l, path.join(L.einst.downloadOrt || app.getPath('downloads'), `Bildschirmfoto ${jetzt()}.png`), 'png'); if (!p) return null; fs.writeFileSync(p, b); return path.basename(p); },
  });
  L.dateiUrl = p => new URL('file://' + (process.platform === 'win32' ? '/' : '') + p.replace(/\\/g, '/').split('/').map((x, i) => i === 0 && /^\w:$/.test(x) ? x : encodeURIComponent(x)).join('/')).href;
}
// Dateien der PDF-Bibliothek, nur diese Ordner und Arten
const LIB = path.join(import.meta.dirname, '../../node_modules/pdfjs-dist');
export function pdfDatei(weg) { const m = /^\/lib\/((?:build|web|web\/images|cmaps|standard_fonts|wasm|iccs)\/[\w.@+-]+\.(?:mjs|css|svg|gif|bcmap|ttf|pfb|wasm|js|icc))$/.exec(weg); return m && !m[1].includes('..') ? path.join(LIB, m[1]) : null; }
