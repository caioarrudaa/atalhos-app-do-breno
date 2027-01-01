import * as L from './lib.mjs'; import * as C from './contas.mjs'; const { t } = L;
const TODAY = '2026-12-26', B = await L.launch({ now: '2026-12-26T14:00:00-03:00' });
// calculadora independente, escrita a partir das regras do CHANGELOG, dia a dia
function oracle(acc, from, to) {
  const T = new Map(acc.tags.map(x => [x.id, x])), on = (m, k) => { const g = m.tags.map(x => T.get(x.id)).filter(Boolean); return !g.length || g.some(x => x[k] !== false); };
  const used = acc.movs.filter(m => on(m, 'contaCustoVida') || on(m, 'contaEconomizado') || on(m, 'contaDiarioMedio')), start = used.length ? used.map(m => m.data).sort()[0].slice(0, 7) + '-01' : TODAY.slice(0, 7) + '-01';
  let E = 0, X = 0, V = 0, D = 0, days = 0, left = 0;
  for (const m of acc.movs) { if (m.data < from || m.data > to) continue; const v = Math.round(m.valor * 100);
    if (m.tipo === 'Entrada' && on(m, 'contaEconomizado')) E += v; if (m.tipo === 'Economia' && on(m, 'contaEconomizado')) X += v;
    if (['Saida', 'Diario', 'Cartao'].includes(m.tipo) && on(m, 'contaCustoVida')) V += v; if (m.tipo === 'Diario' && on(m, 'contaDiarioMedio') && m.data <= TODAY) D += v; }
  for (let d = Date.parse(from > start ? from : start); d <= Date.parse(to); d += 864e5) new Date(d).toISOString().slice(0, 10) <= TODAY ? days++ : left++;
  V += left * acc.prev * 100; return { bal: (E - V) / 100, eco: E ? X / E * 100 : null, V: V / 100, dm: days ? D / 100 / days : null };
}
const last = (y, m) => L.day(y, m, 31), near = (a, b, tol = .011) => a === null || b === null ? a === b : Math.abs(a - b) <= tol;
const RANGES = [['y', 0, '2026-01-01', '2026-12-31'], ['y', -1, '2025-01-01', '2025-12-31'], ['y', 1, '2027-01-01', '2027-12-31'], ['s', 0, '2026-07-01', '2026-12-31'], ['q', -3, '2026-01-01', '2026-03-31'], ['m', 0, '2026-12-01', '2026-12-31'], ['m', 1, '2027-01-01', '2027-01-31'], ['m', -10, '2026-02-01', last(2026, 2)]];
const CUST = [['29/02/2024', '29/02/2024'], ['25/12/2026', '05/01/2027'], ['26/12/2026', '26/12/2026'], ['27/12/2026', '31/12/2027'], ['01/01/2020', '31/12/2027'], ['31/01/2026', '01/02/2026']];
for (const [name, mk] of Object.entries({ clt: C.clt, mei: C.mei, aposentada: C.aposentada, endividado: C.endividado, milionario: C.milionario, estudante: C.estudante, estranha: C.estranha, volume5k: () => C.volume(5000), vazia: () => ({ prev: 0, tags: [], movs: [] }), vaziaComPrev: () => ({ prev: 50, tags: [], movs: [] }) })) {
  const acc = mk(), { page, f } = await B.open(acc); let off = 0; const wrong = [];
  const check = async (id, a, b) => { const o = oracle(acc, a, b), c = await L.cards(f), g = c.map(x => x.big.trim() === '-' ? null : L.num(x.big));
    [['balanço', g[0], o.bal, .011], ['economizado%', g[1], o.eco, .051], ['custo', g[2], o.V, .011], ['diário médio', g[3], o.dm, .011]].forEach(([k, x, y, tol]) => { if (!near(x, y, tol)) wrong.push(`${id} ${k}: tela ${x}, certo ${y}`); }); const n = await L.bad(f); if (n.length) wrong.push(id + ' lixo na tela: ' + n[0]); };
  for (const [g, n, a, b] of RANGES) { await L.gran(f, g); for (let i = 0; i < Math.abs(n); i++) await f.click(n < 0 ? '#oPrev' : '#oNext'); await check(g + n, a, b); }
  for (const [a, b] of CUST) { await L.custom(f, a, b); const i = s => s.split('/').reverse().join('-'); await check(a + '-' + b, i(a), i(b)); }
  { // "todo o período": do mês da primeira ao da última movimentação, com as futuras, e pelo menos até o mês atual
    const T = new Map(acc.tags.map(x => [x.id, x])), ds = acc.movs.filter(m => !m.tags.length || m.tags.some(g => { const x = T.get(g.id); return !x || ['contaCustoVida', 'contaEconomizado', 'contaDiarioMedio'].some(k => x[k] !== false); })).map(m => m.data.slice(0, 7)).sort(), a = ds[0] || TODAY.slice(0, 7), z = [ds[ds.length - 1] || '', TODAY.slice(0, 7)].sort()[1]; await L.gran(f, 'all'); await check('tudo', (a < TODAY.slice(0, 7) ? a : TODAY.slice(0, 7)) + '-01', last(+z.slice(0, 4), +z.slice(5))); }
  t(`${name}: ${RANGES.length + CUST.length + 1} períodos conferem`, !wrong.length, wrong.slice(0, 4).join(' | ')); await L.gran(f, 'y'); await page.screenshot({ path: `out/${name}.png` });
  // página de cada tag (até 12)
  const w2 = []; for (let i = 0; i < Math.min(acc.tags.length, 12); i++) { const id = acc.tags[i].id, its = acc.movs.filter(m => m.data.slice(0, 4) === '2026' && m.tags.some(x => x.id === id)); const btn = await f.$(`#oTags [data-open="${i}"]`); if (!btn) { if (its.length) w2.push('sem linha: ' + acc.tags[i].nome); continue; } await btn.click();
    const cost = its.filter(m => /Saida|Diario|Cartao/.test(m.tipo)).reduce((z, m) => z + m.valor, 0), seen = L.num(await f.$eval('#cards .big', e => e.textContent)); if (!near(seen, cost)) w2.push(`${acc.tags[i].nome}: tela ${seen}, certo ${cost}`); const n = await L.bad(f); if (n.length) w2.push('lixo: ' + n[0]); if (!i) await page.screenshot({ path: `out/${name}-tag.png` }); await f.click('#oBack'); }
  if (acc.tags.length) t(`${name}: páginas de tag conferem`, !w2.length, w2.slice(0, 3).join(' | ')); await page.close(); }
t('nenhum erro de JavaScript nem pedido externo', !B.S.errs.length, [...new Set(B.S.errs)].slice(0, 4).join(' | '));
L.done(); await B.close();
