// app do breno: a scenario of the horizonte as a PDF, to read together. simulations.js opens this page and
// sends it the numbers, by the extension's own messages; here they are drawn and the browser's print opens,
// already in landscape. Nothing is read from the app, stored or sent.
// Page 1 says what the scenario causes, page 2 is the whole horizonte, page 3 compares it with the app.
(() => {
  const id = location.hash.slice(1), main = document.querySelector('main');
  const LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const br = iso => iso.split('-').reverse().join('/'), brShort = iso => `${iso.slice(8)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}`;
  const many = (n, one, more) => `${n} ${n === 1 ? one : more}`, days = n => many(n, 'dia', 'dias'), cents = n => Math.round(n * 100) / 100 || 0;
  const mon = iso => `${LONG[iso.slice(5, 7) - 1].slice(0, 3)}/${iso.slice(2, 4)}`, on = iso => `${Number(iso.slice(8))} de ${mon(iso)}`;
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
    const go = () => { place(); setTimeout(() => window.print(), 150); };
    document.fonts.ready.then(go, go);
  });

  function draw(D) {
    const dec = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), int = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
    const money = n => `${n < 0 ? '-\u2060' : ''}${D.simbolo} ${dec.format(Math.abs(n))}`.replace(/ /g, '\u00a0'), signed = n => (n > 0 ? '+' : '') + money(n);
    const whole = n => int.format(Math.round(n) || 0);
    const tint = n => (n < 0 ? 'red' : n > 0 ? 'green' : '');
    const { real: a, sim: b, from, to } = D.facts, end = D.dias.at(-1), gap = cents(end[2] - end[1]);

    const first = D.dias.find(d => d[2] < 0)?.[0], V = verdict(D, { money, signed, first, end, gap });

    // ---------- the four numbers ----------
    const sum = f => cents(D.itens.filter(f).reduce((s, i) => s + i.total, 0)), into = sum(i => i.total > 0), out = sum(i => i.total < 0);
    const changed = D.deltas.filter(m => m[3] != null), moved = many(D.itens.length, 'movimentação', 'movimentações');
    const what = [D.itens.length && moved, changed.length && `diário em ${many(changed.length, 'mês', 'meses')}`].filter(Boolean).join(' · ');
    const card = (title, was, value, cls, note) => `<div><h2>${title}</h2><strong class="${cls}">${was ? `<small>${esc(was)} →</small> ` : ''}${value}</strong><p>${note}</p></div>`;
    const coin = t => `${t[0] === '-' ? '-\u2060' : ''}${D.simbolo}\u00a0${t.replace('-', '')}`; // 2.29K, with the currency
    const change = n => (n ? `diferença: ${signed(n)}` : 'igual ao atual');
    const cards = card('menor saldo', b.min !== a.min && coin(D.curto.min), money(b.min), b.min < 0 ? 'red' : '', `em ${on(b.day)}. ${change(cents(b.min - a.min))}`)
      + card('dias no mar vermelho', b.red !== a.red && String(a.red), days(b.red), b.red ? 'red' : 'green', b.red ? `de ${days(D.dias.length)} no período` : 'planilha no verde')
      + card(`fim de ${mon(to)}`, gap && coin(D.curto.fim), money(end[2]), end[2] < 0 ? 'red' : '', change(gap))
      + card('o que entrou na simulação', '', signed(gap), tint(gap), what);

    // ---------- what it causes. Entradas, gastos and diário add up to the difference at the end ----------
    const own = D.deltas.map(m => [m[0], m[4]]);
    const peak = (pick, one, more) => {
      const v = pick(...own.map(m => m[1])), same = own.filter(m => m[1] === v), rest = same.length - 1;
      return `${rest ? more : one}: <b>${mon(same[0][0])}</b>${rest ? ` e ${rest === 1 ? 'outro' : `outros ${rest}`}, com ${signed(v)} em cada um` : `, com impacto próprio de ${signed(v)}`}.`;
    };
    const outside = D.itens.filter(i => !i.vezes).length;
    const effects = [
      (into || out) && `as movimentações somam ${[into && `<b>${signed(into)}</b> de entradas`, out && `<b>${signed(out)}</b> de gastos e economias`].filter(Boolean).join(' e ')}${into && out ? `. efeito líquido: ${signed(cents(into + out))}` : ''}.`,
      changed.length && `a previsão do diário muda em ${many(changed.length, 'mês', 'meses')} (no app: ${money(D.previsao)} por dia)${D.diario ? ` e ${D.diario > 0 ? 'economiza' : 'custa mais'} <b>${money(Math.abs(D.diario))}</b>` : ', sem efeito no saldo do período'}.`,
      own.some(m => m[1] < 0) && peak(Math.min, 'mês mais pressionado', 'meses mais pressionados'),
      own.some(m => m[1] > 0) && peak(Math.max, 'mês de maior respiro', 'meses de maior respiro'),
      b.red && `primeiro dia no mar vermelho: <b>${on(first)}</b>. no total, ${b.red} de ${days(D.dias.length)} ${b.red === 1 ? 'fica' : 'ficam'} abaixo de zero.`,
      b.red ? `para deixar a planilha no verde: <b>${money(-b.min)}</b> a mais ${V.until}.` : `margem de paz: <b>${money(b.min)}</b> no dia mais baixo, ${on(b.day)}.`,
      outside && `${many(outside, 'movimentação simulada fica', 'movimentações simuladas ficam')} fora das datas deste horizonte e não ${outside === 1 ? 'conta' : 'contam'} aqui.`,
    ].filter(Boolean).map(x => `<li>${x}</li>`).join('');

    // ---------- the whole horizonte, as in the app: a column a month, a line a day ----------
    const at = new Map(D.grade.map(g => [g[0], g])), two = n => String(n).padStart(2, '0');
    const cell = ([m], d) => {
      const iso = `${m}-${two(d)}`, g = at.get(iso);
      if (!g) return '<td class="d"></td><td></td>';
      const week = new Date(iso + 'T00:00:00Z').getUTCDay();
      return `<td class="d${iso === D.hoje ? ' now' : week % 6 ? '' : ' end'}">${d}</td><td data-tone="${g[2]}"${g[3] ? ` class="sim${g[4] ? ' again' : ''}${g[1].length > 7 ? ' long' : ''}"` : ''}>${g[3] ? `<i>${g[3]}</i>` : ''}${esc(g[1])}</td>`;
    };
    const grid = `<table class="grid"><colgroup>${'<col class="d"><col>'.repeat(D.deltas.length)}</colgroup><thead><tr>${D.deltas.map(([m, , , daily]) => `<th colspan="2" scope="col">${mon(m)}${daily == null ? '' : ` <em>${dec.format(daily)}</em>`}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: 31 }, (_, i) => `<tr>${D.deltas.map(m => cell(m, i + 1)).join('')}</tr>`).join('')}</tbody><tfoot><tr>${D.deltas.map(([, n, text]) => `<td colspan="2"><small>${n ? 'diferença do atual' : ''}</small><b class="${tint(n)}">${n ? (n > 0 ? '+' : '') + esc(text) : 'igual ao atual'}</b></td>`).join('')}</tr></tfoot></table>`;
    const tones = [['red', 'mar vermelho fundo (abaixo de -500)'], ['rose', 'mar vermelho (-500 a 0)'], ['sand', 'atenção (0 a 1K)'], ['mint', 'folga (1K a 2K)'], ['green', 'folga maior (acima de 2K)']].map(([k, t]) => `<span><i class="tone" data-tone="${k}"></i>${t}</span>`).join('');
    const keys = [D.grade.some(g => g[3] && !g[4]) && '<i class="key"></i>dia com simulação, e quantas', D.grade.some(g => g[3] && g[4]) && '<i class="key again"></i>só repetições', D.deltas.some(m => m[3] != null) && '<em>0,00</em>diário por dia, mudado no cenário'].filter(Boolean).map(k => `<span>${k}</span>`).join('');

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
    const daily = changed.length ? `<p class="daily">${changed.map(m => `<em>diário ${mon(m[0])}: ${money(m[3])}/dia (app: ${money(D.previsao)})</em>`).join('')}</p>` : '';
    const table = D.itens.length ? `<table class="items"><thead><tr><th>${D.itens.some(i => i.repete) ? 'a partir de' : 'data'}</th><th>tipo</th><th>descrição</th><th>repetição</th><th class="n">valor</th><th class="n">vezes no período</th><th class="n">efeito no saldo</th></tr></thead><tbody>${items}<tr class="total"><td colspan="6">total das movimentações</td><td class="n">${signed(cents(into + out))}</td></tr></tbody></table>` : '';
    const moves = `<section class="moves"><h2 class="part">o que foi simulado<span>${what}</span></h2>${daily}${table}</section>`;

    const span = `${mon(D.deltas[0][0])} a ${mon(to)}`;
    document.title = `simulação - ${D.nome} - ${span}`.replace(/[\\/:*?"<>|]/g, '-'); // the name of the file
    // the name of the scenario goes into CSS as text: whatever is not a letter, a number or a space is escaped
    const css = t => `"${[...t].map(c => (/[\p{L}\p{N} ]/u.test(c) ? c : `\\${c.codePointAt(0).toString(16)} `)).join('')}"`;
    const font = 'font: 500 9px "DM Sans", sans-serif; color: #91949A;', name = [...D.nome].length > 60 ? [...D.nome].slice(0, 59).join('') + '…' : D.nome;
    const edges = document.createElement('style');
    edges.textContent = `@page { @top-left { content: ${css(name)}; ${font} } @top-right { content: ${css(`simulação · horizonte de saldos · ${span}`)}; ${font} } @bottom-right { content: counter(page) " de " counter(pages); ${font} } } @page :first { @top-left { content: none; } @top-right { content: none; } }`;
    document.head.append(edges);
    main.innerHTML = `<header class="mast"><div><small>simulação · horizonte de saldos</small><h1>${esc(D.nome)}</h1><p>de ${br(from)} a ${br(to)} · gerado em ${br(D.hoje)}${D.lido ? ` (saldos lidos às ${esc(D.lido)})` : ''} · nada daqui está lançado no app</p></div><span class="seal ${V.tone}">${V.seal}</span></header>
      <section class="verdict ${V.tone}"><h2>${V.title}</h2>${V.text.map(x => `<p>${x}</p>`).join('')}</section>
      <section class="cards">${cards}</section>
      <section class="effects"><h2>o que esta simulação ocasiona</h2><ul>${effects}</ul></section>
      ${moves}
      <section class="leaf"><h2 class="part">horizonte de saldos: ${esc(D.nome)}<span>${span} · valores em ${esc(D.simbolo)}</span></h2><p class="keys">${tones}</p><p class="keys">${keys}</p>${grid}</section>
      <section class="leaf"><h2 class="part">saldo dia a dia<span class="legend"><i class="was"></i>atual<i></i>neste cenário</span></h2>${chart(D, money)}
      <h2 class="part">mês a mês</h2>${months}</section>
      <p class="credit">gerado com a extensão <a href="https://chromewebstore.google.com/detail/atalhos-para-o-app-do-bre/fbjobahiaeheodljjjfkmaanhmppddnj?hl=pt-BR">Atalhos para o app do breno</a></p>`;
  }

  // A long list would push the horizonte away from page 2: then it goes to the end, and page 1 says so
  function place() {
    const moves = main.querySelector('.moves'), mm = main.getBoundingClientRect().width / 277;
    if (!moves || (moves.getBoundingClientRect().bottom - main.getBoundingClientRect().top) / mm <= 192) return;
    const note = document.createElement('p');
    note.className = 'later';
    note.textContent = 'a lista do que foi simulado está no fim, depois do horizonte.';
    moves.replaceWith(note);
    main.querySelector('.credit').before(moves);
  }

  // ---------- the verdict: fixed rules over the lowest balance, the days below zero and the end ----------
  // Every sentence is built from the numbers, so it stays true when days and depth go opposite ways
  function verdict(D, { money, signed, first, end, gap }) {
    const { real: a, sim: b, from, to } = D.facts, fewer = a.red - b.red, up = cents(b.min - a.min), tight = b.min <= 500;
    const B = t => `<b>${t}</b>`, low = x => `${money(x.min)} (${on(x.day)})`;
    const until = first === from ? 'desde o início do período' : `até ${first && on(first)}`; // covered later, the first days would still be red
    const close = gap ? `no fim de ${mon(to)}, o saldo fica ${B(`${money(Math.abs(gap))} a ${gap < 0 ? 'menos' : 'mais'}`)} do que o atual (${money(end[1])}\u00a0→\u00a0${money(end[2])}).` : `no fim de ${mon(to)}, o saldo é o mesmo do atual: ${money(end[2])}.`;
    const room = up ? `a folga, que é o menor saldo do período, ${up > 0 ? 'sobe' : 'cai'} de ${low(a)} para ${B(low(b))}.` : `a folga, que é o menor saldo do período, continua em ${B(low(b))}.`;
    const frail = tight ? ' é pouco: um imprevisto já pode trazer o mar vermelho de volta.' : '';
    const reds = fewer ? `os dias no mar vermelho vão de ${a.red} para ${B(b.red)} (${fewer > 0 ? '-' : '+'}${days(Math.abs(fewer))})` : `o mar vermelho continua com ${B(days(b.red))}`;
    const deep = up ? `o menor saldo ${up > 0 ? 'sobe' : 'desce'} de ${low(a)} para ${B(low(b))}` : `o menor saldo continua em ${B(low(b))}`;
    const cover = `para ter paz e ficar no verde, a planilha precisa de ${B(money(-b.min))} a mais ${until}.`;
    const say = (tone, seal, title, ...text) => ({ tone, seal, title, text, until });

    if (!b.red && a.red) return say('good', 'planilha no verde · paz', 'planilha no verde: esta simulação zera o mar vermelho e traz paz',
      `${a.red === 1 ? 'o único dia' : `os ${a.red} dias`} no mar vermelho ${a.red === 1 ? 'deixa' : 'deixam'} de existir. o menor saldo sai de ${low(a)} para uma folga de ${B(low(b))}, ${signed(up)}.${frail}`, close);
    if (!b.red && up >= 0) return say('good', 'planilha no verde · paz', up ? 'planilha no verde e com ainda mais paz' : 'planilha no verde: a paz continua intacta',
      `nenhum dia do período fica no mar vermelho. ${room}${frail}`, close);
    if (!b.red) return say(tight ? 'warn' : 'good', tight ? 'no verde, mas apertado' : 'planilha no verde', tight ? 'planilha continua no verde, mas com folga apertada' : 'planilha continua no verde, com menos folga',
      `nenhum dia do período fica no mar vermelho. ${room}${frail || ' ainda há respiro.'}`, close);
    if (!a.red) return say('bad', 'alerta de mar vermelho', 'alerta de mar vermelho: esta simulação tira a planilha do verde',
      `hoje a planilha está no verde, com folga de ${low(a)}. neste cenário, ${B(days(b.red))} ${b.red === 1 ? 'fica' : 'ficam'} no mar vermelho, ${b.red === 1 ? 'em' : 'a partir de'} ${on(first)}, e o menor saldo chega a ${B(low(b))}.`, `${cover} ${close}`);
    const both = `${reds}, e ${deep}.`;
    if (fewer < 0) return up > 0 ? say('bad', 'mais dias no vermelho', 'mais dias no mar vermelho, embora menos fundo', both, `${cover} ${close}`)
      : say('bad', up ? 'mar vermelho mais fundo' : 'mais dias no vermelho', up ? 'mar vermelho mais fundo: esta simulação aperta ainda mais o horizonte' : 'mais dias no mar vermelho: esta simulação aperta ainda mais o horizonte', both, `${cover} ${close}`);
    if (fewer > 0 && up < 0) return say('warn', 'menos dias, mais fundo', 'menos dias no mar vermelho, mas ele fica mais fundo', both, `${cover} ${close}`);
    if (!fewer && up < 0) return say('bad', 'mar vermelho mais fundo', 'mar vermelho mais fundo: esta simulação aperta ainda mais o horizonte', both, `${cover} ${close}`);
    if (fewer || up) return say('warn', 'alívio no mar vermelho', 'alívio no mar vermelho, mas ainda sem paz total', `há respiro: ${both}`, `${cover} ${close}`);
    return say('warn', 'mar vermelho mantido', 'mar vermelho no mesmo patamar do atual', both, `${cover} ${close}`);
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
