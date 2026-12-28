// Windows ordnet Fenster in der Taskleiste ueber eine Kennung einem Startmenue-Eintrag zu und nimmt dessen Symbol und Namen.
// Der Installer (NSIS) kann keine Kennung in Verknuepfungen schreiben, deshalb holt pr01ect das beim Start nach.
import { app, shell } from 'electron'; import path from 'node:path';
// Aus dem Quelltext gestartet eine andere: Sonst legt Electron den Eintrag "Electron" mit unserer Kennung an, und die Taskleiste zeigt dessen Symbol
export const KENNUNG = app.isPackaged ? 'de.pr01ect.browser' : 'de.pr01ect.browser.quelltext';
export const orte = () => [...['Windows/Start Menu/Programs', 'Internet Explorer/Quick Launch/User Pinned/TaskBar'].map(o => path.join(app.getPath('appData'), 'Microsoft', o, 'pr01ect.lnk')), path.join(app.getPath('desktop'), 'pr01ect.lnk')];
export function kennzeichne(liste, exe = process.execPath, kennung = KENNUNG) {
  let n = 0; for (const f of liste) try { const v = shell.readShortcutLink(f); if (v.target.toLowerCase() !== exe.toLowerCase() || v.args || v.appUserModelId === kennung) continue; if (shell.writeShortcutLink(f, 'update', { target: v.target, appUserModelId: kennung })) n++; } catch { /* gibt es nicht oder ist nicht lesbar */ } return n;
}
