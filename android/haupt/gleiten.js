// Webseiten bewegt auf dem Handy Android selbst (Flaeche verschieben kostet nichts, Umbrechen schon)
import { nativeTheme } from 'electron'; import { ruf } from '../schicht/nativ.js';
export const KOMMT = p => 1 - (1 - p) ** 2, GEHT = p => p * p, NORMAL = 200, RUHIG = 320, halt = () => {}, stelle = (v, n) => v.setBounds(n);
export function gleite(view, nach, { von, ms = NORMAL, kurve = KOMMT, warte = 0, fertig } = {}) {
  if (!view.seite || nativeTheme.prefersReducedMotion || !von && kurve !== GEHT) { view.setBounds(nach); return fertig?.(); } const alt = view.getBounds();
  if (von) { view.setBounds(nach); requestAnimationFrame(() => ruf('gleite', { id: view.webContents.sid, dy: von.y - nach.y, dx: von.x - nach.x, ms, warte, art: 'rein' })); } else ruf('gleite', { id: view.webContents.sid, dy: nach.y - alt.y, dx: nach.x - alt.x, ms, art: 'raus' }); if (fertig) setTimeout(fertig, ms + warte);
}
