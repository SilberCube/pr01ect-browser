// Sammelt alle sichtbaren deutschen Texte aus dem Quelltext: node werkzeuge/texte.js [fehlt]
import fs from 'node:fs'; import path from 'node:path';
const w = path.join(import.meta.dirname, '../src'), o = new Set(), deutsch = s => /[a-zA-ZäöüÄÖÜß]{2}/.test(s) && !/^[a-z][a-zA-Z0-9_.:-]*$/.test(s);
const zeichenkette = /'((?:[^'\\\n]|\\.)*)'/g, vorlage = /`((?:[^`\\]|\\.)*)`/g, sicht = s => /^[A-ZÄÖÜ„•]|[a-zäöüß]{2,} [a-zäöüß]{2,}/.test(s) && !/[<>{}=;]|^\w+:\/\/|\.(js|css|html|bin|exe)\b|^[A-Z_]+$|^Mozilla|^(Arrow\w*|Page\w*|Delete|Enter|Escape|Tab|Back|Space|Home|End)$/.test(s);
export function sammle(t, d, o) {
  t = t.replace(/^\s*\/\/.*$/gm, '').replace(/console\.error\([^\n;]*;/g, '').replace(/throw Error\([^\n;]*;/g, '').replace(/   \/\/ .*$/gm, '');
  if (d === 'ui') for (const m of t.matchAll(/(?:^|[>}]|html`)([^<>{}$`]*?)(?=<|\$\{)/gm)) { const s = m[1].replace(/\s+/g, ' ').trim(); if (deutsch(s) && !/[=;]|=>|\(\)|&&|\|\||\?|^\)|^[:,.]?\s*['`]/.test(s.replace(/\?$/, ''))) o.add(s); }
  if (d === 'ui') for (const m of t.matchAll(/\b(?:l|p|title|aria-label|aria-description|placeholder|alt)="([^"$]+)"/g)) if (deutsch(m[1])) o.add(m[1]);
  for (const m of t.matchAll(zeichenkette)) { const s = m[1].replace(/\\'/g, "'").replace(/\\n/g, '\n'); if (deutsch(s) && sicht(s)) o.add(s); }
  for (const m of t.matchAll(vorlage)) { if (/<\w|=>|:\/\/|;/.test(m[1].replace(/\$\{[^}]*\}/g, ''))) continue; const s = m[1].replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, '{}').replace(/\\n/g, '\n'); if (deutsch(s.replace(/\{\}/g, '')) && sicht(s.replace(/\{\}/g, 'X'))) o.add(s); }
}
for (const d of ['haupt', 'ui']) for (const f of fs.readdirSync(path.join(w, d))) if (/\.js$/.test(f) && !/preact|skripte/.test(f)) sammle(fs.readFileSync(path.join(w, d, f), 'utf8'), d, o);
export const texte = [...o].sort((a, b) => a.localeCompare(b, 'de')); if (process.argv[1].endsWith('texte.js')) { const da = process.argv[2] === 'fehlt' ? JSON.parse(fs.readFileSync(path.join(w, 'daten/en.json'))) : {}; console.log(texte.filter(t => !Object.hasOwn(da, t)).map(t => JSON.stringify(t)).join('\n')); }
