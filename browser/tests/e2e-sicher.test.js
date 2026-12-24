// Betrugswarnung, getrennte Cookies eingebetteter Dienste, Geraeteabdruck, Updates, Selbstreparatur, fortgesetzte Downloads
import { test, before, after } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { starte, server, bis, pause } from '../werkzeuge/start.js';
import { Gefahr, neuer } from '../src/kern/gefahr.js';
let g, s, kekse = []; const html = t => (q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(typeof t === 'function' ? t(q) : t); }, prog = Buffer.from('MZ Testprogramm ' + 'x'.repeat(5000)), summe = createHash('sha256').update(prog).digest('hex'), gross = Buffer.alloc(3_000_000, 7); let stand, bereiche = [];
const abdruck = "(()=>{const c=document.createElement('canvas');c.width=200;c.height=60;const x=c.getContext('2d');x.fillStyle='#f60';x.fillRect(10,10,150,40);x.fillStyle='#069';x.font='20px Arial';x.fillText('pr01ect prüft',12,35);return c.toDataURL()})()";
before(async () => {
  s = await server({ '/': html(q => `<title>${q.headers.host.split('.')[0]}</title>da`), '/rahmen': html(() => `<title>warte</title><script>onmessage=e=>document.title=e.data</script><iframe src="http://dienst.localhost:${s.port}/dienst"></iframe>`),
    '/dienst': (q, r) => { kekse.push(q.headers.cookie ?? ''); r.writeHead(200, { 'content-type': 'text/html', 'set-cookie': ['anm=' + kekse.length + '; Path=/; Secure; SameSite=None', 'lax=1; Path=/'] }); r.end(`<script>parent.postMessage('c[${q.headers.cookie ?? ''}]','*')</script>`); },
    '/abdruck': html(`<title>a</title>`), '/neu': (q, r) => { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(stand)); }, '/prog.exe': (q, r) => { r.writeHead(200, { 'content-type': 'application/octet-stream' }); r.end(prog); },
    '/gross.zip': (q, r) => { const m = /bytes=(\d+)-/.exec(q.headers.range ?? ''), ab = m ? +m[1] : 0; bereiche.push(ab); r.writeHead(m ? 206 : 200, { 'content-type': 'application/zip', 'accept-ranges': 'bytes', etag: '"fest"', 'content-length': gross.length - ab, ...(m && { 'content-range': `bytes ${ab}-${gross.length - 1}/${gross.length}` }) }); if (ab) return r.end(gross.subarray(ab)); r.write(gross.subarray(0, 1_000_000)); } });
  g = await starte(); await g.L("L => L.setze('eingerichtet', true)");
});
after(async () => { await g?.zu(); s?.zu(); });

test('Warnliste: Treffer, Unterseiten, geteilte Dienste, Versionen', () => {
  const l = Gefahr.aus(['# Kopf\nboese.example\nwww.fies.test\ngoogle.com\n', 'https://sites.google.com/view/klau/login\nhttps://nur-betrug.shop/\n']), p = u => l.pruefe(u);
  assert.deepEqual([p('https://boese.example/x'), p('https://a.b.boese.example/'), p('https://fies.test/'), p('https://nichtboese.example/'), p('https://www.google.com/'), p('https://sites.google.com/view/klau/login?x=1'), p('https://sites.google.com/view/gut'), p('https://nur-betrug.shop/kasse')], [true, true, true, false, false, true, false, true]);
  const k = new Gefahr(l.bytes()); assert.ok(k.pruefe('https://boese.example/')); assert.deepEqual([neuer('0.10.0', '0.9.9'), neuer('v1.0.0', '1.0.0'), neuer('0.2.9', '0.3.0')], [true, false, false]);
});
test('Gemeldete Seite wird vor dem Laden angehalten, bewusstes Oeffnen geht', async () => {
  await g.L("L => { L.gefahr = L.gefahr.constructor.aus(['falle.localhost']) }"); const id = await g.oeffne(s.url('falle')); await bis(() => g.L("(L, id) => L.ansichten.lauf(id).fehler?.art === 'gefahr'", id), 'Warnung'); await bis(() => g.ui.evaluate(() => /gewarnt/.test(document.querySelector('main.feld h1')?.innerText)), 'Text');
  await g.L("L => L.o.fehlerTun(L.letztes, 'gefahr')"); await bis(async () => await g.js(id, 'document.title') === 'falle', 'geoeffnet'); await g.L("L => { L.trotzdem.clear(); L.sitzungen.hole(L.haupt, 'standard').downloadURL('http://falle.localhost:1/x.zip') }"); await pause(200); assert.equal(await g.L('L => L.sitzungen.downloads.size'), 0);
});
test('Eingebetteter Dienst behaelt seine Anmeldung, aber je Seite getrennt', async () => {
  const titel = async h => { const id = await g.oeffne(s.url(h, '/rahmen')); return bis(async () => { const t = await g.js(id, 'document.title'); return t.startsWith('c[') && t; }, 'Antwort'); };
  assert.equal(await titel('eins'), 'c[]'); assert.equal(await titel('eins'), 'c[anm=1]'); assert.equal(await titel('zwei'), 'c[]', 'andere Seite sieht nichts davon');
});
test('Geraeteabdruck: je Seite fest, zwischen Seiten verschieden, ohne Schalter unveraendert', async () => {
  const lies = async h => g.js(await g.oeffne(s.url(h, '/abdruck')), abdruck), echt = await lies('eins'); assert.equal(await lies('zwei'), echt); await g.L("L => L.setze('fingerabdruck', true)"); const a = await lies('eins'), b = await lies('eins'), c = await lies('zwei'); assert.equal(a, b); assert.notEqual(a, c); assert.notEqual(a, echt); assert.equal(await g.js(await g.aktiv(), 'navigator.hardwareConcurrency'), 8); await g.L("L => L.setze('fingerabdruck', false)");
});
test('Update: laedt, prueft Summe, verwirft Falsches, startet nur Unveraendertes', async () => {
  const setz = (v, sum) => { stand = { tag_name: 'v' + v, html_url: 'https://github.com/x', assets: [{ name: `pr01ect-${v}-Installer.exe`, digest: 'sha256:' + sum, browser_download_url: s.url('up', '/prog.exe') }] }; }; await g.L("(L, u) => { L.updateQuelle = u; L.updatePlattform = 'win32' }", s.url('up', '/neu'));
  setz('0.0.1', summe); assert.deepEqual(await g.L('L => L.updateSuchen(true)'), { aktuell: true }); setz('99.0.0', '0'.repeat(64)); assert.deepEqual(await g.L('L => L.updateSuchen(true)'), { fehler: 'pruefsumme' }); assert.equal(await g.L('L => L.update'), null);
  setz('99.0.1', summe); const u = await g.L('L => L.updateSuchen(true)'); assert.equal(u.bereit, true); assert.ok(fs.existsSync(u.datei)); assert.deepEqual(await g.L('L => { let a; const r = L.updateStarten(true, (p, x) => { a = x }); return [r, a] }'), [true, ['/S', '/START']]);
  await g.L('L => L.updateSuchen(true)'); fs.appendFileSync(u.datei, 'boese'); assert.equal(await g.L('L => { let a = false; L.updateStarten(true, () => { a = true }); return a }'), false, 'veraenderte Datei startet nicht');
});
test('Download uebersteht das Beenden und laeuft an derselben Stelle weiter', async () => {
  await g.L("(L, u) => L.sitzungen.hole(L.haupt, 'standard').downloadURL(u)", s.url('dl', '/gross.zip')); await bis(() => g.L('L => [...L.sitzungen.downloads.values()].some(d => d.da >= 900000)'), 'halb'); const o = g.ordner; await g.zu(); g = await starte(o);
  const id = await g.oeffne('pr01ect://downloads/'); await bis(() => g.js(id, "[...document.querySelectorAll('button')].some(b=>b.textContent==='Fortsetzen')"), 'Knopf'); await g.js(id, "[...document.querySelectorAll('button')].find(b=>b.textContent==='Fortsetzen').click()"); const p = path.join(o, 'Downloads/gross.zip'); await bis(() => fs.existsSync(p) && fs.statSync(p).size === gross.length, 'fertig'); assert.ok(gross.equals(fs.readFileSync(p))); assert.ok(bereiche.at(-1) > 500_000, 'nicht von vorn'); assert.deepEqual(fs.readdirSync(path.join(o, 'Downloads')).filter(x => /teil/.test(x)), []);
});
test('Beschaedigte Datenbank: Tagessicherung springt ein', async () => {
  await g.oeffne(s.url('gemerkt')); await g.L("L => { L.speicher.merke({ url: 'https://wichtig.de/', titel: 'Wichtig' }) }"); await pause(200); assert.equal(await g.L('L => L.tagessicherung()'), true); const o = g.ordner; await g.zu(); const p = path.join(o, 'pr01ect.db'); for (const x of ['-wal', '-shm']) fs.rmSync(p + x, { force: true }); const b = fs.readFileSync(p); b.fill(0xaa, 0, 40_000); fs.writeFileSync(p, b);
  g = await starte(o); assert.equal(await g.L('L => L.geheilt'), 'sicherung'); assert.equal(await g.L("L => L.speicher.lesezeichen('Wichtig').length"), 1); assert.ok(fs.readdirSync(o).some(x => x.startsWith('pr01ect.db.kaputt-')));
});
test('Nach mehreren Abstuerzen beim Start bleiben die Tabs liegen', async () => { await g.oeffne(s.url('schuld')); await pause(600); const o = g.ordner; await g.zu(); fs.writeFileSync(path.join(o, 'start.txt'), '3'); g = await starte(o); assert.equal(await g.L('L => L.letztes.aktiv'), null); assert.ok(await g.L("L => L.haupt.modell.tabs().some(t => /schuld/.test(t.url))")); });
test('Ton startet nicht von selbst, nach einem Klick auf der Seite aber ohne weiteren', async () => {
  const srv = await server({ '/': `<title>ton</title><body><button style="position:fixed;inset:0;width:100%">los</button><script>const wav=()=>{const n=16000,b=new DataView(new ArrayBuffer(44+n));[...'RIFF'].forEach((c,i)=>b.setUint8(i,c.charCodeAt()));b.setUint32(4,36+n,true);[...'WAVEfmt '].forEach((c,i)=>b.setUint8(8+i,c.charCodeAt()));b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,8000,true);b.setUint16(32,1,true);b.setUint16(34,8,true);[...'data'].forEach((c,i)=>b.setUint8(36+i,c.charCodeAt()));b.setUint32(40,n,true);for(let i=0;i<n;i++)b.setUint8(44+i,128+20*Math.sin(i/3));return URL.createObjectURL(new Blob([b.buffer],{type:'audio/wav'}))};const spiel=()=>new Audio(wav()).play().then(()=>'spielt',e=>e.name);spiel().then(r=>window.vorher=r);document.querySelector('button').onclick=()=>setTimeout(()=>spiel().then(r=>window.nachher=r),6000)</script>` });
  const id = await g.oeffne(srv.url('ton')); const js = c => g.L('(L, a) => L.ansichten.wc(a.id).executeJavaScript(a.c)', { id, c }); assert.equal(await bis(() => js('window.vorher'), 'erster Versuch'), 'NotAllowedError');
  await g.L("(L, id) => { const w = L.ansichten.wc(id); for (const type of ['mouseDown', 'mouseUp']) w.sendInputEvent({ type, x: 200, y: 20, button: 'left', clickCount: 1 }) }", id); assert.equal(await bis(() => js('window.nachher'), 'nach dem Klick', 12000), 'spielt'); srv.zu();
});
