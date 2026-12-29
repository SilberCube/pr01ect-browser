// Webseiten-Logos: Was fuer ein Bild ist das, und wo nennt eine Seite ihres?
export function bildArt(b) {
  const k = b.toString('latin1', 0, 12); if (k.startsWith('\x89PNG')) return 'image/png'; if (k.startsWith('\0\0\x01\0')) return 'image/x-icon'; if (k.startsWith('GIF8')) return 'image/gif'; if (k.startsWith('\xff\xd8\xff')) return 'image/jpeg'; if (k.startsWith('RIFF') && k.endsWith('WEBP')) return 'image/webp';
  return /^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*|<!DOCTYPE svg[^>]*>\s*)*<svg[\s>]/i.test(b.toString('utf8', 0, 4000).replace(/^\ufeff/, '')) ? 'image/svg+xml' : null;
}
// Adressen aus <link rel="icon">, danach das groessere Symbol fuer den Startbildschirm
export function iconLinks(text, basis) {
  const o = []; for (const [l] of text.slice(0, 500_000).matchAll(/<link\s[^>]*>/gi)) {
    const w = n => { const m = new RegExp(`\\s${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(l); return m?.[1] ?? m?.[2] ?? m?.[3] ?? ''; }, rel = w('rel').toLowerCase().split(/\s+/), rang = rel.includes('icon') ? 0 : rel.includes('apple-touch-icon') ? 1 : -1; if (rang < 0) continue;
    try { const u = new URL(w('href').replace(/&amp;/g, '&'), basis); if (/^https?:$/.test(u.protocol) && w('href')) o.push([rang, u.href]); } catch { /* kaputte Adresse */ }
  } return [...new Set(o.sort((a, b) => a[0] - b[0]).map(x => x[1]))];
}
