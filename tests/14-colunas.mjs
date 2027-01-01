// Saldos: tooltip nos títulos e borda esquerda parada ao colapsar/expandir. Código real do app, precisa de `npm run app`. SEM=1 roda sem o columns.js (controle)
import fs from 'fs'; import os from 'os'; import path from 'path';
import { copia } from './copia.mjs';
if (process.env.SEM) { const c = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-col-')); copia(c); fs.writeFileSync(c + '/columns.js', ''); process.env.REPO = c; }
const L = await import('./lib.mjs'); const { app, semAvisos } = await import('./lib-app.mjs'); const { t } = L;
const B = await app(), errs = [], V = '[data-balance-months-viewport]';
const p = await B.ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(8000);
const H = 'button[aria-label$=" coluna saída"], button[aria-label$="coluna saídas"]';
// clica no título n-ésimo mês e mede a borda esquerda e a direita em todos os quadros
const clica = (mes, col) => p.evaluate(async ([V, mes, col]) => { const v = document.querySelector(V), m = v.firstElementChild.children[mes], b = m.querySelectorAll('button[aria-label*=" coluna "]')[col], r0 = b.getBoundingClientRect(); let dl = 0, larg = [];
  b.click(); const fim = performance.now() + 450; while (performance.now() < fim) { await new Promise(r => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); })); const r = b.getBoundingClientRect(); dl = Math.max(dl, Math.abs(r.left - r0.left)); larg.push(Math.round(r.width)); }
  const tr = v.firstElementChild; return { desvio: +dl.toFixed(2), de: Math.round(r0.width), para: larg.at(-1), animou: new Set(larg).size > 3, scroll: Math.round(v.scrollLeft), max: v.scrollWidth - v.clientWidth, pads: [tr.style.paddingLeft, tr.style.paddingRight] }; }, [V, mes, col]);
const rola = x => p.evaluate(async ([V, x]) => { const v = document.querySelector(V); v.scrollLeft = x < 0 ? 1e6 : x; await new Promise(r => setTimeout(r, 350)); return v.scrollLeft; }, [V, x]);
const J = JSON.stringify, ok = (n, r) => t(n, r.desvio <= 1 && r.animou && r.de !== r.para, J(r));
try {
  await semAvisos(B); await p.goto('https://web.appdobreno.com.br/saldos'); await p.waitForSelector('#adb-ta-nav'); await p.waitForSelector(`${V} button[aria-label*=" coluna "]`); await p.waitForTimeout(500);
  const info = await p.evaluate(V => { const v = document.querySelector(V), m = [...v.firstElementChild.children]; return { meses: m.length, larg: m[0].getBoundingClientRect().width, scroll: v.scrollLeft, vista: v.clientWidth, cols: m[1].querySelectorAll('button[aria-label*=" coluna "]').length }; }, V); console.log('      ', J(info));
  // tooltip, com o mouse de verdade
  await rola(info.larg + 16); const b = p.locator(`${V} > * > *:nth-child(2) button[aria-label*=" coluna "]`).nth(1);
  await b.hover(); await p.waitForTimeout(100); if (!process.env.SEM) t('tooltip colapsar', await b.getAttribute('title') === 'Colapsar coluna'); if (!process.env.SEM) { const c = await p.locator('[title="Colapsar tudo"], [title="Expandir tudo"]').first().evaluate(e => getComputedStyle(e).color); t('colapsar tudo na cor da análise', c === 'rgb(108, 113, 121)', c); } await p.screenshot({ path: 'out/coluna-aberta.png' });
  if (!process.env.SEM) { const bx = await b.boundingBox(); await p.mouse.move(bx.x + 20, bx.y + 20); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(500);
    t('depois do clique: tooltip expandir', await b.getAttribute('title') === 'Expandir coluna'); t('mouse real: borda parada', Math.abs((await b.boundingBox()).x - bx.x) <= 1); await p.screenshot({ path: 'out/coluna-fechada.png' });
    for (const [n, q, re] of [['valor', 'button[aria-label^="Ver movimentações de "]', /^Ver movimentações de .+ do dia \d+ de \S+ de \d{4}$/], ['saldo', 'button[aria-label^="Ver movimentações do dia"]', /^Ver movimentações do dia \d+ de/]]) { const c = p.locator(`${V} > * > *:nth-child(2) [data-balance-month-body] > *:nth-child(20) ${q}`).first(); await c.hover(); const x = await c.getAttribute('title'); t('tooltip no ' + n, re.test(x || ''), x); }
    const dia = p.locator(`${V} > * > *:nth-child(2) button[aria-label^="Alternar check-in do dia 20 "]`); await dia.hover(); t('tooltip no dia', await dia.getAttribute('title') === 'Marcar dia como ✅');
    await dia.click(); await p.waitForTimeout(400); t('marcado, sem mexer o mouse', await dia.locator('svg').count() === 1 && await dia.getAttribute('title') === 'Remover ✅ do dia', await dia.getAttribute('title')); await dia.click(); await p.waitForTimeout(400); t('desmarcado', await dia.locator('svg').count() === 0 && await dia.getAttribute('title') === 'Marcar dia como ✅', await dia.getAttribute('title'));
    const tot = p.locator(`${V} > * > *:nth-child(2) button[aria-label^="Ver total de"]`).first(); await tot.hover(); const tt = await tot.getAttribute('title'); t('tooltip no total', /^Ver total de .+ de \d{4}$/.test(tt || ''), tt);
    await b.click(); await p.waitForTimeout(450); }
  if (!process.env.SEM) { // botão: tudo de uma vez, com o mês à esquerda parado
    const A = '#adb-columns-all', est = () => p.evaluate(([V, A]) => { const v = document.querySelector(V), L = v.getBoundingClientRect().left, m = [...v.firstElementChild.children].find(m => m.getBoundingClientRect().left >= L), b = document.querySelector(A); return { titulo: b.title, abertas: v.querySelectorAll('button[aria-label^="Encolher"]').length, fechadas: v.querySelectorAll('button[aria-label^="Expandir"]').length, mes: m.querySelector('h2').textContent, x: Math.round(m.getBoundingClientRect().left), n: document.querySelectorAll(A).length }; }, [V, A]);
    for (const [onde, x] of [['no meio', 4 * (info.larg + 16)], ['no começo', 0], ['no fim', -1]]) {
      await rola(x); const a = await est(); await p.click(A); await p.waitForTimeout(500); const c = await est(); if (x > 0) await p.screenshot({ path: 'out/colunas-todas.png' });
      t('colapsar tudo ' + onde, a.titulo === 'Colapsar tudo' && c.titulo === 'Expandir tudo' && !c.abertas && (x < 0 || c.mes === a.mes && Math.abs(c.x - a.x) <= 1) && c.n === 1, J([a, c]));
      await p.click(A); await p.waitForTimeout(500); const d = await est(); t('expandir tudo ' + onde, d.titulo === 'Colapsar tudo' && !d.fechadas && (x < 0 || d.mes === a.mes && Math.abs(d.x - a.x) <= 1), J(d)); }
    await rola(0); await clica(0, 3); await p.waitForTimeout(100); t('com uma já fechada: ainda colapsa', (await est()).titulo === 'Colapsar tudo'); await p.click(A); await p.waitForTimeout(500); t('fecha só as que faltam', (await est()).abertas === 0); await p.click(A); await p.waitForTimeout(500);
    await p.evaluate(V => { const v = document.querySelector(V); v.style.width = '700px'; }, V); await rola(4 * (info.larg + 16) + 200); await p.click(A); await p.waitForTimeout(500); t('tela estreita, mês cortado: segue visível', await p.evaluate(V => { const v = document.querySelector(V).getBoundingClientRect(), m = document.querySelector(V).firstElementChild.children[4].getBoundingClientRect(); return m.right > v.left && m.left < v.right; }, V)); await p.click(A); await p.waitForTimeout(500); await p.evaluate(V => { document.querySelector(V).style.width = ''; }, V);
  }
  await rola(5 * (info.larg + 16)); const s0 = await p.evaluate(V => document.querySelector(V).scrollLeft, V);
  ok('meio: colapsar', await clica(5, 2)); const v = await clica(5, 2); ok('meio: expandir', v); t('ida e volta: mesma posição', Math.abs(v.scroll - s0) <= 1, `${s0} ${v.scroll}`);
  ok('meio: primeira coluna', await clica(5, 0)); ok('meio: outra coluna, com uma já fechada', await clica(5, 4)); ok('reabre', await clica(5, 0)); ok('reabre a outra', await clica(5, 4));
  // nas pontas a coluna pode andar, mas nunca sobra espaço nem mês em branco, também em tela larga
  const vaos = () => p.evaluate(V => { const v = document.querySelector(V), R = v.getBoundingClientRect(), ms = [...v.firstElementChild.children], a = ms[0].getBoundingClientRect(), z = ms.at(-1).getBoundingClientRect(); return { esq: Math.max(0, Math.round(a.left - R.left - 16)), dir: Math.max(0, Math.round(R.right - z.right - 32)), brancos: ms.filter(m => { const r = m.getBoundingClientRect(); return r.right > R.left + 1 && r.left < R.right - 1 && !m.querySelector('[data-balance-month-body] button'); }).map(m => m.textContent.slice(0, 20)) }; }, V);
  const limpo = async n => { await p.waitForTimeout(100); const x = await vaos(); t(n, !x.esq && !x.dir && !x.brancos.length, J(x)); };
  for (const w of [1400, 2000, 2560]) { await p.setViewportSize({ width: w, height: 1000 }); await p.waitForTimeout(300);
    for (const [n, x, m] of [['começo', 0, 1], ['meio', 3000, 4], ['fim', -1, info.meses - 1]]) { await rola(x);
      for (let c = 0; c < 5; c++) await clica(m, c); await limpo(`${w} ${n}: uma a uma, colapsadas`); for (let c = 0; c < 5; c++) await clica(m, c); await limpo(`${w} ${n}: uma a uma, expandidas`);
      if (process.env.SEM) continue; await p.click('#adb-columns-all'); await p.waitForTimeout(450); await limpo(`${w} ${n}: colapsar tudo`); if (w === 2000 && !x) await p.screenshot({ path: 'out/colunas-larga.png' }); await p.click('#adb-columns-all'); await p.waitForTimeout(450); await limpo(`${w} ${n}: expandir tudo`); } }
} catch (e) { t('roteiro', false, e.message.slice(0, 500)); await p.screenshot({ path: 'out/coluna-erro.png' }); }
t('sem erros', !errs.length, errs[0]); await B.close(); L.done();
