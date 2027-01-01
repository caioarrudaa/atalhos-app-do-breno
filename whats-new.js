// app do breno: what's new
// Tells people about what the extension adds to the app, and that it comes from the
// extension. A window beside the thing, with the thing lit. One for each item of NEWS:
// the page "análise", in the menu; the "horizonte", in the menu, where the simulations
// are; and the list of "cenários", inside the horizonte. "agora não" puts it off: it comes back when the app is opened on another day, up to 3 times in
// all. Opening the thing, from here or not, ends it for good.
//
// Each one keeps its own answer in chrome.storage.sync. The key and the id of "análise"
// are the ones of 1.16.0 and must stay: they are how who already opened the page is not
// told again after an update.
//
// To announce something else later, add it to NEWS, with a key of its own.

(() => {
  const MAX = 3;
  const OV_ID = 'adb-ta-overlay';   // the page of the análise, open
  // key: where the answer is { id, no: times put off, day: of the last one, done: it was opened }
  // target: what is lit, and clicked to open. below: the window goes under it, not to its right
  const NEWS = [
    {
      id: 'analise', key: 'adbNews', target: '#adb-ta-nav', // the menu item, from tag-analysis.js
      found: () => !!document.getElementById(OV_ID),
      title: 'nova página no menu: análise', yes: 'abrir análise',
      text: 'veja seu balanço, custo de vida e diário médio, mês a mês, e quanto custa cada tag.',
      from: 'esta página vem',
    },
    {
      id: 'horizonte', key: 'adbNewsHorizonte', target: 'aside:not([role="dialog"]) nav button[aria-label="horizonte"]', // the app's own menu item
      found: () => location.pathname.startsWith('/saldos/horizonte'), after: 'cenarios', // already there: the next one takes over
      title: 'novo no horizonte: simulações', yes: 'ir para o horizonte',
      text: 'teste uma compra, uma viagem ou um aumento e veja como ficam seus saldos, sem mudar nada no app.',
      from: 'as simulações vêm', many: true,
    },
    {
      id: 'cenarios', key: 'adbNewsCenarios', target: '#adb-s-bar .adb-s-pill', below: true, // the list in the header, from simulations.js
      title: 'crie seu primeiro cenário', yes: 'abrir a lista',
      text: 'um cenário é uma cópia do seu horizonte para simular à vontade. nada muda no app.',
      steps: [
        'clique em <b>atual</b>, aqui em cima, para abrir a lista.',
        'clique em <b>novo cenário</b> e dê um nome. você pode ter até 3.',
        'clique em um dia da tabela para simular movimentações ou mudar a previsão de diário do mês.',
        'compare: a tabela mostra os saldos simulados e a diferença de cada mês para o atual.',
      ],
      from: 'os cenários vêm', many: true,
      next: '#adb-s-bar .adb-s-act:not(:disabled)', // "novo cenário", lit in the list once it opens
    },
  ];
  const ID = 'adb-news';
  const ACCENT = '#FF5917';
  const W = 340, GAP = 18, EDGE = 16;
  const sync = globalThis.chrome && chrome.storage && chrome.storage.sync;
  if (!sync) return;

  const target = n => document.querySelector(n.target);
  const visible = el => { const r = el && el.getBoundingClientRect(); return !!r && r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerWidth; };
  const box = () => document.getElementById(ID);
  let now = null, timer = 0, calm = 0, back = null; // now: the one on screen. n.over: nothing more to do for it in this tab

  function stop(n) { n.over = true; if (now === n) hide(); if (NEWS.every(x => x.over)) clearInterval(timer); }
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
  const read = async n => { const v = (await sync.get(n.key))[n.key]; return v && v.id === n.id ? v : { id: n.id, no: 0, day: '', done: false }; };
  const quiet = v => v.done || v.no >= MAX || v.day >= today(); // nothing to show today
  const write = async (n, change) => { try { const v = await read(n); if (!v.done) await sync.set({ [n.key]: { ...v, ...change(v) } }); } catch { /* the extension was updated under this tab */ } };
  function visited(n) { stop(n); write(n, () => ({ done: true })); }
  function later(n) { stop(n); write(n, v => ({ no: v.no + 1, day: today() })); }
  function hide() {
    const b = box(); now = null; if (!b) return;
    b.remove(); removeEventListener('resize', place); document.removeEventListener('keydown', keys, true);
    if (back && back.isConnected) back.focus({ preventScroll: true });
    back = null;
  }

  // Waits for a quiet moment: the thing on screen, tab in front, nothing open over the app, for about a second.
  // One at a time, in the order of NEWS
  function look() {
    for (const n of NEWS) if (!n.over && n.found && n.found()) visited(n); // found it without us
    if (box()) { if (visible(target(now))) place(); else hide(); return; } // signed out, or in another page: tell it later
    const next = NEWS.find(n => !n.over && visible(target(n)));
    const busy = !next || document.visibilityState !== 'visible' || document.getElementById(OV_ID) || [...document.querySelectorAll('[role="dialog"], .adb-s-menu')].some(visible);
    calm = busy ? 0 : calm + 1;
    if (calm >= 3) { calm = 0; show(next); }
  }

  // Beside the item or under it, with an arrow. Without room there: at the bottom, without the arrow
  function place() {
    const b = box(), n = now && target(now); if (!b || !n) return;
    const r = n.getBoundingClientRect(), [lit, card, arrow] = b.children, w = card.offsetWidth, h = card.offsetHeight;
    const fits = now.below ? r.bottom + GAP + h + EDGE <= innerHeight : r.right + GAP + W + EDGE <= innerWidth;
    const midX = r.left + r.width / 2, midY = r.top + r.height / 2;
    const left = now.below ? Math.max(EDGE, Math.min(midX - w / 2, innerWidth - w - EDGE)) : fits ? r.right + GAP : Math.max(EDGE, (innerWidth - w) / 2);
    const top = !fits ? Math.max(EDGE, innerHeight - h - EDGE) : now.below ? r.bottom + GAP : Math.max(EDGE, Math.min(midY - 56, innerHeight - h - EDGE));
    Object.assign(lit.style, { left: r.left - 4 + 'px', top: r.top - 4 + 'px', width: r.width + 8 + 'px', height: r.height + 8 + 'px' });
    Object.assign(card.style, { left: left + 'px', top: top + 'px' });
    Object.assign(arrow.style, { display: fits ? '' : 'none' }, now.below
      ? { left: Math.max(left + 18, Math.min(midX - 7, left + w - 32)) + 'px', top: top - 7 + 'px' }
      : { left: left - 7 + 'px', top: Math.max(top + 18, Math.min(midY - 7, top + h - 32)) + 'px' });
  }

  function keys(e) {
    const b = box(); if (!b) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); later(now); }
    if (e.key === 'Tab') {
      e.preventDefault(); e.stopPropagation();
      const [yes, no] = b.querySelectorAll('button'); (document.activeElement === yes ? no : yes).focus();
    }
  }

  // the next click, inside what was just opened. The ring goes away with the list
  function point(el) { if (el) { Object.assign(el.style, { outline: `2px solid ${ACCENT}`, outlineOffset: '-2px', borderRadius: '10px' }); el.focus({ preventScroll: true }); } }

  function show(n) {
    const m = (getComputedStyle(document.body).backgroundColor.match(/\d+/g) || [29, 31, 35]).map(Number), dark = (m[0] + m[1] + m[2]) / 3 < 128;
    const bg = dark ? '#26282c' : '#fff', fg = dark ? '#ededee' : '#1d1f23';
    now = n;
    target(n).scrollIntoView({ block: 'nearest' });
    const el = document.createElement('div');
    el.id = ID; el.dataset.news = n.id;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', ID + '-t'); el.setAttribute('aria-describedby', ID + '-d');
    el.style.cssText = `position:fixed;inset:0;z-index:2147483000;color:${fg};font-family:${getComputedStyle(document.body).fontFamily.replace(/"/g, "'")};`;
    const button = (label, css) => `<button type="button" style="display:block;width:100%;box-sizing:border-box;padding:11px;border:0;border-radius:999px;font:inherit;font-size:15px;font-weight:700;cursor:pointer;${css}">${label}</button>`;
    // the dark around the item is the shadow of the box that lights it
    el.innerHTML = `
      <div data-lit title="${n.yes}" style="position:absolute;border-radius:${n.below ? 999 : 12}px;box-shadow:0 0 0 2px ${ACCENT},0 0 0 200vmax rgba(0,0,0,.55);cursor:pointer"></div>
      <div style="position:absolute;width:${W}px;max-width:calc(100vw - ${EDGE * 2}px);max-height:calc(100vh - ${EDGE * 2}px);overflow:auto;box-sizing:border-box;padding:20px;border-radius:16px;background:${bg};box-shadow:0 12px 32px rgba(0,0,0,.3)">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;font-size:13px;line-height:18px;font-weight:700"><img src="${chrome.runtime.getURL('icons/icon48.png')}" alt="" width="24" height="24" style="display:block;border-radius:6px"><span>novidade da extensão</span></div>
        <div id="${ID}-t" style="font-size:20px;line-height:26px;font-weight:700;margin-bottom:8px">${n.title}</div>
        <div id="${ID}-d" style="font-size:15px;line-height:22px">
          <p style="margin:0 0 12px;opacity:.8">${n.text}</p>${n.steps ? `
          <ol style="margin:0 0 14px;padding:0 0 0 20px;list-style:decimal;font-size:14px;line-height:20px">${n.steps.map(x => `<li style="margin:0 0 6px;padding-left:4px">${x}</li>`).join('')}</ol>` : ''}
          <p style="margin:0 0 18px;padding:10px 12px;border-radius:10px;font-size:13px;line-height:19px;background:${dark ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.05)'}">${n.from} da extensão <b>Atalhos para o app do breno</b>, que você instalou no navegador, e não ${n.many ? 'fazem' : 'faz'} parte do app do breno.</p>
        </div>
        ${button(n.yes, `background:${ACCENT};color:#fff;`)}${button('agora não', `margin-top:6px;background:none;color:${fg};`)}
      </div>
      <div style="position:absolute;width:14px;height:14px;transform:rotate(45deg);border-radius:2px;background:${bg}"></div>`;
    const [yes, no] = el.querySelectorAll('button'), open = () => { visited(n); const x = target(n); if (x) x.click(); if (n.next) point(document.querySelector(n.next)); };
    yes.addEventListener('click', open); el.querySelector('[data-lit]').addEventListener('click', open); no.addEventListener('click', () => later(n));
    // a click on the dark does nothing: it may have been meant for the app, just before this opened
    back = document.activeElement;
    document.body.appendChild(el);
    addEventListener('resize', place); document.addEventListener('keydown', keys, true);
    place();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    yes.focus({ preventScroll: true });
  }

  // answered in another tab
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area === 'sync') for (const n of NEWS) { const v = ch[n.key] && ch[n.key].newValue; if (v && v.id === n.id && quiet(v)) stop(n); }
  });
  // opened without us on a day when the window is not due counts too
  document.addEventListener('click', e => { for (const n of NEWS) if (e.target.closest && e.target.closest(n.target)) visited(n); }, true);
  Promise.all(NEWS.map(n => read(n).then(v => { n.done = v.done; n.over ||= quiet(v); }))).then(() => {
    for (const n of NEWS) if (n.after && NEWS.find(x => x.id === n.after).done) n.over = true; // knows the scenarios: no need to be taken there
    if (!NEWS.every(n => n.over)) timer = setInterval(look, 400);
  }).catch(() => {});
})();
