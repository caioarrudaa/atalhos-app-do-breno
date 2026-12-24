// app do breno: análise
// Adds "análise" to the side menu, under "tags". It opens a page over the app's
// content (an iframe of tag-analysis/page.html): first the general analysis of a
// period, then, one click in, everything one tag cost.
//
// Unlike the rest of the extension, this reads the user's data: it calls the
// app's own API (the same requests the app makes) with the session the app
// keeps in this browser, and hands the result to the iframe by postMessage.
// Nothing is sent anywhere else and nothing is written to the app.

(() => {
  const API = 'https://api.appdobreno.com.br/v1/app';
  const NAV_ID = 'adb-ta-nav';
  const OV_ID = 'adb-ta-overlay';
  const PAGE = chrome.runtime.getURL('tag-analysis/page.html');
  const PAGE_ORIGIN = new URL(PAGE).origin;
  const LABEL = 'análise';        // the page's name
  const NAV_LABEL = 'análise';    // the menu item: the sidebar has no room for more

  let cache = null;       // { tags, movs, previsaoDia, pulledAt }
  let loading = null;     // the pending load, shared
  let read = [];          // types of the movements read so far, for the loading screen
  let savedClasses = null; // nav button classes before we took over the active look

  // ---------- data ----------
  const token = () => {
    try { return JSON.parse(localStorage.getItem('brenoschool-auth')).state.session.accessToken; } catch { return null; }
  };
  async function get(path) {
    const t = token();
    if (!t) throw new Error('sessão não encontrada: entre no app de novo');
    const r = await fetch(API + path, { headers: { Authorization: 'Bearer ' + t } });
    if (r.status === 401) throw new Error('sua sessão expirou: recarregue o app');
    if (!r.ok) throw new Error('o app respondeu ' + r.status);
    return r.json();
  }
  // Every movement up to the end of next year. Infinite recurrences only go as
  // far as the range asked for, so the range is what bounds them.
  async function loadAll() {
    const end = (new Date().getFullYear() + 1) + '-12-31';
    read = [];
    // conta holds the previsão de diário per day, already divided, the figure the app's saldos use
    const [tagList, conta] = await Promise.all([get('/tags'), get('/conta')]);
    const tags = tagList.itens.map(t => ({ id: t.id, nome: t.nome, cor: t.cor }));
    const movs = [];
    for (let off = 0; off < 100000; off += 500) {
      const pages = await Promise.all([0, 1, 2, 3, 4].map(i =>
        get(`/movimentacoes?dataInicio=2015-01-01&dataFim=${end}&limit=100&offset=${off + i * 100}`).then(p => {
          const tipos = p.itens.map(m => m.tipo);
          if (tipos.length) { read.push(...tipos); send({ type: 'adb-ta-progress', tipos }); }
          return p;
        })));
      let done = false;
      for (const p of pages) {
        for (const m of p.itens) movs.push({ data: m.data, tipo: m.tipo, descricao: m.descricao, valor: m.valor, tags: (m.tags || []).map(t => t.id) });
        if (p.itens.length < 100) { done = true; break; }
      }
      if (done) break;
    }
    const now = new Date();
    return { tags, movs, previsaoDia: Number(conta.previsaoDiario) || 0, pulledAt: String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') };
  }
  const data = () => cache ? Promise.resolve(cache) : (loading ||= loadAll().then(d => (cache = d)).finally(() => { loading = null; }));

  // ---------- theme ----------
  function theme() {
    const m = getComputedStyle(document.body).backgroundColor.match(/\d+/g) || [29, 31, 35];
    const [r, g, b] = m.map(Number);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 128 ? 'light' : 'dark';
  }

  // ---------- currency ----------
  // The symbol chosen in configurações (currency.js keeps it in chrome.storage.sync).
  const SYMBOLS = { BRL: 'R$', USD: '$', EUR: '€', GBP: '£' };
  async function currency() {
    try { return SYMBOLS[(await chrome.storage.sync.get('adbCurrency')).adbCurrency] || 'R$'; } catch { return 'R$'; }
  }

  // ---------- overlay ----------
  const SIDEBAR = 'aside:not([role="dialog"])'; // the movements panel is also an aside, with role=dialog
  const sidebar = () => document.querySelector(SIDEBAR);
  const frame = () => document.querySelector('#' + OV_ID + ' iframe');

  function place() {
    const ov = document.getElementById(OV_ID);
    const s = sidebar();
    if (ov) ov.style.left = (s ? Math.max(0, s.getBoundingClientRect().right) : 0) + 'px';
  }

  function send(msg) {
    const f = frame();
    if (f && f.contentWindow) f.contentWindow.postMessage(msg, PAGE_ORIGIN);
  }

  async function feed() {
    try {
      const d = await data();
      send({ type: 'adb-ta-data', ...d, theme: theme(), cur: await currency() });
    } catch (err) {
      send({ type: 'adb-ta-error', message: 'não deu para carregar as movimentações (' + err.message + ').' });
    }
  }

  async function openPage() {
    if (document.getElementById(OV_ID)) return;
    // the movements panel sits above everything and catches clicks: close it first
    const panelClose = document.querySelector('aside[role="dialog"] button[aria-label="Fechar movimentações"]');
    if (panelClose) panelClose.click();
    const ov = document.createElement('div');
    ov.id = OV_ID;
    ov.style.cssText = 'position:fixed;top:0;right:0;bottom:0;z-index:1000;background:' + getComputedStyle(document.body).backgroundColor + ';';
    const f = document.createElement('iframe');
    f.src = PAGE + '?theme=' + theme() + '&cur=' + encodeURIComponent(await currency());
    f.title = LABEL;
    f.style.cssText = 'border:0;width:100%;height:100%;display:block;';
    ov.appendChild(f);
    document.body.appendChild(ov);
    place();
    markActive(true);
  }

  function closePage() {
    const ov = document.getElementById(OV_ID);
    if (!ov) return;
    ov.remove();
    markActive(false);
  }

  window.addEventListener('message', (e) => {
    const f = frame();
    if (!f || e.source !== f.contentWindow || e.origin !== PAGE_ORIGIN || !e.data) return;
    if (e.data.type === 'adb-ta-ready') {
      if (loading && read.length) send({ type: 'adb-ta-progress', tipos: read }); // opened again in the middle of a load
      feed();
    }
    if (e.data.type === 'adb-ta-refresh') { cache = null; feed(); }
  });

  // ---------- side menu ----------
  const tagsButton = () => document.querySelector(SIDEBAR + ' nav button[aria-label="tags"]');
  const navButtons = () => [...document.querySelectorAll(SIDEBAR + ' nav button')];

  // The app marks the current page with a different class on its button. While
  // our page is open we give that class to our button and the plain one to the
  // rest, then put everything back.
  function markActive(on) {
    const btns = navButtons();
    const ours = document.getElementById(NAV_ID);
    if (!ours) return;
    if (on) {
      const counts = {};
      btns.forEach(b => { if (b !== ours) counts[b.className] = (counts[b.className] || 0) + 1; });
      const plain = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
      const active = Object.keys(counts).find(c => c !== plain);
      if (!plain || !active) return;
      savedClasses = new Map(btns.map(b => [b, b.className]));
      btns.forEach(b => { b.className = b === ours ? active : plain; });
      // the app draws the current page's icon as an orange <img>, not as the masked
      // icon the other items use: turn it to the text colour while we are on top
      const dark = theme() === 'dark';
      btns.forEach(b => b.querySelectorAll(':scope > span > img').forEach(img => {
        img.dataset.adbTint = img.style.filter;
        img.style.filter = dark ? 'brightness(0) invert(.93)' : 'brightness(0) invert(.11)';
      }));
    } else if (savedClasses) {
      savedClasses.forEach((c, b) => { if (b.isConnected && b !== ours) b.className = c; });
      document.querySelectorAll('img[data-adb-tint]').forEach(img => { img.style.filter = img.dataset.adbTint; delete img.dataset.adbTint; });
      ours.className = savedClasses.get(ours) || ours.className;
      savedClasses = null;
    }
  }

  const ICON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" style="display:block"><path d="M4 20V10M10 20V4M16 20V13M3 20.5H21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="19" cy="7" r="2.4" stroke="currentColor" stroke-width="2"/></svg>';

  function addNav() {
    const tags = tagsButton();
    if (!tags || document.getElementById(NAV_ID)) return;
    const b = tags.cloneNode(true);
    b.id = NAV_ID;
    b.setAttribute('aria-label', LABEL);
    b.title = LABEL;
    const spans = b.querySelectorAll(':scope > span');
    if (spans[0]) spans[0].innerHTML = ICON;
    if (spans[1]) spans[1].textContent = NAV_LABEL;
    // the copy must look like a plain item even when "tags" is the current page
    const counts = {};
    navButtons().forEach(x => { counts[x.className] = (counts[x.className] || 0) + 1; });
    b.className = Object.keys(counts).sort((x, y) => counts[y] - counts[x])[0] || b.className;
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openPage(); });
    tags.after(b);
  }

  // Any other button in the side menu (or the logo) leaves our page.
  document.addEventListener('click', (e) => {
    const b = e.target.closest(SIDEBAR + ' button');
    if (b && b.id !== NAV_ID && !/menu lateral/.test(b.getAttribute('aria-label') || '')) closePage();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById(OV_ID) && !document.querySelector('[role="dialog"]')) closePage();
  });

  new MutationObserver(() => { addNav(); place(); }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', place);
  addNav();
})();
