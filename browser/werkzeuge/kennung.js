// Setzt die Google-Kennung beim Bauen ein: node werkzeuge/kennung.js. Sie kommt aus GOOGLE_KENNUNG (Secret auf GitHub) und steht nie im Projekt.
import fs from 'node:fs';
const t = process.env.GOOGLE_KENNUNG?.trim(), muss = process.argv.includes('--muss'), ende = (x, c) => { console.log(x); process.exit(c); };
if (!t) ende('Keine Google-Kennung: Der Knopf „Mit Google anmelden“ fehlt in diesem Bau.', muss ? 1 : 0);
let j; try { j = JSON.parse(t); } catch { ende('Die Google-Kennung ist kein JSON.', 1); }
if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(j.id ?? '') || typeof j.geheim !== 'string') ende('Die Google-Kennung ist unvollstaendig.', 1);
fs.writeFileSync(new URL('../src/daten/google.json', import.meta.url), JSON.stringify({ id: j.id, geheim: j.geheim }) + '\n'); console.log('Google-Kennung eingesetzt.');
