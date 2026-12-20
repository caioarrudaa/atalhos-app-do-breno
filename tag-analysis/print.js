// Prints the snapshot page.js left in localStorage (same extension origin), then closes.
(() => {
  let snap = null;
  try { snap = JSON.parse(localStorage.getItem('adb-ta-print')); } catch {}
  if (!snap) { document.body.textContent = 'nada para exportar: volte para a análise e clique em exportar PDF.'; return; }
  localStorage.removeItem('adb-ta-print');
  document.title = snap.title;
  // Our own page header and footer (Chrome's default ones show the date in US format and the
  // extension's address). Defining the margin boxes replaces them, in the content's font.
  const q = t => '"' + String(t).replace(/["\\]/g, '\\$&') + '"';
  const st = document.createElement('style');
  st.textContent = `@page {
    @top-left { content: ${q(snap.tag || '')}; font: 500 9px 'DM Sans', sans-serif; color: #91949A; }
    @top-right { content: ${q('análise de tag · ' + (snap.period || ''))}; font: 500 9px 'DM Sans', sans-serif; color: #91949A; }
    @bottom-left { content: "gerado com a extensão Atalhos para o app do breno"; font: 500 9px 'DM Sans', sans-serif; color: #91949A; }
    @bottom-right { content: counter(page) " de " counter(pages); font: 500 9px 'DM Sans', sans-serif; color: #91949A; }
  }`;
  document.head.appendChild(st);
  document.body.insertAdjacentHTML('beforeend', snap.html);
  window.addEventListener('afterprint', () => window.close());
  const go = () => setTimeout(() => window.print(), 150);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(go, go);
})();
