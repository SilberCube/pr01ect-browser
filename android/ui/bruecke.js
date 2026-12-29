// Laeuft als erstes in jeder eigenen Seite: Verbindung zum Hauptteil und Wege zwischen den Seiten
(() => {
  window.pr01ect = parent.pr01ectBruecke(window); const gehe = u => parent.pr01ectGehe(window, u); window.pr01ectGehe = gehe;
  addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (!a) return; const h = a.getAttribute('href'); if (/^pr01ect:|^https?:/.test(h)) { e.preventDefault(); gehe(h); } }, true);
  const m = document.createElement('meta'); m.name = 'viewport'; m.content = 'width=device-width,initial-scale=1'; document.head.prepend(m); document.documentElement.classList.add('handy');
  // Eingabefelder nicht unter der Tastatur verstecken
  addEventListener('focusin', e => { if (e.target.matches?.('input,textarea') && !e.target.closest('.blatt')) setTimeout(() => e.target.isConnected && e.target.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 320); });
})();
