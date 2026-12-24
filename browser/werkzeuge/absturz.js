// B11: pr01ect 50-mal mitten in der Arbeit hart abschiessen (SIGKILL). Kein bestaetigter Tab darf fehlen.
// Aufruf: werkzeuge/test.sh werkzeuge/absturz.js [Runden] ; vier Reihen laufen nebeneinander
import { starte, server, pause, daten } from './start.js';
const RUNDEN = +(process.argv[2] ?? 50), REIHEN = 4, s = await server({ '/': '<title>x</title>ok' }); let kaputt = 0, runden = 0, tabs = 0;
await Promise.all(Array.from({ length: REIHEN }, async (_, r) => {
  const ordner = daten(); let soll = new Map();
  for (let i = 0; i < Math.ceil(RUNDEN / REIHEN); i++) {
    const g = await starte(ordner), ist = new Map(await g.L('L => L.haupt.modell.tabs().map(t => [t.id, t.url])')), fehlt = [...soll].filter(([k, u]) => ist.get(k) !== u);
    if (fehlt.length || ist.size < soll.size) { kaputt++; console.log('FEHLT', r, i, fehlt.slice(0, 3)); } soll = ist; const ende = Date.now() + 200 + Math.random() * 500;
    let tot = false; const p = (async () => { for (let k = 0; !tot && Date.now() < ende + 2000; k++) { const url = s.url('h' + k, `/?r${r}i${i}k${k}`); try { const id = await g.L('(L, u) => new Promise(ok => { const id = L.oeffne(u, { hinten: true }); setImmediate(() => ok(id)); })', url); if (id) soll.set(id, url); } catch { break; } if (k % 5 === 4) try { const weg = [...soll.keys()][Math.floor(Math.random() * soll.size)]; soll.delete(weg); await g.L('(L, i) => { L.haupt.modell.schliesse(i); L.ansichten.zerstoere(i); return new Promise(ok => setImmediate(ok)); }', weg); } catch { break; } } })();
    await pause(ende - Date.now()); g.app.process().kill('SIGKILL'); tot = true; await p; await g.app.close().catch(() => {}); runden++;
  } tabs += soll.size;
}));
console.log(`${runden} Abstuerze, ${tabs} Tabs am Ende, ${kaputt} mit Verlust`); s.zu(); process.exit(kaputt ? 1 : 0);
