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
  let job = null;         // the pending load, shared: { p, types (of the movements read so far), quiet (nobody is waiting on the loading screen) }
  let part = null;        // what a load that failed had already read, for "tentar de novo"
  let owner = null;       // who all of the above belongs to

  // ---------- data ----------
  const token = () => {
    try { return JSON.parse(localStorage.getItem('brenoschool-auth')).state.session.accessToken; } catch { return null; }
  };
  // who is signed in: the token's own user id. The token itself changes every hour, the id does not
  function who() {
    const t = token(); if (!t) return null;
    try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || t; } catch { return t; }
  }
  // ---------- requests ----------
  // A slow or busy server is not the end: wait and ask again, and only then stop with an error.
  const sleep = ms => new Promise(ok => setTimeout(ok, ms));
  const TIMEOUT = [15000, 20000, 30000];             // how long to wait for each try: a reply that never comes would hold the screen forever
  const WAIT = [1000, 3000, 8000];                   // between tries, for a server or network error
  const BUSY = [5000, 10000, 20000, 30000, 30000];   // for "too many requests": together, more than a limit per minute
  let hold = 0;                                      // the server asked for a break: no request leaves before this time
  // why: what makes it worth asking again ('late', 'down' or 'busy'). Without it, asking again would not help
  const fail = (message, why, after) => Object.assign(new Error(message), { why, after });
  async function ask(path, ms) {
    const t = token();
    if (!t) throw fail('sessão não encontrada: entre no app de novo');
    const c = new AbortController(), timer = setTimeout(() => c.abort(), ms);
    try {
      let r, body;
      try { r = await fetch(API + path, { headers: { Authorization: 'Bearer ' + t }, signal: c.signal }); } catch {
        if (c.signal.aborted) throw fail('o app do breno demorou demais para responder', 'late');
        throw navigator.onLine ? fail('sem resposta do app do breno: confira sua internet', 'down') : fail('você está sem internet');
      }
      if (r.status === 401) {
        if (token() === t) await sleep(1500); // the app renews its session by itself: give it a moment
        throw token() !== t ? fail('sua sessão mudou durante a leitura', 'down') : fail('sua sessão expirou: recarregue o app');
      }
      if (r.status === 429) {
        const h = r.headers.get('Retry-After'), after = h && (Number(h) * 1000 || Date.parse(h) - Date.now());
        throw fail('o app do breno recebeu pedidos demais: espere um minuto', 'busy', after > 0 ? Math.min(after, 60000) : 0);
      }
      if (!r.ok) throw fail('o app respondeu ' + r.status, r.status >= 500 || r.status === 408 ? 'down' : '');
      try { body = await r.json(); } catch { throw c.signal.aborted ? fail('o app do breno demorou demais para responder', 'late') : fail('o app do breno respondeu algo que a extensão não entende', 'down'); }
      return body;
    } finally { clearTimeout(timer); }
  }
  // ok: does the reply have what we came for?
  async function get(j, path, ok) {
    const tries = { late: 0, down: 0, busy: 0 };
    for (;;) {
      while (hold > Date.now()) await sleep(hold - Date.now());
      if (j.over) throw fail('leitura interrompida'); // another page already failed for good
      try {
        const body = await ask(path, TIMEOUT[Math.min(tries.late, 2)]);
        if (!body || !ok(body)) throw fail('o app do breno respondeu algo que a extensão não entende', 'down');
        return body;
      } catch (err) {
        const n = err.why && tries[err.why]++, wait = err.why === 'late' ? (n < TIMEOUT.length - 1 ? 1 : 0) : err.why === 'busy' ? err.after || BUSY[n] : err.why && WAIT[n];
        if (!wait || (err.why === 'busy' && n >= BUSY.length)) throw err;
        if (err.why === 'busy') hold = Math.max(hold, Date.now() + wait);
        if (!j.quiet && job === j && wait !== WAIT[0]) send({ type: 'adb-ta-wait', why: err.why });
        await sleep(wait);
      }
    }
  }

  // ---------- reading ----------
  // Every movement up to the end of next year. Infinite recurrences only go as
  // far as the range asked for, so the range is what bounds them.
  // The API does not say how many there are, so nothing is taken for granted: it moves on by what
  // really came, and only an empty page is the end. x keeps what was read, so a retry goes on from there.
  async function readAll(j, x) {
    const me = who(), list = p => Array.isArray(p.itens);
    x ||= { me, end: (new Date().getFullYear() + 1) + '-12-31', pages: new Map(), seen: new Set(), pos: 0, step: 100, probe: false };
    j.types = [...x.pages.values()].flatMap(p => p.movs.map(m => m.tipo));
    if (j.types.length) show(j, j.types);
    const page = async off => {
      const p = await get(j, `/movimentacoes?dataInicio=2015-01-01&dataFim=${x.end}&limit=100&offset=${off}`, list);
      if (x.pages.has(off)) return;
      // a movement created while we read pushes the others one place down, and one of them comes twice
      const movs = p.itens.filter(m => m.id === undefined || (!x.seen.has(m.id) && x.seen.add(m.id)));
      x.pages.set(off, { n: p.itens.length, movs });
      const tipos = movs.map(m => m.tipo); j.types.push(...tipos); show(j, tipos);
    };
    try {
      // conta holds the previsão de diário per day, already divided, the figure the app's saldos use
      if (!x.tags) [x.tags, x.conta] = await Promise.all([get(j, '/tags', list), get(j, '/conta', () => true)]);
      for (let end = false; !end;) {
        const offs = (x.probe ? [0] : [0, 1, 2, 3, 4]).map(i => x.pos + i * x.step).filter(o => !x.pages.has(o));
        await Promise.all(offs.map(page));
        if (offs.some(o => { const p = x.pages.get(o); return p.n >= 100 && !p.movs.length; })) throw fail('o app do breno repetiu a mesma página');
        for (let p; (p = x.pages.get(x.pos)) && !end;) {
          const short = p.n < x.step; end = !p.n; x.pos += p.n;
          if (x.probe && p.n) { x.probe = false; continue; }
          // fewer than asked for: the last page, or a server that gives less at a time. Ask what comes right after it
          if (short && !end) { x.probe = true; x.step = p.n; break; }
        }
      }
      if (who() !== me) { x = null; throw fail('a conta mudou durante a leitura'); }
    } catch (err) { j.over = true; if (job === j && x) part = Object.assign(x, { at: Date.now() }); throw err; }
    const tags = x.tags.itens.map(t => ({ id: t.id, nome: t.nome, cor: t.cor,
      // "configurações avançadas" of the tag: true is "calcular", false "ignorar"
      conta: [t.contaSaldoDia, t.contaPerformance, t.contaEconomizado, t.contaCustoVida, t.contaDiarioMedio].map(v => v !== false) }));
    // a tag that movements have and the list does not would turn them into "sem tag": it is made from the movement itself
    const known = new Set(tags.map(t => t.id)), listed = tags.length, movs = [];
    for (const off of [...x.pages.keys()].sort((p, q) => p - q)) for (const m of x.pages.get(off).movs) {
      for (const t of m.tags || []) if (!known.has(t.id)) { known.add(t.id); tags.push({ id: t.id, nome: t.nome || 'tag sem nome', cor: t.cor, conta: [true, true, true, true, true] }); }
      movs.push({ data: String(m.data).slice(0, 10), tipo: m.tipo, descricao: m.descricao, valor: Number(m.valor) || 0, tags: (m.tags || []).map(t => t.id) });
    }
    const now = new Date();
    // account: the page keeps groups and choices about tags apart for each one. until: the last day read. unlisted: tags made above
    return { tags, movs, unlisted: tags.length - listed, previsaoDia: Number(x.conta.previsaoDiario) || 0, account: String(x.conta.id || me), until: x.end, pulledAt: String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') };
  }
  const show = (j, tipos) => { if (tipos.length && !j.quiet && job === j) send({ type: 'adb-ta-progress', tipos }); };
  // another person signed in, in the same tab: what was read for the first one is dropped, never shown
  function sameOwner() { const me = who(); if (me !== owner) { cache = job = part = null; owner = me; } }
  // quiet: no loading screen follows it. resume: go on from what the failed load had read
  function load({ quiet = false, resume = false } = {}) {
    sameOwner();
    if (job) { if (job.quiet && !quiet) { job.quiet = false; show(job, job.types); } return job.p; }
    const j = job = { quiet, types: [] }, x = resume && part && Date.now() - part.at < 300000 ? part : null; part = null;
    return j.p = readAll(j, x).then(d => { if (job === j) cache = d; return d; }).finally(() => { if (job === j) job = null; });
  }
  // the same data, whatever the order the API gave it in
  const same = (a, b) => { const key = d => JSON.stringify([d.tags, d.previsaoDia, d.account, d.movs.map(m => JSON.stringify(m)).sort()]); return key(a) === key(b); };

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

  // how: see load(). The answer goes only to the page that asked: closed and opened again meanwhile, the new one has its own
  async function feed(how) {
    const f = frame(), reply = msg => { if (frame() === f) send(msg); };
    try {
      reply({ type: 'adb-ta-data', ...await load(how), theme: theme() });
    } catch (err) {
      reply({ type: 'adb-ta-error', message: err.message });
    }
  }
  // Opened again: the page starts with what is in memory, at once, and this reads everything again behind it.
  // The app was in use meanwhile, so there may be something new
  async function check() {
    const f = frame(), old = cache, reply = msg => { if (frame() === f) send(msg); };
    reply({ type: 'adb-ta-check', state: 'start' });
    try {
      if (job) await job.p.catch(() => {}); // left by the last visit: it may have read before the change
      const d = await load({ quiet: true });
      reply({ type: 'adb-ta-check', state: same(old, d) ? 'same' : 'new', pulledAt: d.pulledAt });
    } catch (err) {
      reply({ type: 'adb-ta-check', state: 'fail', message: err.message });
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
      shade(false); sameOwner();
      const old = cache, busy = job;
      if (old) { send({ type: 'adb-ta-data', ...old, theme: theme() }); if (!e.data.again) check(); } // again: the page only redrew itself
      else if (busy) { show(busy, busy.types); feed().then(() => { if (cache && f === frame()) check(); }); } // opened again in the middle of a load
      else feed();
    }
    if (e.data.type === 'adb-ta-refresh') feed({ resume: true });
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
  // Esc never leaves our page, which is a page like the app's own. With the focus still on the side menu,
  // it only closes a window open in our page, as it does with the focus inside
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById(SHADE_ID) && !document.querySelector('[role="dialog"]')) send({ type: 'adb-ta-close-window' });
  });

  new MutationObserver(() => { addNav(); watchNav(); place(); }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', place);
  addNav();
  watchNav();
})();
