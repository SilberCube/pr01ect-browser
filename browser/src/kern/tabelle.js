// Tabellen aus Webseiten: Zahlen erkennen, fuer Excel ablegen (Zwischenablage und .xlsx), ins Notizbuch legen
import { crc32, deflateRawSync } from 'node:zlib';
const sauber = t => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, ''), esc = t => sauber(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Trennt die Seite Nachkommastellen mit Komma oder Punkt? Eindeutige Zellen entscheiden, sonst die Sprache der Seite.
export function komma(zeilen, sprache = '') {
  const de = /^(de|fr|es|it|nl|pl|pt|da|sv|nb|no|fi|cs|sk|ru|uk|tr|el|hu|ro|bg|hr|sl)\b/i.test(sprache); let k = 0, p = 0;
  for (const z of zeilen) for (const c of z) { const t = c.replace(/[\s%+\-\u2212]/g, ''); if (/^\d{1,3}(\.\d{3})+,\d+$|^\d+,(\d{1,2}|\d{4,})$/.test(t)) k++; else if (/^\d{1,3}(,\d{3})+\.\d+$/.test(t) || !de && /^\d+\.(\d{1,2}|\d{4,})$/.test(t)) p++; }
  return k === p ? de || !sprache : k > p;
}
// Nur was sicher eine Zahl ist. Fuehrende Nullen, Datum, Telefonnummern und lange Kennungen bleiben Text.
export function zahl(text, mitKomma) {
  const m = /^([+\-\u2212]?)(\d[\d.,\u00a0\u202f ']*)( ?%)?$/.exec(text.trim()); if (!m) return null; const [g, d] = mitKomma ? ['.', ','] : [',', '.'], teile = m[2].trim().split(d); if (teile.length > 2) return null;
  let [a, b = ''] = teile; if (teile.length === 2 && !/^\d+$/.test(b)) return null; if (!/^\d+$/.test(a)) { const tr = [...a].find(c => !/\d/.test(c)); if (![g, ' ', '\u00a0', '\u202f', "'"].includes(tr)) return null; const s = a.split(tr); if (!/^[1-9]\d{0,2}$/.test(s[0]) || !s.slice(1).every(x => /^\d{3}$/.test(x))) return null; a = s.join(''); }
  if (/^0\d/.test(a) || (a + b).length > 15) return null; const n = +`${a}.${b || 0}` * (/[-\u2212]/.test(m[1]) ? -1 : 1); return m[3] ? { n: +(n / 100).toPrecision(15), prozent: true, stellen: b.length } : { n, stellen: b.length };
}
// Zwischenablage: Excel nimmt das HTML und liest den Wert aus x:num. Alles andere bleibt Text, damit eine Zelle von einer fremden Seite nie als Formel rechnet.
export function alsHtml(d) {
  const k = komma(d.z, d.sprache); return `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><meta charset="utf-8"><table>${d.z.map((z, i) => `<tr>${z.map(c => { const n = zahl(c, k), t = i < d.kopf ? 'th' : 'td'; return n ? `<${t} x:num="${n.n}"${n.prozent ? ` style="mso-number-format:'0${n.stellen ? '\\.' + '0'.repeat(n.stellen) : ''}%'"` : ''}>${esc(c)}</${t}>` : `<${t} style="mso-number-format:'\\@'">${esc(c)}</${t}>`; }).join('')}</tr>`).join('')}</table></html>`;
}
export const alsText = d => d.z.map(z => z.map(c => { const t = sauber(c).replace(/[\t\r\n]+/g, ' '); return /^[=@]|^[+\-](?![\d.,\s]+%?$)/.test(t) ? "'" + t : t; }).join('\t')).join('\r\n');
const spalte = i => { let s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
function zip(dateien) {
  const l = [], v = []; let p = 0; for (const [n, t] of Object.entries(dateien)) { const r = Buffer.from(t), c = deflateRawSync(r), N = Buffer.from(n), k = Buffer.alloc(30), e = Buffer.alloc(46), q = crc32(r); k.writeUInt32LE(0x04034b50); k.writeUInt16LE(20, 4); k.writeUInt16LE(8, 8); k.writeUInt16LE(33, 12); k.writeUInt32LE(q, 14); k.writeUInt32LE(c.length, 18); k.writeUInt32LE(r.length, 22); k.writeUInt16LE(N.length, 26); e.writeUInt32LE(0x02014b50); e.writeUInt16LE(20, 4); k.copy(e, 6, 4, 30); e.writeUInt32LE(p, 42); l.push(k, N, c); v.push(e, N); p += 30 + N.length + c.length; }
  const z = Buffer.concat(v), e = Buffer.alloc(22), n = Object.keys(dateien).length; e.writeUInt32LE(0x06054b50); e.writeUInt16LE(n, 8); e.writeUInt16LE(n, 10); e.writeUInt32LE(z.length, 12); e.writeUInt32LE(p, 16); return Buffer.concat([...l, z, e]);
}
export function alsXlsx(d) {
  const K = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006', k = komma(d.z, d.sprache), breit = d.z[0].map((_, i) => Math.min(60, Math.max(8, ...d.z.slice(0, 400).map(z => (z[i] ?? '').length + 2))));
  // Stile: 0 normal, 1 Kopf, 2 Text, 3 Prozent, 4 Prozent mit Stellen
  const zelle = (c, x, y) => { if (!c) return ''; const o = spalte(x) + (y + 1), kopf = y < d.kopf, n = zahl(c, k); return n ? `<c r="${o}"${kopf ? ' s="1"' : n.prozent ? ` s="${n.stellen ? 4 : 3}"` : ''}><v>${n.n}</v></c>` : `<c r="${o}" s="${kopf ? 1 : 2}" t="inlineStr"><is><t xml:space="preserve">${esc(c).slice(0, 32_000)}</t></is></c>`; };
  return zip({
    '[Content_Types].xml': `${K}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    '_rels/.rels': `${K}<Relationships xmlns="${P}/relationships"><Relationship Id="r1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${K}<workbook xmlns="${M}" xmlns:r="${R}"><sheets><sheet name="${esc((d.titel || 'Tabelle').replace(/[\\/?*[\]:']/g, ' ').trim().slice(0, 31).trim() || 'Tabelle')}" sheetId="1" r:id="r1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${K}<Relationships xmlns="${P}/relationships"><Relationship Id="r1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Type="${R}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `${K}<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/><xf xfId="0" numFmtId="49" applyNumberFormat="1"/><xf xfId="0" numFmtId="9" applyNumberFormat="1"/><xf xfId="0" numFmtId="10" applyNumberFormat="1"/></cellXfs></styleSheet>`,
    'xl/worksheets/sheet1.xml': `${K}<worksheet xmlns="${M}">${d.kopf ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${d.kopf}" topLeftCell="A${d.kopf + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : ''}<cols>${breit.map((b, i) => `<col min="${i + 1}" max="${i + 1}" width="${b}" customWidth="1"/>`).join('')}</cols><sheetData>${d.z.map((z, y) => `<row r="${y + 1}">${z.map((c, x) => zelle(c, x, y)).join('')}</row>`).join('')}</sheetData></worksheet>`,
  });
}
// Notizbuch: hoechstens 30 Spalten und 300 Zeilen, zusammen nicht breiter als ein Blatt
export function alsDing(d) {
  const z = d.z.slice(0, 300).map(r => r.slice(0, 30)), roh = z[0].map((_, i) => Math.min(240, Math.max(44, 14 + 6.4 * Math.max(...z.map(r => r[i].length))))), s = roh.reduce((a, b) => a + b, 0), f = Math.min(1, Math.max(660, z[0].length * 44) / s), sp = roh.map(b => Math.max(30, Math.round(b * f))), w = sp.reduce((a, b) => a + b, 0);
  const h = z.reduce((a, r) => a + 8 + 15 * Math.max(1, ...r.map((c, i) => Math.ceil(c.length * 6.4 / Math.max(20, sp[i] - 12)))), 0); return { ding: { art: 'tabelle', x: 0, y: 0, w, h, sp, g: 11, f: '#241a33', zl: z.map(r => r.map(c => ({ l: [[sauber(c)]] }))), ...(d.kopf && { kopf: 1 }) }, h, gekuerzt: z.length < d.z.length || z[0].length < d.z[0].length };
}
