// Asks the analysis, which opened this tab, for the copy exportPdf (shared.js) made, prints it and closes.
(() => {
  const none = () => { document.body.textContent = 'nada para exportar: volte para a análise e clique em exportar.'; };
  const id = location.hash.slice(1);
  if (!opener && !id) return none();
  const wait = setTimeout(none, 10000);
  // Firefox gives this tab no opener: there the copy comes by the extension's own messages
  if (!opener) return chrome.runtime.onMessage.addListener(function get(msg, sender, reply) {
    if (sender.id !== chrome.runtime.id || msg?.type !== 'adb-ta-print' || msg.id !== id) return;
    chrome.runtime.onMessage.removeListener(get); clearTimeout(wait); reply({ ok: true }); draw(msg);
  });
  addEventListener('message', e => { if (e.source !== opener || e.origin !== location.origin || e.data?.type !== 'adb-ta-print') return; clearTimeout(wait); draw(e.data); });
  opener.postMessage('adb-ta-print-ready', location.origin);
  function draw(snap) {
    document.title = snap.title;
    // Our own page header and footer (Chrome's default ones show the date in US format and the
    // extension's address). Defining the margin boxes replaces them, in the content's font.
    const q = t => '"' + String(t).replace(/["\\]/g, '\\$&') + '"';
    const st = document.createElement('style');
    st.textContent = `@page {
      @top-left { content: ${q(snap.tag || '')}; font: 500 9px 'DM Sans', sans-serif; color: #91949A; }
      @top-right { content: ${q((snap.kind || 'análise') + ' · ' + (snap.period || ''))}; font: 500 9px 'DM Sans', sans-serif; color: #91949A; }
      @bottom-right { content: counter(page) " de " counter(pages); font: 500 9px 'DM Sans', sans-serif; color: #91949A; }
    }`;
    document.head.appendChild(st);
    document.body.insertAdjacentHTML('beforeend', snap.html);
    // The credit lives in the page, not in the page margins: only page content can carry a link.
    document.querySelector('main').insertAdjacentHTML('beforeend', '<p class="credit">gerado com a extensão <a href="https://chromewebstore.google.com/detail/atalhos-para-o-app-do-bre/fbjobahiaeheodljjjfkmaanhmppddnj?hl=pt-BR">Atalhos para o app do breno</a></p>');
    window.addEventListener('afterprint', () => window.close());
    const go = () => setTimeout(() => window.print(), 150);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(go, go);
  }
})();
