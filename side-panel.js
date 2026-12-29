// app do breno: movements side panel
// Five changes to the panel that opens from a column ("Movimentações de …"):
// 1. A drag handle on its left edge widens it from the app's width up to
//    double. The width is remembered in localStorage.
// 2. Tag chips are left-aligned, so a long name ends in "…" instead of being
//    cut on both sides, and show the full name on hover.
// 3. A search field under the type filter narrows the list by title, tag or
//    amount. The text stays while moving between days or months, and an empty
//    state says when nothing matches. It only hides cards: it changes no data.
// 4. After a form over the panel closes (edit, add), the list goes back to
//    where it was scrolled: the app reloads the cards and lands on the top.
// 5. A card opens the movement's own page, and coming back from it the app
//    leaves the panel closed: it is reopened on the same day, type and place.

(() => {
  const WIDTH_KEY = 'adbPanelWidth';
  const SEARCH_ID = 'adb-panel-search';
  const EMPTY_ID = 'adb-panel-empty';
  const HANDLE_ID = 'adb-panel-handle';
  const STYLE_ID = 'adb-panel-style';

  let query = '';
  let baseWidth = 0; // the app's own width, measured the first time

  const getPanel = () => document.querySelector('aside[role="dialog"][aria-label^="Movimentações"]');
  const getFilterRow = (a) => {
    const f = a.querySelector('button[aria-label="Filtrar movimentações por tipo"]');
    return f && f.parentElement;
  };
  const getCards = (a) => [...a.querySelectorAll('article[role="button"][aria-label^="Ver detalhes de"]')];
  const norm = (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  // ---------- 2. tag chips: CSS only ----------
  // Chips are the spans inside a card that the app already caps at a max-width.
  // As flex boxes with centred text, text-overflow never applies, so the text
  // was clipped on both sides. As blocks, the ellipsis works.
  function addStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = `
      span[data-adb-chip] {
        display: block !important;
        text-align: left !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        min-width: 0;
        max-width: 100% !important; /* only truncate when the row runs out */
      }
      #${SEARCH_ID}::placeholder { color: inherit; opacity: 0.6; }
    `;
    document.head.appendChild(s);
  }

  // The add/edit form shows the same chips under "tags", with the same clipping.
  function markFormChips() {
    const f = document.querySelector('form[role="dialog"]');
    if (!f) return;
    for (const sp of f.querySelectorAll('button span:not([data-adb-chip])')) {
      if (sp.children.length) continue;
      const cs = getComputedStyle(sp);
      if (cs.maxWidth === 'none' || cs.overflow !== 'hidden' || cs.textOverflow !== 'ellipsis') continue;
      sp.dataset.adbChip = '';
      sp.title = sp.textContent.trim();
    }
  }

  function markChips(a) {
    for (const card of getCards(a)) {
      const [main, price] = card.children;
      if (main && price && !card.dataset.adbCols) {
        card.dataset.adbCols = '';
        Object.assign(main.style, { flex: '1 1 auto', minWidth: '0' });
        Object.assign(price.style, { flex: '0 0 auto', marginLeft: '16px' });
      }
      for (const sp of card.querySelectorAll('span:not([data-adb-chip])')) {
        if (sp.children.length) continue;
        const cs = getComputedStyle(sp);
        if (cs.maxWidth === 'none' || cs.overflow !== 'hidden') continue;
        // the amount span is also overflow hidden, but has no max-width
        sp.dataset.adbChip = '';
        sp.title = sp.textContent.trim();
      }
    }
  }

  // ---------- 1. resizable width ----------
  function savedWidth() {
    const v = parseInt(localStorage.getItem(WIDTH_KEY), 10);
    return Number.isFinite(v) ? v : 0;
  }

  function applyWidth(a, w) {
    const max = Math.min(baseWidth * 2, innerWidth - 160);
    const clamped = Math.max(baseWidth, Math.min(w, max));
    a.style.width = clamped + 'px';
    a.style.maxWidth = 'none';
    placeHandle(a);
    return clamped;
  }

  // The handle lives on the body, so it takes the panel's own layer: above the
  // panel, below anything the app opens over it (the add and edit forms).
  function panelLayer(a) {
    for (let n = a; n && n !== document.body; n = n.parentElement) {
      const z = getComputedStyle(n).zIndex;
      if (z !== 'auto') return z;
    }
    return '45'; // the app's panel layer today
  }

  function placeHandle(a) {
    const h = document.getElementById(HANDLE_ID);
    if (!h) return;
    const r = a.getBoundingClientRect();
    Object.assign(h.style, { left: r.left - 6 + 'px', top: r.top + 'px', height: r.height + 'px', zIndex: panelLayer(a) });
  }
  addEventListener('resize', () => getPanel() && placeHandle(getPanel()));

  function addHandle(a) {
    if (document.getElementById(HANDLE_ID)) {
      placeHandle(a);
      return;
    }
    if (!baseWidth) baseWidth = Math.round(a.getBoundingClientRect().width) || 384;
    if (getComputedStyle(a).position === 'static') a.style.position = 'relative';
    const w = savedWidth();
    if (w) applyWidth(a, w);

    const h = document.createElement('div');
    h.id = HANDLE_ID;
    h.setAttribute('aria-label', 'Arrastar para mudar a largura');
    h.title = 'arraste para alargar · duplo clique volta ao normal';
    Object.assign(h.style, {
      position: 'fixed',
      width: '12px',
      cursor: 'ew-resize',
    });
    const line = document.createElement('div');
    Object.assign(line.style, {
      position: 'absolute',
      left: '5px',
      top: '0',
      bottom: '0',
      width: '2px',
      background: 'transparent',
      transition: 'background-color 0.15s',
    });
    // a small always-visible grip, centred on the edge, says "drag me"
    const grip = document.createElement('div');
    Object.assign(grip.style, {
      position: 'absolute',
      left: '3px', // centred on the panel's edge
      top: '50%',
      width: '6px',
      height: '40px',
      marginTop: '-20px',
      borderRadius: '3px',
      background: 'rgba(128,128,128,0.45)',
      transition: 'background-color 0.15s',
    });
    h.append(line, grip);
    const hot = (on) => {
      line.style.background = on ? 'rgba(128,128,128,0.35)' : 'transparent';
      grip.style.background = on ? 'rgba(128,128,128,0.8)' : 'rgba(128,128,128,0.45)';
    };
    h.addEventListener('mouseenter', () => hot(true));
    h.addEventListener('mouseleave', () => hot(false));

    h.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      h.setPointerCapture(e.pointerId);
      const startX = e.clientX;
      const startW = a.getBoundingClientRect().width;
      const prevTransition = a.style.transition;
      a.style.transition = 'none';
      document.body.style.userSelect = 'none';
      hot(true);
      const move = (ev) => applyWidth(a, startW + (startX - ev.clientX));
      const up = () => {
        h.removeEventListener('pointermove', move);
        h.removeEventListener('pointerup', up);
        h.removeEventListener('pointercancel', up);
        a.style.transition = prevTransition;
        document.body.style.userSelect = '';
        hot(false);
        localStorage.setItem(WIDTH_KEY, String(Math.round(a.getBoundingClientRect().width)));
      };
      h.addEventListener('pointermove', move);
      h.addEventListener('pointerup', up);
      h.addEventListener('pointercancel', up);
    });
    h.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      applyWidth(a, baseWidth);
      localStorage.removeItem(WIDTH_KEY);
    });
    document.body.appendChild(h);
    placeHandle(a);
    // follow the app's opening animation
    for (const t of [100, 250, 500]) setTimeout(() => getPanel() && placeHandle(getPanel()), t);
  }

  // ---------- 3. search ----------
  const SEARCH_ICON =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>';
  const CLEAR_ICON =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function addSearch(a) {
    const row = getFilterRow(a);
    if (!row) return null;
    let box = a.querySelector('#' + SEARCH_ID);
    if (box) return box;

    const filterBtn = row.firstElementChild;
    const fcs = getComputedStyle(filterBtn);
    const rcs = getComputedStyle(row);

    const wrap = document.createElement('div');
    wrap.dataset.adbSearchWrap = '';
    Object.assign(wrap.style, {
      padding: `0 ${rcs.paddingRight} ${rcs.paddingBottom} ${rcs.paddingLeft}`,
      borderBottom: rcs.borderBottom,
    });
    // the filter row keeps its top padding; the line under it moves below search
    row.style.paddingBottom = '12px';
    row.style.borderBottom = '0';

    const field = document.createElement('label');
    Object.assign(field.style, {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      height: '44px',
      padding: '0 16px',
      border: fcs.border, // follows the app's light or dark theme
      borderRadius: fcs.borderRadius,
      color: fcs.color,
      opacity: '0.85',
      boxSizing: 'border-box',
      cursor: 'text',
    });
    field.innerHTML = SEARCH_ICON;

    box = document.createElement('input');
    box.id = SEARCH_ID;
    box.type = 'text'; // 'search' adds the browser's own clear cross
    box.placeholder = 'buscar movimentações';
    box.setAttribute('aria-label', 'Buscar movimentações');
    box.autocomplete = 'off';
    box.value = query;
    Object.assign(box.style, {
      flex: '1 1 auto',
      minWidth: '0',
      border: '0',
      outline: 'none',
      background: 'transparent',
      fontFamily: fcs.fontFamily, // same as the app's "filtrar tags"
      fontSize: '16px',
      fontWeight: '400',
      lineHeight: '24px',
      color: fcs.color,
      padding: '0',
      appearance: 'none',
    });

    const clear = document.createElement('button');
    clear.type = 'button';
    clear.innerHTML = CLEAR_ICON;
    clear.setAttribute('aria-label', 'Limpar busca');
    Object.assign(clear.style, {
      display: query ? 'inline-flex' : 'none',
      background: 'none',
      border: '0',
      padding: '0',
      cursor: 'pointer',
      color: 'inherit',
    });

    const update = () => {
      query = box.value;
      clear.style.display = query ? 'inline-flex' : 'none';
      filter(a);
    };
    box.addEventListener('input', update);
    box.addEventListener('keydown', (e) => {
      e.stopPropagation(); // keep the app's own shortcuts out of the field
      if (e.key === 'Escape') {
        e.preventDefault();
        escapePanel();
      }
    });
    clear.addEventListener('click', (e) => {
      e.preventDefault();
      box.value = '';
      update();
      box.focus();
    });

    field.append(box, clear);
    wrap.appendChild(field);
    row.insertAdjacentElement('afterend', wrap);
    setTimeout(() => box.focus({ preventScroll: true }), 50); // type straight away
    const close = a.querySelector('button[aria-label="Fechar movimentações"]');
    if (close) close.title = 'fechar (Esc)';
    return box;
  }

  function emptyState(a, list, show) {
    let n = a.querySelector('#' + EMPTY_ID);
    if (!show) {
      if (n) n.remove();
      return;
    }
    if (!n) {
      n = document.createElement('div');
      n.id = EMPTY_ID;
      Object.assign(n.style, {
        padding: '48px 24px',
        textAlign: 'center',
        color: 'inherit',
        fontSize: '16px',
        lineHeight: '24px',
      });
      Object.assign(n.style, { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px', paddingTop: '96px' });
      const plus = document.createElement('button');
      plus.type = 'button';
      plus.setAttribute('aria-label', 'Adicionar movimentação');
      plus.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
      Object.assign(plus.style, {
        width: '72px', height: '72px', borderRadius: '50%', border: '2px solid rgba(128,128,128,0.35)',
        background: 'transparent', color: 'inherit', display: 'flex', alignItems: 'center',
        justifyContent: 'center', cursor: 'pointer', opacity: '1',
      });
      // the panel's own + opens "adicionar" in the panel's category
      plus.addEventListener('click', (e) => {
        e.preventDefault();
        const add = a.querySelector('header button[aria-label^="Adicionar movimentação em"]');
        if (!add) return;
        prefillTitle(query.trim());
        add.click();
      });
      const msg = document.createElement('p');
      Object.assign(msg.style, { margin: '0', maxWidth: '288px', opacity: '0.6' });
      n.append(plus, msg);
      list.prepend(n);
    }
    const msg = n.querySelector('p');
    const text = `nada encontrado para "${query.trim()}" neste período. toque no + para adicionar.`;
    if (msg.textContent !== text) msg.textContent = text;
  }

  function filter(a) {
    const cards = getCards(a);
    const list = cards[0] ? cards[0].parentElement : null;
    const q = norm(query.trim());
    let shown = 0;
    for (const c of cards) {
      const hay = norm((c.getAttribute('aria-label') || '') + ' ' + c.textContent);
      const ok = !q || hay.includes(q);
      const want = ok ? '' : 'none';
      if (c.style.display !== want) c.style.display = want;
      if (ok) shown++;
    }
    // with no cards at all the app shows its own empty state
    if (list) emptyState(a, list, !!q && cards.length > 0 && shown === 0);
    else emptyState(a, null, false);
  }

  function closePanel() {
    const a = getPanel();
    const x = a && a.querySelector('button[aria-label="Fechar movimentações"]');
    if (x) x.click();
  }

  // Esc closes one layer: the "mostrar" filter if it is open (toggling its
  // button closes it without applying), else the panel.
  function escapePanel() {
    const a = getPanel();
    const filter = a && a.querySelector('button[aria-label="Filtrar movimentações por tipo"][aria-expanded="true"]');
    if (filter) filter.click();
    else closePanel();
  }

  // Esc anywhere, unless a form or picker is open on top. Capture phase: the
  // app's own "mostrar" list also closes on Esc, and if it ran first the same
  // key would then find it closed and shut the panel too. Deciding first and
  // stopping the key keeps it to one layer per press. defaultPrevented: the
  // same Esc already closed a form (save-and-add.js).
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || !getPanel()) return;
      if (document.querySelector('form[role="dialog"], [role="dialog"][aria-label="Selecionar tags"]')) return;
      e.preventDefault();
      e.stopPropagation();
      escapePanel();
    },
    true
  );

  // Once the add form opens, put the search text in its title field.
  async function prefillTitle(text) {
    if (!text) return;
    const end = Date.now() + 3000;
    while (Date.now() < end) {
      await new Promise((r) => setTimeout(r, 80));
      const f = document.querySelector('form[role="dialog"]');
      const input =
        f &&
        [...f.querySelectorAll('input:not([type="hidden"])')].find(
          (i) => i.id !== 'balance-movement-amount' && (i.type === 'text' || i.type === '') && i.offsetParent
        );
      if (!input) continue;
      // React tracks the value itself: set it through the native setter
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      set.call(input, text);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
  }

  // ---------- 4. keep the place in the list ----------
  let held = null; // { top, open: a form is over the panel, until }
  let timer = 0;
  const getScroller = (a) => [...a.querySelectorAll('div, ul, section')].find((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY));

  function release() {
    held = null;
    clearInterval(timer);
    timer = 0;
  }

  function restore() {
    const a = getPanel();
    if (!held || held.open) return;
    if (!a || Date.now() > held.until) return release();
    const sc = getScroller(a);
    // while the cards are still loading the list is too short, and this does nothing yet
    if (sc && Math.abs(sc.scrollTop - held.top) > 1) sc.scrollTop = held.top;
  }

  function keepPlace(a) {
    if (document.querySelector('form[role="dialog"]')) {
      const sc = !held && getScroller(a);
      if (sc) held = { top: sc.scrollTop };
      if (held) held.open = true;
    } else if (held && held.open) {
      held.open = false;
      held.until = Date.now() + 6000;
      if (!timer) timer = setInterval(restore, 100);
    }
    restore();
  }

  // the moment the person moves on their own, the list is theirs again
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
    window.addEventListener(type, () => held && !held.open && release(), { capture: true, passive: true });
  }

  // ---------- 5. reopen after the details page ----------
  // a day's cell, or a month's total at the foot of a column
  const CELL = 'button[aria-label^="Ver movimentações de"], button[aria-label^="Ver total de"]';
  const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  let origin = ''; // label of the table cell that opened the panel
  let back = null; // { cell, top, query, seen: on the details page, clicked }

  // The button for what the panel shows now: its arrows may have moved it.
  // "em dez/2026" is a month's total. "em 22/dez" is a day, with no year: the
  // one nearest to the year of the button that opened the panel.
  function cellLabel(a) {
    const p = a.getAttribute('aria-label').match(/^Movimentações de (.+) em (\d+|[a-zç]{3})\/(\d{4}|[a-zç]{3})$/i);
    if (!p) return '';
    const monthOf = (t) => MONTHS.findIndex((m) => m.startsWith(t.toLowerCase()));
    if (/^\d{4}$/.test(p[3])) {
      const m = monthOf(p[2]);
      return m < 0 ? '' : `Ver total de ${p[1]} de ${MONTHS[m]} de ${p[3]}`;
    }
    const month = monthOf(p[3]);
    const o = origin.match(/ de (\S+) de (\d{4})$/);
    if (month < 0 || !o) return '';
    const from = MONTHS.indexOf(o[1]);
    const year = Number(o[2]) + (month - from > 6 ? -1 : from - month > 6 ? 1 : 0);
    return `Ver movimentações de ${p[1]} do dia ${Number(p[2])} de ${MONTHS[month]} de ${year}`;
  }

  window.addEventListener(
    'click',
    (e) => {
      const cell = e.target.closest(CELL);
      if (cell) {
        origin = cell.getAttribute('aria-label');
        back = null;
        return;
      }
      const a = getPanel();
      const card = e.target.closest('article[role="button"][aria-label^="Ver detalhes de"]');
      // the card's own menu is a button: that one edits without leaving
      if (!a || !card || !a.contains(card) || e.target.closest('button')) return;
      const sc = getScroller(a);
      const label = cellLabel(a);
      back = label ? { cell: label, top: sc ? sc.scrollTop : 0, query } : null;
    },
    true
  );

  function comeBack(a) {
    if (!back) return;
    if (location.pathname.includes('/movimentacoes/')) return void (back.seen = true);
    if (location.pathname !== '/saldos') return void (back = null); // went somewhere else
    if (!back.seen) return;
    if (!a) {
      const cell = !back.clicked && document.querySelector(`button[aria-label="${back.cell}"]`);
      if (!cell) return;
      const keep = back;
      cell.click(); // the listener above forgets "back" on any cell click
      back = Object.assign(keep, { clicked: true });
      return;
    }
    query = back.query;
    held = { top: back.top, open: false, until: Date.now() + 6000 };
    if (!timer) timer = setInterval(restore, 100);
    back = null;
  }

  // ---------- wiring ----------
  let scheduled = false;
  function run() {
    scheduled = false;
    addStyle();
    markFormChips();
    const a = getPanel();
    comeBack(a);
    if (!a) {
      query = ''; // closing the panel clears the search
      release();
      const h = document.getElementById(HANDLE_ID);
      if (h) h.remove();
      return;
    }
    addStyle();
    addHandle(a);
    addSearch(a);
    markChips(a);
    filter(a);
    keepPlace(a);
  }
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(run);
  };

  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  run();
})();
