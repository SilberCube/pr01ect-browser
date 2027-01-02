// Laeuft vor jeder Webseite in der Sandbox. Gibt der Seite nichts in die Hand, holt nur Filterregeln.
const { ipcRenderer, webFrame, contextBridge } = require('electron');
// Merkt sich echte Eingaben (nur in dieser abgeschotteten Welt), damit Tabs mit halben Formularen nicht einschlafen
// Peek: Umschalt+Klick gilt, bevor die Seite den Klick sieht, denn viele fangen ihn selbst ab. Ohne Umschalt darf die Seite zuerst: Geht sie danach selbst zum angeklickten Link, faengt arc.js das ab.
const peekLink = e => { if (!e.isTrusted || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.altKey) return null; const a = e.composedPath().find(z => z instanceof HTMLAnchorElement && z.href); return a && !a.hasAttribute('download') && /^https?:$/.test(a.protocol) && (e.shiftKey || a.host !== location.host || /[?&]\w+=https?(:|%3a)/i.test(a.search)) ? a.href : null; };
window.addEventListener('click', e => { const u = peekLink(e); if (!u) return; if (!e.shiftKey) ipcRenderer.send('web:klick', u); else if (ipcRenderer.sendSync('web:link', u, true)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
window.addEventListener('click', e => { const u = !e.shiftKey && peekLink(e); if (u && ipcRenderer.sendSync('web:link', u, false)) e.preventDefault(); });
if (window === window.top) document.addEventListener('pr01ect-leser-aus', () => ipcRenderer.send('web:leserAus'));   // Knopf in der Leseansicht; mehr als sie beenden kann eine Seite damit nicht
if (window === window.top) window.addEventListener('keydown', e => { if (e.key === 'Escape' && e.isTrusted && !e.defaultPrevented && !document.fullscreenElement && !e.target.closest?.('input,textarea,select,[contenteditable]')) ipcRenderer.send('web:esc'); });
const beruehrt = new Set(); window.addEventListener('input', e => { const z = e.composedPath()[0]; if (e.isTrusted && z instanceof Element && z.type !== 'search') beruehrt.add(z); }, true); window.addEventListener('submit', () => setTimeout(() => beruehrt.clear(), 0), true);
globalThis.pr01ectBeruehrt = () => [...beruehrt].some(z => z.isConnected && (z.isContentEditable ? z.innerText.trim() : /^(checkbox|radio)$/.test(z.type) || z.localName === 'select' ? true : 'value' in z ? String(z.value).trim() : true));
// Fingerabdruck-Schutz: leichtes, je Seite festes Rauschen und verbreitete Geraetewerte
const ABDRUCK = `(()=>{const S=SAMEN,P=Object.defineProperty,z=i=>{let x=Math.imul(S^i,2654435761);x^=x>>>15;x=Math.imul(x,2246822519);return(x^x>>>13)>>>0},setz=(o,n,w)=>{try{P(o,n,{get:()=>w,configurable:true,enumerable:true})}catch{}};
setz(Navigator.prototype,'hardwareConcurrency',8);if('deviceMemory'in Navigator.prototype)setz(Navigator.prototype,'deviceMemory',8);
const C=CanvasRenderingContext2D.prototype,gid=C.getImageData,rausch=d=>{const a=d.data;for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const r=z(i);if((r&63)===0){const k=i+(r>>>8)%3;a[k]=a[k]^1}}return d};
C.getImageData=function(...x){return rausch(gid.apply(this,x))};const kopie=c=>{try{if(!c.width||!c.height||c.width*c.height>4e6)return c;const n=document.createElement('canvas');n.width=c.width;n.height=c.height;const t=n.getContext('2d');t.drawImage(c,0,0);t.putImageData(rausch(gid.call(t,0,0,n.width,n.height)),0,0);return n}catch{return c}};
const H=HTMLCanvasElement.prototype,du=H.toDataURL,tb=H.toBlob;H.toDataURL=function(...x){return du.apply(kopie(this),x)};H.toBlob=function(...x){return tb.apply(kopie(this),x)};
for(const G of[self.WebGLRenderingContext,self.WebGL2RenderingContext]){if(!G)continue;const g=G.prototype.getParameter;G.prototype.getParameter=function(p){return p===37445?'Google Inc. (Intel)':p===37446?'ANGLE (Intel, Intel(R) UHD Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)':g.call(this,p)}}
if(self.AudioBuffer){const q=AudioBuffer.prototype.getChannelData,m=new WeakSet;AudioBuffer.prototype.getChannelData=function(c){const d=q.call(this,c);if(!m.has(d)&&d.length<2e6){m.add(d);for(let i=0;i<d.length;i+=97)d[i]+=(z(i)%7-3)*1e-7}return d}}})()`;
// Video-Tempo: gilt fuer jedes Video dieser Webseite, auch fuer spaeter geladene. Stellt jemand im Player selbst um, bleibt es dabei, bis das naechste Video laedt.
let tempo = 1; const frei = new WeakSet(), istMedium = v => v instanceof HTMLMediaElement, zieh = v => { if (tempo !== 1 && istMedium(v) && !frei.has(v) && v.duration !== Infinity && v.playbackRate !== tempo) v.playbackRate = tempo; };
const alleMedien = (w = document) => [...w.querySelectorAll('*')].flatMap(e => [...(istMedium(e) ? [e] : []), ...(e.shadowRoot ? alleMedien(e.shadowRoot) : [])]);
function stelleTempo(r) { const vorher = tempo; tempo = r; for (const v of alleMedien()) { frei.delete(v); if (r === 1 && vorher !== 1) v.playbackRate = 1; zieh(v); } }
ipcRenderer.on('web:tempo', (_, r) => stelleTempo(+r || 1));
for (const n of ['loadeddata', 'play', 'playing']) document.addEventListener(n, e => zieh(e.target), true); document.addEventListener('loadstart', e => frei.delete(e.target), true);
document.addEventListener('ratechange', e => { const v = e.target; if (tempo !== 1 && istMedium(v) && v.playbackRate !== tempo && !v.paused && v.readyState > 1) navigator.userActivation?.isActive ? frei.add(v) : zieh(v); }, true);
if (/^https?:$/.test(location.protocol)) {
  const r = ipcRenderer.sendSync('web:start', location.href);
  if (r) {
    if (r.finger) webFrame.executeJavaScript(ABDRUCK.replace('SAMEN', r.finger)).catch(() => {});
    if (r.gpc) webFrame.executeJavaScript("try{Object.defineProperty(Navigator.prototype,'globalPrivacyControl',{get:()=>true,configurable:true,enumerable:true})}catch{}").catch(() => {});
    // Chromium kennt hier nur ja/nein. Ohne Entscheidung soll die Seite "noch nicht gefragt" sehen und fragen koennen.
    if (r.melden && isSecureContext) webFrame.executeJavaScript("try{let p='default';const q=Notification.requestPermission.bind(Notification),o=Permissions.prototype.query;Object.defineProperty(Notification,'permission',{get:()=>p,configurable:true});Notification.requestPermission=async f=>{p=await q();f?.(p);return p};Permissions.prototype.query=async function(d){const s=await o.call(this,d);if(d?.name==='notifications')Object.defineProperty(s,'state',{get:()=>p==='default'?'prompt':p});return s}}catch{}").catch(() => {});
    // Bevorzugte Kamera und Mikrofon (Einstellungen): nur wenn die Seite selbst kein Geraet nennt
    if ((r.kamera || r.mikro) && isSecureContext) webFrame.executeJavaScript(`try{const W=${JSON.stringify({ v: r.kamera, a: r.mikro })},P=MediaDevices.prototype,alt=P.getUserMedia;P.getUserMedia=async function(c){const setz=async()=>{const l=await this.enumerateDevices(),n={...c};let neu=false;for(const[k,art,w]of[['video','videoinput',W.v],['audio','audioinput',W.a]]){if(!w||!c?.[k]||c[k]?.deviceId||c[k]?.facingMode||c[k]?.mandatory)continue;const d=l.find(x=>x.kind===art&&x.label===w);if(d){n[k]={...(typeof c[k]==='object'?c[k]:{}),deviceId:{ideal:d.deviceId}};neu=true}}return neu?n:null};const n=await setz();if(n)return alt.call(this,n);const s=await alt.call(this,c),m=await setz();if(!m)return s;if(s.getTracks().every(t=>t.label===(t.kind==='video'?W.v:W.a)))return s;s.getTracks().forEach(t=>t.stop());return alt.call(this,m)}}catch{}`).catch(() => {});
    if (r.passkeys && isSecureContext) try { contextBridge.executeInMainWorld({ func: passkeys, args: [(was, d) => ipcRenderer.invoke('web:passkey', was, d), n => ipcRenderer.send('web:passkeyAb', n)] }); } catch (e) { console.error(e); }
    if (r.tempo > 1) stelleTempo(r.tempo); if (r.laut) webFrame.executeJavaScript(r.laut).catch(() => {});
    if (r.gesten) gesten(); if (r.wischen) wischen();
    for (const s of r.skripte) webFrame.executeJavaScript(`try{${s}\n}catch{}`).catch(() => {});
  }
}
// Laeuft in der Welt der Seite: reicht navigator.credentials an den Browser weiter; will der nicht, uebernimmt Chromium.
function passkeys(ruf, stopp) {
  if (!window.PublicKeyCredential || !navigator.credentials) return; const C = CredentialsContainer.prototype, anlegen = C.create, holen = C.get, P = PublicKeyCredential, D = Object.defineProperty, w = (o, k, v) => D(o, k, { value: v, enumerable: true, configurable: true }); let nr = 0;
  const b = x => { const u = ArrayBuffer.isView(x) ? new Uint8Array(x.buffer, x.byteOffset, x.byteLength) : new Uint8Array(x); let s = ''; for (const c of u) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, a = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)).buffer;
  const fertig = (r, neu) => {
    if (r.fehler) throw new DOMException(r.text, r.fehler); const o = Object.create((neu ? AuthenticatorAttestationResponse : AuthenticatorAssertionResponse).prototype), c = Object.create(P.prototype), felder = neu ? ['clientDataJSON', 'attestationObject'] : ['clientDataJSON', 'authenticatorData', 'signature', 'userHandle']; for (const k of felder) w(o, k, r[k] ? a(r[k]) : null);
    const erg = neu ? { credProps: { rk: true } } : {}; if (neu) { w(o, 'getTransports', () => ['hybrid', 'internal']); w(o, 'getAuthenticatorData', () => a(r.authenticatorData)); w(o, 'getPublicKey', () => a(r.publicKey)); w(o, 'getPublicKeyAlgorithm', () => -7); }
    w(c, 'id', r.id); w(c, 'rawId', a(r.id)); w(c, 'type', 'public-key'); w(c, 'authenticatorAttachment', 'platform'); w(c, 'response', o); w(c, 'getClientExtensionResults', () => erg); w(c, 'toJSON', () => ({ id: r.id, rawId: r.id, type: 'public-key', authenticatorAttachment: 'platform', clientExtensionResults: erg, response: { ...Object.fromEntries(felder.map(k => [k, r[k] ?? undefined])), ...(neu && { transports: ['hybrid', 'internal'], authenticatorData: r.authenticatorData, publicKey: r.publicKey, publicKeyAlgorithm: -7 }) } })); return c;
  };
  const mit = (signal, p) => { if (!signal) return p; signal.throwIfAborted(); return Promise.race([p, new Promise((_, nein) => signal.addEventListener('abort', () => nein(signal.reason), { once: true }))]); };
  C.create = async function create(o) { const k = o?.publicKey; if (!k || !k.challenge || !k.user?.id) return anlegen.call(this, o); const r = await mit(o.signal, ruf('neu', { rp: k.rp?.id, seite: k.rp?.name, challenge: b(k.challenge), nutzer: b(k.user.id), name: k.user.name, anzeige: k.user.displayName, alg: k.pubKeyCredParams?.length ? k.pubKeyCredParams.map(x => x.alg) : [-7], anhang: k.authenticatorSelection?.authenticatorAttachment, uv: k.authenticatorSelection?.userVerification, aus: (k.excludeCredentials ?? []).map(x => b(x.id)) })); return r.nativ ? anlegen.call(this, o) : fertig(r, true); };
  C.get = async function get(o) { const k = o?.publicKey; if (!k || !k.challenge) return holen.call(this, o); const n = ++nr, warte = o.mediation === 'conditional'; if (warte) o.signal?.addEventListener('abort', () => stopp(n), { once: true }); const r = await mit(o.signal, ruf(warte ? 'warte' : 'hol', { nr: n, rp: k.rpId, challenge: b(k.challenge), uv: k.userVerification, erlaubt: (k.allowCredentials ?? []).map(x => b(x.id)) })); return r.nativ ? holen.call(this, o) : fertig(r, false); };
  P.isConditionalMediationAvailable = async () => true; P.isUserVerifyingPlatformAuthenticatorAvailable = async () => true;
}
// Mausgesten: rechte Taste halten und ziehen. Nur auf Systemen, die das Kontextmenue erst beim Loslassen zeigen.
function gesten() {
  let p = null, weg = ''; const an = navigator.platform.startsWith('Win');
  window.addEventListener('mousedown', e => { if (e.button === 2 && e.isTrusted) { p = [e.clientX, e.clientY]; weg = ''; } }, true);
  window.addEventListener('mousemove', e => { if (!p || !(e.buttons & 2)) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (Math.hypot(dx, dy) < 40) return; const r = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'R' : 'L' : dy > 0 ? 'D' : 'U'; if (weg.at(-1) !== r) weg += r; p = [e.clientX, e.clientY]; }, true);
  if (an) window.addEventListener('contextmenu', e => { if (weg) { e.preventDefault(); e.stopImmediatePropagation(); ipcRenderer.send('web:geste', weg); } weg = ''; p = null; }, true);
}
// Zwei Finger seitwaerts auf dem Touchpad: zurueck und vor, wenn dort nichts mehr seitlich zu rollen ist
function wischen() {
  let s = 0, zuletzt = 0, fertig = false;
  window.addEventListener('wheel', e => {
    if (!e.isTrusted || e.shiftKey || e.ctrlKey || e.deltaMode || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.5) { if (Math.abs(e.deltaY) > 4) s = 0; return; }
    if (e.timeStamp - zuletzt > 180) { s = 0; fertig = false; } zuletzt = e.timeStamp; if (fertig || e.defaultPrevented) return;
    for (const z of e.composedPath()) if (z instanceof Element && z.scrollWidth > z.clientWidth + 1) { const o = getComputedStyle(z), k = z === document.documentElement || /auto|scroll/.test(o.overflowX); if (k && (e.deltaX < 0 ? z.scrollLeft > 0 : z.scrollLeft + z.clientWidth < z.scrollWidth - 1)) { fertig = true; return; } if (/contain|none/.test(o.overscrollBehaviorX) && k) { fertig = true; return; } }
    s += e.deltaX; if (Math.abs(s) > 280) { fertig = true; ipcRenderer.send('web:geste', s < 0 ? 'L' : 'R'); }
  }, { passive: true });
}
// --- Formulare: erkennt Anmelde-, Adress- und Kartenfelder, meldet sie dem Browser und traegt erst nach einem Klick des Nutzers ein.
// Laeuft in der abgeschotteten Welt; die Seite sieht weder Vorschlaege noch gespeicherte Daten.
if (/^https?:$/.test(location.protocol)) {
  const AC = { username: 'name', email: 'email', 'current-password': 'passwort', 'new-password': 'neu', 'one-time-code': 'code', 'given-name': 'vorname', 'family-name': 'nachname', name: 'vollname', organization: 'firma', 'street-address': 'strasse', 'address-line1': 'strasse', 'address-line2': 'zusatz', 'postal-code': 'plz', 'address-level2': 'ort', country: 'land', 'country-name': 'land', tel: 'tel', 'tel-national': 'tel', 'cc-name': 'inhaber', 'cc-number': 'nummer', 'cc-exp': 'ablauf', 'cc-exp-month': 'monat', 'cc-exp-year': 'jahr', 'cc-csc': null };
  const WORT = [[/\b(otp|totp|2fa|mfa)\b|einmal.?(code|kennwort)|(verification|auth\w*|security|bestätigungs|sicherheits).?code/, 'code'], [/kartennummer|card.?num|cc.?num/, 'nummer'], [/karteninhaber|name.?on.?card|card.?holder/, 'inhaber'], [/ablauf|gültig bis|expir|\bexp\b/, 'ablauf'], [/vorname|first.?name|given.?name/, 'vorname'], [/nachname|last.?name|sur.?name|family.?name/, 'nachname'], [/stra(ß|ss)e|street|address.?(line)?.?1/, 'strasse'], [/postleit|\bplz\b|\bzip\b|postal|post.?code/, 'plz'], [/\bort\b|wohnort|stadt|\bcity\b|\btown\b/, 'ort'], [/telefon|\bphone|\btel\b|mobil/, 'tel'], [/e-?mail/, 'email'], [/user.?(name|id)|benutzer|kennung|\blogin\b|anmeldename/, 'name']];
  const sichtbar = e => e.isConnected && !e.disabled && !e.readOnly && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', TEXT = /^(text|email|tel|number|url|)$/, istPw = e => e?.localName === 'input' && (e.type === 'password' || pwWar.has(e)), pwWar = new WeakSet();
  const wurzel = e => e.form ?? e.closest('form,[role=form],dialog,fieldset') ?? document, felder = w => [...w.querySelectorAll('input,select')].filter(sichtbar), pws = w => felder(w).filter(istPw);
  const worte = e => [e.name, e.id, e.placeholder, e.getAttribute('aria-label'), e.labels?.[0]?.innerText].join(' ').toLowerCase().replace(/([a-z])[_-](?=[a-z])/g, '$1 ');
  function art(e) {
    if (e.localName !== 'input' && e.localName !== 'select') return null; const ac = (e.getAttribute('autocomplete') ?? '').toLowerCase().trim().split(/\s+/).at(-1); if (e.type === 'password') pwWar.add(e);
    if (istPw(e)) { if (ac === 'current-password') return 'passwort'; if (ac === 'new-password') return 'neu'; if (/cvc|cvv|csc|prüfziffer|karten/.test(worte(e))) return null; return pws(wurzel(e)).length > 1 || /\bnew|neues|confirm|wiederhol|repeat|regist|sign.?up/.test(worte(e) + ' ' + (e.form?.id ?? '') + ' ' + (e.form?.action ?? '').split('/').pop()) ? 'neu' : 'passwort'; }
    if (e.localName === 'input' && !TEXT.test(e.type)) return null; if (Object.hasOwn(AC, ac)) return AC[ac]; const w = worte(e), a = WORT.find(([r]) => r.test(w))?.[1] ?? null; if (/search|such/.test(w)) return null;
    if (!a || a === 'email' || a === 'name') { const p = pws(wurzel(e)); if (p.length && nameZu(p[0]) === e) return 'name'; } return a;
  }
  const nameZu = p => { const l = felder(wurzel(p)).filter(x => x === p || (x.localName === 'input' && TEXT.test(x.type) && !istPw(x))), i = l.indexOf(p); return l.slice(0, i).reverse().find(x => /user|mail|name|login|kennung|benutzer|konto|kunden/.test(worte(x) + (x.getAttribute('autocomplete') ?? ''))) ?? l[i - 1] ?? null; };
  let feld = null, ruhe = 0; const melde = e => { if (!(e instanceof HTMLElement) || !sichtbar(e)) return; const a = art(e); if (!a) return; feld = e; const r = e.getBoundingClientRect(); ipcRenderer.send('web:feld', { art: a, neu: a === 'neu', x: r.x, y: r.y, h: r.height }); };
  addEventListener('focusin', e => { if (e.isTrusted && Date.now() > ruhe) melde(e.composedPath()[0]); }, true); addEventListener('click', e => { const z = e.composedPath()[0]; if (e.isTrusted && z instanceof HTMLInputElement) melde(z); }, true);
  addEventListener('focusout', () => ipcRenderer.send('web:feldWeg', true), true); addEventListener('scroll', () => { if (feld) ipcRenderer.send('web:feldWeg'); }, { capture: true, passive: true }); addEventListener('input', e => { if (e.isTrusted && e.composedPath()[0] === feld) ipcRenderer.send('web:feldWeg'); }, true);
  const setz = (e, w) => { if (!e || !sichtbar(e) || w == null || w === '') return; if (e.localName === 'select') { const k = String(w).toLowerCase(), o = [...e.options].find(o => [o.value, o.text].some(t => t.trim().toLowerCase() === k || +t === +w && t.trim())); if (!o) return; e.value = o.value; } else { const max = e.maxLength; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, max > 0 ? String(w).slice(0, max) : w); } beruehrt.add(e); for (const n of ['input', 'change']) e.dispatchEvent(new Event(n, { bubbles: true })); };
  ipcRenderer.on('web:fuelle', (_, d) => {
    if (!feld) return; ruhe = Date.now() + 600; const w = wurzel(feld), l = felder(w), p = pws(w), an = feld;
    if (d.neu) for (const x of p) { if (art(x) === 'neu' || x === an) setz(x, d.neu); } else if (d.passwort !== undefined) { const ziel = istPw(an) ? an : p.find(x => art(x) === 'passwort') ?? p[0]; setz(ziel, d.passwort); const n = istPw(an) ? nameZu(an) : an; if (d.name && n && (!istPw(an) || !n.value || /user|mail|name|login|kennung|benutzer|konto|kunden/.test(worte(n)))) setz(n, d.name); if (!ziel && an) setz(an, d.name); }
    else if (d.code) { const einzeln = l.filter(x => x.maxLength === 1 && TEXT.test(x.type)); if (an.maxLength === 1 && einzeln.length === d.code.length) einzeln.forEach((x, i) => setz(x, d.code[i])); else setz(an, d.code); }
    else if (d.felder) { const f = d.felder, wert = { ...f, vollname: [f.vorname, f.nachname].filter(Boolean).join(' '), ablauf: f.monat && `${String(f.monat).padStart(2, '0')}/${String(f.jahr).slice(-2)}` }; for (const x of l) { const a = art(x); if (a && Object.hasOwn(wert, a) && (x === an || !x.value || x.localName === 'select')) setz(x, a === 'jahr' && x.maxLength === 2 ? String(wert.jahr).slice(-2) : wert[a]); } }
    if (!d.felder && !d.code) an.focus();
  });
  // Abgeschickt? Dann merken, was im Passwortfeld stand, und warten, bis das Formular verschwindet.
  let wache; const abgeschickt = w => { const p = pws(w).filter(x => x.value && !/cvc|cvv|csc/.test(worte(x))); if (!p.length) { const n = felder(w).find(x => ['name', 'email'].includes(art(x)) && x.value); if (n) ipcRenderer.send('web:name', n.value); return; }
    const neu = p.filter(x => art(x) === 'neu'), z = neu.at(-1) ?? p[0], n = nameZu(p[0]); ipcRenderer.send('web:login', { name: n?.value?.trim() ?? '', passwort: z.value, neu: neu.length > 0 }); clearInterval(wache); let mal = 0; wache = setInterval(() => { if (!sichtbar(z)) { clearInterval(wache); ipcRenderer.send('web:loginFertig'); } else if (++mal > 120) clearInterval(wache); }, 500); };
  addEventListener('submit', e => { if (e.target instanceof HTMLElement) abgeschickt(e.target); }, true); addEventListener('keydown', e => { const z = e.composedPath()[0]; if (e.isTrusted && e.key === 'Enter' && z instanceof HTMLElement && z.localName === 'input') abgeschickt(wurzel(z)); }, true);
  addEventListener('click', e => { if (!e.isTrusted) return; const b = e.composedPath().find(x => x instanceof HTMLElement && x.matches('button,input[type=submit],[role=button],a')); if (b) abgeschickt(wurzel(b)); }, true);
}
// --- Seite uebersetzen: Absatz fuer Absatz, zuerst was sichtbar ist. Links, Knoepfe und ihre Funktionen bleiben, weil die echten Elemente nur umziehen.
{
  const BLOCK = new Set('ADDRESS,ARTICLE,ASIDE,BLOCKQUOTE,BUTTON,CAPTION,DD,DETAILS,DIV,DL,DT,FIELDSET,FIGCAPTION,FIGURE,FOOTER,FORM,H1,H2,H3,H4,H5,H6,HEADER,HR,LEGEND,LI,MAIN,NAV,OL,OPTION,P,SECTION,SELECT,SUMMARY,TABLE,TBODY,TD,TFOOT,TH,THEAD,TR,UL'.split(',')), AUS = new Set('SCRIPT,STYLE,NOSCRIPT,TEXTAREA,INPUT,CODE,PRE,KBD,SAMP,VAR,SVG,MATH,CANVAS,VIDEO,AUDIO,IFRAME,OBJECT,TEMPLATE,IMG,PICTURE,BR,WBR'.split(','));
  const fest = e => AUS.has(e.nodeName.toUpperCase()) || e.isContentEditable || e.translate === false || e.classList?.contains('notranslate') || e.shadowRoot, hatWorte = t => /\p{L}{2,}/u.test(t); let an = false, sicht, wandel, warte = new Set(), laeuft = false, uhr, titel; const alt = new Map(), fertig = new WeakSet();
  const innen = e => { for (const c of e.children) if (!fest(c) && (BLOCK.has(c.nodeName) || !innen(c) || /^(block|flex|grid|table|list-item)/.test(getComputedStyle(c).display))) return false; return true; };
  // Einheiten: Elemente mit eigenem Text, unter denen nur noch Inline-Elemente liegen. Gemischtes wird textknotenweise behandelt.
  function sammle(w, aus = []) { if (w.nodeType === 3) { if (hatWorte(w.data)) aus.push(w); return aus; } if (w.nodeType !== 1 || fest(w) || fertig.has(w)) return aus; if (innen(w)) { if (hatWorte(w.textContent)) aus.push(w); return aus; } for (const c of w.childNodes) sammle(c, aus); return aus; }
  const flucht = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function packe(e) { if (e.nodeType === 3) return { text: flucht(e.data), el: [] }; const el = [], geh = k => [...k.childNodes].map(c => c.nodeType === 3 ? flucht(c.data) : c.nodeType !== 1 ? '' : fest(c) ? `<img id="${el.push(c) - 1}">` : `<b id="${el.push(c) - 1}">${geh(c)}</b>`).join(''); const text = geh(e); return { text, el }; }
  function setze(e, el, t) {
    if (e.nodeType === 3) { if (!e.isConnected) return; const n = new DOMParser().parseFromString(t, 'text/html').body.textContent, r = e.data.match(/^\s*/)[0], s = e.data.match(/\s*$/)[0]; alt.set(e, e.data); e.data = r + n.trim() + s; return; }
    if (!e.isConnected) return; for (const x of [e, ...el]) if (!alt.has(x) && !fest(x)) alt.set(x, [...x.childNodes]); const d = new DOMParser().parseFromString(t, 'text/html').body, benutzt = new Set();
    const bau = k => { const o = []; for (const c of k.childNodes) { if (c.nodeType === 3) o.push(document.createTextNode(c.data)); else if (c.nodeType === 1) { const i = +c.id, x = el[i]; if (!x) { o.push(...bau(c)); continue; } if (c.nodeName === 'IMG' || fest(x)) { if (!benutzt.has(i)) { benutzt.add(i); o.push(x); } continue; } const z = benutzt.has(i) ? x.cloneNode(false) : x; benutzt.add(i); z.replaceChildren(...bau(c)); o.push(z); } } return o; }, neu = bau(d); e.replaceChildren(...neu, ...el.filter((x, i) => !benutzt.has(i) && fest(x))); fertig.add(e);
  }
  const nah = e => { const r = (e.nodeType === 3 ? e.parentElement : e)?.getBoundingClientRect(); return r ? r.bottom < 0 ? -r.bottom + 5000 : r.top : 1e9; };
  async function arbeite() {
    if (laeuft) return; laeuft = true; try { while (an && warte.size) {
      const l = [...warte].filter(e => e.isConnected).sort((a, b) => nah(a) - nah(b)), teil = []; let n = 0; for (const e of l) { if (teil.length >= 24 || (n > 1800 && teil.length)) break; const p = packe(e); n += p.text.length; teil.push([e, p]); } if (!teil.length) { warte.clear(); break; }
      for (const [e] of teil) warte.delete(e); const r = await ipcRenderer.invoke('web:texte', teil.map(([, p]) => p.text)); if (!an) break; if (!r) break; wandel.disconnect(); teil.forEach(([e, p], i) => { try { if (p.text.length < 6000) setze(e, p.el, r[i]); } catch { /* Absatz bleibt im Original */ } }); beobachte();
    } } finally { laeuft = false; }
  }
  const beobachte = () => { if (an && document.body) wandel.observe(document.body, { childList: true, subtree: true }); }, melde = e => { const z = e.nodeType === 3 ? e.parentElement : e; if (!z) return; z.pr01ectEinheiten = [...(z.pr01ectEinheiten ?? []), e]; sicht.observe(z); };
  const start = () => { an = true; sicht = new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) { sicht.unobserve(x.target); for (const e of x.target.pr01ectEinheiten ?? []) warte.add(e); x.target.pr01ectEinheiten = []; } clearTimeout(uhr); uhr = setTimeout(arbeite, 30); }, { rootMargin: '900px' }); wandel = new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (n.isConnected && ![...ahnen(n)].some(x => fertig.has(x) || fest(x))) sammle(n).forEach(melde); }); sammle(document.body).forEach(melde); beobachte(); if (window === top && hatWorte(document.title)) ipcRenderer.invoke('web:texte', [flucht(document.title)]).then(r => { if (r && an) { titel = document.title; document.title = new DOMParser().parseFromString(r[0], 'text/html').body.textContent; } }); };
  function* ahnen(n) { for (let e = n.parentElement; e; e = e.parentElement) yield e; }
  const zurueck = () => { an = false; sicht?.disconnect(); wandel?.disconnect(); warte.clear(); for (const [e, w] of alt) { try { if (typeof w === 'string') e.data = w; else e.replaceChildren(...w); } catch { /* Element ist weg */ } fertig.delete(e); } alt.clear(); if (titel) document.title = titel; titel = null; };
  ipcRenderer.on('web:uebersetze', (_, x) => { if (x && !an && document.body) start(); else if (!x && an) zurueck(); });
}
