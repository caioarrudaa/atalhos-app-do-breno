// app do breno: análise. Pieces used by the general page (overview.js) and by the tag page (page.js)
// the app's movement types, with its own icons and colours
const TYPES = {
  E: { label: 'entradas', color: '#529952', paths: [['M8 0C12.4183 3.69692e-07 16 3.58172 16 8C16 12.4183 12.4183 16 8 16C3.58172 16 3.86258e-07 12.4183 0 8C3.69692e-07 3.58172 3.58172 3.86258e-07 8 0ZM6 8.55469V5H4V12H11V10H7.45703L12.2676 5.17285L10.8398 3.75293L6 8.55469Z']] },
  S: { label: 'saídas', color: '#E62D2D', paths: [['M8 0C12.4183 -3.86258e-07 16 3.58172 16 8C16 12.4183 12.4183 16 8 16C3.58172 16 3.86258e-07 12.4183 0 8C-3.86258e-07 3.58172 3.58172 3.86258e-07 8 0ZM5 4V6H8.54297L3.73242 10.8271L5.16016 12.2471L10 7.44531V11H12V4H5Z']] },
  D: { label: 'diários', color: '#EC4899', paths: [['M8 6L8.2041 6.01074C9.21278 6.113 10 6.96435 10 8C10 9.10457 9.10457 10 8 10H7V6H8Z'], ['M8 0C12.4183 -3.86258e-07 16 3.58172 16 8C16 12.4183 12.4183 16 8 16C3.58172 16 3.86258e-07 12.4183 0 8C6.44552e-07 3.58172 3.58172 3.86258e-07 8 0ZM5 4V12H8L8.20605 11.9951C10.3194 11.8879 12 10.14 12 8C12 5.79086 10.2091 4 8 4H5Z', 1]] },
  X: { label: 'economias', color: '#84CC16', paths: [['M8 0C12.4183 0 16 3.58172 16 8C16 12.4183 12.4183 16 8 16C3.58172 16 0 12.4183 0 8C0 3.58172 3.58172 0 8 0ZM5 4V12H11V10H7V9H10V7H7V6H11V4H5Z', 1]] },
  C: { label: 'gastos com cartão', color: '#7C3AED', paths: [['M8 0C12.4183 7.39383e-07 16 3.58172 16 8C16 12.4183 12.4183 16 8 16C3.58172 16 7.72516e-07 12.4183 0 8C7.39384e-07 3.58172 3.58172 7.72516e-07 8 0ZM8 4C5.79086 4 4 5.79086 4 8C4 10.2091 5.79086 12 8 12H10V10H8C6.89543 10 6 9.10457 6 8C6 6.89543 6.89543 6 8 6H10V4H8Z', 1]] },
};
const icon = (t, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 16 16" aria-hidden="true">${TYPES[t].paths.map(([d, eo]) => `<path ${eo ? 'fill-rule="evenodd" clip-rule="evenodd"' : ''} d="${d}" fill="${TYPES[t].color}"/>`).join('')}</svg>`;
const pad2 = n => String(n).padStart(2, '0');
// today where the user is, not in UTC: at 22h in Brazil the UTC date is already tomorrow
const localToday = () => { const n = new Date(); return `${n.getFullYear()}-${pad2(n.getMonth() + 1)}-${pad2(n.getDate())}`; };

// set once, when the data arrives: whose data it is, and the last day that was read
let account = '', loadedTo = '';
// what is about the user's tags is kept per account, so two people in one browser do not mix. The rest (period, order, options) is shared
const PER_ACCOUNT = ['groups', 'win', 'dmsem', 'sel'];
const lsKey = k => 'tagdash.' + (PER_ACCOUNT.includes(k) ? account + '.' : '') + k;
function setData(d) {
  account = d.account; loadedTo = d.until;
  // kept before accounts were apart: goes to the account that has those tags
  const old = PER_ACCOUNT.map(k => [k, localStorage.getItem('tagdash.' + k)]).filter(([, v]) => v !== null);
  if (!old.some(([k, v]) => k !== 'sel' && d.tags.some(t => v.includes(t.id)))) return;
  old.forEach(([k, v]) => { if (localStorage.getItem(lsKey(k)) === null) localStorage.setItem(lsKey(k), v); localStorage.removeItem('tagdash.' + k); });
}

const stampText = D => `atualizado às ${D.pulledAt}${D.checking ? ' · conferindo novidades' : ''}`;
// a line at the foot of the page, for what the user needs to know without losing the screen. No text: takes it away
function notice(text, label, run) {
  document.getElementById('notice')?.remove(); if (!text) return;
  const el = Object.assign(document.createElement('div'), { id: 'notice', className: 'notice' }), p = document.createElement('p');
  el.setAttribute('role', 'status'); p.textContent = text; el.append(p);
  const button = (t, f, cls) => { const b = Object.assign(document.createElement('button'), { textContent: t, className: cls }); b.onclick = () => { el.remove(); if (f) f(); }; el.append(b); };
  if (label) button(label, run, 'do');
  button('fechar', null, 'no'); document.body.append(el);
}

const INFO = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v5" stroke-linecap="round"/><circle cx="12" cy="7.8" r="1.1" fill="currentColor" stroke="none"/></svg>';
// a line of the explanation is text, or [mark, text]: the mark is what the reader sees on the chart
const info = (label, title, ...ps) => `<span class="info" tabindex="0" role="note" aria-label="${label}">${INFO}<span class="infotip"><b>${title}</b>${ps.filter(Boolean).map(p => Array.isArray(p) ? `<span class="ip key"><i class="km">${p[0]}</i><span>${p[1]}</span></span>` : `<span class="ip">${p}</span>`).join('')}</span></span>`;
const DASHED = '<i class="sw" style="border-top:2px dashed #FF5917"></i>';
// the tag shape, dashed: movements with no tag
const NOTAGICO = '<svg class="notag" viewBox="0 0 17 12" aria-hidden="true"><path d="M2.500 .75H11.800L16 6L11.800 11.250H2.500Q1 11.250 1 9.750V2.250Q1 .75 2.500 .75Z" fill="none" stroke="currentColor" stroke-width="1.200" stroke-dasharray="2.400 1.800"/></svg>';

// order of the tag lists: one choice for the groups, one for the tags inside each group, kept in this browser
const tagSort = (() => {
  const get = k => { try { return JSON.parse(localStorage.getItem('tagdash.' + k)) === 'az' ? 'az' : 'val'; } catch { return 'val'; } };
  // the emoji in front of a name does not count: "🏦 Banco" is sorted under B
  const key = s => s.replace(/^[^\p{L}\p{N}]+/u, '');
  const az = (a, b) => key(a).localeCompare(key(b), 'pt-BR', { sensitivity: 'base', numeric: true });
  const by = (k, name, val) => (p, q) => get(k) === 'az' ? az(name(p), name(q)) : val(q) - val(p) || az(name(p), name(q));
  const CK = '<svg class="ck" viewBox="0 0 24 24" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5L10 17L19 7"/></svg>';
  const DOWN = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>';
  const block = (k, title) => `<div class="sh">${title}</div>` + [['val', 'maior valor'], ['az', 'ordem alfabética']].map(([v, l]) => `<button data-sort="${k}:${v}" aria-pressed="${get(k) === v}"><span>${l}</span>${get(k) === v ? CK : ''}</button>`).join('');
  let open = false;
  const html = () => `<span class="sortwrap"><button class="sortbtn" data-sortopen="1" aria-expanded="${open}">ordenar${DOWN}</button><div class="sortmenu ${open ? 'show' : ''}">${block('sortg', 'grupos')}${block('sortt', 'tags em cada grupo')}</div></span>`;
  // both lists redraw through the callbacks, so the two pages always agree
  const redraw = [];
  const paint = () => redraw.forEach(f => f());
  document.addEventListener('click', e => {
    const s = e.target.closest('[data-sort]'), o = e.target.closest('[data-sortopen]');
    if (s) { const [k, v] = s.dataset.sort.split(':'); localStorage.setItem('tagdash.' + k, JSON.stringify(v)); paint(); }
    else if (o) { open = !open; paint(); }
    else if (open && !e.target.closest('.sortmenu')) { open = false; paint(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { open = false; paint(); } });
  return { az, by, html, onChange: f => redraw.push(f) };
})();

// the app's dashed "D": previsão de diário
const PREVICO = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" fill="#EC4899"><path d="M8 0a8 8 0 0 1 0 16v-1.500a6.500 6.500 0 0 0 0-13V0Z"/><circle cx="5.500" cy="14.750" r="1"/><circle cx="2" cy="11.750" r="1"/><circle cx="1" cy="8" r="1"/><circle cx="2" cy="4.250" r="1"/><circle cx="5.500" cy="1.250" r="1"/><path fill-rule="evenodd" d="M8 4a4 4 0 0 1 0 8H5V4h3ZM7 10h1a2 2 0 0 0 0-4H7v4Z"/></svg>';
// little pictures of what is on the charts, for "como ler"
const MARK = {
  line: '<svg viewBox="0 0 18 18"><path d="M1 9H17" stroke="#FF5917" stroke-width="2" stroke-dasharray="4 3"/></svg>',
  dots: '<svg viewBox="0 0 18 18"><path d="M1 9H17" style="stroke:var(--text)" stroke-width="2" stroke-dasharray="2 3"/></svg>',
  bar: c => `<svg viewBox="0 0 18 18"><path d="M4 17V5Q4 2 7 2H11Q14 2 14 5V17Z" fill="${c}"/></svg>`,
  pale: (c, down) => `<svg viewBox="0 0 18 18"><path d="${down ? 'M2.500 2.500V12Q2.500 15 5.500 15H12.500Q15.500 15 15.500 12V2.500Z' : 'M2.500 16.500V5Q2.500 2 5.500 2H12.500Q15.500 2 15.500 5V16.500Z'}" fill="${c}" fill-opacity=".2" stroke="${c}" stroke-opacity=".6"/></svg>`,
  part: over => `<svg viewBox="0 0 18 18"><path d="M1.500 17V${over ? 11 : 4}Q1.500 ${over ? 9 : 2} 3.500 ${over ? 9 : 2}H14.500Q16.500 ${over ? 9 : 2} 16.500 ${over ? 11 : 4}V17Z" fill="#529952" fill-opacity=".2" stroke="#529952" stroke-opacity=".6"/><path d="M6 17V${over ? 3 : 10}Q6 ${over ? 1 : 8} 8 ${over ? 1 : 8}H10Q12 ${over ? 1 : 8} 12 ${over ? 3 : 10}V17Z" fill="#84CC16"/></svg>`,
  stack: '<svg viewBox="0 0 18 18"><path d="M1 17V13L17 12V17Z" fill="#E62D2D" fill-opacity=".45"/><path d="M1 13V9L17 7V12Z" fill="#EC4899" fill-opacity=".45"/><path d="M1 9V5L17 2V7Z" fill="#7C3AED" fill-opacity=".45"/></svg>',
  bars: '<svg viewBox="0 0 18 18"><path d="M4 12H14V17H4Z" fill="#E62D2D"/><path d="M4 7H14V11H4Z" fill="#EC4899"/><path d="M4 6V4Q4 2 6 2H12Q14 2 14 4V6Z" fill="#7C3AED"/></svg>',
  up: '<svg viewBox="0 0 18 18"><path d="M1 13L7 7L11 10L17 3" fill="none" stroke="#529952" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  // the bar of "já pago até hoje": the full part, or the empty one
  paid: full => `<svg viewBox="0 0 18 18"><rect x=".75" y="5.250" width="16.500" height="7.500" rx="3.750" fill="none" stroke="#FF5917" stroke-width="1.500" stroke-opacity=".45"/>${full ? '<rect x="3" y="7.500" width="8" height="3" rx="1.500" fill="#FF5917"/>' : ''}</svg>`,
  pct: '<b class="kp">%</b>', eq: '<b class="kp">=</b>', type: t => icon(t, ''), prev: PREVICO.replace('class="ico" ', ''), num: '<b class="kp">+/−</b>', ghost: '<svg viewBox="0 0 18 18"><rect x="3" y="2" width="12" height="15" rx="2" fill="none" stroke="currentColor" stroke-dasharray="3 2"/></svg>',
};

// calendar for every date field (.dt: a typed date, a button and a hidden .dval with the ISO date).
// The browser's own calendar follows the browser's language and cannot be styled.
// Two fields side by side are a range: the days between are shaded, and the first date leads to the second
(() => {
  const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const iso = d => d.toISOString().slice(0, 10), utc = s => new Date(s + 'T00:00:00Z');
  const addD = (s, n) => { const d = utc(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  // same day n months away, or the last day of that month
  const addM = (s, n) => { const y = +s.slice(0, 4), m = +s.slice(5, 7) - 1 + n, last = new Date(Date.UTC(y, m + 1, 0)); return iso(new Date(Date.UTC(y, m, Math.min(+s.slice(8), last.getUTCDate())))); };
  const V = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const el = document.createElement('div');
  el.className = 'dpick'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'escolher data');
  document.body.appendChild(el);
  // the field, the day in focus, the first month on screen, and the side (0 or 1) whose month is being chosen
  let dt = null, cur = '', left = '', months = false, side = 0;
  const shown = () => matchMedia('(min-width: 720px)').matches ? 2 : 1; // two months side by side where they fit
  const first = d => d.slice(0, 8) + '01';
  const reveal = () => { const c = first(cur), n = shown() - 1; if (c < left) left = c; else if (c > addM(left, n)) left = addM(c, -n); };
  const val = () => dt.querySelector('.dval'), txt = () => dt.querySelector('input[type=text]');
  const pair = () => [...dt.closest('.rf, .period').querySelectorAll('.dt')];
  function draw(focus) {
    const today = localToday(), sel = val().value, [a, b] = pair().map(x => x.querySelector('.dval').value), n = shown(), range = a && b && a < b;
    const title = (label, tip, i) => `<button type="button" class="dpt" data-view="${i}" aria-expanded="${months}" title="${tip}">${label}${V('M7 10l5 5 5-5')}</button>`;
    const prev = l => `<button type="button" class="dpn" data-go="-1" aria-label="${l}">${V('M14.500 6.500L9 12l5.500 5.500')}</button>`, next = l => `<button type="button" class="dpn" data-go="1" aria-label="${l}">${V('M9.500 6.500L15 12l-5.500 5.500')}</button>`;
    const month = i => {
      const m1 = addM(left, i), mz = addD(addM(m1, 1), -1), lead = utc(m1).getUTCDay(), len = +mz.slice(8), t = title(`${MES[+m1.slice(5, 7) - 1]} ${m1.slice(0, 4)}`, 'escolher mês e ano', i), P = prev('mês anterior'), N = next('próximo mês');
      const day = d => { const on = d === a || d === b, c = [on && 'on', range && d >= a && d <= b && 'in', range && (d === a || d === m1) && 'first', range && (d === b || d === mz) && 'last', d === today && 'today'];
        return `<button type="button" data-d="${d}" tabindex="${d === cur ? 0 : -1}" class="${c.filter(Boolean).join(' ')}" aria-label="${DIA[utc(d).getUTCDay()]}, ${+d.slice(8)} de ${MES[+d.slice(5, 7) - 1]} de ${d.slice(0, 4)}"${d === sel ? ' aria-current="date"' : ''}><span>${+d.slice(8)}</span></button>`; };
      return `<div class="dpc"><div class="dph">${n === 1 ? t + P + N : i ? '<i></i>' + t + N : P + t + '<i></i>'}</div><div class="dpg">${DIA.map(d => `<abbr title="${d}">${d.slice(0, 3)}</abbr>`).join('')}${Array.from({ length: 42 }, (_, k) => k < lead || k >= lead + len ? '<i></i>' : day(addD(m1, k - lead))).join('')}</div></div>`;
    };
    el.classList.toggle('two', n === 2);
    if (months) { const y = cur.slice(0, 4);
      el.innerHTML = `<div class="dph">${title(y, 'voltar aos dias', side)}${prev('ano anterior')}${next('próximo ano')}</div><div class="dpm">${MES.map((name, i) => { const ym = y + '-' + pad2(i + 1); return `<button type="button" data-m="${i}" class="${[a, b].some(d => d && d.slice(0, 7) === ym) ? 'on' : ''}${today.slice(0, 7) === ym ? ' today' : ''}" aria-label="${name} de ${y}">${name.slice(0, 3)}</button>`; }).join('')}</div>`;
    } else el.innerHTML = `<div class="dpcs">${month(0)}${n === 2 ? month(1) : ''}</div>`;
    el.insertAdjacentHTML('beforeend', `<div class="dpf"><span>${pair().indexOf(dt) ? 'escolha a data final' : 'escolha a data inicial'}</span><button type="button" data-today>hoje</button></div>`);
    if (focus) (el.querySelector(typeof focus === 'string' ? focus : months ? `[data-m="${+cur.slice(5, 7) - 1}"]` : `[data-d="${cur}"]`) || el).focus({ preventScroll: true });
  }
  function place() {
    if (!dt) return; const r = (shown() === 2 ? pair()[0] : dt).getBoundingClientRect(), // two months stay put from one date to the other
      w = el.offsetWidth, h = el.offsetHeight;
    if (!r.width || r.bottom < 0 || r.top > innerHeight) return close(); // the field is gone from the screen
    const under = r.bottom + 6, over = r.top - 6 - h;
    el.style.left = Math.max(8, Math.min(r.left, document.documentElement.clientWidth - w - 8)) + 'px';
    el.style.top = (under + h <= innerHeight - 8 ? under : over >= 8 ? over : Math.max(8, innerHeight - h - 8)) + 'px';
  }
  function open(field, focus, stay) {
    const going = !!dt; dt = field; months = false;
    const [a, b] = pair().map(x => x.querySelector('.dval').value), n = shown() - 1; cur = val().value || a || localToday();
    // the end of the range goes on the right, so the past shows before the future; the start is always in view
    if (!going) { left = addM(first(b || a || localToday()), -n); if (a && first(a) < left) left = first(a); }
    // after the first date is picked the months stay where they are, even when the second date is far away
    if (stay && a && (first(cur) < left || first(cur) > addM(left, n))) cur = a;
    reveal(); el.hidden = false; draw(focus); place();
  }
  function close(back) { if (!dt) return; const d = dt; dt = null; el.hidden = true; if (back) d.querySelector('.dcal').focus({ preventScroll: true }); }
  function pick(d) {
    const all = pair(), next = all[all.indexOf(dt) + 1], v = val();
    v.value = d; txt().value = d.split('-').reverse().join('/'); v.dispatchEvent(new Event('change', { bubbles: true }));
    if (next) open(next, true, true); else close(true);
  }
  el.addEventListener('click', e => {
    e.stopPropagation(); // a click here is not a click outside the menu below
    const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
    if (s.d) return pick(s.d);
    if ('today' in s) return pick(localToday());
    if ('view' in s) { months = !months; if (months) { side = +s.view; cur = addM(left, side); } draw(months ? '[data-view]' : `[data-view="${side}"]`); }
    else if (s.go) { cur = addM(cur, s.go * (months ? 12 : 1)); if (months) left = addM(left, s.go * 12); else { left = addM(left, +s.go); reveal(); } draw(`[data-go="${s.go}"]`); }
    else if (s.m) { cur = addM(cur, s.m - (+cur.slice(5, 7) - 1)); left = addM(first(cur), -side); months = false; draw(true); }
    place();
  });
  document.addEventListener('click', e => {
    const c = e.target.closest('.dcal'), t = e.target.closest('.dt input[type=text]');
    if (c) { e.preventDefault(); const f = c.closest('.dt'); if (dt === f) close(); else open(f, true); }
    else if (t && dt !== t.closest('.dt') && matchMedia('(pointer: fine)').matches) open(t.closest('.dt')); // on a phone the keyboard needs the room
  }, true); // before the menu, which keeps its clicks to itself
  document.addEventListener('pointerdown', e => { if (dt && !el.contains(e.target) && !dt.contains(e.target)) close(); }, true);
  document.addEventListener('focusin', e => { if (dt && !el.contains(e.target) && !dt.contains(e.target)) close(); });
  // a date typed while the calendar is open shows on it
  document.addEventListener('input', e => { if (!dt || e.target !== txt()) return; const m = e.target.value.match(/^(\d\d)\/(\d\d)\/(\d{4})$/), d = m && new Date(Date.UTC(+m[3], m[2] - 1, +m[1])); if (d && +m[3] >= 1900 && d.getUTCDate() === +m[1] && d.getUTCMonth() === m[2] - 1) { cur = iso(d); val().value = cur; months = false; reveal(); draw(); } });
  document.addEventListener('keydown', e => {
    if (!dt) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return close(true); }
    if (e.target === txt()) { if (e.key === 'ArrowDown') { e.preventDefault(); draw(true); } else if (e.key === 'Enter') close(); return; }
    if (!e.target.dataset.d) return;
    const k = { ArrowLeft: () => addD(cur, -1), ArrowRight: () => addD(cur, 1), ArrowUp: () => addD(cur, -7), ArrowDown: () => addD(cur, 7), PageUp: () => addM(cur, -1), PageDown: () => addM(cur, 1), Home: () => addD(cur, -utc(cur).getUTCDay()), End: () => addD(cur, 6 - utc(cur).getUTCDay()) }[e.key];
    if (k) { e.preventDefault(); cur = k(); reveal(); draw(true); }
  }, true);
  window.addEventListener('resize', () => { if (!dt) return; reveal(); draw(); place(); }); window.addEventListener('scroll', place, true);
})();

// custom period: one date range, kept in this browser and used by both pages
const customPeriod = (() => {
  const KEY = 'tagdash.range', iso = /^\d{4}-\d\d-\d\d$/;
  const get = () => { try { const r = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(r) && iso.test(r[0]) && iso.test(r[1]) && r[0] <= r[1] && r[1] <= loadedTo ? r : null; } catch { return null; } };
  const br = d => d ? d.split('-').reverse().join('/') : '';
  const parse = t => { const m = t.trim().match(/^(\d\d?)\/(\d\d?)\/(\d{4})$/); if (!m || +m[3] < 1900) return null; const d = new Date(Date.UTC(+m[3], m[2] - 1, +m[1])); return d.getUTCDate() === +m[1] && d.getUTCMonth() === m[2] - 1 ? d.toISOString().slice(0, 10) : null; };
  const monthEnd = d => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 0)).toISOString().slice(0, 10);
  // true when the range starts or ends in the middle of a month
  const cuts = () => { const r = get(); return !!r && (r[0].slice(8) !== '01' || r[1] !== monthEnd(r[1])); };
  const label = () => { const r = get(); return r ? `${br(r[0])} - ${br(r[1])}` : ''; };
  const CAL = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V9h14v11z"/></svg>';
  const CK = '<svg class="ck" viewBox="0 0 24 24" fill="none" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500L10 17L19 7"/></svg>';
  const field = (n, name, v) => `<label>${name}<span class="dt"><input type="text" class="rtxt" data-n="${n}" value="${br(v)}" placeholder="dd/mm/aaaa" inputmode="numeric" maxlength="10" autocomplete="off"><button type="button" class="dcal" aria-label="abrir calendário">${CAL}</button><input type="hidden" class="dval" data-n="${n}" value="${v}"></span></label>`;
  const html = (on, today) => { const r = get() || [today.slice(0, 8) + '01', today];
    return `<button data-rangeopen="1" aria-expanded="${on}"><span class="n">período personalizado</span>${on ? CK : '<span style="width:18px"></span>'}</button><div class="rangebox" ${on ? '' : 'hidden'}><div class="rf">${field(0, 'de', r[0])}${field(1, 'até', r[1])}</div><p class="rerr" role="alert"></p><button class="rapply" data-rangeapply="1">aplicar</button></div>`; };
  function bind(menu, apply) {
    const box = () => menu.querySelector('.rangebox'), txt = n => box().querySelector(`.rtxt[data-n="${n}"]`);
    const go = () => { const r = [parse(txt(0).value), parse(txt(1).value)], err = box().querySelector('.rerr');
      err.textContent = !r[0] || !r[1] ? 'preencha as duas datas no formato dd/mm/aaaa' : r[1] < r[0] ? 'a data final vem antes da inicial' : r[1] > loadedTo ? `a análise só vai até ${br(loadedTo)}` : '';
      if (err.textContent) return; localStorage.setItem(KEY, JSON.stringify(r)); menu.classList.remove('show'); apply(); };
    menu.addEventListener('click', e => {
      if (e.target.closest('[data-rangeapply]')) { e.stopPropagation(); return go(); }
      const o = e.target.closest('[data-rangeopen]');
      if (o) { box().hidden = !box().hidden; o.setAttribute('aria-expanded', !box().hidden); if (!box().hidden) txt(0).focus(); }
      if (o || e.target.closest('.rangebox')) e.stopPropagation(); // the menu stays open while the dates are chosen
    });
    menu.addEventListener('input', e => { const t = e.target; if (!t.matches('.rtxt') || (e.inputType || '').startsWith('delete')) return;
      if (t.selectionStart !== t.value.length) return;
      const d = t.value.replace(/\D/g, '').slice(0, 8); if (!/\/\d?\//.test(t.value)) t.value = d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; });
    menu.addEventListener('change', e => { const t = e.target; if (t.matches('.dval') && t.value) txt(t.dataset.n).value = br(t.value); else if (t.matches('.rtxt')) { const v = parse(t.value); if (v) box().querySelector(`.dval[data-n="${t.dataset.n}"]`).value = v; } });
    menu.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.rtxt')) { e.preventDefault(); go(); } });
  }
  return { get, label, cuts, html, bind, parse };
})();

// the section title, the "grupos" bar and the title of the group being read stay on screen while the table scrolls
const stickyGroups = () => {
  const root = document.documentElement, up = () => {
    const top = [...document.querySelectorAll('header.top')].find(h => h.offsetHeight), bar = [...document.querySelectorAll('.grouphead')].find(h => h.offsetHeight);
    if (!top || !bar) return;
    const h = el => el.getBoundingClientRect().height, list = bar.parentElement, title = list.previousElementSibling, th = getComputedStyle(title).position === 'sticky' ? h(title) : 0, set = (k, v) => root.style.setProperty(k, v + 'px');
    set('--sticky-top', h(top)); set('--sticky-title', th); set('--sticky-bar', h(bar));
    bar.classList.toggle('stuck', list.getBoundingClientRect().top < h(top) + th - 2);
  };
  let f = 0; const ask = () => { f = f || requestAnimationFrame(() => { f = 0; up(); }); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  document.querySelectorAll('header.top').forEach(h => new ResizeObserver(ask).observe(h));
  ['oTags', 'split'].forEach(id => new MutationObserver(ask).observe(document.getElementById(id), { childList: true }));
  up();
};

// ‹ and › when there is no previous or next period: they stay reachable (hover, tab, touch) and say why they are off
const arrowsOff = (ids, why) => ids.forEach(id => {
  const b = document.getElementById(id); let tip = b.querySelector('.arrtip');
  if (!tip) {
    b.insertAdjacentHTML('beforeend', `<span class="arrtip" role="tooltip" id="${id}Tip"></span>`); tip = b.lastElementChild;
    b.parentElement.addEventListener('click', e => { if (e.target.closest(`#${id}`) && b.getAttribute('aria-disabled') === 'true') e.stopPropagation(); }, true);
  }
  tip.textContent = why || '';
  if (why) { b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-describedby', id + 'Tip'); } else { b.removeAttribute('aria-disabled'); b.removeAttribute('aria-describedby'); }
});
// after the last day read there would be only the previsão de diário, with none of the user's recurring movements
const whyNoNext = nextEnd => nextEnd > loadedTo.slice(0, 7) ? `a análise só vai até ${loadedTo.slice(5, 7)}/${loadedTo.slice(0, 4)}.` : '';
const whyNoArrows = g => g === 'c' ? 'as setas só funcionam com mês, trimestre, semestre ou ano. para ver outras datas, mude o período personalizado no menu.' : g === 'all' ? 'todo o período já está na tela, então não há período anterior nem seguinte.' : '';

// ---------- exportar PDF: the browser's print, laid out for paper (see @media print) ----------
// Printing from inside the app's iframe prints the whole app page around it, squeezed.
// So the visible analysis is copied, in the light theme, into a page of our own
// (print.html, same extension origin) that opens in its own tab and prints itself.
const exportPdf = ({ el, draw, kind, name, mark = '', period }) => {
  const root = document.documentElement, theme = root.dataset.theme, when = localToday().split('-').reverse().join('/');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  root.dataset.theme = 'light';
  draw(); // the charts read their colours from the theme
  el.querySelectorAll('input').forEach(n => n.setAttribute('value', n.value)); // typed values are not copied otherwise
  const copy = el.cloneNode(true);
  root.dataset.theme = theme; draw();
  copy.hidden = false;
  copy.querySelector('.printhead').innerHTML = `<div class="ph-k">${name ? kind : 'app do breno'}</div><div class="ph-t">${mark}${esc(name || kind)}</div><div class="ph-s">${esc(period)} · gerado em ${when} · app do breno</div>`;
  const file = name ? `${kind} - ${name.replace(/[\\/:*?"<>|]/g, ' ').trim()}` : kind;
  // the copy goes from this page to that tab, in memory: the browser's storage refuses more than about 5 MB
  const snap = { type: 'adb-ta-print', html: copy.outerHTML, period, kind, tag: name || '', title: `${file} - ${period.replace(/\//g, '-')}` }, tab = window.open('print.html', '_blank');
  if (!tab) return notice('o navegador bloqueou a aba do PDF. libere os pop-ups deste site e tente de novo.');
  const hand = e => { if (e.source !== tab || e.origin !== location.origin || e.data !== 'adb-ta-print-ready') return; removeEventListener('message', hand); tab.postMessage(snap, location.origin); };
  addEventListener('message', hand);
};

// ---------- "configurações avançadas" of a tag ----------
// Where the app counts the movements of a tag, in the order the content script sends them.
// The app's rule, checked against its totais: a movement is left out only when all its tags are on "ignorar"
const CONTA = ['saldos', 'performance', 'economizado', 'custo de vida', 'diário médio'];
const ignores = (D, ...names) => D.tags.some(t => names.some(n => !t[3][CONTA.indexOf(n)])); // does any tag leave something out?
const conta = (D, tags, name) => !tags.length || tags.some(i => D.tags[i][3][CONTA.indexOf(name)]);
