// Uebernimmt Lesezeichen und Verlauf aus Firefox und Chrome-Verwandten sowie Bereiche aus Arc.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { DatabaseSync } from 'node:sqlite';
const http = u => /^https?:/i.test(u ?? '');

export function quellen(heim = os.homedir(), env = process.env) {
  const o = [], da = p => fs.existsSync(p), lokal = env.LOCALAPPDATA ?? path.join(heim, 'AppData/Local'), roam = env.APPDATA ?? path.join(heim, 'AppData/Roaming');
  for (const w of [path.join(roam, 'Mozilla/Firefox/Profiles'), path.join(heim, '.mozilla/firefox'), path.join(heim, 'Library/Application Support/Firefox/Profiles')])
    if (da(w)) for (const p of fs.readdirSync(w)) if (da(path.join(w, p, 'places.sqlite'))) o.push({ art: 'firefox', name: `Firefox (${p.split('.').slice(1).join('.') || p})`, pfad: path.join(w, p) });
  const chrome = { Chrome: ['Google/Chrome/User Data', '.config/google-chrome'], Edge: ['Microsoft/Edge/User Data', '.config/microsoft-edge'], Brave: ['BraveSoftware/Brave-Browser/User Data', '.config/BraveSoftware/Brave-Browser'], Vivaldi: ['Vivaldi/User Data', '.config/vivaldi'] };
  for (const [n, [win, lin]] of Object.entries(chrome)) for (const w of [path.join(lokal, win), path.join(heim, lin)])
    if (da(w)) for (const p of fs.readdirSync(w)) if (/^(Default|Profile \d+)$/.test(p) && (da(path.join(w, p, 'Bookmarks')) || da(path.join(w, p, 'History')))) o.push({ art: 'chrome', name: p === 'Default' ? n : `${n} (${p})`, pfad: path.join(w, p) });
  const pakete = path.join(lokal, 'Packages'); const arc = [path.join(heim, 'Library/Application Support/Arc')];
  if (da(pakete)) for (const p of fs.readdirSync(pakete)) if (p.startsWith('TheBrowserCompany.Arc')) arc.push(path.join(pakete, p, 'LocalCache/Local/Arc'));
  for (const p of arc) if (da(path.join(p, 'StorableSidebar.json'))) o.push({ art: 'arc', name: 'Arc', pfad: p });
  return o;
}
// mozLz4: acht Zeichen Kennung, Laenge, dann ein LZ4-Block. Jede Laenge wird geprueft, die Datei kann kaputt sein.
export function entpackeMozLz4(b) {
  if (b.length < 12 || b.toString('latin1', 0, 8) !== 'mozLz40\0') throw Error('kein mozLz4'); const n = b.readUInt32LE(8); if (n > 300e6) throw Error('zu gross'); const o = Buffer.alloc(n); let i = 12, p = 0;
  const lang = x => { if (x === 15) for (let c = 255; c === 255;) { if (i >= b.length) throw Error('kaputt'); c = b[i++]; x += c; } return x; };
  while (i < b.length) { const t = b[i++], l = lang(t >> 4); if (i + l > b.length || p + l > n) throw Error('kaputt'); b.copy(o, p, i, i + l); i += l; p += l; if (i >= b.length) break; if (i + 2 > b.length) throw Error('kaputt'); const w = b.readUInt16LE(i); i += 2; const m = lang(t & 15) + 4; if (!w || w > p || p + m > n) throw Error('kaputt'); for (let k = 0; k < m; k++, p++) o[p] = o[p - w]; }
  return o.subarray(0, p);
}
// Offene Tabs aus Firefox: angeheftete und Gruppen (als Ordner) bleiben oben, der Rest liegt unter „Heute“
export function liesFirefoxTabs(j, name = 'Firefox') {
  const favoriten = [], fest = [], heute = []; let n = 0;   // angeheftete Tabs sind in Firefox kleine Symbole, hier Kacheln
  for (const w of j.windows ?? []) { if (w.isPrivate) continue; const g = new Map((w.groups ?? []).map(x => [x.id, { ordner: x.name || 'Gruppe', kinder: [] }]));
    for (const t of w.tabs ?? []) { const e = t.entries?.[Math.min((t.index || t.entries.length), t.entries.length) - 1]; if (!e || !http(e.url) || t.hidden || ++n > 400) continue; const x = { url: e.url, titel: e.title ?? '' }; if (t.pinned) favoriten.push(x); else if (g.has(t.groupId)) g.get(t.groupId).kinder.push(x); else heute.push(x); }
    fest.push(...[...g.values()].filter(x => x.kinder.length)); }
  return favoriten.length || fest.length || heute.length ? [{ name, favoriten, fest, heute }] : [];
}
// Datenbanken laufender Browser sind gesperrt: immer auf einer Kopie arbeiten
export function mitKopie(datei, f) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pr01ect-')), k = path.join(d, 'x.sqlite');
  try { for (const e of ['', '-wal']) if (fs.existsSync(datei + e)) fs.copyFileSync(datei + e, k + e); const db = new DatabaseSync(k); try { return f(db); } finally { db.close(); } } finally { fs.rmSync(d, { recursive: true, force: true }); }
}
export function lies(quelle) {
  const o = { lesezeichen: [], verlauf: [], bereiche: [] };
  if (quelle.art === 'firefox') mitKopie(path.join(quelle.pfad, 'places.sqlite'), db => {
    const eltern = new Map(db.prepare('select id,parent,title,type from moz_bookmarks').all().map(r => [r.id, r]));
    const worte = new Map(); try { for (const r of db.prepare('select keyword,place_id from moz_keywords').all()) worte.set(r.place_id, r.keyword); } catch { /* alte Fassung ohne Schlagworte */ }
    const WURZEL = { 'menu': '', 'toolbar': 'Symbolleiste', 'unfiled': 'Weitere', 'mobile': 'Mobil' };
    const pfad = p => { const t = []; for (let e = eltern.get(p); e && e.parent; e = eltern.get(e.parent)) t.unshift(Object.hasOwn(WURZEL, e.title) ? WURZEL[e.title] : e.title); return t.filter(Boolean); };
    const tags = new Set([...eltern.values()].filter(e => e.title === 'tags').map(e => e.id));
    for (const r of db.prepare('select b.title,b.parent,b.dateAdded z,p.url,p.id pid from moz_bookmarks b join moz_places p on p.id=b.fk where b.type=1').all()) { if (!http(r.url) || tags.has(eltern.get(r.parent)?.parent)) continue; o.lesezeichen.push({ url: r.url, titel: r.title ?? '', ordner: pfad(r.parent).join(' / '), schlagwort: worte.get(r.pid) ?? null, zeit: Math.round(r.z / 1000) }); }
    for (const r of db.prepare('select url,title,visit_count n,last_visit_date z from moz_places where visit_count>0 and hidden=0 order by z desc limit 50000').all()) if (http(r.url)) o.verlauf.push({ url: r.url, titel: r.title ?? '', besuche: r.n, zuletzt: Math.round((r.z ?? 0) / 1000) });
  });
  if (quelle.art === 'firefox') try {
    const da = ['sessionstore.jsonlz4', 'sessionstore-backups/recovery.jsonlz4', 'sessionstore-backups/previous.jsonlz4'].map(n => path.join(quelle.pfad, n)).filter(p => fs.existsSync(p)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
    if (da) o.bereiche = liesFirefoxTabs(JSON.parse(entpackeMozLz4(fs.readFileSync(da)).toString('utf8')), !quelle.name || /default/.test(quelle.name) ? 'Firefox' : quelle.name);
  } catch (e) { console.error('Firefox-Tabs:', e.message); }
  if (quelle.art === 'chrome') {
    const f = path.join(quelle.pfad, 'Bookmarks'), h = path.join(quelle.pfad, 'History'), zeit = t => Math.round(+t / 1000 - 11644473600000);
    if (fs.existsSync(f)) { const gehe = (n, p) => { if (n.type === 'url' && http(n.url)) o.lesezeichen.push({ url: n.url, titel: n.name, ordner: p.join(' / '), zeit: zeit(n.date_added) }); for (const c of n.children ?? []) gehe(c, c.type === 'folder' ? [...p, c.name] : p); }; for (const w of Object.values(JSON.parse(fs.readFileSync(f, 'utf8')).roots)) if (w?.children) gehe(w, []); }
    if (fs.existsSync(h)) try { mitKopie(h, db => { for (const r of db.prepare('select url,title,visit_count n,last_visit_time/1000 z from urls where hidden=0 order by z desc limit 50000').all()) if (http(r.url)) o.verlauf.push({ url: r.url, titel: r.title, besuche: r.n, zuletzt: r.z - 11644473600000 }); }); } catch (e) { if (!o.lesezeichen.length) throw e; o.ohneVerlauf = true; }   // laufender Browser sperrt die Datei: wenigstens die Lesezeichen
  }
  if (quelle.art === 'arc') o.bereiche = liesArc(JSON.parse(fs.readFileSync(path.join(quelle.pfad, 'StorableSidebar.json'), 'utf8')));
  return o;
}
// Arc legt Listen abwechselnd als [id, objekt, id, objekt] ab
export function liesArc(j) {
  const o = []; for (const c of j.sidebar?.containers ?? []) {
    if (!c.items || !c.spaces) continue; const obj = l => l.filter(x => x && typeof x === 'object'), items = new Map(obj(c.items).map(i => [i.id, i]));
    const baum = k => { const i = items.get(k); if (!i) return []; const t = i.data?.tab; if (t) return http(t.savedURL) ? [{ url: t.savedURL, titel: i.title ?? t.savedTitle ?? '' }] : []; const kinder = (i.childrenIds ?? []).flatMap(baum); return i.data?.list ? [{ ordner: i.title ?? 'Ordner', kinder }] : kinder; };
    for (const s of obj(c.spaces)) { const ids = s.containerIDs ?? [], nach = n => { const k = ids[ids.indexOf(n) + 1]; return k ? baum(k) : []; }; o.push({ name: s.title ?? 'Arc', fest: nach('pinned'), heute: nach('unpinned') }); }
  } return o;
}
