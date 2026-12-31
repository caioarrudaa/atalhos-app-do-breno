// app do breno: tag bundles
// A "combinações" section at the top of the tags picker. One click selects
// exactly that set of tags (clearing any others) and saves. Searching also
// filters the bundles. The simulation's tags window (simulations.js) is named
// like the app's, so it gets the same section. The pencil opens an editor inside the same modal to
// add and delete bundles, using existing tags only. Bundles are kept in
// chrome.storage.sync, so they follow the Chrome profile. A new install starts
// with no bundles: every user's tags are their own.
//
// Each bundle is a list of { id, name }. The id is the app's own tag id, which
// tag-ids.js copies onto each row as data-adb-id, so renaming a tag in the app
// keeps its bundles working; the name is only the last one seen, kept for
// display and as a fallback. Bundles saved as plain names (1.12 and earlier)
// gain ids the first time their tags are seen.

(() => {
  const KEY = 'adbBundles';
  const SECTION_ID = 'adb-tag-bundles';
  const EDITOR_ID = 'adb-bundle-editor';
  const CHECK_ON = 'rgb(255, 89, 23)'; // the app's ticked checkbox
  const RED = 'rgb(230, 45, 45)'; // the app's apagar red
  const RED_BORDER = 'var(--color-border-error, #eda79c)';
  const LINE = '1px solid var(--border-hairline, rgba(0, 0, 0, 0.15))';
  const GREY = 'var(--color-text-muted, #6c7179)';
  const INK = 'var(--color-text-primary, #1d1f23)'; // the app's variables, so both themes follow
  const SURFACE = 'var(--color-bg-surface, #fff)';

  let bundles = [];
  const toEntry = (t) => (typeof t === 'string' ? { id: null, name: t } : { id: t.id || null, name: t.name });
  const normalize = (v) => (Array.isArray(v) ? v.filter(Array.isArray).map((b) => b.map(toEntry)) : []);

  // ---------- storage ----------
  const sync = globalThis.chrome && chrome.storage && chrome.storage.sync;
  const store = {
    async get() {
      if (sync) return (await sync.get(KEY))[KEY];
      try {
        return JSON.parse(localStorage.getItem(KEY));
      } catch {
        return null;
      }
    },
    async set(v) {
      if (sync) await sync.set({ [KEY]: v });
      else localStorage.setItem(KEY, JSON.stringify(v));
    },
  };

  // ---------- helpers ----------
  // Compare names without emoji, spacing, accents or case.
  const norm = (t) =>
    t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}&]+/gu, '').toLowerCase();

  const getPicker = () => document.querySelector('[role="dialog"][aria-label="Selecionar tags"]');
  // A row reads "Selecionar tag X" until it is ticked, then "Remover tag X".
  const ROW = 'button[aria-label^="Selecionar tag"], button[aria-label^="Remover tag"]';
  const getRows = (p) => [...p.querySelectorAll(ROW)];
  const rowName = (r) => r.getAttribute('aria-label').replace(/^(Selecionar|Remover) tag\s*/, '');
  const getSearch = (p) => p.querySelector('input:not([data-adb])');
  const getSave = (p) => [...p.querySelectorAll('button')].find((b) => b.textContent.trim() === 'salvar');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const stop = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  function el(tag, style, props) {
    const n = document.createElement(tag);
    if (style) Object.assign(n.style, style);
    if (props) Object.assign(n, props);
    return n;
  }

  const PENCIL =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const BACK =
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>';
  const TRASH =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>';
  const CLOSE =
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  // ---------- instant tooltip (the native title takes too long) ----------
  let tip = null;
  function hideTip() {
    if (tip) tip.remove();
    tip = null;
  }
  function showTip(target, text) {
    hideTip();
    tip = el('div', {
      position: 'fixed',
      zIndex: '2147483647',
      background: '#1d1f23',
      color: '#fff',
      fontFamily: getComputedStyle(document.body).fontFamily,
      fontSize: '12px',
      fontWeight: '600',
      lineHeight: '1.35',
      padding: '6px 8px',
      borderRadius: '6px',
      maxWidth: '280px',
      pointerEvents: 'none',
      boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
    });
    tip.textContent = text;
    document.body.appendChild(tip);
    const r = target.getBoundingClientRect();
    const t = tip.getBoundingClientRect();
    const left = Math.max(8, Math.min(r.left + r.width / 2 - t.width / 2, innerWidth - t.width - 8));
    let top = r.top - t.height - 6;
    if (top < 8) top = r.bottom + 6;
    Object.assign(tip.style, { left: left + 'px', top: top + 'px' });
  }
  function tooltip(node, textFn) {
    node.addEventListener('mouseenter', () => {
      const t = typeof textFn === 'function' ? textFn() : textFn;
      if (t) showTip(node, t);
    });
    node.addEventListener('mouseleave', hideTip);
  }
  document.addEventListener('pointerdown', hideTip, true);

  function iconButton(svg, label) {
    const b = el(
      'button',
      {
        background: 'none',
        border: '0',
        padding: '2px',
        margin: '0',
        cursor: 'pointer',
        color: 'inherit',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flex: '0 0 auto',
      },
      { type: 'button', innerHTML: svg }
    );
    b.setAttribute('aria-label', label);
    tooltip(b, label);
    return b;
  }

  // ---------- tag parts, learned from the app's own rows ----------
  // Per tag: name, colour icon and label, cached so filtering (which
  // unmounts rows) never loses them.
  const parts = new Map();
  let allTags = []; // norms in the app's order, from an unfiltered list
  const idByNorm = new Map(); // tag norm -> the app's tag id
  const normById = new Map(); // tag id -> its current norm
  const checkTpl = { on: null, off: null };
  let checkSize = null; // the tag checkbox, so "+" matches its size
  let rowPad = { l: '16px', r: '16px' };

  let learnedFrom = null;
  function learn(picker, rows) {
    if (learnedFrom !== picker) {
      // the app's picker and the simulation's have different boxes
      learnedFrom = picker;
      checkTpl.on = checkTpl.off = checkSize = null;
    }
    for (const r of rows) {
      const [icon, label, check] = [...r.children];
      if (icon && label) parts.set(norm(rowName(r)), { name: rowName(r), icon, label });
      if (r.dataset.adbId) {
        idByNorm.set(norm(rowName(r)), r.dataset.adbId);
        normById.set(r.dataset.adbId, norm(rowName(r)));
      }
      if (check) {
        // the simulation's own box only looks ticked inside its row: square() paints it
        if (r.getAttribute('aria-pressed') === 'true' && !check.matches('.adb-s-box')) checkTpl.on = check.cloneNode(true);
        else checkTpl.off = check.cloneNode(true);
      }
      if (check && !checkSize) {
        const box = check.getBoundingClientRect();
        if (box.width) checkSize = { w: box.width, h: box.height };
      }
    }
    if (rows.length) {
      const cs = getComputedStyle(rows[0]);
      rowPad = { l: cs.paddingLeft, r: cs.paddingRight };
    }
    const search = getSearch(picker);
    if (rows.length && (!search || !search.value.trim())) {
      const next = rows.map((r) => norm(rowName(r)));
      if (next.join('|') !== allTags.join('|')) {
        allTags = next;
        if (onTagsChanged) onTagsChanged();
      }
    }
    return heal();
  }
  let onTagsChanged = null; // set while the editor is open

  // ---------- bundle entries ----------
  // The tag an entry points to now, as a norm, or null if it no longer exists.
  function resolve(e) {
    const n = e.id && normById.has(e.id) ? normById.get(e.id) : norm(e.name);
    return allTags.includes(n) ? n : null;
  }
  const entryKey = (e) => resolve(e) || norm(e.name);
  const sameSet = (a, b) => a.length === b.length && a.every((x) => b.some((y) => entryKey(y) === entryKey(x)));
  const displayName = (e) => {
    const n = resolve(e);
    return n && parts.has(n) ? parts.get(n).name : e.name;
  };

  // Give entries their tag id, and their tag's current name after a rename.
  // Returns true when anything changed (and was saved).
  function heal() {
    if (!allTags.length) return false;
    let changed = false;
    for (const b of bundles) {
      for (const e of b) {
        const n = resolve(e);
        if (!n) continue;
        const id = idByNorm.get(n) || e.id;
        const name = parts.has(n) ? parts.get(n).name : e.name;
        if (id !== e.id || name !== e.name) {
          Object.assign(e, { id, name });
          changed = true;
        }
      }
    }
    if (changed) store.set(bundles);
    return changed;
  }

  // Icons + names on one line, ending in "..." when too long. When cut, hover
  // shows every tag in full. A tag that no longer exists is struck through.
  function namesLine(entries, wrap = false) {
    const line = el('span', {
      flex: '1 1 auto',
      minWidth: '0',
      overflow: 'hidden',
      whiteSpace: wrap ? 'normal' : 'nowrap',
      textOverflow: wrap ? 'clip' : 'ellipsis',
      lineHeight: wrap ? '1.9' : '',
      display: 'block',
      textAlign: 'left',
    });
    entries.forEach((e, i) => {
      const n = resolve(e);
      const p = n && parts.get(n);
      if (i > 0) {
        const plus = el('span', { display: 'inline', margin: '0 8px' }, { textContent: '+' });
        if (p) plus.className = p.label.className;
        line.appendChild(plus);
      }
      if (p) {
        const icon = p.icon.cloneNode(true);
        Object.assign(icon.style, { display: 'inline-block', verticalAlign: 'middle', marginRight: '8px' });
        const label = p.label.cloneNode(true);
        Object.assign(label.style, { display: 'inline', verticalAlign: 'middle' });
        line.append(icon, label);
      } else {
        line.appendChild(
          el('span', { textDecoration: 'line-through', color: GREY }, { textContent: e.name, title: 'tag não encontrada' })
        );
      }
    });
    const broken = entries.some((e) => !resolve(e));
    if (!wrap)
      tooltip(line, () =>
        broken
          ? 'tag não encontrada: apague esta combinação e crie de novo'
          : line.scrollWidth > line.clientWidth + 1
          ? entries.map(displayName).join('  +  ')
          : null
      );
    return line;
  }

  function header(text) {
    const h = el('div', {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '8px',
      padding: `10px ${rowPad.r} 6px ${rowPad.l}`,
      fontSize: '12px',
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: '0.04em',
      color: GREY,
      background: `color-mix(in srgb, ${INK} 4%, ${SURFACE})`,
      borderBottom: '1px solid var(--border-hairline, #e5e5e5)',
    });
    h.appendChild(el('span', null, { textContent: text }));
    return h;
  }

  // The app's own checkbox, cloned: identical box, colour and tick.
  const CHECK_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16" fill="currentColor"><path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>';
  function square(on) {
    const tpl = on ? checkTpl.on : checkTpl.off;
    if (tpl) {
      const c = tpl.cloneNode(true);
      Object.assign(c.style, { flex: '0 0 auto', marginLeft: '12px' });
      return c;
    }
    if (on && checkTpl.off) {
      // No ticked row seen yet: the unticked clone, painted like the app's.
      const c = checkTpl.off.cloneNode(true);
      Object.assign(c.style, {
        flex: '0 0 auto',
        background: CHECK_ON,
        borderColor: CHECK_ON,
        color: '#fff',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      });
      c.innerHTML = CHECK_SVG;
      return c;
    }
    const s = el('span', {
      flex: '0 0 auto',
      width: '20px',
      height: '20px',
      boxSizing: 'border-box',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: '4px',
      border: `2px solid ${on ? CHECK_ON : 'rgba(0,0,0,0.15)'}`,
      background: on ? CHECK_ON : 'transparent',
      color: '#fff',
    });
    if (on) s.innerHTML = CHECK_SVG;
    return s;
  }

  function plusButton(picker) {
    const save = getSave(picker);
    const cs = save ? getComputedStyle(save) : null;
    const p = el('span', {
      flex: '0 0 auto',
      marginLeft: '12px',
      width: (checkSize ? checkSize.w : 20) + 'px',
      height: (checkSize ? checkSize.h : 20) + 'px',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: '4px', // same corners as the app's checkbox
      boxSizing: 'border-box',
      background: cs ? cs.backgroundColor : '#1f2023',
      color: cs ? cs.color : '#fff',
      fontSize: '16px',
      fontWeight: '700',
      lineHeight: '1',
    });
    p.textContent = '+';
    p.setAttribute('aria-hidden', 'true');
    tooltip(p, 'adicionar e salvar');
    return p;
  }

  // ---------- applying a bundle ----------
  function setSearch(input, value) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  async function applyBundle(picker, bundle) {
    // Rows outside the current filter are not rendered, so clear it first.
    const search = getSearch(picker);
    if (search && search.value) {
      setSearch(search, '');
      await sleep(150);
    }
    const missing = bundle.filter((e) => !resolve(e));
    if (missing.length) {
      alert(
        'Tag não encontrada: ' + missing.map((e) => e.name).join(', ') + '. Apague esta combinação e crie de novo.'
      );
      return;
    }
    const want = new Set(bundle.map(resolve));
    const rows = getRows(picker);
    for (const r of rows) {
      const on = r.getAttribute('aria-pressed') === 'true' || r.getAttribute('aria-label').startsWith('Remover tag');
      if (on !== want.has(norm(rowName(r)))) r.click();
    }
    const save = getSave(picker);
    if (save) setTimeout(() => save.click(), 50);
  }

  // ---------- the combinações section ----------
  function bundleRow(picker, rowClass, bundle) {
    const b = el('button', { width: '100%', justifyContent: 'flex-start', textAlign: 'left' }, { type: 'button' });
    b.className = rowClass; // same look as a tag row
    b.dataset.adbTags = bundle.map(entryKey).join('|');
    b.setAttribute('aria-label', 'Aplicar combinação ' + bundle.map(displayName).join(' + '));
    b.append(namesLine(bundle), plusButton(picker));
    b.addEventListener('click', (e) => {
      stop(e);
      applyBundle(picker, bundle);
    });
    return b;
  }

  // Bottom bar like the app's "tag apagada".
  function toast(msg) {
    document.getElementById('adb-toast')?.remove();
    const t = el('div', {
      position: 'fixed',
      left: '0',
      right: '0',
      bottom: '0',
      zIndex: '2147483646',
      background: '#1d1f23',
      color: '#fff',
      fontSize: '14px',
      padding: '14px 16px',
      transition: 'opacity .3s',
    }, { textContent: msg });
    t.id = 'adb-toast';
    document.body.appendChild(t);
    setTimeout(() => (t.style.opacity = '0'), 3000);
    setTimeout(() => t.remove(), 3400);
  }

  const createLabel = (q) => (q.trim() ? `criar nova tag "${q.trim()}"` : 'criar nova tag');

  // Only the app's picker creates tags, not the simulation's.
  const canCreate = (picker) => !!picker.querySelector('[aria-label="Nova tag"]');

  // Open the app's own "nova tag" with the name filled in and the cursor in it.
  function openNovaTag(picker, name) {
    const n = picker.querySelector('[aria-label="Nova tag"]');
    if (!n) return;
    n.click();
    const started = Date.now();
    const iv = setInterval(() => {
      const form = document.querySelector('form[role="dialog"][aria-labelledby="add-movement-tag-modal-title"]');
      const input = form && form.querySelector('input');
      if (!input) {
        if (Date.now() - started > 3000) clearInterval(iv);
        return;
      }
      clearInterval(iv);
      if (name.trim()) {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, name.trim());
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      // The app moves focus itself while the modal opens (to the dialog or a
      // button), so keep putting it back in "nome" for a moment, until the
      // user types or clicks.
      const place = () => {
        if (document.activeElement === input) return;
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      };
      place();
      let done = false;
      const finish = () => (done = true);
      document.addEventListener('pointerdown', finish, { capture: true, once: true });
      input.addEventListener('keydown', finish, { once: true });
      const until = Date.now() + 1200;
      const keep = setInterval(() => {
        if (done || !input.isConnected || Date.now() > until) return clearInterval(keep);
        place();
      }, 40);
      requestAnimationFrame(place);
    }, 50);
  }

  // Empty state for the app's own tag search, same as in the editor.
  function pickerEmpty(picker, section, show) {
    if (!canCreate(picker)) return; // the simulation's picker has its own
    const list = section.parentElement;
    let box = picker.querySelector('#adb-picker-empty');
    if (!show) {
      picker.querySelectorAll('[data-adb-hidden]').forEach((n) => {
        n.style.display = '';
        delete n.dataset.adbHidden;
      });
      return box && box.remove();
    }
    const typed = (getSearch(picker) || {}).value || '';
    if (box) {
      const l = box.querySelector('button');
      if (l && l.textContent !== createLabel(typed)) l.textContent = createLabel(typed);
      return;
    }
    // The app shows its own "nenhuma tag encontrada": hide it and show ours,
    // laid out exactly like the one in "gerir combinações".
    const own = [...picker.querySelectorAll('*')].find(
      (n) => !n.children.length && n.textContent.trim() === 'nenhuma tag encontrada' && !n.closest('[id^="adb-"]')
    );
    if (own) {
      own.style.display = 'none';
      own.dataset.adbHidden = '';
    }
    box = el('div', {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '12px',
      padding: '40px 16px',
      color: GREY,
      fontSize: '16px',
      textAlign: 'center',
    });
    box.id = 'adb-picker-empty';
    box.style.justifyContent = 'flex-start';
    box.appendChild(el('div', null, { textContent: 'nenhuma tag encontrada' }));
    const create = el('button', {
      background: 'none', border: '0', padding: '0', cursor: 'pointer', font: 'inherit',
      fontSize: '15px', fontWeight: '700', color: INK, textDecoration: 'underline',
    }, { type: 'button', textContent: createLabel(typed) });
    create.addEventListener('click', (e) => {
      stop(e);
      openNovaTag(picker, (getSearch(picker) || {}).value || '');
    });
    box.appendChild(create);
    if (own) {
      box.style.marginBottom = 'auto'; // stay at the top even in a centring container
      box.style.alignSelf = 'stretch';
      own.insertAdjacentElement('afterend', box);
    }
    else list.appendChild(box);
  }

  // Show only bundles containing the search term; hide the section if none,
  // unless there are no bundles at all (the pencil must stay reachable).
  function filter(picker, section) {
    const q = norm((getSearch(picker) || {}).value || '');
    let any = false;
    for (const b of section.querySelectorAll('[data-adb-tags]')) {
      const show = !q || b.dataset.adbTags.split('|').some((t) => t.includes(q));
      b.style.display = show ? '' : 'none';
      any = any || show;
    }
    section.style.display = any || (!q && !bundles.length) ? '' : 'none';
    const tagsShown = getRows(picker).some((r) => r.offsetParent !== null);
    pickerEmpty(picker, section, !!q && !any && !tagsShown);
  }

  function inject() {
    const picker = getPicker();
    if (!picker) return;
    const rows = getRows(picker);
    const healed = learn(picker, rows);
    let existing = picker.querySelector('#' + SECTION_ID);
    if (existing && healed) {
      existing.remove(); // names changed: rebuild
      existing = null;
    }
    if (existing) {
      filter(picker, existing);
      return;
    }
    if (!rows.length) return;
    const list = rows[0].parentElement; // the scrolling list

    const section = el('div', null, { id: SECTION_ID });
    const h = header('combinações');
    const edit = iconButton(PENCIL, 'gerir combinações');
    edit.addEventListener('click', (e) => {
      stop(e);
      hideTip();
      openEditor(picker);
    });
    h.appendChild(edit);
    section.appendChild(h);
    for (const bundle of bundles) section.appendChild(bundleRow(picker, rows[0].className, bundle));
    if (!bundles.length) {
      // First run: point to the editor instead of an empty section.
      const first = el('button', { width: '100%', justifyContent: 'flex-start', color: GREY }, { type: 'button' });
      first.className = rows[0].className;
      first.textContent = 'criar a primeira combinação';
      first.addEventListener('click', (e) => {
        stop(e);
        openEditor(picker);
      });
      section.appendChild(first);
    }
    section.appendChild(header('todas as tags'));
    // Inside the list: one scroll for bundles and tags, original modal height.
    list.insertBefore(section, list.firstChild);

    const search = getSearch(picker);
    if (search) search.addEventListener('input', () => filter(picker, section));
    filter(picker, section);
  }

  function refresh() {
    const p = getPicker();
    const s = p && p.querySelector('#' + SECTION_ID);
    if (s) s.remove();
    inject();
  }

  // ---------- confirmation, same look as the app's "apagar movimentação" ----------
  function confirmDelete(host, bundle, onConfirm) {
    const shade = el('div', {
      position: 'absolute',
      inset: '0',
      zIndex: '5',
      background: 'rgba(0, 0, 0, 0.16)', // white becomes #D6D6D6, like the app's own dimming
      borderRadius: 'inherit',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
    });
    const card = el('div', {
      width: '100%',
      background: SURFACE,
      borderRadius: '16px',
      padding: '24px',
      boxSizing: 'border-box',
      boxShadow: '0 12px 32px rgba(0,0,0,0.25)',
      border: '1px solid rgba(0,0,0,0.08)',
    });
    const head = el('div', { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' });
    head.appendChild(
      el('div', { fontSize: '22px', fontWeight: '700', color: INK }, { textContent: 'apagar combinação' })
    );
    const x = iconButton(CLOSE, 'fechar');
    x.style.color = INK;
    head.appendChild(x);
    const which = el('div', { margin: '16px 0 4px', display: 'flex', minWidth: '0' });
    which.appendChild(namesLine(bundle, true));
    const text = el(
      'div',
      { color: GREY, fontSize: '15px', margin: '8px 0 20px' },
      { textContent: 'essa ação não poderá ser desfeita.' }
    );
    const yes = el(
      'button',
      {
        width: '100%',
        padding: '12px',
        borderRadius: '999px',
        border: `2px solid ${RED_BORDER}`,
        background: SURFACE,
        color: RED,
        font: 'inherit',
        fontSize: '16px',
        fontWeight: '700',
        cursor: 'pointer',
      },
      { type: 'button', textContent: 'apagar' }
    );
    // Same hover as the app's "apagar": the border turns full red.
    const hot = (on) => (yes.style.borderColor = on ? RED : RED_BORDER);
    yes.addEventListener('mouseenter', () => hot(true));
    yes.addEventListener('mouseleave', () => hot(document.activeElement === yes && yes.matches(':focus-visible')));
    yes.addEventListener('focus', () => hot(yes.matches(':focus-visible')));
    yes.addEventListener('blur', () => hot(false));
    const no = el(
      'button',
      {
        width: '100%',
        marginTop: '8px',
        padding: '10px',
        border: '0',
        background: 'none',
        color: INK,
        font: 'inherit',
        fontSize: '16px',
        fontWeight: '700',
        cursor: 'pointer',
      },
      { type: 'button', textContent: 'cancelar' }
    );
    card.append(head, which, text, yes, no);
    shade.appendChild(card);
    shade.dataset.adbConfirm = ''; // save-and-add.js leaves Esc to this dialog
    const opener = document.activeElement;
    const close = () => {
      shade.remove();
      if (opener && opener.isConnected) opener.focus();
    };
    // Keyboard: Tab cycles inside the card, Esc cancels, Enter/Space press.
    shade.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return;
      }
      if (e.key === 'Tab') {
        const f = [x, yes, no];
        const i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? f.length - 1 : 1) + f.length) % f.length].focus();
      }
    });
    x.addEventListener('click', (e) => (stop(e), close()));
    no.addEventListener('click', (e) => (stop(e), close()));
    shade.addEventListener('click', (e) => {
      if (e.target === shade) (stop(e), close());
    });
    yes.addEventListener('click', async (e) => {
      stop(e);
      close();
      await onConfirm();
      toast('combinação apagada');
    });
    host.appendChild(shade);
    yes.focus();
  }

  // ---------- the editor, inside the same modal ----------
  function openEditor(picker) {
    if (picker.querySelector('#' + EDITOR_ID)) return;
    if (getComputedStyle(picker).position === 'static') picker.style.position = 'relative';

    const rowClass = (getRows(picker)[0] || {}).className || '';
    const save = getSave(picker);
    const nova = picker.querySelector('[aria-label="Nova tag"]');
    const titleBar = nova && nova.parentElement;
    const titleEl = titleBar && [...titleBar.children].find((c) => c !== nova);
    const searchRow = (getSearch(picker) || { closest: () => null }).closest('label');

    let draft = bundles.map((b) => [...b]);
    let picked = []; // entries { id, name }, in the order chosen
    let query = '';

    const ed = el(
      'div',
      {
        position: 'absolute',
        inset: '0',
        zIndex: '20',
        background: SURFACE,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 'inherit',
        overflow: 'hidden',
      },
      { id: EDITOR_ID }
    );
    ed.addEventListener('keydown', (e) => e.stopPropagation());

    // Top bar: "<" back + title, same size as the app's "tags" bar.
    const tbs = titleBar ? getComputedStyle(titleBar) : null;
    const top = el('div', {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      flex: '0 0 auto',
      boxSizing: 'border-box',
      height: tbs ? tbs.height : '44px',
      padding: tbs ? tbs.padding : '0 16px',
      borderBottom: LINE,
    });
    const back = iconButton(BACK, 'voltar');
    Object.assign(back.style, { marginLeft: '-6px', color: INK });
    back.addEventListener('click', (e) => {
      stop(e);
      hideTip();
      ed.remove();
      refresh();
    });
    const title = el('span', null, { textContent: 'gerir combinações' });
    if (titleEl) {
      const ts = getComputedStyle(titleEl);
      Object.assign(title.style, {
        fontFamily: ts.fontFamily,
        fontSize: ts.fontSize,
        fontWeight: ts.fontWeight,
        color: ts.color,
        letterSpacing: ts.letterSpacing,
        lineHeight: ts.lineHeight,
      });
    } else Object.assign(title.style, { fontSize: '14px', fontWeight: '700', color: GREY });
    top.append(back, title);

    const body = el('div', { flex: '1 1 auto', overflowY: 'auto', minHeight: '0', position: 'relative' });

    const foot = el('div', { flex: '0 0 auto', padding: '12px 16px 16px', borderTop: '1px solid var(--border-hairline, #e5e5e5)' });
    const primary = el('button', { width: '100%' }, { type: 'button' });
    if (save) primary.className = save.className;
    primary.addEventListener('click', async (e) => {
      stop(e);
      if (picked.length < 2) return;
      const dup = draft.findIndex((b) => sameSet(b, picked));
      if (dup !== -1) {
        alert('Essa combinação já existe.');
        return;
      }
      const at = draft.length;
      draft.push([...picked]);
      await commit();
      picked = [];
      query = '';
      render({ reveal: at });
    });
    foot.appendChild(primary);

    async function commit() {
      bundles = draft.map((b) => [...b]);
      await store.set(bundles);
    }

    // Search row: a copy of the app's own (icon + input), so it looks the same.
    function searchField() {
      let wrap, input;
      if (searchRow) {
        wrap = searchRow.cloneNode(true);
        wrap.removeAttribute('for');
        input = wrap.querySelector('input');
        input.removeAttribute('id');
      } else {
        wrap = el('label', { display: 'flex', alignItems: 'center', padding: '16px', borderBottom: LINE });
        input = el('input', { flex: '1', border: '0', outline: 'none', font: 'inherit' });
        wrap.appendChild(input);
      }
      input.dataset.adb = '';
      input.placeholder = 'filtrar tags';
      input.value = query;
      return { wrap, input };
    }

    function render(opts = {}) {
      const keepScroll = body.scrollTop;
      // Remember what had keyboard focus, to give it back after re-rendering.
      const a = document.activeElement;
      const hadFocus = a && a.dataset && 'adb' in a.dataset;
      const focusTag = a && a.dataset ? a.dataset.adbTag : undefined;
      const focusIdx = a && a.dataset ? a.dataset.adbDel : undefined;
      body.textContent = '';

      // Existing bundles: trash to delete (after confirming). No editing.
      body.appendChild(header('suas combinações'));
      if (!draft.length) {
        body.appendChild(
          el('div', { padding: `14px ${rowPad.l}`, color: GREY, fontSize: '14px' }, {
            textContent: 'nenhuma combinação ainda',
          })
        );
      }
      draft.forEach((b, i) => {
        const row = el('div', { width: '100%', justifyContent: 'flex-start', cursor: 'default' });
        row.className = rowClass;
        row.dataset.adbIdx = String(i);
        const del = iconButton(TRASH, 'apagar combinação');
        Object.assign(del.style, { marginLeft: '12px', color: RED });
        del.addEventListener('click', (e) => {
          stop(e);
          hideTip();
          confirmDelete(ed, b, async () => {
            draft.splice(i, 1);
            await commit();
            render();
          });
        });
        del.dataset.adbDel = String(i);
        row.append(namesLine(b), del);
        body.appendChild(row);
      });

      // Builder block: header, preview and filter stay pinned while the tag
      // list scrolls (sticky to the top and to the bottom of the view).
      const pinned = el('div', { position: 'sticky', top: '0', zIndex: '2', background: SURFACE });
      const bh = header('nova combinação');
      const preview = el('div', {
        display: 'flex',
        alignItems: 'center',
        minHeight: '48px',
        boxSizing: 'border-box',
        padding: `8px ${rowPad.r} 8px ${rowPad.l}`,
        borderBottom: '1px solid var(--border-hairline, #e5e5e5)',
        color: GREY,
        fontSize: '14px',
      });
      if (picked.length) preview.appendChild(namesLine(picked));
      else preview.textContent = 'escolha 2 ou mais tags abaixo';
      const { wrap, input } = searchField();
      pinned.append(bh, preview, wrap);
      body.appendChild(pinned);

      const tagList = el('div');
      body.appendChild(tagList);

      function renderTags() {
        tagList.textContent = '';
        const q = norm(query);
        let shown = 0;
        for (const t of allTags) {
          const p = parts.get(t);
          if (!p || (q && !t.includes(q))) continue;
          shown++;
          const on = picked.some((e) => entryKey(e) === t);
          const r = el('button', { width: '100%', justifyContent: 'flex-start' }, { type: 'button' });
          r.className = rowClass;
          r.dataset.adbTag = t;
          r.append(namesLine([{ id: idByNorm.get(t) || null, name: p.name }]), square(on));
          r.addEventListener('click', (e) => {
            stop(e);
            picked = on ? picked.filter((e) => entryKey(e) !== t) : [...picked, { id: idByNorm.get(t) || null, name: p.name }];
            render();
          });
          tagList.appendChild(r);
        }
        if (!shown) tagList.appendChild(emptyState());
      }

      // Same wording as the app; creating a tag happens in the app's own flow.
      function emptyState() {
        const box = el('div', {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          padding: '40px 16px',
          color: GREY,
          fontSize: '16px',
          textAlign: 'center',
        });
        box.appendChild(el('div', null, { textContent: 'nenhuma tag encontrada' }));
        const create = el(
          'button',
          {
            background: 'none',
            border: '0',
            padding: '0',
            cursor: 'pointer',
            font: 'inherit',
            fontSize: '15px',
            fontWeight: '700',
            color: INK,
            textDecoration: 'underline',
          },
          { type: 'button', textContent: createLabel(query) }
        );
        create.addEventListener('click', (e) => {
          stop(e);
          // Hand over to the app's own "nova tag", exactly as from the tags list:
          // the app creates the tag and ticks it on the movement.
          const name = query;
          ed.remove();
          refresh();
          openNovaTag(picker, name);
        });
        if (canCreate(picker)) box.appendChild(create);
        return box;
      }

      input.addEventListener('input', () => {
        query = input.value;
        renderTags();
      });
      renderTags();

      // Keep the scroll height steady while filtering: the list always fills
      // at least the space under the pinned block, so nothing jumps.
      tagList.style.minHeight = Math.max(0, body.clientHeight - pinned.offsetHeight) + 'px';

      primary.textContent = 'adicionar combinação';
      primary.disabled = picked.length < 2;
      primary.style.opacity = primary.disabled ? '0.4' : '';
      primary.style.cursor = primary.disabled ? 'not-allowed' : 'pointer';
      body.scrollTop = keepScroll;
      if (typeof opts.reveal === 'number') {
        // Bring the combination just added or saved into view, with a little room above.
        const r = body.querySelector(`[data-adb-idx="${opts.reveal}"]`);
        if (r) {
          const top = r.offsetTop - 24;
          if (top < body.scrollTop || r.offsetTop + r.offsetHeight > body.scrollTop + body.clientHeight - pinned.offsetHeight)
            body.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
          r.style.transition = 'background-color 1.2s';
          r.style.backgroundColor = `color-mix(in srgb, ${CHECK_ON} 10%, ${SURFACE})`;
          setTimeout(() => (r.style.backgroundColor = ''), 900);
        }
        return;
      }
      if (focusTag !== undefined) {
        const t = body.querySelector(`[data-adb-tag="${CSS.escape(focusTag)}"]`);
        if (t) t.focus();
      } else if (focusIdx !== undefined) {
        const r = body.querySelector(`[data-adb-del="${focusIdx}"]`) || body.querySelector('[data-adb-del]');
        if (r) r.focus();
      } else if (hadFocus) input.focus();
    }

    ed.append(top, body, foot);
    picker.appendChild(ed);
    onTagsChanged = () => {
      if (!ed.isConnected) return (onTagsChanged = null);
      render();
    };
    render();
  }

  // ---------- start ----------
  // data-adb-id arrives from tag-ids.js after the rows render, so watch for it too.
  new MutationObserver(inject).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-adb-id'],
  });
  store.get().then((v) => {
    bundles = normalize(v);
    refresh();
  });
})();
