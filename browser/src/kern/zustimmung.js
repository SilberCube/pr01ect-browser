// Manche Filterregeln setzen bei jedem Aufruf ein fremdes, festes Zustimmungs-Cookie (etwa sport1.de, spiegel.de). Das ueberschreibt,
// was man selbst angeklickt hat, und die Seite fragt immer wieder. Darum: fremde Kennungen nie setzen, feste Antworten nur, solange es keine eigene gibt.
const NAME = /setCookieFn[\s\S]*\(\.\.\.\[`([^`]+)`/;
export function eigeneZustimmung(skripte = []) {
  return skripte.flatMap(t => { const n = t.match(NAME)?.[1]; if (n === 'consentUUID') return []; return /^euconsent(-v2)?$/.test(n ?? '') ? [`if(!/(^|; )${n}=/.test(document.cookie)){${t}\n}`] : [t]; });
}
