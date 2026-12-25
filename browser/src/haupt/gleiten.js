// Bewegt Webseiten-Flaechen selbst, Bild fuer Bild. Electrons eigene Animation (setBounds mit "animate") versetzt den Inhalt doppelt,
// sobald sich Platz und Groesse zugleich aendern, und zeichnet nur, was beim Start schon sichtbar war (gemessen mit Electron 45.8).
// Darum: Die Seite bekommt sofort ihre groessere Ausdehnung, bricht also nur einmal um, und wird dann nur noch verschoben.
import { nativeTheme } from 'electron';
const laeuft = new Map(), gleich = (a, b) => a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
export const KOMMT = p => 1 - (1 - p) ** 2, GEHT = p => p * p, NORMAL = 200, RUHIG = 320;   // KOMMT entspricht --mit, GEHT --mitweg in basis.css
export function halt(view) { const g = laeuft.get(view); if (g) { clearTimeout(g.uhr); laeuft.delete(view); } return g; }
// Setzt sofort. Gleitet die Flaeche gerade dorthin, darf sie ankommen.
export function stelle(view, nach) { const g = laeuft.get(view); if (g && gleich(g.nach, nach)) return; halt(view); view.setBounds(nach); }
export function gleite(view, nach, { von, ms = NORMAL, kurve = KOMMT, warte = 0, fertig } = {}) {
  const alt = laeuft.get(view); if (alt && gleich(alt.nach, nach)) return; halt(view); const a = von ?? view.getBounds(), ende = () => { laeuft.delete(view); try { view.setBounds(nach); } catch {} fertig?.(); };
  if (nativeTheme.prefersReducedMotion || gleich(a, nach) || !a.width || !a.height) return ende();
  // Bleibt die linke Kante stehen, waechst oder schrumpft die Flaeche an der rechten; sonst wird nur geschoben
  const fest = a.x === nach.x && a.y === nach.y, w = Math.max(a.width, nach.width), h = Math.max(a.height, nach.height), g = { nach }, t0 = performance.now() + warte; laeuft.set(view, g);
  const bild = () => { const p = Math.max(0, Math.min(1, (performance.now() - t0) / ms)), k = kurve(p), m = (x, y) => Math.round(x + (y - x) * k); if (p === 1) return ende(); try { view.setBounds({ x: m(a.x, nach.x), y: m(a.y, nach.y), width: fest ? m(a.width, nach.width) : w, height: fest ? m(a.height, nach.height) : h }); } catch { laeuft.delete(view); return fertig?.(); } g.uhr = setTimeout(bild, 6); }; bild();
}
