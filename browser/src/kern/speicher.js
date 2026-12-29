// Alles Dauerhafte liegt in einer SQLite-Datei. WAL: ein Absturz mitten im Schreiben beschaedigt nichts.
import { DatabaseSync } from 'node:sqlite'; import { hostVon } from './adresse.js';

const SCHEMA = `
create table if not exists kv(k text primary key, v text not null);
create table if not exists verlauf(id integer primary key, url text unique not null, titel text not null default '', besuche integer not null default 0, zuletzt integer not null, icon text);
create index if not exists verlauf_zeit on verlauf(zuletzt desc);
create virtual table if not exists logbuch using fts5(titel, inhalt, tokenize='unicode61 remove_diacritics 2');
create table if not exists lesezeichen(id integer primary key, url text not null, titel text not null default '', ordner text not null default '', schlagwort text, zeit integer not null);
create unique index if not exists lesezeichen_url on lesezeichen(url, ordner);
create table if not exists navigation(tab text primary key, json text not null);
create table if not exists downloads(id text primary key, url text, datei text, groesse integer, stand text, zeit integer);
create table if not exists icons(url text primary key, art text, daten blob, zeit integer);
create table if not exists boosts(host text primary key, json text not null);
create table if not exists rechte(host text, profil text, recht text, wert integer, primary key(host, profil, recht));`;

const like = w => '%' + w.replace(/[\\%_]/g, '\\$&') + '%';
const wahl = t => t.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);

// Benutzername und Passwort aus der Adresse gehoeren nicht in den Verlauf
const sauber = url => { if (!url.includes('@')) return url; try { const u = new URL(url); u.username = u.password = ''; return u.href; } catch { return url; } };

export class Speicher {
  constructor(datei) {
    this.db = new DatabaseSync(datei);
    try { this.db.exec('pragma journal_mode=wal; pragma synchronous=normal; pragma busy_timeout=2000; pragma secure_delete=on;' + SCHEMA); } catch (e) { this.db.close(); throw e; }   // offen gebliebene Dateien kann Windows nicht umbenennen
    try { this.db.exec("insert into logbuch(logbuch,rank) values('secure-delete',1)"); } catch { /* aelteres SQLite */ } try { this.db.exec('alter table downloads add column rest text'); } catch { /* Spalte ist schon da */ } this.b = new Map(); this.logosLesen();
  }
  q(sql) { let s = this.b.get(sql); if (!s) this.b.set(sql, s = this.db.prepare(sql)); return s; }
  zu() { this.b.clear(); this.db.close(); }
  buendel(f) { this.db.exec('begin'); try { const r = f(); this.db.exec('commit'); return r; } catch (e) { this.db.exec('rollback'); throw e; } }

  lies(k, sonst = null) { const r = this.q('select v from kv where k=?').get(k); if (!r) return sonst; try { return JSON.parse(r.v); } catch { return sonst; } }
  schreib(k, v) { this.q('insert into kv values(?,?) on conflict(k) do update set v=excluded.v').run(k, JSON.stringify(v)); }

  // --- Verlauf
  besuch(url, titel = '', zeit = Date.now()) { return this.q(`insert into verlauf(url,titel,besuche,zuletzt) values(?,?,1,?) on conflict(url) do update set besuche=besuche+1, zuletzt=max(zuletzt,excluded.zuletzt), titel=case when excluded.titel<>'' then excluded.titel else titel end returning id`).get(sauber(url), titel, zeit).id; }
  titel(url, titel, icon) { this.q('update verlauf set titel=?, icon=coalesce(?,icon) where url=?').run(titel, icon ?? null, sauber(url)); }
  verlauf({ text = '', vor = Number.MAX_SAFE_INTEGER, anzahl = 100 } = {}) {
    const w = wahl(text); return this.db.prepare(`select id,url,titel,besuche,zuletzt,icon from verlauf where zuletzt<? ${w.map(() => "and (url like ? escape '\\' or titel like ? escape '\\')").join(' ')} order by zuletzt desc limit ?`).all(vor, ...w.flatMap(x => [like(x), like(x)]), anzahl);
  }
  verlaufLoeschen({ id, seit, host } = {}) {
    const wo = id ? ['id=?', id] : host ? ["(url like ? escape '\\' or url like ? escape '\\')", like('://' + host + '/').slice(1), like('.' + host + '/').slice(1)] : ['zuletzt>=?', seit ?? 0];
    if (host) { wo[1] = '%' + wo[1]; wo[2] = '%' + wo[2]; }
    this.buendel(() => { this.db.prepare(`delete from logbuch where rowid in (select id from verlauf where ${wo[0]})`).run(...wo.slice(1)); this.db.prepare(`delete from verlauf where ${wo[0]}`).run(...wo.slice(1)); }); this.leereWal();
  }
  leereWal() { try { this.db.exec('pragma wal_checkpoint(truncate)'); } catch { /* spaeter */ } }
  // Nach "Alles loeschen": auch Zurueck-Listen, Symbole und freie Speicherseiten beseitigen
  grundreinigung(zustand) { this.db.exec("delete from navigation; delete from icons; insert into logbuch(logbuch) values('optimize')"); this.logos.clear(); if (zustand) this.schreib('zustand.alt', zustand); this.db.exec('vacuum'); this.leereWal(); }
  // Treffer fuer die Befehlsleiste, bewertet nach Haeufigkeit, Aktualitaet und Trefferart
  treffer(text, anzahl = 8, jetzt = Date.now()) {
    const w = wahl(text); if (!w.length) return [];
    const wo = w.map(() => "(url like ? escape '\\' or titel like ? escape '\\')").join(' and '), p = w.flatMap(x => [like(x), like(x)]);
    const v = this.db.prepare(`select url,titel,besuche,zuletzt,icon,0 as fest from verlauf where ${wo} order by besuche*1000000000000/(max(0,?-zuletzt)+86400000) desc limit 80`).all(...p, jetzt);
    const l = this.db.prepare(`select l.url,l.titel,coalesce(v.besuche,1) besuche,coalesce(v.zuletzt,l.zeit) zuletzt,v.icon,1 as fest from lesezeichen l left join verlauf v on v.url=l.url where ${wo.replaceAll('(url', '(l.url').replaceAll('or titel', 'or l.titel')} limit 60`).all(...p);
    const beste = new Map();
    for (const e of [...l, ...v]) {
      if (beste.has(e.url)) continue; const u = e.url.toLowerCase().replace(/^https?:\/\/(www\.)?/, ''), t = e.titel.toLowerCase(); let s = 0;
      for (const x of w) s += u.startsWith(x) ? 5 : t.startsWith(x) ? 3 : t.includes(' ' + x) ? 2 : 1;
      const tage = Math.max(0, jetzt - e.zuletzt) / 864e5; e.wert = s / w.length * (1 + Math.log2(1 + e.besuche)) * (0.35 + 1 / (1 + tage / 7)) * (e.fest ? 1.6 : 1) / (1 + u.length / 400); beste.set(e.url, e);
    }
    return [...beste.values()].sort((a, b) => b.wert - a.wert).slice(0, anzahl);
  }

  // --- Logbuch: Volltext besuchter Seiten, bleibt auf diesem Rechner
  notiere(url, titel, inhalt) {
    const r = this.q('select id from verlauf where url=?').get(sauber(url)); if (!r) return false;
    this.buendel(() => { this.q('delete from logbuch where rowid=?').run(r.id); this.q('insert into logbuch(rowid,titel,inhalt) values(?,?,?)').run(r.id, titel, inhalt.slice(0, 200_000)); }); return true;
  }
  logbuch(text, anzahl = 30) {
    const w = text.match(/"[^"]+"|[\p{L}\p{N}]+/gu); if (!w) return [];
    const frage = w.map(x => x[0] === '"' ? x : `"${x}"*`).join(' ');
    try {                                          // erst die besten Seiten bestimmen, dann nur fuer sie Ausschnitte bauen
      const ids = this.q('select rowid from logbuch where logbuch match ? order by bm25(logbuch,4,1) limit ?').all(frage, anzahl).map(r => r.rowid); if (!ids.length) return [];
      const m = new Map(this.db.prepare(`select v.id,v.url,v.titel,v.zuletzt,v.icon,snippet(logbuch,1,char(1),char(2),' … ',28) ausschnitt from logbuch join verlauf v on v.id=logbuch.rowid where logbuch match ? and logbuch.rowid in (${ids.join()})`).all(frage).map(r => [r.id, r])); return ids.map(i => m.get(i)).filter(Boolean);
    } catch { return []; }
  }

  // Ganze Texte zu einer Frage: eins der Worte genuegt
  gelesen(frage, zeit = null, anzahl = 12) { if (!frage) return []; try { return this.db.prepare(`select v.url,v.titel,v.zuletzt,v.icon,l.inhalt from logbuch l join verlauf v on v.id=l.rowid where logbuch match ? ${zeit ? 'and v.zuletzt>=? and v.zuletzt<?' : ''} order by bm25(logbuch,4,1) limit ?`).all(frage, ...(zeit ?? []), anzahl); } catch { return []; } }

  // --- Lesezeichen
  lesezeichen(text = '') { const w = wahl(text); return this.db.prepare(`select l.*,v.icon from lesezeichen l left join verlauf v on v.url=l.url where 1 ${w.map(() => "and (l.url like ? escape '\\' or l.titel like ? escape '\\' or l.ordner like ? escape '\\')").join(' ')} order by ordner,l.titel collate nocase`).all(...w.flatMap(x => [like(x), like(x), like(x)])).map(b => b.icon ? b : { ...b, icon: this.logo(b.url) }); }
  merke({ url, titel = '', ordner = '', schlagwort = null, zeit = Date.now() }) { this.q('insert into lesezeichen(url,titel,ordner,schlagwort,zeit) values(?,?,?,?,?) on conflict(url,ordner) do update set titel=excluded.titel, schlagwort=coalesce(excluded.schlagwort,schlagwort)').run(url, titel, ordner, schlagwort || null, zeit); }
  aendereLesezeichen(id, { titel, ordner, schlagwort }) { this.q('update or replace lesezeichen set titel=?,ordner=?,schlagwort=? where id=?').run(titel ?? '', ordner ?? '', schlagwort?.trim().toLowerCase() || null, id); }
  vergiss({ id, url }) { if (id) this.q('delete from lesezeichen where id=?').run(id); else this.q('delete from lesezeichen where url=?').run(url); }
  // In welchen Bereichen ein Ordner der Lesezeichenleiste steht, je Pfad eine Liste
  leisteOrte() { return this.lies('leisteOrte', {}); }
  leisteOrt(ordner, bereiche) { const o = this.leisteOrte(); if (bereiche?.length) o[ordner] = bereiche; else delete o[ordner]; this.schreib('leisteOrte', o); }
  ordnerUmbenennen(alt, neu) { const o = this.leisteOrte()[alt]; if (o && alt !== neu) { const da = this.q("select 1 from lesezeichen where ordner=? or ordner like ? escape '\\' limit 1").get(neu, like(neu + ' / ').slice(1)); this.leisteOrt(alt); if (!da) this.leisteOrt(neu, o); } this.q("update or replace lesezeichen set ordner=? || substr(ordner,?) where ordner=? or ordner like ? escape '\\'").run(neu, alt.length + 1, alt, like(alt + ' / ').slice(1)); }
  ordnerWeg(o) { if (this.leisteOrte()[o]) this.leisteOrt(o); this.q("delete from lesezeichen where ordner=? or ordner like ? escape '\\'").run(o, like(o + ' / ').slice(1)); }
  gemerkt(url) { return !!this.q('select 1 from lesezeichen where url=?').get(url); }
  schlagworte() { return Object.fromEntries(this.q('select schlagwort k,titel,url from lesezeichen where schlagwort is not null').all().map(r => [r.k, [r.titel, r.url]])); }

  // --- Kleinteile
  navSpeichern(tab, json) { this.q('insert into navigation values(?,?) on conflict(tab) do update set json=excluded.json').run(tab, JSON.stringify(json)); }
  navLesen(tab) { const r = this.q('select json from navigation where tab=?').get(tab); return r ? JSON.parse(r.json) : null; }
  navAufraeumen(behalten) { const s = new Set(behalten); for (const { tab } of this.q('select tab from navigation').all()) if (!s.has(tab)) this.q('delete from navigation where tab=?').run(tab); }
  iconSpeichern(url, art, daten) { this.q('insert or replace into icons values(?,?,?,?)').run(url, art, daten, Date.now()); }
  // Logos je Webseite liegen als „logo:host“ bei den Symbolen. Leere Daten: Die Seite hat keins, nach zwei Wochen wird noch einmal gefragt.
  logosLesen() { this.logos = new Map(this.db.prepare("select url,length(daten) n from icons where url>='logo:' and url<'logo;' and (length(daten)>0 or zeit>?)").all(Date.now() - 14 * 864e5).map(r => [r.url.slice(5), r.n > 0])); }
  logoSpeichern(host, art, daten) { this.iconSpeichern('logo:' + host, art, daten); this.logos.set(host, daten.length > 0); }
  logo(url) { const h = hostVon(url); return this.logos.get(h) ? 'logo:' + h : null; }
  logoAusVerlauf(url) { const o = new URL(url).origin; return this.q('select i.art,i.daten from verlauf v join icons i on i.url=v.icon where v.url>=? and v.url<? and length(i.daten)>0 order by v.url=? desc, v.zuletzt desc limit 1').get(o + '/', o + '0', url); }
  icon(url) { return this.q('select art,daten,zeit from icons where url=?').get(url); }
  boost(host) { const r = this.q('select json from boosts where host=?').get(host); return r ? JSON.parse(r.json) : null; }
  boostSpeichern(host, b) { if (b) this.q('insert or replace into boosts values(?,?)').run(host, JSON.stringify(b)); else this.q('delete from boosts where host=?').run(host); }
  boosts() { return this.q('select host,json from boosts order by host').all().map(r => ({ host: r.host, ...JSON.parse(r.json) })); }
  recht(host, profil, recht) { const r = this.q('select wert from rechte where host=? and profil=? and recht=?').get(host, profil, recht); return r ? !!r.wert : null; }
  rechtSpeichern(host, profil, recht, wert) { if (wert === null) this.q('delete from rechte where host=? and profil=? and recht=?').run(host, profil, recht); else this.q('insert or replace into rechte values(?,?,?,?)').run(host, profil, recht, +wert); }
  rechte() { return this.q('select * from rechte order by host').all(); }
  downloadSpeichern(d) { this.q('insert or replace into downloads(id,url,datei,groesse,stand,zeit,rest) values(?,?,?,?,?,?,?)').run(d.id, d.url, d.datei, d.groesse, d.stand, d.zeit, d.rest ? JSON.stringify(d.rest) : null); }
  downloads(anzahl = 200) { return this.q('select * from downloads order by zeit desc limit ?').all(anzahl).map(d => ({ ...d, rest: d.rest ? JSON.parse(d.rest) : null })); }
  downloadsLeeren() { this.db.exec("delete from downloads where stand<>'laeuft'"); }
}
