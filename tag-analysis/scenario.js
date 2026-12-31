// app do breno: a scenario of the horizonte as a PDF, to read together. simulations.js opens this page and
// sends it the numbers, by the extension's own messages; here they are drawn and the browser's print opens,
// already in landscape. Nothing is read from the app, stored or sent.
(() => {
  const id = location.hash.slice(1), main = document.querySelector('main');
  const LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const br = iso => iso.split('-').reverse().join('/'), brShort = iso => `${iso.slice(8)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}`;
  const mon = iso => `${LONG[iso.slice(5, 7) - 1].slice(0, 3)}/${iso.slice(2, 4)}`, monLong = iso => `${LONG[iso.slice(5, 7) - 1]} de ${iso.slice(0, 4)}`;
  const say = text => { main.innerHTML = '<p class="wait" role="status"></p>'; main.firstChild.textContent = text; };

  let got = false;
  const wait = setTimeout(() => say('nada para exportar: volte para o horizonte e exporte o cenário de novo.'), 45000);
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (sender.id !== chrome.runtime.id || msg?.type !== 'adb-sim-print' || !id || msg.id !== id) return;
    reply({ ok: true });
    if (got) return;
    got = true;
    clearTimeout(wait);
    if (msg.data.erro) return say(`não deu para montar o PDF: ${msg.data.erro}. feche esta aba e tente de novo.`);
    try { draw(msg.data); } catch (e) { console.error(e); return say('não deu para montar o PDF. feche esta aba e tente de novo.'); }
    addEventListener('afterprint', () => window.close());
    const go = () => setTimeout(() => window.print(), 150);
    document.fonts.ready.then(go, go);
  });

  function draw(D) {
    const dec = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), int = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
    const money = n => `${n < 0 ? '-\u2060' : ''}${D.simbolo} ${dec.format(Math.abs(n))}`.replace(/ /g, '\u00a0'), signed = n => (n > 0 ? '+' : '') + money(n);
    const whole = n => int.format(Math.round(n) || 0), cents = n => Math.round(n * 100) / 100 || 0;
    const days = n => `${n} ${n === 1 ? 'dia' : 'dias'}`, tint = n => (n < 0 ? 'red' : n > 0 ? 'green' : '');
    const { real: a, sim: b, from, to } = D.facts, end = D.dias.at(-1), gap = cents(end[2] - end[1]);

    // ---------- in words ----------
    const phrase = [
      gap ? `no fim de ${monLong(to)}, este cenário termina com <b>${money(Math.abs(gap))} a ${gap < 0 ? 'menos' : 'mais'}</b> do que o previsto hoje no app.` : `no fim de ${monLong(to)}, este cenário termina com o mesmo saldo previsto hoje no app.`,
      b.min === a.min ? `o menor saldo não muda: ${money(b.min)}, em ${br(b.day)}.` : `o menor saldo passa de ${money(a.min)} para <b>${money(b.min)}</b>, em ${br(b.day)}.`,
      b.red === a.red ? (b.red ? `os dias no vermelho continuam ${b.red}.` : 'nenhum dia fica no vermelho.') : b.red ? `os dias no vermelho vão de ${a.red} para <b>${b.red}</b>.` : `${a.red === 1 ? 'o único dia' : `os ${a.red} dias`} no vermelho <b>${a.red === 1 ? 'deixa' : 'deixam'} de existir</b>.`,
    ].join(' ');

    // ---------- where the difference comes from: the three lines add up to it ----------
    const sum = f => cents(D.itens.filter(f).reduce((s, i) => s + i.total, 0)), into = sum(i => i.total > 0), out = sum(i => i.total < 0);
    const lines = [['entradas simuladas', into], ['gastos e economias simulados', out], ['mudança na previsão do diário', D.diario]].filter(x => x[1]);
    const card = (title, value, cls, note) => `<div><h2>${title}</h2><strong class="${cls}">${value}</strong><p>${note}</p></div>`;
    const cards = card('menor saldo', money(b.min), b.min < 0 ? 'red' : '', `em ${br(b.day)}. atual: ${money(a.min)}`)
      + card('dias no vermelho', days(b.red), b.red ? 'red' : '', `${b.red ? `o primeiro em ${br(D.dias.find(d => d[2] < 0)[0])}` : `de ${days(D.dias.length)}`}. atual: ${days(a.red)}`)
      + card(`saldo em ${br(to)}`, money(end[2]), end[2] < 0 ? 'red' : '', `atual: ${money(end[1])}`)
      + `<div><h2>de onde vem a diferença</h2><div class="from">${lines.map(([k, v]) => `<span>${k}</span><span>${signed(v)}</span>`).join('')}<span class="sum">diferença no fim</span><span class="sum ${tint(gap)}">${signed(gap)}</span></div></div>`;

    // ---------- the whole horizonte, as in the app: a column a month, a line a day ----------
    const at = new Map(D.grade.map(g => [g[0], g])), two = n => String(n).padStart(2, '0');
    const cell = ([m], d) => {
      const iso = `${m}-${two(d)}`, g = at.get(iso);
      if (!g) return '<td class="d"></td><td></td>';
      const week = new Date(iso + 'T00:00:00Z').getUTCDay();
      return `<td class="d${iso === D.hoje ? ' now' : week % 6 ? '' : ' end'}">${d}</td><td data-tone="${g[2]}"${g[3] ? ` class="sim${g[4] ? ' again' : ''}${g[1].length > 7 ? ' long' : ''}"` : ''}>${g[3] ? `<i>${g[3]}</i>` : ''}${esc(g[1])}</td>`;
    };
    const grid = `<table class="grid"><colgroup>${'<col class="d"><col>'.repeat(D.deltas.length)}</colgroup><thead><tr>${D.deltas.map(([m, , , daily]) => `<th colspan="2" scope="col">${mon(m)}${daily == null ? '' : ` <em>${dec.format(daily)}</em>`}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: 31 }, (_, i) => `<tr>${D.deltas.map(m => cell(m, i + 1)).join('')}</tr>`).join('')}</tbody><tfoot><tr>${D.deltas.map(([, n, text]) => `<td colspan="2"><small>${n ? 'diferença do atual' : ''}</small><b class="${tint(n)}">${n ? (n > 0 ? '+' : '') + esc(text) : 'igual ao atual'}</b></td>`).join('')}</tr></tfoot></table>`;
    const keys = [D.grade.some(g => g[3] && !g[4]) && '<i class="key"></i>dia com movimentações simuladas, e quantas', D.grade.some(g => g[3] && g[4]) && '<i class="key again"></i>só repetições', D.deltas.some(m => m[3] != null) && '<em>0,00</em>previsão do diário por dia, mudada no cenário'].filter(Boolean).map(k => `<span>${k}</span>`).join('');

    // ---------- month by month ----------
    const row = (name, f, cls = '') => `<tr class="${cls}"><th scope="row">${name}</th>${D.meses.map(f).join('')}</tr>`;
    const months = `<table class="months${D.meses.some(m => [m.real, m.sim, m.dif].some(v => Math.abs(v) >= 1e8)) ? ' big' : ''}"><thead><tr><th>saldo no fim do mês</th>${D.meses.map(m => `<th scope="col">${mon(m.mes)}</th>`).join('')}</tr></thead><tbody>`
      + row('atual', m => `<td data-tone="${m.tom[0]}">${whole(m.real)}</td>`) + row('neste cenário', m => `<td data-tone="${m.tom[1]}">${whole(m.sim)}</td>`)
      + row('diferença', m => `<td class="${tint(m.dif)}">${m.dif > 0 ? '+' : ''}${whole(m.dif)}</td>`, 'dif')
      + (D.meses.some(m => m.diario !== undefined) ? row('diário por dia', m => `<td>${m.diario === undefined ? dec.format(D.previsao) : `<b>${dec.format(m.diario)}</b>`}</td>`) : '') + '</tbody></table>';

    // ---------- the movements ----------
    const icon = t => `<svg viewBox="0 0 16 16" width="14" height="14"><path fill-rule="evenodd" d="${esc(t.d)}" fill="${esc(t.color)}"/></svg>`;
    const items = D.itens.map(i => { const t = D.tipos[i.tipo];
      return `<tr><td>${br(i.data)}</td><td class="kind">${icon(t)}${esc(t.label)}</td><td class="what"><b>${esc(i.nome)}</b>${i.cartao ? ` <span class="soft">${esc(i.cartao)}</span>` : ''}${i.tags.length ? `<div>${i.tags.map(g => `<em style="background:var(--tag-${Number(g.cor) || 1})">${esc(g.nome)}</em>`).join('')}</div>` : ''}${i.fora ? '<div class="soft">as tags escolhidas não contam no saldo</div>' : ''}</td><td class="soft">${esc(i.repete || 'não repete')}</td><td class="n">${signed(i.valor)}</td><td class="n">${i.vezes || '<span class="soft">fora do período</span>'}</td><td class="n"><b>${signed(i.total)}</b></td></tr>`; }).join('');
    const moves = D.itens.length ? `<section><h2 class="part">o que foi simulado</h2><table class="items"><thead><tr><th>${D.itens.some(i => i.repete) ? 'a partir de' : 'data'}</th><th>tipo</th><th>descrição</th><th>repetição</th><th class="n">valor</th><th class="n">vezes no período</th><th class="n">efeito no saldo</th></tr></thead><tbody>${items}<tr class="total"><td colspan="6">total das movimentações</td><td class="n">${signed(cents(into + out))}</td></tr></tbody></table></section>` : '';

    document.title = `cenário ${D.nome} - ${D.hoje}`.replace(/[\\/:*?"<>|]/g, ' ');
    const foot = document.createElement('style');
    foot.textContent = '@page { @bottom-right { content: counter(page) " de " counter(pages); font: 500 9px "DM Sans", sans-serif; color: #91949A; } }';
    document.head.append(foot);
    main.innerHTML = `<header class="mast"><div><small>app do breno · cenário simulado no horizonte</small><h1>${esc(D.nome)}</h1></div><p>de ${br(from)} a ${br(to)}<br>gerado em ${br(D.hoje)}. nada daqui está lançado no app</p></header>
      <p class="says">${phrase}</p><section class="cards">${cards}</section>
      <h2 class="part">horizonte de saldos neste cenário<span class="keys">${keys}</span></h2>${grid}
      <h2 class="part next">saldo dia a dia<span class="legend"><i class="was"></i>atual<i></i>neste cenário</span></h2>${chart(D, money)}
      <h2 class="part">mês a mês</h2>${months}${moves}
      <p class="credit">gerado com a extensão <a href="https://chromewebstore.google.com/detail/atalhos-para-o-app-do-bre/fbjobahiaeheodljjjfkmaanhmppddnj?hl=pt-BR">Atalhos para o app do breno</a></p>`;
  }

  // The two balances, day by day, on the same scale. Below zero the background is tinted
  function chart(D, money) {
    const W = 1047, H = 206, L = 58, R = 92, T = 16, B = 22, n = D.dias.length;
    const all = D.dias.flatMap(d => [d[1], d[2]]), step = nice((Math.max(0, ...all) - Math.min(0, ...all)) / 5 || 1);
    const lo = Math.floor(Math.min(0, ...all) / step) * step, hi = Math.ceil(Math.max(0, ...all) / step) * step || step;
    const X = i => L + (n > 1 ? i / (n - 1) : 0) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B), f = x => x.toFixed(1);
    const small = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
    let out = '';
    if (lo < 0) out += `<rect x="${L}" y="${f(Y(0))}" width="${W - L - R}" height="${f(Y(lo) - Y(0))}" fill="#FDF0F0"/>`;
    for (let k = Math.round(lo / step); k <= Math.round(hi / step); k++) { const v = k * step; out += `<line x1="${L}" x2="${W - R}" y1="${f(Y(v))}" y2="${f(Y(v))}" stroke="${k ? '#E7E7E8' : '#1D1F23'}" stroke-width="1"/><text x="${L - 8}" y="${f(Y(v) + 4)}" text-anchor="end">${small.format(v)}</text>`; }
    // each month where it starts; the first one only if it has room before the next
    const firsts = D.dias.map((d, i) => [d[0], i]).filter(([d, i]) => !i || d.endsWith('-01'));
    firsts.forEach(([d, i], k) => { if (i) out += `<line x1="${f(X(i))}" x2="${f(X(i))}" y1="${H - B}" y2="${H - B + 4}" stroke="#91949A"/>`; if (k || !firsts[1] || X(firsts[1][1]) - X(0) > 44) out += `<text x="${f(X(i) + 3)}" y="${H - 6}">${mon(d)}</text>`; });
    const line = k => D.dias.map((d, i) => `${i ? 'L' : 'M'}${f(X(i))} ${f(Y(d[k]))}`).join('');
    out += `<path d="${line(1)}" fill="none" stroke="#6C7179" stroke-width="1.8" stroke-dasharray="5 3.5" stroke-linejoin="round"/><path d="${line(2)}" fill="none" stroke="#FF5917" stroke-width="2.4" stroke-linejoin="round"/>`;
    // the names at the end of the lines, apart from each other
    const last = D.dias.at(-1); let y1 = Y(last[1]), y2 = Y(last[2]);
    if (Math.abs(y1 - y2) < 14) { const mid = (y1 + y2) / 2, s = y1 <= y2 ? -7 : 7; y1 = mid + s; y2 = mid - s; }
    out += `<text x="${W - R + 8}" y="${f(y1 + 4)}">atual</text><text class="strong" x="${W - R + 8}" y="${f(y2 + 4)}">neste cenário</text>`;
    // the lowest day of the scenario
    const i = D.dias.findIndex(d => d[0] === D.facts.sim.day), x = X(i), y = Y(D.facts.sim.min), side = x < 220 ? 'start' : x > W - R - 120 ? 'end' : 'middle';
    out += `<circle cx="${f(x)}" cy="${f(y)}" r="4.5" fill="#FF5917" stroke="#fff" stroke-width="2"/><text class="strong" x="${f(x + (side === 'start' ? 9 : side === 'end' ? -9 : 0))}" y="${f(y - 10 < T + 8 ? y + 18 : y - 10)}" text-anchor="${side}">menor saldo: ${money(D.facts.sim.min)}, em ${brShort(D.facts.sim.day)}</text>`;
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="saldo dia a dia, no atual e neste cenário">${out}</svg>`;
  }
  function nice(v) { const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }
})();
