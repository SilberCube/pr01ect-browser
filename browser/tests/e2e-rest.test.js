// Bild-im-Bild und Verfolgung ueber document.cookie in fremden Rahmen
import { test, before, after } from 'node:test'; import assert from 'node:assert/strict'; import { starte, server, bis, pause } from '../werkzeuge/start.js';
let g, s; const rahmen = '<title>warte</title><script>onmessage=e=>document.title=e.data</script><iframe src="http://spion.localhost:PORT/spion"></iframe>';
before(async () => {
  s = await server({
    '/video': '<title>v</title><canvas id=c width=320 height=180></canvas><video id=v muted autoplay playsinline></video><script>const x=c.getContext("2d");setInterval(()=>{x.fillStyle="#"+(Math.random()*4096|0).toString(16).padStart(3,"0");x.fillRect(0,0,320,180)},50);v.srcObject=c.captureStream(20)</script>',
    '/seite': (q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(rahmen.replace('PORT', s.port)); },
    '/spion': '<script>const alt=document.cookie+"|"+(localStorage.k||"");const n=Math.random().toString(36).slice(2,8);document.cookie="id="+n+";path=/";localStorage.k="ls"+n;parent.postMessage("alt["+alt+"]","*")</script>',
    '/selbst': '<title>x</title><script>document.title="eigen["+document.cookie+"|"+(localStorage.k||"")+"]"</script>' });
  g = await starte(); await g.L("L => L.setze('eingerichtet', true)");
});
after(async () => { await g?.zu(); s?.zu(); });
const titel = id => g.L('(L, i) => L.haupt.modell.tab(i).titel', id);
test('Bild-im-Bild an und aus', async () => {
  const id = await g.oeffne(s.url('v', '/video')); await bis(() => g.js(id, 'v.readyState > 1'), 'Video');
  await g.L("L => L.a.bildImBild(L.letztes)"); await bis(() => g.js(id, '!!document.pictureInPictureElement'), 'an');
  await g.L("L => L.a.bildImBild(L.letztes)"); await bis(() => g.js(id, '!document.pictureInPictureElement'), 'aus');
});
test('Fremder Rahmen erkennt dich auf einer zweiten Website nicht wieder', async () => {
  const lies = async h => { const id = await g.oeffne(s.url(h, '/seite')); return bis(async () => { const t = await titel(id); return t?.startsWith('alt[') && t; }, 'Rahmen'); };
  await lies('eins'); assert.equal(await lies('zwei'), 'alt[|]');
  const id = await g.oeffne(s.url('spion', '/selbst')); assert.equal(await bis(async () => { const t = await titel(id); return t?.startsWith('eigen[') && t; }, 'selbst'), 'eigen[|]');
});
test('keine Fehler im Protokoll', async () => { await pause(100); assert.deepEqual(g.fehler, []); });
test('Kennung: nur Hauptnummer, Angaben passen zu userAgentData', async () => {
  let k; const srv = await server({ '/um': (q, r) => { r.writeHead(302, { location: srv.url('anmelden') }); r.end(); }, '/': (q, r) => { k = q.headers; r.writeHead(200, { 'content-type': 'text/html' }); r.end('<title>k</title>'); } }); try { const id = await g.oeffne(srv.url('kennung')), d = await g.js(id, "({ ua: navigator.userAgent, m: navigator.userAgentData?.brands })"); assert.match(k['user-agent'], /Chrome\/\d+\.0\.0\.0 Safari/); assert.equal(d.ua, k['user-agent']); assert.doesNotMatch(d.ua, /electron|pr01ect/i); assert.equal(k['sec-ch-ua'], d.m.map(b => `"${b.brand}";v="${b.version}"`).join(', '));
  // Wo Google anmeldet, steht der volle eigene Name, in Kopfzeile und Skript gleich; danach wieder der uebliche
  await g.L("L => { L.sitzungen.constructor.offen.add('anmelden.localhost'); }"); const liesUa = () => g.js(id, 'navigator.userAgent'), hin = async (ziel, ort) => { await g.js(id, `setTimeout(() => { location.href = ${JSON.stringify(ziel)}; }, 0)`); await bis(() => g.js(id, `location.host.startsWith('${ort}') && document.title === 'k'`), ort); }; await hin(srv.url('anmelden'), 'anmelden'); assert.match(k['user-agent'], /pr01ect\/.*Electron\//); assert.equal(await liesUa(), k['user-agent']); assert.equal(k['sec-gpc'], undefined); assert.ok(k['sec-ch-ua']);
  await hin(srv.url('kennung'), 'kennung'); assert.equal(await liesUa(), d.ua); assert.equal(k['user-agent'], d.ua); await hin(srv.url('kennung', '/um'), 'anmelden'); assert.match(await liesUa(), /Electron\//, 'auch nach einer Weiterleitung'); assert.equal(await liesUa(), k['user-agent']); } finally { srv.zu(); }
});
test('Beenden: Prozess samt Helfern ist sofort weg, Cookies und Webspeicher aus der letzten Sekunde sind noch da', async () => {
  let h = await starte(); const o = h.ordner, lebt = p => { try { process.kill(p, 0); return true; } catch { return false; } };
  const ende = async () => { const p = h.app.process(), pids = await h.L('(L, a, e) => e.app.getAppMetrics().map(m => m.pid)'), t = Date.now(), aus = new Promise(r => p.on('exit', r)); await h.L('(L, a, e) => { setTimeout(() => e.app.quit(), 30) }'); assert.notEqual(await Promise.race([aus, pause(8000).then(() => 'haengt')]), 'haengt'); const ms = Date.now() - t; await bis(() => !pids.some(lebt), 'Helfer weg', 6000); return ms; };
  for (let i = 0; i < 4; i++) {
    const id = await h.oeffne(s.url('merk', '/video')); assert.equal(await h.js(id, "[document.cookie, localStorage.k ?? null].join()"), i ? `c=${i - 1},${i - 1}` : ','); await h.js(id, `document.cookie = 'c=${i}; max-age=9999; path=/'; localStorage.k = '${i}'; 1`); const ms = await ende(); assert.ok(ms < 5000, ms + ' ms'); h = await starte(o);
  }
  await h.L("L => L.setze('cookiesWeg', true)"); await ende(); h = await starte(o); const id = await h.oeffne(s.url('merk', '/video')); assert.equal(await h.js(id, 'document.cookie'), ''); await h.zu();
});
