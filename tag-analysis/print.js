// Prints the snapshot page.js left in localStorage (same extension origin), then closes.
(() => {
  let snap = null;
  try { snap = JSON.parse(localStorage.getItem('adb-ta-print')); } catch {}
  if (!snap) { document.body.textContent = 'nada para exportar: volte para a análise e clique em exportar PDF.'; return; }
  localStorage.removeItem('adb-ta-print');
  document.title = snap.title;
  document.body.insertAdjacentHTML('beforeend', snap.html);
  window.addEventListener('afterprint', () => window.close());
  const go = () => setTimeout(() => window.print(), 150);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(go, go);
})();
