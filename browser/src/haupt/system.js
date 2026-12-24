// Anschluesse an Rechner und Geraete: Zertifikate, USB/HID/seriell/Bluetooth, Bildschirme, Fehlerbericht
import { app, clipboard, crashReporter, screen, shell, webContents } from 'electron'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { format } from 'node:util'; import { hostVon } from '../kern/adresse.js';
// Fenster muss auf einem angeschlossenen Bildschirm greifbar sein, sonst zurueck auf den Hauptbildschirm
export function sichtbar(g, flaechen, haupt = flaechen[0]) {
  if (!g || !Number.isFinite(g.x)) return g; const da = flaechen.some(a => Math.min(g.x + g.width, a.x + a.width) - Math.max(g.x, a.x) >= 120 && g.y >= a.y - 12 && g.y <= a.y + a.height - 40); if (da) return g; const w = Math.min(g.width, haupt.width), h = Math.min(g.height, haupt.height); return { width: w, height: h, x: haupt.x + Math.round((haupt.width - w) / 2), y: haupt.y + Math.round((haupt.height - h) / 2) };
}
const kuerze = t => t.replace(/\b(https?|wss?):\/\/([^\s/'"?#]+)[^\s'"]*/g, '$1://$2/…').replaceAll(os.homedir(), '~').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<E-Mail>');
export function fehlerbuch() {                     // Fehler landen lokal in fehler.txt, ohne Seitenpfade. Nichts wird verschickt.
  try { crashReporter.start({ uploadToServer: false }); } catch { /* schon gestartet */ } const p = path.join(app.getPath('userData'), 'fehler.txt'), alt = console.error; console.error = (...a) => { alt(...a); try { if (fs.existsSync(p) && fs.statSync(p).size > 200_000) fs.writeFileSync(p, fs.readFileSync(p, 'utf8').slice(-80_000)); fs.appendFileSync(p, `${new Date().toISOString()} ${kuerze(format(...a)).slice(0, 1500)}\n`); } catch { /* Platte voll */ } }; return p;
}
export function systemEin(L, buch) {
  L.greifbar = g => { const d = screen.getAllDisplays().map(d => d.workArea); return sichtbar(g, d, screen.getPrimaryDisplay().workArea); };
  screen.on('display-removed', () => { for (const f of L.fenster) if (!f.win.isDestroyed() && !f.win.isMinimized() && !f.win.isMaximized()) { const g = f.win.getBounds(), n = L.greifbar(g); if (n !== g) f.win.setBounds(n); } });
  const waehle = async (wc, titel, text, liste) => { const l = L.ansichten.vonWc(wc?.id), f = l && L.fensterVon(l.id); if (!f || !liste.length) { if (f) f.meldung('Kein passendes Gerät gefunden.'); return null; } return (await L.dialog(f, { titel, text, wahl: liste }))?.wahl ?? null; };
  app.on('select-client-certificate', (e, wc, url, liste, cb) => { e.preventDefault(); waehle(wc, 'Mit Zertifikat anmelden?', `${hostVon(url)} fragt nach einem Zertifikat von dir. Die Seite erfährt daraus deinen Namen.`, liste.map((z, i) => ({ id: String(i), name: `${z.subjectName}, ausgestellt von ${z.issuerName}, gültig bis ${new Date(z.validExpiry * 1000).toLocaleDateString('de')}` }))).then(i => i === null ? cb() : cb(liste[+i])); });
  const hex = n => (n ?? 0).toString(16).padStart(4, '0'), name = (d, ...k) => k.map(x => d[x]).find(Boolean) ?? `Unbekanntes Gerät (${hex(d.vendorId)}:${hex(d.productId)})`;
  L.geraeteWahl = s => {
    const frage = (wc, art, l, cb) => waehle(wc, `Mit einem ${art} verbinden?`, `${hostVon(wc?.getURL?.() ?? '')} möchte darauf zugreifen. Wähle nur Geräte, die du dafür angeschlossen hast.`, l).then(i => cb(i ?? '')); const wcVon = r => r ? webContents.fromFrame(r) : null;
    s.on('select-hid-device', (e, d, cb) => { e.preventDefault(); frage(wcVon(d.frame), 'Eingabegerät', d.deviceList.map(x => ({ id: x.deviceId, name: name(x, 'name') })), cb); }); s.on('select-usb-device', (e, d, cb) => { e.preventDefault(); frage(wcVon(d.frame), 'USB-Gerät', d.deviceList.map(x => ({ id: x.deviceId, name: name(x, 'productName') })), cb); });
    s.on('select-serial-port', (e, l, wc, cb) => { e.preventDefault(); frage(wc, 'seriellen Anschluss', l.map(x => ({ id: x.portId, name: `${x.displayName || 'Anschluss'} (${x.portName})` })), cb); });
  };
  L.bluetooth = wc => { let laeuft = null; wc.on('select-bluetooth-device', (e, l, cb) => { e.preventDefault(); if (laeuft) { laeuft.liste = l; laeuft.cb = cb; return; } const a = laeuft = { liste: l, cb }; setTimeout(async () => { const i = await waehle(wc, 'Mit einem Bluetooth-Gerät verbinden?', `${hostVon(wc.getURL())} möchte darauf zugreifen.`, a.liste.map(x => ({ id: x.deviceId, name: x.deviceName || x.deviceId }))); laeuft = null; a.cb(i ?? ''); }, L.btWarte ?? 4000); }); };
  Object.assign(L.s, {
    diagnose(l) { const z = fs.existsSync(buch) ? fs.readFileSync(buch, 'utf8').trim().split('\n') : [], a = path.join(app.getPath('crashDumps'), process.platform === 'win32' ? 'reports' : 'completed'); let n = 0; try { n = fs.readdirSync(a).filter(x => x.endsWith('.dmp')).length; } catch { /* keine */ } return { zeilen: z.length === 1 && !z[0] ? 0 : z.length, abstuerze: n }; },
    diagnoseKopieren() { const t = fs.existsSync(buch) ? fs.readFileSync(buch, 'utf8').trim().split('\n').slice(-60).join('\n') : ''; clipboard.writeText(`pr01ect ${app.getVersion()}, Chromium ${process.versions.chrome}, ${os.type()} ${os.release()}, ${Math.round(os.totalmem() / 1e9)} GB\nTabs: ${L.haupt.modell.tabs().length}, Fenster: ${L.fenster.length}\n\n${t || 'Keine Fehler aufgezeichnet.'}`); }, diagnoseOrdner() { shell.showItemInFolder(fs.existsSync(buch) ? buch : app.getPath('userData')); }, diagnoseWeg() { fs.rmSync(buch, { force: true }); },
  });
}
