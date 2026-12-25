// node:sqlite auf dem Handy: gleiche Datenbank (mit Volltextsuche), Anweisungen gehen einzeln an Kotlin
import { ruf } from './nativ.js'; import { Buffer } from 'buffer';
const ein = v => v === undefined || v === null ? null : typeof v === 'number' ? Number.isInteger(v) ? { i: String(v) } : v : typeof v === 'bigint' ? { i: String(v) } : typeof v === 'boolean' ? { i: v ? '1' : '0' } : v instanceof Uint8Array ? { b: Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64') } : String(v), aus = v => v && typeof v === 'object' ? new Uint8Array(Buffer.from(v.b, 'base64')) : v;
export class DatabaseSync {
  constructor(p) { this.nr = ruf('sql.auf', { p }).nr; }
  exec(sql) { ruf('sql.los', { nr: this.nr, sql, art: 'exec', a: [] }); } close() { ruf('sql.zu', { nr: this.nr }); }
  prepare(sql) {
    let gut = false; const los = (art, a) => { const benannt = a.length && a[0] && typeof a[0] === 'object' && !(a[0] instanceof Uint8Array) ? Object.entries(a[0]).map(([k, v]) => [k, ein(v)]) : null, r = ruf('sql.los', { nr: this.nr, sql, art, ...(benannt ? { b: benannt, a: a.slice(1).map(ein) } : { a: a.map(ein) }) }); gut = true; return r; }, zeile = (r, z) => { const o = Object.create(null); r.s.forEach((n, i) => { o[n] = aus(z[i]); }); return o; };
    return { all: (...a) => { const r = los('all', a); return r.z.map(z => zeile(r, z)); }, get: (...a) => { const r = los('get', a); return r.z.length ? zeile(r, r.z[0]) : undefined; }, run: (...a) => { const r = los('run', a); return { changes: r.n, lastInsertRowid: r.id }; }, *iterate(...a) { yield* this.all(...a); }, setReadBigInts() {}, setAllowBareNamedParameters() {} };
  }
}
export default { DatabaseSync };
