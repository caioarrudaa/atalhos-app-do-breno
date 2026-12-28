// app do breno: what's new
// Tells people who already use the extension that the menu has a new page, "análise",
// and that the page comes from the extension, not from the app. A window beside the
// menu item, with the item lit. "agora não" puts it off: it comes back when the app is
// opened on another day, up to 3 times in all. Opening the page, from here or from the
// menu, ends it for good. The answers are kept in chrome.storage.sync.
//
// To announce something else later, change NEWS and the texts in show().

(() => {
  const KEY = 'adbNews';            // { id, no: times put off, day: of the last one, done: the page was opened }
  const NEWS = 'analise';
  const MAX = 3;
  const NAV_ID = 'adb-ta-nav';      // the menu item, from tag-analysis.js
  const OV_ID = 'adb-ta-overlay';   // its page, open
  const ID = 'adb-news';
  const ACCENT = '#FF5917';
  const W = 340, GAP = 18, EDGE = 16;
  const sync = globalThis.chrome && chrome.storage && chrome.storage.sync;
  if (!sync) return;

  const nav = () => document.getElementById(NAV_ID);
  const visible = el => { const r = el && el.getBoundingClientRect(); return !!r && r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerWidth; };
  const box = () => document.getElementById(ID);
  let over = false, timer = 0, calm = 0, back = null;

  function stop() { over = true; clearInterval(timer); hide(); }
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
  const read = async () => { const v = (await sync.get(KEY))[KEY]; return v && v.id === NEWS ? v : { id: NEWS, no: 0, day: '', done: false }; };
  const quiet = v => v.done || v.no >= MAX || v.day >= today(); // nothing to show today
  const write = async change => { try { const v = await read(); if (!v.done) await sync.set({ [KEY]: { ...v, ...change(v) } }); } catch { /* the extension was updated under this tab */ } };
  function visited() { stop(); write(() => ({ done: true })); }
  function later() { stop(); write(v => ({ no: v.no + 1, day: today() })); }
  function hide() {
    const b = box(); if (!b) return;
    b.remove(); removeEventListener('resize', place); document.removeEventListener('keydown', keys, true);
    if (back && back.isConnected) back.focus({ preventScroll: true });
    back = null;
  }

  // Waits for a quiet moment: menu on screen, tab in front, no window of the app open, for about a second
  function look() {
    if (document.getElementById(OV_ID)) return visited(); // found the page without us
    if (box()) { if (visible(nav())) place(); else hide(); return; } // signed out, or the menu is gone: tell it later
    const busy = document.visibilityState !== 'visible' || !visible(nav()) || [...document.querySelectorAll('[role="dialog"]')].some(visible);
    calm = busy ? 0 : calm + 1;
    if (calm >= 3) { calm = 0; show(); }
  }

  // Beside the item, with an arrow. On a narrow window there is no room there: at the bottom, without it
  function place() {
    const b = box(), n = nav(); if (!b || !n) return;
    const r = n.getBoundingClientRect(), [lit, card, arrow] = b.children, side = r.right + GAP + W + EDGE <= innerWidth;
    Object.assign(lit.style, { left: r.left - 4 + 'px', top: r.top - 4 + 'px', width: r.width + 8 + 'px', height: r.height + 8 + 'px' });
    const h = card.offsetHeight, mid = r.top + r.height / 2, top = side ? Math.max(EDGE, Math.min(mid - 56, innerHeight - h - EDGE)) : Math.max(EDGE, innerHeight - h - EDGE);
    Object.assign(card.style, { left: side ? r.right + GAP + 'px' : Math.max(EDGE, (innerWidth - card.offsetWidth) / 2) + 'px', top: top + 'px' });
    Object.assign(arrow.style, { display: side ? '' : 'none', left: r.right + GAP - 7 + 'px', top: Math.max(top + 18, Math.min(mid - 7, top + h - 32)) + 'px' });
  }

  function keys(e) {
    const b = box(); if (!b) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); later(); }
    if (e.key === 'Tab') {
      e.preventDefault(); e.stopPropagation();
      const [yes, no] = b.querySelectorAll('button'); (document.activeElement === yes ? no : yes).focus();
    }
  }

  function show() {
    const m = (getComputedStyle(document.body).backgroundColor.match(/\d+/g) || [29, 31, 35]).map(Number), dark = (m[0] + m[1] + m[2]) / 3 < 128;
    const bg = dark ? '#26282c' : '#fff', fg = dark ? '#ededee' : '#1d1f23';
    nav().scrollIntoView({ block: 'nearest' });
    const el = document.createElement('div');
    el.id = ID;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', ID + '-t'); el.setAttribute('aria-describedby', ID + '-d');
    el.style.cssText = `position:fixed;inset:0;z-index:2147483000;color:${fg};font-family:${getComputedStyle(document.body).fontFamily.replace(/"/g, "'")};`;
    const button = (label, css) => `<button type="button" style="display:block;width:100%;box-sizing:border-box;padding:11px;border:0;border-radius:999px;font:inherit;font-size:15px;font-weight:700;cursor:pointer;${css}">${label}</button>`;
    // the dark around the item is the shadow of the box that lights it
    el.innerHTML = `
      <div data-lit title="abrir análise" style="position:absolute;border-radius:12px;box-shadow:0 0 0 2px ${ACCENT},0 0 0 200vmax rgba(0,0,0,.55);cursor:pointer"></div>
      <div style="position:absolute;width:${W}px;max-width:calc(100vw - ${EDGE * 2}px);max-height:calc(100vh - ${EDGE * 2}px);overflow:auto;box-sizing:border-box;padding:20px;border-radius:16px;background:${bg};box-shadow:0 12px 32px rgba(0,0,0,.3)">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;font-size:13px;line-height:18px;font-weight:700"><img src="${chrome.runtime.getURL('icons/icon48.png')}" alt="" width="24" height="24" style="display:block;border-radius:6px"><span>novidade da extensão</span></div>
        <div id="${ID}-t" style="font-size:20px;line-height:26px;font-weight:700;margin-bottom:8px">nova página no menu: análise</div>
        <div id="${ID}-d" style="font-size:15px;line-height:22px">
          <p style="margin:0 0 12px;opacity:.8">veja seu balanço, custo de vida e diário médio, mês a mês, e quanto custa cada tag.</p>
          <p style="margin:0 0 18px;padding:10px 12px;border-radius:10px;font-size:13px;line-height:19px;background:${dark ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.05)'}">esta página vem da extensão <b>Atalhos para o app do breno</b>, que você instalou no Chrome. ela não faz parte do app do breno.</p>
        </div>
        ${button('abrir análise', `background:${ACCENT};color:#fff;`)}${button('agora não', `margin-top:6px;background:none;color:${fg};`)}
      </div>
      <div style="position:absolute;width:14px;height:14px;transform:rotate(45deg);border-radius:2px;background:${bg}"></div>`;
    const [yes, no] = el.querySelectorAll('button'), open = () => { visited(); const n = nav(); if (n) n.click(); };
    yes.addEventListener('click', open); el.querySelector('[data-lit]').addEventListener('click', open); no.addEventListener('click', later);
    // a click on the dark does nothing: it may have been meant for the app, just before this opened
    back = document.activeElement;
    document.body.appendChild(el);
    addEventListener('resize', place); document.addEventListener('keydown', keys, true);
    place();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    yes.focus({ preventScroll: true });
  }

  // answered in another tab
  chrome.storage.onChanged.addListener((ch, area) => { if (area === 'sync' && ch[KEY] && ch[KEY].newValue && ch[KEY].newValue.id === NEWS && quiet(ch[KEY].newValue)) stop(); });
  // the page opened from the menu on a day when the window is not due counts too
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#' + NAV_ID)) visited(); }, true);
  read().then(v => { if (!over && !quiet(v)) timer = setInterval(look, 400); }).catch(() => {});
})();
