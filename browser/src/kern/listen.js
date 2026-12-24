const G = 'https://raw.githubusercontent.com/ghostery/adblocker/master/packages/adblocker/assets/', D = 'https://raw.githubusercontent.com/easylist/easylistgermany/master/easylistgermany/easylistgermany_';
export const LISTEN = [
  ...['easylist/easylist.txt', 'easylist/easyprivacy.txt', 'easylist/easylist-cookie.txt', 'peter-lowe/serverlist.txt', 'ublock-origin/filters.txt', 'ublock-origin/privacy.txt', 'ublock-origin/quick-fixes.txt', 'ublock-origin/unbreak.txt', 'ublock-origin/annoyances-cookies.txt'].map(x => G + x),
  ...['adservers', 'general_block', 'general_hide', 'specific_block', 'specific_hide', 'thirdparty', 'allowlist'].map(x => D + x + '.txt'),
];
export const HILFEN = G + 'ublock-origin/resources.json';
export async function baue(FiltersEngine, hole) {
  const texte = (await Promise.all(LISTEN.map(async u => { try { const r = await hole(u); return r.ok ? r.text() : ''; } catch { return ''; } })));
  const fehlt = LISTEN.filter((_, i) => texte[i].length < 200); if (texte[0].length < 1e5) throw Error('Filterlisten nicht erreichbar');
  const e = FiltersEngine.parse(texte.join('\n'), { enableCompression: false }); const h = await hole(HILFEN); if (h.ok) e.updateResources(await h.text(), String(Date.now()));
  return { maschine: e, fehlt };
}
