import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { starte } from '../werkzeuge/start.js';
test('Taskleiste: Verknuepfung bekommt die Kennung, fremde bleiben, Tests tragen eine andere', { skip: process.platform !== 'win32' }, async () => {
  const o = fs.mkdtempSync(path.join(os.tmpdir(), 'lnk-')), g = await starte(); try {
    const r = await g.app.evaluate(({ shell }, o) => {
      const L = globalThis.L, exe = process.execPath, notiz = process.env.SystemRoot + '\\System32\\notepad.exe', p = n => o + '\\' + n + '.lnk', k = n => shell.readShortcutLink(p(n)).appUserModelId, neu = (n, d) => shell.writeShortcutLink(p(n), 'create', d);
      neu('eigen', { target: exe, description: 'bleibt' }); neu('fremd', { target: notiz }); neu('app', { target: exe, args: '"--app=https://a.de/"' });
      const l = ['eigen', 'fremd', 'app', 'fehlt'].map(p), n = [L.kennzeichne(l, exe, 'de.probe'), L.kennzeichne(l, exe, 'de.probe')], e = shell.readShortcutLink(p('eigen')); return { n, k: ['eigen', 'fremd', 'app'].map(k), ziel: e.target.toLowerCase() === exe.toLowerCase(), text: e.description, vor: L.kennzeichne([p('eigen')]), selbst: k('eigen') };
    }, o);
    assert.deepEqual(r.n, [1, 0]); assert.deepEqual(r.k, ['de.probe', '', '']); assert.ok(r.ziel); assert.equal(r.text, 'bleibt'); assert.equal(r.vor, 1); assert.equal(r.selbst, 'de.pr01ect.browser.quelltext', 'aus dem Quelltext darf nie die echte Kennung kommen');
  } finally { await g.zu(); fs.rmSync(o, { recursive: true, force: true }); }
});
