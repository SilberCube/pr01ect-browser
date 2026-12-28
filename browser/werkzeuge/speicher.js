// Spielt in Tests eine Nextcloud: haelt Dateien im Speicher und beantwortet WebDAV-Anfragen { m, p, kopf, rumpf } mit { c, b, k }
import { createHash } from 'node:crypto';
export function speicher(nutzer, passwort) {
  const eT = x => `"${createHash('md5').update(x).digest('hex')}"`, z = { D: new Map(), O: new Set([`/remote.php/dav/files/${nutzer}`]), log: [], aus: false, pw: passwort }, { D, O } = z;
  z.antworte = ({ m, p, kopf, rumpf }) => {
    p = decodeURIComponent(p).replace(/\/$/, ''); const gib = (c, b = '', k = {}) => ({ c, b, k }), da = D.get(p); if (z.aus) return gib(503); z.log.push(`${m} ${p}`); if (kopf.authorization !== 'Basic ' + Buffer.from(`${nutzer}:${z.pw}`).toString('base64')) return gib(401, '', { 'www-authenticate': 'Basic realm="x"' });
    if (m === 'PROPFIND') { if (!O.has(p)) return gib(p.startsWith('/remote.php') ? 404 : 405); const l = [...D].filter(([n]) => n.slice(0, n.lastIndexOf('/')) === p); return gib(207, `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:"><d:response><d:href>${encodeURI(p)}/</d:href><d:propstat><d:prop><d:getetag>&quot;o&quot;</d:getetag><d:resourcetype><d:collection/></d:resourcetype></d:prop></d:propstat></d:response>${l.map(([n, x]) => `<d:response><d:href>${encodeURI(n)}</d:href><d:propstat><d:prop><d:getetag>${eT(x).replace(/"/g, '&quot;')}</d:getetag><d:resourcetype/></d:prop></d:propstat></d:response>`).join('')}</d:multistatus>`, { 'content-type': 'application/xml' }); }
    if (m === 'MKCOL') { if (O.has(p)) return gib(405); O.add(p); return gib(201); } if (m === 'GET') return da ? gib(200, da, { etag: eT(da) }) : gib(404); if (m === 'DELETE') { D.delete(p); return gib(204); }
    if (m === 'PUT') { if (kopf['if-none-match'] === '*' && da || kopf['if-match'] && (!da || kopf['if-match'] !== eT(da))) return gib(412); D.set(p, rumpf); return gib(201, '', { etag: eT(rumpf) }); } return gib(405);
  }; return z;
}
