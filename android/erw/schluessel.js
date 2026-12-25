// In der Welt der Seite: navigator.credentials reicht Passkeys an pr01ect weiter (seite.js haelt die Gegenstelle)
import { passkeys } from '@teil/passkeys';
if (isSecureContext && /^https?:$/.test(location.protocol)) { const zufall = () => crypto.randomUUID(), los = d => document.dispatchEvent(new CustomEvent('pr01ect-pk', { detail: JSON.stringify(d) })); passkeys((was, d) => new Promise(ok => { const id = zufall(); document.addEventListener('pr01ect-pk-' + id, e => ok(JSON.parse(e.detail)), { once: true }); los({ id, was, d }); }), n => los({ stopp: n })); }
