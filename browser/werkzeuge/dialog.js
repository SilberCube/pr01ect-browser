// M11: Seitendialoge ohne Playwright pruefen (es faengt sie sonst ab), ueber den Node-Inspektor. Sandbox ist dabei voll aktiv.
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import assert from 'node:assert/strict'; import { bis, daten, pause, server, wurzel } from './start.js';
const s = await server({ '/': '<title>davor</title>', '/f': '<title>Fragt</title><script>setTimeout(()=>{document.title=confirm("Ja?")?"ja":"nein"},700)</script>' }), { NODE_OPTIONS, ...env } = process.env;
const p = spawn(createRequire(import.meta.url)('electron'), ['--inspect=0', wurzel, '--lang=de'], { env: { ...env, PR01ECT_DATEN: daten(), PR01ECT_TEST: '1' } }); let aus = ''; p.stderr.on('data', d => { aus += d; });
const ws = new WebSocket(await bis(() => /ws:\/\/\S+/.exec(aus)?.[0], 'Inspektor')); await new Promise(r => { ws.onopen = r; }); let n = 0; const m = new Map(); ws.onmessage = e => { const j = JSON.parse(e.data); m.get(j.id)?.(j.result); };
const L = c => new Promise((ok, x) => { const id = ++n; m.set(id, r => r.exceptionDetails ? x(Error(r.exceptionDetails.exception?.description)) : ok(r.result.value)); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: c, awaitPromise: true, returnByValue: true } })); });
let ok = 0; try {
  await bis(() => L('!!L?.fenster?.[0]?.ui&&!L.fenster[0].ui.isLoading()'), 'Start'); await L("globalThis.kam=[];process.getBuiltinModule('module').createRequire(process.cwd()+'/x.js')('electron').dialog.showMessageBox=async(w,o)=>{kam.push(o.message);return{response:0}};1");
  const id = await L(`L.oeffne('${s.url('fragt', '/f')}')`); await pause(200); await L(`L.oeffne('${s.url('davor')}')`); await pause(1300); assert.deepEqual(await L('kam'), [], 'fragt nicht ueber fremdem Tab');
  await L(`L.letztes.aktiviere('${id}')`); await bis(async () => await L(`L.haupt.modell.tab('${id}').titel`) === 'ja', 'Antwort kommt an'); assert.match((await L('kam'))[0], /^fragt\.localhost:\d+ meldet/); console.log('ok: Seitendialog wartet auf seinen Tab und nennt den Absender');
} catch (e) { ok = 1; console.log('FEHLER', e.message, aus.slice(-300)); } p.kill('SIGKILL'); s.zu(); process.exit(ok);
