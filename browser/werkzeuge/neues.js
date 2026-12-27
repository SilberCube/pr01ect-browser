// Text fuers Release auf GitHub: node werkzeuge/neues.js <Version>
import { punkte } from '../src/haupt/neues.js';
const v = process.argv[2], pc = punkte(v, false), tel = punkte(v, true), zeile = p => `- **${p.titel}:** ${p.text}`;
if (pc.length) console.log(`## Neu in ${v}\n\n${pc.map(zeile).join('\n')}\n${tel.length ? `\nAm Handy:\n\n${tel.map(zeile).join('\n')}\n` : ''}\n## Installieren\n`);
