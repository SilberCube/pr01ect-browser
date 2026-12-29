// Startet pr01ect fuer Tests unter Playwright und liefert Helfer, die im Hauptprozess arbeiten.
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const req = createRequire(import.meta.url); let pw; try { pw = req('playwright'); } catch { pw = createRequire(execFileSync('npm', ['root', '-g'], { shell: process.platform === 'win32' }).toString().trim() + '/')('playwright'); }
export { pw }; export const wurzel = path.join(import.meta.dirname, '..'), pause = ms => new Promise(r => setTimeout(r, ms));
export async function bis(f, was, ms = +process.env.PR01ECT_WARTE || 8000) { const e = Date.now() + ms; let l; while (Date.now() < e) { try { l = await f(); if (l) return l; } catch (x) { l = x.message; } await pause(60); } throw Error(`Zeit abgelaufen: ${was} (zuletzt ${JSON.stringify(l)?.slice(0, 200)})`); }
export const daten = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pr01ect-test-'));
export async function starte(ordner = daten(), args = []) {
  const { NODE_OPTIONS, ELECTRON_RUN_AS_NODE, ...env } = process.env, fehler = [];
  const app = await pw._electron.launch({ colorScheme: null, executablePath: req('electron'), args: [wurzel, '--lang=de', ...args], env: { ...env, PR01ECT_DATEN: ordner, PR01ECT_TEST: '1' } });
  app.process().stderr.on('data', d => { const t = String(d); if (/Unerwartet|Filter |TypeError|ReferenceError|SyntaxError/.test(t)) fehler.push(t.trim().slice(0, 600)); });
  await app.firstWindow(); const ui = await bis(() => app.windows().find(w => w.url().startsWith('pr01ect://leiste')), 'Leiste'); ui.on('console', m => { if (m.type() === 'error') fehler.push('UI: ' + m.text()); }); ui.on('pageerror', e => fehler.push('UI: ' + e.message));
  app.context().on('dialog', () => {});   // Playwright soll Dialoge nicht selbst wegklicken
  // Playwright schiebt Befehle ueber den Debugger auch mitten in laufenden Code (Zeitgeberliste, Navigationsereignis). Ein echter Klick kommt nie dort an.
  // Deshalb reiht setImmediate sie ein: Sie laufen als eigener Schritt der Ereignisschleife. Steht die Schleife still, faellt das jetzt auch auf.
  const L = (f, a) => app.evaluate(new Function('e', 'a', process.env.OHNE_REIHE ? `return (${f})(globalThis.L, a, e)` : `return new Promise((gut, schlecht) => setImmediate(async () => { try { gut(await (${f})(globalThis.L, a, e)); } catch (x) { schlecht(x); } }))`), a);
  await bis(() => L('L => !!L.fenster?.[0]?.ui && !L.fenster[0].ui.isLoading() && !L.fenster[0].overlay.webContents.isLoading()'), 'Start');
  const g = { app, ui, L, ordner, fehler,
    oeffne: async (url, o) => { const id = await L('(L, a) => L.oeffne(a.url, a.o)', { url, o }); await g.fertig(id); return id; },
    fertig: id => bis(() => L('(L, id) => { const l = L.ansichten.lauf(id); return l && !l.laedt && (l.fehler || (l.festgelegt && !l.view.webContents.isLoading())) ? true : false }', id), 'laden ' + id).catch(async e => { throw Error(e.message + ' ' + await L('(L, id) => { const l = L.ansichten.lauf(id), w = l?.view?.webContents; return JSON.stringify(l ? { url: l.url, ist: w?.getURL(), laedt: l.laedt, unterwegs: l.unterwegs, festgelegt: l.festgelegt, fehler: l.fehler, wache: l.wacheNr, laedtRahmen: w?.isLoadingMainFrame(), wartet: w?.isWaitingForResponse() } : null); }', id).catch(x => x.message)); }),
    // Chromium verwirft Klicks und Tasten, bis eine neue Seite zum ersten Mal gezeichnet ist. Ein Mensch ist nie so schnell, ein Test schon.
    gemalt: id => bis(() => g.js(id, "performance.getEntriesByType('paint').length > 0 && Promise.race([new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))), new Promise(r => setTimeout(r, 1000, false))])"), 'gezeichnet ' + id),
    js: (id, code) => L('(L, a) => L.ansichten.wc(a.id).executeJavaScript(a.code, true)', { id, code }), aktiv: () => L('L => L.letztes.aktiv'),
    ov: code => L('(L, c) => L.letztes.overlay.webContents.executeJavaScript(c, true)', code),
    tippe: async t => { await L(`async (L, t) => { const w = L.letztes.overlay.webContents; w.focus(); await w.insertText(t); }`, t); await pause(120); },
    taste: async (key, modifiers = [], ziel = 'overlay') => { await L(`(L, a) => { const f = L.letztes, w = a.ziel === 'overlay' ? f.overlay.webContents : a.ziel === 'ui' ? f.ui : L.ansichten.wc(f.aktiv); for (const type of ['keyDown', 'keyUp']) w.sendInputEvent({ type, keyCode: a.key, modifiers: a.modifiers }); }`, { key, modifiers, ziel }); await pause(60); },
    foto: async d => { await pause(350); fs.mkdirSync(path.dirname(d), { recursive: true }); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'x11grab', '-video_size', '1320x860', '-i', process.env.DISPLAY, '-frames:v', '1', d]); },
    zu: async () => { await app.close().catch(() => {}); } };
  return g;
}
// Mehrere Hosts auf einem Server: a.localhost, b.localhost ...
export async function server(wege) {
  const s = http.createServer((q, r) => { const h = q.headers.host.split(':')[0], w = q.url.split('?')[0], f = wege[h + w] ?? wege[w]; if (!f) { r.writeHead(404); return r.end('nichts'); } if (typeof f === 'function') return f(q, r); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(f); });
  await new Promise(r => s.listen(0, '127.0.0.1', r)); const p = s.address().port; return { url: (h, w = '/') => `http://${h}.localhost:${p}${w}`, port: p, zu: () => { s.closeAllConnections(); s.close(); } };
}
// Beendet pr01ect wie ein Nutzer (quit) oder wie Playwright und sagt, woran es haengt
export async function schliessProbe(g, n, weg) {
  const p = g.app.process(), t = Date.now(); const spur = []; p.stderr.on('data', d => { for (const z of String(d).match(/SPUR .*/g) ?? []) spur.push(`${Date.now() - t}:${z.slice(5)}`); });
  const echt = await Promise.race([g.L('() => process.pid').catch(() => 0), pause(5000).then(() => 0)]) || p.pid;   // p ist unter Windows nur die Startshell
  const bereit = await Promise.race([g.L("(L, a, e) => { const m = x => process.stderr.write('SPUR ' + x + '\\n'); for (const x of ['before-quit', 'will-quit', 'quit', 'window-all-closed']) e.app.on(x, () => m(x)); for (const w of e.BaseWindow.getAllWindows()) { w.on('close', v => setImmediate(() => m('close ' + (v.defaultPrevented ? 'angehalten' : 'ok')))); w.on('closed', () => m('closed')); } const b = e.dialog.showMessageBoxSync; e.dialog.showMessageBoxSync = (...x) => { m('DIALOG ' + JSON.stringify(x.at(-1).message)); return 0; }; globalThis.takt = setInterval(() => m('lebt Fenster ' + e.BaseWindow.getAllWindows().length + ' Inhalte ' + e.webContents.getAllWebContents().map(w => w.getURL().slice(0, 40)).join(',')), 4000); return true; }").catch(e => e.message), pause(10_000).then(() => 'HAUPTPROZESS STEHT')]); if (bereit !== true) console.log('BEENDEN', n, bereit);
  const aus = new Promise(r => { if (p.exitCode !== null) r(true); p.on('exit', () => r(true)); }); if (weg === 'quit') g.L('(L, a, e) => { setTimeout(() => e.app.quit(), 50) }').catch(() => {}); else g.app.close().catch(() => {});
  const ok = await Promise.race([aus, pause(16_000).then(() => false)]); fs.writeSync(1, ['BEENDEN', n, weg, ok ? `gut ${Date.now() - t} ms` : 'HAENGT', ok ? '' : spur.join(' | ')].join(' ') + '\n');   // sofort: process.exit verschluckt sonst die letzte Zeile
  if (!ok && process.platform === 'win32') try {   // Wo steht er? Abbild fuer minidump-stackwalk
    const o = process.env.ABBILD ?? 'D:\\abbild'; fs.mkdirSync(o, { recursive: true }); console.log(execFileSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='electron.exe'\" | ForEach-Object { 'PROZESS ' + $_.ProcessId + ' von ' + $_.ParentProcessId + ' ' + ($_.CommandLine -replace '.*--type=([a-z-]+).*?(--utility-sub-type=\\S+)?.*','$1 $2') }"], { encoding: 'utf8' }).slice(0, 4000)); console.log('HAUPTPROZESS', echt);
    execFileSync('C:\\Program Files (x86)\\Windows Kits\\10\\Debuggers\\x64\\cdb.exe', ['-p', String(echt), '-c', `.dump /m ${o}\\${n.replace(/\W/g, '')}-${p.pid}.dmp; qd`], { stdio: 'ignore', timeout: 60_000 }); console.log('ABBILD da');
  } catch (e) { console.log('ABBILD ging nicht', e.message.slice(0, 200)); }
  if (!ok) { try { process.kill(echt, 'SIGKILL'); } catch { /* schon weg */ } p.kill('SIGKILL'); }
}
