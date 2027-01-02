// Moodle-Kurse lesen und ihre Dateien einordnen. Ohne Netz und ohne Fenster, damit es sich pruefen laesst.
// Aufbau im Notizbuch: Modul (Gruppe) > Vorlesung, Übung, ... (Abschnitt) > Übung 5 (Seite) > Lösung 5 (Unterseite)

export const ABSCHNITTE = { vorlesung: 'Vorlesung', uebung: 'Übung', praktikum: 'Praktikum', klausur: 'Klausuren' }, ALS_SEITE = ['pdf', 'docx', 'doc', 'pptx', 'ppt', 'odt', 'odp'];
const V = '(?<![a-zäöüß])', H = '(?![a-zäöüß])', re = s => RegExp(s, 'i'), KURZ = '(?:üb|ueb|ue|vrü|vrue|vü|gü|hü|ha)';
// Starke Woerter sagen, was es ist. Schwache nur, wenn kein starkes da ist: "Folien zur Übung 3" gehoert zur Uebung
const STARK = [['klausur', re(`klausur|prüfung|pruefung|${V}(mock |final |midterm )?exams?${H}`)], ['uebung', re(`übung|uebung|exercise|tutori|hausaufgabe|homework|aufgabenblatt|aufgabenblätter|problem set|${V}${KURZ}${H}`)], ['praktikum', re(`praktikum|praktika|${V}(labor|labs?${H}|versuch)`)], ['vorlesung', re(`vorlesung|lecture|${V}vl${H}`)]];
const SCHWACH = [['uebung', re(`${V}(blatt|sheet|aufgaben?|assignment)${H}`)], ['vorlesung', re(`foliensatz|${V}(folien|slides|skript|skriptum|script|kapitel|chapter|handout)`)]], LOESUNG = re(`lösung|loesung|solution|${V}(lsg|lsng|sol)${H}`), MITSCHRIFT = re('mitschrift|mitschrieb|tafelbild|tafelanschrieb'), WERBUNG = re('werbung|sponsor');
// Folien gibt es manchmal doppelt: leer zum Mitschreiben und spaeter ausgefuellt
const LEER = `(?:un|nicht )(?:ausgefüllt|ausgefuellt|beschrieben|annotiert)[a-z]*|unannotated|${V}(?:leer(?:e[nrs]?)?|blanko|blank|empty)${H}|ohne (?:notizen|anmerkungen)|zum (?:ausfüllen|mitschreiben)|lücken(?:text|skript|folien)`, VOLL = re('ausgefüllt|ausgefuellt|annotiert|annotated|beschriebene|handschriftlich|mit (notizen|anmerkungen|mitschrift)|' + V + 'filled');
const fuellung = t => { const l = re(LEER).test(t), v = VOLL.test(t.replace(RegExp(LEER, 'gi'), ' ')); return l === v ? null : l ? 'leer' : 'voll'; }, ohneFuellung = t => stamm(t.replace(RegExp(LEER + '|' + VOLL.source, 'gi'), ' '));
const EINHEIT = `(?:klausur|übung|uebung|exercise|tutorium|tutorial|hausaufgabe|homework|blatt|sheet|set|praktikum|labor|lab|versuch|vorlesung|lecture|kapitel|chapter|lösung|loesung|solution|lsg|folien|slides|assignment|aufgaben?|teil|${V}(?:vl|${KURZ}))`;
// Mehrere Reihen in einem Kurs: Gruppenübung 1 ist nicht Vorrechenübung 1. Tutorien behalten ihren eigenen Namen
const REIHEN = [['Vorrechenübung', re(`vorrechen|${V}(vrü|vrue|vü)${H}`)], ['Gruppenübung', re(`gruppen[ -]?(übung|uebung|lösung|loesung|aufgabe)|${V}gü${H}`)], ['Hörsaalübung', re(`hörsaal|hoersaal|${V}hü${H}`)], ['Hausübung', re(`haus[ -]?(übung|uebung|aufgabe)|homework|${V}ha${H}`)], ['Tutorium', re('tutori')]], reihe = t => REIHEN.find(([, r]) => r.test(t))?.[0] ?? '';

export const endung = n => /\.([a-z0-9]{1,8})$/i.exec(String(n ?? ''))?.[1].toLowerCase() ?? '';
const ohneEndung = n => /[a-z]/i.test(endung(n)) ? n.slice(0, -endung(n).length - 1) : n;
// Unterstriche weg, fuer die Suche nach Woertern auch Grossbuchstaben in der Mitte trennen
const schoen = t => String(t ?? '').normalize('NFC').replace(/%20/g, ' ').replace(/[_+]+/g, ' ').replace(/\s+/g, ' ').trim(), worte = t => t.replace(/([a-zäöüß])([A-ZÄÖÜ])/g, '$1 $2');
// Datum, Woche, Semester und Fassung sind keine Nummern
const MONATE = 'januar|februar|märz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember|january|february|march|may|june|july|october|december'.split('|'), MONAT = [1, 2, 3, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 5, 6, 7, 10, 12], zwei = n => String(n).padStart(2, '0');
const DATEN = [[/(?<!\d)(20\d{2})[-. ]?(\d{2})[-. ]?(\d{2})(?!\d)/, m => [m[3], m[2], m[1]]], [/(?<!\d)(\d{1,2})[.\- ]{1,2}(\d{1,2})[.\- ]{1,2}(20\d{2}|\d{2})(?!\d)/, m => [m[1], m[2], m[3]]], [/(?<!\d)(\d{1,2})\.(\d{1,2})\./, m => [m[1], m[2], '']], [RegExp('(?<!\\d)(\\d{1,2})\\.?\\s*(' + MONATE.join('|') + ')\\s*(20\\d{2})?', 'i'), m => [m[1], MONAT[MONATE.indexOf(m[2].toLowerCase())], m[3] ?? '']], [/(?<!\d)(2\d)(\d{2})(\d{2})(?!\d)/, m => [m[3], m[2], m[1]]]];
// { tag: '2024-10-18', text: '18.10.2024' }, ohne Jahr zaehlen Januar bis Juli hinter den Herbst
export function datum(t) { const s = schoen(t); for (const [r, f] of DATEN) { const m = r.exec(s); if (!m) continue; let [d, mo, j] = f(m).map(x => x === '' ? '' : +x); if (!(d >= 1 && d <= 31 && mo >= 1 && mo <= 12)) continue; if (j !== '' && j < 100) j += 2000; return { tag: `${j === '' ? mo < 8 ? '0001' : '0000' : j}-${zwei(mo)}-${zwei(d)}`, text: `${zwei(d)}.${zwei(mo)}.${j}`, von: m[0] }; } return null; }
const WOCHE = /(?:[a-zäöüß]*wochen?|week|(?<![a-zäöüß])(?:vw|kw|wk))\s*(?:nr\.?\s*)?0*(\d{1,2})(?!\d)|(?<!\d)0*(\d{1,2})\.?\s*[a-zäöüß]*woche(?![a-zäöüß])/i; export const woche = t => { const m = WOCHE.exec(schoen(t)); return m ? +(m[1] ?? m[2]) || null : null; };
const alleDaten = t => { const l = []; let s = schoen(t); for (let i = 0, d; i < 4 && (d = datum(s)); i++) { l.push(d.tag); s = s.replace(d.von, ' '); } return l; };
// War dieser Tag schon? Ohne Jahr gilt das naechstliegende. null: kein Tag bekannt
export function vorbei(tag, jetzt = Date.now()) { if (!tag) return null; const [j, m, d] = tag.split('-').map(Number), hier = new Date(jetzt).getFullYear(), l = (j > 1 ? [j] : [hier - 1, hier, hier + 1]).map(y => +new Date(y, m - 1, d + 1)); return l.sort((a, b) => Math.abs(a - jetzt) - Math.abs(b - jetzt))[0] <= jetzt; }
const ohneDatum = t => { let s = schoen(t); for (let i = 0, d; i < 4 && (d = datum(s)); i++) s = s.replace(d.von, ' '); return s; };
const zahlen = t => ohneDatum(schoen(t).replace(WOCHE, ' ')).replace(/(?<![a-zäöüß])(ss|ws|sose|wise|sommersemester|wintersemester)\s?\d{2,4}(\s?[\/-]?\s?\d{2,4})?|(?<!\d)(19|20)\d{2}([\/-]\d{2,4})?(?!\d)|(?<![a-zäöüß])(v|ver|version|rev|fassung)[. ]?\d+(\.\d+)?/gi, ' ');
export function nummer(t, streng = false) {
  const s = zahlen(t), m = re(`${EINHEIT}[a-zäöüß]*\\s*(?:nr\\.?|no\\.?|#)?[\\s:.-]*0*(\\d{1,2})(?!\\d)\\s?([a-d]${H})?`).exec(s) ?? re(`(?<!\\d)0*(\\d{1,2})\\.?\\s*${EINHEIT}`).exec(s); if (m) return +m[1] ? { nr: +m[1], zusatz: (m[2] ?? '').toLowerCase() } : null; if (streng) return null;
  const l = [...s.matchAll(/(?<![\d.,a-zäöüß])0*(\d{1,2})(?![\d.,]*\d)/gi)]; return l.length === 1 && +l[0][1] ? { nr: +l[0][1], zusatz: '' } : null;   // "TM1" ist der Name des Fachs, keine Nummer
}
const wasIst = t => { for (const stufe of [STARK, SCHWACH]) { const l = stufe.map(([a, r], i) => ({ a, i, wo: r.exec(t)?.index ?? -1 })).filter(x => x.wo >= 0); if (l.length) { if (l.some(x => x.a === 'klausur')) return 'klausur'; return l.sort((x, y) => x.wo - y.wo || x.i - y.i)[0].a; } } return null; };
const allein = t => { const l = new Set([...STARK, ...SCHWACH].filter(([, r]) => r.test(t)).map(([a]) => a)); return l.size === 1 ? [...l][0] : null; };   // "Vorlesung und Übung" als Ueberschrift sagt nichts
// Der Name ohne alles, was Aufgabe und Loesung unterscheidet: "SoSe2010 Klausur" und "SoSe2010 Loesung" haben denselben
const stamm = t => schoen(t).toLowerCase().replace(/(muster|kurz)?(lösung|loesung|solution)(s|en|sblatt|sblätter)?|\b(lsg|sol)\b|mitschrift|klausur|aufgaben?(stellung|blatt)?|(übung|uebung)s?(?![a-zäöüß])|(übung|uebung)s(?=blatt)|mit punkten|blatt/g, ' ').replace(/[^a-zäöüß0-9]+/g, ' ').trim();

// { art, nr, zusatz, reihe, loesung, titel, seite } oder art null, wenn unklar. loesung: gehoert unter eine andere Seite (auch Mitschriften). seite: false = Datei wird nur gemeldet
// "Lösungen" als Ordner macht aus Blatt05.pdf eine Loesung, "Übungen und Lösungen" sagt dagegen nichts ueber die einzelne Datei
const nurLoesung = t => LOESUNG.test(t) && !re(`${V}(und|and|mit|sowie|with)${H}|[&+,/]`).test(t);
// Umgebung: "Vorlesungswoche 3" sagt nur, wann, "Kapitel 3" nur, worueber
const umgebung = t => worte(schoen(t)).replace(/[a-zäöüß]*wochen?(?![a-zäöüß])|kapitel|chapter/gi, ' ');
// leer: nur Datum oder Nummer. allgemein: auch sonst nichts, was die Datei von der naechsten Woche unterscheidet ("Folien", "Übungsblatt")
const rest = t => zahlen(t).replace(/[^a-zäöüß]+/gi, ' ').trim(), leer = t => !/[a-zäöüß]{2}/i.test(rest(t)), ALLGEMEIN = /^(?:(?:muster|haus|gruppen|vorrechen|hörsaal|vorlesungs?|übungs?|uebungs?|aufgaben?|lösungs?|loesungs?|lösungen|loesungen|blatt|blätter|folien|slides|skript|script|mitschrift|leere?n?|ausgefüllte?n?|unausgefüllte?n?|annotierte?n?|lecture|exercise|sheet|solutions?|datei|pdf|scan|dokument|zur|zum|zu|für|den|der|die|das|vom|von|am|und|vrü|vrue|vü|gü|hü|ue|vl)\s*)*$/i;
// Was steht auf der ersten Seite? inhalt: { kopf, quer, seiten }. Eine Nummer hinter dem Wort wiegt mehr als die Reihenfolge: "Vorlesung Statik, Übung 3"
function ausInhalt(i, nurZahl) {
  if (!i) return null; const t = worte(schoen(i.kopf)).slice(0, 300), loesung = LOESUNG.test(t.slice(0, 200)), z = nummer(t, true); if (STARK[0][1].test(t.slice(0, 100))) return { art: 'klausur', loesung, z: null };
  const mitNr = [['uebung', re('(übung|uebung|exercise|blatt|sheet|hausaufgabe)[a-zäöüß]*\\s*(nr\\.?)?\\s*\\d')], ['vorlesung', re('(vorlesung|lecture|kapitel|chapter)\\s*(nr\\.?)?\\s*\\d')]].find(([, r]) => r.test(t))?.[0], art = mitNr ?? (/(übungs|uebungs|aufgaben)blatt/i.test(t) ? 'uebung' : STARK.slice(1).map(([a, r]) => [a, r.exec(t)?.index ?? -1]).filter(x => x[1] >= 0).sort((x, y) => x[1] - y[1])[0]?.[0]) ?? (loesung ? 'uebung' : nurZahl && i.quer && i.seiten > 4 ? 'vorlesung' : null); return art ? { art, loesung, z } : null;
}
// Gleich benannte Dateien am gleichen Ort sind von gleicher Art: Einmal gefragt, gilt die Antwort auch fuer die naechste Woche
export const form = f => [f.abschnitt, ...(f.koepfe ?? []), f.ordner, f.name || f.datei].map(t => schoen(t).toLowerCase().replace(RegExp(MONATE.join('|'), 'g'), '#').replace(/[\d#][\d#.:\- ]*/g, '#')).join('|');

// Entscheidend ist der Reihe nach: Name, Dateiname, Ordner, Beschreibung, naechste Ueberschrift, Abschnitt, fruehere Antwort (regeln), erste Seite der Datei.
// koepfe: Ueberschriften ueber der Datei, aussen zuerst. eigen: so viele Dateien im Abschnitt sagen selbst, was sie sind
export function ordne({ name = '', datei = '', abschnitt = '', ordner = '', koepfe = [], text = '', abschnittNr = null, inhalt = null, ...f }, { regeln = {}, eigen = 0 } = {}) {
  const N = schoen(ohneEndung(name)), F = schoen(ohneEndung(datei)), n = worte(N), d = worte(F), r = umgebung(ordner), orte = [ordner, ...[...koepfe].reverse(), abschnitt].filter(Boolean), um = orte.map(umgebung), nurZahl = leer(N || F) && leer(F), D = datum(N) ?? datum(F);
  let geloest = [n, d].some(t => LOESUNG.test(t)) || um.some(nurLoesung), geraten = false; const selbst = wasIst(n) ?? wasIst(d) ?? allein(r) ?? wasIst(worte(schoen(text))); let art = selbst, z = nummer(ohneEndung(name)) ?? nummer(ohneEndung(datei));
  if (!art) { for (const t of um) if ((art = allein(t))) break; geraten = !!art; if (!art && geloest) art = 'uebung'; } if (art && !geraten && !wasIst(n) && wasIst(d) === art && !allein(r) && !ALLGEMEIN.test(rest(N))) geraten = 'datei'; const verraten = !!geraten; if (geraten && !nurZahl && !z && (!D || geraten === 'datei') && eigen > 2) art = null;   // die Nachbarn heissen "Vorlesung ...", das hier nicht
  if (WERBUNG.test(n + ' ' + d)) art = null; else if (!art) { art = regeln[form({ name, datei, abschnitt, ordner, koepfe })] ?? null; if (!art) { const i = ausInhalt(inhalt, nurZahl); if (i) { art = i.art; geloest ||= i.loesung; z ??= i.z; } } }
  const fuell = art === 'vorlesung' ? [n, d, ...um].map(fuellung).find(Boolean) ?? null : null, dazu = geloest ? 'Lösung' : fuell === 'voll' ? '' : MITSCHRIFT.test(n) || MITSCHRIFT.test(d) || koepfe.concat(ordner).some(t => MITSCHRIFT.test(t)) ? 'Mitschrift' : '', loesung = !!dazu, frei = (N || F).slice(0, 200), nr = z?.nr ?? null, zusatz = z?.zusatz ?? '', folge = art === 'uebung' ? reihe(n) || reihe(d) || reihe(r) || (um.map(t => REIHEN.filter(([, x]) => x.test(t))).find(l => l.length)?.length === 1 ? um.map(reihe).find(Boolean) : '') : '';
  const w = woche(N) ?? woche(F) ?? orte.map(woche).find(Boolean) ?? (abschnittNr && datum(abschnitt) && leer(abschnitt.replace(RegExp(MONATE.join('|'), 'gi'), ' ')) ? abschnittNr : null), wo = orte.find(t => !woche(t) && !ALLGEMEIN.test(rest(t)) && !allein(umgebung(t))) ?? '', wann = D ? `vom ${D.text}` : w ? `Woche ${w}` : '', schlicht = nurZahl || ALLGEMEIN.test(rest(N || F));
  let titel = frei; if (art === 'uebung' && folge !== 'Tutorium' && (nr || schlicht && wann)) titel = [dazu, folge || !dazu && 'Übung', nr ? nr + zusatz : wann].filter(Boolean).join(' '); else if (art && nurZahl) titel = [dazu, { vorlesung: 'Vorlesung', praktikum: 'Praktikum', klausur: 'Klausur', uebung: 'Übung' }[art], D ? `vom ${D.text}` : nr ?? wann].filter(Boolean).join(' '); else if (art && schlicht && !nr && !D && !woche(N || F)) titel = [frei, w ? `Woche ${w}` : schoen(wo).slice(0, 80)].filter(Boolean).join(', ');
  return { art, nr, zusatz, reihe: folge, loesung, titel, frei, tag: D?.tag ?? null, bis: D?.tag ?? orte.map(t => alleDaten(t).at(-1)).find(Boolean) ?? null, fuell, woche: w, ort: orte.map(schoen).join('|'), seite: ALS_SEITE.includes(endung(datei) || endung(name)), geraten: verraten };
}
// Unter welche Seite der Liste gehoert diese Loesung oder Mitschrift? Klausuren zaehlen nach Namen, sonst entscheiden Nummer, Datum, Woche und Ort. Nicht eindeutig: keine
export function eltern(o, l) {
  if (!o.loesung) return null; const k = l.filter(x => x !== o && !x.loesung && x.art === o.art), s = stamm(o.frei), eins = n => { for (const f of [x => x.reihe === o.reihe, x => !o.reihe || !x.reihe]) { let m = n.filter(f); if (m.length > 1) m = m.filter(x => x.ort === o.ort).length ? m.filter(x => x.ort === o.ort) : m.filter(x => x.woche === o.woche); if (m.length === 1) return m[0]; if (m.length) return null; } return null; };
  if (o.art !== 'klausur') { if (o.nr) { const n = k.filter(x => x.nr === o.nr && x.zusatz === o.zusatz); if (n.length) return eins(n); } if (o.tag) { const n = k.filter(x => x.tag === o.tag); if (n.length) return eins(n); } }
  const g = s ? k.filter(x => stamm(x.frei) === s) : []; if (g.length) return g.length === 1 ? g[0] : eins(g); return o.art === 'klausur' || o.nr || !o.woche ? null : eins(k.filter(x => x.woche === o.woche));
}
// Was ist zu tun? bekannt: { schluessel: { stempel } }. Uebungen vor Loesungen, damit es die Seite schon gibt, unter die sie gehoeren (ueber: ihr Schluessel)
// weg: leere Folien, die es auch ausgefuellt gibt. nurLeer: Vorlesung war schon, ausgefuellt fehlt noch. spaeter: ausgefuellt, aber die Vorlesung kommt erst
export function plane(dateien, bekannt = {}, regeln = {}, jetzt = Date.now()) {
  const r = { neu: [], fassung: [], unklar: [], melden: [], weg: [], nurLeer: [], spaeter: [], gleich: 0 }, da = new Set(), eigen = new Map(), fs = dateien.filter(f => !da.has(f.schluessel) && da.add(f.schluessel)); for (const f of fs) { const o = ordne(f); if (o.art && !o.geraten) eigen.set(f.abschnitt, (eigen.get(f.abschnitt) ?? 0) + 1); }
  const alle = fs.map(f => ({ ...f, ...ordne(f, { regeln, eigen: eigen.get(f.abschnitt) ?? 0 }) })), gleich = new Map(); for (const o of alle) if (o.art && o.seite) { const s = o.art + '|' + o.titel; gleich.set(s, [...(gleich.get(s) ?? []), o]); }
  for (const l of gleich.values()) if (l.length > 1) for (const o of l) { const a = o.woche ? `Woche ${o.woche}` : schoen(o.ordner || o.koepfe?.at(-1) || o.abschnitt).slice(0, 80); if (a && !o.titel.includes(a) && l.some(x => x.woche !== o.woche || x.ort !== o.ort)) o.titel += ', ' + a; }   // "Aufgabe 1" gibt es in jeder Woche
  for (const o of alle) o.ueber = eltern(o, alle.filter(x => x.seite))?.schluessel ?? null;
  const folien = alle.filter(o => o.art === 'vorlesung' && o.seite && !o.loesung), voll = folien.filter(o => o.fuell === 'voll'), muster = new Set(), wohin = new Map();
  for (const v of voll) { const passt = leereZu(v, folien); for (const l of passt) { muster.add(form(l)); const bis = v.bis ?? l.bis; if (bis > '0002' && !vorbei(bis, jetzt)) { wohin.set(v, 'spaeter'); continue; } if (bekannt[l.schluessel]?.seite) v.ueber = l.schluessel; wohin.set(l, 'weg'); } }
  // Ohne Datum: Gibt es eine spaetere Vorlesung schon ausgefuellt, war diese auch schon
  const war = o => vorbei(o.bis, jetzt) ?? voll.some(v => v.nr && o.nr && v.reihe === o.reihe && +v.nr > +o.nr || !v.nr && !o.nr && v.woche && o.woche && +v.woche > +o.woche);
  if (voll.length) for (const o of folien) if (!wohin.has(o) && o.fuell !== 'voll' && (o.fuell === 'leer' || muster.has(form(o))) && war(o)) wohin.set(o, 'nurLeer');
  for (const o of alle) { const b = bekannt[o.schluessel]; if (b && b.stempel === o.stempel) { r.gleich++; continue; } o.fassung = !!b; if (wohin.has(o)) { r[wohin.get(o)].push(o); continue; } (o.seite ? !o.art ? r.unklar : b ? r.fassung : r.neu : r.melden).push(o); }
  r.neu = reihenfolge(r.neu); r.fassung = reihenfolge(r.fassung); return r;
}
// Dieselben Folien, einmal leer und einmal ausgefuellt? Ist die leere nicht so benannt, muss der Name sonst gleich sein
// Kommen mehrere in Frage, zaehlt der gleiche Name, dann derselbe Abschnitt, sonst lieber keine
function leereZu(v, folien) {
  const namen = o => [o.name, o.datei].filter(Boolean).map(t => ohneFuellung(ohneEndung(t))).filter(Boolean), gleich = o => namen(o).some(t => namen(v).includes(t)), zeit = (a, b) => !a || !b || tagGleich(a, b);
  let l = folien.filter(o => o !== v && o.fuell !== 'voll' && (o.fuell === 'leer' || gleich(o)) && (o.nr || v.nr ? o.nr === v.nr && o.zusatz === v.zusatz && o.reihe === v.reihe : o.tag || v.tag ? !!o.tag && !!v.tag && tagGleich(o.tag, v.tag) : gleich(o)) && (o.woche ?? null) === (v.woche ?? null) && zeit(o.bis, v.bis));
  for (const f of [gleich, o => o.abschnitt === v.abschnitt]) if (l.length > 1 && l.some(f)) l = l.filter(f); return l.length === 1 ? l : [];
}
const tagGleich = (a, b) => a.slice(5) === b.slice(5) && (a < '0002' || b < '0002' || a === b);
// Welche Dateien hat der Nutzer schon als eigene Seite? seiten: { name, tiefe, abschnitt } in ihrer Reihenfolge. Im Zweifel nicht
export function vorhandene(l, seiten) {
  const da = new Set(); let ueber = null; for (const s of seiten) {
    const q = ordne({ name: s.name, abschnitt: s.abschnitt }), art = ordne({ name: s.abschnitt }).art ?? q.art, t = stamm(s.name); if (!s.tiefe) ueber = q; else if (q.loesung && !q.nr && !q.tag && ueber?.nr) { q.nr = ueber.nr; q.zusatz = ueber.zusatz; q.reihe ||= ueber.reihe; }
    const k = l.filter(o => o.art === art && !!o.loesung === q.loesung && (art !== 'klausur' && q.nr && o.nr ? q.nr === o.nr && q.zusatz === o.zusatz && (!q.reihe || q.reihe === o.reihe) : art !== 'klausur' && q.tag && o.tag ? tagGleich(q.tag, o.tag) : !!t && [o.titel, o.name, o.datei].filter(Boolean).some(n => stamm(ohneEndung(n)) === t)));
    if (new Set(k.map(o => o.reihe)).size < 2) for (const o of k) da.add(o.schluessel);
  } return [...da];
}
// Welches Modul meint dieser Kurs? "TM 1" und "Mechanik 1" passen zu "Technische Mechanik I (Statik) - 12-34-5678-vl". null: keins oder mehrere
export function modulWahl(kurs, namen) {
  const ROEM = { i: '1', ii: '2', iii: '3', iv: '4', v: '5' }, teile = t => (worte(schoen(t)).toLowerCase().replace(/\d{2}-\d{2}-\S+|\b(ss|ws|so ?se|wi ?se)\s?\d[\d\/ -]*|(?<!\d)20\d{2}(\/\d+)?/g, ' ').match(/[a-zäöüß]+|\d+/g) ?? []).map(w => ROEM[w] ?? w).filter(w => !/^(und|der|die|das|für|fuer|in|im|zur|zum|and|of|the|vl|modul|kurs)$/.test(w));
  const K = teile(kurs), W = K.filter(w => !/^\d/.test(w)), Z = K.filter(w => /^\d/.test(w)), kopf = teile(kurs.split(/[(–]| - /)[0]).filter(w => !/^\d/.test(w)), kuerzel = (x, l) => { if (!l.length) return !x; if (l[0][0] !== x[0]) return false; for (let n = x.length; n > 0; n--) { let i = 0; for (const b of l[0]) if (i < n && b === x[i]) i++; if (i === n && kuerzel(x.slice(n), l.slice(1))) return true; } return false; };
  const l = namen.map((n, i) => { const t = teile(n), w = t.filter(x => !/^\d/.test(x)), z = t.filter(x => /^\d/.test(x)); if (!w.length || z.length && Z.length && !z.some(x => Z.includes(x))) return { i, p: 0 }; const kurz = x => x.length > 1 && x.length < 7 && kuerzel(x, kopf); if (!w.every(x => kurz(x) || W.some(y => y === x || x.length > 2 && y.startsWith(x) || y.length > 3 && x.startsWith(y)))) return { i, p: 0 }; return { i, p: w.reduce((s, x) => s + (kurz(x) ? kopf.length : 1), 0) + (z.some(x => Z.includes(x)) ? 1 : 0) }; }).filter(x => x.p).sort((a, b) => b.p - a.p);
  return l.length && l[0].p !== l[1]?.p ? l[0].i : null;
}
// Nach Nummer oder Woche, dann Datum, Loesungen und Mitschriften direkt unter ihrer Uebung (unter: true)
export function reihenfolge(l) {
  const zu = new Map(l.map(o => [o, l.find(x => x !== o && x.schluessel === o.ueber) ?? null])), nach = l.map((o, i) => ({ o, i })).sort((x, y) => (x.o.nr ?? x.o.woche ?? 999) - (y.o.nr ?? y.o.woche ?? 999) || (x.o.tag ?? '').localeCompare(y.o.tag ?? '') || x.o.zusatz.localeCompare(y.o.zusatz) || (x.o.reihe ?? '').localeCompare(y.o.reihe ?? '') || x.i - y.i).map(x => x.o); return nach.filter(o => !zu.get(o)).flatMap(o => [{ ...o, unter: false }, ...nach.filter(x => zu.get(x) === o).map(x => ({ ...x, unter: true }))]);
}

// Adresse eines Kurses pruefen und auf das Noetige kuerzen. "Kursaktivitäten" (overview.php) gehoert zum selben Kurs
export function kursUrl(u) { try { const x = new URL(u), id = x.searchParams.get('id'); if (!/^https?:$/.test(x.protocol) || !/\/course\/(view|overview)\.php$/.test(x.pathname) || !/^\d+$/.test(id ?? '')) return null; return `${x.origin}${x.pathname.replace(/overview\.php$/, 'view.php')}?id=${id}`; } catch { return null; } }
export const dateiName = u => { try { return decodeURIComponent(new URL(u).pathname.split('/').pop()); } catch { return ''; } };
export const istDatei = u => { try { return /\/(pluginfile|draftfile|file)\.php\//.test(new URL(u).pathname); } catch { return false; } };

// Laeuft in der Kursseite (Moodle 3.9 bis 5): nur lesen, nichts anklicken
export const KURS = `(() => {
  const t = e => (e?.textContent ?? '').replace(/\\s+/g, ' ').trim(), ab = u => { try { return new URL(u, location.href).href; } catch { return ''; } };
  if (document.querySelector('body#page-login-index, body.pagelayout-login, form#login, form[action*="/login/index.php"] input[type=password]')) return { fehler: 'anmelden' };
  const l = [...document.querySelectorAll('li.section, .course-section')].filter(e => !e.parentElement.closest('li.section, .course-section') || e.matches('[data-for=section]')); if (!l.length && !document.querySelector('li.activity')) return { fehler: 'keinKurs' };
  const reiter = t(document.querySelector('.format_onetopic-tabs a.nav-link.active, .format_onetopic-tabs .active a')), ueber = e => { const h = [...e.querySelectorAll('.sectionname, [data-for=section_title] h3, h3, h4')].find(x => !x.closest('li.activity')); return t(h) || e.getAttribute('data-sectionname') || l.length === 1 && reiter || e.getAttribute('aria-label') || ''; };
  const ding = e => {
    const a = e.querySelector('.activityname a[href], .activityinstance a[href], a.aalink[href]'), n = e.querySelector('.instancename')?.cloneNode(true); n?.querySelectorAll('.accesshide, .sr-only, .visually-hidden').forEach(x => x.remove());
    const text = t(e.querySelector('.activity-altcontent, .activity-description, .contentafterlink')).slice(0, 200), dateien = [...e.querySelectorAll('a[href*="pluginfile.php/"]')].map(x => ({ url: ab(x.getAttribute('href')), name: t(x) }));
    return { id: (/(\\d+)$/.exec(e.id) ?? [])[1] ?? e.dataset.id ?? '', art: (/modtype_(\\w+)/.exec(e.className) ?? [])[1] ?? '', name: t(n) || e.querySelector('[data-activityname]')?.dataset.activityname || t(a), text, url: a ? ab(a.getAttribute('href')) : '', dateien };
  };
  // Textfelder mit Ueberschrift ("Woche 3", "Übungen") gelten fuer alles darunter, bis eine gleich grosse oder groessere kommt
  const mitKopf = (liste, oben) => { let st = oben ? [[0, oben]] : []; return liste.map(e => { if (/modtype_label/.test(e.className)) { const b = e.querySelector('.activity-altcontent, .contentwithoutlink') ?? e, h = [...b.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(x => t(x)), kurz = !h.length && t(b).length < 61 && t(b), neu = h.length ? h.map(x => [+x.localName[1], t(x).slice(0, 120)]) : kurz ? [[7, kurz]] : []; for (const [s, x] of neu) st = [...st.filter(y => y[0] < s), [s, x]]; } return { ...ding(e), koepfe: st.map(x => x[1]) }; }); };
  const abschnitte = l.map(e => ({ name: ueber(e), nr: e.dataset.number ?? (/^section-(\\d+)$/.exec(e.id) ?? [])[1] ?? '', sid: e.dataset.id ?? '', dinge: mitKopf([...e.querySelectorAll('li.activity')].filter(x => x.closest('li.section, .course-section') === e), (o => o ? ueber(o) : '')(e.parentElement.closest('li.section, .course-section'))) }));
  if (!l.length) abschnitte.push({ name: '', nr: '', sid: '', dinge: mitKopf([...document.querySelectorAll('li.activity')], '') });
  return { kurs: t(document.querySelector('.page-header-headings h1, .page-header-headings h2, #page-header h1, h1')) || document.title, abschnitte, links: [...new Set([...document.querySelectorAll('.format_onetopic-tabs a[href], .course-content a[href], li.section a[href]')].map(a => ab(a.getAttribute('href')).split('#')[0]))].filter(u => /\\/course\\/(section|view)\\.php\\?/.test(u)) };
})()`;
// Welcher Abschnitt des Kurses steckt hinter diesem Link? "nr:3", "id:488991" oder null. Es gibt Kurse mit Reitern oder einer Seite je Thema
export function abschnittLink(u, kurs) { try { const x = new URL(u), k = new URL(kurs), s = x.searchParams; if (x.origin !== k.origin) return null; if (/\/course\/section\.php$/.test(x.pathname)) return /^\d+$/.test(s.get('id') ?? '') ? 'id:' + s.get('id') : null; return x.pathname === k.pathname && s.get('id') === k.searchParams.get('id') && /^\d+$/.test(s.get('section') ?? '') ? 'nr:' + s.get('section') : null; } catch { return null; } }
// Ordner, Aufgabe, Textseite: nur, was die Lehrenden hingelegt haben, nie eigene Abgaben
export const INNEN = `(() => { if (document.querySelector('body#page-login-index, body.pagelayout-login, form#login')) return { fehler: 'anmelden' }; const w = document.querySelector('#region-main, [role=main]') ?? document.body; return { dateien: [...w.querySelectorAll('a[href*="pluginfile.php/"], object[data*="pluginfile.php/"], iframe[src*="pluginfile.php/"], embed[src*="pluginfile.php/"]')].map(e => ({ url: new URL(e.getAttribute('href') ?? e.getAttribute('data') ?? e.getAttribute('src'), location.href).href, name: (e.textContent ?? '').replace(/\\s+/g, ' ').trim() })).filter(d => !/submission|feedback|\\/user\\//.test(new URL(d.url).pathname)) }; })()`;
