// Womit sich der Browser erinnert, wie du auf etwas gekommen bist: Markierungen, Quellen, Spuren (welche Seite fuehrte wohin), Zeitpunkte (Tabs von damals).
import { randomUUID } from 'node:crypto';
const TAG = 864e5, web = u => /^https?:/.test(u ?? ''), id = () => randomUUID().slice(0, 8);
export const ohneAnker = u => { try { const x = new URL(u); x.username = x.password = ''; x.hash = ''; return x.href; } catch { return u; } };
export const FARBEN_M = ['gelb', 'gruen', 'blau', 'rosa'];
export class Gedaechtnis {
  constructor(sp) {
    this.sp = sp; sp.db.exec(`create table if not exists markierung(id text primary key, url text not null, titel text not null default '', text text not null, vor text not null default '', nach text not null default '', farbe text not null default 'gelb', notiz text not null default '', zeit integer not null);
create index if not exists markierung_url on markierung(url);
create table if not exists quelle(id text primary key, url text unique not null, json text not null, zeit integer not null);
create table if not exists spur(id integer primary key, von text not null, nach text not null, zeit integer not null);
create index if not exists spur_nach on spur(nach, zeit); create index if not exists spur_zeit on spur(zeit);
create table if not exists zeitpunkt(zeit integer primary key, anzahl integer not null, json text not null);`);
  }
  q(s) { return this.sp.q(s); }
  // --- Markierungen
  markiere({ url, titel = '', text, vor = '', nach = '', farbe = 'gelb', notiz = '', zeit = Date.now(), id: i = id() }) { url = ohneAnker(url); text = String(text).trim().slice(0, 5000); if (!web(url) || !text) return null; const da = this.q('select id from markierung where url=? and text=? and vor=?').get(url, text, vor); if (da) { this.q('update markierung set farbe=? where id=?').run(farbe, da.id); return da.id; } this.q('insert or replace into markierung values(?,?,?,?,?,?,?,?,?)').run(i, url, titel, text, vor.slice(-60), nach.slice(0, 60), FARBEN_M.includes(farbe) ? farbe : 'gelb', String(notiz).slice(0, 5000), zeit); return i; }
  marken(url) { return this.q('select * from markierung where url=? order by zeit').all(ohneAnker(url)); }
  marke(i) { return this.q('select * from markierung where id=?').get(i); }
  markenAlle(text = '') { const w = text.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6), p = x => '%' + x.replace(/[\\%_]/g, '\\$&') + '%'; return this.sp.db.prepare(`select m.*,v.icon from markierung m left join verlauf v on v.url=m.url where 1 ${w.map(() => "and (m.text like ? escape '\\' or m.titel like ? escape '\\' or m.notiz like ? escape '\\' or m.url like ? escape '\\')").join(' ')} order by m.zeit desc limit 2000`).all(...w.flatMap(x => [p(x), p(x), p(x), p(x)])); }
  markeAendern(i, { farbe, notiz }) { if (farbe && FARBEN_M.includes(farbe)) this.q('update markierung set farbe=? where id=?').run(farbe, i); if (notiz !== undefined) this.q('update markierung set notiz=? where id=?').run(String(notiz).slice(0, 5000), i); }
  markeWeg(i) { this.q('delete from markierung where id=?').run(i); }
  // --- Quellen
  quelleRein(q) { const da = this.q('select id from quelle where url=?').get(q.url); if (da) { this.q('update quelle set json=?,zeit=? where id=?').run(JSON.stringify(q), Date.now(), da.id); return da.id; } const i = id(); this.q('insert into quelle values(?,?,?,?)').run(i, q.url, JSON.stringify(q), Date.now()); return i; }
  quellen() { return this.q('select id,json from quelle order by zeit desc').all().map(r => ({ id: r.id, ...JSON.parse(r.json) })); }
  quelleAendern(i, w) { const r = this.q('select json from quelle where id=?').get(i); if (r) this.q('update quelle set json=? where id=?').run(JSON.stringify({ ...JSON.parse(r.json), ...w }), i); }
  quelleWeg(i) { this.q('delete from quelle where id=?').run(i); }
  // --- Spuren
  spur(von, nach, zeit = Date.now()) { von = ohneAnker(von); nach = ohneAnker(nach); if (von === nach || !web(von) || !web(nach)) return; const da = this.q('select id from spur where von=? and nach=? and zeit>?').get(von, nach, zeit - TAG / 2); if (!da) this.q('insert into spur(von,nach,zeit) values(?,?,?)').run(von, nach, zeit); }
  seite(u) { return this.q('select titel,icon,zuletzt from verlauf where url=? or url=? order by zuletzt desc limit 1').get(u, u + '#') ?? {}; }
  // Der Weg zu einer Seite, vom Anfang her
  weg(url, vor = Infinity) { const l = [], da = new Set(); let u = ohneAnker(url), t = Math.min(vor, Number.MAX_SAFE_INTEGER); while (u && !da.has(u) && l.length < 60) { da.add(u); const r = this.q('select von,zeit from spur where nach=? and zeit<=? order by zeit desc limit 1').get(u, t); l.unshift({ url: u, zeit: r?.zeit ?? null, ...this.seite(u) }); u = r?.von; t = r?.zeit ?? t; } return l; }
  // Alle Faeden eines Zeitraums als Baeume: { url, titel, icon, zeit, marken, kinder }
  faeden(seit, bis = Date.now() + 1) {
    const k = new Map(), hat = new Set(), wurzeln = [], punkt = (u, z) => { let n = k.get(u); if (!n) k.set(u, n = { url: u, zeit: z, kinder: [] }); return n; }, drin = (n, x) => n === x || n.kinder.some(c => drin(c, x));
    for (const r of this.q('select von,nach,zeit from spur where zeit>=? and zeit<? order by zeit limit 6000').all(seit, bis)) { const a = punkt(r.von, r.zeit), b = punkt(r.nach, r.zeit); if (hat.has(b) || drin(b, a)) continue; hat.add(b); b.zeit = r.zeit; a.kinder.push(b); }
    const m = new Map(this.q('select url,count(*) n from markierung group by url').all().map(r => [r.url, r.n])); for (const n of k.values()) { const s = this.seite(n.url); n.titel = s.titel ?? ''; n.icon = s.icon ?? null; n.marken = m.get(n.url) ?? 0; if (!hat.has(n)) wurzeln.push(n); }
    const zuletzt = n => Math.max(n.zeit, ...n.kinder.map(zuletzt)), groesse = n => 1 + n.kinder.reduce((s, c) => s + groesse(c), 0); return wurzeln.map(n => ({ ...n, zuletzt: zuletzt(n), anzahl: groesse(n) })).sort((a, b) => b.zuletzt - a.zuletzt);
  }
  spurTage() { return this.q("select distinct date(zeit/1000,'unixepoch','localtime') d from spur order by d desc limit 400").all().map(r => r.d); }
  // --- Zeitpunkte
  static bild(z) { const alle = (l, ort) => l.flatMap(k => { const n = z.knoten[k]; return !n ? [] : n.art === 'tab' ? (web(n.url) ? [[n.url, (n.name ?? n.titel ?? '').slice(0, 200), ort]] : []) : alle(n.kinder, ort); }); const fav = new Set(); return z.bereiche.map(b => { const f = fav.has(b.profil) ? [] : alle(z.favoriten[b.profil] ?? [], 'favoriten'); fav.add(b.profil); return { id: b.id, name: b.name, farbe: b.farbe, ...(b.welt && { welt: b.welt }), tabs: [...f, ...alle(b.fest, 'fest'), ...alle(b.heute, 'heute')] }; }); }
  halteFest(z, zeit = Date.now()) {
    const l = this.q('select zeit,json from zeitpunkt order by zeit desc limit 1').get(); if (l && zeit - l.zeit < 6e5) return false; const b = Gedaechtnis.bild(z), n = b.reduce((s, x) => s + x.tabs.length, 0), j = JSON.stringify(b), kern = s => JSON.stringify(JSON.parse(s).map(x => [x.id, x.tabs.map(t => t[0])])); if (!n || (l && kern(l.json) === kern(j))) return false;
    this.q('insert or replace into zeitpunkt values(?,?,?)').run(zeit, n, j); if (Math.random() < .1) this.duenneAus(zeit); return true;
  }
  // Zwei Tage lang alles, zwei Wochen lang einer je Stunde, danach einer am Tag, nach einem Jahr nichts mehr
  duenneAus(jetzt = Date.now()) { let zuletzt = null; const weg = []; for (const { zeit } of this.q('select zeit from zeitpunkt order by zeit desc').all()) { const a = jetzt - zeit, k = a < 2 * TAG ? null : a < 14 * TAG ? 'h' + Math.floor(zeit / 36e5) : a < 366 * TAG ? 'd' + Math.floor(zeit / TAG) : 'weg'; if (k === 'weg' || (k && k === zuletzt)) weg.push(zeit); zuletzt = k; } if (weg.length) this.sp.buendel(() => weg.forEach(z => this.q('delete from zeitpunkt where zeit=?').run(z))); this.q('delete from spur where zeit<?').run(jetzt - 400 * TAG); }
  zeitpunkte() { return this.q('select zeit,anzahl from zeitpunkt order by zeit').all(); }
  zeitpunkt(zeit) { const r = this.q('select zeit,json from zeitpunkt where zeit<=? order by zeit desc limit 1').get(zeit) ?? this.q('select zeit,json from zeitpunkt order by zeit limit 1').get(); return r ? { zeit: r.zeit, bereiche: JSON.parse(r.json) } : null; }
  // Verlauf loeschen loescht auch Spuren und Zeitpunkte. Markierungen und Quellen hast du selbst angelegt, sie bleiben.
  vergiss({ seit, host, url } = {}) { if (url) { const u = ohneAnker(url); this.q('delete from spur where von=? or nach=?').run(u, u); } else if (host) { const gilt = u => { try { const h = new URL(u).hostname; return h === host || h.endsWith('.' + host); } catch { return false; } }; for (const r of this.q('select id,von,nach from spur').all()) if (gilt(r.von) || gilt(r.nach)) this.q('delete from spur where id=?').run(r.id); } else { this.q('delete from spur where zeit>=?').run(seit ?? 0); this.q('delete from zeitpunkt where zeit>=?').run(seit ?? 0); } }
}
