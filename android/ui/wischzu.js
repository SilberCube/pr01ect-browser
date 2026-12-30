
// --- Nach unten wischen schliesst: Suche, Dialoge, Menues und Karten folgen dem Finger. Der Bau haengt das an ueber.js und notizen.js an.
// karten: was sich bewegt, zu: schliesst, darf: ob gerade etwas offen ist. Listen rollen zuerst, Regler und Textfelder mit mehreren Zeilen behalten ihre Geste.
function wischZu({ karten, zu, darf }) {
  let q = null; const stelle = (y, sanft) => { for (const e of karten()) { e.style.transition = sanft ? 'transform .2s cubic-bezier(.22,.9,.28,1)' : 'none'; e.style.transform = y === null ? '' : `translateY(${y}px)`; } };
  const rollt = e => { for (; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (/auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1 && (s.flexDirection === 'column-reverse' ? e.scrollTop > e.clientHeight - e.scrollHeight + 1 : e.scrollTop > 0)) return true; } return false; };
  document.addEventListener('touchstart', e => { if (q?.art === 'runter') stelle(null, true); q = e.touches.length === 1 && darf() && !e.target.closest?.('input[type=range],textarea,select,canvas,.feld2,[contenteditable=true]') ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now(), ziel: e.target, dy: 0 } : null; }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!q) return; const x = e.touches[0].clientX - q.x, y = e.touches[0].clientY - q.y;
    if (!q.art) { if (Math.hypot(x, y) < 8) return; if (y <= Math.abs(x) * 1.2 || performance.now() - q.t > 450 || rollt(q.ziel)) { q = null; return; } q.art = 'runter'; q.y += 8; }   // lange gehalten heisst Text markieren
    if (e.cancelable) e.preventDefault(); q.dy = Math.max(0, e.touches[0].clientY - q.y); stelle(q.dy);
  }, { passive: false });
  const ab = e => { const s = q; q = null; if (s?.art !== 'runter') return; if (e.type === 'touchend' && darf() && (s.dy > 90 || s.dy > 30 && s.dy / (performance.now() - s.t) > .5)) zu(); else stelle(null, true); }; document.addEventListener('touchend', ab); document.addEventListener('touchcancel', ab);
}
