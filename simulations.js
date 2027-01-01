// app do breno: simulações, inside horizonte
// A dropdown in the header switches between "atual" (the app as it is) and up to
// three scenarios. In a scenario, a click on a day opens our window, where
// movements are added to the simulation only, repeated or not, and the daily
// forecast of that month can be changed. The table then shows the simulated
// balances, marks the days that have something and ends in a row with how far
// each month is from the real balance.
//
// The exact balances, the totals and movements of a day, the tags and the cards come from the app's own API, with the session
// the app keeps in this browser. One request writes: "criar no app", for one
// movement at a time, after a confirmation. The scenarios are kept in
// chrome.storage.local, apart for each account.
//
// The table belongs to the app (React). Nothing of it is rewritten: we put
// data-adb-* attributes on its cells and CSS draws the rest, so "atual" is only
// a matter of taking them out.

(() => {
  if (!globalThis.chrome || !chrome.storage) return;
  const API = 'https://api.appdobreno.com.br/v1/app';
  const KEY = 'adbSim';
  const MAX = 3;
  const MAX_ITEMS = 500; // per scenario
  const MAX_VALUE = 99999999.99; // the app's own limit
  const TABLE = 'table[aria-label^="Horizonte de saldos"]';
  const CELL = 'button[aria-label^="Ver movimentações do dia"]';
  const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  // the app's movement types: its names, icons and colours
  const TYPES = {
    Entrada: { label: 'entrada', ...TYPE_ICONS.Entrada },
    Saida: { label: 'saída', ...TYPE_ICONS.Saida },
    Diario: { label: 'diário', ...TYPE_ICONS.Diario },
    Economia: { label: 'economia', ...TYPE_ICONS.Economia },
    Cartao: { label: 'gasto com cartão', ...TYPE_ICONS.Cartao },
  };
  const TAG_COLORS = ['gray', 'blue', 'yellow', 'green', 'red', 'purple', 'pink', 'brown']; // the app's codes, 1 to 8
  const tagColor = (cor) => `var(--color-tag-${TAG_COLORS[(cor || 1) - 1] || 'gray'})`;

  // the app's repetitions. many: how many it creates for one without an end
  const REPEATS = {
    monthly: { label: 'mensalmente', info: 'repete o mesmo valor mensalmente', api: 'Mensalmente', many: 24 },
    weekly: { label: 'semanalmente', info: 'repete o mesmo valor semanalmente', api: 'Semanalmente', many: 104 },
    daily: { label: 'diariamente', info: 'repete o mesmo valor diariamente', api: 'Diariamente', many: 730 },
    installments: { label: 'parcelado', info: 'divide o valor pelo número de parcelas', api: 'Mensalmente' },
  };
  const MIN_TIMES = 2, MAX_TIMES = 99; // the app's own limits

  // ---------- small pieces ----------
  const svg = (inner, size = 24) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${inner}</svg>`;
  const path = (d) => `<path d="${d}"/>`;
  const I = {
    actual: svg(path('M21 7.280V5c0-1.100-.900-2-2-2H5c-1.110 0-2 .900-2 2v14c0 1.100.890 2 2 2h14c1.100 0 2-.900 2-2v-2.280c.590-.350 1-.980 1-1.720V9c0-.740-.410-1.370-1-1.720zM20 9v6h-7V9h7zM5 19V5h14v2h-6c-1.100 0-2 .900-2 2v6c0 1.100.900 2 2 2h6v2H5z') + '<circle cx="16" cy="12" r="1.500"/>', 20),
    scenario: svg(path('M13 11.330 18 18H6l5-6.670V6h2m2.960-2H8.040c-.420 0-.650.480-.390.810L9 6.500v4.170L3.200 18.400c-.490.660-.020 1.600.800 1.600h16c.820 0 1.290-.940.800-1.600L15 10.670V6.500l1.350-1.690c.260-.330.030-.810-.390-.810z'), 20),
    down: svg(path('M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z'), 20),
    check: svg(path('M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z'), 16),
    close: svg(path('M19 6.41 17.59 5 12 10.590 6.410 5 5 6.410 10.590 12 5 17.590 6.410 19 12 13.410 17.590 19 19 17.590 13.410 12z')),
    plus: svg(path('M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z'), 20),
    trash: svg(path('M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6zM8 9h8v10H8zm7.500-5-1-1h-5l-1 1H5v2h14V4z'), 20),
    pencil: svg(path('m14.060 9.020.920.920L5.920 19H5v-.920zM17.660 3c-.250 0-.510.100-.700.290l-1.830 1.830 3.750 3.750 1.830-1.830c.390-.390.390-1.020 0-1.410l-2.340-2.340c-.200-.200-.450-.290-.710-.290m-3.600 3.190L3 17.250V21h3.750L17.810 9.940z'), 20),
    search: svg(path('M15.5 14h-.79l-.28-.27C15.410 12.590 16 11.110 16 9.500 16 5.910 13.090 3 9.500 3S3 5.910 3 9.500 5.910 16 9.500 16c1.610 0 3.090-.590 4.230-1.570l.270.280v.790l5 4.990L20.490 19zm-6 0C7.010 14 5 11.990 5 9.500S7.010 5 9.500 5 14 7.010 14 9.500 11.990 14 9.500 14')),
    minus: svg(path('M19 13H5v-2h14z'), 20),
    create: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4 21 12 4 20 7 12Z"/><path d="M7 12h6"/></svg>',
    arrow: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.500 6h9M7 2.500 10.500 6 7 9.500"/></svg>',
    sync: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-.6 4"/><path d="M20 4v7h-7"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5" stroke-linecap="round"/><circle cx="12" cy="7.8" r="1.1" fill="currentColor" stroke="none"/></svg>',
    // the ones of the app's own form
    downBig: svg(path('M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z')),
    right: svg(path('M10 6 8.590 7.410 13.170 12l-4.580 4.590L10 18l6-6z'), 20),
    before: svg('<polygon points="16,18.112 9.810,12 16,5.870 14.070,4 6,12 14.070,20"/>'),
    after: svg('<polygon points="8,18.112 14.187,12 8,5.870 9.924,4 17.980,12 9.924,20"/>'),
    left: svg(path('M15.410 7.410 14 6l-6 6 6 6 1.410-1.410L10.830 12z')),
    money: svg(path('M19 14V6c0-1.100-.900-2-2-2H3c-1.100 0-2 .900-2 2v8c0 1.100.900 2 2 2h14c1.100 0 2-.900 2-2m-2 0H3V6h14zm-7-7c-1.660 0-3 1.340-3 3s1.340 3 3 3 3-1.340 3-3-1.340-3-3-3m13 0v11c0 1.100-.900 2-2 2H4v-2h17V7z')),
    write: svg(path('m14.060 9.020.920.920L5.920 19H5v-.920zM17.660 3c-.250 0-.510.100-.700.290l-1.830 1.830 3.750 3.750 1.830-1.830c.390-.390.390-1.020 0-1.410l-2.340-2.340c-.200-.200-.450-.290-.710-.290m-3.600 3.190L3 17.250V21h3.750L17.810 9.940z')),
    card: svg(path('M20 4H4c-1.110 0-1.990.890-1.990 2L2 18c0 1.110.890 2 2 2h16c1.110 0 2-.890 2-2V6c0-1.110-.890-2-2-2m0 14H4v-6h16zm0-10H4V6h16z')),
    calendar: svg(path('M20 3h-1V1h-2v2H7V1H5v2H4c-1.100 0-2 .900-2 2v16c0 1.100.900 2 2 2h16c1.100 0 2-.900 2-2V5c0-1.100-.900-2-2-2m0 18H4V10h16zm0-13H4V5h16z')),
    repeat: svg(path('M21 12V6c0-1.100-.900-2-2-2h-1V2h-2v2H8V2H6v2H5c-1.100 0-2 .900-2 2v14c0 1.100.900 2 2 2h7v-2H5V10h14v2zm-2-4H5V6h14zm-3.360 12c.430 1.450 1.770 2.500 3.360 2.500 1.930 0 3.500-1.570 3.500-3.500s-1.570-3.500-3.500-3.500c-.950 0-1.820.380-2.450 1H18V18h-4v-4h1.500v1.430c.900-.880 2.140-1.430 3.500-1.430 2.760 0 5 2.240 5 5s-2.240 5-5 5c-2.420 0-4.440-1.720-4.900-4z')),
    until: svg(path('M19 3h-1V1h-2v2H8V1H6v2H5c-1.100 0-2 .900-2 2v14c0 1.100.900 2 2 2h14c1.100 0 2-.900 2-2V5c0-1.100-.900-2-2-2m0 16H5V9h14zM5 7V5h14v2zm5.560 10.460 5.930-5.930-1.060-1.060-4.870 4.870-2.110-2.110-1.060 1.060z')),
    hash: svg(path('m20.500 10 .500-2h-4l1-4h-2l-1 4h-4l1-4h-2L9 8H5l-.500 2h4l-1 4h-4L3 16h4l-1 4h2l1-4h4l-1 4h2l1-4h4l.500-2h-4l1-4zm-7 4h-4l1-4h4z')),
    label: svg(path('M17.630 5.840C17.270 5.330 16.670 5 16 5L5 5.010C3.900 5.010 3 5.900 3 7v10c0 1.100.900 1.990 2 1.990L16 19c.670 0 1.270-.330 1.630-.840L22 12zM16 17H5V7h11l3.550 5z')),
  };
  // 16 is the size the app draws them at. The glyph is a hole in the shape: the disc behind keeps it from taking the colour of a hover
  const typeIcon = (t, size = 16) => `<svg width="${size}" height="${size}" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="var(--color-bg-surface)"/><path fill-rule="evenodd" clip-rule="evenodd" d="${TYPES[t].d}" fill="${TYPES[t].color}"/></svg>`;

  // the app's icon for the daily forecast: the diário with a dotted edge
  const FORECAST_ICON = '<svg width="20" height="20" viewBox="0 0 16 16" fill="#EC4899" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M8 0C9.1025 7.98277e-08 10.1388 0.208334 11.1084 0.625C12.0779 1.04166 12.9271 1.61464 13.6562 2.34375C14.3853 3.07282 14.9583 3.92303 15.375 4.89453C15.7917 5.8662 16 6.90504 16 8.00977C16 9.11431 15.7916 10.1491 15.375 11.1143C14.9583 12.0795 14.3854 12.9271 13.6562 13.6562C12.9271 14.3854 12.0779 14.9583 11.1084 15.375C10.1388 15.7917 9.1025 16 8 16V14.5C9.80556 14.5 11.3406 13.8684 12.6045 12.6045C13.8684 11.3406 14.5 9.80556 14.5 8C14.5 6.19444 13.8684 4.6594 12.6045 3.39551C11.3406 2.13162 9.80555 1.5 8 1.5V0Z M5.49805 13.75C5.77705 13.7501 6.0137 13.8464 6.20801 14.0391C6.40245 14.2318 6.5 14.4686 6.5 14.748C6.49992 15.0271 6.40356 15.2637 6.21094 15.458C6.01816 15.6525 5.7814 15.75 5.50195 15.75C5.22295 15.7499 4.9863 15.6536 4.79199 15.4609C4.59755 15.2682 4.5 15.0314 4.5 14.752C4.50008 14.4729 4.59644 14.2363 4.78906 14.042C4.98184 13.8475 5.2186 13.75 5.49805 13.75Z M1.99805 10.75C2.27705 10.7501 2.5137 10.8464 2.70801 11.0391C2.90245 11.2318 3 11.4686 3 11.748C2.99992 12.0271 2.90356 12.2637 2.71094 12.458C2.51816 12.6525 2.2814 12.75 2.00195 12.75C1.72295 12.7499 1.4863 12.6536 1.29199 12.4609C1.09755 12.2682 1 12.0314 1 11.752C1.00008 11.4729 1.09644 11.2363 1.28906 11.042C1.48184 10.8475 1.7186 10.75 1.99805 10.75Z M8 4C10.2091 4 12 5.79086 12 8C12 10.2091 10.2091 12 8 12H5V4H8ZM7 10H8C9.10457 10 10 9.10457 10 8C10 6.89543 9.10457 6 8 6H7V10Z M0.998047 7C1.27705 7.00008 1.5137 7.09644 1.70801 7.28906C1.90245 7.48184 2 7.7186 2 7.99805C1.99992 8.27705 1.90356 8.5137 1.71094 8.70801C1.51816 8.90245 1.2814 9 1.00195 9C0.722947 8.99992 0.486298 8.90356 0.291992 8.71094C0.0975477 8.51816 2.44298e-08 8.2814 0 8.00195C7.80651e-05 7.72295 0.0964354 7.4863 0.289062 7.29199C0.48184 7.09755 0.718602 7 0.998047 7Z M1.99805 3.25C2.27705 3.25008 2.5137 3.34644 2.70801 3.53906C2.90245 3.73184 3 3.9686 3 4.24805C2.99992 4.52705 2.90356 4.7637 2.71094 4.95801C2.51816 5.15245 2.2814 5.25 2.00195 5.25C1.72295 5.24992 1.4863 5.15356 1.29199 4.96094C1.09755 4.76816 1 4.5314 1 4.25195C1.00008 3.97295 1.09644 3.7363 1.28906 3.54199C1.48184 3.34755 1.7186 3.25 1.99805 3.25Z M5.49805 0.25C5.77705 0.250078 6.0137 0.346436 6.20801 0.539062C6.40245 0.73184 6.5 0.968602 6.5 1.24805C6.49992 1.52705 6.40356 1.7637 6.21094 1.95801C6.01816 2.15245 5.7814 2.25 5.50195 2.25C5.22295 2.24992 4.9863 2.15356 4.79199 1.96094C4.59755 1.76816 4.5 1.5314 4.5 1.25195C4.50008 0.972948 4.59644 0.736298 4.78906 0.541992C4.98184 0.347548 5.2186 0.25 5.49805 0.25Z"/></svg>';

  // props: html and on are ours, the rest are attributes. Text only ever goes in as text
  function h(tag, props = {}, ...kids) {
    const n = document.createElement(tag);
    if (tag === 'button') n.type = 'button';
    for (const [k, v] of Object.entries(props)) {
      if (k === 'html') n.innerHTML = v;
      else if (k === 'on') for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
      else if (k === 'disabled') n.disabled = v;
      else if (v !== undefined && v !== null) n.setAttribute(k, v);
    }
    n.append(...kids.filter((x) => x !== null && x !== undefined));
    return n;
  }
  const setAttr = (n, k, v) => {
    if (v === null) { if (n.hasAttribute(k)) n.removeAttribute(k); } else if (n.getAttribute(k) !== v) n.setAttribute(k, v);
  };
  const cents = (n) => Math.round(n * 100) / 100 || 0;
  const pad = (n) => String(n).padStart(2, '0');
  const uid = () => crypto.randomUUID();
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const countOf = (n) => (n ? plural(n, 'movimentação', 'movimentações') : 'nenhuma movimentação');

  const decimals = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  let symbol = 'R$'; // the one chosen in configurações. In text, currency.js swaps it; a title it does not see
  const money = (n, s = 'R$') => `${n < 0 ? '-' : ''}${s} ${decimals.format(Math.abs(n))}`;
  const signed = (n, s) => (n > 0 ? '+' : '') + money(n, s);
  // the horizonte's own way of writing a balance: 950, 1.2K, 12.50K
  function short(n) {
    const sign = n < 0 ? '-' : '';
    const a = Math.abs(n);
    const trim = (t) => t.replace(/\.0$/, '').replace(/(\.\d)0$/, '$1');
    if (a >= 1000) return `${sign}${a / 1000 < 2 ? trim((a / 1000).toFixed(1)) : (a / 1000).toFixed(2)}K`;
    return sign + (Number.isInteger(a) ? a : trim(a.toFixed(1)));
  }
  // and its colours
  const tone = (n) => (n < -500 ? 'red' : n < 0 ? 'rose' : n <= 1000 ? 'sand' : n <= 2000 ? 'mint' : 'green');
  // the app's amount field: only digits, the last two are cents
  function maskAmount(text) {
    const d = text.replace(/\D/g, '').replace(/^0+/, '').slice(0, 10);
    return d ? decimals.format(Number(d) / 100) : '';
  }
  const amountOf = (text) => Number(text.replace(/\D/g, '')) / 100;
  const LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const monthLong = (iso) => `${LONG[Number(iso.slice(5, 7)) - 1]} de ${iso.slice(0, 4)}`;
  const monthLabel = (iso) => `${MONTHS[Number(iso.slice(5, 7)) - 1]}/${iso.slice(2, 4)}`;
  // today where the person is, as the app does
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const shortDate = (iso) => `${iso.slice(8)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}`;
  const dayLabel = (iso) => `${Number(iso.slice(8))} de ${MONTHS[Number(iso.slice(5, 7)) - 1]}/${iso.slice(2, 4)}`;

  // ---------- session and requests ----------
  const token = () => {
    try { return JSON.parse(localStorage.getItem('brenoschool-auth')).state.session.accessToken; } catch { return null; }
  };
  function who() {
    const t = token();
    if (!t) return null;
    try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || null; } catch { return null; }
  }
  // sent: the request may have reached the app even though we do not know the answer
  const fail = (message, sent = false) => Object.assign(new Error(message), { sent });
  async function ask(route, body) {
    const t = token();
    if (!t) throw fail('sua sessão expirou: recarregue o app');
    const c = new AbortController();
    const timer = setTimeout(() => c.abort(), 20000);
    try {
      let r;
      try {
        r = await fetch(API + route, {
          method: body ? 'POST' : 'GET',
          headers: { Authorization: 'Bearer ' + t, ...(body && { 'Content-Type': 'application/json' }) },
          body: body && JSON.stringify(body),
          signal: c.signal,
        });
      } catch { throw fail('sem resposta do app do breno: confira sua internet', true); }
      if (r.status === 401) throw fail('sua sessão expirou: recarregue o app');
      if (r.status === 429) throw fail('o app do breno recebeu pedidos demais: espere um minuto');
      if (!r.ok) {
        const why = await r.json().catch(() => null);
        if (why?.code === 'RECORRENCIA_LIMIT_REACHED') throw fail('você chegou ao limite de repetições sem fim do app. apague uma lá para criar outra');
        throw Object.assign(fail(`o app do breno respondeu com o erro ${r.status}`, r.status >= 500), { status: r.status });
      }
      try { return await r.json(); } catch { throw fail('o app do breno respondeu algo que a extensão não entende', true); }
    } finally { clearTimeout(timer); }
  }

  // ---------- state ----------
  let owner = null; // the account all of this belongs to
  // [{ id, nome, diario: { 'AAAA-MM': value a day }, itens: [{ id, data, tipo, descricao, valor, tags: [{ id, nome }], rep: { tipo, vezes, sem, fim }, cartao: { id, nome, compra } }] }]
  // sem: the times deleted one by one. fim: the last time, when it is not the one that vezes says
  // rep only in those that repeat; without vezes, they have no end. cartao only in card spending with a card:
  // compra is the day it was bought, and data is when its bill is due
  let scenarios = [];
  let ready = false; // the scenarios of this account were read
  let first = null; // the first scenario ever, just created, by id: today's cell asks for the first click, until any day is clicked
  let view = null; // the scenario on screen, by id; null is "atual". Only in memory: opening the app always shows the real balances
  let real = null; // Map day -> balance in the app
  let totals = new Map(); // day -> what is already in the app, by type: { Entrada, Saida, Diario, Cartao, Economia }
  let entered = new Map(); // day -> { list } or { error } or, while it is read, {}: the movements behind those totals
  let forecast = 0; // the app's daily forecast, a day
  let tags = null; // Map id -> { id, nome, cor, conta }
  let cards = null; // the credit cards: [{ id, nome, fecha, vence }]. null: could not be read
  let stale = false; // the app's own table may be old: something was created, or read again only by us
  const current = () => scenarios.find((s) => s.id === view) || null;

  async function readStore() {
    const me = who();
    let mine = [];
    try { mine = (await chrome.storage.local.get(KEY))[KEY]?.[me] || []; } catch { /* the extension was updated under this tab */ }
    if (me !== who()) return;
    if (me !== owner) { owner = me; view = null; real = tags = cards = null; closeAll(); }
    scenarios = Array.isArray(mine) ? mine : [];
    ready = true;
    if (view && !current()) view = null;
    paint();
  }
  // the storage gives the keys back in another order: compare content, not text
  const text = (list) => JSON.stringify((list || []).map((s) => [s.id, s.nome, s.itens.map((i) => [i.id, i.data, i.tipo, i.descricao, i.valor, i.tags.map((t) => [t.id, t.nome]), i.rep?.tipo, i.rep?.vezes, i.rep?.sem, i.rep?.fim, i.cartao?.id, i.cartao?.nome, i.cartao?.compra]), Object.entries(s.diario || {}).sort()]));
  let writing = Promise.resolve();
  let writes = 0; // ours still on their way
  function save() {
    const me = owner;
    const mine = JSON.parse(JSON.stringify(scenarios));
    writes++;
    writing = writing.then(async () => {
      const all = (await chrome.storage.local.get(KEY))[KEY] || {};
      await chrome.storage.local.set({ [KEY]: { ...all, [me]: mine } });
    }).catch(() => toast('não foi possível salvar o cenário: recarregue a página')).finally(() => writes--);
    return writing;
  }
  chrome.storage.onChanged.addListener((ch, area) => {
    // another tab changed them. With a window open here, ours goes on and is saved over it
    if (area === 'local' && ch[KEY] && !writes && !layers.length && text(ch[KEY].newValue?.[owner]) !== text(scenarios)) readStore();
    if (area === 'sync' && ch.adbCurrency) readSymbol();
  });
  async function readSymbol() {
    try { symbol = { USD: '$', EUR: '€', GBP: '£' }[(await chrome.storage.sync.get('adbCurrency')).adbCurrency] || 'R$'; } catch { /* stays R$ */ }
  }

  // the balances of the days on screen and the tags
  let loading = null;
  let readAt = null;
  function load() {
    const days = readCells();
    const me = who();
    if (!days.length || !me) return Promise.reject(fail('espere o horizonte carregar'));
    const mine = loading = (async () => {
      const [b, t, c, k] = await Promise.all([ask(`/resumos?agrupamento=Dia&dataInicio=${days[0].day}&dataFim=${days.at(-1).day}`), ask('/tags'), ask('/conta').catch((e) => { if (e.status === 404) return {}; throw e; }), ask('/cartoes').catch(() => null)]);
      if (!Array.isArray(b?.itens) || !Array.isArray(t?.itens)) throw fail('o app do breno respondeu algo que a extensão não entende');
      if (loading !== mine) return loading; // a newer one is on its way
      if (who() !== me) throw fail('a conta mudou durante a leitura');
      real = new Map(b.itens.map((x) => [String(x.data).slice(0, 10), Number(x.saldo) || 0]));
      totals = new Map(b.itens.map((x) => [String(x.data).slice(0, 10), { Entrada: Number(x.totalEntradas) || 0, Saida: Number(x.totalSaidas) || 0, Diario: Number(x.totalDiarios) || 0, Cartao: Number(x.totalCartoes) || 0, Economia: Number(x.totalEconomias) || 0 }]));
      entered = new Map();
      forecast = Number(c?.previsaoDiario) || 0;
      tags = new Map(t.itens.map((x) => [x.id, { id: x.id, nome: x.nome, cor: x.cor, conta: x.contaSaldoDia !== false }]));
      cards = Array.isArray(k?.itens) ? k.itens.map((x) => ({ id: x.id, nome: String(x.nome), fecha: Number(x.diaFechamento) || 1, vence: Number(x.diaVencimento) || 1 })) : null;
      readAt = new Date();
      paint();
    })();
    return mine;
  }
  // what is in the app on a day. Read only, and only when the window of that day opens
  async function readDay(day) {
    const list = [];
    for (let n = 0; n < 50; n++) {
      const page = (await ask(`/movimentacoes?dataInicio=${day}&dataFim=${day}&limit=100&offset=${n * 100}`))?.itens;
      if (!Array.isArray(page)) throw fail('o app do breno respondeu algo que a extensão não entende');
      list.push(...page);
      if (page.length < 100) break;
    }
    return list.filter((m) => Object.hasOwn(TYPES, m.tipo)).map((m) => ({ tipo: m.tipo, descricao: String(m.descricao || ''), valor: Number(m.valor) || 0, tags: (m.tags || []).map((t) => ({ id: t.id, nome: t.nome })) }));
  }
  let reloadTimer = 0;
  const reloadSoon = (ms = 800) => { clearTimeout(reloadTimer); reloadTimer = setTimeout(() => view && load().catch(() => {}), ms); };

  // ---------- the sums ----------
  // How much a movement changes the balance, on its own day: for card spending, the day the bill is due.
  // One whose tags are all set to "ignorar" in the app does not change it.
  const known = (item) => item.tags.map((t) => tags?.get(t.id)).filter(Boolean);
  const ignored = (item) => { const k = known(item); return k.length > 0 && k.every((t) => !t.conta); };
  // each time of a movement: an installment is a part of the value, rounded as the app does
  const share = (item) => (item.rep?.tipo === 'installments' ? Math.round((item.valor / item.rep.vezes + 2 ** -52) * 100) / 100 : item.valor);
  const effect = (item) => (ignored(item) ? 0 : item.tipo === 'Entrada' ? share(item) : -share(item));
  const signedValue = (item, s) => (item.tipo === 'Entrada' ? '+' : '-') + money(share(item), s);
  // the day of the i-th time. On the 31st, a shorter month uses its last day
  function dateOf(item, i) {
    const [y, m, d] = item.data.split('-').map(Number);
    const step = { daily: 1, weekly: 7 }[item.rep?.tipo];
    const last = new Date(Date.UTC(y, m + i, 0)).getUTCDate();
    return new Date(step ? Date.UTC(y, m - 1, d + i * step) : Date.UTC(y, m - 1 + i, Math.min(d, last))).toISOString().slice(0, 10);
  }
  // When the bill of a purchase is due, as the app counts: after the closing day it goes to the next bill
  function billDate(bought, card) {
    const [y, m, d] = bought.split('-').map(Number);
    const on = (add, day) => new Date(Date.UTC(y, m - 1 + add, Math.min(day, new Date(Date.UTC(y, m + add, 0)).getUTCDate())));
    const add = d > on(0, card.fecha).getUTCDate() ? 1 : 0;
    const due = on(add, card.vence);
    return (due > on(add, card.fecha) ? due : on(add + 1, card.vence)).toISOString().slice(0, 10);
  }
  const lastTime = (rep) => Math.min(rep.fim || Infinity, rep.vezes || Infinity);
  // only what makes sense, and always in the same order
  function cleanRep({ tipo, vezes, sem, fim }) {
    const last = lastTime({ vezes, fim });
    const gone = [...new Set(sem || [])].filter((n) => n <= last).sort((a, b) => a - b);
    return { tipo, ...(vezes && { vezes }), ...(gone.length && gone.length < last && { sem: gone }), ...(fim && fim < (vezes || Infinity) && { fim }) };
  }
  // The movement without one of its times, or without that one and the next. null when nothing is left
  function without(item, n, andNext) {
    const { rep } = item;
    const last = andNext ? n - 1 : lastTime(rep);
    const gone = new Set((rep.sem || []).filter((x) => x <= last));
    if (!andNext) gone.add(n);
    if (gone.size >= last) return null;
    const next = { ...rep, sem: [...gone] };
    if (andNext) {
      // the value of an installment comes from how many there were, so that number stays
      if (rep.tipo === 'installments' || last > MAX_TIMES) next.fim = last;
      else if (last === 1) { const { rep: _, ...one } = item; return one; } else { next.vezes = last; delete next.fim; }
    }
    return { ...item, rep: cleanRep(next) };
  }
  // the times that fall between two days: [{ item, n, day }]
  function timesOf(item, from, to) {
    const out = [];
    const max = item.rep ? lastTime(item.rep) : 1;
    for (let i = 0; i < max; i++) {
      const day = dateOf(item, i);
      if (day > to) break;
      if (day >= from && !item.rep?.sem?.includes(i + 1)) out.push({ item, n: i + 1, day });
    }
    return out;
  }
  function repeatText(item, n) {
    if (!item.rep) return '';
    const { tipo, vezes, sem, fim } = item.rep;
    const less = n ? '' : (fim ? `, só até a ${fim}ª` : '') + (sem ? `, menos ${plural(sem.length, 'apagada', 'apagadas')}` : '');
    const which = n ? `${n}${vezes ? '/' + vezes : 'ª vez'}, ` : '';
    if (tipo === 'installments') return n ? `parcela ${n}/${vezes}` : `em ${vezes} parcelas de ${money(share(item))}${less}`;
    return which + REPEATS[tipo].label + (n ? '' : vezes ? `, ${vezes} vezes` : fim ? '' : ', a perder de vista') + less;
  }
  const dailyOf = (sc, month) => sc.diario?.[month] ?? forecast;
  const isEmpty = (sc) => !sc.itens.length && !Object.keys(sc.diario || {}).length;

  // ---------- the table ----------
  // The app's cells carry their day in the label: "Ver movimentações do dia 3 de Jun/27. Saldo 1.3K"
  function dayOf(b) {
    const m = b.getAttribute('aria-label').match(/do dia (\d+) de ([^\s/]+)\/(\d\d)/);
    const month = m ? MONTHS.indexOf(m[2].toLowerCase()) : -1;
    return month < 0 ? null : `20${m[3]}-${pad(month + 1)}-${pad(m[1])}`;
  }
  const getTable = () => (location.pathname.startsWith('/saldos/horizonte') ? document.querySelector(TABLE) : null);
  function readCells() {
    const t = getTable();
    return t ? [...t.querySelectorAll(CELL)].map((b) => ({ b, day: dayOf(b) })).filter((c) => c.day).sort((x, y) => (x.day < y.day ? -1 : 1)) : [];
  }

  let sums = new Map(); // day -> { real, sim, items, own, before, daily }
  let facts = null; // { from, to, real, sim }, the last two { min, day, red }: what the chips of the header say
  let shown = []; // the months on screen: { month, own, total, real, sim, daily }
  function calculate(cells, sc) {
    const by = new Map();
    for (const it of sc.itens) for (const o of timesOf(it, cells[0].day, cells.at(-1).day)) by.set(o.day, [...(by.get(o.day) || []), o]);
    const now = today();
    let moved = 0; // by the movements up to here
    let count = 0; // how many of them
    let daily = 0; // by the changed forecast up to here
    const months = new Map();
    sums = new Map();
    for (const { day } of cells) {
      const k = day.slice(0, 7);
      const items = by.get(day) || [];
      const own = cents(items.reduce((s, o) => s + effect(o.item), 0));
      // the app takes the forecast out of the days from tomorrow on
      const spared = day > now ? cents(forecast - dailyOf(sc, k)) : 0;
      const before = moved;
      const earlier = count;
      moved = cents(moved + own);
      count += items.filter((o) => effect(o.item)).length;
      daily = cents(daily + spared);
      const r = real.get(day);
      if (r === undefined) continue;
      const total = cents(moved + daily);
      const sim = cents(r + total);
      sums.set(day, { real: r, sim, items, own, before, earlier, daily });
      const m = months.get(k) || { month: k, own: 0, daily: sc.diario?.[k] };
      Object.assign(m, { own: cents(m.own + own + spared), total, real: r, sim });
      months.set(k, m);
    }
    shown = [...months.values()];
    // what is gone cannot be changed: from today on, unless everything on screen is in the past
    const all = [...sums];
    const ahead = all.filter(([d]) => d >= now);
    const list = ahead.length ? ahead : all;
    const of = (k) => { const low = list.reduce((a, x) => (x[1][k] < a[1][k] ? x : a)); return { min: low[1][k], day: low[0], red: list.filter(([, x]) => x[k] < 0).length }; };
    facts = list.length && !isEmpty(sc) ? { from: list[0][0], to: list.at(-1)[0], real: of('real'), sim: of('sim') } : null;
  }

  function paintTable() {
    const table = getTable();
    if (!table) return;
    const sc = current();
    const cells = readCells();
    const on = !!(sc && real);
    const start = sc && sc.id === first && !sc.itens.length ? today() : null;
    facts = null;
    if (on && cells.length) calculate(cells, sc);
    for (const { b, day } of cells) {
      const s = on ? sums.get(day) : null;
      const td = b.parentElement;
      setAttr(b, 'data-adb-sim', s ? short(s.sim) : null);
      setAttr(b, 'aria-description', s ? `simulado: ${short(s.sim)}` : null);
      setAttr(td, 'data-adb-start', day === start ? '' : null);
      setAttr(td, 'data-adb-tone', s ? tone(s.sim) : null);
      setAttr(td, 'data-adb-items', s && s.items.length ? String(s.items.length) : null);
      setAttr(td, 'data-adb-again', s && s.items.length && s.items.every((o) => o.n > 1) ? '' : null); // only repetitions: a lighter mark
      if (!s) setAttr(b, 'title', null);
    }
    // a month with another daily forecast says so in its title
    for (const th of table.querySelectorAll('thead th')) {
      const m = on && shown.find((x) => monthLabel(x.month) === th.textContent.trim().toLowerCase());
      setAttr(th, 'data-adb-daily', m && m.daily !== undefined ? decimals.format(m.daily) : null);
      setAttr(th, 'title', m && m.daily !== undefined ? `Previsão do diário neste cenário: ${money(m.daily, symbol)} por dia. No app: ${money(forecast, symbol)}` : null);
    }
    paintDelta(table, on);
  }

  // the last row: how much each month ends above or below the real balance
  function paintDelta(table, on) {
    let foot = table.querySelector('tfoot[data-adb-delta]');
    if (!on) { if (foot) foot.remove(); return; }
    const key = JSON.stringify([shown, symbol, forecast]);
    if (foot && foot.dataset.adbDelta === key) return;
    const row = h('tr', {}, ...shown.map((m, i) => {
      const carried = cents(m.total - m.own);
      const title = [`Fim de ${monthLabel(m.month)}`, `Atual: ${money(m.real, symbol)}`, `Neste cenário: ${money(m.sim, symbol)}`, `Diferença: ${signed(m.total, symbol)}`,
        ...(carried ? [`Deste mês: ${signed(m.own, symbol)}`, `Dos meses anteriores: ${signed(carried, symbol)}`] : [])].join('\n');
      return h('td', { colspan: 2, title, 'data-adb-sign': m.total > 0 ? 'up' : m.total < 0 ? 'down' : 'same' },
        i ? null : info('diferença do atual', DELTA_INFO), m.total ? h('small', {}, 'diferença do atual') : null, h('b', {}, m.total ? (m.total > 0 ? '+' : '') + short(m.total) : 'igual ao atual'));
    }));
    if (!foot) { foot = h('tfoot'); table.append(foot); }
    foot.dataset.adbDelta = key;
    foot.replaceChildren(row);
  }

  document.addEventListener('mouseover', (e) => {
    const b = view && e.target.closest?.(`${TABLE} ${CELL}`);
    const day = b && dayOf(b);
    const s = day && sums.get(day);
    if (!s) return;
    setAttr(b, 'title', [`Simular o dia ${dayLabel(day)}`, `Atual: ${money(s.real, symbol)}`, `Neste cenário: ${money(s.sim, symbol)}`, ...reasons(s).map(([k, v]) => `${k}: ${signed(v, symbol)}`),
      ...s.items.map(({ item, n }) => `• ${item.descricao || TYPES[item.tipo].label}: ${signedValue(item, symbol)}${item.rep ? ` (${repeatText(item, n)})` : ''}`)].join('\n'));
  });
  // where the difference of a day comes from
  // movements that cancel each other out still count: their line says 0
  const reasons = (s) => [['Simuladas neste dia', s.own, s.items.length], ['Simuladas em dias anteriores', s.before, s.earlier], ['Impacto da previsão do diário', s.daily, s.daily]].filter(([, , any]) => any);
  // in a scenario, a click on a day is ours: the app's panel does not open
  document.addEventListener('click', (e) => {
    const b = current() && e.target.closest?.(`${TABLE} ${CELL}`);
    const day = b && dayOf(b);
    if (!day) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (first) { first = null; paintTable(); }
    if (real) openDay(day, b); else load().then(() => openDay(day, b), (err) => toast(err.message));
  }, true);

  // ---------- the "i" ----------
  // As in the analysis. It hangs from the page, not from the table, which would cut it
  function info(title, lines) {
    const n = h('span', { class: 'adb-s-info', tabindex: '0', role: 'note', title: '', 'aria-label': `${title}: ${lines.map((l) => (l.key ? l.key.map((k) => k.slice(1).join(': ')) : [].concat(l).flat(2)).join(', ').replace(/\.$/, '')).join('. ')}`, html: I.info });
    const open = () => {
      closeInfo();
      const tip = h('div', { id: 'adb-s-tip' }, h('b', {}, title), ...lines.map((l) => (l.key ? h('ul', { class: 'adb-s-key' }, ...l.key.map(([sign, k, v]) => h('li', {}, h('i', { 'data-adb-sign': sign }), h('span', {}, h('strong', {}, k), v)))) : Array.isArray(l) ? h('p', {}, h('strong', {}, l[0]), l[1], ...(l[2] || []).map(([k, v]) => h('span', { class: 'adb-s-pair' }, h('span', {}, k), h('b', {}, v)))) : h('p', {}, l))));
      document.body.append(tip);
      const a = n.getBoundingClientRect();
      const t = tip.getBoundingClientRect();
      tip.style.left = `${Math.max(8, Math.min(a.left + a.width / 2 - t.width / 2, innerWidth - t.width - 8))}px`;
      tip.style.top = `${a.bottom + 8 + t.height <= innerHeight ? a.bottom + 8 : Math.max(8, a.top - 8 - t.height)}px`;
      infoOf = n;
    };
    for (const [ev, fn] of [['mouseenter', open], ['focus', open], ['mouseleave', closeInfo], ['blur', closeInfo]]) n.addEventListener(ev, fn);
    return n;
  }
  let infoOf = null;
  function closeInfo() { infoOf = null; document.getElementById('adb-s-tip')?.remove(); }
  const GAP_INFO = [
    'o saldo neste cenário menos o saldo atual, no fim deste dia.',
    ['simuladas neste dia', 'o balanço das movimentações deste cenário que acontecem neste dia: tudo que entra menos tudo que sai.'],
    ['simuladas em dias anteriores', 'o balanço de todas as movimentações deste cenário que acontecem antes deste dia. entre parênteses, quantas são.'],
    ['impacto da previsão do diário', 'quanto você gasta a mais ou a menos por ter mudado a previsão do diário neste cenário, somando todos os dias até este.'],
  ];
  const DELTA_INFO = [
'quanto cada mês termina diferente do que está no app.',
    { key: [['up', 'acima do atual', 'sobra mais do que no app'], ['down', 'abaixo do atual', 'sobra menos do que no app'], ['same', 'igual ao atual', 'nada muda até o fim do mês']] },
    'a diferença se acumula: o que muda em um mês segue para os próximos. passe o mouse em um mês para ver o que é dele e o que vem dos anteriores.',
  ];

  // ---------- windows ----------
  // The top one has Esc and Tab. close() may refuse (a movement without its value)
  const layers = [];
  function openLayer(node, { close, opener = document.activeElement } = {}) {
    const layer = { node, opener, close: close || (() => dropLayer(layer)) };
    node.dataset.adbSimUi = '';
    layers.push(layer);
    document.body.append(node);
    return layer;
  }
  function dropLayer(layer) {
    const i = layers.indexOf(layer);
    if (i < 0) return;
    layers.splice(i, 1);
    closeInfo();
    layer.node.remove();
    if (layer.opener?.isConnected) layer.opener.focus({ preventScroll: true });
  }
  const closeAll = () => { while (layers.length) dropLayer(layers.at(-1)); closeMenu(); };
  document.addEventListener('keydown', (e) => {
    const top = layers.at(-1);
    if (!top) { if (e.key === 'Escape' && menuOpen) { e.stopPropagation(); if (popOf()) closePop(true); else closeMenu(true); } return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); top.close(); }
    if (e.key === 'Tab' && !top.node.querySelector('[data-adb-confirm]')) { // that one keeps its own Tab
      const all = [...(top.node.querySelector('#adb-bundle-editor') || top.node).querySelectorAll('button, input, [tabindex="0"]')].filter((n) => !n.disabled && n.offsetParent);
      const i = all.indexOf(document.activeElement);
      if (i < 0 || (e.shiftKey ? i === 0 : i === all.length - 1)) { e.preventDefault(); all.at(e.shiftKey ? -1 : 0)?.focus(); }
    }
  }, true);

  // a window like the app's: dark behind, card in the middle, a click outside closes it
  function win(title, { small = false, close, opener, sub } = {}) {
    const id = 'adb-s-t' + uid();
    const body = h('div', { class: 'adb-s-body' });
    const foot = h('div', { class: 'adb-s-foot' });
    const x = h('button', { class: 'adb-s-x', 'aria-label': 'Fechar', html: I.close });
    const card = h('div', { class: 'adb-s-card' + (small ? ' adb-s-small' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id },
      h('div', { class: 'adb-s-head' }, h('div', {}, h('h2', { id }, title), sub ? h('p', {}, sub) : null), x), body, foot);
    const shade = h('div', { class: 'adb-s-shade' }, card);
    const layer = openLayer(shade, { close, opener });
    let down = null; // a drag that starts inside a field and ends outside is not a click outside
    shade.addEventListener('pointerdown', (e) => { down = e.target; });
    shade.addEventListener('click', (e) => { if (e.target === shade && down === shade) layer.close(); });
    x.addEventListener('click', () => layer.close());
    return { layer, body, foot, card };
  }
  const primary = (label, color, on) => { const b = h('button', { class: 'adb-s-main', on: { click: on } }, label); if (color) b.style.setProperty('--c', color); return b; };
  const plain = (label, on) => h('button', { class: 'adb-s-plain', on: { click: on } }, label);

  const lead = (...kids) => h('p', { class: 'adb-s-lead' }, ...kids);
  const points = (...list) => h('ul', { class: 'adb-s-points' }, ...list.filter(Boolean).map((x) => h('li', {}, ...[].concat(x))));
  const fact = (k, v) => [`${k}: `, h('b', {}, v)];

  // run may return a promise that fails: the window stays, with the message
  function confirm({ title, text, yes, no: stay, busy = yes, color, danger, also = [], run }) {
    let working = false;
    const w = win(title, { small: true, close: () => { if (!working) dropLayer(w.layer); } });
    const err = h('p', { class: 'adb-s-err', role: 'alert' });
    const ok = primary(yes, color, async () => {
      if (working) return;
      working = ok.disabled = no.disabled = true;
      ok.textContent = busy; err.textContent = '';
      try { await run((t) => { ok.textContent = t; }); working = false; dropLayer(w.layer); } catch (e) { working = ok.disabled = no.disabled = false; ok.textContent = yes; err.textContent = e.message; }
    });
    if (danger) ok.classList.add('adb-s-danger');
    const no = plain(stay || 'cancelar', () => w.layer.close());
    w.body.append(...[].concat(text).map((t) => (t instanceof Node ? t : h('p', {}, t))), err);
    w.foot.append(ok, ...also.map(([label, go]) => { const b = primary(label, '', () => { dropLayer(w.layer); go(); }); b.classList.add('adb-s-danger'); return b; }), no);
    (stay ? no : ok).focus();
  }

  // the app's own look: a dark line at the bottom. toast-close.js gives it the X
  let toastTimer = 0;
  function toast(text) {
    document.getElementById('adb-s-toast')?.remove();
    clearTimeout(toastTimer);
    const t = h('div', { id: 'adb-s-toast' }, h('div', { role: 'status', 'aria-live': 'polite' }, h('span', {}, text)));
    document.body.append(t);
    toastTimer = setTimeout(() => t.remove(), 5000);
  }

  // ---------- header ----------
  const BAR = 'adb-s-bar';
  const TOOLS = 'adb-s-tools';
  let menuOpen = false;
  function closeMenu(focus) {
    if (!menuOpen) return;
    menuOpen = false;
    document.querySelectorAll(`#${BAR} .adb-s-menu, #${BAR} .adb-s-out, #${BAR} .adb-s-pop`).forEach((n) => n.remove());
    const pill = document.querySelector(`#${BAR} .adb-s-pill`);
    if (pill) { pill.setAttribute('aria-expanded', 'false'); if (focus) pill.focus(); }
  }
  const icon = (html, title, on, cls = '') => h('button', { class: 'adb-s-icon ' + cls, title, 'aria-label': title, html, on: { click: on } });

  function paintHeader() {
    const title = location.pathname.startsWith('/saldos/horizonte') && [...document.querySelectorAll('header > h1')].find((x) => x.textContent.trim() === 'horizonte de saldos');
    const right = title && title.parentElement.lastElementChild;
    if (!title || !ready || !owner || right === title) return;
    const sc = current();
    let bar = document.getElementById(BAR);
    if (!bar) {
      menuOpen = false;
      const pill = h('button', { class: 'adb-s-pill', 'aria-haspopup': 'true', 'aria-expanded': 'false', on: { click: () => (menuOpen ? closeMenu(true) : openMenu()) } }, h('i'), h('strong'), h('span', { html: I.down }));
      bar = h('div', { id: BAR }, pill);
      right.before(bar);
    }
    const pill = bar.querySelector('.adb-s-pill');
    const name = sc ? sc.nome : 'atual';
    const [mark, label] = pill.children;
    if (label.textContent !== name) label.textContent = name;
    const kind = sc ? 'scenario' : 'actual'; // the real balances or an experiment
    if (mark.dataset.of !== kind) { mark.dataset.of = kind; mark.innerHTML = I[kind]; }
    setAttr(pill, 'aria-label', `Selecionar cenário. Mostrando ${name}`);
    setAttr(pill, 'data-on', sc ? '' : null);
    paintFacts(title, bar);
    let tools = document.getElementById(TOOLS);
    if (!tools) { tools = h('div', { id: TOOLS }); right.append(tools); }
    if (tools.dataset.of !== (sc ? 'cenario' : 'atual')) {
      tools.dataset.of = sc ? 'cenario' : 'atual';
      const again = icon(I.sync, 'Sincronizar com o app', sync, 'adb-s-sync');
      const stamp = h('span', { class: 'adb-s-stamp' });
      tools.replaceChildren(...(!sc ? [stamp, again] : [
        h('button', { class: 'adb-s-create', title: 'Criar no app todas as movimentações deste cenário', on: { click: () => askCreate(current(), current().itens) } }, h('i', { html: I.create }), 'criar tudo no app'),
        h('button', { class: 'adb-s-clear', title: 'Apagar tudo o que foi simulado neste cenário', on: { click: askClear } }, 'limpar tudo'),
        stamp, again]));
    }
    paintStamp(title, bar, tools);
    if (!sc) return;
    const clear = tools.querySelector('.adb-s-clear');
    if (clear.disabled !== isEmpty(sc)) clear.disabled = isEmpty(sc);
    const all = tools.querySelector('.adb-s-create');
    if (all.disabled !== !sc.itens.length) all.disabled = !sc.itens.length;
  }

  // how the scenario changes the lowest balance and the days below zero
  function paintFacts(title, bar) {
    let box = title.parentElement.querySelector('.adb-s-facts');
    if (!facts) { if (box) box.remove(); return; }
    const key = JSON.stringify([facts, symbol]);
    if (box?.dataset.key === key) return fitFacts(title, bar, box);
    if (!box) { box = h('div', { class: 'adb-s-facts' }); bar.before(box); }
    box.dataset.key = key;
    const { real: a, sim: b } = facts;
    const when = `de ${dayLabel(facts.from)} a ${dayLabel(facts.to)}`;
    const days = (n) => plural(n, 'dia', 'dias');
    // red is below zero, before or after. green is a scenario that leaves it better
    const chip = (name, [was, wasRed], [now, nowRed], better, title) => h('span', { class: 'adb-s-fact', title }, h('span', {}, name),
      ...(was === now ? [] : [h('b', { class: 'adb-s-was', 'data-is': wasRed ? 'red' : undefined }, was), h('i', { class: 'adb-s-was', html: I.arrow })]),
      h('b', { 'data-is': nowRed ? 'red' : better ? 'green' : undefined }, now));
    const low = (x, s) => `${money(x.min, s)}, em ${dayLabel(x.day)}`;
    box.replaceChildren(
      chip('mínimo', [short(a.min), a.min < 0], [short(b.min), b.min < 0], b.min > a.min, `Menor saldo ${when}\nAtual: ${low(a, symbol)}\nNeste cenário: ${low(b, symbol)}`),
      chip('no vermelho', [a.red === b.red ? days(a.red) : String(a.red), a.red > 0], [days(b.red), b.red > 0], b.red < a.red, `Dias com saldo abaixo de zero ${when}\nAtual: ${days(a.red)}\nNeste cenário: ${days(b.red)}`),
      info(`${when}`, [
        ['mínimo', 'o menor saldo do período. acima de zero, é a sua folga: quanto dá para gastar sem ficar no vermelho.', [['atual', low(a)], ['neste cenário', low(b)]]],
        ['no vermelho', 'quantos dias terminam com saldo abaixo de zero.', [['atual', days(a.red)], ['neste cenário', days(b.red)]]],
      ]));
    fitFacts(title, bar, box);
  }

  // when the balances on screen were read. It is the first to go when there is no room for it
  function paintStamp(title, bar, tools) {
    const stamp = tools.querySelector('.adb-s-stamp');
    const text = readAt ? `atualizado às ${readAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : '';
    const key = `${text} ${title.parentElement.clientWidth} ${bar.offsetWidth}`;
    if (stamp.dataset.key === key) return;
    stamp.dataset.key = key;
    stamp.textContent = text;
    stamp.hidden = !text;
    if (tools.scrollWidth > sideRoom(title.parentElement, bar)) stamp.hidden = true;
  }
  // what is left on each side of the list of scenarios, with it in the middle
  function sideRoom(head, bar) {
    const css = getComputedStyle(head);
    return Math.floor((head.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - bar.offsetWidth) / 2) - 12;
  }

  // Beside the title, in the same column. The list of scenarios stays in the middle: without room for that,
  // the chips leave out what it was before, which the "i" still tells
  function fitFacts(title, bar, box) {
    const words = document.createRange();
    words.selectNodeContents(title);
    const left = Math.ceil(words.getBoundingClientRect().width) + 12;
    const room = sideRoom(title.parentElement, bar) - left;
    if (box.dataset.fit === `${left} ${room} ${box.dataset.key}`) return;
    box.dataset.fit = `${left} ${room} ${box.dataset.key}`;
    box.style.marginLeft = `${left}px`;
    box.removeAttribute('data-tight');
    if (box.offsetWidth > room) box.setAttribute('data-tight', '');
  }

  // Reads the balances again, for what was entered in another tab or on the phone. In a scenario only our
  // numbers are on screen, so ours are enough; the app's table follows on the way back to "atual"
  let syncing = false;
  async function sync() {
    if (syncing) return;
    syncing = true;
    document.querySelector('.adb-s-sync')?.setAttribute('data-busy', '');
    try {
      if (view) { await load(); stale = true; } else await refreshApp();
      toast('saldos sincronizados com o app');
    } catch (err) { toast(err.message); }
    syncing = false;
    document.querySelector('.adb-s-sync')?.removeAttribute('data-busy');
  }

  // over the list, next to the button, as the app's own "..." menus. The list stays open behind it
  const popOf = () => document.querySelector(`#${BAR} .adb-s-pop`);
  function closePop(focus) {
    const pop = popOf();
    if (!pop) return;
    pop.remove();
    const button = document.querySelector(`#${BAR} .adb-s-line [aria-expanded]`);
    button?.removeAttribute('aria-expanded');
    if (focus) button?.focus();
  }
  function exportMenu(sc, button) {
    const again = button.hasAttribute('aria-expanded');
    closePop();
    if (again) return; // a second click only closes it
    const item = (kind, label, info, run) => h('button', { class: 'adb-s-act', role: 'menuitem', on: { click: () => { closeMenu(true); run(sc); } } }, h('i', { html: EXPORT_ICONS[kind] }), h('span', {}, h('b', {}, label), h('small', {}, info)));
    const pop = h('div', { class: 'adb-s-pop', role: 'menu', 'aria-label': 'exportar cenário' },
      item('pdf', 'PDF', 'para ler e compartilhar', exportPdf), item('xlsx', 'Excel', 'para importar de novo', exportXlsx));
    const bar = document.getElementById(BAR);
    bar.append(pop);
    const at = button.getBoundingClientRect(), from = bar.getBoundingClientRect();
    pop.style.top = `${at.bottom + 4 - from.top}px`;
    pop.style.left = `${Math.max(8, Math.min(at.right - pop.offsetWidth, innerWidth - pop.offsetWidth - 8)) - from.left}px`;
    button.setAttribute('aria-expanded', 'true');
    pop.querySelector('button').focus();
  }
  document.addEventListener('pointerdown', (e) => { if (popOf() && !e.target.closest('.adb-s-pop, .adb-s-line [aria-expanded]')) closePop(); }, true);

  function openMenu() {
    menuOpen = true;
    const bar = document.getElementById(BAR);
    const days = readCells();
    const outside = (sc) => (days.length ? sc.itens.filter((it) => !timesOf(it, days[0].day, days.at(-1).day).length).length : 0);
    // each scenario carries its own actions, so that nobody has to open one to rename or delete it
    const row = (label, sub, sc) => {
      const on = (sc?.id ?? null) === view;
      const act = (html, name, run, cls) => icon(html, name, () => { closeMenu(true); run(sc); }, cls);
      return h('div', { class: 'adb-s-line' },
        h('button', { class: 'adb-s-opt', 'aria-current': on ? 'true' : undefined, on: { click: () => { closeMenu(); show(sc?.id ?? null); } } }, h('i', { class: 'adb-s-kind', 'data-of': sc ? 'scenario' : 'actual', html: sc ? I.scenario : I.actual }), h('span', {}, h('b', {}, label, on ? h('i', { class: 'adb-s-tick', html: I.check }) : null), h('small', {}, sub))),
        ...(sc ? [act(I.pencil, 'Renomear cenário', askName), icon(EXPORT_ICONS.export, 'Exportar cenário', (e) => exportMenu(sc, e.currentTarget)), act(I.trash, 'Excluir cenário', askDelete, 'adb-s-del')] : []));
    };
    const full = scenarios.length >= MAX;
    const act = (html, label, on) => h('button', { class: 'adb-s-act', disabled: full, on: { click: () => { closeMenu(true); on(); } } }, h('i', { html }), label);
    // first what to look at; then, apart, what makes a new one
    const menu = h('div', { class: 'adb-s-menu', role: 'group', 'aria-label': 'Cenários' },
      row('atual', 'o que está lançado no app', null),
      ...scenarios.map((s) => { const n = outside(s); return row(s.nome, contentOf(s) + (n ? ` · ${n} fora do horizonte` : ''), s); }),
      h('div', { class: 'adb-s-acts' }, act(I.plus, 'novo cenário', () => askName(null)), act(EXPORT_ICONS.import, 'importar cenário', pickFile),
        full ? h('small', {}, `limite de ${MAX} cenários: exclua um para criar ou importar outro`) : null));
    bar.append(h('div', { class: 'adb-s-out', on: { click: () => closeMenu() } }), menu);
    bar.querySelector('.adb-s-pill').setAttribute('aria-expanded', 'true');
    menu.querySelector('[aria-current]').focus();
  }
  document.addEventListener('keydown', (e) => {
    if (!menuOpen || !/^Arrow(Up|Down)$/.test(e.key)) return;
    const all = [...document.querySelectorAll(popOf() ? `#${BAR} .adb-s-pop button` : `#${BAR} .adb-s-opt`)];
    e.preventDefault();
    all.at((all.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1)) % all.length)?.focus();
  });

  // ---------- scenarios ----------
  function contentOf(sc) {
    const d = Object.keys(sc.diario || {}).length;
    return [sc.itens.length || !d ? countOf(sc.itens.length) : '', d ? `previsão do diário de ${plural(d, 'mês', 'meses')}` : ''].filter(Boolean).join(' · ');
  }
  async function show(id) {
    if (id === view) return;
    view = id;
    paint();
    if (!id) { if (stale) refreshApp(); return; }
    if (real) return;
    try { await load(); } catch (err) { if (view === id) { view = null; paint(); } toast(err.message); }
  }

  // Something was created meanwhile and the app's table does not know. Leaving the page and coming
  // back makes the app read its balances again.
  async function refreshApp() {
    stale = false;
    const menu = document.querySelector('aside:not([role="dialog"]) nav button[aria-label="menu"]');
    if (!menu || !getTable()) return location.reload();
    menu.click();
    // the address changes before the page does: only without the table was it really left
    for (let i = 0; i < 120 && document.querySelector(TABLE); i++) await new Promise((r) => setTimeout(r, 25));
    if (location.pathname.startsWith('/saldos/horizonte')) location.reload();
    else history.back();
  }

  function askName(sc) {
    const w = win(sc ? 'renomear cenário' : 'novo cenário', { small: true, opener: document.querySelector(`#${BAR} .adb-s-pill`) });
    let n = 1;
    while (scenarios.some((s) => s.nome === `cenário ${n}`)) n++;
    const input = h('input', { class: 'adb-s-name', maxlength: 24, 'aria-label': 'nome do cenário', autocomplete: 'off', placeholder: 'nome' });
    input.value = sc ? sc.nome : `cenário ${n}`;
    const err = h('p', { class: 'adb-s-err', role: 'alert' });
    const go = () => {
      const nome = input.value.trim();
      if (!nome) { err.textContent = 'informe o nome do cenário'; return input.focus(); }
      if (scenarios.some((s) => s !== sc && s.nome.toLowerCase() === nome.toLowerCase())) { err.textContent = 'já existe um cenário com esse nome'; return input.focus(); }
      dropLayer(w.layer);
      if (sc) { sc.nome = nome; save(); return paint(); }
      if (scenarios.length >= MAX) return;
      const novo = { id: uid(), nome, diario: {}, itens: [] };
      scenarios.push(novo);
      save();
      show(novo.id);
      firstEver().then((yes) => (yes ? tellWhere(novo) : toast('cenário criado. clique em um dia para simular movimentações')));
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    w.body.append(h('label', { class: 'adb-s-row' }, h('i', { html: I.write }), input), err);
    w.foot.append(primary(sc ? 'salvar' : 'criar cenário', '', go), plain('cancelar', () => w.layer.close()));
    input.focus();
    input.select();
  }
  // The last step of what whats-new.js starts: only for the first scenario ever created, even if it is deleted later
  const FIRST = 'adbNewsPrimeiro';
  async function firstEver() {
    try {
      if ((await chrome.storage.sync.get(FIRST))[FIRST]) return false;
      await chrome.storage.sync.set({ [FIRST]: { done: true } });
      return true;
    } catch { return false; } // the extension was updated under this tab
  }
  function tellWhere(sc) {
    const w = win('cenário criado', { small: true, opener: document.querySelector(`#${BAR} .adb-s-pill`), close: () => {
      dropLayer(w.layer);
      first = sc.id;
      paint();
      document.querySelector(`${TABLE} td[data-adb-start]`)?.scrollIntoView({ block: 'center', inline: 'nearest' });
    } });
    const ok = primary('entendi', '', () => w.layer.close());
    w.body.append(
      lead(`"${sc.nome}" fica salvo só neste navegador, e não no app do breno.`),
      points('para simular, clique em um dia da tabela.',
        ['para abrir em outro navegador, exporte em ', h('b', {}, 'Excel'), ' na lista de cenários e, lá, com esta extensão instalada, use ', h('b', {}, 'importar cenário'), '.']));
    w.foot.append(ok);
    ok.focus();
  }
  function askClear() {
    const sc = current();
    if (!sc) return;
    confirm({ title: 'limpar tudo', text: [lead(`será apagado de "${sc.nome}"`), points(...contentOf(sc).split(' · ')), lead('ao limpar'), points('o cenário continua, vazio', 'nada muda no app')], yes: 'limpar tudo', danger: true,
      run: () => { sc.itens = []; sc.diario = {}; save(); paint(); toast('cenário limpo'); } });
  }
  function askDelete(sc) {
    confirm({ title: 'excluir cenário', text: `"${sc.nome}" (${contentOf(sc)}) será excluído. nada muda no app, mas essa ação não poderá ser desfeita.`, yes: 'excluir', danger: true,
      run: () => { scenarios = scenarios.filter((s) => s.id !== sc.id); save(); if (view === sc.id) show(null); toast('cenário excluído'); } });
  }

  // ---------- creating in the app ----------
  // The only thing here that writes in the app. One at a time: each one that the app confirms leaves
  // the simulation right away, so that whatever happens next it is never created twice
  // The app only knows whole repetitions. One with times deleted goes in stretches: [{ item, from, to }]
  function stretches(item) {
    const { rep } = item;
    if (!rep || (!rep.sem && !rep.fim)) return [{ item, from: 1, to: Infinity }];
    const { rep: _, ...bare } = item;
    const value = { ...bare, valor: share(item) };
    const last = lastTime(rep);
    const out = [];
    const gone = [...(rep.sem || []), last + 1];
    let from = 1;
    for (const n of gone) {
      while (from < n) {
        const data = dateOf(item, from - 1);
        // a stretch that began on the 28th would forget that this one is of the 31st: that time goes alone
        const short = !['daily', 'weekly'].includes(rep.tipo) && data.slice(8) !== item.data.slice(8);
        const to = short ? from : n === Infinity ? Infinity : Math.min(n - 1, from + MAX_TIMES - 1);
        const times = to - from + 1;
        out.push({ item: times === 1 ? { ...value, data } : { ...value, data, rep: { tipo: rep.tipo === 'installments' ? 'monthly' : rep.tipo, ...(times < Infinity && { vezes: times }) } }, from, to });
        from = to + 1;
      }
      from = n + 1;
    }
    return out;
  }
  async function createOne(item) {
    if (who() !== owner) throw fail('a conta mudou: recarregue a página');
    const { rep } = item;
    const name = item.descricao || TYPES[item.tipo].label;
    const body = { data: item.data, descricao: name, tagIds: known(item).map((x) => x.id), tipo: item.tipo, valor: share(item) };
    if (rep) Object.assign(body, { infinita: !rep.vezes, numeroRepeticoes: rep.vezes || REPEATS[rep.tipo].many, periodicidadeRecorrencia: REPEATS[rep.tipo].api });
    const check = `antes de tentar de novo, volte para "atual" e confira o dia ${dayLabel(item.data)}.`;
    let ok;
    try { ok = await ask('/movimentacoes', body); } catch (e) {
      // asking again by ourselves could create it twice
      if (e.sent) { stale = true; throw fail(`não deu para saber se o app criou "${name}". ${check}`); }
      throw e;
    }
    stale = true;
    if (!Array.isArray(ok?.itens)) throw fail(`o app deu uma resposta inesperada ao criar "${name}". ${check}`);
  }
  // day: the window of a day is asking
  function askCreate(sc, items, { day, done = () => {} } = {}) {
    if (!sc || !items.length) return;
    if (!real || !tags) return toast('espere os saldos do cenário carregarem'); // without the tags it would create them bare
    const todo = [...items].sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
    const total = todo.length;
    const [one] = todo;
    const t = TYPES[one.tipo];
    const rows = new Map(todo.map((it) => [it.id, h('li', {}, h('i', { html: typeIcon(it.tipo, 16) }),
      h('span', {}, h('b', {}, it.descricao || TYPES[it.tipo].label), h('small', {}, [dayLabel(it.data), repeatText(it)].filter(Boolean).join(' · '))), h('b', {}, signedValue(it)))]));
    const recap = h('ul', { class: 'adb-s-recap', tabindex: '0', 'aria-label': 'movimentações que serão criadas' }, ...rows.values());
    const single = total === 1;
    const after = [lead('ao criar'), points(
      single ? 'passa a valer de verdade no app' : 'passam a valer de verdade no app',
      single ? 'sai da simulação' : 'saem da simulação',
      Object.keys(sc.diario || {}).length && !day && 'a previsão do diário simulada não vai para o app e continua no cenário',
      'para editar ou apagar depois, volte para "atual" e abra o dia, ou vá em saldos')];
    confirm({
      title: total === 1 ? 'criar no app?' : day ? 'criar todas no app?' : 'criar tudo no app?',
      yes: total === 1 ? `criar ${t.label}` : `criar ${total} movimentações`, busy: 'criando...', color: '#FF5917',
      text: total === 1
        ? [lead(h('i', { html: typeIcon(one.tipo) }), one.descricao || t.label), points(
          fact('valor', money(one.valor)),
          one.rep && (one.rep.tipo === 'installments' ? fact('parcelas', repeatText(one).replace(/^em (\d+) parcelas/, '$1')) : fact('repetição', repeatText(one))),
          fact(one.rep ? 'a partir de' : 'data', dayLabel(one.data))), ...after]
        : [lead(day ? `${total} movimentações simuladas em ${dayLabel(day)}` : `${total} movimentações de "${sc.nome}"`), h('div', { class: 'adb-s-recapped' }, recap), ...after],
      run: async (progress) => {
        let made = 0;
        let part = false; // some of the times of the one that failed are already there
        let error = null;
        const pending = todo.map((it) => sc.itens.find((x) => x.id === it.id)).filter(Boolean); // a second try goes on from where it stopped
        for (const it of pending) {
          if (pending.length > 1) progress(`criando ${made + 1} de ${pending.length}...`);
          part = false;
          try {
            for (const x of stretches(it)) {
              await createOne(x.item);
              if (x.to === Infinity) break;
              // out of the simulation at once, so that a second try does not repeat it
              part = true;
              const gone = Array.from({ length: x.to - x.from + 1 }, (_, k) => x.from + k);
              sc.itens = sc.itens.map((o) => (o.id === it.id ? { ...o, rep: { ...o.rep, sem: [...(o.rep.sem || []), ...gone].sort((a, b) => a - b) } } : o));
              save();
            }
          } catch (e) { error = e; break; }
          made++;
          sc.itens = sc.itens.filter((x) => x.id !== it.id);
          rows.get(it.id).remove();
          save();
          paint();
        }
        let old = false;
        if (made || part) await load().catch(() => { old = true; });
        done();
        if (error) throw made || part ? fail(`${made} de ${pending.length} criadas${part ? ', e parte das repetições da seguinte. o resto continua na simulação' : ''}. ${error.message}`) : error;
        toast(old ? 'criado no app. não deu para atualizar os saldos: recarregue a página' : pending.length > 1 || pending[0]?.rep ? 'movimentações criadas no app' : 'movimentação criada no app');
      },
    });
    // a scrollbar that takes room takes it from the margin, not from the text
    recap.style.paddingRight = `calc(var(--out) - ${recap.offsetWidth - recap.clientWidth}px)`;
  }

  // ---------- export and import ----------
  const FORMAT = 'atalhos-app-do-breno/cenarios';
  const LETTER = { Entrada: 'E', Saida: 'S', Diario: 'D', Economia: 'X', Cartao: 'C' }; // the types, as xlsx.js calls them
  const longDate = (iso) => iso.split('-').reverse().join('/');
  // A spreadsheet to read: "resumo" and "movimentações". The scenario itself goes in a third sheet, hidden,
  // and that is the one "importar" reads. why: the balances could not be read, so they stay out
  function sheetsOf(sc, now, why) {
    const c = (v, s) => ({ v, s });
    const head = (first, ...rest) => [c(first, 'head'), ...rest.map((v) => c(v, 'headr'))];
    const m = (v) => c(v, 'money');
    const rows = [[c(sc.nome, 'title')], [c(`cenário simulado no horizonte, exportado em ${longDate(now)}. nada daqui está lançado no app`, 'sub')],
      [c('⚠ o que você mudar nesta planilha não muda o cenário: ele volta como foi exportado.', 'call')], []];
    if (why) rows.push([c(`sem os saldos, que não puderam ser lidos: ${why}`, 'sub')], []);
    if (!why && facts) {
      const { real: a, sim: b } = facts;
      rows.push(head(`de ${longDate(facts.from)} a ${longDate(facts.to)}`, 'atual', 'neste cenário', 'diferença'),
        [c('menor saldo', 'name'), m(a.min), m(b.min), m(cents(b.min - a.min))],
        [c('dia do menor saldo', 'name'), c(a.day, 'dater'), c(b.day, 'dater'), c('', 'text')],
        [c('dias no vermelho', 'name'), c(a.red, 'int'), c(b.red, 'int'), c(b.red - a.red, 'int')], []);
    }
    if (!why) rows.push(head('saldo no fim do mês', 'atual', 'neste cenário', 'diferença', 'previsão do diário, por dia'),
      ...shown.map((x) => [c(`${x.month}-01`, 'month'), m(x.real), m(x.sim), c(x.total, 'big'), c(x.daily ?? forecast, x.daily === undefined ? 'money' : 'big')]), []);
    else if (Object.keys(sc.diario || {}).length) rows.push(head('mês', 'previsão do diário, por dia'), ...Object.entries(sc.diario).sort().map(([k, v]) => [c(`${k}-01`, 'month'), m(v)]), []);
    rows.push([c('para abrir este cenário de novo: no horizonte, clique em "importar cenário" e escolha este arquivo.', 'sub')]);
    const names = (it) => it.tags.map((t) => tags?.get(t.id)?.nome || t.nome).join('; ');
    const list = [...sc.itens].sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
    const data = JSON.stringify({ formato: FORMAT, versao: 1, exportado: now, cenarios: [sc] }).replace(/[_\u007f-\uffff]/g, (x) => '\\u' + x.charCodeAt(0).toString(16).padStart(4, '0')); // plain ASCII: no program changes it on the way
    return [
      { name: 'resumo', tall: true, merge: 'A3:E3', widths: [34, 20, 20, 20, 28], rows },
      ...(list.length ? [{ name: 'movimentações', table: true, tipo: 'B', widths: [14, 20, 38, 16, 44, 34, 20, 16], rows: [
        ['data', 'tipo', 'descrição', 'valor', 'repetição', 'tags', 'cartão', 'data da compra'].map((v) => c(v, v === 'valor' ? 'headr' : 'head')),
        ...list.map((it) => [c(it.data, 'date'), c(TYPES[it.tipo].label, 'tipo' + LETTER[it.tipo]), it.descricao, c(it.valor, 'big'), c((repeatText(it) || 'não repete').replace('R$', () => symbol), 'soft'), names(it), it.cartao?.nome || '', c(it.cartao?.compra || '', 'date')]),
      ] }] : []),
      { name: 'dados', hidden: true, widths: [100], rows: data.match(/[^]{1,30000}/g).map((x) => [x]) }, // a cell holds 32.767 characters
    ];
  }
  // the sums of any scenario, on screen or not. What it says is why they could not be made
  async function measure(sc) {
    try {
      if (!real) await load();
      const cells = readCells();
      if (!cells.length) throw fail('espere o horizonte carregar');
      calculate(cells, sc);
      return '';
    } catch (e) { return e.message; }
  }
  async function buildFile(sc, now) {
    const why = await measure(sc);
    const sheets = sheetsOf(sc, now, why);
    paint(); // the sums go back to what is on screen
    return { file: await makeXlsx(sheets, symbol), why };
  }
  // ----- PDF: a page of the extension, scenario.html, draws it and opens the browser's print -----
  // Only data goes there, by the extension's own messages: nothing is stored
  function printData(sc) {
    const days = [...sums];
    const list = [...sc.itens].sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0)).map((it) => {
      const times = timesOf(it, days[0][0], days.at(-1)[0]).length;
      return { data: it.data, tipo: it.tipo, nome: it.descricao || TYPES[it.tipo].label, cartao: it.cartao?.nome || '', repete: repeatText(it).replace('R$', () => symbol),
        tags: it.tags.map((t) => tags?.get(t.id) || t).map((t) => ({ nome: t.nome, cor: t.cor || 1 })), valor: it.tipo === 'Entrada' ? share(it) : -share(it), vezes: times, total: cents(times * effect(it)), fora: ignored(it) };
    });
    return {
      nome: sc.nome, hoje: today(), simbolo: symbol, previsao: forecast, facts, itens: list,
      tipos: Object.fromEntries(Object.entries(TYPES).map(([k, t]) => [k, { label: t.label, color: t.color, d: t.d }])),
      // the whole horizonte, as the table shows it: [day, balance, tone, how many simulated, only repetitions]
      grade: days.map(([d, s]) => [d, short(s.sim), tone(s.sim), s.items.length, s.items.every((o) => o.n > 1)]),
      deltas: shown.map((m) => [m.month, m.total, short(m.total), m.daily, m.own]),
      curto: { min: short(facts.real.min), fim: short(days.at(-1)[1].real) },
      lido: readAt ? `${pad(readAt.getHours())}:${pad(readAt.getMinutes())}` : '',
      dias: days.filter(([d]) => d >= facts.from).map(([d, s]) => [d, s.real, s.sim]),
      meses: shown.filter((m) => m.month >= facts.from.slice(0, 7)).map((m) => ({ mes: m.month, real: m.real, sim: m.sim, dif: m.total, diario: m.daily, tom: [tone(m.real), tone(m.sim)] })),
      diario: days.at(-1)[1].daily, // what the changed forecasts add up to
    };
  }
  async function exportPdf(sc) {
    if (isEmpty(sc)) return toast('este cenário está vazio: simule algo antes de exportar o PDF');
    const id = uid();
    const tab = window.open(chrome.runtime.getURL(`tag-analysis/scenario.html#${id}`), '_blank'); // at once: later, the browser would block it
    if (!tab) return toast('o navegador bloqueou a aba do PDF. libere os pop-ups deste site e tente de novo');
    const why = await measure(sc);
    const data = why || !facts ? { erro: why || 'sem saldos para mostrar' } : printData(sc);
    paint(); // the sums go back to what is on screen
    for (let i = 0; i < 40; i++) { // until the page is there to answer
      const r = await chrome.runtime.sendMessage({ type: 'adb-sim-print', id, data }).catch(() => null);
      if (r?.ok) return;
      await new Promise((ok) => setTimeout(ok, 250));
    }
    toast('não deu para montar o PDF. tente de novo');
  }
  async function exportXlsx(sc) {
    const now = today();
    const name = sc.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cenario';
    const filename = `app-do-breno-${name}-${now}.xlsx`;
    const partly = (why) => `cenário exportado sem os saldos: ${why}`;
    // the browser asks where, and tells when it is saved. It only asks right after a click, so the file is made later
    if (window.showSaveFilePicker) {
      try {
        const place = await window.showSaveFilePicker({ suggestedName: filename, types: [{ description: 'Planilha do Excel', accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] } }] });
        const { file, why } = await buildFile(sc, now);
        const out = await place.createWritable();
        await out.write(file);
        await out.close();
        toast(why ? partly(why) : 'cenário exportado');
      } catch (e) {
        // cancelled, or its window was already open
        if (e.name !== 'AbortError' && e.name !== 'NotAllowedError') toast('não deu para salvar o arquivo. tente de novo');
      }
      return;
    }
    // Firefox does not tell, so neither do we: its own download notice is enough
    try {
      const { file, why } = await buildFile(sc, now);
      const a = h('a', { href: URL.createObjectURL(file), download: filename });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      if (why) toast(partly(why));
    } catch { toast('não deu para criar o arquivo. tente de novo'); }
  }
  function pickFile() {
    const input = h('input', { type: 'file', accept: '.xlsx,.json', multiple: '' });
    input.addEventListener('change', async () => {
      try { await importFiles([...input.files]); } catch (err) { toast(err.message); }
    });
    input.click();
  }
  const isDay = (v) => typeof v === 'string' && /^20\d\d-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v;
  const repOk = (r) => !r || (Object.hasOwn(REPEATS, r.tipo) && (r.vezes ? Number.isInteger(r.vezes) && r.vezes >= MIN_TIMES && r.vezes <= MAX_TIMES : r.tipo !== 'installments'));
  // the scenario inside a file: in the hidden sheet of a spreadsheet, or the whole file, as the first exports were
  async function scenarioIn(file) {
    const bytes = await bytesOf(file);
    if (bytes[0] !== 80 || bytes[1] !== 75) return new TextDecoder().decode(bytes); // "PK": a zip
    try { return (await readXlsx(bytes)).map((cells) => cells.join('')).find((x) => x.startsWith('{')) || ''; } catch { return ''; }
  }
  // The file may have been edited by hand, or not be ours: only what makes sense comes in
  function readFile(text) {
    let f;
    try { f = JSON.parse(text); } catch { f = null; }
    if (f?.formato !== FORMAT || !Array.isArray(f.cenarios) || !f.cenarios.length) throw fail('esse arquivo não é de cenários exportados pela extensão');
    if (f.versao !== 1) throw fail('esse arquivo é de uma versão mais nova da extensão: atualize-a para importar');
    const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
    let lost = 0;
    const list = f.cenarios.slice(0, MAX).map((s, i) => {
      const all = Array.isArray(s?.itens) ? s.itens : [];
      const itens = all.slice(0, MAX_ITEMS).filter((it) => it && isDay(it.data) && Object.hasOwn(TYPES, it.tipo) && typeof it.valor === 'number' && it.valor >= 0.01 && it.valor <= MAX_VALUE && repOk(it.rep)).map((it) => ({
        id: uid(), data: it.data, tipo: it.tipo, descricao: str(it.descricao, 80), valor: cents(it.valor),
        tags: (Array.isArray(it.tags) ? it.tags : []).slice(0, 50).map((t) => ({ id: str(t?.id, 80), nome: str(t?.nome, 60) })).filter((t) => t.id || t.nome),
        ...(it.rep && { rep: cleanRep({ ...it.rep, sem: Array.isArray(it.rep.sem) ? it.rep.sem.filter((n) => Number.isInteger(n) && n > 0).slice(0, 999) : [], fim: Number.isInteger(it.rep.fim) && it.rep.fim > 0 ? it.rep.fim : undefined }) }),
        ...(it.tipo === 'Cartao' && str(it.cartao?.nome, 30) && isDay(it.cartao.compra) && { cartao: { id: str(it.cartao.id, 80), nome: str(it.cartao.nome, 30), compra: it.cartao.compra } }),
      }));
      const diario = Object.fromEntries(Object.entries(s?.diario || {}).filter(([k, v]) => isDay(k + '-01') && typeof v === 'number' && v >= 0 && v <= MAX_VALUE).slice(0, 60).map(([k, v]) => [k, cents(v)]));
      lost += all.length - itens.length;
      return { id: str(s?.id, 80) || uid(), nome: str(s?.nome, 24) || `cenário ${i + 1}`, diario, itens };
    });
    return { list: list.filter((s, i) => list.findIndex((o) => o.id === s.id) === i), lost };
  }
  async function importFiles(files) {
    if (!files.length) return;
    if (files.some((f) => f.size > 5e6)) throw fail('esse arquivo é grande demais para ser de cenários');
    const read = [];
    for (const f of files) read.push(readFile(await scenarioIn(f)));
    const list = read.flatMap((x) => x.list).filter((s, i, all) => all.findIndex((o) => o.id === s.id) === i);
    const lost = read.reduce((n, x) => n + x.lost, 0);
    if (!real) await load();
    // the same account has the same tag ids. In another one, a tag is found by its name, or left out
    const norm = (s) => s.trim().toLowerCase();
    const byName = new Map([...tags.values()].map((t) => [norm(t.nome), t]));
    let noTag = 0;
    for (const s of list) for (const it of s.itens) {
      const found = it.tags.map((t) => tags.get(t.id) || byName.get(norm(t.nome)));
      noTag += found.filter((t) => !t).length;
      it.tags = [...new Set(found.filter(Boolean))].map((t) => ({ id: t.id, nome: t.nome }));
    }
    const same = list.filter((s) => scenarios.some((o) => o.id === s.id));
    const room = MAX - scenarios.length;
    if (list.length - same.length > room) throw fail(`${room === 1 ? 'só cabe mais 1 cenário' : `só cabem mais ${room} cenários`}: exclua um para importar`);
    const finish = () => {
      scenarios = [...scenarios.map((o) => list.find((s) => s.id === o.id) || o), ...list.filter((s) => !same.includes(s))];
      save();
      view = null; // so that show() draws it even when it is the one on screen
      show(list[0].id);
      toast([plural(list.length, 'cenário importado', 'cenários importados'), lost && `${plural(lost, 'movimentação inválida ficou', 'movimentações inválidas ficaram')} de fora`, noTag && `${plural(noTag, 'tag não existe', 'tags não existem')} nesta conta`].filter(Boolean).join('. '));
    };
    if (!same.length) return finish();
    confirm({
      title: 'importar cenários', yes: 'substituir', run: finish,
      text: `${scenarios.filter((o) => same.some((s) => s.id === o.id)).map((s) => `"${s.nome}"`).join(', ')} já ${same.length === 1 ? 'existe' : 'existem'} aqui. importar troca pela versão do arquivo.`,
    });
  }

  // ---------- a movement ----------
  let cardUsed = null; // the last card chosen here, for the next movement
  const noteOf = (it) => (ignored(it) ? 'as tags escolhidas não contam no saldo do dia' : '');
  // The fields of the app's own form. editing: the movement to change, in the app's order, or none for a new one,
  // in two lines: what it is (type, name, value), then how it repeats, its tags, card and bill.
  // The button and the error go wherever the window has its foot
  function movementForm({ sc, day, editing = null, done }) {
    let draft;
    let lastField = null; // the field last written in
    let bought = day; // the day of the movement, or of the purchase when a card moves it to its bill
    const chevron = editing ? I.downBig : I.right;
    const row = (html, label, on) => h('button', { class: 'adb-s-row', 'aria-label': label, on: { click: on } }, h('i', { html }), h('span'), h('i', { html: chevron }));
    const amount = h('input', { inputmode: 'decimal', autocomplete: 'off', placeholder: '0,00', maxlength: 14, 'aria-label': 'valor' });
    const amountRow = h('label', { class: 'adb-s-row adb-s-value' }, h('i', { html: I.money }), h('span', {}, 'R$'), amount);
    const type = row('', 'tipo', () => pick('mudar para', Object.entries(TYPES).map(([value, t]) => ({ value, label: t.label, html: typeIcon(value) })), draft.tipo, (v) => {
      if (v !== draft.tipo) setCard(v === 'Cartao' ? lastCard() : null);
      draft.tipo = v;
      refresh();
      (lastField?.offsetParent ? lastField : desc).focus({ preventScroll: true }); // back to where one was writing
    }));
    const desc = h('input', { maxlength: 80, autocomplete: 'off', 'aria-label': 'descrição' });
    const descRow = h('label', { class: 'adb-s-row' }, h('i', { html: I.write }), desc);
    const cardRow = row(I.card, 'cartão', () => pickCard(draft.cartao?.id, (c) => { if (c) cardUsed = c.id; setCard(c); refresh(); }));
    // a new one is of the day clicked, which the window already says; an edit may move it
    const dateRow = h('button', { class: 'adb-s-row', 'aria-label': 'data', on: { click: () => pickDay(bought, (v) => {
      bought = v;
      const card = draft.cartao && cards?.find((c) => c.id === draft.cartao.id);
      if (draft.cartao && !card) draft.cartao.compra = bought; // a card that is gone: its bill stays where it was
      else setCard(card);
      refresh();
    }) } }, h('i', { html: I.calendar }), h('span'), h('small'), h('i', { html: chevron }));
    const dueRow = h('button', { class: 'adb-s-row', 'aria-label': 'vencimento', on: { click: () => pickDue(draft.data, cards?.find((c) => c.id === draft.cartao.id)?.vence, (v) => { draft.data = v; refresh(); }) } },
      h('i', { html: I.calendar }), h('span', {}, editing ? 'vencimento da fatura' : 'vencimento'), h('small'), h('i', { html: chevron }));
    const repeat = row(I.repeat, 'repetição', () => {
      const all = Object.entries(REPEATS).map(([value, x]) => ({ value, label: x.label, info: x.info }));
      if (draft.tipo === 'Cartao') all.unshift(all.pop()); // as the app does: a card is mostly for installments
      pick('repetir', [...all, { value: 'none', label: 'não repete' }], draft.rep?.tipo || 'none', (v) => {
        if (v === draft.rep?.tipo) return; // the same one: what was deleted of it stays deleted
        const times = draft.rep?.vezes || MIN_TIMES;
        draft.rep = v === 'none' ? null : { tipo: v, ...((v === 'installments' || (draft.rep?.vezes && draft.rep.tipo !== 'installments')) && { vezes: times }) };
        refresh();
      });
    });
    const until = row(I.until, 'até quando', () => pick('até quando', [{ value: 'indefinite', label: 'a perder de vista' }, { value: 'count', label: 'número de repetições' }], draft.rep.vezes ? 'count' : 'indefinite', (v) => {
      if (v === 'count') draft.rep.vezes ||= MIN_TIMES; else delete draft.rep.vezes;
      delete draft.rep.fim; // a new end replaces the one that deleting left
      refresh();
    }));
    const times = h('input', { inputmode: 'numeric', autocomplete: 'off', maxlength: 2, title: `De ${MIN_TIMES} a ${MAX_TIMES}`, 'aria-label': 'número de vezes' });
    const step = (html, label, by) => h('button', { class: 'adb-s-icon', 'aria-label': label, title: label, html, on: { click: () => { draft.rep.vezes = Math.min(MAX_TIMES, Math.max(MIN_TIMES, draft.rep.vezes + by)); times.value = String(draft.rep.vezes); refresh(); } } });
    const less = step(I.minus, 'Diminuir', -1);
    const more = step(I.plus, 'Aumentar', 1);
    const ofEach = h('span');
    const timesRow = h('div', { class: 'adb-s-row adb-s-count' }, h('i', { html: I.hash }), times, ofEach, less, more);
    const tagsRow = row(I.label, 'tags', () => pickTags(draft, refresh));
    const each = h('p', { class: 'adb-s-note' });
    const formErr = h('p', { class: 'adb-s-err', role: 'alert' });
    const submit = primary('', '', () => send());
    const node = h('div', { class: 'adb-s-form', role: 'group', 'aria-label': editing ? 'editar movimentação' : 'nova movimentação' }, editing ? null : h('h4', {}, 'nova movimentação'),
      h('div', { class: 'adb-s-rows' }, ...(editing
        ? [amountRow, type, descRow, cardRow, dateRow, dueRow, repeat, until, timesRow, tagsRow]
        : [h('div', { class: 'adb-s-first' }, type, descRow, amountRow), h('div', { class: 'adb-s-second' }, repeat, until, timesRow, tagsRow, cardRow, dueRow)])), each, ...(editing ? [] : [formErr, submit]));

    // the card the app would suggest: the last one used, here or there
    const lastCard = () => {
      let id = cardUsed;
      try { id ||= localStorage.getItem(`brenoschool-last-selected-credit-card:${owner}`)?.trim(); } catch { /* none */ }
      return cards?.find((c) => c.id === id) || null;
    };
    // with a card, the movement goes to the day its bill is due; without one, back to the day of the purchase
    function setCard(card) {
      draft.cartao = card ? { id: card.id, nome: card.nome, compra: bought } : null;
      draft.data = card ? billDate(bought, card) : bought;
    }

    desc.addEventListener('input', () => { draft.descricao = desc.value; formErr.textContent = ''; refresh(); });
    amount.addEventListener('input', () => {
      amount.value = draft.text = maskAmount(amount.value);
      amount.setSelectionRange(amount.value.length, amount.value.length);
      formErr.textContent = '';
      refresh();
    });
    times.addEventListener('focus', () => times.select());
    times.addEventListener('input', () => { times.value = times.value.replace(/\D/g, ''); if (Number(times.value) >= MIN_TIMES) { draft.rep.vezes = Number(times.value); refresh(); } });
    times.addEventListener('blur', () => { if (draft?.rep?.vezes) times.value = String(draft.rep.vezes); });
    node.addEventListener('focusin', (e) => { if (e.target.tagName === 'INPUT') lastField = e.target; });
    // Enter adds, or saves
    node.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
      e.preventDefault();
      send();
    });

    const plainItem = (x, valor) => ({ id: x.id, data: x.data, tipo: x.tipo, descricao: x.descricao.trim(), valor, tags: x.tags, ...(x.rep && { rep: cleanRep(x.rep) }), ...(x.cartao && { cartao: { id: x.cartao.id, nome: x.cartao.nome, compra: x.cartao.compra } }) });
    const build = () => plainItem({ ...draft, id: editing?.id || uid() }, amountOf(draft.text || '0'));
    const original = editing && JSON.stringify(plainItem(editing, editing.valor)); // the same order of keys as build(): only the content counts
    const dirty = () => (editing ? JSON.stringify(build()) !== original : !!(draft.text || draft.descricao.trim() || draft.tags.length));
    function reset(tipo = 'Saida') {
      lastField = null;
      bought = editing ? editing.cartao?.compra || editing.data : day;
      draft = editing ? { ...plainItem(editing, editing.valor), text: decimals.format(editing.valor), rep: editing.rep ? { ...editing.rep } : null } : { data: day, tipo, descricao: '', text: '', tags: [], rep: null };
      if (!editing && tipo === 'Cartao') setCard(lastCard());
      desc.value = draft.descricao;
      amount.value = draft.text;
      formErr.textContent = '';
      refresh();
    }
    function refresh() {
      const t = TYPES[draft.tipo];
      const set = (b, ...kids) => b.children[1].replaceChildren(...kids);
      type.firstChild.innerHTML = typeIcon(draft.tipo);
      set(type, t.label);
      desc.placeholder = 'descrição';
      const card = draft.tipo === 'Cartao';
      cardRow.hidden = !card;
      set(cardRow, draft.cartao ? draft.cartao.nome : h('span', { class: 'adb-s-hint' }, 'escolha um cartão'));
      dateRow.hidden = !editing;
      dateRow.children[1].textContent = draft.cartao ? 'data da compra' : editing?.rep ? 'começa em' : 'data';
      dueRow.hidden = !draft.cartao;
      dateRow.querySelector('small').textContent = shortDate(bought);
      dueRow.querySelector('small').textContent = shortDate(draft.data);
      set(repeat, draft.rep ? REPEATS[draft.rep.tipo].label : 'não repete');
      const parts = draft.rep?.tipo === 'installments';
      until.hidden = !draft.rep || parts;
      timesRow.hidden = !draft.rep?.vezes;
      set(until, draft.rep?.vezes ? 'número de repetições' : 'a perder de vista');
      if (draft.rep?.vezes && document.activeElement !== times) times.value = String(draft.rep.vezes);
      const chips = known(draft).map((x) => { const c = h('em', {}, x.nome); c.style.background = tagColor(x.cor); return c; });
      set(tagsRow, chips.length ? h('span', { class: 'adb-s-chips' }, ...chips) : 'tags');
      ofEach.textContent = parts ? `de ${money(share(build()))}` : 'vezes';
      less.disabled = !(draft.rep?.vezes > MIN_TIMES);
      more.disabled = !(draft.rep?.vezes < MAX_TIMES);
      each.textContent = [
        draft.cartao ? `compra de ${dayLabel(draft.cartao.compra)}. sai do saldo no vencimento da fatura, ${dayLabel(draft.data)}` : card ? `sem cartão, sai do saldo em ${dayLabel(draft.data)}` : '',
        editing?.rep ? 'a mudança vale para todas as vezes' : '', editing?.rep && draft.rep?.tipo === editing.rep.tipo && (editing.rep.sem || editing.rep.fim) ? 'as que você apagou continuam apagadas' : '', noteOf(draft)].filter(Boolean).join('. ');
      submit.textContent = editing ? 'salvar edição' : 'adicionar'; // the colour and the field next to it say the type
      if (!editing) submit.setAttribute('aria-label', `adicionar ${t.label}`);
      submit.style.setProperty('--c', t.color);
    }

    function send() {
      const it = build();
      const bad = (text, n) => { formErr.textContent = text; n.focus(); return false; };
      if (!it.valor) return bad('informe um valor maior que zero', amount);
      if (it.descricao.length === 1) return bad('descrição precisa ter ao menos 2 caracteres', desc);
      if (share(it) < 0.01) return bad(`cada parcela precisa ser de pelo menos ${money(0.01)}`, amount);
      if (!editing && sc.itens.length >= MAX_ITEMS) return bad(`limite de ${MAX_ITEMS} movimentações por cenário`, desc);
      sc.itens = editing ? sc.itens.map((x) => (x.id === it.id ? it : x)) : [...sc.itens, it];
      save();
      paint();
      if (!editing) reset(it.tipo);
      done(it);
      if (!editing) focus(); // ready for the next one, below a list that has just grown
      // a bill is due on another day: it is not in the list of this one
      if (!sums.get(day)?.items.some((o) => o.item.id === it.id)) toast(`${editing ? 'salva' : 'adicionada'} em ${dayLabel(it.data)}${it.cartao ? ', no vencimento da fatura' : ''}`);
    }
    // far enough down to see the next fields too
    const focus = (scroll = true) => { (editing ? amount : desc).focus({ preventScroll: true }); if (scroll) (node.offsetHeight <= node.closest('.adb-s-body').clientHeight ? node : descRow.parentNode).scrollIntoView({ block: 'nearest' }); };
    // what was typed and not added is only lost on purpose
    const guard = (go) => (dirty() ? confirm({
      title: editing ? 'descartar alterações?' : 'descartar movimentação?', yes: 'descartar', no: 'continuar editando', danger: true, run: go,
      text: editing ? 'o que você mudou nesta movimentação ainda não foi salvo.' : 'você começou uma movimentação e ainda não a adicionou à simulação.',
    }) : go());
    reset();
    return { node, formErr, submit, focus, guard };
  }

  // an edit has its own window, over the day's
  function openEdit(sc, day, item, done) {
    const w = win('editar movimentação', { small: true, sub: dayLabel(day), close: () => form.guard(() => dropLayer(w.layer)) });
    w.card.classList.add('adb-s-edit');
    const form = movementForm({ sc, day, editing: item, done: (it) => { dropLayer(w.layer); done(it); } });
    w.body.append(form.node);
    w.foot.append(form.formErr, form.submit, plain('cancelar', () => w.layer.close()));
    form.focus();
  }

  // ---------- the day ----------
  let hadOpen = false; // the app's movements showing: as left, from one day to the next, until the page is left
  function openDay(day, opener) {
    const sc = current();
    if (!sc) return;
    document.getElementById('adb-s-toast')?.remove();
    const month = day.slice(0, 7);
    const items = () => sums.get(day)?.items || [];
    const changed = () => { save(); paint(); draw(); };

    const w = win(`${Number(day.slice(8))} de ${monthLong(day)}`, { opener, sub: sc.nome, close: () => form.guard(leave) });
    const leave = () => { clearTimeout(timer); save(); dropLayer(w.layer); };
    w.card.classList.add('adb-s-day');
    const sum = h('div', { class: 'adb-s-sum' });
    const why = h('dl', { class: 'adb-s-why' });
    // made once: the list around it is drawn again at each change
    const list = h('ul', { class: 'adb-s-list' });
    const had = h('div', { class: 'adb-s-had' });
    const createAll = h('button', { class: 'adb-s-create', title: 'Criar no app todas as movimentações simuladas neste dia', on: { click: () => create(items().map((o) => o.item)) } }, h('i', { html: I.create }), 'criar todas no app');
    const title = h('div', { class: 'adb-s-title' }, h('h4', {}, 'movimentações'), createAll);
    const moves = h('div', { class: 'adb-s-moves' }, title, h('div', { class: 'adb-s-sheetlike' }, list));

    // ----- the daily forecast of this month, only in this scenario -----
    let timer = 0;
    const rest = [...sums.keys()].filter((d) => d.startsWith(month) && d > today()).length;
    const daily = h('input', { inputmode: 'decimal', autocomplete: 'off', maxlength: 14, 'aria-label': `previsão do diário por dia em ${monthLong(month)}`, placeholder: decimals.format(forecast), disabled: !rest });
    const dailyApp = h('span');
    // empty is the app's value, there in grey. A zero typed is a zero; deleting down to zero empties it
    daily.value = sc.diario?.[month] === undefined ? '' : decimals.format(sc.diario[month]);
    daily.addEventListener('input', (e) => {
      let digits = daily.value.replace(/\D/g, '');
      if (!Number(digits) && e.inputType?.startsWith('delete')) digits = '';
      daily.value = digits ? maskAmount(digits) || '0,00' : '';
      daily.setSelectionRange(daily.value.length, daily.value.length);
      const v = amountOf(daily.value);
      sc.diario ||= {};
      if (!digits || v === forecast) delete sc.diario[month]; else sc.diario[month] = v;
      clearTimeout(timer);
      timer = setTimeout(save, 400);
      paint();
      draw();
    });
    daily.addEventListener('focus', () => daily.select());
    daily.addEventListener('blur', () => { if (sc.diario?.[month] === undefined) daily.value = ''; });
    const dailyBox = h('div', { class: 'adb-s-daily' }, h('i', { html: FORECAST_ICON }),
      h('div', {}, h('b', {}, `previsão do diário de ${monthLong(month)}`), h('small', {}, rest ? `por dia, ${rest === 1 ? 'no dia que falta' : `nos ${rest} dias que faltam`} do mês. só neste cenário` : 'este mês não tem mais dias com previsão'), h('small', {}, dailyApp)),
      h('label', { class: 'adb-s-in adb-s-money' }, h('span', {}, 'R$'), daily));

    const form = movementForm({ sc, day, done: () => draw() });

    // ----- what is on screen -----
    function draw() {
      const s = sums.get(day);
      if (!s) return;
      const chip = (label, n) => { const c = h('span', { class: 'adb-s-chip' }, h('small', {}, label), h('b', {}, money(n))); c.style.background = `var(--color-balance-${tone(n)})`; return c; };
      sum.replaceChildren(chip('saldo atual', s.real), h('i', { html: I.arrow }), chip('saldo neste cenário', s.sim));
      const all = reasons(s);
      // the "i" explains only the lines on screen
      const [gap, ...parts] = GAP_INFO;
      const gapInfo = info('diferença entre os saldos', [gap, ...parts.filter(([name]) => all.some(([k]) => k.toLowerCase() === name))]);
      why.replaceChildren(h('dt', {}, 'diferença entre os saldos', gapInfo), h('dd', {}, signed(cents(s.sim - s.real))), ...all.flatMap(([k, v]) => {
        const past = k.includes('anteriores') ? [...sums].filter(([d]) => d < day).flatMap(([d, x]) => x.items.filter((o) => effect(o.item)).map((o) => `${dayLabel(d)}: ${o.item.descricao || TYPES[o.item.tipo].label}, ${signedValue(o.item, symbol)}`)) : [];
        const tip = k.startsWith('Impacto') ? `Diferença para o diário previsto no app, somada até ${dayLabel(day)}` : past.length ? past.slice(-12).join('\n') + (past.length > 12 ? `\ne mais ${past.length - 12} antes` : '') : undefined;
        const more = past.length ? ` (${past.length})` : '';
        return [h('dt', { title: tip }, k.toLowerCase() + more), h('dd', { title: tip }, signed(v))];
      }));
      why.parentNode.hidden = !all.length;
      dailyApp.textContent = `diário previsto no app: ${money(forecast)}`;
      const now = items();
      moves.hidden = !now.length;
      createAll.hidden = now.length < 2; // for a single one there is its own icon
      list.replaceChildren(...now.map(drawRow));
      drawHad();
    }

    // ----- the day by type: only what is in the app, and only to look at. What the scenario adds is in the simulation -----
    const opened = new Set(); // the types with the app's movements showing
    const KINDS = [['Entrada', 'entradas'], ['Saida', 'saídas'], ['Diario', 'diário'], ['Cartao', 'cartão de crédito'], ['Economia', 'economias']];
    function drawHad() {
      const sum = totals.get(day);
      had.hidden = !sum;
      if (!sum) return;
      let now = entered.get(day);
      if (!now) {
        now = {};
        entered.set(day, now);
        const mine = now;
        readDay(day).then((all) => { mine.list = all; }, (e) => { mine.error = e.message; }).then(() => { if (layers.includes(w.layer) && entered.get(day) === mine) drawHad(); });
      }
      const ahead = day > today(); // as the app: the forecast adds to what was entered, from tomorrow on
      const planned = ahead ? forecast : 0;
      const cols = KINDS.map(([tipo, label]) => {
        const sign = tipo === 'Entrada' ? 1 : -1;
        const mine = now.list?.filter((m) => m.tipo === tipo) || [];
        const extra = tipo === 'Diario' ? planned : 0;
        const app = cents(sign * (sum[tipo] + extra));
        return { tipo, label, sign, mine, extra, app };
      });
      const focused = had.contains(document.activeElement) && document.activeElement.dataset.type;
      const again = now.error && h('p', { class: 'adb-s-again', role: 'status' }, `${now.error}. `, h('button', { on: { click: () => { entered.delete(day); drawHad(); form.focus(false); } } }, 'tentar de novo'));
      // closed, the line still tells what is inside: the total of each type that has any
      const some = cols.filter((c) => c.app);
      const peek = hadOpen ? h('small', {}, 'no app') : h('span', { class: 'adb-s-peek' }, ...(some.length ? some.map((c) => h('span', { title: c.label }, h('i', { html: typeIcon(c.tipo, 14) }), signed(c.app))) : ['nada no app']));
      const top = h('h3', {}, h('button', { class: 'adb-s-type adb-s-cols', 'data-type': 'dia', title: hadOpen ? 'Recolher' : 'Expandir', 'aria-expanded': String(hadOpen), on: { click: () => { hadOpen = !hadOpen; drawHad(); } } }, h('span', { class: 'adb-s-named' }, h('i', { html: I.actual }), 'movimentações deste dia'), peek, h('i', { class: 'adb-s-turn', html: I.down })));
      had.replaceChildren(top, ...(hadOpen ? cols : []).map(({ tipo, label, sign, mine, extra, app }) => {
        const line = (name, v, more = [], html) => h('li', {}, h('div', { class: 'adb-s-what' }, h('span', {}, html ? h('i', { html }) : null, name), ...more), h('span', {}, signed(sign * v)));
        const lines = [...(extra ? [line('previsão do diário', extra, [], FORECAST_ICON)] : []), ...mine.map((m) => {
          const chips = known(m).map((x) => { const c = h('em', {}, x.nome); c.style.background = tagColor(x.cor); return c; });
          return line(m.descricao || TYPES[tipo].label, m.valor, [chips.length ? h('span', { class: 'adb-s-chips' }, ...chips) : null, noteOf(m) ? h('small', {}, noteOf(m)) : null].filter(Boolean));
        })];
        if (sum[tipo] && !now.list && !now.error) lines.push(h('li', {}, h('small', { role: 'status' }, 'carregando...')));
        const on = lines.length > 0 && opened.has(tipo);
        const sub = [extra ? 'previsão' : '', mine.length ? countOf(mine.length) : ''].filter(Boolean).join(' + ');
        const cells = [h('i', { html: typeIcon(tipo) }), h('span', {}, label, sub ? h('small', {}, sub) : null), h('b', { 'data-zero': app ? undefined : '' }, signed(app))];
        return h('div', { class: 'adb-s-group' }, lines.length ? h('button', { class: 'adb-s-type', 'data-type': tipo, 'aria-expanded': String(on), on: { click: () => { if (!opened.delete(tipo)) opened.add(tipo); drawHad(); } } }, ...cells, h('i', { class: 'adb-s-turn', html: I.down })) : h('div', { class: 'adb-s-type', 'data-type': tipo }, ...cells),
          on ? h('ul', { class: 'adb-s-detail', 'data-of': tipo }, ...lines) : null);
      }), (hadOpen && again) || '');
      if (focused) had.querySelector(`button[data-type="${focused}"]`)?.focus({ preventScroll: true });
    }

    function drawRow({ item, n }) {
      const again = item.rep ? repeatText(item, n) : '';
      const chips = known(item).map((x) => { const c = h('em', {}, x.nome); c.style.background = tagColor(x.cor); return c; });
      const li = h('li', { 'data-id': item.id },
        h('i', { html: typeIcon(item.tipo) }),
        h('div', { class: 'adb-s-what' }, h('b', {}, item.descricao || TYPES[item.tipo].label), h('small', {}, [item.descricao && TYPES[item.tipo].label, item.cartao?.nome, again].filter(Boolean).join(' · ')), chips.length ? h('span', { class: 'adb-s-chips' }, ...chips) : null, noteOf(item) ? h('small', {}, noteOf(item)) : null),
        h('div', { class: 'adb-s-side' }, h('b', {}, signedValue(item)),
          h('div', {}, icon(I.create, 'Criar no app', () => create([item]), 'adb-s-orange'),
            icon(I.pencil, 'Editar', () => openEdit(sc, day, item, () => { draw(); (list.querySelector(`[data-id="${item.id}"] [aria-label="Editar"]`) || form).focus(); })),
            icon(I.trash, 'Apagar da simulação', () => remove(item, n), 'adb-s-red'))));
      return li;
    }
    // as in the app: a repetition asks how much of it goes
    function remove(item, n) {
      const put = (next) => () => {
        sc.itens = next ? sc.itens.map((x) => (x.id === item.id ? next : x)) : sc.itens.filter((x) => x.id !== item.id);
        changed();
        setTimeout(() => form.focus()); // after the question gives the focus back
      };
      const text = 'essa ação não poderá ser desfeita.';
      if (!item.rep) return confirm({ title: 'apagar movimentação', text, yes: 'apagar', danger: true, run: put(null) });
      confirm({ title: 'apagar repetições', text, yes: 'apagar somente esta', danger: true, run: put(without(item, n)),
        also: [['apagar esta e as próximas', put(without(item, n, true))], ['apagar todas', put(null)]] });
    }

    // the movement being written stays in the form
    const create = (list) => askCreate(sc, list, { day, done: draw });

    // the balances stay on top, out of the scroll: they answer to each change. Then the day, the simulation and what comes out of it
    w.card.insertBefore(sum, w.body);
    w.body.append(had, h('section', { class: 'adb-s-sim' }, h('h3', { class: 'adb-s-named' }, h('i', { 'data-of': 'scenario', html: I.scenario }), 'simulação'), h('div', { class: 'adb-s-mine' }, h('div', { class: 'adb-s-sheetlike' }, dailyBox), moves, form.node)), h('section', { class: 'adb-s-res' }, why));
    w.foot.remove(); // the button is of the new movement, not of the whole window
    draw();
    form.focus(false); // the numbers of the day stay in sight
  }

  // ---------- pickers, over the day's window ----------
  function sheet(card) {
    const layer = openLayer(h('div', { class: 'adb-s-shade adb-s-over' }, card));
    layer.node.addEventListener('click', (e) => { if (e.target === layer.node) layer.close(); });
    return layer;
  }
  // options: [{ value, label, info, html }]
  function pick(title, options, value, on) {
    const card = h('div', { class: 'adb-s-sheet', role: 'listbox', 'aria-label': title }, h('div', { class: 'adb-s-cap' }, title),
      ...options.map((o) => h('button', { class: 'adb-s-opt', role: 'option', 'aria-selected': String(o.value === value), on: { click: () => { layer.close(); on(o.value); } } },
        o.html ? h('i', { html: o.html }) : null, h('span', {}, h('b', {}, o.label), o.info ? h('small', {}, o.info) : null), o.value === value ? h('i', { html: I.check }) : null)));
    const layer = sheet(card);
    (card.querySelector('[aria-selected="true"]') || card.querySelector('button')).focus();
  }
  function pickCard(value, on) {
    const none = { value: '', label: 'sem cartão' };
    if (cards?.length) return pick('cartão', [...cards.map((c) => ({ value: c.id, label: c.nome, info: `fecha dia ${c.fecha}, vence dia ${c.vence}` })), none], value || '', (v) => on(cards.find((c) => c.id === v) || null));
    const ok = primary('entendi', '', () => layer.close());
    const layer = sheet(h('div', { class: 'adb-s-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'cartão' }, h('div', { class: 'adb-s-cap' }, 'cartão'),
      h('p', { class: 'adb-s-none' }, cards ? 'sem cartões por aqui. cadastre o seu no menu do app, em cartões, e sincronize.' : 'não foi possível carregar os cartões. sincronize e tente de novo.'), h('div', { class: 'adb-s-end' }, ok)));
    ok.focus();
  }
  // which bill: only the month changes, the day is the card's
  // The app's own calendar: six weeks, with the days around the month. Only those of the horizon can be chosen
  function pickDay(value, on) {
    const all = [...sums.keys()].sort();
    const inside = (m) => m >= all[0].slice(0, 7) && m <= all.at(-1).slice(0, 7);
    const move = (iso, days) => new Date(Date.parse(iso) + days * 864e5).toISOString().slice(0, 10);
    const near = (m, by) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)) - 1 + by, 1)).toISOString().slice(0, 7);
    let month = inside(value.slice(0, 7)) ? value.slice(0, 7) : all[0].slice(0, 7);
    const label = h('b', { 'aria-live': 'polite' });
    const nav = (html, name, by) => h('button', { 'aria-label': name, html, on: { click: () => draw(near(month, by)) } });
    const prev = nav(I.before, 'Mês anterior', -1);
    const next = nav(I.after, 'Próximo mês', 1);
    const grid = h('div', { class: 'adb-s-days' });
    function draw(m) {
      month = m;
      label.textContent = `${LONG[Number(m.slice(5)) - 1]}/${m.slice(0, 4)}`;
      prev.disabled = !inside(near(m, -1));
      next.disabled = !inside(near(m, 1));
      const start = move(`${m}-01`, -new Date(`${m}-01T00:00:00Z`).getUTCDay());
      grid.replaceChildren(...['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((x) => h('span', { 'aria-hidden': 'true' }, x)), ...Array.from({ length: 42 }, (_, k) => {
        const d = move(start, k);
        return h('button', { 'data-day': d, 'data-out': d.slice(0, 7) === m ? undefined : '', 'aria-label': dayLabel(d), 'aria-current': d === today() ? 'date' : undefined, 'aria-pressed': String(d === value), disabled: !sums.has(d), on: { click: () => { layer.close(); on(d); } } }, String(Number(d.slice(8))));
      }));
    }
    grid.addEventListener('keydown', (e) => {
      const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (!by || !e.target.dataset.day) return;
      e.preventDefault();
      const d = move(e.target.dataset.day, by);
      if (!sums.has(d)) return;
      if (d.slice(0, 7) !== month) draw(d.slice(0, 7));
      grid.querySelector(`[data-day="${d}"]`).focus();
    });
    draw(month);
    const layer = sheet(h('div', { class: 'adb-s-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Selecionar data' }, h('div', { class: 'adb-s-cap' }, 'data'),
      h('div', { class: 'adb-s-calendar' }, h('div', { class: 'adb-s-month' }, prev, label, next), grid)));
    (grid.querySelector('[aria-pressed="true"]:enabled') || grid.querySelector('button:enabled')).focus();
  }
  function pickDue(value, vence, on) {
    let [y, m, d] = value.split('-').map(Number);
    d = vence || d;
    const iso = () => new Date(Date.UTC(y, m - 1, Math.min(d, new Date(Date.UTC(y, m, 0)).getUTCDate()))).toISOString().slice(0, 10);
    const label = h('b', { 'aria-live': 'polite' }, dayLabel(iso()));
    const go = (by) => { m += by; if (m < 1) { m = 12; y--; } else if (m > 12) { m = 1; y++; } label.textContent = dayLabel(iso()); };
    const ok = primary('salvar', '', () => { layer.close(); on(iso()); });
    const layer = sheet(h('div', { class: 'adb-s-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'vencimento da fatura' }, h('div', { class: 'adb-s-cap' }, 'vencimento da fatura'),
      h('div', { class: 'adb-s-due' }, icon(I.left, 'Mês anterior', () => go(-1)), label, icon(I.right, 'Próximo mês', () => go(1))), h('div', { class: 'adb-s-end' }, ok)));
    ok.focus();
  }
  function pickTags(r, onSave) {
    const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const chosen = new Set(known(r).map((t) => t.id));
    const sorted = [...tags.values()].sort((a, b) => chosen.has(b.id) - chosen.has(a.id) || a.nome.localeCompare(b.nome, 'pt-BR'));
    // Named and marked as the app's own picker, so that bundles.js adds the combinations here too
    const say = (t) => `${chosen.has(t.id) ? 'Remover' : 'Selecionar'} tag ${t.nome}`;
    const rows = sorted.map((t) => {
      const mark = h('i', { class: 'adb-s-flag' });
      mark.style.background = tagColor(t.cor);
      const b = h('button', { class: 'adb-s-opt', 'data-adb-id': t.id, 'aria-label': say(t), 'aria-pressed': String(chosen.has(t.id)), on: { click: () => {
        if (!chosen.delete(t.id)) chosen.add(t.id);
        b.setAttribute('aria-pressed', String(chosen.has(t.id)));
        b.setAttribute('aria-label', say(t));
      } } }, mark, h('span', {}, h('b', {}, t.nome)), h('i', { class: 'adb-s-box', html: I.check }));
      return b;
    });
    const none = h('p', { class: 'adb-s-none' }, tags.size ? 'nenhuma tag encontrada' : 'nenhuma tag criada');
    const box = h('div', { class: 'adb-s-scroll' }, ...rows, none);
    const input = h('input', { placeholder: 'filtrar tags', autocomplete: 'off', 'aria-label': 'Filtrar tags da simulação' });
    const draw = () => {
      const q = norm(input.value.trim());
      sorted.forEach((t, k) => { rows[k].hidden = !norm(t.nome).includes(q); });
      none.hidden = rows.some((b) => !b.hidden);
    };
    const ok = primary('salvar', '', () => {
      r.tags = sorted.filter((t) => chosen.has(t.id)).map((t) => ({ id: t.id, nome: t.nome }));
      layer.close();
      onSave();
    });
    input.addEventListener('input', draw);
    const layer = sheet(h('div', { class: 'adb-s-sheet adb-s-tags', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Selecionar tags' }, h('div', { class: 'adb-s-cap' }, 'tags'),
      h('label', { class: 'adb-s-find' }, h('i', { html: I.search }), input), box, h('div', { class: 'adb-s-end' }, ok)));
    // over the tags, "gerir combinações" and its "apagar": one step back at a time
    layer.close = () => {
      const back = layer.node.querySelector('[data-adb-confirm] [aria-label="fechar"]') || layer.node.querySelector('#adb-bundle-editor [aria-label="voltar"]');
      if (back) back.click(); else dropLayer(layer);
    };
    draw();
    input.focus();
  }

  // ---------- look: the app's own variables, so both themes follow ----------
  const st = document.createElement('style');
  st.textContent = `
${TABLE} td[data-adb-tone] button { position: relative; font-size: 0 !important; }
${TABLE} td[data-adb-tone] button::after { content: attr(data-adb-sim); position: absolute; right: 12px; top: 50%; transform: translateY(-50%); font-size: 14px; line-height: 20px; }
${['red', 'rose', 'sand', 'mint', 'green'].map((c) => `${TABLE} td[data-adb-tone="${c}"] { background: var(--color-balance-${c}) !important; }`).join('\n')}
${TABLE} td[data-adb-items] { position: relative; box-shadow: inset 0 0 0 3px var(--color-text-primary); }
${TABLE} td[data-adb-items] button { font-weight: 700; }
${TABLE} td[data-adb-again] { box-shadow: none; outline: 2px dashed var(--color-text-primary); outline-offset: -2px; }
${TABLE} td[data-adb-again]::before { background: var(--color-bg-surface); color: var(--color-text-primary); }
${TABLE} td[data-adb-start] { position: relative; outline: 3px solid #FF5917; outline-offset: -1px; border-radius: 6px; z-index: 1; }
${TABLE} td[data-adb-start]::after { content: 'clique aqui para simular'; position: absolute; z-index: 3; left: calc(100% + 10px); top: 50%; transform: translateY(-50%); padding: 4px 12px; border-radius: 999px; background: #FF5917; color: #fff; font-size: 14px; line-height: 20px; font-weight: 700; white-space: nowrap; pointer-events: none; }
${TABLE} thead th[data-adb-daily]::after { content: attr(data-adb-daily); display: inline-block; margin-left: 6px; padding: 0 6px 0 21px; border-radius: 8px; background: #EC4899 url("data:image/svg+xml,${encodeURIComponent(FORECAST_ICON.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"').replace('#EC4899', '#fff'))}") 5px 50% / 12px no-repeat; color: #fff; font-size: 12px; line-height: 16px; font-weight: 700; text-transform: none; vertical-align: 1px; }
${TABLE} td[data-adb-items]::before { content: attr(data-adb-items); position: absolute; z-index: 1; left: 8px; top: 50%; transform: translateY(-50%); min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; background: var(--color-text-primary); color: var(--color-text-inverse); font-size: 12px; line-height: 18px; font-weight: 700; text-align: center; pointer-events: none; }
${TABLE} tfoot[data-adb-delta] td { position: sticky; bottom: 0; z-index: 2; height: 48px; padding: 0 12px; border-top: 2px solid var(--color-text-primary); border-right: 1px solid var(--table-grid-line); background: var(--color-bg-surface); color: var(--color-text-primary); font-size: 14px; line-height: 20px; text-align: right; cursor: default; }
${TABLE} tfoot td[data-adb-sign="up"] { background: var(--color-balance-mint); }
${TABLE} tfoot td[data-adb-sign="down"] { background: var(--color-balance-rose); }
${TABLE} tfoot small { display: block; font-size: 12px; line-height: 14px; font-weight: 500; white-space: nowrap; }
${TABLE} tfoot b { display: block; line-height: 18px; }
${TABLE} tfoot td[data-adb-sign="same"] { color: var(--color-text-muted); }
${TABLE} tfoot td[data-adb-sign="same"] b { font-size: 12px; font-weight: 500; }

header:has(> #${BAR}) > span[aria-hidden] { display: none; }
#${BAR} { position: relative; grid-area: 1 / 2; }
header:has(> #${BAR}) { grid-template-columns: minmax(auto, 1fr) auto minmax(auto, 1fr) !important; gap: 12px; }
header:has(> #${BAR}) > :is(h1, .adb-s-facts) { grid-area: 1 / 1; }
header:has(> #${BAR}) > :last-child { grid-area: 1 / 3; }
.adb-s-facts { justify-self: start; box-sizing: content-box; width: max-content; min-width: max-content; display: flex; align-items: center; gap: 4px; }
.adb-s-fact { display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 64px; background: color-mix(in srgb, var(--color-text-primary) 4%, transparent); color: var(--color-text-muted); font-size: 12px; line-height: 18px; font-weight: 500; white-space: nowrap; text-transform: none; }
.adb-s-fact b { color: var(--color-text-primary); font-weight: 700; }
.adb-s-fact i { display: flex; }
.adb-s-fact b[data-is="green"] { color: #529952; }
.adb-s-fact b[data-is="red"] { color: #E62D2D; }
.adb-s-info { display: inline-flex; flex-shrink: 0; margin-left: 4px; border-radius: 50%; color: var(--color-text-muted); cursor: help; }
.adb-s-info:hover, .adb-s-info:focus-visible { color: var(--color-text-primary); }
#adb-s-tip { position: fixed; z-index: 95; box-sizing: border-box; width: min(380px, calc(100vw - 16px)); text-wrap: pretty; padding: 14px 16px; border: 1px solid var(--border-hairline); border-radius: 12px; background: var(--color-bg-surface); color: var(--color-text-primary); box-shadow: 0 8px 24px rgba(0, 0, 0, .18); font-size: 13px; line-height: 18px; font-weight: 500; pointer-events: none; }
#adb-s-tip > b { font-size: 14px; }
#adb-s-tip p { margin: 10px 0 0; }
#adb-s-tip strong { display: block; }
#adb-s-tip .adb-s-key { display: grid; gap: 8px; margin: 12px 0 0; padding: 0; list-style: none; }
.adb-s-key li { display: flex; align-items: flex-start; gap: 10px; }
.adb-s-key i { flex-shrink: 0; width: 18px; height: 18px; margin-top: 1px; box-sizing: border-box; border: 1px solid var(--border-hairline); border-radius: 5px; }
.adb-s-key i[data-adb-sign="up"] { background: var(--color-balance-mint); }
.adb-s-key i[data-adb-sign="down"] { background: var(--color-balance-rose); }
.adb-s-key span { color: var(--color-text-muted); }
.adb-s-key strong { color: var(--color-text-primary); }
.adb-s-pair { display: flex; justify-content: space-between; gap: 12px; margin-top: 4px; }
.adb-s-pair > span { color: var(--color-text-muted); }
${TABLE} tfoot .adb-s-info { position: absolute; left: 8px; top: 50%; margin: -9px 0 0; }
.adb-s-icon.adb-s-sync { border: 1px solid var(--border-hairline); color: var(--color-text-muted); }
.adb-s-icon.adb-s-sync:hover { color: var(--color-text-primary); }
.adb-s-stamp { margin: 0 4px; color: var(--color-text-muted); font-size: 13px; line-height: 20px; font-weight: 500; white-space: nowrap; text-transform: none; }
.adb-s-stamp[hidden] { display: none; }
.adb-s-sync[data-busy] svg { animation: adb-s-turn .8s linear infinite; }
@keyframes adb-s-turn { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .adb-s-turn { transition: none; } .adb-s-sync[data-busy] svg { animation: none; opacity: .4; } }
#${BAR} :is(button, input), #${TOOLS} button, [data-adb-sim-ui] :is(button, input) { font-family: inherit; letter-spacing: 0; }
.adb-s-pill { min-width: clamp(200px, 14vw, 250px); height: 30px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 0 10px 0 14px; border: 2px solid var(--color-border-subtle); border-radius: 999px; background: var(--color-bg-surface); color: var(--color-text-primary); cursor: pointer; }
.adb-s-pill strong { font-size: 16px; line-height: 20px; font-weight: 700; white-space: nowrap; text-transform: none; }
.adb-s-pill span { display: flex; color: var(--color-text-muted); }
.adb-s-pill[data-on] { border-color: #FF5917; }
#${BAR} :is(button, span):focus-visible, #${TOOLS} button:focus-visible, [data-adb-sim-ui] button:focus-visible { outline: 2px solid var(--color-border-focus); outline-offset: -2px; }
#${BAR} > .adb-s-pill:focus-visible, .adb-s-facts .adb-s-info:focus-visible, #${TOOLS} button:focus-visible, [data-adb-sim-ui] :is(.adb-s-main, .adb-s-plain, .adb-s-x, .adb-s-create):focus-visible { outline-offset: 2px; }
/* round, so that the corners of the box around them do not cut the ring */
#${BAR} .adb-s-opt:focus-visible, [data-adb-sim-ui] :is(.adb-s-opt, .adb-s-row):focus-visible { border-radius: 15px; }
[data-adb-sim-ui] .adb-s-second > .adb-s-row:focus-visible { border-color: transparent; border-radius: 16px; outline-offset: -3px; }
[data-adb-sim-ui] .adb-s-edit .adb-s-row:focus-visible { border-radius: 8px; outline-offset: 2px; }
.adb-s-out { position: fixed; inset: 0; z-index: 40; }
.adb-s-menu { position: absolute; z-index: 41; top: calc(100% + 10px); left: 50%; transform: translateX(-50%); width: min(380px, calc(100vw - 32px)); max-height: calc(100vh - 80px); overflow: hidden auto; }
.adb-s-pop { position: absolute; z-index: 42; width: 216px; padding: 4px; }
.adb-s-pop .adb-s-act { min-height: 48px; }
.adb-s-pop .adb-s-act span { display: flex; flex-direction: column; }
.adb-s-pop .adb-s-act small { color: var(--color-text-muted); font-size: 12px; line-height: 16px; font-weight: 500; }
.adb-s-menu, .adb-s-pop, .adb-s-sheet, .adb-s-card { border: 1px solid var(--border-hairline); border-radius: 16px; background: var(--color-bg-surface); color: var(--color-text-primary); box-shadow: 0 0 16px var(--shadow-soft); }
.adb-s-cap { min-height: 44px; display: flex; align-items: center; padding: 12px 16px; border-bottom: 1px solid var(--border-hairline); color: var(--color-text-muted); font-size: 14px; line-height: 20px; font-weight: 700; text-transform: lowercase; }
.adb-s-line { display: flex; align-items: center; padding-right: 8px; border-bottom: 1px solid var(--border-hairline); }
.adb-s-line > .adb-s-opt { flex: 1; width: auto; min-width: 0; border: 0; }
.adb-s-line > .adb-s-opt, .adb-s-line > .adb-s-opt:hover { background: none; }
.adb-s-line:hover { background: var(--color-bg-subtle); }
.adb-s-line > .adb-s-icon { color: var(--color-text-muted); }
.adb-s-line > .adb-s-icon:is(:hover, :focus-visible) { color: var(--color-text-primary); background: color-mix(in srgb, var(--color-text-primary) 10%, transparent); }
.adb-s-line > .adb-s-del:is(:hover, :focus-visible) { color: #E62D2D; }
.adb-s-kind[data-of="scenario"], .adb-s-pill > i[data-of="scenario"] { color: #FF5917; }
.adb-s-pill > i { display: flex; color: var(--color-text-muted); }
.adb-s-pill > i svg { width: 18px; height: 18px; }
.adb-s-kind { color: var(--color-text-muted); }
.adb-s-opt .adb-s-tick { display: inline-flex; margin-left: 6px; vertical-align: -3px; }
.adb-s-acts { padding: 8px; }
.adb-s-acts > small { display: block; padding: 4px 8px; color: var(--color-text-muted); font-size: 12px; line-height: 16px; font-weight: 500; }
.adb-s-act { width: 100%; min-height: 40px; display: flex; align-items: center; gap: 8px; padding: 0 8px; border: 0; border-radius: 8px; background: none; color: var(--color-text-primary); font-size: 14px; line-height: 20px; font-weight: 700; text-align: left; cursor: pointer; }
.adb-s-act i { width: 20px; display: flex; }
.adb-s-act:hover { background: var(--color-bg-subtle); }
.adb-s-act:disabled { opacity: .35; cursor: not-allowed; background: none; }
.adb-s-opt { width: 100%; min-height: 52px; display: flex; align-items: center; gap: 8px; padding: 12px 16px; border: 0; border-bottom: 1px solid var(--border-hairline); background: var(--color-bg-surface); color: var(--color-text-primary); text-align: left; cursor: pointer; transition: background 160ms ease; }
.adb-s-opt:last-child { border-bottom: 0; }
.adb-s-opt:hover, .adb-s-opt:focus-visible { background: var(--color-bg-subtle); }
.adb-s-opt > span { flex: 1; min-width: 0; display: flex; flex-direction: column; text-transform: none; }
.adb-s-opt b { font-size: 14px; line-height: 20px; font-weight: 700; overflow-wrap: anywhere; }
.adb-s-opt small { font-size: 12px; line-height: 16px; font-weight: 500; color: var(--color-text-muted); }
.adb-s-opt i, .adb-s-daily > i, .adb-s-list > li > i, .adb-s-find i { display: flex; flex-shrink: 0; }
#${TOOLS} { display: flex; align-items: center; gap: 4px; }
.adb-s-clear { height: 30px; margin-right: 4px; padding: 0 14px; border: 2px solid var(--color-border-subtle); border-radius: 999px; background: none; color: var(--color-text-primary); font-size: 14px; line-height: 20px; font-weight: 700; white-space: nowrap; cursor: pointer; }
.adb-s-clear:hover { background: var(--color-bg-subtle); }
.adb-s-clear:disabled { opacity: .35; cursor: not-allowed; background: none; }
.adb-s-icon { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--color-text-primary); cursor: pointer; }
.adb-s-icon:hover, .adb-s-x:hover { background: var(--color-bg-subtle); }
.adb-s-red { color: #E62D2D; }

.adb-s-shade { position: fixed; inset: 0; z-index: 70; display: grid; place-items: center; padding: 24px; background: rgba(29, 31, 35, .32); }
.adb-s-over { z-index: 90; background: rgba(29, 31, 35, .18); }
.adb-s-card:focus { outline: 0; }
.adb-s-card { width: 100%; max-width: 560px; max-height: calc(100dvh - 32px); display: flex; flex-direction: column; overflow: hidden; }
.adb-s-small { max-width: 416px; }
.adb-s-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 20px 32px; border-bottom: 1px solid var(--border-hairline); }
.adb-s-head h2 { margin: 0; font-size: 24px; line-height: 30px; font-weight: 700; letter-spacing: 0; }
.adb-s-head p { margin: 0; font-size: 14px; line-height: 20px; font-weight: 500; color: var(--color-text-muted); }
.adb-s-x { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-right: -4px; padding: 0; border: 0; border-radius: 50%; background: none; color: inherit; cursor: pointer; }
.adb-s-body { min-height: 0; padding: 16px 32px; overflow-y: auto; }
.adb-s-body > p { margin: 0 0 8px; font-size: 16px; line-height: 24px; font-weight: 500; overflow-wrap: anywhere; }
.adb-s-foot { display: flex; flex-direction: column; gap: 8px; padding: 8px 32px 24px; }
.adb-s-main, .adb-s-plain { width: 100%; min-height: 40px; padding: 0 24px; border: 2px solid var(--c, var(--color-text-primary)); border-radius: 64px; background: var(--c, var(--color-text-primary)); color: var(--color-text-inverse); font-size: 16px; line-height: 24px; font-weight: 700; cursor: pointer; }
.adb-s-main[style*="--c"] { color: #fff; }
.adb-s-plain { border-color: transparent; background: none; color: var(--color-text-primary); }
.adb-s-plain:hover { background: var(--color-bg-subtle); }
.adb-s-main:hover { filter: brightness(.92); }
.adb-s-danger { border-color: var(--color-border-error); background: var(--color-bg-surface); color: #E62D2D; }
.adb-s-danger:is(:hover, :focus-visible) { border-color: #E62D2D; filter: none; }
.adb-s-main:disabled, .adb-s-plain:disabled { opacity: .72; cursor: not-allowed; }
.adb-s-small .adb-s-body > .adb-s-row { padding: 12px 0; border-bottom: 1px solid var(--border-hairline); }
[data-adb-sim-ui] input:focus { outline: 0; }
[data-adb-sim-ui] input::placeholder { color: var(--color-text-muted); opacity: 1; }
[data-adb-sim-ui] .adb-s-err { margin: 4px 0 0; color: var(--color-feedback-error); font-size: 14px; line-height: 20px; font-weight: 700; }
[data-adb-sim-ui] .adb-s-err:empty, .adb-s-note:empty { display: none; }
.adb-s-note { margin: 4px 0 0; font-size: 14px; line-height: 20px; color: var(--color-text-muted); }
.adb-s-sum { display: flex; gap: 8px; }
.adb-s-chip { flex: 1; min-width: 0; display: flex; flex-direction: column; padding: 8px 12px; border-radius: 8px; color: var(--color-text-primary); }
.adb-s-chip small { font-size: 12px; line-height: 16px; font-weight: 500; }
.adb-s-chip b { font-size: 16px; line-height: 24px; font-weight: 700; }
[data-adb-sim-ui] [hidden] { display: none; }
.adb-s-day .adb-s-what small:empty { display: none; }
.adb-s-res dl { display: grid; grid-template-columns: 1fr auto; gap: 2px 0; margin: 0; font-size: 14px; line-height: 20px; }
.adb-s-res dl dd { font-weight: 500; }
.adb-s-res dl :is(dt, dd):nth-child(-n+2) { margin-bottom: 4px; padding-bottom: 8px; border-bottom: 1px solid var(--border-hairline); color: var(--color-text-primary); font-size: 16px; line-height: 24px; font-weight: 700; }
.adb-s-res dl dt { color: var(--color-text-muted); }
.adb-s-res .adb-s-info { margin-left: 6px; vertical-align: -3px; }
.adb-s-res .adb-s-info svg { width: 16px; height: 16px; }
.adb-s-res dl dd { margin: 0; padding-left: 16px; text-align: right; }
/* it grows with the movements up to the height of a day with two of them; from there on, it scrolls */
.adb-s-day { max-width: 1000px; max-height: min(920px, calc(100dvh - 32px)); }
.adb-s-day > .adb-s-head { border-bottom: 0; padding-bottom: 12px; }
.adb-s-day > .adb-s-sum { align-items: center; padding: 0 32px 16px; border-bottom: 1px solid var(--border-hairline); }
.adb-s-sum > i { display: flex; }
.adb-s-sum > i svg { width: 20px; height: 20px; }
.adb-s-day > .adb-s-body { display: grid; gap: 20px; padding-top: 16px; }
.adb-s-day > .adb-s-body > * { min-width: 0; }
.adb-s-type { box-sizing: border-box; width: calc(100% + 24px); display: grid; grid-template-columns: 20px minmax(0, 1fr) auto 20px; align-items: center; gap: 0 8px; min-height: 40px; margin: 0 -12px; padding: 4px 12px; border: 0; border-radius: 8px; background: none; color: var(--color-text-primary); font-size: 14px; line-height: 20px; font-weight: 500; text-align: right; }
button.adb-s-type { cursor: pointer; transition: background 160ms ease; }
button.adb-s-type:hover { background: var(--color-bg-subtle); }
.adb-s-group { border-top: 1px solid var(--border-hairline); }
.adb-s-type > i { display: flex; justify-content: center; }
.adb-s-type > i + span { text-align: left; }
.adb-s-type small { margin-left: 8px; color: var(--color-text-muted); }
.adb-s-type > b { white-space: nowrap; }
.adb-s-day .adb-s-type > [data-zero] { color: var(--color-text-muted); font-weight: 500; }
.adb-s-had .adb-s-cols { grid-template-columns: auto minmax(0, 1fr) 20px; gap: 4px 12px; min-height: 32px; }
.adb-s-peek { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 2px 14px; color: var(--color-text-muted); font-size: 14px; line-height: 20px; }
.adb-s-peek > span { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
.adb-s-peek i { display: flex; }
.adb-s-had > h3 { font-weight: 500; }
.adb-s-cols > span:first-child { font-size: 16px; line-height: 24px; font-weight: 700; letter-spacing: -.01em; text-align: left; }
.adb-s-turn { color: var(--color-text-muted); transition: transform 160ms ease; }
[aria-expanded="true"] > .adb-s-turn { transform: rotate(180deg); }
.adb-s-day > .adb-s-body > section { margin: 0 -32px; padding: 16px 32px 0; border-top: 1px solid var(--border-hairline); }
.adb-s-named { display: flex; align-items: center; gap: 8px; }
.adb-s-named > i { display: flex; flex-shrink: 0; color: var(--color-text-muted); }
.adb-s-named > i[data-of="scenario"] { color: #FF5917; }
/* closed, its hover is taller, over the space around it: nothing moves */
.adb-s-cols[aria-expanded="false"] { min-height: 44px; margin-top: -6px; margin-bottom: -6px; }
.adb-s-mine { padding: 16px; border-radius: 16px; background: var(--color-bg-subtle); }
.adb-s-sheetlike { padding: 0 16px; border: 1px solid var(--border-hairline); border-radius: 16px; background: var(--color-bg-surface); }
[data-adb-sim-ui] .adb-s-again { margin: 0; padding: 8px 0; border-top: 1px solid var(--border-hairline); font-size: 14px; line-height: 20px; color: var(--color-text-muted); }
.adb-s-again button { padding: 0; border: 0; background: none; color: var(--color-text-primary); font: inherit; font-weight: 700; text-decoration: underline; cursor: pointer; }
.adb-s-detail { margin: 0; padding: 0 28px 8px; list-style: none; font-size: 14px; line-height: 20px; font-weight: 500; }
.adb-s-detail li { display: flex; align-items: flex-start; gap: 8px; padding: 6px 0; color: var(--color-text-muted); }
.adb-s-detail .adb-s-what:has(.adb-s-chips) { flex-flow: row wrap; align-items: center; gap: 4px 8px; }
.adb-s-detail li > span { flex-shrink: 0; white-space: nowrap; }
.adb-s-daily { display: flex; align-items: center; gap: 12px; padding: 12px 0; }
.adb-s-daily > div { flex: 1; min-width: 0; }
.adb-s-daily > .adb-s-in { width: 136px; flex-shrink: 0; }
.adb-s-day b { font-size: 14px; line-height: 20px; font-weight: 700; }
.adb-s-daily b, .adb-s-daily small { display: block; }
.adb-s-day small { font-size: 12px; line-height: 16px; font-weight: 500; }
.adb-s-daily small, .adb-s-what small { color: var(--color-text-muted); }
.adb-s-day .adb-s-chip b { font-size: 16px; line-height: 24px; }
.adb-s-day h3 { margin: 0; font-size: 16px; line-height: 24px; font-weight: 700; letter-spacing: -.01em; }
.adb-s-list { margin: 0; padding: 0; list-style: none; }
.adb-s-list > li { display: flex; align-items: flex-start; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--border-hairline); }
.adb-s-list > li[aria-current] { opacity: .5; }
.adb-s-what { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; overflow-wrap: anywhere; }
.adb-s-side { flex-shrink: 0; display: flex; align-items: center; gap: 8px; }
.adb-s-list .adb-s-side { margin: -4px 0; }
.adb-s-side > div { display: flex; align-items: center; }
.adb-s-chips { min-width: 0; display: flex; flex-wrap: wrap; gap: 4px; }
.adb-s-chips em { box-sizing: border-box; max-width: 100%; padding: 2px 8px; overflow: hidden; border-radius: 4px; color: var(--color-text-primary); font-size: 12px; line-height: 16px; font-style: normal; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
.adb-s-day .adb-s-form { scroll-margin-bottom: 24px; margin-top: 16px; }
.adb-s-day .adb-s-form .adb-s-rows { background: var(--color-bg-surface); }
.adb-s-day .adb-s-form .adb-s-main { width: 100%; margin-top: 12px; }
.adb-s-day > .adb-s-body { padding-bottom: 24px; }
[data-adb-sim-ui] .adb-s-form p { margin: 8px 0 0; }
.adb-s-rows { overflow: hidden; border: 1px solid var(--border-hairline); border-radius: 16px; }
.adb-s-row { box-sizing: border-box; width: 100%; min-height: 52px; display: flex; align-items: center; gap: 8px; padding: 12px 16px; border: 0; border-bottom: 1px solid var(--border-hairline); background: none; color: var(--color-text-primary); font-size: 16px; line-height: 24px; font-weight: 500; text-align: left; }
.adb-s-row:last-child { border-bottom: 0; }
button.adb-s-row { cursor: pointer; transition: background 160ms ease; }
button.adb-s-row:hover { background: var(--color-bg-subtle); }
.adb-s-row > i { width: 24px; display: flex; justify-content: center; flex-shrink: 0; }
.adb-s-row > i:last-child { color: var(--color-text-muted); }
.adb-s-row > span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
[data-adb-sim-ui] .adb-s-row > small { flex-shrink: 0; color: var(--color-text-muted); font-size: 14px; line-height: 20px; }
.adb-s-row input { flex: 1; min-width: 0; width: 100%; height: 24px; padding: 0; border: 0; background: none; color: inherit; font-size: 16px; line-height: 24px; font-weight: 500; }
.adb-s-value > span { flex: none; }
.adb-s-value > span, .adb-s-value input { height: 32px; font-size: 24px; line-height: 32px; font-weight: 700; }
/* editing: the app's own form, a line under each field */
.adb-s-edit .adb-s-body { padding: 8px 32px 4px; }
.adb-s-edit .adb-s-foot { padding: 12px 32px 32px; }
.adb-s-edit .adb-s-rows { overflow: visible; border: 0; border-radius: 0; }
.adb-s-edit .adb-s-row { min-height: 57px; padding: 16px 0; }
.adb-s-edit button.adb-s-row:hover { background: none; }
.adb-s-edit .adb-s-value > span, .adb-s-edit .adb-s-value input { height: 24px; font-size: 16px; line-height: 24px; font-weight: 500; }
.adb-s-hint { color: var(--color-text-muted); }
.adb-s-count { padding-right: 8px; }
[data-adb-sim-ui] .adb-s-count input { flex: none; width: 40px; height: 28px; border: 1px solid var(--border-hairline); border-radius: 6px; font-weight: 700; text-align: center; }
.adb-s-count button:disabled { opacity: .35; cursor: not-allowed; background: none; }
.adb-s-due { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; font-size: 16px; line-height: 24px; }
.adb-s-in { width: 100%; min-height: 40px; display: flex; align-items: center; gap: 8px; padding: 0 12px; border: 1px solid var(--border-hairline); border-radius: 8px; background: var(--color-bg-surface); color: var(--color-text-primary); font-size: 14px; line-height: 20px; font-weight: 500; text-align: left; }
.adb-s-calendar { padding: 16px; }
.adb-s-month { height: 36px; display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.adb-s-month b { font-size: 16px; line-height: 24px; font-weight: 700; }
.adb-s-month button { width: 36px; height: 36px; display: inline-flex; align-items: center; justify-content: center; padding: 0; border: 0; border-radius: 8px; background: none; color: var(--color-text-primary); cursor: pointer; }
.adb-s-month button:hover { background: var(--color-bg-subtle); }
.adb-s-month button:disabled { background: none; color: var(--color-text-muted); opacity: .5; cursor: not-allowed; }
.adb-s-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px 0; }
.adb-s-days > span { height: 28px; display: flex; align-items: center; justify-content: center; margin-bottom: -4px; color: var(--color-text-muted); font-size: 12px; line-height: 16px; font-weight: 700; }
.adb-s-days > button { width: 34px; height: 34px; margin: 1px 0; justify-self: center; padding: 0; border: 0; border-radius: 999px; background: none; color: var(--color-text-primary); font-size: 14px; line-height: 20px; font-weight: 500; cursor: pointer; }
.adb-s-days > button:hover { background: var(--color-bg-subtle); }
.adb-s-days > button[aria-current] { color: #FF5917; font-weight: 700; }
.adb-s-days > button[data-out] { color: var(--color-text-muted); opacity: .52; }
.adb-s-days > button[aria-pressed="true"] { background: #FF5917; color: var(--color-text-inverse); font-weight: 700; }
.adb-s-days > button:disabled { background: none; cursor: not-allowed; }
.adb-s-days > button:disabled:not([data-out]) { opacity: .42; }
[data-adb-sim-ui] .adb-s-days > button:focus-visible { outline-offset: 2px; }
html:not([data-adb-keys]) [data-adb-sim-ui] button:focus-visible { outline: none; }
.adb-s-in:is(:focus, :focus-within) { border-color: var(--color-text-primary); }
.adb-s-money > span { color: var(--color-text-muted); }
.adb-s-money input { flex: 1; min-width: 0; width: 100%; padding: 0; border: 0; background: none; color: inherit; font-size: 14px; line-height: 20px; font-weight: 700; text-align: right; }
.adb-s-money input:disabled { opacity: .5; }
.adb-s-title { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 30px; }
.adb-s-sim > h3 { margin-bottom: 12px; }
.adb-s-moves { margin-top: 16px; }
.adb-s-moves > .adb-s-title { margin-bottom: 8px; }
.adb-s-day h4 { margin: 0; font-size: 14px; line-height: 20px; font-weight: 700; }
.adb-s-day .adb-s-form > h4 { margin-bottom: 8px; }
.adb-s-detail .adb-s-what > span > i { display: inline-flex; margin-right: 6px; vertical-align: -2px; }
.adb-s-detail .adb-s-what > span > i svg { width: 14px; height: 14px; }
.adb-s-mine .adb-s-list > li { display: grid; grid-template-columns: 16px minmax(0, 1fr) auto; gap: 2px 8px; border-top: 1px solid var(--border-hairline); border-bottom: 0; }
.adb-s-mine .adb-s-list > li:first-child { border-top: 0; }
.adb-s-mine .adb-s-list .adb-s-what { display: contents; }
.adb-s-mine .adb-s-list .adb-s-what > :not(b) { grid-column: 2 / -1; }
.adb-s-mine .adb-s-list .adb-s-what > b { overflow-wrap: anywhere; }
.adb-s-day .adb-s-list b { font-size: 14px; line-height: 24px; }
.adb-s-list > li > i { height: 24px; align-items: center; }
.adb-s-mine .adb-s-list .adb-s-side { grid-area: 1 / 3; }
.adb-s-body > .adb-s-lead { display: flex; align-items: center; gap: 8px; margin: 0 0 4px; font-weight: 700; }
.adb-s-lead > i { display: flex; flex-shrink: 0; }
.adb-s-points { margin: 0 0 16px; padding: 0 0 0 20px; list-style: disc; font-size: 14px; line-height: 20px; font-weight: 500; overflow-wrap: anywhere; }
.adb-s-points li { margin: 4px 0; padding: 0; }
.adb-s-points li::marker { color: var(--color-text-muted); }
.adb-s-points b { font-weight: 700; }
.adb-s-recapped { --out: 24px; margin: 8px 0 16px; border: solid var(--border-hairline); border-width: 1px 0; }
.adb-s-recap { max-height: 216px; margin: 0 calc(-1 * var(--out)) 0 0; padding: 0 var(--out) 0 0; overflow-y: auto; scrollbar-gutter: stable; list-style: none; font-size: 14px; line-height: 20px; }
.adb-s-recap li { display: flex; align-items: center; gap: 8px; padding: 8px 0; }
.adb-s-recap li + li { border-top: 1px solid var(--border-hairline); }
.adb-s-recap i { display: flex; flex-shrink: 0; }
.adb-s-recap span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.adb-s-recap small { display: block; font-size: 12px; line-height: 16px; color: var(--color-text-muted); }
.adb-s-recap li > b { white-space: nowrap; }
.adb-s-daily input::placeholder { color: var(--color-text-muted); opacity: .8; }
.adb-s-icon.adb-s-orange { color: #FF5917; }
.adb-s-create i { display: flex; }
.adb-s-create svg { width: 16px; height: 16px; }
.adb-s-create { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; white-space: nowrap; height: 30px; padding: 0 14px; border: 2px solid #FF5917; border-radius: 999px; background: none; color: #FF5917; font-size: 14px; line-height: 20px; font-weight: 700; cursor: pointer; }
.adb-s-create:hover { background: color-mix(in srgb, #FF5917 10%, transparent); }
.adb-s-create:disabled { opacity: .35; cursor: not-allowed; background: none; }
.adb-s-sheet { width: min(100%, 368px); max-height: calc(100dvh - 48px); display: flex; flex-direction: column; overflow: hidden; }
.adb-s-sheet .adb-s-opt { flex-shrink: 0; padding: 16px; }
.adb-s-sheet .adb-s-opt > span { gap: 4px; }
.adb-s-sheet .adb-s-opt small { font-size: 14px; line-height: 20px; }
.adb-s-scroll { min-height: 0; max-height: 320px; overflow-y: auto; }
.adb-s-tags .adb-s-scroll { max-height: 440px; }
.adb-s-tags:has(#adb-bundle-editor) { height: min(560px, calc(100dvh - 48px)); }
.adb-s-tags [hidden] { display: none; }
.adb-s-find { height: 48px; display: flex; align-items: center; gap: 8px; padding: 0 16px; border-bottom: 1px solid var(--border-hairline); }
.adb-s-find input { flex: 1; min-width: 0; height: 24px; padding: 0; border: 0; background: none; color: inherit; font-size: 14px; font-weight: 500; }
.adb-s-flag { width: 20px; height: 16px; border-radius: 3px 0 0 3px; clip-path: polygon(0 0, 75% 0, 100% 50%, 75% 100%, 0 100%); }
.adb-s-box { width: 20px; height: 20px; align-items: center; justify-content: center; border: 2px solid var(--border-hairline); border-radius: 4px; color: transparent; }
[aria-pressed="true"] > .adb-s-box { border-color: #FF5917; background: #FF5917; color: #fff; }
.adb-s-end { padding: 16px; border-top: 1px solid var(--border-hairline); }
.adb-s-none { margin: 0; padding: 24px 16px; color: var(--color-text-muted); font-size: 14px; text-align: center; }
#adb-s-toast { position: fixed; left: 0; right: 0; bottom: 0; z-index: 100; }
#adb-s-toast > div { min-height: 48px; display: flex; align-items: center; padding: 12px 16px; background: var(--color-text-primary); color: var(--color-text-inverse); font-size: 14px; line-height: 20px; font-weight: 500; }
.adb-s-facts[data-tight] .adb-s-fact .adb-s-was { display: none; }
@media (max-width: 1200px) { .adb-s-facts { display: none; } }
@media (max-width: 1100px) { header:has(> #${BAR}) { gap: 8px; } .adb-s-pill { min-width: 150px; } }
/* the new movement, in two lines: type, name and value; then repetition, tags, card and bill */
.adb-s-day .adb-s-form { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 0 16px; }
.adb-s-day .adb-s-form > * { grid-column: 1 / -1; }
.adb-s-day .adb-s-form > .adb-s-note { grid-area: 3 / 1; margin-top: 12px; }
.adb-s-day .adb-s-form > .adb-s-err { grid-row: 4; }
.adb-s-day .adb-s-form > .adb-s-main { grid-area: 3 / 2; width: auto; min-width: 160px; margin-top: 12px; }
.adb-s-first, .adb-s-second { display: flex; }
.adb-s-first { border-bottom: 1px solid var(--border-hairline); }
.adb-s-second { flex-wrap: wrap; margin: 0 -1px -1px 0; }
.adb-s-day .adb-s-rows .adb-s-row { width: auto; min-height: 48px; flex: 0 0 auto; padding: 8px 12px; border: 0; font-size: 14px; line-height: 20px; }
.adb-s-day .adb-s-first > .adb-s-row + .adb-s-row { border-left: 1px solid var(--border-hairline); }
.adb-s-day .adb-s-second > .adb-s-row { flex: 1 1 auto; border: solid var(--border-hairline); border-width: 0 1px 1px 0; }
/* type, name and value, each with its icon, as in the app's form. The type opens a list, and says so with a chevron */
.adb-s-day .adb-s-first > button.adb-s-row { gap: 8px; padding-right: 8px; white-space: nowrap; }
.adb-s-first > button svg { display: block; }
.adb-s-first > button > i { width: auto; }
.adb-s-first > .adb-s-value > i { display: none; }
.adb-s-first > label > i { width: 20px; }
.adb-s-first > label > i svg { width: 20px; height: 20px; }
.adb-s-day .adb-s-first > label.adb-s-row { flex: 1 1 0; min-width: 0; }
.adb-s-day .adb-s-first > label.adb-s-value { flex: 0 0 168px; }
.adb-s-first > label:focus-within { box-shadow: inset 0 -2px 0 var(--color-text-primary); }
.adb-s-day .adb-s-first input, .adb-s-day .adb-s-first > .adb-s-value > span { height: 24px; font-size: 14px; line-height: 24px; }
.adb-s-day .adb-s-first > .adb-s-value input { font-size: 16px; text-align: right; }
.adb-s-second svg { width: 20px; height: 20px; }
.adb-s-second .adb-s-row > i { width: 20px; }
@media (max-width: 900px) { .adb-s-day { max-width: 600px; } }
/* a 13 or 14 inch screen: less air, same text, so that the whole day fits */
@media (max-height: 900px) and (min-width: 901px) {
  .adb-s-day > .adb-s-head { padding-top: 14px; padding-bottom: 10px; }
  .adb-s-day > .adb-s-sum { padding-bottom: 12px; }
  .adb-s-day > .adb-s-body { gap: 14px; padding-top: 12px; padding-bottom: 16px; }
  .adb-s-day > .adb-s-body > section { padding-top: 12px; }
  .adb-s-sim > h3 { margin-bottom: 8px; }
  .adb-s-mine { padding: 12px; }
  .adb-s-moves, .adb-s-day .adb-s-form { margin-top: 12px; }
  .adb-s-daily, .adb-s-mine .adb-s-list > li { padding: 8px 0; }
  .adb-s-day .adb-s-rows .adb-s-row { min-height: 44px; }
}
@media (max-width: 600px) { .adb-s-cols[aria-expanded="false"] { padding-block: 10px; } .adb-s-peek { grid-area: 2 / 1 / auto / -1; justify-content: flex-start; } .adb-s-detail { padding-left: 0; } .adb-s-mine { padding: 12px; } .adb-s-first { flex-wrap: wrap; } .adb-s-day .adb-s-first > button.adb-s-row { flex: 1 0 100%; border-bottom: 1px solid var(--border-hairline); } .adb-s-day .adb-s-first > button.adb-s-row + .adb-s-row { border-left: 0; } .adb-s-day .adb-s-first > label.adb-s-value { flex-basis: 128px; } .adb-s-day .adb-s-second > .adb-s-row { flex-basis: 100%; } .adb-s-day .adb-s-form > .adb-s-main { grid-area: 4 / 1 / auto / -1; } .adb-s-day .adb-s-form > .adb-s-note { grid-column: 1 / -1; } .adb-s-day .adb-s-form > .adb-s-err { grid-row: 5; } }
@media (max-width: 479px) { .adb-s-head, .adb-s-body, .adb-s-foot { padding-left: 16px; padding-right: 16px; } .adb-s-edit :is(.adb-s-body, .adb-s-foot) { padding-left: 16px; padding-right: 16px; } .adb-s-day > .adb-s-body > section { margin: 0 -16px; padding-left: 16px; padding-right: 16px; } .adb-s-shade { padding: 8px; } .adb-s-recapped { --out: 12px; } .adb-s-day > .adb-s-sum { padding-left: 16px; padding-right: 16px; } .adb-s-side { flex-direction: column; align-items: flex-end; } }
`;
  document.head.append(st);

  // ---------- keeping up with the app ----------
  function paint() { paintTable(); paintHeader(); } // the header says what the table's sums found

  let table = null;
  let labels = '';
  let due = 0;
  function tick() {
    due = 0;
    if (!location.pathname.startsWith('/saldos/horizonte')) hadOpen = false;
    if (infoOf && !infoOf.isConnected) closeInfo();
    if (who() !== owner) { ready = false; readStore(); return; }
    paint();
    const t = getTable();
    if (!t) { table = null; if (layers.length && !location.pathname.startsWith('/saldos/horizonte')) closeAll(); return; }
    // a new table, or new numbers in it: the balances we keep are old
    const now = [...t.querySelectorAll(CELL)].map((b) => b.textContent).join();
    if (t !== table || now !== labels) {
      if (table || real) { if (view) reloadSoon(100); else real = null; }
      table = t;
      labels = now;
      readAt = new Date();
      paint();
    }
  }
  const later = () => { due ||= requestAnimationFrame(tick); };
  const DIALOG = '[role="dialog"]';
  new MutationObserver((muts) => {
    later();
    // a window of the app closed: something may have been saved
    if (view && muts.some((m) => [...m.removedNodes].some((n) => n.nodeType === 1 && !('adbSimUi' in n.dataset) && (n.matches(DIALOG) || n.querySelector(DIALOG))))) reloadSoon();
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  addEventListener('resize', later);
  // a window that opens focuses something. The ring around it is only for who moves with the keyboard, as in the app
  addEventListener('keydown', (e) => { if (e.key === 'Tab' || (e.key.startsWith('Arrow') && e.target.tagName === 'BUTTON')) document.documentElement.dataset.adbKeys = ''; }, true);
  addEventListener('pointerdown', () => { delete document.documentElement.dataset.adbKeys; }, true);
  readSymbol();
  readStore();
})();
