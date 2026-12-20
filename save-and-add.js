// app do breno: "salvar e adicionar outro"
// Saves the open add form, then reopens a blank form of the same category
// with the cursor in the amount field. Shortcut: Cmd/Ctrl + Enter.

(() => {
  const BTN_ID = 'adb-save-and-add-another';
  const LABEL = 'salvar e adicionar outro';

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

  async function saveAndAddAnother() {
    if (busy) return;
    const form = getForm();
    const submit = getSubmit(form);
    const cat = categoryOf(submit);
    if (!cat) return;
    busy = true;
    try {
      submit.click();

      // Success = the modal closes. If it stays open (validation error), stop.
      const closed = await waitFor(() => !document.contains(form) || !getForm());
      if (!closed) return;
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
      if (amount) {
        amount.focus();
        amount.select();
      }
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
    clearTimeout(recheck);
    recheck = setTimeout(() => {
      const f = getForm();
      const s = getSubmit(f);
      const b = f && f.querySelector('#' + BTN_ID);
      if (s && b) {
        const c = getComputedStyle(s).backgroundColor;
        b.style.color = c;
        b.style.borderColor = c;
      }
    }, 400);
  }

  function inject() {
    const form = getForm();
    const submit = getSubmit(form);
    if (!categoryOf(submit)) return;
    const existing = form.querySelector('#' + BTN_ID);
    if (existing) {
      syncColor(existing, submit);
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
