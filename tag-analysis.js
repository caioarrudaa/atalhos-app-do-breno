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
  const SHADE_ID = 'adb-ta-shade';
  const PAGE = chrome.runtime.getURL('tag-analysis/page.html');
  const PAGE_ORIGIN = new URL(PAGE).origin;
  const LABEL = 'análise';        // the page's name
  const NAV_LABEL = 'análise';    // the menu item: the sidebar has no room for more

  let cache = null;       // { tags, movs, previsaoDia, account, until, pulledAt }
  let loading = null;     // the pending load, shared
  let owner = null;       // who the cache and the pending load belong to
  let read = [];          // types of the movements read so far, for the loading screen

  // ---------- data ----------
  const token = () => {
    try { return JSON.parse(localStorage.getItem('brenoschool-auth')).state.session.accessToken; } catch { return null; }
  };
  // who is signed in: the token's own user id. The token itself changes every hour, the id does not
  function who() {
    const t = token(); if (!t) return null;
    try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || t; } catch { return t; }
  }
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
    const me = who();
    const end = (new Date().getFullYear() + 1) + '-12-31';
    read = [];
    // conta holds the previsão de diário per day, already divided, the figure the app's saldos use
    const [tagList, conta] = await Promise.all([get('/tags'), get('/conta')]);
    const tags = tagList.itens.map(t => ({ id: t.id, nome: t.nome, cor: t.cor,
      // "configurações avançadas" of the tag: true is "calcular", false "ignorar"
      conta: [t.contaSaldoDia, t.contaPerformance, t.contaEconomizado, t.contaCustoVida, t.contaDiarioMedio].map(v => v !== false) }));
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
    if (who() !== me) throw new Error('a conta mudou durante a leitura');
    const now = new Date();
    // account: the page keeps groups and choices about tags apart for each one. until: the last day read
    return { tags, movs, previsaoDia: Number(conta.previsaoDiario) || 0, account: String(conta.id || me), until: end, pulledAt: String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') };
  }
  // another person signed in, in the same tab: what was read for the first one is dropped, never shown
  function data() {
    const me = who();
    if (me !== owner) { cache = null; loading = null; owner = me; }
    if (cache) return Promise.resolve(cache);
    if (!loading) {
      const p = loading = loadAll().then(d => { if (loading === p) cache = d; return d; }).finally(() => { if (loading === p) loading = null; });
    }
    return loading;
  }

  // ---------- theme ----------
  function theme() {
    const m = getComputedStyle(document.body).backgroundColor.match(/\d+/g) || [29, 31, 35];
    const [r, g, b] = m.map(Number);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 128 ? 'light' : 'dark';
  }

  // ---------- overlay ----------
  const SIDEBAR = 'aside:not([role="dialog"])'; // the movements panel is also an aside, with role=dialog
  const sidebar = () => document.querySelector(SIDEBAR);
  const frame = () => document.querySelector('#' + OV_ID + ' iframe');

  function place() {
    const ov = document.getElementById(OV_ID);
    const s = sidebar();
    const edge = (s ? Math.max(0, s.getBoundingClientRect().right) : 0) + 'px';
    if (ov && ov.style.left !== edge) ov.style.left = edge;
    const sh = document.getElementById(SHADE_ID);
    if (sh && sh.style.width !== edge) sh.style.width = edge;
  }

  function send(msg) {
    const f = frame();
    if (f && f.contentWindow) f.contentWindow.postMessage(msg, PAGE_ORIGIN);
  }

  // a window open in our page darkens only the page: this darkens the side menu too. A click closes the window
  function shade(on) {
    const old = document.getElementById(SHADE_ID);
    if (!on || !document.getElementById(OV_ID)) { if (old) old.remove(); return; }
    if (old) return;
    const sh = document.createElement('div');
    sh.id = SHADE_ID;
    sh.style.cssText = 'position:fixed;top:0;left:0;bottom:0;z-index:1000;background:rgba(0,0,0,.55);'; // same as .ov in page.css
    sh.addEventListener('click', () => send({ type: 'adb-ta-close-window' }));
    document.body.appendChild(sh);
    place();
  }

  async function feed() {
    const f = frame(), reply = msg => { if (frame() === f) send(msg); }; // closed and opened again meanwhile: the new page has its own feed
    try {
      const d = await data();
      reply({ type: 'adb-ta-data', ...d, theme: theme() });
    } catch (err) {
      reply({ type: 'adb-ta-error', message: 'não deu para carregar as movimentações (' + err.message + ').' });
    }
  }

  function openPage() {
    if (document.getElementById(OV_ID)) return;
    // the movements panel sits above everything and catches clicks: close it first
    const panelClose = document.querySelector('aside[role="dialog"] button[aria-label="Fechar movimentações"]');
    if (panelClose) panelClose.click();
    const ov = document.createElement('div');
    ov.id = OV_ID;
    ov.style.cssText = 'position:fixed;top:0;right:0;bottom:0;z-index:1000;background:' + getComputedStyle(document.body).backgroundColor + ';';
    const f = document.createElement('iframe');
    f.src = PAGE + '?theme=' + theme();
    f.title = LABEL;
    f.style.cssText = 'border:0;width:100%;height:100%;display:block;';
    ov.appendChild(f);
    document.body.appendChild(ov);
    place();
    syncNav();
  }

  function closePage() {
    const ov = document.getElementById(OV_ID);
    if (!ov) return;
    ov.remove();
    shade(false);
    syncNav();
  }

  window.addEventListener('message', (e) => {
    const f = frame();
    if (!f || e.source !== f.contentWindow || e.origin !== PAGE_ORIGIN || !e.data) return;
    if (e.data.type === 'adb-ta-window') shade(e.data.open === true);
    if (e.data.type === 'adb-ta-ready') {
      shade(false);
      if (loading && who() === owner && read.length) send({ type: 'adb-ta-progress', tipos: read }); // opened again in the middle of a load
      feed();
    }
    if (e.data.type === 'adb-ta-refresh') { cache = null; feed(); }
  });

  // ---------- side menu ----------
  const tagsButton = () => document.querySelector(SIDEBAR + ' nav button[aria-label="tags"]');
  const navButtons = () => [...document.querySelectorAll(SIDEBAR + ' nav button')];

  // The app marks the current page with a different class on its button, and changes
  // every class when the menu expands or collapses. real: the class the app gave each
  // button; ours: the one we put there. While our page is open our button gets the
  // current page's look and the others the plain one. Runs again whenever the app
  // changes a class, and writes only what is different, so it does not call itself forever.
  let marks = new Map(); // button -> { real, ours }
  function syncNav() {
    const ours = document.getElementById(NAV_ID);
    if (!ours) return;
    const on = !!document.getElementById(OV_ID), btns = navButtons().filter(b => b !== ours), next = new Map(), counts = {};
    btns.forEach(b => {
      const m = marks.get(b), real = m && b.className === m.ours ? m.real : b.className;
      next.set(b, { real, ours: real }); counts[real] = (counts[real] || 0) + 1;
    });
    const plain = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0], active = Object.keys(counts).find(c => c !== plain);
    if (!plain) return;
    const set = (el, c) => { if (el.className !== c) el.className = c; };
    next.forEach((m, b) => { m.ours = on && active ? plain : m.real; set(b, m.ours); });
    marks = next;
    set(ours, on && active ? active : plain);
    // the icon and the label have their own classes for each width of the menu
    const model = tagsButton();
    if (model) [...ours.children].forEach((c, i) => { if (model.children[i]) set(c, model.children[i].className); });
    // the app draws the current page's icon as an orange <img>, not as the masked
    // icon the other items use: turn it to the text colour while we are on top
    if (on) {
      const dark = theme() === 'dark';
      btns.forEach(b => b.querySelectorAll(':scope > span > img:not([data-adb-tint])').forEach(img => {
        img.dataset.adbTint = img.style.filter;
        img.style.filter = dark ? 'brightness(0) invert(.93)' : 'brightness(0) invert(.11)';
      }));
    } else document.querySelectorAll('img[data-adb-tint]').forEach(img => { img.style.filter = img.dataset.adbTint; delete img.dataset.adbTint; });
  }

  // the menu slides when it expands: our page follows its edge, frame by frame
  let watched = null;
  const navClass = new MutationObserver(syncNav), navSize = new ResizeObserver(place);
  function watchNav() {
    const s = sidebar();
    if (!s || s === watched) return;
    navClass.disconnect(); navSize.disconnect(); watched = s;
    navClass.observe(s, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    navSize.observe(s);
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
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openPage(); });
    tags.after(b);
    syncNav(); // the copy must look like a plain item even when "tags" is the current page
  }

  // Any other button in the side menu (or the logo) leaves our page.
  document.addEventListener('click', (e) => {
    const b = e.target.closest(SIDEBAR + ' button');
    if (b && b.id !== NAV_ID && !/menu lateral/.test(b.getAttribute('aria-label') || '')) closePage();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById(OV_ID) && !document.querySelector('[role="dialog"]')) closePage();
  });

  new MutationObserver(() => { addNav(); watchNav(); place(); }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', place);
  addNav();
  watchNav();
})();
