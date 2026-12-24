// Macht aus einem Namen, den eine Webseite vorgibt, einen, den Windows und Linux sicher speichern koennen
import path from 'node:path';
export function dateiname(roh) {
  let n = path.basename(String(roh).replace(/[\\/:*?"<>|\u0000-\u001f\u007f\u061c\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '_')).replace(/[. ]+$/, '').replace(/^\s+/, ''); if (!n || /^\.+$/.test(n)) n = 'download';
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n)) n = '_' + n; let { name, ext } = path.parse(n); if (ext.length > 20) { name = n; ext = ''; } name = [...name]; while (Buffer.byteLength(name.join('') + ext) > 180) name.pop(); return name.join('') + ext;
}
// Unterordner je Dateiart, wenn Downloads sortiert werden sollen
const SORTEN = { Bilder: /^(png|jpe?g|gif|webp|avif|svg|heic|tiff?|bmp|ico|raw|psd)$/, Videos: /^(mp4|mkv|webm|mov|avi|m4v)$/, Musik: /^(mp3|flac|wav|ogg|m4a|opus|aac)$/, Dokumente: /^(pdf|docx?|xlsx?|pptx?|odt|ods|odp|txt|md|csv|rtf|epub)$/, Programme: /^(exe|msi|msix|dmg|deb|appimage|apk|iso)$/, Archive: /^(zip|7z|rar|tar|gz|xz|zst|bz2)$/, CAD: /^(step|stp|stl|3mf|igs|iges|dxf|dwg|sldprt|sldasm|ipt|iam|catpart|catproduct|f3d)$/ };
export const sorte = name => { const e = path.extname(name).slice(1).toLowerCase(); return Object.keys(SORTEN).find(k => SORTEN[k].test(e)) ?? 'Sonstiges'; };
