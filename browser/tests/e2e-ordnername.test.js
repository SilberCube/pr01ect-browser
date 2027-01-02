// Neuer Ordner: Der Name laesst sich sofort tippen. Ohne Playwright, weil es jeder Seite dauernd Fokus vorgaukelt
import { test, before, after } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import { bis, daten, pause, server, wurzel } from '../werkzeuge/start.js';
let p, s, L, aus = '', id; 
before(async () => {
  s = await server({ '/': '<title>login</title><form><input id="u" name="benutzername" style="margin:60px 0 0 40px;display:block"><input id="p" type="password" name="pw" style="margin:10px 40px;display:block"></form>' }); const { NODE_OPTIONS, ELECTRON_RUN_AS_NODE, ...env } = process.env;
  p = spawn(createRequire(import.meta.url)('electron'), ['--inspect=0', wurzel, '--lang=de', '--disable-gpu'], { env: { ...env, PR01ECT_DATEN: daten(), PR01ECT_TEST: '1' } }); p.stderr.on('data', d => { aus += d; });
  const ws = new WebSocket(await bis(() => /ws:\/\/\S+/.exec(aus)?.[0], 'Inspektor')); await new Promise(r => { ws.onopen = r; }); let n = 0; const m = new Map(); ws.onmessage = e => { const j = JSON.parse(e.data); m.get(j.id)?.(j.result); m.delete(j.id); };
  L = (f, ...a) => new Promise((ok, x) => { const i = ++n; m.set(i, r => r.exceptionDetails ? x(Error(r.exceptionDetails.exception?.description)) : ok(r.result.value)); ws.send(JSON.stringify({ id: i, method: 'Runtime.evaluate', params: { expression: `(${f})(globalThis.L, ...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true } })); });
  await bis(() => L('L => !!L?.fenster?.[0]?.ui && !L.fenster[0].ui.isLoading() && !L.fenster[0].overlay.webContents.isLoading()'), 'Start'); await L('(L, u) => { L.setze("eingerichtet", true); L.letztes.win.focus(); }', s.url('bank'));
});
after(() => { p?.kill('SIGKILL'); s?.zu(); });
const ui = c => L('(L, c) => { const f = L.letztes, w = f.kompakt && f.zu ? f.spaehView.webContents : f.ui; return w.executeJavaScript(c); }', c), tippe = t => L("async (L, t) => { const e = await import('electron').catch(() => null), w = (e?.webContents ?? process.getBuiltinModule('module').createRequire(process.cwd() + '/x.js')('electron').webContents).getFocusedWebContents(); for (const k of t) { const c = k === '\\n' ? 'Return' : k; w.sendInputEvent({ type: 'keyDown', keyCode: c }); if (k !== '\\n') w.sendInputEvent({ type: 'char', keyCode: c }); w.sendInputEvent({ type: 'keyUp', keyCode: c }); } return w.getURL(); }", t);
const ordner = () => L("L => Object.values(L.letztes.ktx.modell.z.knoten ?? {}).filter(k => k.art === 'ordner').map(k => k.name)");
for (const kompakt of [false, true]) test('Neuer Ordner aus dem Menue: lostippen, Enter, fertig' + (kompakt ? ' (Leiste eingeklappt)' : ''), async () => {
  id = await L('(L, u) => L.oeffne(u)', s.url('bank')); await pause(600); if (kompakt) { await L('L => L.a.seitenleiste(L.letztes)'); await pause(500); } await L('(L, i) => L.ansichten.wc(i).focus()', id);
  await L("L => { const f = L.letztes; L.o.bereichMenue ? L.o.bereichMenue(f, f.bereich) : L.a.bereichMenue(f, f.bereich); }"); await pause(300); await L("L => { const f = L.letztes; f.menueZu(f.menueTun.findIndex(x => /Neuer Ordner|New folder/.test(x.label))); }"); await bis(() => ui("document.activeElement?.getAttribute('aria-label') === 'Name' && document.hasFocus()"), 'Namensfeld hat die Tastatur'); await pause(200);
  const wo = await tippe((kompakt ? 'Zwei' : 'Eins') + '\n'); assert.match(wo, /^pr01ect:\/\/leiste/); await bis(async () => (await ordner()).includes(kompakt ? 'Zwei' : 'Eins'), 'Name uebernommen: ' + await ordner());
});
