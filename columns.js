// app do breno: the columns of the saldos table
// 1. A tooltip on each column title ("Colapsar coluna" or "Expandir coluna") and on
//    each value, which opens the movements of that day or, in the last row, the month's. On a day, that a click ticks or unticks it.
// 2. The left edge of the clicked column stays where it is. The app resizes that
//    column in every month at once, so the months to the left drag the page along.
//    Here the scroll makes up for it before each frame is painted.
// 3. A button in the header, on the right, to collapse or expand every column.

(() => {
  const VIEW = '[data-balance-months-viewport]';
  const HEAD = 'button[aria-label^="Encolher coluna"], button[aria-label^="Expandir coluna"]';
  const HOLD = 300; // ms; the app's own animation takes 180

  const headOf = (e) => {
    const b = e.target instanceof Element && e.target.closest(HEAD);
    return b && !b.disabled && b.closest(VIEW) ? b : null;
  };

  // ---------- tooltips: the browser's own, like the app's on the "+" of a cell ----------
  // Set on hover, since the app rewrites the labels as it scrolls and toggles.
  const VALUE = ':is(button[aria-label^="Ver movimentações d"], button[aria-label^="Ver total de"])';
  const DAY = `${VIEW} button[aria-label^="Alternar check-in do dia"]`;
  function setTitle(b) {
    const label = b.getAttribute('aria-label');
    const text = b.matches(DAY) ? (b.querySelector('svg') ? 'Remover ✅ do dia' : 'Marcar dia como ✅') // the tick is an svg
      : !b.matches(HEAD) ? label : label.startsWith('Expandir') ? 'Expandir coluna' : 'Colapsar coluna';
    if (b.title !== text) b.title = text;
  }
  document.addEventListener('mouseover', (e) => {
    const b = headOf(e) || (e.target instanceof Element && e.target.closest(`${VIEW} ${VALUE}, ${DAY}`));
    if (b) setTitle(b);
  });

  // ---------- the clicked column stays put ----------
  // As far as the scroll goes: before the first month or after the last one there is
  // nothing to show, and an empty gap would be worse than a column that moves.
  const st = document.createElement('style');
  document.head.appendChild(st);

  let stop = null;
  // b: what stays in place, a column title or a whole month
  function hold(b) {
    if (stop) stop();
    const view = b.closest(VIEW);
    const x = b.getBoundingClientRect().left;
    const end = performance.now() + HOLD;
    let frame = 0;
    stop = () => {
      cancelAnimationFrame(frame);
      view.removeEventListener('wheel', stop);
      stop = null;
    };
    view.addEventListener('wheel', stop, { passive: true }); // the person is scrolling now
    const step = () => {
      if (b.isConnected) {
        const d = b.getBoundingClientRect().left - x;
        if (Math.abs(d) >= 0.5) view.scrollLeft += d;
      }
      // The app draws only the months on screen and looks again only on scroll. Narrower
      // columns bring more months in without one, and they would stay blank.
      view.dispatchEvent(new Event('scroll'));
      if (performance.now() < end) return void (frame = requestAnimationFrame(step));
      stop();
      if (b.matches(HEAD)) setTitle(b);
    };
    frame = requestAnimationFrame(step);
  }

  let all = false; // our own clicks, one per column
  document.addEventListener('click', (e) => {
    const b = headOf(e);
    if (!b || all) return;
    hold(b);
  }, true);

  // ---------- collapse or expand everything ----------
  const ALL_ID = 'adb-columns-all';
  const ICON = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const IN = ICON('M12 4v16M2 12h6M5.500 9 8.500 12l-3 3M22 12h-6M18.500 9l-3 3 3 3');
  const OUT = ICON('M12 4v16M8.500 12h-6M5.500 9l-3 3 3 3M15.500 12h6M18.500 9l3 3-3 3');
  const isOpen = (b) => b.getAttribute('aria-label').startsWith('Encolher');
  // Every month shares the same columns, so the titles of one are enough.
  function titles() {
    const first = document.querySelector(`${VIEW} :is(${HEAD}):not(:disabled)`);
    const month = first && [...first.closest(VIEW).firstElementChild.children].find((m) => m.contains(first));
    return month ? [...month.querySelectorAll(HEAD)] : [];
  }

  function toggleAll() {
    const heads = titles();
    if (!heads.length) return;
    const open = heads.filter(isOpen);
    // the first month that starts on screen stays put; with none, the one that fills it
    const view = heads[0].closest(VIEW);
    const v = view.getBoundingClientRect();
    const months = [...view.firstElementChild.children].filter((m) => m.getBoundingClientRect().right > v.left);
    const stay = months.find((m) => { const x = m.getBoundingClientRect().left; return x >= v.left && x < v.right; }) || months[0];
    if (stay) hold(stay);
    all = true;
    try {
      for (const b of open.length ? open : heads) b.click();
    } finally {
      all = false;
    }
  }

  function button() {
    const nav = document.querySelector('nav[aria-label="Navegação do período de saldos"]');
    const side = nav && nav.nextElementSibling; // the empty right side of the header
    const heads = side ? titles() : [];
    let b = document.getElementById(ALL_ID);
    if (!heads.length) return; // still loading, or another page
    if (!b || b.parentElement !== side) {
      if (b) b.remove();
      b = document.createElement('button');
      b.type = 'button';
      b.id = ALL_ID;
      b.addEventListener('click', toggleAll);
      side.appendChild(b);
    }
    const text = heads.some(isOpen) ? 'Colapsar tudo' : 'Expandir tudo';
    if (b.title === text) return;
    b.title = text;
    b.setAttribute('aria-label', text);
    b.innerHTML = text === 'Colapsar tudo' ? IN : OUT;
  }
  // the round button of a header: design-system/README.md, checked by tests/20-botoes.mjs
  st.textContent = `
    #${ALL_ID} { margin-left: auto; flex: 0 0 auto; width: 32px; height: 32px; padding: 0; display: inline-flex; align-items: center; justify-content: center;
      border: 1px solid var(--border-hairline); border-radius: 50%; background: transparent; color: var(--color-text-muted); cursor: pointer; }
    #${ALL_ID}:hover { background: var(--color-bg-subtle); color: var(--color-text-primary); }
    #${ALL_ID}:focus-visible { outline: 2px solid var(--color-border-focus); outline-offset: 2px; }
    @media (max-width: 479px) { #${ALL_ID} { display: none; } }`;
  let due = 0;
  new MutationObserver(() => {
    if (!due) due = requestAnimationFrame(() => { due = 0;
      button();
      const day = document.querySelector(`${DAY}:hover`); // just ticked or unticked
      if (day) setTitle(day);
    });
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-label'] });
  button();
})();
