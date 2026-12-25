// Liest die erste Zahl aus einem Text: "1.299,00 €", "$1,299.00", "3 neue", "−2,5 °C"
export function zahlAus(s) {
  const m = /([-−–]\s?)?\d[\d.,'\u00a0\u202f ]*/.exec(String(s ?? '').replace(/(\d)[\u00a0\u202f ](?=\d{3}(?!\d))/g, '$1')); if (!m) return null; let z = m[0].replace(/[^\d.,]/g, '').replace(/[.,]+$/, ''); const p = z.lastIndexOf('.'), k = z.lastIndexOf(',');
  if (p >= 0 && k >= 0) z = p > k ? z.replace(/,/g, '') : z.replace(/\./g, '').replace(',', '.'); else if (k >= 0) z = /^\d{1,3}(,\d{3})+$/.test(z) && z.split(',').length > 2 ? z.replace(/,/g, '') : z.replace(',', '.'); else if (p >= 0 && /^[1-9]\d{0,2}(\.\d{3})+$/.test(z)) z = z.replace(/\./g, '');
  const n = parseFloat(z); return Number.isFinite(n) ? (m[1] ? -n : n) : null;
}
export const FALL = { aenderung: 'Sich etwas ändert', unter: 'Die Zahl unter die Grenze fällt', ueber: 'Die Zahl über die Grenze steigt', text: 'Der Text darin vorkommt' };
// Soll gemeldet werden? alt und neu sind Texte, gemeldet wird nur beim Uebergang
export function trifft({ fall, grenze }, alt, neu) { if (alt === null || alt === undefined) return false; if (fall === 'aenderung') return alt !== neu; if (fall === 'text') { const g = String(grenze).toLowerCase(); return neu.toLowerCase().includes(g) && !alt.toLowerCase().includes(g); } const g = zahlAus(grenze), a = zahlAus(alt), n = zahlAus(neu); if (g === null || n === null) return false; return fall === 'unter' ? n < g && !(a !== null && a < g) : n > g && !(a !== null && a > g); }
