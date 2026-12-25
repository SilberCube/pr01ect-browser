// Passkeys fuer Webseiten: fragt nach, legt an, meldet an. Alles andere (Windows Hello, Stick, Handy) bleibt Sache von Chromium.
import { ipcMain } from 'electron'; import { lege, melde, rpOk } from '../kern/passkey.js';
const txt = (x, n = 300) => String(x ?? '').slice(0, n), NATIV = { nativ: true }, ab = (name, text) => ({ fehler: name, text }), NEIN = ab('NotAllowedError', 'The operation either timed out or was not allowed.');
export function passkeysEin(L) {
  const T = L.tresor, alle = rp => T.alles('passkey').filter(e => e.rp === rp).sort((a, b) => (b.benutzt ?? 0) - (a.benutzt ?? 0)), passend = (rp, erlaubt) => alle(rp).filter(e => !erlaubt?.length || erlaubt.includes(e.cid));
  // Verlangt die Seite eine Bestaetigung der Person und gibt es ein Hauptpasswort, muss dessen Eingabe frisch sein
  const bestaetigt = async (f, uv) => { if (T.art !== 'passwort') return true; if (T.offen && (uv !== 'required' || Date.now() - (L.hauptEingabe ?? 0) < 6e5)) return true; if (T.offen) T.sperre(); return L.tresorOeffnen(f); };
  const meldeAn = (e, d) => { T.speichere({ id: e.id, benutzt: Date.now(), geaendert: e.geaendert }); T.benutzt = Date.now(); return melde(e, d); };
  L.passkeyNimm = async (f, l, rahmen, id) => { const w = l.passkey, e = T.hole(id); if (!w || !e || w.rahmen !== rahmen || w.rp !== e.rp || !await bestaetigt(f, w.d.uv)) return; l.passkey = null; w.fertig(meldeAn(e, w.d)); return true; };
  L.passkeysFuer = (l, rahmen) => l.passkey?.rahmen === rahmen && T.offen ? passend(l.passkey.rp, l.passkey.d.erlaubt) : [];
  async function los(ev, was, roh) {
    const l = L.ansichten.vonWc(ev.sender.id), r = ev.senderFrame; if (!l || !r || l.intern || !L.einst.passkeys || !roh) return NATIV; const origin = r.origin; let oben; try { oben = r.top?.origin; } catch { return NATIV; } if (oben !== origin) return NATIV; const rp = rpOk(origin, roh.rp === undefined || roh.rp === null ? undefined : txt(roh.rp)); if (!rp) return NATIV;
    const d = { challenge: txt(roh.challenge, 4000), origin, uv: txt(roh.uv, 20), erlaubt: Array.isArray(roh.erlaubt) ? roh.erlaubt.slice(0, 200).map(x => txt(x, 2000)) : [] }, f = L.fensterVon(l.id);
    if (was === 'warte') { if (l.ktx.privat) return new Promise(() => {}); l.passkey?.fertig(ab('AbortError', 'Aborted')); return new Promise(ok => { l.passkey = { rahmen: r, rp, d, fertig: ok, nr: roh.nr }; }); }
    if (!f?.zeigtTab(l.id) || f.belegt) return NATIV; const zu = T.art === 'passwort' && !T.offen, lebt = () => !r.isDestroyed() && r.origin === origin;
    if (was === 'neu') {
      if (l.ktx.privat || !roh.alg?.includes(-7) || roh.anhang === 'cross-platform' || !(T.offen || zu || T.still())) return NATIV; const name = txt(roh.name) || txt(roh.anzeige);
      const a = await L.dialog(f, { titel: `Passkey für ${rp} anlegen?`, text: `Damit meldest du dich künftig ohne Passwort an${name ? `, als ${name}` : ''}. Der Schlüssel liegt verschlüsselt in deinem Passwortspeicher.`, wahl: [{ id: 'hier', name: 'In pr01ect speichern' }, { id: 'nativ', name: 'Windows Hello, Handy oder Sicherheitsschlüssel' }] }); if (!lebt()) return NEIN; if (!a) return NEIN; if (a.wahl !== 'hier') return NATIV; if (!await bestaetigt(f, d.uv) || !lebt()) return NEIN;
      if (alle(rp).some(e => roh.aus?.includes(e.cid))) return ab('InvalidStateError', 'The authenticator was previously registered.'); const n = lege({ rp, ...d }), alt = alle(rp).find(e => e.nutzer === roh.nutzer); T.speichere({ ...(alt && { id: alt.id }), art: 'passkey', rp, seite: txt(roh.seite), nutzer: txt(roh.nutzer, 200), name: txt(roh.name), anzeige: txt(roh.anzeige), cid: n.antwort.id, schluessel: n.schluessel, benutzt: Date.now() }); T.benutzt = Date.now(); f.meldung('Passkey gespeichert', { text: 'Verwalten', ruf: 'passwoerter' }); return n.antwort;
    }
    if (zu) { const a = await L.dialog(f, { titel: `Bei ${rp} mit Passkey anmelden`, text: 'Dein Passwortspeicher ist verschlossen.', wahl: [{ id: 'auf', name: 'Passwortspeicher öffnen' }, { id: 'nativ', name: 'Windows Hello, Handy oder Sicherheitsschlüssel' }] }); if (!a || !lebt()) return NEIN; if (a.wahl === 'nativ') return NATIV; if (!await L.tresorOeffnen(f) || !lebt()) return NEIN; } else if (!T.offen && !T.still()) return NATIV;
    const da = passend(rp, d.erlaubt); if (!da.length) return NATIV; const a = await L.dialog(f, { titel: `Bei ${rp} anmelden`, text: 'Womit möchtest du dich anmelden?', wahl: [...da.map(e => ({ id: e.id, name: `Passkey: ${e.name || e.anzeige || rp}` })), { id: 'nativ', name: 'Windows Hello, Handy oder Sicherheitsschlüssel' }] }); if (!a || !lebt()) return NEIN; if (a.wahl === 'nativ') return NATIV; const e = da.find(x => x.id === a.wahl); if (!e || !await bestaetigt(f, d.uv) || !lebt()) return NEIN; return meldeAn(T.hole(e.id), d);
  }
  ipcMain.handle('web:passkey', async (ev, was, d) => { try { return await los(ev, was, d); } catch (e) { console.error('Passkey:', e.message); return NATIV; } });
  ipcMain.on('web:passkeyAb', (ev, nr) => { const l = L.ansichten.vonWc(ev.sender.id); if (l?.passkey?.rahmen === ev.senderFrame && l.passkey.nr === nr) { l.passkey.fertig(NEIN); l.passkey = null; } });
}
