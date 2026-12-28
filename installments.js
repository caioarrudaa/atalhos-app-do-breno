// app do breno: type the number of installments
// In the add form, "parcelado" (and a repeat with "número de vezes") shows
// "2 de R$ 50,00" and only changes with - and +. This turns the number into a field.
// The app keeps the count to itself, so the typed number gets there through the app's
// own - and + buttons: the limits and the value of each installment stay the app's.

(() => {
  const MIN = 2, MAX = 99; // the app's own limits
  const ID = 'adb-installments';
  const LESS = 'button[aria-label="Diminuir número de repetições"]';
  const MORE = 'button[aria-label="Aumentar número de repetições"]';

  // The app writes "N de R$ x" as one text. The number goes to the field, the rest stays.
  // Whenever the app writes it again, this runs again.
  function read(input, label) {
    const node = label.firstChild, m = node && node.nodeType === Node.TEXT_NODE && node.data.match(/^(\d+) (de .*)$/s);
    if (!m) return;
    input.dataset.count = m[1];
    node.data = m[2];
    // while typing, the field is the person's: "3" on the way to "36" must not be touched
    if (document.activeElement !== input) input.value = m[1];
  }

  function setCount(input, n) {
    const row = input.parentElement, diff = n - Number(input.dataset.count);
    const b = diff && row && row.querySelector(diff > 0 ? MORE : LESS);
    if (b) for (let i = Math.abs(diff); i > 0; i--) b.click();
  }

  // Leaving the field: empty goes back to the last number, 0 and 1 become the minimum
  function commit(input) {
    const n = input.value === '' ? Number(input.dataset.count) : Math.max(MIN, Math.min(MAX, Number(input.value)));
    input.value = String(n);
    setCount(input, n);
  }

  function add() {
    const more = document.querySelector('form[role="dialog"] ' + MORE);
    const buttons = more && more.parentElement, label = buttons && buttons.previousElementSibling;
    if (!label) return;
    let input = document.getElementById(ID);
    if (input && input.nextElementSibling === label) return read(input, label);
    if (!/^\d+ de /.test(label.textContent)) return; // not what we know: leave the app as it is
    if (input) input.remove();
    input = document.createElement('input');
    input.id = ID;
    input.type = 'text'; input.inputMode = 'numeric'; input.autocomplete = 'off';
    input.setAttribute('aria-label', `número de parcelas ou repetições, de ${MIN} a ${MAX}`);
    input.title = `digite de ${MIN} a ${MAX}`;
    input.style.cssText = 'flex:none;box-sizing:border-box;width:40px;height:32px;padding:0;border:1px solid var(--border-hairline,rgba(128,128,128,.4));border-radius:8px;background:transparent;color:inherit;font:inherit;text-align:center;';
    let last = '';
    input.addEventListener('focus', () => { last = input.value; input.select(); });
    input.addEventListener('click', () => input.select()); // two digits: typing always replaces them
    input.addEventListener('input', (e) => {
      let v = input.value.replace(/\D/g, '');
      if (v.length > 2) v = e.inputType === 'insertFromPaste' ? String(Math.min(MAX, Number(v))) : last; // a third digit is not taken
      if (input.value !== v) input.value = v;
      last = v;
      if (Number(v) >= MIN) setCount(input, Number(v));
    });
    input.addEventListener('blur', () => commit(input));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        commit(input); // before Cmd/Ctrl + Enter saves
        if (!e.metaKey && !e.ctrlKey) { e.preventDefault(); input.select(); } // Enter confirms the number, it does not save the movement
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const n = Math.max(MIN, Math.min(MAX, Number(input.dataset.count) + (e.key === 'ArrowUp' ? 1 : -1)));
        input.value = last = String(n);
        setCount(input, n);
      }
    });
    const cs = getComputedStyle(label);
    Object.assign(input.style, { fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, color: cs.color });
    label.before(input);
    read(input, label);
  }

  new MutationObserver(add).observe(document.body, { childList: true, subtree: true, characterData: true });
  add();
})();
