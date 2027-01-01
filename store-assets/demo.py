"""Builds demo.html: the extension's own análise page, with the made-up account of demo-data.js.
Open it in Chrome to use it or to take screenshots. tests/loja-imagens.mjs runs this first, so it always follows the code.
Address options: ?theme=dark, ?g=y|s|q|m (period), ?tag=via (one tag's page), ?y=600 (scrolled), ?hl=1 (highlighted dates of the trip)"""
import pathlib
here = pathlib.Path(__file__).resolve().parent
page = (here.parent / 'tag-analysis/page.html').read_text(encoding='utf8')
before = '''<script src="../store-assets/demo-data.js"></script><script>
// stands in for the app and for Chrome: a fixed day, no saved choices, and the data handed over as tag-analysis.js does
(() => {
  const Q = new URLSearchParams(location.search), R = Date, off = new R(DEMO.today + 'T10:00:00').getTime() - R.now();
  globalThis.Date = class extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + off); } static now() { return R.now() + off; } };
  if (!Q.get('theme')) document.documentElement.dataset.theme = 'light';
  try { localStorage.clear(); } catch {}
  if (!globalThis.chrome) globalThis.chrome = {};
  chrome.storage = { sync: { get: async () => ({}), set: async () => {} }, onChanged: { addListener() {} } };
  const real = window.postMessage.bind(window);
  const hand = m => { if (m.type === 'adb-ta-ready' || m.type === 'adb-ta-refresh') window.dispatchEvent(new MessageEvent('message', { origin: 'https://web.appdobreno.com.br', data: {
    type: 'adb-ta-data', theme: Q.get('theme') || 'light', account: 'demo', until: '2027-12-31', pulledAt: '10:00', previsaoDia: DEMO.previsaoDia,
    tags: DEMO.tags.map(t => ({ id: t.id, nome: t.nome, cor: t.cor, conta: [true, true, true, true, true] })), movs: DEMO.movs } })); };
  Object.defineProperty(window, 'parent', { value: { postMessage: hand } });
  addEventListener('load', async () => {
    const until = async f => { while (!f()) await new Promise(ok => setTimeout(ok, 30)); };
    const $ = q => document.querySelector(q);
    await until(() => $('#ld').hidden && $('#oCards').children.length);
    if (Q.get('g')) { $('#oPill').click(); await until(() => $(`#oMenu [data-g="${Q.get('g')}"]`)); $(`#oMenu [data-g="${Q.get('g')}"]`).click(); }
    if (Q.get('tag')) { const n = DEMO.tags.find(t => t.id === Q.get('tag')).nome; [...document.querySelectorAll('#oTags [data-open]')].find(b => b.textContent.includes(n.replace(/^\\S+ /, ''))).click(); }
    if (Q.get('hl')) { $('#hlToggle').click(); for (const [k, v] of [['ida', '10/07/2026'], ['volta', '19/07/2026']]) { const i = $(`.dtxt[data-for=${k}]`); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); i.blur(); } }
    scrollTo(0, +Q.get('y') || 0); document.body.dataset.demo = 'ready';
  });
})();
</script>
'''
page = page.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<!-- made by demo.py: do not edit -->\n<base href="../tag-analysis/">', 1)
page = page.replace('<script src="shared.js">', before + '<script src="shared.js">', 1)
(here / 'demo.html').write_text(page, encoding='utf8')
