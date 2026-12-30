// app do breno: saídas do dia, the app side
// 1. A "notificações" section in configurações turns the 07:00 notification on.
// 2. While it is on, keeps a copy of the saídas of the next 30 days in
//    chrome.storage.local, for background.js to read. It asks the app's own API
//    with the session the app keeps in this browser. Read only.

(() => {
  if (!globalThis.chrome || !chrome.storage || !chrome.runtime) return;
  const API = 'https://api.appdobreno.com.br/v1/app';
  const SECTION_ID = 'adb-notify';
  const DAYS = 30;
  let on = false;

  // the app's theme, which may differ from the computer's
  const theme = () => {
    const [r, g, b] = (getComputedStyle(document.body).backgroundColor.match(/\d+/g) || [29, 31, 35]).map(Number);
    return (r + g + b) / 3 > 128 ? 'light' : 'dark';
  };
  const send = (type) => chrome.runtime.sendMessage({ type, theme: theme() }).catch(() => ({}));
  const token = () => {
    try { return JSON.parse(localStorage.getItem('brenoschool-auth')).state.session.accessToken; } catch { return null; }
  };
  const iso = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

  // ---------- the copy ----------
  let busy = false;
  let again = false;
  async function sync() {
    if (!on) return;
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
      if (on && token()) await chrome.storage.local.set({ adbDue: { at: Date.now(), until: iso(to), items } });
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
    if (on && muts.some((m) => [...m.removedNodes].some((n) => n.nodeType === 1 && (n.matches(DIALOG) || n.querySelector(DIALOG))))) soon();
  }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('visibilitychange', sync); // leaving the tab, or coming back to it
  setInterval(() => document.visibilityState === 'visible' && sync(), 5 * 60000);

  // ---------- settings section ----------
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
    const box = group.cloneNode(false);
    box.removeAttribute('role');
    box.removeAttribute('aria-label');
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'switch');
    // not the radio row's class: it stacks and centres its content
    Object.assign(b.style, { display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: '16px', width: '100%', padding: '14px 16px', margin: '0', background: 'none', border: '0', color: 'inherit', font: 'inherit', fontSize: '16px', fontWeight: '700', textAlign: 'left', cursor: 'pointer' });
    b.innerHTML = '<span><span style="display:block">saídas do dia</span><span style="display:block;font-size:13px;line-height:18px;font-weight:500;opacity:.6">às 07:00, só nos dias com saídas</span></span>' +
      '<span data-track style="flex:0 0 44px;height:24px;border-radius:99px;position:relative;transition:background-color .15s"><span data-knob style="position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:left .15s"></span></span>';
    b.addEventListener('click', async () => {
      await send(on ? 'adb-notify-off' : 'adb-notify-on');
      refresh();
    });
    box.appendChild(b);
    // a callout: what to expect, in three short lines
    const note = document.createElement('div');
    Object.assign(note.style, { margin: '8px 0 0', padding: '14px 16px', borderRadius: '12px', background: 'rgba(128,128,128,0.12)', fontSize: '13px', lineHeight: '19px' });
    note.innerHTML = '<p style="margin:0 0 6px;font-weight:700">você só recebe o aviso nos dias em que há saídas previstas.</p>' +
      '<ul style="margin:0;padding-left:18px;list-style:disc;opacity:.75"><li>vale o que estava lançado na última vez em que você abriu o app neste navegador.</li><li>o navegador precisa estar aberto. se você não estiver no computador às 07:00, o aviso chega quando voltar.</li></ul>';
    const test = document.createElement('button');
    test.type = 'button';
    test.dataset.test = '';
    test.textContent = 'enviar um aviso de teste';
    Object.assign(test.style, { background: 'none', border: '0', padding: '0', margin: '10px 4px 0', color: 'rgb(255, 89, 23)', font: 'inherit', fontSize: '14px', fontWeight: '700', cursor: 'pointer', display: 'block', textAlign: 'left' });
    const help = document.createElement('p');
    help.hidden = true;
    help.style.cssText = 'margin:4px 4px 0;font-size:13px;line-height:18px;opacity:.6';
    help.textContent = 'não chegou? libere o navegador nas notificações do computador.';
    test.addEventListener('click', async () => {
      await sync();
      await send('adb-notify-test');
      help.hidden = false;
    });
    sec.append(h, box, note, test, help);
    (document.getElementById('adb-currency') || model).insertAdjacentElement('afterend', sec);
    paint();
  }

  function paint() {
    const sec = document.getElementById(SECTION_ID);
    if (!sec) return;
    sec.querySelector('[role="switch"]').setAttribute('aria-checked', String(on));
    sec.querySelector('[data-track]').style.background = on ? 'rgb(255, 89, 23)' : 'rgba(128,128,128,0.35)';
    sec.querySelector('[data-knob]').style.left = on ? '23px' : '3px';
    const test = sec.querySelector('[data-test]');
    test.style.display = on ? 'block' : 'none';
  }

  async function refresh() {
    const was = on;
    on = !!(await send('adb-notify-state'))?.on;
    paint();
    if (on && !was) sync();
  }

  new MutationObserver(injectSection).observe(document.body, { childList: true, subtree: true });
  chrome.storage.onChanged.addListener((ch, area) => area === 'local' && ch.adbNotify && refresh());
  injectSection();
  refresh();
})();
