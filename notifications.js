// app do breno: the daily notifications, the app side
// 1. A "notificações" section in configurações turns each of the two on (saídas do dia,
//    lembrete do diário) and sets its time.
// 2. While the saídas are on, keeps a copy of the saídas of the next 30 days in
//    chrome.storage.local, for background.js to read. It asks the app's own API
//    with the session the app keeps in this browser. Read only.

(() => {
  if (!globalThis.chrome || !chrome.storage || !chrome.runtime) return;
  const API = 'https://api.appdobreno.com.br/v1/app';
  const SECTION_ID = 'adb-notify';
  const DAYS = 30;
  const is = { due: { on: false, time: '07:00' }, daily: { on: false, time: '19:00' } };
  const NAMES = { due: ['saídas do dia', 'só nos dias com saídas previstas'], daily: ['lembrete do diário', 'para adicionar as movimentações do diário do dia'] };

  // the app's theme, which may differ from the computer's
  const theme = () => {
    const [r, g, b] = (getComputedStyle(document.body).backgroundColor.match(/\d+/g) || [29, 31, 35]).map(Number);
    return (r + g + b) / 3 > 128 ? 'light' : 'dark';
  };
  const send = (type, more) => chrome.runtime.sendMessage({ type, theme: theme(), ...more }).catch(() => ({}));
  const token = () => {
    try { return JSON.parse(localStorage.getItem('brenoschool-auth')).state.session.accessToken; } catch { return null; }
  };
  const iso = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

  // ---------- the copy ----------
  let busy = false;
  let again = false;
  async function sync() {
    if (!is.due.on) return;
    if (busy) return void (again = true);
    busy = true;
    try {
      const t = token();
      if (!t) return await chrome.storage.local.remove('adbDue'); // signed out: keep nothing
      const from = new Date();
      const to = new Date();
      to.setDate(to.getDate() + DAYS);
      const items = [];
      let first = '';
      for (let off = 0, n = 0; n < 50; n++) {
        const r = await fetch(`${API}/movimentacoes?dataInicio=${iso(from)}&dataFim=${iso(to)}&limit=100&offset=${off}`, { headers: { Authorization: 'Bearer ' + t } });
        if (!r.ok) return; // keep the last good copy
        const page = (await r.json()).itens;
        if (!Array.isArray(page)) return;
        if (!page.length) break;
        const head = JSON.stringify(page[0]);
        if (head === first) return; // the same page again
        first = head;
        off += page.length;
        for (const m of page) if (m.tipo === 'Saida') items.push({ d: String(m.data).slice(0, 10), v: Number(m.valor) || 0, t: String(m.descricao || '') });
      }
      // turned off while we read
      if (is.due.on && token()) await chrome.storage.local.set({ adbDue: { at: Date.now(), until: iso(to), items } });
    } catch { /* offline, or the extension was updated under this tab */ }
    finally {
      busy = false;
      if (again) { again = false; sync(); }
    }
  }
  let timer = 0;
  const soon = () => { clearTimeout(timer); timer = setTimeout(sync, 2000); };

  // a window of the app closing is when something may have been saved or deleted
  const DIALOG = '[role="dialog"], [role="alertdialog"]';
  new MutationObserver((muts) => {
    if (is.due.on && muts.some((m) => [...m.removedNodes].some((n) => n.nodeType === 1 && (n.matches(DIALOG) || n.querySelector(DIALOG))))) soon();
  }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('visibilitychange', sync); // leaving the tab, or coming back to it
  setInterval(() => document.visibilityState === 'visible' && sync(), 5 * 60000);

  // ---------- settings section ----------
  // one notification: its switch and, when it is on, its time
  function option(kind) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'switch');
    // not the radio row's class: it stacks and centres its content
    Object.assign(b.style, { display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '12px', width: '100%', padding: '14px 16px', margin: '0', background: 'none', border: '0', color: 'inherit', font: 'inherit', fontSize: '16px', fontWeight: '700', textAlign: 'left', cursor: 'pointer' });
    const { color, d } = TYPE_ICONS[kind === 'due' ? 'Saida' : 'Diario'];
    b.innerHTML = `<svg data-icon aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" style="flex:none;margin:0 1px"><path fill-rule="evenodd" d="${d}" fill="${color}"/></svg><span style="flex:1"><span style="display:block">${NAMES[kind][0]}</span><span style="display:block;font-size:13px;line-height:18px;font-weight:500;opacity:.6">${NAMES[kind][1]}</span></span>` +
      '<span data-track style="flex:0 0 44px;height:24px;border-radius:99px;position:relative;transition:background-color .15s"><span data-knob style="position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:left .15s"></span></span>';
    b.addEventListener('click', async () => {
      await send(is[kind].on ? 'adb-notify-off' : 'adb-notify-on', { kind });
      refresh();
    });
    // the time, typed. A text field, not a time one: always 24h, whatever the browser's language
    const when = document.createElement('label');
    when.dataset.when = '';
    Object.assign(when.style, { alignItems: 'center', justifyContent: 'space-between', gap: '16px', margin: '0 16px 0 48px', padding: '12px 0', borderTop: '1px solid rgba(128,128,128,0.25)', fontSize: '16px', fontWeight: '700' });
    when.textContent = 'horário';
    const pick = document.createElement('input');
    Object.assign(pick, { type: 'text', inputMode: 'numeric', maxLength: 5, autocomplete: 'off', placeholder: '00:00' });
    Object.assign(pick.style, { width: '48px', padding: '0', border: '0', outline: 'none', background: 'transparent', color: 'inherit', font: 'inherit', fontSize: '16px', textAlign: 'center' });
    const field = document.createElement('span');
    field.dataset.field = '';
    Object.assign(field.style, { display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 12px', border: '1px solid rgba(128,128,128,0.35)', borderRadius: '10px', cursor: 'text' });
    field.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none;opacity:.6"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    field.prepend(pick);
    pick.setAttribute('aria-label', `horário: ${NAMES[kind][0]}`);
    pick.addEventListener('focus', () => { field.style.borderColor = 'rgb(255, 89, 23)'; pick.select(); });
    // the colon comes by itself: 0745 and 745 both work
    pick.addEventListener('input', () => {
      const v = pick.value.replace(/[^\d:]/g, '');
      const cut = Number(v.slice(0, 2)) > 23 ? 1 : 2;
      pick.value = v.includes(':') || v.length < 3 ? v : `${v.slice(0, cut)}:${v.slice(cut, cut + 2)}`;
    });
    pick.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') pick.value = is[kind].time;
      pick.blur();
    });
    // saved on Enter or on leaving the field; what is not a time goes back to the last one
    pick.addEventListener('blur', async () => {
      field.style.borderColor = 'rgba(128,128,128,0.35)';
      const [, h, m] = pick.value.match(/^(\d{1,2})(?::(\d{2}))?$/) || [];
      const typed = h && Number(h) < 24 && Number(m || 0) < 60 ? `${h.padStart(2, '0')}:${m || '00'}` : is[kind].time;
      pick.value = typed;
      if (typed === is[kind].time) return;
      is[kind].time = typed;
      await send('adb-notify-time', { kind, time: typed });
      refresh();
    });
    when.appendChild(field);
    // the app's box may lay its children side by side
    const part = document.createElement('div');
    part.style.width = '100%';
    part.append(b, when);
    return part;
  }

  function injectSection() {
    if (!location.pathname.startsWith('/menu/configuracoes')) return;
    if (document.getElementById(SECTION_ID)) return;
    const group = document.querySelector('[role="radiogroup"][aria-label="aparência"]');
    const model = group && group.closest('section');
    const row = group && group.querySelector('[role="radio"]');
    if (!model || !row) return;

    // the app's own section and box, so spacing, borders and theme match
    const sec = model.cloneNode(false);
    sec.id = SECTION_ID;
    const h = model.querySelector('h2').cloneNode(false);
    h.textContent = 'notificações';
    // a box for each, apart from each other
    const boxes = Object.keys(is).map((kind, i) => {
      const box = group.cloneNode(false);
      box.removeAttribute('role');
      box.removeAttribute('aria-label');
      box.dataset.kind = kind;
      if (i) box.style.marginTop = '12px';
      box.append(option(kind));
      return box;
    });
    // a callout: what to expect, in a few short lines
    const note = document.createElement('div');
    Object.assign(note.style, { margin: '8px 0 0', padding: '14px 16px', borderRadius: '12px', background: 'rgba(128,128,128,0.12)', fontSize: '13px', lineHeight: '19px' });
    note.innerHTML = '<p style="margin:0 0 6px;font-weight:700">ative uma ou as duas, cada uma no seu horário.</p>' +
      '<ul style="margin:0;padding-left:18px;list-style:disc;opacity:.75"><li>saídas do dia: vale o que estava lançado na última vez em que você abriu o app neste navegador. sem saídas previstas, sem aviso.</li><li>lembrete do diário: chega todos os dias.</li><li>o navegador precisa estar aberto. se você não estiver no computador na hora, o aviso chega quando voltar.</li><li>se o computador estiver em modo foco ou não perturbe, o aviso não aparece na tela: fica guardado nas notificações do sistema.</li></ul>';
    const test = document.createElement('button');
    test.type = 'button';
    test.dataset.test = '';
    test.textContent = 'enviar um aviso de teste';
    Object.assign(test.style, { background: 'none', border: '0', padding: '0', margin: '10px 4px 0', color: 'rgb(255, 89, 23)', font: 'inherit', fontSize: '14px', fontWeight: '700', cursor: 'pointer', display: 'block', textAlign: 'left' });
    const help = document.createElement('p');
    help.hidden = true;
    help.style.cssText = 'margin:4px 4px 0;font-size:13px;line-height:18px;opacity:.6';
    help.textContent = 'não apareceu na tela? nas configurações do computador, permita as notificações do navegador, também no modo foco.';
    test.addEventListener('click', async () => {
      await sync();
      await send('adb-notify-test');
      help.hidden = false;
    });
    sec.append(h, ...boxes, note, test, help);
    (document.getElementById('adb-currency') || model).insertAdjacentElement('afterend', sec);
    paint();
  }

  function paint() {
    const sec = document.getElementById(SECTION_ID);
    if (!sec) return;
    for (const part of sec.querySelectorAll('[data-kind]')) {
      const { on, time } = is[part.dataset.kind];
      part.querySelector('[role="switch"]').setAttribute('aria-checked', String(on));
      part.querySelector('[data-track]').style.background = on ? 'rgb(255, 89, 23)' : 'rgba(128,128,128,0.35)';
      part.querySelector('[data-knob]').style.left = on ? '23px' : '3px';
      part.querySelector('[data-when]').style.display = on ? 'flex' : 'none';
      const pick = part.querySelector('input');
      if (document.activeElement !== pick) pick.value = time; // not while typing
    }
    sec.querySelector('[data-test]').style.display = is.due.on || is.daily.on ? 'block' : 'none';
  }

  async function refresh() {
    const was = is.due.on;
    const s = await send('adb-notify-state');
    for (const kind of Object.keys(is)) {
      is[kind].on = !!s?.[kind]?.on;
      if (s?.[kind]?.time) is[kind].time = s[kind].time;
    }
    paint();
    if (is.due.on && !was) sync();
  }

  new MutationObserver(injectSection).observe(document.body, { childList: true, subtree: true });
  chrome.storage.onChanged.addListener((ch, area) => area === 'local' && (ch.adbNotify || ch.adbNotifyDaily) && refresh());
  injectSection();
  refresh();
})();
