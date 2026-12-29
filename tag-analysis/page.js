// app do breno: análise (page inside the extension's iframe)
// Receives the user's tags, movements and previsão de diário from tag-analysis.js by
// postMessage, computes everything in this page and draws it. It makes no network request
// of its own and stores only UI choices (selected tag, period, groups, dates) in this
// page's localStorage. This file holds the start-up and the page of one tag;
// overview.js is the general page, shared.js what both use, loading.js the loading screen.

const APP = 'https://web.appdobreno.com.br';
// theme and currency come in the iframe's address, so the loader is right from the first frame
const Q = new URLSearchParams(location.search);
if (Q.get('theme')) document.documentElement.dataset.theme = Q.get('theme');
// the currency chosen in configurações (currency.js). Read here, not in the app's tab: after the
// extension updates, the part running in an open tab loses access to the storage
const SYMBOLS = { BRL: 'R$', USD: '$', EUR: '€', GBP: '£' };
let SYM = 'R$';
const readCurrency = async () => { SYM = SYMBOLS[(await chrome.storage.sync.get('adbCurrency')).adbCurrency] || 'R$'; };
const TIPO = { Entrada: 'E', Saida: 'S', Diario: 'D', Economia: 'X', Cartao: 'C' };
let started = false;
const loader = createLoader(icon);
// a refresh reloads this page: come back to the tag and the period that were open
const VIEW = 'adb-ta-view';
let viewNow = () => null;
const reopen = () => { sessionStorage.setItem(VIEW, JSON.stringify(viewNow())); location.reload(); };
// a refresh keeps what is on screen until the new data is here: if it fails, or the user goes back, nothing is lost
function refresh() { notice(); loader.start(started ? () => loader.done() : null); parent.postMessage({ type: 'adb-ta-refresh' }, APP); }
// opened again: the page shows what was already read while tag-analysis.js reads it all again. What is new
// goes to the screen by itself only while nobody has touched the page
let live = null, touched = false;
['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(k => addEventListener(k, () => { touched = true; }, { capture: true, passive: true }));
const stamp = () => ['stamp', 'oStamp'].forEach(id => { document.getElementById(id).textContent = stampText(live); });
function checked({ state, message, pulledAt }) {
  if (!live) return;
  live.checking = state === 'start'; if (state === 'same') live.pulledAt = pulledAt;
  stamp();
  if (state === 'new') touched ? notice('há novas atualizações nas movimentações no app desde a última leitura.', 'atualizar', reopen) : reopen();
  if (state === 'fail') notice(`não deu para conferir se há novidades: ${message}. os dados na tela são das ${live.pulledAt}.`, 'tentar de novo', refresh);
}

window.addEventListener('message', (e) => {
  if (e.origin !== APP || !e.data) return;
  if (e.data.type === 'adb-ta-close-window') { const w = document.querySelector('#gconf.show') || document.querySelector('.ov.show'); if (w) w.click(); return; } // a click outside the window
  if (e.data.type === 'adb-ta-theme') document.documentElement.dataset.theme = e.data.theme;
  if (e.data.type === 'adb-ta-progress') loader.add(e.data.tipos.map(t => TIPO[t]).filter(Boolean));
  if (e.data.type === 'adb-ta-wait') loader.wait(e.data.why);
  if (e.data.type === 'adb-ta-check') checked(e.data);
  if (e.data.type === 'adb-ta-error') {
    if (!started) return loader.error(e.data.message + '.', refresh);
    loader.done(); notice(`não deu para atualizar: ${e.data.message}. os dados na tela são das ${live.pulledAt}.`, 'tentar de novo', refresh);
    return;
  }
  if (e.data.type !== 'adb-ta-data') return;
  // Chrome updated the extension with the app open: the part inside the app is still the old one
  if (e.data.previsaoDia === undefined || e.data.tags.some(t => !t.conta) || !e.data.account) { loader.error('a extensão foi atualizada. recarregue a página do app para continuar.'); return; }
  if (started) { // a refresh: start clean, the parent sends again
    if (document.getElementById('ld').hidden) return notice('os dados novos estão prontos.', 'atualizar', reopen); // the user went back to the analysis meanwhile
    loader.finish().then(reopen);
    return;
  }
  started = true; setData(e.data);
  const tags = e.data.tags; // the app's own order
  const idx = new Map(tags.map((t, i) => [t.id, i]));
  const m = e.data.movs.filter(x => TIPO[x.tipo]).map(x => [x.data, TIPO[x.tipo], x.descricao, x.valor, x.tags.map(id => idx.get(id)).filter(i => i !== undefined)]);
  const D = { tags: tags.map(t => [t.nome, t.cor, t.id, t.conta]), m, pulledAt: e.data.pulledAt, theme: e.data.theme, previsaoDia: e.data.previsaoDia || 0, today: localToday() };
  live = D;
  let view = null;
  try { view = JSON.parse(sessionStorage.getItem(VIEW)); } catch {}
  sessionStorage.removeItem(VIEW);
  viewNow = startOverview(D, start(D), view);
  loader.finish().then(loader.done);
  if (e.data.unlisted) notice(`o app não mandou ${e.data.unlisted === 1 ? '1 tag' : e.data.unlisted + ' tags'} na lista de tags. ${e.data.unlisted === 1 ? 'ela aparece' : 'elas aparecem'} aqui como nas movimentações, sempre em "calcular".`);
});
// the app's side menu is outside this page: say when a window opens, so it darkens too
let windowOpen = false;
const windows = new MutationObserver(() => { const open = !!document.querySelector('.ov.show'); if (open !== windowOpen) { windowOpen = open; parent.postMessage({ type: 'adb-ta-window', open }, APP); } });
document.querySelectorAll('.ov').forEach(o => windows.observe(o, { attributes: true, attributeFilter: ['class'] }));
loader.start();
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'sync' && ch.adbCurrency && started) reopen(); });
// again: this page only redrew itself, so there is nothing new to look for
readCurrency().finally(() => parent.postMessage({ type: 'adb-ta-ready', again: sessionStorage.getItem(VIEW) !== null }, APP));

function start(D) {
  const COR = {1:'#5A5A5A',2:'#3E5E88',3:'#6E5A17',4:'#3E7C68',5:'#993B3B',6:'#5B4B82',7:'#8C4A5E',8:'#6E5035'};
  const ORDER = ['E', 'S', 'D', 'X', 'C'];
  const DOTS = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" style="fill:#6C7179"><path d="M5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z"/><path d="M16 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z"/><path d="M10.5 2.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z"/><path d="M10.5 13.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z"/></svg>';
  const COST = ['S', 'D', 'C'];
  const MESES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  const today = D.today;

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nf = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
  const brl = v => SYM + ' ' + nf.format(Math.round(v * 100) / 100 || 0);
  const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  const dmy = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
  const mlab = ym => MESES[+ym.slice(5, 7) - 1] + '/' + ym.slice(2, 4);
  const tagColor = i => `var(--tag-${COR[D.tags[i][1]] ? D.tags[i][1] : 1})`;
  const tagName = i => D.tags[i][0];
  const PENCIL = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const chevR = '<svg class="chevr" viewBox="0 0 24 24" fill="none"><path d="M9.5 6.5L15 12L9.5 17.5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // movements as objects
  const M = D.m.map((r, k) => ({ k, d: r[0], t: r[1], desc: r[2] || '(sem descrição)', v: r[3], tags: r[4] }));
  const byTag = D.tags.map(() => []);
  M.forEach(m => m.tags.forEach(i => byTag[i].push(m)));

  // state
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(lsKey(k))) ?? d; } catch { return d; } }, set: (k, v) => localStorage.setItem(lsKey(k), JSON.stringify(v)) };
  const defaultTag = 0;
  let sel = store.get('sel', null);
  sel = (typeof sel === 'string') ? D.tags.findIndex(t => t[0] === sel) : -1;
  if (sel < 0) sel = defaultTag;
  let typeSet = new Set(COST);       // types shown in "por tags"
  let draft = null;                  // pending selection in the filter panel
  const sameSet = (a, b) => a.size === b.length && b.every(t => a.has(t));
  const setLabel = st => sameSet(st, ORDER) ? DOTS + 'todas' : sameSet(st, COST) ? `<span class="formula" style="margin:0">${icon('S')}+${icon('D')}+${icon('C')}</span>custo da tag` : st.size === 1 ? icon([...st][0]) + TYPES[[...st][0]].label : ORDER.filter(t => st.has(t)).map(t => icon(t)).join('') + st.size + ' tipos';
  let openGroups = new Set();
  const wins = store.get('win', {});

  // period filter: granularity + offset from the current period
  const GRAN = { m: { n: 1, label: 'mês atual' }, q: { n: 3, label: 'trimestre atual' }, s: { n: 6, label: 'semestre atual' }, y: { n: 12, label: 'ano atual' }, all: { n: 0, label: 'todo o período' }, c: { n: 0, label: 'período personalizado' } };
  let optOpen = false, hlTag = null;
  const setOpt = (open) => { optOpen = open; const p = document.querySelector('.optpanel'), b = $('optBtn'); if (p) p.classList.toggle('show', open); if (b) b.setAttribute('aria-expanded', open); };
  document.addEventListener('click', e => { if (optOpen && e.target.isConnected && !e.target.closest('.opts')) setOpt(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && optOpen) setOpt(false); });
  // "destacar período": open by default when this tag already has dates
  const setHl = (open) => { $('hlBody').hidden = !open; $('hlToggle').setAttribute('aria-expanded', open); };
  let gran = store.get('gran', 'all'); if (!GRAN[gran] || (gran === 'c' && !customPeriod.get())) gran = 'all';
  let pOff = 0;
  const absM = d => +d.slice(0, 4) * 12 + (+d.slice(5, 7) - 1);
  const ymOf = a => `${Math.floor(a / 12)}-${String(a % 12 + 1).padStart(2, '0')}`;
  const plab = a => MESES[a % 12] + '/' + Math.floor(a / 12);
  function periodAt(g, off) {
    if (g === 'c') { const [from, to] = customPeriod.get(); return { start: absM(from), end: absM(to), from, to, label: customPeriod.label() }; }
    const n = GRAN[g].n; if (!n) return null;
    const start = Math.floor(absM(today) / n) * n + off * n, end = start + n - 1;
    return { start, end, from: ymOf(start) + '-01', to: ymOf(end) + '-31', label: n === 1 ? plab(start) : `${plab(start)} - ${plab(end)}` };
  }
  const offFor = (g, d) => { const n = GRAN[g].n, cur = absM(today); return Math.floor((absM(d) - Math.floor(cur / n) * n) / n); };
  const inP = (m, P) => !P || (m.d >= P.from && m.d <= P.to);

  function windowFor(i) {
    return wins[D.tags[i][2]] || ['', ''];
  }
  function phase(d, w) {
    if (!w[0] || !w[1]) return '';
    return d < w[0] ? 'antes' : d > w[1] ? 'depois' : 'durante';
  }

  // ---------- render ----------
  // render() rebuilds lists, which drops keyboard focus: put it back on the same control
  function render() {
    const f = document.activeElement, key = f && f !== document.body && [...f.attributes].find(a => a.name.startsWith('data-') || a.name === 'id');
    renderAll();
    if (key && !f.isConnected) { const n = document.querySelector(`[${key.name}="${CSS.escape(key.value)}"]`); if (n) n.focus({ preventScroll: true }); }
  }
  function renderAll() {
    if (!D.tags.length) return; // an account with no tags has only the general page
    const P = periodAt(gran, pOff);
    const all = byTag[sel];
    const items = all.filter(m => inP(m, P));
    const w = windowFor(sel);
    renderPnav(P, all);
    $('selName').textContent = tagName(sel);
    $('selIco').style.background = tagColor(sel);
    $('stamp').textContent = stampText(D);
    $('ida').value = w[0] || ''; $('volta').value = w[1] || '';
    document.querySelectorAll('.dtxt').forEach(t => { const v = $(t.dataset.for).value; if (document.activeElement === t) return; t.value = v ? v.split('-').reverse().join('/') : ''; t.removeAttribute('aria-invalid'); t.title = ''; });
    if (hlTag !== sel) { hlTag = sel; setHl(!!(w[0] || w[1])); }
    document.title = tagName(sel) + ' · tags';

    const tot = { E: 0, S: 0, D: 0, X: 0, C: 0 }, cnt = { E: 0, S: 0, D: 0, X: 0, C: 0 };
    items.forEach(m => { tot[m.t] += m.v; cnt[m.t]++; });
    const costItems = items.filter(m => COST.includes(m.t));
    const cost = COST.reduce((a, t) => a + tot[t], 0);
    const paid = costItems.filter(m => m.d <= today).reduce((a, m) => a + m.v, 0);
    const future = cost - paid, nFut = costItems.filter(m => m.d > today).length;
    const after = (w[0] && w[1]) ? costItems.filter(m => m.d > w[1]) : [];
    const afterSum = after.reduce((a, m) => a + m.v, 0);
    const afterP = after.filter(m => m.d <= today), afterPaid = afterP.reduce((a, m) => a + m.v, 0), afterExp = afterSum - afterPaid, nAP = afterP.length;
    const dates = costItems.map(m => m.d).sort();

    // cards
    const formula = `<div class="formula">${icon('S')}+${icon('D')}+${icon('C')}</div>`;
    const m0 = dates.length ? dates[0].slice(0, 7) : '', m1 = dates.length ? dates[dates.length - 1].slice(0, 7) : '';
    const range = !dates.length ? 'sem gastos' : m0 === m1 ? mlab(m0) : `${mlab(m0)} a ${mlab(m1)}`;
    const pct = cost ? paid / cost : 0;
    let cards = `
      <div class="card"><div class="head"><h3><span class="withinfo">custo da tag${info('como o custo da tag é calculado', 'como é calculado', 'é tudo o que você gastou com esta tag no período, inclusive o que já está lançado para datas futuras:',
        [MARK.type('S'), 'saídas com a tag.'],
        [MARK.type('D'), 'diários com a tag.'],
        [MARK.type('C'), 'gastos com cartão com a tag.'],
        ignores(D, 'custo de vida') && 'soma todas as movimentações com a tag, mesmo as que o app deixa fora dos totais porque a tag está com a opção "ignorar" em "configurações avançadas".')}</span></h3>${formula}</div>
        <div class="big">${brl(cost)}</div>
        <div class="sub">${costItems.length} movimentações<br>${range}</div></div>
      <div class="card"><div class="head"><h3><span class="withinfo">já pago até hoje${info('o que é já pago até hoje', 'o que é', 'mostra quanto do custo da tag já aconteceu.',
        [MARK.paid(true), 'já pago: movimentações com data até hoje. é a parte cheia da barra, e o % diz quanto ela é do custo da tag.'],
        [MARK.paid(false), 'esperado: movimentações já lançadas com data depois de hoje. é a parte vazia da barra.'])}</span></h3>
        ${cost ? '' : '<!--'}<div class="barwrap"><div class="bar"><span style="width:${pct * 100}%;background:var(--accent)"></span></div><span class="pct">${Math.round(pct * 100)}%</span></div>${cost ? '' : '-->'}</div>
        <div class="big">${brl(paid)}</div>
        <div class="sub ${nFut ? '' : 'zero'}">esperado: <b style="color:var(--text)">${brl(future)}</b> · ${nFut} mov.</div></div>`;
    let trip = '';
    if (w[0] && w[1]) {
      const during = costItems.filter(m => m.d >= w[0] && m.d <= w[1]).reduce((a, m) => a + m.v, 0);
      const c0 = P && P.from > w[0] ? P.from : w[0];
      const pEnd = gran === 'c' ? P.to : P ? P.to.slice(0, 8) + String(new Date(+P.to.slice(0, 4), +P.to.slice(5, 7), 0).getDate()).padStart(2, '0') : null;
      const c1 = P ? (pEnd < w[1] ? pEnd : w[1]) : w[1];
      const afterOut = P && pEnd <= w[1]; // nothing after the highlighted period falls inside the filter
      const days = P && c1 < c0 ? 0 : Math.round((new Date(c1) - new Date(c0)) / 864e5) + 1;
      trip = `
      <div class="card ${during ? '' : 'zero'}"><div class="head"><h3>durante o período</h3></div>
        <div class="big">${brl(during)}</div>
        <div class="sub">${days > 0 ? days + ' dias no período<br>' + brl(during / days) + ' por dia' : P ? 'o período destacado fica fora deste filtro' : 'a data final vem antes da inicial'}</div></div>
      <div class="card ${after.length ? 'warn' : 'zero'}"><div class="head"><h3>depois do período</h3><div style="color:var(--muted);font-size:13px;font-weight:500;margin-top:6px">tudo depois de ${dm(w[1])}</div></div>
        <div class="big">${brl(afterSum)}</div>
        ${afterOut ? '<div class="sub">o período destacado fica fora deste filtro</div>' : `<div class="split2"><span class="${nAP ? '' : 'zero'}">pago: <b>${brl(afterPaid)}</b> · ${nAP} mov.</span><span class="${after.length - nAP ? '' : 'zero'}">esperado: <b>${brl(afterExp)}</b> · ${after.length - nAP} mov.</span></div>`}</div>`;
    }
    $('cards').innerHTML = cards;
    $('tripCards').innerHTML = trip; $('tripCards').style.display = trip ? '' : 'none';

    // types list (like totais)
    const typeRows = [`<button class="row ${sameSet(typeSet, COST) ? 'on' : ''}" data-type="cost"><span class="formula" style="margin:0">${icon('S')}+${icon('D')}+${icon('C')}</span><span class="name">custo da tag</span><span class="cnt">${costItems.length}</span><span class="val">${brl(cost)}</span></button>`]
      .concat(ORDER.map(t => `<button class="row ${sameSet(typeSet, [t]) ? 'on' : ''} ${cnt[t] ? '' : 'off'}" data-type="${t}">${icon(t)}<span class="name">${TYPES[t].label}</span><span class="cnt">${cnt[t] || 0}</span><span class="val">${brl(tot[t])}</span></button>`));
    $('types').innerHTML = typeRows.join('');

    $('mInfo').innerHTML = info('como ler o custo da tag por mês', 'como ler', [MARK.bars, 'cada barra é o custo da tag no mês. as cores são os tipos: saídas, diários e gastos com cartão. meses futuros ficam mais claros.'], [MARK.line, 'a linha é a média do período: o custo total dividido pelo número de meses, inclusive os sem gasto.'], [MARK.pct, 'compara com o mês anterior. vermelho: gastou mais. verde: gastou menos.'], gran === 'c' && customPeriod.cuts() && 'o primeiro e o último mês contam só os dias dentro do período escolhido.');
    renderChart(costItems, w, P);
    renderSplit(items, w);
  }

  // ---------- chart ----------
  function renderChart(costItems, w, P) {
    const svg = $('chart'), box = $('chartbox');
    const showAvg = store.get('avg', true), showVar = store.get('var', true);
    const CK = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5L10 17L19 7"/></svg>';
    $('legend').innerHTML = COST.map(t => `<span>${icon(t)}${TYPES[t].label}</span>`).join('') + (w[0] && w[1] ? '<span><span style="width:12px;height:12px;border-radius:3px;background:rgba(255,255,255,.035);border:1px dashed var(--muted)"></span>período</span>' : '')
      + (showAvg && costItems.length ? `<span>${DASHED}média do período</span>` : '') + `<span class="opts"><button class="optbtn" id="optBtn" aria-expanded="${optOpen}">opções<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg></button><div class="fpanel optpanel ${optOpen ? 'show' : ''}"><div class="fh">mostrar</div><button class="fr" data-tog="avg"><span class="n">média do período</span><span class="cb ${showAvg ? 'on' : ''}">${showAvg ? CK : ''}</span></button><button class="fr" data-tog="var"><span class="n">variação mês a mês</span><span class="cb ${showVar ? 'on' : ''}">${showVar ? CK : ''}</span></button></div></span>`;
    if (!costItems.length) {
      const W = Math.max(320, box.clientWidth - 24);
      svg.setAttribute('viewBox', `0 0 ${W} 140`); svg.setAttribute('height', 140);
      svg.innerHTML = `<text x="${W / 2}" y="66" text-anchor="middle" font-size="15" font-weight="700" style="fill:var(--text)">sem custos ${P ? 'neste período' : 'nesta tag'}</text><text x="${W / 2}" y="90" text-anchor="middle" font-size="13" font-weight="500" style="fill:var(--muted)">saídas, diários e gastos com cartão com esta tag aparecem aqui, mês a mês</text>`;
      $('chartAside').textContent = ''; return;
    }
    const ds = costItems.map(m => m.d).sort();
    const a0 = P ? P.start : absM(ds[0]), a1 = P ? P.end : absM(ds[ds.length - 1]);
    const months = [];
    for (let a = a0; a <= a1; a++) months.push(ymOf(a));
    const data = months.map(ym => { const o = { ym, S: 0, D: 0, C: 0 }; costItems.forEach(m => { if (m.d.startsWith(ym)) o[m.t] += m.v; }); o.tot = o.S + o.D + o.C; return o; });
    const max = Math.max(...data.map(o => o.tot)) || 1;
    const W0 = Math.max(320, box.clientWidth - 24), rot = (W0 - 16) / months.length < 96;
    const varH = showVar && months.length > 1 ? 18 : 0;
    const W = W0, H = (rot ? 330 : 260) + varH, padT = rot ? 100 : 34, padB = 26 + varH, padL = 8, padR = 8;
    const ih = H - padT - padB, bw = (W - padL - padR) / months.length;
    const barW = Math.min(46, bw * 0.62);
    const curYM = today.slice(0, 7);
    const wy = (w[0] && w[1]) ? [w[0].slice(0, 7), w[1].slice(0, 7)] : null;
    let out = '';
    data.forEach((o, i) => {
      const x = padL + i * bw;
      if (wy && o.ym >= wy[0] && o.ym <= wy[1]) out += `<rect x="${x + 1}" y="${padT - 26}" width="${bw - 2}" height="${ih + 26}" rx="8" fill="rgba(255,255,255,.035)" style="stroke:var(--muted)" stroke-opacity=".7" stroke-dasharray="4 4"/>`;
    });
    out += `<line x1="${padL}" x2="${W - padR}" y1="${padT + ih}" y2="${padT + ih}" style="stroke:var(--line)"/>`;
    const labelEvery = Math.ceil(months.length / 14);
    const avg = data.reduce((a, o) => a + o.tot, 0) / (data.length || 1);
    // month-on-month change: for a cost, up is bad (red) and down is good (green)
    const vary = i => {
      const p = data[i - 1].tot, c = data[i].tot;
      if (p < 0.005 && c < 0.005) return null;
      if (p < 0.005) return { txt: 'novo', color: 'var(--muted)', pct: null };
      const pct = (c - p) / p;
      if (Math.abs(pct) < 0.0005) return { txt: '0%', color: 'var(--muted)', pct };
      return { txt: (pct > 0 ? '+' : '−') + nf0.format(Math.abs(pct * 100)) + '%', color: pct > 0 ? '#E62D2D' : '#529952', pct };
    };
    data.forEach((o, i) => {
      const cx = padL + i * bw + bw / 2, x = cx - barW / 2;
      const fut = o.ym > curYM;
      let yb = padT + ih;
      const segs = COST.filter(t => o[t] > 0);
      segs.forEach((t, si) => {
        const h = Math.max(1.5, o[t] / max * ih);
        const top = si === segs.length - 1;
        const y0 = yb - h + (si > 0 ? 0 : 0);
        out += top
          ? `<path d="M${x},${yb} V${y0 + 4} Q${x},${y0} ${x + 4},${y0} H${x + barW - 4} Q${x + barW},${y0} ${x + barW},${y0 + 4} V${yb} Z" fill="${TYPES[t].color}" opacity="${fut ? .45 : 1}"/>`
          : `<rect x="${x}" y="${y0}" width="${barW}" height="${h}" fill="${TYPES[t].color}" opacity="${fut ? .45 : 1}"/>`;
        yb = y0 - 2;
      });
      if (o.tot > 0) out += rot
        ? `<text x="${cx + 4}" y="${yb - 6}" transform="rotate(-90 ${cx + 4} ${yb - 6})" text-anchor="start" font-size="11" font-weight="700" style="fill:var(--text)">${brl(o.tot)}</text>`
        : `<text x="${cx}" y="${yb - 4}" text-anchor="middle" font-size="11" font-weight="700" style="fill:var(--text)">${brl(o.tot)}</text>`;
      if (varH && i > 0) {
        const d = vary(i);
        if (d) out += `<text x="${cx}" y="${H - 6}" text-anchor="middle" font-size="10" font-weight="700" style="fill:${d.color}">${d.txt}</text>`;
      }
      if (i % labelEvery === 0) out += `<text x="${cx}" y="${H - 8 - varH}" text-anchor="middle" font-size="11" font-weight="${o.ym === curYM ? 700 : 500}" style="fill:${o.ym === curYM ? '#FF5917' : 'var(--muted)'}">${mlab(o.ym)}</text>`;
      out += `<rect class="hit" data-i="${i}" x="${padL + i * bw}" y="0" width="${bw}" height="${H}" fill="transparent"/>`;
    });
    if (showAvg && data.length) {
      const y = padT + ih - avg / max * ih;
      out += `<line x1="${padL}" x2="${W - padR}" y1="${y}" y2="${y}" stroke="#FF5917" stroke-width="1.5" stroke-dasharray="6 5"/>`;
      // its value is beside the chart's title and in the tooltip
    }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H);
    svg.innerHTML = out;
    $('chartAside').textContent = 'média do período: ' + brl(avg);
    const tip = $('tip');
    svg.querySelectorAll('.hit').forEach(r => {
      r.addEventListener('mousemove', e => {
        const o = data[+r.dataset.i];
        const vr = +r.dataset.i > 0 && vary(+r.dataset.i); tip.innerHTML = `<b>${mlab(o.ym)}${o.ym > curYM ? ' · futuro' : ''}</b><div class="r tot"><span>total</span><span>${brl(o.tot)}</span></div>` + COST.map(t => `<div class="r kid"><span>${icon(t)}${TYPES[t].label}</span><span>${brl(o[t])}</span></div>`).join('') + `<div class="grp"><div class="r"><span>média do período</span><span>${brl(avg)}</span></div></div>` + (vr ? `<div class="grp"><div class="r"><span>vs mês anterior</span><span style="color:${vr.color};font-weight:700">${vr.txt}</span></div></div>` : '');
        const bx = box.getBoundingClientRect();
        let lx = e.clientX - bx.left + 14; if (lx + tip.offsetWidth > bx.width) lx = Math.max(4, e.clientX - bx.left - tip.offsetWidth - 14);
        tip.style.left = lx + 'px'; tip.style.top = Math.min(e.clientY - 20, Math.max(8, innerHeight - tip.offsetHeight - 8)) - bx.top + 'px'; tip.style.opacity = 1;
      });
      r.addEventListener('mouseleave', () => tip.style.opacity = 0);
    });
  }

  // ---------- split by other tags ----------
  function mvCard(m, w) {
    const ph = phase(m.d, w);
    const chips = m.tags.map(i => `<span class="chip ${i === sel ? 'self' : ''}" style="background:${tagColor(i)}">${esc(tagName(i))}</span>`).join('');
    return `<div class="mv"><div class="l1">${icon(m.t)}<span class="d">${esc(m.desc)}</span><span class="v">${brl(m.v)}</span></div>
      <div class="l2"><span>${dmy(m.d)}</span>${ph ? `<span class="phase ${ph}">${ph}</span>` : ''}${m.d > today ? '<span class="future">a vir</span>' : ''}</div>
      <div class="chips">${chips}</div></div>`;
  }

  function renderSplit(items, w) {
    const pool = items.filter(m => typeSet.has(m.t)).sort((a, b) => b.d.localeCompare(a.d) || b.v - a.v);
    const poolSum = pool.reduce((a, m) => a + m.v, 0);
    $('splitTitle').textContent = 'por tags';
    renderFilter();
    $('splitAside').textContent = pool.length ? `${pool.length} movimentações · ${brl(poolSum)}` : '';
    if (!pool.length) { $('split').innerHTML = '<div class="empty">sem movimentações deste tipo nesta tag</div>'; $('splitHint').textContent = ''; return; }

    // noneKey: a row for movements with no other tag at all (only in the last section)
    const build = (filterFn, noneKey, noneLabel) => {
      const g = new Map();
      let multi = 0;
      pool.forEach(m => {
        const others = m.tags.filter(i => i !== sel && filterFn(i));
        if (others.length > 1) multi++;
        const hasAny = m.tags.some(i => i !== sel);
        const keys = others.length ? others : (noneKey && !hasAny ? [noneKey] : []);
        keys.forEach(i => {
          if (!g.has(i)) g.set(i, { i, items: [], sum: 0 });
          const o = g.get(i); o.items.push(m); o.sum += m.v;
        });
      });
      return { groups: [...g.values()].sort((a, b) => (typeof a.i === 'string') - (typeof b.i === 'string') || tagSort.by('sortt', x => tagName(x.i), x => x.sum)(a, b)), multi, noneLabel };
    };
    const buildOnly = f => build(f, null, '');

    const rowsFor = (res, prefix) => res.groups.map(gr => {
      const key = prefix + gr.i;
      const isNone = typeof gr.i === 'string';
      const open = openGroups.has(key);
      const color = isNone ? 'transparent' : tagColor(gr.i);
      const ico = isNone ? NOTAGICO : `<span class="tagico" style="background:${color}"></span>`;
      const share = poolSum ? gr.sum / poolSum : 0;
      return `<button class="row ${open ? 'open' : ''}" data-g="${key}">${chevR}${ico}
          <span class="grow"><span class="name" style="display:block">${esc(isNone ? res.noneLabel : tagName(gr.i))}</span>
          <span class="share"><span style="width:${(share * 100).toFixed(1)}%;background:${isNone ? '#6C7179' : color}"></span></span></span>
          <span class="cnt">${gr.items.length} · ${Math.round(share * 100)}%</span><span class="val">${brl(gr.sum)}</span></button>`
        + (open ? gr.items.map(m => mvCard(m, w)).join('') : '');
    }).join('');

    // sections: the user's own tag groups (kept in this browser), then everything else
    const groups = store.get('groups', []);
    const tid = i => D.tags[i][2];
    const inGroup = new Map(); groups.forEach(g => g.tags.forEach(t => inGroup.set(t, g.id)));
    const sections = groups.map(g => ({ title: g.name, res: buildOnly(i => inGroup.get(tid(i)) === g.id), prefix: 'g' + g.id + ':' }))
      .filter(x => x.res.groups.length);
    const restRes = build(i => !inGroup.has(tid(i)), 'none', 'sem outra tag', true);
    if (restRes.groups.length || !groups.length) sections.push({ title: 'tags sem grupo', res: restRes, prefix: 'o:' });
    // a movement in two tags of the same group counts once in the group's total
    sections.forEach(x => { x.v = [...new Set(x.res.groups.flatMap(gr => gr.items))].reduce((z, m) => z + m.v, 0); });
    sections.sort((p, q) => (p.prefix === 'o:') - (q.prefix === 'o:') || tagSort.by('sortg', x => x.title, x => x.v)(p, q));
    $('split').innerHTML = `<div class="subsec grouphead"><span>grupos</span>${tagSort.html()}<button class="editgroups" id="editGroups" aria-label="gerir grupos" title="gerir grupos">${PENCIL}</button></div>`
      + sections.map(x => `<div class="subsec"><span>${esc(x.title)}</span><span class="gsum">${brl(x.v)}</span></div>${rowsFor(x.res, x.prefix)}`).join('');
    // every movement that shows up in more than one row, across all sections
    const seen = new Map();
    sections.forEach(x => x.res.groups.forEach(gr => gr.items.forEach(m => seen.set(m, (seen.get(m) || 0) + 1))));
    const multi = [...seen.values()].filter(n => n > 1).length;
    const notes = multi ? [`${multi > 1 ? multi + ' movimentações aparecem' : '1 movimentação aparece'} em mais de uma linha, por ter mais de uma tag, então a soma das linhas passa de 100% do total.`] : [];
    $('splitHint').textContent = notes.join(' ');
  }

  tagSort.onChange(render);
  // ---------- period navigator ----------
  function renderPnav(P, all) {
    const on = !!P;
    $('pLabel').innerHTML = on ? esc(P.label) : 'todo o período';
    const ds = all.filter(m => COST.includes(m.t)).map(m => m.d).sort();
    arrowsOff(['pPrev'], whyNoArrows(gran)); arrowsOff(['pNext'], whyNoArrows(gran) || whyNoNext(ymOf(periodAt(gran, pOff + 1).end)));
    $('pMenu').innerHTML = Object.entries(GRAN).filter(([k]) => k !== 'c').map(([k, g]) => { const p = periodAt(k, 0); return `<button data-gran="${k}"><span class="n">${g.label}</span><span>${p ? p.label : ''}</span>${k === gran ? '<svg class="ck" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5L10 17L19 7"/></svg>' : '<span style="width:18px"></span>'}</button>`; }).join('') + customPeriod.html(gran === 'c', today);
  }
  const movePeriod = off => { pOff = off; openGroups = new Set(); render(); };
  customPeriod.bind($('pMenu'), () => { gran = 'c'; store.set('gran', gran); movePeriod(0); });
  $('pPrev').addEventListener('click', () => movePeriod(pOff - 1));
  $('pNext').addEventListener('click', () => movePeriod(pOff + 1));
  $('pPill').addEventListener('click', e => { e.stopPropagation(); $('pMenu').classList.toggle('show'); });
  $('pMenu').addEventListener('click', e => {
    const b = e.target.closest('[data-gran]'); if (!b) return;
    gran = b.dataset.gran; store.set('gran', gran); $('pMenu').classList.remove('show'); movePeriod(0);
  });
  document.addEventListener('click', e => { if (!e.target.closest('#pnav')) $('pMenu').classList.remove('show'); });

  // ---------- por tags filter (like the app's side panel) ----------
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5L10 17L19 7"/></svg>';
  function renderFilter() {
    $('fLabel').innerHTML = setLabel(typeSet);
    if (!draft) return;
    $('fPanel').innerHTML = `<div class="fh"><span>mostrar</span><button id="fAll">todas</button></div>`
      + ORDER.map(t => `<button class="fr" data-ft="${t}">${icon(t)}<span class="n">${TYPES[t].label}</span><span class="cb ${draft.has(t) ? 'on' : ''}">${draft.has(t) ? CHECK : ''}</span></button>`).join('')
      + `<div class="ff"><button class="apply" id="fApply">aplicar</button></div>`;
  }
  const closeFilter = () => { draft = null; $('fPanel').classList.remove('show'); };
  $('fPill').addEventListener('click', e => { e.stopPropagation(); if (draft) return closeFilter(); draft = new Set(typeSet); renderFilter(); $('fPanel').classList.add('show');
    const r = $('fPanel').getBoundingClientRect(); if (r.bottom > innerHeight - 12) window.scrollBy({ top: r.bottom - innerHeight + 24, behavior: 'smooth' }); });
  $('fPanel').addEventListener('click', e => {
    e.stopPropagation();
    const r = e.target.closest('[data-ft]');
    if (r) { const t = r.dataset.ft; draft.has(t) ? draft.delete(t) : draft.add(t); return renderFilter(); }
    if (e.target.closest('#fAll')) { draft = new Set(ORDER); return renderFilter(); }
    if (e.target.closest('#fApply')) { if (draft.size) typeSet = new Set(draft); closeFilter(); openGroups = new Set(); render(); }
  });
  document.addEventListener('click', e => { if (draft && !e.target.closest('#fwrap')) closeFilter(); });

  // ---------- picker ----------
  function renderPicker() {
    const q = $('q').value.trim().toLowerCase();
    const PP = periodAt(gran, pOff);
    const rows = D.tags.map((t, i) => ({ i, n: t[0], cost: byTag[i].filter(m => COST.includes(m.t) && inP(m, PP)).reduce((a, m) => a + m.v, 0), c: byTag[i].filter(m => inP(m, PP)).length }))
      .filter(r => !q || r.n.toLowerCase().includes(q));
    $('tagList').innerHTML = rows.length ? rows.map(r => `<button class="row ${r.i === sel ? 'on' : ''}" data-tag="${r.i}"><span class="tagico" style="background:${tagColor(r.i)}"></span><span class="name">${esc(r.n)}</span><span class="cnt">${r.c}</span><span class="val">${brl(r.cost)}</span></button>`).join('') : '<div class="empty">nenhuma tag</div>';
  }
  const openPicker = () => { $('ov').classList.add('show'); $('q').value = ''; renderPicker(); setTimeout(() => $('q').focus(), 30); };
  const closePicker = () => $('ov').classList.remove('show');
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if ($('ov').classList.contains('show')) { closePicker(); $('pickerBtn').focus(); }
    else if ($('pMenu').classList.contains('show')) { $('pMenu').classList.remove('show'); $('pPill').focus(); }
    else if (draft) { closeFilter(); $('fPill').focus(); }
  });

  // ---------- events ----------
  $('pickerBtn').addEventListener('click', openPicker);
  $('closeOv').addEventListener('click', closePicker);
  $('ov').addEventListener('click', e => { if (e.target === $('ov')) closePicker(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closePicker(); $('pMenu').classList.remove('show'); } });
  $('q').addEventListener('input', renderPicker);
  $('tagList').addEventListener('click', e => {
    const b = e.target.closest('[data-tag]'); if (!b) return;
    sel = +b.dataset.tag; store.set('sel', tagName(sel)); typeSet = new Set(COST); openGroups = new Set(); closePicker(); render(); window.scrollTo({ top: 0 });
  });
  $('types').addEventListener('click', e => {
    const b = e.target.closest('[data-type]'); if (!b) return;
    const t = b.dataset.type, want = t === 'cost' ? COST : [t];
    typeSet = new Set(sameSet(typeSet, want) && t !== 'cost' ? COST : want); openGroups = new Set(); render();
    const h2 = $('fwrap').closest('h2'), top = h2.getBoundingClientRect().top + scrollY - document.querySelector('header.top').offsetHeight - 12;
    window.scrollTo({ top, behavior: 'smooth' });
  });
  $('legend').addEventListener('click', e => {
    if (e.target.closest('#optBtn')) { setOpt(!optOpen); return; }
    const b = e.target.closest('[data-tog]'); if (!b) return; const k = b.dataset.tog; store.set(k, !store.get(k, true)); render(); });
  // ---------- tag groups ("organizar tags") ----------
  const TRASH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>';
  const getGroups = () => store.get('groups', []);
  const setGroups = g => { store.set('groups', g); renderGroupsEditor(); render(); };
  function renderGroupsEditor() {
    const groups = getGroups();
    $('gList').innerHTML = groups.length ? groups.map(g => `<div class="grow-row"><input class="gname" data-gid="${g.id}" value="${esc(g.name)}" aria-label="nome do grupo"><span class="cnt">${g.tags.length} tags</span><button class="gdel" data-gdel="${g.id}" aria-label="apagar grupo ${esc(g.name)}">${TRASH}</button></div>`).join('')
      : '<div class="empty">nenhum grupo ainda</div>';
    const q = $('gq').value.trim().toLowerCase();
    const where = new Map(); groups.forEach(g => g.tags.forEach(t => where.set(t, g.id)));
    const opts = id => `<option value="">sem grupo</option>` + groups.map(g => `<option value="${g.id}" ${where.get(id) === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('');
    $('gTags').innerHTML = D.tags.map((t, i) => ({ t, i })).filter(x => x.i !== undefined && (!q || x.t[0].toLowerCase().includes(q))).sort((a, b) => tagSort.az(a.t[0], b.t[0]))
      .map(({ t, i }) => `<label class="grow-row"><span class="tagico" style="background:${tagColor(i)}"></span><span class="name">${esc(t[0])}</span><select data-tid="${t[2]}" ${groups.length ? '' : 'disabled'} aria-label="grupo de ${esc(t[0])}">${opts(t[2])}</select></label>`).join('');
  }
  const openGroupsEditor = () => { renderGroupsEditor(); $('gov').classList.add('show'); setTimeout(() => (getGroups().length ? $('gq') : $('gAdd')).focus(), 0); };
  const closeGroupsEditor = () => { $('gov').classList.remove('show'); const b = $('editGroups'); if (b) b.focus(); };
  $('closeGov').addEventListener('click', closeGroupsEditor);
  $('gov').addEventListener('click', e => { if (e.target === $('gov')) closeGroupsEditor(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('gconf').classList.contains('show')) { e.stopImmediatePropagation(); closeConf(); return; }
    if (e.key === 'Escape' && $('gov').classList.contains('show')) { e.stopImmediatePropagation(); closeGroupsEditor(); } }, true);
  $('gq').addEventListener('input', renderGroupsEditor);
  $('gAdd').addEventListener('click', () => {
    const g = getGroups(); const id = Date.now().toString(36);
    g.push({ id, name: 'novo grupo', tags: [] }); setGroups(g);
    const inp = document.querySelector(`.gname[data-gid="${id}"]`); if (inp) { inp.focus(); inp.select(); }
  });
  $('gList').addEventListener('change', e => {
    const inp = e.target.closest('.gname'); if (!inp) return;
    const g = getGroups(); const x = g.find(y => y.id === inp.dataset.gid); if (x) { x.name = inp.value.trim() || 'sem nome'; store.set('groups', g); document.querySelectorAll(`#gTags option[value="${x.id}"]`).forEach(o => { o.textContent = x.name; }); render(); }
  });
  $('gList').addEventListener('click', e => {
    const b = e.target.closest('[data-gdel]'); if (!b) return;
    const g = getGroups().find(y => y.id === b.dataset.gdel); if (!g) return;
    $('gconfName').textContent = g.name; $('gconf').dataset.gid = g.id; $('gconf').classList.add('show'); $('gconfNo').focus();
  });
  const closeConf = () => { $('gconf').classList.remove('show'); const b = document.querySelector(`[data-gdel="${$('gconf').dataset.gid}"]`); (b || $('gAdd')).focus(); };
  $('gconfNo').addEventListener('click', closeConf);
  $('gconfX').addEventListener('click', closeConf);
  $('gconf').addEventListener('click', e => { if (e.target === $('gconf')) closeConf(); });
  $('gconfYes').addEventListener('click', () => { const id = $('gconf').dataset.gid; $('gconf').classList.remove('show'); setGroups(getGroups().filter(y => y.id !== id)); $('gAdd').focus(); });
  $('gTags').addEventListener('change', e => {
    const sel2 = e.target.closest('select'); if (!sel2) return;
    const id = sel2.dataset.tid, g = getGroups();
    g.forEach(y => { y.tags = y.tags.filter(t => t !== id); });
    const to = g.find(y => y.id === sel2.value); if (to) to.tags.push(id);
    store.set('groups', g); render();
    const c = document.querySelectorAll('#gList .cnt'); g.forEach((y, n) => { if (c[n]) c[n].textContent = y.tags.length + ' tags'; });
  });

  $('split').addEventListener('click', e => {
    if (e.target.closest('#editGroups')) return openGroupsEditor();
    const b = e.target.closest('[data-g]'); if (!b) return;
    const k = b.dataset.g; openGroups.has(k) ? openGroups.delete(k) : openGroups.add(k); render();
  });
  const saveWin = () => { wins[D.tags[sel][2]] = [$('ida').value, $('volta').value]; store.set('win', wins); render(); };
  $('ida').addEventListener('change', saveWin);
  $('volta').addEventListener('change', saveWin);
  // dates typed as dd/mm/aaaa, or picked in the calendar (datePicker in shared.js)
  document.querySelectorAll('.dtxt').forEach(t => {
    t.addEventListener('input', () => {
      const d = t.value.replace(/\D/g, '').slice(0, 8);
      t.value = [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
      if (d.length === 8 || d.length === 0) {
        const iso = d.length ? customPeriod.parse(t.value) : '';
        t.setAttribute('aria-invalid', iso === null); t.title = iso === null ? 'esta data não existe' : '';
        if (iso !== null) { $(t.dataset.for).value = iso; saveWin(); }
      } else t.removeAttribute('aria-invalid');
    });
  });
  $('hlToggle').addEventListener('click', () => setHl($('hlBody').hidden));
  $('clearWin').addEventListener('click', () => { $('ida').value = $('volta').value = ''; saveWin(); });
  document.documentElement.dataset.theme = D.theme;
  exportMenu('tExport', {
    pdf: () => { setOpt(false); exportPdf({ el: $('main'), draw: render, kind: 'análise de tag', name: tagName(sel), mark: `<span class="tagico" style="background:${tagColor(sel)}"></span>`, period: $('pLabel').textContent }); },
    title: () => `análise de tag - ${tagName(sel)} - ${$('pLabel').textContent}`,
    data: () => { const P = periodAt(gran, pOff), items = D.m.filter(r => r[4].includes(sel) && inP({ d: r[0] }, P)), ds = items.map(r => absM(r[0]));
      return exportTag(D, { tag: sel, period: $('pLabel').textContent, items, months: P ? [P.start, P.end] : ds.length ? [Math.min(...ds), Math.max(...ds)] : [0, -1], w: windowFor(sel) }); },
  });
  $('refresh').addEventListener('click', refresh);
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(render, 120); });

  render();
  return { sel: () => sel, open: (i, g, o) => { sel = i; gran = g; pOff = o; typeSet = new Set(COST); openGroups = new Set(); render(); }, period: () => [gran, pOff], groups: openGroupsEditor, DOTS };
}
