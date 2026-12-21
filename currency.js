// app do breno: currency symbol
// A "moeda" dropdown in configurações to show amounts with US$, € or £
// instead of "R$".
// It only swaps the symbol on screen, in this browser: no conversion, nothing
// saved in the app, the mobile app is untouched. Changing it asks for
// confirmation first. The choice is kept in chrome.storage.sync.

(() => {
  const KEY = 'adbCurrency';
  const SECTION_ID = 'adb-currency';
  const UI = 'data-adb-currency-ui'; // our own UI is never rewritten
  const OPTIONS = [
    { code: 'BRL', symbol: 'R$', label: 'real (R$)' },
    { code: 'USD', symbol: '$', label: 'dólar ($)' },
    { code: 'EUR', symbol: '€', label: 'euro (€)' },
    { code: 'GBP', symbol: '£', label: 'libra (£)' },
  ];
  const byCode = (c) => OPTIONS.find((o) => o.code === c) || OPTIONS[0];
  const swapping = () => current !== 'BRL';
  const ACCENT = 'rgb(255, 89, 23)'; // the app's orange

  let current = 'BRL';

  // ---------- storage ----------
  const sync = globalThis.chrome && chrome.storage && chrome.storage.sync;
  const store = {
    async get() {
      if (sync) return (await sync.get(KEY))[KEY];
      return localStorage.getItem(KEY);
    },
    async set(v) {
      if (sync) await sync.set({ [KEY]: v });
      else localStorage.setItem(KEY, v);
    },
  };

  // ---------- symbol swap ----------
  const RS = /R\$/g;
  const skip = (n) => {
    const p = n.parentElement;
    return !p || p.closest(`[${UI}], script, style, textarea, [contenteditable="true"]`);
  };

  function fixText(node) {
    if (!swapping() || !node.data.includes('R$') || skip(node)) return;
    node.data = node.data.replace(RS, byCode(current).symbol);
  }

  function fixTree(root) {
    if (!swapping()) return;
    if (root.nodeType === Node.TEXT_NODE) return fixText(root);
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.data.includes('R$') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    const hits = [];
    while (w.nextNode()) hits.push(w.currentNode);
    hits.forEach(fixText);
  }

  new MutationObserver((muts) => {
    if (!swapping()) return;
    for (const m of muts) {
      if (m.type === 'characterData') fixText(m.target);
      else m.addedNodes.forEach(fixTree);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });

  // ---------- settings section ----------
  const CHEVRON =
    '<svg viewBox="0 0 24 24" aria-hidden="true" width="24" height="24" fill="currentColor"><path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>';
  const COINS =
    '<svg viewBox="0 0 24 24" aria-hidden="true" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M3 12v5c0 1.7 2.7 3 6 3 1.2 0 2.3-.2 3.2-.5"/><ellipse cx="17" cy="15" rx="4" ry="2"/><path d="M13 15v3c0 1.1 1.8 2 4 2s4-.9 4-2v-3"/></svg>';

  function injectSection() {
    if (!location.pathname.startsWith('/menu/configuracoes')) return;
    if (document.getElementById(SECTION_ID)) return;
    const group = document.querySelector('[role="radiogroup"][aria-label="aparência"]');
    const model = group && group.closest('section');
    const row = group && group.querySelector('[role="radio"]');
    if (!model || !row) return;

    // Clone the app's own "aparência" section so spacing, borders and theme match.
    const sec = model.cloneNode(false);
    sec.id = SECTION_ID;
    sec.setAttribute(UI, '');
    const h = model.querySelector('h2').cloneNode(false);
    h.textContent = 'moeda';
    const rg = group.cloneNode(false);
    rg.setAttribute('aria-label', 'moeda');

    // One row like the app's, showing the current currency and a chevron. An
    // invisible native <select> covers it: the browser's own dropdown, with
    // keyboard support for free.
    const b = row.cloneNode(true);
    b.removeAttribute('role');
    b.removeAttribute('aria-checked');
    b.style.position = 'relative';
    b.querySelector('svg').outerHTML = COINS;
    b.querySelector('span span, span:not(:empty) > span').textContent = 'moeda';
    const right = b.querySelector('div > span:last-child');
    right.dataset.adbValue = '';
    Object.assign(right.style, { display: 'flex', alignItems: 'center', gap: '4px', width: 'auto', opacity: '0.7' });
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', 'moeda');
    for (const o of OPTIONS) sel.add(new Option(o.label, o.code));
    Object.assign(sel.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', opacity: '0', cursor: 'pointer' });
    sel.addEventListener('change', () => {
      const opt = byCode(sel.value);
      if (opt.code === current) return;
      confirmChange(opt, () => (sel.value = current)); // cancel puts it back
    });
    b.appendChild(sel);
    rg.appendChild(b);
    sec.append(h, rg);
    const note = document.createElement('p');
    Object.assign(note.style, { margin: '8px 4px 0', fontSize: '13px', lineHeight: '18px', opacity: '0.6' });
    note.textContent = 'só troca o símbolo nesta versão web. não converte valores.';
    sec.appendChild(note);
    model.insertAdjacentElement('afterend', sec);
    paint();
  }

  function paint() {
    const sec = document.getElementById(SECTION_ID);
    if (!sec) return;
    const sel = sec.querySelector('select');
    if (sel) sel.value = current;
    const v = sec.querySelector('[data-adb-value]');
    if (v) v.innerHTML = `<span>${byCode(current).label}</span>${CHEVRON}`;
  }

  // ---------- confirmation ----------
  function isDark() {
    const m = getComputedStyle(document.body).backgroundColor.match(/\d+/g);
    return m ? (Number(m[0]) + Number(m[1]) + Number(m[2])) / 3 < 100 : false;
  }

  function confirmChange(opt, onCancel = () => {}) {
    const dark = isDark();
    const fg = dark ? '#ededee' : '#1d1f23';
    const shade = document.createElement('div');
    shade.setAttribute(UI, '');
    shade.setAttribute('role', 'dialog');
    shade.setAttribute('aria-modal', 'true');
    shade.setAttribute('aria-label', 'mudar moeda');
    Object.assign(shade.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '2147483000',
      background: 'rgba(0,0,0,0.4)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      fontFamily: getComputedStyle(document.body).fontFamily,
    });
    const card = document.createElement('div');
    Object.assign(card.style, {
      width: '100%',
      maxWidth: '400px',
      background: dark ? '#26282c' : '#fff',
      color: fg,
      borderRadius: '16px',
      padding: '24px',
      boxSizing: 'border-box',
      boxShadow: '0 12px 32px rgba(0,0,0,0.25)',
    });
    const title = document.createElement('div');
    Object.assign(title.style, { fontSize: '22px', fontWeight: '700', marginBottom: '12px' });
    title.textContent = `mudar para ${opt.label}?`;
    const text = document.createElement('p');
    Object.assign(text.style, { margin: '0 0 24px', fontSize: '15px', lineHeight: '22px', opacity: '0.75' });
    text.textContent =
      `isso muda só o símbolo que aparece na tela para "${opt.symbol}". ` +
      'nenhum valor é convertido entre moedas: é um ajuste visual, aplicado apenas na versão web.';
    const btn = (label, primary) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      Object.assign(b.style, {
        width: '100%',
        padding: '12px',
        borderRadius: '999px',
        border: '0',
        background: primary ? ACCENT : 'none',
        color: primary ? '#fff' : fg,
        font: 'inherit',
        fontSize: '16px',
        fontWeight: '700',
        cursor: 'pointer',
        marginTop: primary ? '0' : '8px',
      });
      return b;
    };
    const yes = btn(`usar ${opt.symbol}`, true);
    const no = btn('cancelar', false);
    card.append(title, text, yes, no);
    shade.appendChild(card);

    // hover and keyboard focus, like the app's buttons
    const hover = (b, on) => {
      if (b === yes) b.style.filter = on ? 'brightness(0.9)' : '';
      else b.style.background = on ? (dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)') : 'none';
    };
    for (const b of [yes, no]) {
      b.style.transition = 'filter 0.15s, background-color 0.15s';
      b.addEventListener('mouseenter', () => hover(b, true));
      b.addEventListener('mouseleave', () => hover(b, false));
      b.addEventListener('mousedown', () => (b.style.transform = 'scale(0.98)'));
      b.addEventListener('mouseup', () => (b.style.transform = ''));
    }
    const close = () => shade.remove();
    const cancel = () => (close(), onCancel());
    no.addEventListener('click', cancel);
    shade.addEventListener('click', (e) => e.target === shade && cancel());
    shade.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') cancel();
      if (e.key === 'Tab') {
        e.preventDefault();
        (document.activeElement === yes ? no : yes).focus();
      }
    });
    yes.addEventListener('click', async () => {
      close();
      const was = current;
      current = opt.code;
      await store.set(current);
      paint();
      // From a swapped symbol: reload, so the page starts again from "R$" and
      // text typed with a real "€" (a title like "hotel 50€") is never touched.
      if (was !== 'BRL') location.reload();
      else fixTree(document.body);
    });
    document.body.appendChild(shade);
    yes.focus();
  }

  // ---------- start ----------
  new MutationObserver(injectSection).observe(document.body, { childList: true, subtree: true });

  store.get().then((v) => {
    current = byCode(v).code;
    fixTree(document.body);
    injectSection();
    paint();
  });

  // follow a change made in another tab
  if (sync) {
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area !== 'sync' || !ch[KEY]) return;
      const next = byCode(ch[KEY].newValue).code;
      if (next === current) return;
      if (current !== 'BRL') location.reload();
      else {
        current = next;
        fixTree(document.body);
        paint();
      }
    });
  }
})();
