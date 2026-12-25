// Fotografiert pr01ect auf dem Pruefrechner in Benutzung, mit echten Webseiten. Die Bilder stehen als Base64 im Protokoll (BILD<Nummer>).
import { execFileSync } from 'node:child_process'; import { starte, pause } from './start.js';
if (process.platform === 'win32') try { execFileSync('powershell', ['-NoProfile', '-Command', 'Set-DisplayResolution -Width 1600 -Height 900 -Force'], { stdio: 'inherit' }); await pause(2000); } catch (e) { console.log('AUFLOESUNG', e.message.slice(0, 200)); }
const g = await starte(); let nr = 0; await g.L("L => { L.setze('eingerichtet', true); L.letztes.schliesseOverlay(); L.letztes.win.maximize(); }"); await pause(800);
const auf = async (url, name) => { const id = await g.L('(L, u) => L.oeffne(u)', url); await g.fertig(id).catch(e => console.log('LANGSAM', url, e.message.slice(0, 120))); if (name) await g.L('(L, a) => L.o.umbenennen(L.letztes, a.id, a.name)', { id, name }); return id; };
const bild = async (name, tu) => { const n = ++nr; try { await tu(); await pause(1500); const b = await g.L("async (L, a, e) => { const q = await e.desktopCapturer.getSources({ types: ['screen'], thumbnailSize: e.screen.getPrimaryDisplay().size }); return q[0].thumbnail.toJPEG(82).toString('base64'); }"); console.log(`NAME${n} ${name}`); for (let i = 0; i < b.length; i += 4000) console.log(`BILD${n} ` + b.slice(i, i + 4000)); } catch (e) { console.log(`GING NICHT ${name}: ${e.message.slice(0, 300)}`); } };
const fest = id => g.L("(L, id) => L.haupt.modell.verschiebe(id, { bereich: L.letztes.bereich, ort: 'fest' })", id), zu = () => g.L('L => L.letztes.schliesseOverlay()'), welt = w => g.L('(L, w) => L.o.weltSetze(L.letztes, L.letztes.b.id, w)', w), nimm = id => g.L('(L, id) => L.letztes.aktiviere(id)', id);
await fest(await auf('https://www.openstreetmap.org/#map=13/51.0504/13.7373', 'Karte Dresden')); await fest(await auf('https://github.com/electron/electron', 'Electron'));
const nasa = await auf('https://www.nasa.gov/'), harz = await auf('https://de.wikipedia.org/wiki/Harz_(Mittelgebirge)'), dd = await auf('https://de.wikipedia.org/wiki/Dresden');
await bild('Webseite', () => pause(1000));
await bild('Befehlsleiste', async () => { await g.L('L => L.a.neu(L.letztes)'); await pause(400); await g.tippe('dre'); }); await zu();
await bild('Geteilte Ansicht', async () => { await g.L('(L, a) => L.o.teile(L.letztes, a.a, a.b)', { a: dd, b: harz }); });
await bild('Farbwelt', async () => { await nimm(nasa); await welt({ farben: ['#ff7a18', '#ff3d77'], korn: 0, kraft: 70 }); await g.L('L => L.a.welt(L.letztes)'); }); await zu();
await bild('Dunkel', async () => { await welt({ farben: ['#0f6bff'], korn: 0, kraft: 60 }); await g.L("L => L.setze('thema', 'dunkel')"); await auf('pr01ect://einstellungen/'); });
await bild('Verlauf', async () => { await auf('pr01ect://verlauf/'); });
await bild('Verlauf hell', async () => { await g.L("L => L.setze('thema', 'hell')"); await welt({ farben: ['#2e9e5b', '#a3c644'], korn: 0, kraft: 60 }); });
console.log('FEHLER', g.fehler); await g.zu();
