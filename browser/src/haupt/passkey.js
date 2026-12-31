// Passkeys fuer Webseiten: fragt nach, legt an, meldet an. Alles andere (Windows Hello, Stick, Handy) bleibt Sache von Chromium.
import { ipcMain } from 'electron'; import { randomBytes } from 'node:crypto'; import { lege, melde, rpOk } from '../kern/passkey.js';
const txt = (x, n = 300) => String(x ?? '').slice(0, n), NATIV = { nativ: true }, ab = (name, text) => ({ fehler: name, text }), NEIN = ab('NotAllowedError', 'The operation either timed out or was not allowed.');
export function passkeysEin(L) {
  const T = L.tresor, alle = rp => T.alles('passkey').filter(e => e.rp === rp).sort((a, b) => (b.benutzt ?? 0) - (a.benutzt ?? 0)), passend = (rp, erlaubt) => alle(rp).filter(e => !erlaubt?.length || erlaubt.includes(e.cid));
  // Hat sich die Person ausgewiesen? { uv } geht so an die Seite, null bricht ab. Eine Eingabe gilt zehn Minuten.
  let mensch = 0; const frisch = () => Date.now() - Math.max(mensch, T.fest ? L.hauptEingabe ?? 0 : 0) < 6e5;
  const bestaetigt = async (f, uv) => {
    if (T.fest && !T.offen) return await L.tresorOeffnen(f) ? { uv: true } : null; if (frisch()) return { uv: true }; if (uv === 'discouraged') return { uv: false };
    if (T.fest && uv === 'required') { T.sperre(); return await L.tresorOeffnen(f) ? { uv: true } : null; }
    // Windows Hello und Co. auch ohne PIN fuer den Speicher. Ein schon hinterlegter Schluessel wird benutzt, nie neu verpackt: Am Handy waere der alte sonst ungueltig.
    const g = L.geraeteschutz; if (g && await Promise.resolve(g.da()).catch(() => false)) { const ok = await (async () => g.auf(T.kopf?.geraet ? Buffer.from(T.kopf.geraet, 'base64') : Buffer.from(await g.zu(randomBytes(32))), f, L.T('pr01ect: Mit Passkey anmelden')))().catch(e => { console.error('Passkey:', e.message); return null; }); if (!ok) return null; mensch = Date.now(); return { uv: true }; }
    if (uv === 'required') { f.meldung('Diese Seite verlangt eine Bestätigung. Lege dafür unter „Passwörter“ eine PIN fest.', { text: 'Verwalten', ruf: 'passwoerter' }); return null; } return { uv: false };
  };
  const meldeAn = (e, d, b) => { T.speichere({ id: e.id, benutzt: Date.now(), geaendert: e.geaendert }); T.benutzt = Date.now(); return melde(e, { ...d, bestaetigt: b.uv }); };
  L.passkeyNimm = async (f, l, rahmen, id) => { const w = l.passkey, e = T.hole(id); if (!w || !e || w.rahmen !== rahmen || w.rp !== e.rp) return; const b = await bestaetigt(f, w.d.uv), frei = b && l.passkey === w && !rahmen.isDestroyed() && rahmen.origin === w.d.origin && T.hole(id); if (!frei) return; l.passkey = null; w.fertig(meldeAn(frei, w.d, b)); return true; };
  L.passkeysFuer = (l, rahmen) => l.passkey?.rahmen === rahmen && T.offen ? passend(l.passkey.rp, l.passkey.d.erlaubt) : [];
  async function los(ev, was, roh) {
    const l = L.ansichten.vonWc(ev.sender.id), r = ev.senderFrame; if (!l || !r || l.intern || !L.einst.passkeys || !roh) return NATIV; const origin = r.origin; let oben; try { oben = r.top?.origin; } catch { return NATIV; } if (oben !== origin) return NATIV; const rp = rpOk(origin, roh.rp === undefined || roh.rp === null ? undefined : txt(roh.rp)); if (!rp) return NATIV;
    const d = { challenge: txt(roh.challenge, 4000), origin, uv: txt(roh.uv, 20), erlaubt: Array.isArray(roh.erlaubt) ? roh.erlaubt.slice(0, 200).map(x => txt(x, 2000)) : [] }, f = L.fensterVon(l.id);
    if (was === 'warte') { if (l.ktx.privat) return new Promise(() => {}); l.passkey?.fertig(ab('AbortError', 'Aborted')); return new Promise(ok => { l.passkey = { rahmen: r, rp, d, fertig: ok, nr: roh.nr }; }); }
    if (!f?.zeigtTab(l.id) || f.belegt) return NATIV; const zu = T.fest && !T.offen, lebt = () => !r.isDestroyed() && r.origin === origin;
    if (was === 'neu') {
      if (l.ktx.privat || !roh.alg?.includes(-7) || roh.anhang === 'cross-platform' || !(T.offen || zu || T.still())) return NATIV; const name = txt(roh.name) || txt(roh.anzeige);
      const a = await L.dialog(f, { titel: `Passkey für ${rp} anlegen?`, text: `Damit meldest du dich künftig ohne Passwort an (${name || rp}). Der Schlüssel liegt verschlüsselt in deinem Passwortspeicher.`, wahl: [{ id: 'hier', name: 'In pr01ect speichern' }, { id: 'nativ', name: 'Windows Hello, Handy oder Sicherheitsschlüssel' }] }); if (!lebt()) return NEIN; if (!a) return NEIN; if (a.wahl !== 'hier') return NATIV; const b = await bestaetigt(f, d.uv); if (!b || !lebt()) return NEIN;
      if (alle(rp).some(e => roh.aus?.includes(e.cid))) return ab('InvalidStateError', 'The authenticator was previously registered.'); const n = lege({ rp, ...d, bestaetigt: b.uv }), alt = alle(rp).find(e => e.nutzer === roh.nutzer); T.speichere({ ...(alt && { id: alt.id }), art: 'passkey', rp, seite: txt(roh.seite), nutzer: txt(roh.nutzer, 200), name: txt(roh.name), anzeige: txt(roh.anzeige), cid: n.antwort.id, schluessel: n.schluessel, benutzt: Date.now() }); T.benutzt = Date.now(); f.meldung('Passkey gespeichert', { text: 'Verwalten', ruf: 'passwoerter' }); return n.antwort;
    }
    if (zu) { const a = await L.dialog(f, { titel: `Bei ${rp} mit Passkey anmelden`, text: 'Dein Passwortspeicher ist verschlossen.', wahl: [{ id: 'auf', name: 'Passwortspeicher öffnen' }, { id: 'nativ', name: 'Windows Hello, Handy oder Sicherheitsschlüssel' }] }); if (!a || !lebt()) return NEIN; if (a.wahl === 'nativ') return NATIV; if (!await L.tresorOeffnen(f) || !lebt()) return NEIN; } else if (!T.offen && !T.still()) return NATIV;
    const da = passend(rp, d.erlaubt); if (!da.length) return NATIV; const a = await L.dialog(f, { titel: `Bei ${rp} anmelden`, text: 'Womit möchtest du dich anmelden?', wahl: [...da.map(e => ({ id: e.id, name: `Passkey: ${e.name || e.anzeige || rp}` })), { id: 'nativ', name: 'Windows Hello, Handy oder Sicherheitsschlüssel' }] }); if (!a || !lebt()) return NEIN; if (a.wahl === 'nativ') return NATIV; const e = da.find(x => x.id === a.wahl); const b = e && await bestaetigt(f, d.uv); if (!b || !lebt() || !T.hole(e.id)) return NEIN; return meldeAn(T.hole(e.id), d, b);
  }
  ipcMain.handle('web:passkey', async (ev, was, d) => { try { return await los(ev, was, d); } catch (e) { console.error('Passkey:', e.message); return NATIV; } });
  ipcMain.on('web:passkeyAb', (ev, nr) => { const l = L.ansichten.vonWc(ev.sender.id); if (l?.passkey?.rahmen === ev.senderFrame && l.passkey.nr === nr) { l.passkey.fertig(NEIN); l.passkey = null; } });
}
