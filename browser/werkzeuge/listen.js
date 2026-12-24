// Baut die mitgelieferte Filtermaschine: NODE_USE_ENV_PROXY=1 node werkzeuge/listen.js
import { FiltersEngine } from '@ghostery/adblocker'; import fs from 'node:fs'; import { baue } from '../src/kern/listen.js';
const { maschine, fehlt } = await baue(FiltersEngine, fetch), b = maschine.serialize(); fs.writeFileSync(new URL('../src/daten/filter.bin', import.meta.url), b);
const f = maschine.getFilters(); console.log(f.networkFilters.length, 'Netzregeln,', f.cosmeticFilters.length, 'Ausblendregeln,', (b.length / 1e6).toFixed(1), 'MB; fehlt:', fehlt);
