// O mesmo botão em telas diferentes é o mesmo botão: mede, no código real do app, o que aparece na tela. Precisa de `npm run app`
import * as L from './lib.mjs'; import { app, semAvisos } from './lib-app.mjs'; const { t } = L, U = 'https://web.appdobreno.com.br', J = JSON.stringify;
const dyn = u => { if (!u.pathname.endsWith('/resumos')) return null; const itens = []; for (let d = new Date(u.searchParams.get('dataInicio') + 'T12:00:00Z'), s = 1800; d.toISOString().slice(0, 10) <= u.searchParams.get('dataFim'); d.setUTCDate(d.getUTCDate() + 1)) itens.push({ data: d.toISOString().slice(0, 10), totalEntradas: 0, totalSaidas: 0, totalDiarios: 0, totalEconomias: 0, totalCartoes: 0, saldo: s += 5 }); return { itens }; };
const B = await app({}, dyn); await semAvisos(B);
await B.ctx.serviceWorkers()[0].evaluate(() => chrome.storage.local.set({ adbSim: { u1: [{ id: 's1', nome: 'teste', diario: {}, itens: [{ id: 'a', data: '2027-01-14', tipo: 'Saida', descricao: 'x', valor: 10, tags: [] }] }] } }));
const medida = (f, s) => f.$eval(s, e => { const c = getComputedStyle(e), v = e.querySelector('svg'), r = e.getBoundingClientRect(), g = v.getBoundingClientRect(); return { lado: `${r.width} x ${r.height}`, icone: `${g.width} x ${g.height}`, traco: getComputedStyle(v).strokeWidth, raio: c.borderTopLeftRadius, borda: c.borderTopWidth, corDaBorda: c.borderTopColor, cor: c.color, fundo: c.backgroundColor }; });
// a borda da análise é .14 e a do app .15: na tela, a mesma
const perto = (a, b) => { const n = s => s.match(/[\d.]+/g).map(Number), x = n(a), y = n(b); return x.length === y.length && x.every((v, i) => Math.abs(v - y[i]) <= (i === 3 ? .011 : 0)); };
const igual = (a, b, menos = []) => Object.keys(a).filter(k => !menos.includes(k) && (k === 'corDaBorda' ? !perto(a[k], b[k]) : a[k] !== b[k])).map(k => `${k}: ${a[k]} e ${b[k]}`);
for (const tema of ['light', 'dark']) { const p = await B.ctx.newPage(); p.setDefaultTimeout(8000); await p.emulateMedia({ colorScheme: tema }); await p.setViewportSize({ width: 1500, height: 860 });
  const le = async (f, s) => { await f.waitForSelector(s); await p.mouse.move(5, 855); await p.waitForTimeout(400); const parado = await medida(f, s); await f.hover(s); await p.waitForTimeout(300); return { parado, mouse: await medida(f, s) }; };
  try {
    await p.goto(U + '/saldos/horizonte'); const ref = await le(p, '.adb-s-sync');
    t(`${tema}: o de referência (sincronizar, no horizonte)`, ref.parado.lado === '32 x 32' && ref.parado.icone === '18 x 18' && ref.parado.borda === '1px', J(ref.parado));
    await p.click('.adb-s-pill'); const linha = []; for (const n of ['Renomear cenário', 'Exportar cenário', 'Excluir cenário']) linha.push(await medida(p, `.adb-s-line [aria-label="${n}"]`));
    const d = [...igual(linha[0], linha[1], ['traco']), ...igual(linha[0], linha[2], ['traco'])]; t(`${tema}: as ações de um cenário são iguais entre si`, !d.length, d.join('; ')); await p.keyboard.press('Escape');
    await p.goto(U + '/saldos'); const col = await le(p, '#adb-columns-all');
    for (const k of ['parado', 'mouse']) { const e = igual(ref[k], col[k]); t(`${tema}: colapsar tudo, ${k}`, !e.length, e.join('; ')); }
    await p.click('#adb-ta-nav'); const f = await (await p.waitForSelector('#adb-ta-overlay iframe')).contentFrame(); await L.ready(f); const an = await le(f, '#oRefresh');
    for (const k of ['parado', 'mouse']) { const e = igual(ref[k], an[k], k === 'mouse' ? ['fundo'] : []); t(`${tema}: atualizar, na análise, ${k}`, !e.length, e.join('; ')); } // fundo ao passar o mouse: em changes/alinhar-visual
  } catch (e) { t(`${tema}: percurso`, false, e.message.split('\n')[0]); } await p.close(); }
await B.close(); L.done();
