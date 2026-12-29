// Startet die Handy-Oberflaeche in einem emulierten Telefon
import { createRequire } from 'node:module'; import { starte } from './attrappe.mjs'; const { chromium } = (() => { for (const o of [import.meta.url, '/opt/node22/lib/node_modules/']) try { return createRequire(o)('playwright'); } catch { /* naechster Ort */ } throw Error('playwright fehlt: npm install --no-save playwright'); })();
// Ohne eigenes Chromium geht auch das vorhandene Edge oder Chrome: KANAL=msedge
export async function handy(o = {}) {
  const a = await starte(o), b = await chromium.launch({ channel: process.env.KANAL || undefined }), c = await b.newContext({ viewport: { width: o.breite ?? 412, height: o.hoehe ?? 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: o.dichte ?? 1, reducedMotion: o.ruhig === false ? 'no-preference' : 'reduce', colorScheme: o.dunkel ? 'dark' : 'light' }), p = await c.newPage(), fehler = []; p.setDefaultTimeout(2500); p.on('pageerror', e => fehler.push(String(e.stack ?? e))); p.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });
  await p.goto(a.url, { timeout: 15_000 }); return { a, b, p, fehler, rahmen: n => p.frames().find(f => new RegExp(`/s/${n}/`).test(f.url())), async zu() { await b.close(); a.zu(); } };
}
