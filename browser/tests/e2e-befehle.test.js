// Die Befehlsleiste bietet nur an, was an dieser Stelle auch etwas bewirkt
import { test, after } from 'node:test'; import assert from 'node:assert/strict'; import { starte, server, pause } from '../werkzeuge/start.js'; let g, s; after(async () => { await g?.zu(); s?.zu(); });
test('Ohne Tab, auf eigenen Seiten und auf Webseiten stehen die passenden Befehle zur Wahl', async () => {
  s = await server({ '/': '<title>Seite</title><p>Text</p>' }); g = await starte(); await g.L("L => L.setze('eingerichtet', true)"); const da = (...t) => g.L("(L, t) => t.map(x => L.vorschlaege(L.letztes, x).some(v => v.art === 'befehl' && v.titel === x))", t), W = ['Tab duplizieren', 'QR-Code der Seite zeigen', 'Seite übersetzen oder Original zeigen', 'Video schneller', 'PDF markieren und ausfüllen', 'Einstellungen öffnen', 'Neue Notizseite'];
  await g.L("async L => { const f = L.letztes; for (let i = 0; i < 6 && f.aktiv; i++) await L.schliesse(f.aktiv, f); }"); assert.deepEqual(await da(...W), [false, false, false, false, false, true, true], 'ohne Tab');
  await g.L("L => { L.oeffne('pr01ect://einstellungen/'); }"); await pause(500); assert.deepEqual(await da(...W), [true, false, false, false, false, true, true], 'eigene Seite');
  await g.oeffne(s.url('probe')); assert.deepEqual(await da(...W), [true, true, true, true, false, true, true], 'Webseite');
});
