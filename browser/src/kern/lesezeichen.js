// Lesezeichen als HTML-Datei: das Format, das alle Browser lesen und schreiben (Netscape Bookmark File)
const AUS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }, sicher = s => String(s ?? '').replace(/[&<>"]/g, c => AUS[c]);
const klar = s => s.replace(/<[^>]*>/g, '').replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (g, k) => { try { return k[0] === '#' ? String.fromCodePoint(/^#x/i.test(k) ? parseInt(k.slice(2), 16) : +k.slice(1)) : { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[k.toLowerCase()]; } catch { return g; } }).trim();
// Was oben in der Lesezeichenleiste steht: ohne Ordner oder aus der Symbolleiste
export const inLeiste = b => !b.ordner || b.ordner.split(' / ')[0] === 'Symbolleiste';
// Dieselben Lesezeichen als Baum: je Ebene zuerst die Ordner, dann die Seiten. Die Symbolleiste selbst ist die oberste Ebene.
export function leistenBaum(liste) {
  const wurzel = { k: [] }; for (const b of liste.filter(inLeiste)) { let o = wurzel; for (const t of (b.ordner || '').split(' / ').slice(1)) { let u = o.k.find(x => x.k && x.ordner === t); if (!u) o.k.push(u = { ordner: t, k: [] }); o = u; } if (!o.k.some(x => x.url === b.url)) o.k.push({ url: b.url, titel: b.titel, icon: b.icon }); }
  const ordne = k => [...k.filter(x => x.k).map(x => ({ ...x, k: ordne(x.k) })), ...k.filter(x => !x.k)]; return ordne(wurzel.k);
}
// Was davon ein Bereich zeigt. orte: { 'Symbolleiste / Uni': [Bereich, ...] }; ohne Eintrag, oder wenn es keinen der Bereiche mehr gibt, ist ein Ordner ueberall da.
export const ordnerOrte = (orte, name, bereiche) => (orte['Symbolleiste / ' + name] ?? []).filter(k => bereiche.some(b => b.id === k));
export const leisteFuer = (baum, orte, bereich, bereiche) => baum.filter(o => { if (!o.k) return true; const l = ordnerOrte(orte, o.ordner, bereiche); return !l.length || l.includes(bereich); });
export function alsHtml(liste) {
  const wurzel = { k: new Map(), l: [] }; for (const b of liste) { let o = wurzel; for (const t of (b.ordner || '').split(' / ').filter(Boolean)) { if (!o.k.has(t)) o.k.set(t, { k: new Map(), l: [] }); o = o.k.get(t); } o.l.push(b); }
  const gehe = (o, e) => [...o.l.map(b => `${e}<DT><A HREF="${sicher(b.url)}" ADD_DATE="${Math.round(b.zeit / 1000)}"${b.schlagwort ? ` SHORTCUTURL="${sicher(b.schlagwort)}"` : ''}>${sicher(b.titel || b.url)}</A>`), ...[...o.k].flatMap(([n, x]) => [`${e}<DT><H3>${sicher(n)}</H3>`, `${e}<DL><p>`, ...gehe(x, e + '    '), `${e}</DL><p>`])];
  return `<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n<TITLE>Bookmarks</TITLE>\n<H1>Bookmarks</H1>\n<DL><p>\n${gehe(wurzel, '    ').join('\n')}\n</DL><p>\n`;
}
export function liesHtml(html) {
  const o = [], pfad = []; let naechster = null;
  for (const m of html.matchAll(/<h3([^>]*)>([\s\S]*?)<\/h3>|<a\s([^>]*)>([\s\S]*?)<\/a>|<(\/?)dl\b[^>]*>/gi)) {
    if (m[2] !== undefined) naechster = /PERSONAL_TOOLBAR_FOLDER="true"/i.test(m[1]) ? 'Symbolleiste' : klar(m[2]);
    else if (m[4] !== undefined) { const a = n => klar(new RegExp(`${n}="([^"]*)"`, 'i').exec(m[3])?.[1] ?? ''), url = a('href'); if (/^https?:/i.test(url)) o.push({ url, titel: klar(m[4]), ordner: pfad.filter(Boolean).join(' / '), schlagwort: a('shortcuturl').toLowerCase() || null, zeit: (+a('add_date') || Date.now() / 1000) * 1000 }); }
    else if (m[5]) pfad.pop(); else { pfad.push(naechster); naechster = null; }
  } return o;
}
