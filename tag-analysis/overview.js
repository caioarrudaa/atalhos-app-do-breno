// app do breno: análise, the general page, the first one that opens. Works on every movement, tagged or not.
// Rules copied from the app's own totais (checked against its 2026 tables):
//   custo de vida = saídas + diários + cartão + previsão de diário for the days still to come
//   economizado   = economias / entradas      diário médio = diários / elapsed days
//   the "Ignorar" tag is left out of all of them
// view: the page to come back to after a refresh. Returns a function that says what is open now.
function startOverview(D, tagPage, view) {
  const PREV = D.previsaoDia || 0, today = D.today;
  const COL = { E: '#529952', S: '#E62D2D', D: '#EC4899', C: '#7C3AED', X: '#84CC16', V: 'var(--text)' };
  const NAME = { E: 'entradas', S: 'saídas', D: 'diários', C: 'gastos com cartão' };
  const MES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nf = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
  const minus = (v, s) => (v < 0 ? '−' : '') + s;
  const money = v => { const r = Math.round(v * 100) / 100; return minus(r, SYM + ' ' + nf.format(Math.abs(r))); };
  const pct = v => minus(v, nf1.format(Math.abs(v * 100)) + '%');
  const LS = k => 'tagdash.' + k;
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(LS(k))) ?? d; } catch { return d; } }, set: (k, v) => localStorage.setItem(LS(k), JSON.stringify(v)) };
  const tid = i => D.tags[i][2], tname = i => D.tags[i][0], tcol = i => `var(--tag-${D.tags[i][1] >= 1 && D.tags[i][1] <= 8 ? D.tags[i][1] : 1})`;

  const ign = new Set(D.tags.map((t, i) => /^ignorar\b/i.test(t[0].trim()) ? i : -1).filter(i => i >= 0));
  const M0 = D.m.map(r => ({ d: r[0], ym: r[0].slice(0, 7), t: r[1], v: r[3], tags: r[4] }));
  const M = M0.filter(m => !m.tags.some(i => ign.has(i)));
  const COST = ['S', 'D', 'C'];

  // ---------- period ----------
  const N = { m: 1, q: 3, s: 6, y: 12, all: 0, c: 0 };
  const GL = { m: 'mês atual', q: 'trimestre atual', s: 'semestre atual', y: 'ano atual', all: 'todo o período', c: 'período personalizado' };
  const absM = d => +d.slice(0, 4) * 12 + (+d.slice(5, 7) - 1);
  const ymOf = a => `${Math.floor(a / 12)}-${String(a % 12 + 1).padStart(2, '0')}`;
  const plab = a => MES[a % 12] + '/' + Math.floor(a / 12);
  const cur = absM(today), first = M.length ? Math.min(...M.map(m => absM(m.d))) : cur;
  let gran = store.get('ogran', 'y'), off = 0;
  if (!(gran in N) || (gran === 'c' && !customPeriod.get())) gran = 'y';
  function period(g = gran, o = off) {
    if (g === 'c') { const [from, to] = customPeriod.get(); return { a0: absM(from), a1: absM(to), from, to, label: customPeriod.label() }; }
    if (!N[g]) return { a0: first, a1: Math.max(first, cur), label: 'todo o período' };
    const a0 = Math.floor(cur / N[g]) * N[g] + o * N[g], a1 = a0 + N[g] - 1;
    return { a0, a1, label: N[g] === 1 ? plab(a0) : `${plab(a0)} - ${plab(a1)}` };
  }

  // ---------- numbers ----------
  const NOTAG = -1, NOID = 'sem-tag'; // the "movimentações sem tag" row of the tag sheet
  let out = new Set(store.get('dmsem', []).map(id => id === NOID ? NOTAG : D.tags.findIndex(t => t[2] === id)).filter((i, n, a) => i >= 0 || store.get('dmsem', [])[n] === NOID));
  const isOut = (m, set = out) => m.tags.length ? m.tags.some(i => set.has(i)) : set.has(NOTAG);
  const dim = a => new Date(Math.floor(a / 12), a % 12 + 1, 0).getDate();
  const elapsed = a => a < cur ? dim(a) : a > cur ? 0 : +today.slice(8, 10);
  const byYm = new Map(); M.forEach(m => { const a = absM(m.d); if (!byYm.has(a)) byYm.set(a, []); byYm.get(a).push(m); });
  // a custom period can start or end in the middle of a month: only its days and movements count
  let clip = null;
  const inClip = d => !clip || (d >= clip.from && d <= clip.to);
  function daysOf(a) {
    if (a < first) return [0, 0];
    let lo = 1, hi = dim(a); const el = elapsed(a);
    if (clip) { if (a < clip.a0 || a > clip.a1) return [0, 0]; if (a === clip.a0) lo = +clip.from.slice(8); if (a === clip.a1) hi = +clip.to.slice(8); }
    return [Math.max(0, Math.min(hi, el) - lo + 1), Math.max(0, hi - Math.max(lo - 1, el))]; // [days so far, days to come]
  }
  function month(a, set) {
    const [days, left] = daysOf(a), o = { a, E: 0, X: 0, S: 0, D: 0, C: 0, paidD: 0, days, prev: left * PREV };
    (byYm.get(a) || []).forEach(m => {
      if (!inClip(m.d)) return;
      if (COST.includes(m.t) && isOut(m, set)) return;
      o[m.t] += m.v; if (m.t === 'D' && m.d <= today) o.paidD += m.v;
    });
    o.V = o.S + o.D + o.C + o.prev; return o;
  }
  const NONE = new Set();
  const sum = ms => ms.reduce((z, o) => { for (const k in o) if (k !== 'a') z[k] = (z[k] || 0) + o[k]; return z; }, { E: 0, X: 0, S: 0, D: 0, C: 0, V: 0, paidD: 0, days: 0, prev: 0 });
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

  const CK = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5L10 17L19 7"/></svg>';
  const X = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.4" stroke-linecap="round"><path d="M6 6L18 18M18 6L6 18"/></svg>';
  const chevR = '<svg class="chevr" viewBox="0 0 24 24" fill="none"><path d="M9.5 6.5L15 12L9.5 17.5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---------- pieces shared with the tag page ----------
  const { DOTS } = tagPage;
  const swatch = (c, dash) => `<i class="sw" style="${dash ? `border-top:2px dashed ${c}` : `background:${c}`}"></i>`;
  const formula = (parts, op) => `<div class="formula">${parts.join(`<span>${op}</span>`)}</div>`;
  const tr = (ico, k, v, c = '') => `<div class="r"><span>${ico || '<i class="noico"></i>'}${k}</span><span class="${c}">${v}</span></div>`;
  const sign = v => v < 0 ? 'neg' : 'pos';
  // The hover reads like a statement: what came in, what living cost (and what is in it),
  // what was left (and what happened to it). Totals in bold, their parts indented below.
  const BALBOX = '<i class="box two"></i>';
  const cell = p => p === undefined ? '' : `<span class="pc">${p}</span>`;
  const tot = (ico, k, v, c = '', p) => `<div class="r tot"><span>${ico}${k}</span><span class="${c}">${v}</span>${cell(p)}</div>`;
  const kid = (ico, k, v, p) => `<div class="r kid"><span>${ico}${k}</span><span>${v}</span>${cell(p)}</div>`;
  // saved against what was left. Green: saved out of the balanço. Pale: left in the saldo. Red: saved beyond it, taken from the saldo
  function saveBar(g, x) {
    const top = Math.max(g, x); if (top < .005) return '';
    const inside = Math.max(0, Math.min(g, x)) / top * 100, rest = 100 - inside;
    return `<div class="savebar"><i class="in" style="width:${inside}%"></i><i class="${x > g ? 'over' : 'free'}" style="width:${rest}%"></i></div>`;
  }
  function statement(o, short) {
    const g = o.E - o.V, d = g - o.X, p = v => o.E ? pct(v / o.E) : undefined;
    const say = o.X < .005 ? (g > .004 ? 'nada foi guardado: o balanço ficou todo no saldo' : '') : d > .004 ? `guardou ${pct(o.X / g)} do balanço, o resto ficou no saldo` : d < -.004 ? 'guardou mais do que o balanço: a diferença saiu do saldo' : 'guardou exatamente o balanço';
    return tot(icon('E'), 'entradas', money(o.E), '', p(o.E))
      + `<div class="grp">${tot('', 'custo de vida', money(o.V), '', p(o.V))}${short ? '' : kid(icon('S'), 'saídas', money(o.S), p(o.S)) + kid(icon('D'), 'diários', money(o.D), p(o.D)) + kid(icon('C'), 'gastos com cartão', money(o.C), p(o.C)) + (o.prev > .004 ? kid(PREVICO, 'previsão de diário', money(o.prev), p(o.prev)) : '')}</div>`
      + `<div class="grp">${tot(BALBOX, 'balanço', money(g), sign(g), p(g))}${tot(icon('X'), 'economizado', money(o.X), '', p(o.X))}</div>`
      + `<div class="grp">${tot('', 'performance', (d > .004 ? '+' : '') + money(d), sign(d), p(d))}${saveBar(g, o.X)}${say ? `<p class="say">${say}</p>` : ''}</div>`;
  }
  const head = (d, pc) => `<b class="${pc ? 'hh' : ''}">${d.lab}${d.fut ? ' · futuro' : ''}${pc ? '<span>% das entradas</span>' : ''}</b>`;
  // every chart's hover: title, blocks split by a line, bold results, and "vs mês anterior" always last
  const grp = html => `<div class="grp">${html}</div>`;
  const vs = (k, v) => v ? grp(`<div class="r"><span>${k}</span><span style="color:${v.c};font-weight:700">${v.t}</span></div>`) : '';
  // how the custo de vida is made, with the numbers of the chosen period when it still has days to come
  function costInfo(prev) {
    const left = PREV ? Math.round(prev / PREV) : 0, n = left || 10, days = n === 1 ? '1 dia' : n + ' dias', $m = v => money(v).replace(/ /g, '\u00a0');
    return info('como o custo de vida é calculado', 'como é calculado', 'é quanto custa viver neste período. soma tudo isto, inclusive o que já está lançado para datas futuras:',
      [MARK.type('S'), 'saídas.'],
      [MARK.type('D'), 'diários.'],
      [MARK.type('C'), 'gastos com cartão.'],
      PREV && [MARK.prev, `previsão de diário: ${$m(PREV)} para cada dia que ainda não chegou.`],
      PREV && `<strong>${left ? 'a previsão neste período' : 'exemplo da previsão'}</strong>`,
      PREV && [MARK.eq, `${left ? `${n === 1 ? 'falta' : 'faltam'} ${days}` : `se faltam ${days}`}: ${n} × ${$m(PREV)} = <strong>${$m(n * PREV)}</strong> a mais no custo de vida.`],
      '<strong>o que fica de fora</strong>',
      [MARK.type('X'), 'economias: guardar dinheiro não é gastar.'],
      ign.size > 0 && [NOTAGICO, 'movimentações com a tag "Ignorar".']);
  }
  const balInfo = () => info('como o balanço é calculado', 'como é calculado', 'é o que sobra do que entrou depois de pagar o custo de vida.',
    [MARK.type('E'), 'começa com as entradas do período.'],
    [MARK.stack, `desconta o custo de vida: saídas, diários${PREV ? ', gastos com cartão e a previsão de diário dos dias que faltam' : ' e gastos com cartão'}.`],
    '<strong>lendo o resultado</strong>',
    [MARK.pale(COL.E), 'positivo: sobrou dinheiro.'],
    [MARK.pale(COL.S, true), 'negativo: você gastou mais do que entrou.'],
    '<strong>e as economias?</strong>',
    [MARK.type('X'), 'não são descontadas. guardar é uma decisão sobre o que sobrou.']);
  const DOWN = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>';

  // "opções": the same pill and panel as the tag page's chart
  const opt = (k, d = true) => store.get('o.' + k, d);
  let openOpt = null;
  const options = (id, rows) => `<span class="opts"><button class="optbtn" data-opt="${id}" aria-expanded="${openOpt === id}">opções${DOWN}</button><div class="fpanel opanel ${openOpt === id ? 'show' : ''}"><div class="fh"><span>mostrar</span></div>`
    + rows.map(r => `<button class="fr" data-tog="${r.k}" data-def="${r.d !== false}" aria-pressed="${opt(r.k, r.d !== false)}">${r.ico || ''}<span class="n">${r.label}</span><span class="cb ${opt(r.k, r.d !== false) ? 'on' : ''}">${opt(r.k, r.d !== false) ? CK : ''}</span></button>`).join('') + '</div></span>';
  // a pill that says what is being counted, like the filter of "movimentações por tag"
  const FUNNEL = '<svg class="fun" viewBox="0 0 24 24" fill="currentColor"><path d="M11 18h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1M3 7c0 .55.45 1 1 1h16c.55 0 1-.45 1-1s-.45-1-1-1H4c-.55 0-1 .45-1 1m4 6h10c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1"/></svg>';
  const pillText = () => {
    const t = [...out].filter(i => i !== NOTAG), no = out.has(NOTAG);
    if (!out.size) return 'todas as tags';
    if (no && t.length >= D.tags.length - ign.size) return 'nada marcado';
    if (!t.length) return 'só com tag';
    return (t.length === 1 ? 'sem ' + esc(tname(t[0])) : `sem ${t.length} tags`) + (no ? ' + sem tag' : '');
  };
  const tagPill = from => `<button class="tpill2 ${out.size ? 'on' : ''}" data-exclude="${from}" aria-label="escolher as tags do diário médio">${FUNNEL}<span>${pillText()}</span>${DOWN}</button>`;
  const dashed = '<i class="sw" style="border-top:2px dashed #FF5917"></i>';

  // ---------- render ----------
  function render() {
    const fEl = document.activeElement, key = fEl && fEl !== document.body && [...fEl.attributes].find(a => /^data-(?!def)/.test(a.name) || a.name === 'id');
    draw();
    if (key && !fEl.isConnected) { const n = document.querySelector(`[${key.name}="${CSS.escape(key.value)}"]`); if (n) n.focus({ preventScroll: true }); }
  }
  function draw() {
    const P = period(); clip = P.from ? P : null;
    const short = N[gran] === 1 || N[gran] === 3;
    // one or three months draw no evolution: show the 12 months that end with them, the chosen ones in full colour
    const c0 = Math.max(first, short ? P.a1 - 11 : P.a0), c1 = Math.max(P.a1, c0);
    const inP = a => a >= P.a0 && a <= P.a1;
    // the excluded tags touch only the diário médio (paidD); everything else always counts all
    const pm = range(P.a0, P.a1), B = sum(pm.map(a => month(a, NONE))), F = sum(pm.map(a => month(a, out)));
    const cm = range(c0, c1), b = cm.map(a => month(a, NONE)), f = cm.map(a => month(a, out));
    const filtered = out.size > 0;

    $('oLabel').textContent = P.label; arrowsOff(['oPrev', 'oNext'], whyNoArrows(gran));
    $('oMenu').innerHTML = '<div class="mh">mostrar</div>' + Object.keys(N).filter(k => k !== 'c').map(k => `<button data-g="${k}"><span class="n">${GL[k]}</span><span>${N[k] ? period(k, 0).label : ''}</span>${k === gran ? CK.replace('<svg', '<svg class="ck"') : '<span style="width:18px"></span>'}</button>`).join('') + customPeriod.html(gran === 'c', today);

    // cards, in the order and with the formulas of the app's totais
    const dm = B.days ? F.paidD / B.days : null, dmAll = B.days ? B.paidD / B.days : null;
    const eco = B.E ? B.X / B.E : null, bal = B.E - B.V, hasPrev = B.prev > .004, nm = pm.filter(a => a >= first).length;
    const used = B.X - bal > .004 && B.X > .004 ? money(B.X - bal) + ' acima do balanço' : bal > .004 ? pct(B.X / bal) + ' do balanço' : '';
    const costIcons = [icon('S'), icon('D'), icon('C'), ...(hasPrev ? [PREVICO] : [])];
    const card = (h, f, big, sub, cls = '', side = '') => `<div class="ocard"><h3><span>${h}</span>${side}</h3>${f}<div class="big ${cls}">${big}</div><div class="sub">${sub}</div></div>`;
    $('oCards').innerHTML =
      card(`<span class="withinfo">balanço${balInfo()}</span>`, formula([icon('E'), ...costIcons], '-'), money(bal), B.E ? `${pct(bal / B.E)} das entradas, antes das economias` : 'sem entradas neste período', bal < -.004 ? 'neg' : '')
      + card('economizado', `<div class="ecobar">${icon('X')}<div class="track"><span style="width:${Math.min(100, Math.max(0, (eco || 0) * 100))}%"></span></div>${icon('E')}</div>`, eco === null ? '-' : pct(eco), `${money(B.X)}${used ? ' · ' + used : ''}`)
      + card(`<span class="withinfo">custo de vida${costInfo(B.prev)}</span>`, formula(costIcons, '+'), money(B.V), nm > 1 && !(clip && customPeriod.cuts()) ? `${money(B.V / nm)} por mês` : B.E ? `${pct(B.V / B.E)} das entradas` : '')
      + card('diário médio', formula([icon('D') + `<span>/ ${B.days}</span>`], ''), dm === null ? '-' : money(dm),
        (dm === null ? 'este período ainda não começou' : filtered ? `com todas as tags: ${money(dmAll)}` : `<span class="prevl">${PREVICO}${money(PREV)}</span>`)
        , '', tagPill('card'));

    $('c3i').innerHTML = info('como ler entradas e custo de vida', 'como ler',
      [MARK.up, 'a linha verde é o total de entradas do mês.'],
      [MARK.stack, 'as faixas coloridas são os gastos, um em cima do outro: saídas, diários e gastos com cartão. o topo é o custo de vida.'],
      'linha verde acima do topo: sobrou dinheiro no mês. abaixo: você gastou mais do que entrou.',
      [MARK.num, 'o número embaixo de cada mês é o balanço: entradas menos custo de vida.'],
      PREV && 'nos dias que ainda não chegaram, a previsão de diário entra junto com os diários.');
    const lab = a => MES[a % 12] + '/' + String(Math.floor(a / 12)).slice(2);
    const base = a => ({ lab: lab(a), cur: a === cur, dim: !inP(a), fut: a > cur });

    // diário médio
    const dmv = f.map((o, i) => o.days ? o.paidD / o.days : null), dmb = b.map(o => o.days ? o.paidD / o.days : null);
    const vary = i => { if (!i || dmv[i] === null || dmv[i - 1] === null) return null; const p = dmv[i - 1], c = dmv[i]; if (p < .005) return c < .005 ? null : { t: 'novo', c: 'var(--muted)' }; const d = (c - p) / p; return { t: Math.abs(d) < .005 ? '0%' : (d > 0 ? '+' : '−') + nf0.format(Math.abs(d * 100)) + '%', c: Math.abs(d) < .005 ? 'var(--muted)' : d > 0 ? COL.S : COL.E }; };
    $('c1tools').innerHTML = `<span>${icon('D')}diário médio</span>${filtered ? `<span>${swatch('var(--muted)', 1)}com todas as tags</span>` : ''}${opt('dmavg') && dm !== null ? `<span>${dashed}média do período</span>` : ''}`
      + options('c1', [{ k: 'dmavg', label: 'média do período' }, { k: 'dmvar', label: 'variação mês a mês' }]);
    $('c1i').innerHTML = info('como ler o diário médio por mês', 'como ler',
      [MARK.bar(COL.D), 'cada barra é o diário médio do mês: o valor total do diário gasto naquele mês dividido pelo número de dias do mês.'],
      [MARK.line, 'a linha é o diário médio em todo o período: o total do diário gasto dividido pelo número de dias do período.'],
      [MARK.pct, 'compara com o mês anterior. vermelho: gastou mais por dia. verde: gastou menos.'],
      filtered && [MARK.ghost, 'o contorno e o número cinza mostram o valor com todas as tags. a barra rosa conta só as marcadas.'],
      'no mês atual, contam só os dias até hoje.');
    $('c1pill').innerHTML = tagPill('chart');
    bars('c1', cm.map((a, i) => ({ ...base(a), v: dmv[i], g: dmb[i], sub: opt('dmvar') ? vary(i) : null,
      tip: f[i].days ? tr(icon('D'), 'diários', money(f[i].paidD)) + tr('', 'dias', f[i].days) + grp(tot(icon('D'), 'diário médio do mês', money(dmv[i])) + tr('', 'diário médio em todo o período', dm === null ? '-' : money(dm))) + vs('vs mês anterior', vary(i)) : '<div class="r"><span>nenhum dia contado ainda</span></div>' })),
      { color: COL.D, fmt: money, num: v => nf.format(v), avg: opt('dmavg') ? dm : null, ghost: filtered, sub: opt('dmvar') && cm.length > 1, empty: filtered && B.paidD > .004 ? 'as tags marcadas não têm diários neste período' : 'sem diários até hoje neste período' });
    $('c1t').textContent = dm !== null ? `média do período: ${money(dm)}` : '';

    // economizado inside the balanço: both as % of the entradas, so they share one scale
    const showBal = opt('ecobal'), showTot = opt('ecoavg') && eco !== null, totName = gran === 'y' ? 'economizado no ano' : gran === 'm' ? 'economizado no mês' : 'economizado no período', showVar = opt('ecovar', false);
    $('c2tools').innerHTML = `<span class="unit">% das entradas</span><span>${icon('X')}economizado</span>${showBal ? '<span>' + BALBOX + 'balanço</span>' : ''}${showTot ? `<span>${dashed}${totName}</span>` : ''}`
      + options('c2', [{ k: 'ecoavg', label: totName }, { k: 'ecobal', label: 'balanço' }, { k: 'ecovar', d: false, label: 'variação mês a mês' }]);
    // a percentage against another percentage: the change is in points (pp), so going from 0% also has a value
    const rate = b.map(o => o.E ? o.X / o.E : null), step = i => { if (!i || rate[i] === null || rate[i - 1] === null) return null; const d = Math.round((rate[i] - rate[i - 1]) * 1000) / 10; return { t: (d > 0 ? '+' : d < 0 ? '−' : '') + nf1.format(Math.abs(d)) + ' pp', c: d > 0 ? COL.E : d < 0 ? COL.S : 'var(--muted)' }; };
    ecoChart(cm.map((a, i) => { const o = b[i], v = step(i); return { ...base(a), x: rate[i], g: o.E ? (o.E - o.V) / o.E : null, step: v, pc: o.E > 0,
      tip: statement(o, true) + vs('economizado vs mês anterior', v) }; }), showBal, showTot ? eco : null, showVar && cm.length > 1);
    $('c2t').textContent = [eco !== null ? `${totName}: ${pct(eco)}` : '', used ? 'você guardou ' + used : ''].filter(Boolean).join(' · ');
    $('c2i').innerHTML = info('como ler economizado e balanço por mês', 'como ler',
      'tudo aqui é uma porcentagem das entradas do mês.',
      [MARK.pale(COL.E), 'balanço positivo: quanto sobrou depois do custo de vida.'],
      [MARK.pale(COL.S, true), 'balanço negativo: quanto você gastou além do que entrou.'],
      [MARK.bar(COL.X), 'economizado: quanto você guardou.'],
      [MARK.line, 'economizado em todo o período.'],
      '<strong>comparando as duas barras</strong>',
      [MARK.part(false), 'você guardou uma parte do que sobrou. o resto ficou no saldo.'],
      [MARK.part(true), 'você guardou mais do que sobrou. a diferença saiu do saldo.']);

    lines(cm, b, base);
    document.querySelectorAll('.shortNote').forEach(n => { n.textContent = short ? 'mostrando os 12 meses até o período escolhido, que fica em destaque.' : clip && customPeriod.cuts() ? 'o primeiro e o último mês contam só os dias dentro do período escolhido.' : ''; });
    renderTags(P);
  }

  // ---------- bar chart ----------
  const rounded = (x, y, w, y1, r = 4) => { r = Math.min(r, Math.max(0, y1 - y)); return `M${x},${y1} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y1} Z`; };
  function bars(id, data, o) {
    const box = $(id), svg = box.querySelector('svg.chart'), W = Math.max(280, box.clientWidth - 24), bw = (W - 16) / data.length;
    if (!data.some(d => d.v)) { svg.setAttribute('viewBox', `0 0 ${W} 90`); svg.setAttribute('height', 90); svg.innerHTML = `<text x="${W / 2}" y="50" text-anchor="middle" font-size="14" font-weight="500" style="fill:var(--muted)">${o.empty}</text>`; return; }
    const vals = data.flatMap(d => [d.v || 0, o.ghost ? d.g || 0 : 0]).concat(o.avg || 0);
    const max = Math.max(...vals) || 1, min = Math.min(0, ...vals), k = 170 / (max - min);
    const rot = bw < 58, padT = rot ? 74 : 26, base = padT + max * k, bot = padT + 170, sub = o.sub ? 18 : 0, H = bot + 26 + sub, barW = Math.min(46, bw * .62);
    const every = Math.ceil(data.length / Math.max(1, Math.floor(W / 48))), cxOf = i => 8 + i * bw + bw / 2, Y = v => base - v * k;
    let s = `<line x1="8" x2="${W - 8}" y1="${base}" y2="${base}" style="stroke:var(--line)"/>`, labels = ''; // labels go last, with a halo, so no line crosses a number
    const halo = 'fill:var(--text);stroke:var(--bg);stroke-width:4px;paint-order:stroke;stroke-linejoin:round', boxes = [];
    data.forEach((d, i) => {
      const cx = cxOf(i), x = cx - barW / 2, y = Y(d.v || 0);
      if (o.ghost && d.g > (d.v || 0) + .004) s += `<path d="${rounded(x, Y(d.g), barW, base)}" fill="none" style="stroke:var(--muted)" stroke-dasharray="3 3" opacity="${d.dim ? .4 : 1}"/>`;
      if (d.v > 0) s += `<path d="${rounded(x, y, barW, base)}" fill="${o.color}" opacity="${d.dim ? .3 : d.fut ? .45 : 1}"/>`;
      const op = d.dim ? .55 : 1, put = (ty, txt, st, inside) => { const a = `font-size="11" font-weight="700" opacity="${op}" style="${st}">${txt}</text>`;
        labels += rot ? `<text transform="rotate(-90 ${cx + 4} ${ty})" x="${cx + 4}" y="${ty}" text-anchor="${inside ? 'end' : 'start'}" ${a}` : `<text x="${cx}" y="${ty}" text-anchor="middle" ${a}`;
        boxes.push([cx - bw / 2, cx + bw / 2, inside ? y : rot ? ty - 60 : ty - 12]); };
      if (d.v !== null) {
        const more = o.ghost && d.g > d.v + .004, room = base - y >= (rot ? 46 : 22);
        if (!o.ghost) put(y - 6, o.fmt(d.v), halo);
        else { // the filtered value goes inside its bar, the total in grey on top of the dotted one
          put(room ? y + (rot ? 7 : 16) : y - 6, o.num(d.v), room ? 'fill:#fff' : halo, room);
          if (more && (room || y - Y(d.g) > 16)) put(Y(d.g) - 6, o.num(d.g), halo.replace('var(--text)', 'var(--ghost)'));
        }
      }
      if (i % every === 0) s += `<text x="${cx}" y="${bot + 18}" text-anchor="middle" font-size="11" font-weight="${d.cur ? 700 : 500}" style="fill:${d.cur ? '#FF5917' : 'var(--muted)'}">${d.lab}</text>`;
      if (d.sub && i % every === 0) s += `<text x="${cx}" y="${H - 6}" text-anchor="middle" font-size="10" font-weight="700" opacity="${op}" style="fill:${d.sub.c}">${d.sub.t}</text>`;
    });
    if (o.avg !== null && o.avg !== undefined) {
      const y = Y(o.avg), t = o.fmt(o.avg), lw = t.length * 6.6 + 14, free = x0 => !boxes.some(q => q[1] > x0 && q[0] < x0 + lw && y + 9 > q[2]);
      s += `<line x1="8" x2="${W - 8}" y1="${y}" y2="${y}" stroke="#FF5917" stroke-width="1.5" stroke-dasharray="6 5"/>`;
      const x0 = free(8) ? 8 : free(W - 8 - lw) ? W - 8 - lw : null; // no room: the value is in the title and the tooltip
      if (x0 !== null) labels += `<rect x="${x0}" y="${y - 9}" width="${lw}" height="18" rx="9" fill="#FF5917"/><text x="${x0 + lw / 2}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${t}</text>`;
    }
    s += labels;
    data.forEach((d, i) => { s += `<rect class="hit" data-i="${i}" x="${8 + i * bw}" y="0" width="${bw}" height="${H}" fill="transparent"/>`; });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H); svg.innerHTML = s;
    hover(box, svg, i => head(data[i], data[i].pc) + data[i].tip);
  }
  // one bar per month: the pale one is the balanço, the green one inside it is what was saved.
  // the two rows under the months give the exact numbers, so nothing is written over the bars
  function ecoChart(data, showBal, tot, showVar) {
    const box = $('c2'), svg = box.querySelector('svg.chart'), W = Math.max(280, box.clientWidth - 24), padL = 44, padT = 12, ih = 180, bw = (W - padL - 8) / data.length;
    if (!data.some(d => d.x || d.g)) { svg.setAttribute('viewBox', `0 0 ${W} 90`); svg.setAttribute('height', 90); svg.innerHTML = `<text x="${W / 2}" y="50" text-anchor="middle" font-size="14" font-weight="500" style="fill:var(--muted)">sem entradas neste período</text>`; return; }
    const vals = data.flatMap(d => [d.x || 0, showBal ? d.g || 0 : 0]).concat(tot || 0), hi = Math.max(.05, ...vals), lo = Math.min(0, ...vals);
    const tk = [.05, .1, .2, .25, .5, 1, 2, 5, 10, 50].find(t => (hi - lo) / t <= 5) || 100, max = Math.ceil(hi / tk) * tk, min = lo < 0 ? Math.min(lo * 1.08, -.02) : 0;
    const Y = v => padT + (max - v) / (max - min) * ih, base = Y(0), bot = padT + ih, yVar = bot + (showBal ? 73 : 55), H = bot + 44 + (showBal ? 18 : 0) + (showVar ? 18 : 0), wide = Math.min(46, bw * .7), thin = wide * (showBal ? .52 : .9);
    const every = Math.ceil((showVar ? 50 : 44) / bw);
    let s = '';
    for (let v = 0; v <= max + 1e-9; v += tk) s += `<line x1="${padL}" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}" style="stroke:var(--${v ? 'line2' : 'line'})"/><text x="${padL - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" font-weight="500" style="fill:var(--muted)">${pct(v)}</text>`;
    data.forEach((d, i) => {
      const cx = padL + i * bw + bw / 2, op = d.dim ? .35 : d.fut ? .55 : 1;
      if (showBal && d.g > 0) s += `<path d="${rounded(cx - wide / 2, Y(d.g), wide, base)}" fill="${COL.E}" fill-opacity=".2" stroke="${COL.E}" stroke-opacity=".55" opacity="${op}"/>`;
      if (showBal && d.g < 0) s += `<rect x="${cx - wide / 2}" y="${base}" width="${wide}" height="${Y(d.g) - base}" rx="3" fill="${COL.S}" fill-opacity=".2" stroke="${COL.S}" stroke-opacity=".55" opacity="${op}"/>`;
      if (d.x > 0) s += `<path d="${rounded(cx - thin / 2, Y(d.x), thin, base, 3)}" fill="${COL.X}" opacity="${op}"/>`;
      if (i % every) return;
      const t = (y, txt, st, w = 700) => { s += `<text x="${cx}" y="${y}" text-anchor="middle" font-size="11" font-weight="${w}" opacity="${d.dim ? .55 : 1}" style="fill:${st}">${txt}</text>`; };
      t(bot + 18, d.lab, d.cur ? '#FF5917' : 'var(--muted)', d.cur ? 700 : 500);
      t(bot + 37, d.x === null ? '-' : pct(d.x), 'var(--text)');
      if (showBal) t(bot + 55, d.g === null ? '-' : pct(d.g), d.g < 0 ? COL.S : COL.E);
      if (showVar && d.step) t(yVar, d.step.t, d.step.c);
    });
    if (showVar) s += `<text x="${padL - 6}" y="${yVar}" text-anchor="end" font-size="11" font-weight="500" style="fill:var(--muted)">var.</text>`;
    s += icon('X', '').replace('<svg', `<svg x="${padL - 22}" y="${bot + 27}" width="13" height="13"`);
    if (showBal) { const x = padL - 21, y = bot + 46; s += `<path d="M${x},${y + 11} V${y + 3} Q${x},${y} ${x + 3},${y} H${x + 11} Z" fill="${COL.E}" opacity=".55"/><path d="M${x + 11},${y} V${y + 8} Q${x + 11},${y + 11} ${x + 8},${y + 11} H${x} Z" fill="${COL.S}" opacity=".55"/>`; }
    if (tot !== null) s += `<line x1="${padL}" x2="${W - 8}" y1="${Y(tot)}" y2="${Y(tot)}" stroke="#FF5917" stroke-width="1.5" stroke-dasharray="6 5"/>`;
    data.forEach((d, i) => { s += `<rect class="hit" data-i="${i}" x="${padL + i * bw}" y="0" width="${bw}" height="${H}" fill="transparent"/>`; });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H); svg.innerHTML = s;
    hover(box, svg, i => head(data[i], data[i].pc) + data[i].tip);
  }
  function hover(box, svg, html, move) {
    const tip = box.querySelector('.tip'); tip.style.opacity = 0; tip.style.left = 0; // a tip left from a wider window would stretch the page
    svg.querySelectorAll('.hit').forEach(r => {
      r.addEventListener('mousemove', e => {
        tip.innerHTML = html(+r.dataset.i); const q = box.getBoundingClientRect(), tw = tip.offsetWidth;
        let x = e.clientX - q.left + 14; if (x + tw > q.width) x = e.clientX - q.left - tw - 14;
        tip.style.left = Math.max(4, x) + 'px'; tip.style.top = Math.min(e.clientY - 20, Math.max(8, innerHeight - tip.offsetHeight - 8)) - q.top + 'px'; tip.style.opacity = 1; if (move) move(+r.dataset.i);
      });
      r.addEventListener('mouseleave', () => { tip.style.opacity = 0; if (move) move(-1); });
    });
  }

  // ---------- entradas x custo de vida ----------
  function lines(cm, f, base) {
    const keys = ['E', 'S', 'D', 'C'], show = keys.filter(k => opt('l' + k)), showBal = opt('balm');
    $('c3tools').innerHTML = show.map(k => `<span>${icon(k)}${NAME[k]}</span>`).join('')
      + options('c3', [...keys.map(k => ({ k: 'l' + k, label: NAME[k], ico: icon(k) })), { k: 'balm', label: 'balanço mês a mês' }]);
    const stack = ['S', 'D', 'C'].filter(k => show.includes(k));
    const own = (o, k) => k === 'D' ? o.D + o.prev : o[k]; // the previsão is future diário
    // each type sits on the ones before it, so the last line is the custo de vida (of the types shown)
    const val = (o, k) => stack.includes(k) ? stack.slice(0, stack.indexOf(k) + 1).reduce((z, q) => z + own(o, q), 0) : own(o, k);
    const box = $('c3'), svg = box.querySelector('svg.chart'), W = Math.max(280, box.clientWidth - 24);
    const padL = 44, padR = 12, padT = 14, ih = 220, bot = padT + ih, H = bot + (showBal ? 48 : 30), n = cm.length, step = (W - padL - padR) / n;
    const max0 = Math.max(1, ...f.flatMap(o => show.map(k => val(o, k))));
    const raw = max0 / 4, p10 = 10 ** Math.floor(Math.log10(raw)), tk = [1, 2, 2.5, 5, 10].map(x => x * p10).find(x => x >= raw), max = Math.ceil(max0 / tk) * tk;
    const X0 = i => padL + step * (i + .5), Y = v => bot - v / max * ih;
    let s = '';
    for (let v = 0; v <= max * 1.001; v += tk) s += `<line x1="${padL}" x2="${W - padR}" y1="${Y(v)}" y2="${Y(v)}" style="stroke:var(--${v ? 'line2' : 'line'})"/><text x="${padL - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" font-weight="500" style="fill:var(--muted)">${nf0.format(v)}</text>`;
    stack.forEach((k, j) => {
      const top = f.map((o, i) => `${X0(i)},${Y(val(o, k))}`), low = f.map((o, i) => `${X0(i)},${Y(j ? val(o, stack[j - 1]) : 0)}`).reverse();
      s += `<polygon points="${[...top, ...low].join(' ')}" fill="${COL[k]}" opacity=".2"/>`;
    });
    [...show].reverse().forEach(k => {
      const vs = f.map(o => val(o, k));
      s += `<path d="${vs.map((v, i) => (i ? 'L' : 'M') + X0(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}" fill="none" style="stroke:${COL[k]}" stroke-width="2" stroke-linejoin="round"/>`;
      vs.forEach((v, i) => { const d = base(cm[i]); s += `<circle cx="${X0(i)}" cy="${Y(v)}" r="4" style="fill:${d.fut ? 'var(--bg)' : COL[k]};stroke:${d.fut ? COL[k] : 'var(--bg)'}" stroke-width="2" opacity="${d.dim ? .4 : 1}"/>`; });
    });
    const every = Math.ceil(46 / step);
    cm.forEach((a, i) => { const d = base(a), g = f[i].E - f[i].V;
      if (i % every) return;
      s += `<text x="${X0(i)}" y="${bot + 20}" text-anchor="middle" font-size="11" font-weight="${d.cur ? 700 : 500}" style="fill:${d.cur ? '#FF5917' : 'var(--muted)'}">${d.lab}</text>`;
      if (showBal) s += `<text x="${X0(i)}" y="${bot + 38}" text-anchor="middle" font-size="11" font-weight="700" opacity="${d.dim ? .5 : 1}" style="fill:${g < 0 ? COL.S : COL.E}">${g < 0 ? '−' : '+'}${nf0.format(Math.abs(g))}</text>`; });
    s += `<line class="cross" y1="${padT}" y2="${bot}" style="stroke:var(--muted)" stroke-width="1" opacity="0"/>`;
    cm.forEach((a, i) => { s += `<rect class="hit" data-i="${i}" x="${padL + i * step}" y="0" width="${step}" height="${H}" fill="transparent"/>`; });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H); svg.innerHTML = s;
    const cross = svg.querySelector('.cross');
    hover(box, svg, i => { const o = f[i], d = base(cm[i]);
      return head(d, o.E) + statement(o); },
      i => { cross.setAttribute('opacity', i < 0 ? 0 : .6); if (i >= 0) { cross.setAttribute('x1', X0(i)); cross.setAttribute('x2', X0(i)); } });
  }

  // ---------- movimentações por tag ----------
  const ORDER = ['E', 'S', 'D', 'X', 'C'], TN = { E: 'entradas', S: 'saídas', D: 'diários', X: 'economias', C: 'gastos com cartão' };
  let types = new Set(ORDER), draft = null;
  const all = M0; // this list matches the app's tags screen and the tag page: every movement, "Ignorar" included
  function renderFilter() {
    $('tLabel').innerHTML = types.size === 5 ? DOTS + 'todas' : types.size === 1 ? icon([...types][0]) + TN[[...types][0]] : ORDER.filter(t => types.has(t)).map(t => icon(t)).join('') + types.size + ' tipos';
    $('tPanel').classList.toggle('show', !!draft); if (!draft) return;
    $('tPanel').innerHTML = '<div class="fh"><span>mostrar</span><button data-tall="1">todas</button></div>' + ORDER.map(t => `<button class="fr" data-tt="${t}" aria-pressed="${draft.has(t)}">${icon(t)}<span class="n">${TN[t]}</span><span class="cb ${draft.has(t) ? 'on' : ''}">${draft.has(t) ? CK : ''}</span></button>`).join('') + '<div class="ff"><button class="apply" data-tapply="1">aplicar</button></div>';
  }
  function renderTags(P) {
    renderFilter();
    const items = all.filter(m => types.has(m.t) && absM(m.d) >= P.a0 && absM(m.d) <= P.a1 && (!P.from || (m.d >= P.from && m.d <= P.to))), tot = items.reduce((z, m) => z + m.v, 0);
    const pack = it => { const by = {}; it.forEach(m => { by[m.t] = (by[m.t] || 0) + m.v; }); return { n: it.length, v: it.reduce((z, m) => z + m.v, 0), by }; };
    const kinds = r => `<small class="kinds">${ORDER.filter(t => r.by[t]).map(t => `<span title="${TN[t]}">${icon(t)}${money(r.by[t])}</span>`).join('')}</small>`;
    const agg = D.tags.map((t, i) => ({ i, ...pack(items.filter(m => m.tags.includes(i))) }));
    const body = (r, name, ico) => `${ico}<span class="grow name">${name}${kinds(r)}</span><span class="cnt">${r.n}</span><span class="val">${money(r.v)}</span>`;
    const row = r => `<button class="row" data-open="${r.i}">${body(r, esc(tname(r.i)), `<span class="tagico" style="background:${tcol(r.i)}"></span>`)}${chevR}</button>`;
    const groups = store.get('groups', []), inG = new Map(); groups.forEach(g => g.tags.forEach(t => inG.set(t, g.id)));
    const secs = [...groups.map(g => ({ t: g.name, f: r => inG.get(tid(r.i)) === g.id })), { rest: true, t: groups.length ? 'tags sem grupo' : 'todas as tags', f: r => !inG.has(tid(r.i)) }]
      .map(x => { const rows = agg.filter(r => r.n && x.f(r)).sort(tagSort.by('sortt', r => tname(r.i), r => r.v)), set = new Set(rows.map(r => r.i)); return { ...x, rows, v: items.filter(m => m.tags.some(i => set.has(i))).reduce((z, m) => z + m.v, 0) }; }).filter(x => x.rows.length).sort((p, q) => !!p.rest - !!q.rest || tagSort.by('sortg', x => x.t, x => x.v)(p, q)); // the ungrouped tags always close the list
    const no = pack(items.filter(m => !m.tags.length));
    $('oTags').innerHTML = `<div class="subsec grouphead"><span>grupos</span>${tagSort.html()}<button class="editgroups" id="oGroups" aria-label="gerir grupos" title="gerir grupos"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button></div>`
      + secs.map(x => `<div class="subsec"><span>${esc(x.t)}</span><span class="gsum">${money(x.v)}</span></div>${x.rows.map(row).join('')}`).join('')
      + (no.n ? `<div class="row">${body(no, 'sem tag', NOTAGICO)}<span style="width:16px"></span></div>` : '')
      + (!items.length ? '<div class="empty">sem movimentações neste período</div>' : '');
    $('oTagsAside').textContent = items.length ? `${items.length} movimentações` : '';
    $('oHint').textContent = items.some(m => m.tags.length > 1) ? 'o total de cada tag soma os tipos escolhidos, como na tela de tags do app. uma movimentação com mais de uma tag aparece em cada uma delas.' : '';
  }

  tagSort.onChange(() => renderTags(period()));

  // ---------- excluir tags do diário médio ----------
  const setOut = s => { out = s; store.set('dmsem', [...out].map(i => i === NOTAG ? NOID : tid(i))); render(); if ($('semOv').classList.contains('show')) semList(); };
  const flip = i => { const s = new Set(out); s.has(i) ? s.delete(i) : s.add(i); setOut(s); };
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // a tick means "counts". Everything starts ticked; what the user unticks leaves the diário médio
  function semList() {
    const q = norm($('semQ').value.trim()), name = i => i === NOTAG ? 'sem tag' : tname(i);
    const hit = [...D.tags.map((t, i) => i).sort((x, y) => tagSort.az(tname(x), tname(y))), NOTAG].filter(i => !ign.has(i) && (!q || norm(name(i)).includes(q)));
    const allIn = hit.every(i => !out.has(i)), what = q ? `as ${hit.length} encontradas` : 'todas';
    $('semAll').hidden = hit.length < 2; $('semAll').dataset.all = allIn ? 0 : 1; $('semAll').textContent = `${allIn ? 'desmarcar' : 'marcar'} ${what}`;
    $('semAll').onclick = () => { const s = new Set(out); hit.forEach(i => allIn ? s.add(i) : s.delete(i)); setOut(s); };
    $('semList').innerHTML = (hit.map(i => `<button class="grow-row ${out.has(i) ? 'off' : ''}" data-i="${i}" aria-pressed="${!out.has(i)}">${i === NOTAG ? NOTAGICO : `<span class="tagico" style="background:${tcol(i)}"></span>`}<span class="name">${esc(name(i))}</span><span class="cb ${out.has(i) ? '' : 'on'}">${out.has(i) ? '' : CK}</span></button>`).join('') || '<div class="empty">nenhuma tag</div>');
    $('semList').onclick = e => { const r = e.target.closest('[data-i]'); if (r) flip(+r.dataset.i); };
  }
  let semFrom = 'card'; const semClose = () => { $('semOv').classList.remove('show'); const b = document.querySelector(`[data-exclude="${semFrom}"]`); if (b) b.focus(); };
  const semShow = from => { semFrom = from; openOpt = null; render(); $('semOv').classList.add('show'); $('semQ').value = ''; semList(); $('semQ').focus(); };

  // ---------- events ----------
  const root = document.documentElement;
  let keepY = 0;
  const go = v => { if (root.dataset.view === 'geral' && v === 'tag') keepY = scrollY; root.dataset.view = v; scrollTo(0, 0); };
  $('ov-main').addEventListener('click', e => {
    const q = s => e.target.closest(s); let x;
    if (x = q('[data-exclude]')) semShow(x.dataset.exclude);
    else if (x = q('[data-opt]')) { openOpt = openOpt === x.dataset.opt ? null : x.dataset.opt; render(); }
    else if (x = q('[data-tog]')) { const k = x.dataset.tog; store.set('o.' + k, !opt(k, x.dataset.def === 'true')); render(); }
    else if (q('#tPill')) { draft = draft ? null : new Set(types); renderFilter(); }
    else if (x = q('[data-tt]')) { const t = x.dataset.tt; draft.has(t) ? draft.delete(t) : draft.add(t); renderFilter(); }
    else if (q('[data-tall]')) { draft = new Set(ORDER); renderFilter(); }
    else if (q('[data-tapply]')) { if (draft.size) types = draft; draft = null; render(); }
    else if (x = q('[data-open]')) { go('tag'); tagPage.open(+x.dataset.open, gran, off); }
    else if (q('#oGroups')) tagPage.groups();
  });
  $('semX').onclick = semClose; $('semOv').onclick = e => { if (e.target === $('semOv')) semClose(); }; $('semQ').oninput = semList;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('semOv').classList.contains('show')) semClose(); else if (openOpt) { openOpt = null; render(); } else if (draft) { draft = null; renderFilter(); } $('oMenu').classList.remove('show'); } });
  $('oPrev').onclick = () => { off--; render(); }; $('oNext').onclick = () => { off++; render(); };
  $('oPill').onclick = e => { e.stopPropagation(); $('oMenu').classList.toggle('show'); };
  document.addEventListener('click', e => { $('oMenu').classList.remove('show');
    if (!e.target.isConnected) return; // the click rebuilt its own panel
    if (openOpt && !e.target.closest('.opts')) { openOpt = null; render(); }
    if (draft && !e.target.closest('#tWrap')) { draft = null; renderFilter(); } });
  $('oMenu').onclick = e => { const g = e.target.closest('[data-g]'); if (g) { gran = g.dataset.g; off = 0; store.set('ogran', gran); render(); } };
  customPeriod.bind($('oMenu'), () => { gran = 'c'; off = 0; store.set('ogran', gran); render(); });
  $('oBack').onclick = () => { [gran, off] = tagPage.period(); store.set('ogran', gran); go('geral'); render(); scrollTo(0, keepY); };
  $('oStamp').textContent = 'atualizado às ' + D.pulledAt;
  new MutationObserver(() => { if (root.dataset.view === 'geral') render(); }).observe($('gov'), { attributes: true, attributeFilter: ['class'] });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (root.dataset.view === 'geral') render(); }, 120); });
  $('oRefresh').onclick = refresh;
  $('oExport').onclick = () => { openOpt = null; draft = null; exportPdf({ el: $('ov-main'), draw: render, kind: 'análise', period: $('oLabel').textContent }); };
  if (view && view.gran in N && (view.gran !== 'c' || customPeriod.get())) { gran = view.gran; off = view.off; }
  go('geral'); render();
  const back = view && view.tag ? D.tags.findIndex(t => t[2] === view.tag) : -1;
  if (back >= 0) { go('tag'); tagPage.open(back, gran, off); }
  stickyGroups();
  return () => { const tag = root.dataset.view === 'tag', [g, o] = tag ? tagPage.period() : [gran, off]; return { tag: tag ? tid(tagPage.sel()) : null, gran: g, off: o }; };
}
