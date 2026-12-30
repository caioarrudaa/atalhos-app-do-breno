// app do breno: "salvar e adicionar outro"
// Saves the open add form, then reopens a blank form of the same category
// with the same date and the cursor in the amount field. Shortcut: Cmd/Ctrl + Enter.
// Below it, "manter descrição e tags ...": ticked, the next form also opens
// with the description and tags of the movement just saved, and so on until unticked or the form is closed. Ticking changes nothing in
// the open form itself.

(() => {
  const BTN_ID = 'adb-save-and-add-another';
  const LABEL = 'salvar e adicionar outro';
  const KEEP_ID = 'adb-keep-description-tags';
  const KEEP_LABEL = 'manter descrição e tags ao salvar e adicionar outro';

  // Submit button text "adicionar X" -> sidebar menu item aria-label.
  const CATEGORY_TO_MENU = {
    'entrada': 'Adicionar entrada',
    'saída': 'Adicionar saída',
    'diário': 'Adicionar diário',
    'economia': 'Adicionar economia',
    'cartão': 'Adicionar gastos com cartão',
  };

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function waitFor(fn, timeout = 8000, step = 80) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const v = fn();
      if (v) return v;
      await sleep(step);
    }
    return null;
  }

  const getForm = () => document.querySelector('form[role="dialog"]');

  function getSubmit(form) {
    return form && form.querySelector('button[type="submit"]');
  }

  // Only "adicionar X" forms qualify; edit forms are left alone.
  function categoryOf(submit) {
    const m = submit && submit.textContent.trim().match(/^adicionar\s+(.+)$/i);
    if (!m) return null;
    const cat = m[1].trim().toLowerCase();
    return CATEGORY_TO_MENU[cat] ? cat : null;
  }

  let busy = false;
  // chain: the open form was reached with "salvar e adicionar outro".
  // last: description, tags and date of the movement saved just before it.
  let chain = false;
  let keep = false;
  let last = null;

  const getDesc = (form) => form && form.querySelector('#balance-movement-description');
  const getTagsBtn = (form) => form && form.querySelector('button[aria-controls="balance-movement-tags-select"]');
  const getPicker = () => document.querySelector('[role="dialog"][aria-label="Selecionar tags"]');
  const TAG_ROW = 'button[aria-label^="Selecionar tag"], button[aria-label^="Remover tag"]';
  const rowName = (r) => r.getAttribute('aria-label').replace(/^(Selecionar|Remover) tag\s*/, '');
  const norm = (t) =>
    t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}&]+/gu, '').toLowerCase();

  function setValue(input, value) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // The form shows the chosen tags as chips inside the tags button.
  function readTags(form) {
    const btn = getTagsBtn(form);
    const label = btn && [...btn.querySelectorAll('span')].find((s) => s.textContent.trim() === 'tags');
    const chips = label && label.nextElementSibling;
    return chips ? [...chips.children].map((c) => c.textContent.trim()).filter(Boolean) : [];
  }

  function snapshot(form) {
    const d = getDesc(form);
    return { desc: d ? d.value : '', tags: readTags(form), date: readDate(form) };
  }

  // ---------- date ----------
  const DATE = 'balance-movement-date-select';
  const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const getDateBtn = (form) => form && form.querySelector(`button[aria-controls="${DATE}"]`);
  const getCalendar = () => document.querySelector(`#${DATE}[role="dialog"], [role="dialog"][aria-label="Selecionar data"]`);
  // the button reads "data29/12/26"
  function readDate(form) {
    const btn = getDateBtn(form);
    const m = btn && btn.textContent.match(/(\d{2})\/(\d{2})\/(\d{2})/);
    return m ? { d: Number(m[1]), m: Number(m[2]), y: 2000 + Number(m[3]) } : null;
  }

  // Picks the day in the app's own calendar, moving month by month to it.
  async function applyDate(form, want) {
    const now = readDate(form);
    if (!want || !now || (now.d === want.d && now.m === want.m && now.y === want.y)) return;
    getDateBtn(form).click();
    if (!(await waitFor(getCalendar, 2000))) return;
    const label = `, ${want.d} de ${MONTHS[want.m - 1]} de ${want.y}`;
    for (let n = 0; n < 240; n++) {
      const cal = getCalendar();
      if (!cal) return;
      const days = [...cal.querySelectorAll('button[aria-label*=" de "]')].filter((b) => /, \d+ de .+ de \d{4}/.test(b.getAttribute('aria-label')));
      const hit = days.find((b) => b.getAttribute('aria-label').includes(label));
      if (hit) {
        hit.click();
        break;
      }
      // the middle of the grid is always the month on show
      const mid = days[15] && days[15].getAttribute('aria-label').match(/de (\S+) de (\d{4})/);
      if (!mid) break;
      const later = want.y * 12 + want.m - 1 > Number(mid[2]) * 12 + MONTHS.indexOf(mid[1]);
      const arrow = cal.querySelector(`button[aria-label="${later ? 'Ir para o próximo mês' : 'Ir para o mês anterior'}"]`);
      if (!arrow || arrow.disabled) break;
      arrow.click();
      await sleep(20);
    }
    await sleep(80);
    const cal = getCalendar();
    if (!cal) return;
    const ok = [...cal.querySelectorAll('button')].find((b) => /^(salvar|ok|confirmar)$/i.test(b.textContent.trim()));
    (ok || document.querySelector('button[aria-label="Fechar seletor"]'))?.click();
    await waitFor(() => !getCalendar(), 2000);
  }

  async function applyTags(form, names) {
    const want = new Set(names.map(norm));
    const current = new Set(readTags(form).map(norm));
    if (want.size === current.size && [...want].every((n) => current.has(n))) return;
    const btn = getTagsBtn(form);
    if (!btn) return;
    btn.click();
    const picker = await waitFor(getPicker, 3000);
    if (!picker) return;
    const search = picker.querySelector('input:not([data-adb])');
    if (search && search.value) {
      setValue(search, '');
      await sleep(150);
    }
    await waitFor(() => picker.querySelector(TAG_ROW), 2000);
    for (const r of picker.querySelectorAll(TAG_ROW)) {
      const on = r.getAttribute('aria-pressed') === 'true' || r.getAttribute('aria-label').startsWith('Remover tag');
      if (on !== want.has(norm(rowName(r)))) r.click();
    }
    await sleep(50);
    const save = [...picker.querySelectorAll('button')].find((b) => b.textContent.trim() === 'salvar');
    if (save) save.click();
    await waitFor(() => !getPicker(), 2000);
  }

  function focusAmount(form) {
    const amount = form && form.querySelector('#balance-movement-amount');
    if (amount) {
      amount.focus();
      amount.select();
    }
  }

  async function prefill(form) {
    if (!last || !form) return;
    if (keep) {
      const d = getDesc(form);
      if (d && d.value !== last.desc) setValue(d, last.desc);
      await applyTags(form, last.tags);
    }
    // the date always carries over
    await applyDate(getForm(), last.date);
    focusAmount(getForm());
  }

  async function saveAndAddAnother() {
    if (busy) return;
    const form = getForm();
    const submit = getSubmit(form);
    const cat = categoryOf(submit);
    if (!cat) return;
    busy = true;
    try {
      const snap = snapshot(form);
      submit.click();

      // Success = the modal closes. If it stays open (validation error), stop.
      const closed = await waitFor(() => !document.contains(form) || !getForm());
      if (!closed) return;
      last = snap;
      chain = true;
      await sleep(250);

      const opener = document.querySelector('button[aria-controls="sidebar-add-movement-select"]');
      if (!opener) return;
      let item = document.querySelector(`[role="menuitem"][aria-label="${CATEGORY_TO_MENU[cat]}"]`);
      if (!item) {
        opener.click();
        item = await waitFor(
          () => document.querySelector(`[role="menuitem"][aria-label="${CATEGORY_TO_MENU[cat]}"]`),
          2000
        );
      }
      if (!item) return;
      item.click();

      const amount = await waitFor(() => {
        const f = getForm();
        const el = f && f.querySelector('#balance-movement-amount');
        return el && el.offsetParent ? el : null;
      }, 3000);
      if (amount) await prefill(getForm());
    } finally {
      busy = false;
    }
  }

  function styleLike(btn, submit) {
    const cs = getComputedStyle(submit);
    const accent = cs.backgroundColor;
    Object.assign(btn.style, {
      width: '100%',
      marginTop: '8px',
      padding: cs.padding,
      minHeight: cs.height,
      borderRadius: cs.borderRadius,
      font: cs.font,
      fontWeight: cs.fontWeight,
      background: 'transparent',
      color: accent,
      border: `1.5px solid ${accent}`,
      cursor: 'pointer',
      boxSizing: 'border-box',
    });
  }

  // The type can change inside an open form (diário -> entrada), which recolours
  // the submit button without remounting it. Follow its colour. The app
  // animates the change, so check again once the transition has settled.
  let recheck = null;
  function syncColor(btn, submit) {
    const accent = getComputedStyle(submit).backgroundColor;
    if (btn.style.color !== accent) {
      btn.style.color = accent;
      btn.style.borderColor = accent;
    }
    const box = btn.parentElement && btn.parentElement.querySelector('#' + KEEP_ID + ' input');
    if (box) paintBox(box, submit);
    clearTimeout(recheck);
    recheck = setTimeout(() => {
      const f = getForm();
      const s = getSubmit(f);
      const b = f && f.querySelector('#' + BTN_ID);
      if (s && b) {
        const c = getComputedStyle(s).backgroundColor;
        b.style.color = c;
        b.style.borderColor = c;
        const k = f.querySelector('#' + KEEP_ID + ' input');
        if (k) paintBox(k, s);
      }
    }, 400);
  }

  // Chrome's native checkbox picks its own hover shade from accent-color, and
  // with a light accent (economia) it went light on hover and dark at rest.
  // Drawn by hand instead: the type's colour, the submit's text colour for the
  // tick, and a slightly darker box on hover while ticked.
  const TICK = (c) =>
    `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.5 8.5l3 3 6-7' fill='none' stroke='${encodeURIComponent(c)}' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")`;
  function paintBox(box, submit) {
    const cs = getComputedStyle(submit);
    box.style.setProperty('--adb-accent', cs.backgroundColor);
    box.style.setProperty('--adb-tick', TICK(cs.color));
  }
  if (!document.getElementById('adb-keep-style')) {
    const st = document.createElement('style');
    st.id = 'adb-keep-style';
    st.textContent = `
      .adb-keep-box { appearance: none; -webkit-appearance: none; margin: 0; flex: 0 0 auto;
        width: 16px; height: 16px; border-radius: 4px; box-sizing: border-box; cursor: pointer;
        border: 1.5px solid var(--adb-accent); background: transparent center / 100% no-repeat; }
      .adb-keep-box:checked { background-color: var(--adb-accent); background-image: var(--adb-tick); }
      .adb-keep-box:checked:hover { filter: brightness(0.88); }
      .adb-keep-box:focus-visible { outline: 2px solid var(--adb-accent); outline-offset: 2px; }`;
    document.head.appendChild(st);
  }

  // The app leaves 32px between the last field and the buttons: 16px under the
  // fields and 16px over the buttons. Drop the second to save room.
  function tighten(submit) {
    const actions = submit.parentElement && submit.parentElement.parentElement;
    if (actions && actions.style.paddingTop !== '0px') actions.style.paddingTop = '0px';
  }

  function keepBox(submit) {
    const label = document.createElement('label');
    label.id = KEEP_ID;
    Object.assign(label.style, {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '6px',
      marginTop: '8px',
      fontSize: '13px',
      color: '#6c7179',
      textAlign: 'center',
      // Pointer like a button, text still selectable by dragging.
      cursor: 'pointer',
      userSelect: 'text',
    });
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = keep;
    box.className = 'adb-keep-box';
    paintBox(box, submit);
    box.addEventListener('change', () => {
      keep = box.checked;
      // Ticking never touches the open form: it only means "carry what is in
      // this form into the next one".
    });
    label.append(box, document.createTextNode(KEEP_LABEL));
    return label;
  }

  function inject() {
    const form = getForm();
    if (!form && !busy) {
      chain = false;
      keep = false;
    }
    const submit = getSubmit(form);
    if (!categoryOf(submit)) return;
    tighten(submit);
    const existing = form.querySelector('#' + BTN_ID);
    if (existing) {
      syncColor(existing, submit);
      if (!form.querySelector('#' + KEEP_ID)) existing.insertAdjacentElement('afterend', keepBox(submit));
      return;
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = BTN_ID;
    btn.textContent = LABEL;
    btn.title = `${LABEL} (⌘/Ctrl + Enter)`;
    styleLike(btn, submit);
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      saveAndAddAnother();
    });
    submit.insertAdjacentElement('afterend', btn);
    btn.insertAdjacentElement('afterend', keepBox(submit));
  }

  // characterData and class changes catch the submit relabelling and recolouring
  // when the type changes inside the open form.
  new MutationObserver(inject).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['class'],
  });
  inject();

  // Esc closes the top layer only, without saving, one layer per press:
  // 1. "nova tag", a second form on top: its own "Fechar"
  // 2. "gerir combinações": back to the tags list
  // 3. a picker (tags, "mudar para", "repetir"): its "Fechar seletor",
  //    which discards what was ticked in it
  // 4. the form itself: its "Fechar"
  // The date picker counts as a picker too. Capture phase, so the app never
  // also handles the same Esc and closes two layers at once. Our own
  // confirmations handle Esc themselves, so they are left alone.
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;
    const forms = [...document.querySelectorAll('form[role="dialog"]')];
    if (!forms.length) return;
    if (document.querySelector('[data-adb-currency-ui][role="dialog"], [data-adb-confirm]')) return;
    const top = forms[forms.length - 1];
    const target =
      (forms.length > 1 && top.querySelector('button[aria-label="Fechar"]')) ||
      document.querySelector('#adb-bundle-editor button[aria-label="voltar"]') ||
      document.querySelector('button[aria-label="Fechar seletor"]') ||
      top.querySelector('button[aria-label="Fechar"]');
    if (!target) return;
    e.preventDefault();
    e.stopPropagation();
    target.click();
  }, true);

  // Tooltip on the form's X saying Esc closes it.
  new MutationObserver(() => {
    const x = getForm() && getForm().querySelector('button[aria-label="Fechar"]:not([title])');
    if (x) x.title = 'fechar (Esc)';
  }).observe(document.body, { childList: true, subtree: true });

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && getForm()) {
        e.preventDefault();
        e.stopPropagation();
        saveAndAddAnother();
      }
    },
    true
  );
})();
