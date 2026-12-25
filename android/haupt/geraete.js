// Letztes Modul der Startreihe: erst der Abgleich des Browsers, dann alles, was auf dem Handy anders ist
import { geraeteEin as basis } from '@browser/haupt/geraete.js'; import { sichtEin } from './sicht.js'; import { extrasEin } from './extras.js';
export function geraeteEin(L) { basis(L); sichtEin(L); extrasEin(L); }
