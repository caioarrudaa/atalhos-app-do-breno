// Digitar o número de parcelas, no código real do app. Precisa de `npm run app`
import * as L from './lib.mjs'; import { app } from './lib-app.mjs'; const { t } = L, I = '#adb-installments', MAIS = 'button[aria-label^="Aumentar número"]', MENOS = 'button[aria-label^="Diminuir número"]';
const B = await app({ 'POST /v1/app/movimentacoes': { id: 'm1', itens: [] } }), errs = [];
const abre = async (menu = 'Adicionar saída', rep = 'parcelado', prep) => { const p = await B.ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); if (prep) await prep(p); await p.goto('https://web.appdobreno.com.br/saldos');
  await p.waitForSelector('#adb-ta-nav'); if (!abre.visto) { await p.waitForSelector('#adb-news'); await p.keyboard.press('Escape'); abre.visto = 1; }
  await p.click('aside button[aria-label="adicionar"], aside button:has-text("adicionar")'); await p.click(`[aria-label="${menu}"]`); await p.waitForSelector('#balance-movement-amount'); await p.fill('#balance-movement-amount', '1200,00');
  await p.click('button[aria-controls="balance-movement-repeat-select"]'); await p.click(`#balance-movement-repeat-select [role=option]:has-text("${rep}")`);
  if (rep !== 'parcelado') { await p.click('button[aria-controls="balance-movement-repeat-end-select"]'); await p.click('#balance-movement-repeat-end-select [role=option]:has-text("número de repetições")'); }
  await p.waitForSelector(I); return p; };
const st = p => p.evaluate(I => { const i = document.querySelector(I); return i.value + ' ' + i.nextElementSibling.textContent.replace(/\s/g, ' '); }, I);
const eq = async (p, nome, want) => { await p.waitForTimeout(60); const s = await st(p); t(nome, s === want, s); };
const digita = async (p, v) => { await p.click(I); await p.keyboard.type(v); };
const enviado = () => JSON.parse(B.log.filter(x => x.m === 'POST' && x.p.endsWith('/movimentacoes')).pop()?.body || '{}');
try {
  const p = await abre(); await eq(p, 'começa em 2', '2 de R$ 600,00'); await p.screenshot({ path: 'out/parcelas-antes.png' });
  await digita(p, '12'); await eq(p, 'digitar 12 divide por 12', '12 de R$ 100,00'); await p.screenshot({ path: 'out/parcelas.png' });
  await p.click(MAIS); await eq(p, '+ continua do digitado', '13 de R$ 92,31'); await p.click(MENOS); await p.click(MENOS); await eq(p, '- também', '11 de R$ 109,09');
  await digita(p, '99'); await eq(p, '99', '99 de R$ 12,12'); t('+ desativado em 99', await p.isDisabled(MAIS));
  await p.keyboard.press('End'); await p.keyboard.type('9'); await eq(p, 'terceiro dígito não entra', '99 de R$ 12,12');
  await digita(p, '2'); await eq(p, 'de 99 direto para 2', '2 de R$ 600,00'); t('- desativado em 2', await p.isDisabled(MENOS));
  await digita(p, '1'); await p.keyboard.press('Tab'); await eq(p, '1 vira 2 ao sair', '2 de R$ 600,00'); await digita(p, '0'); await p.keyboard.press('Tab'); await eq(p, '0 vira 2 ao sair', '2 de R$ 600,00');
  await digita(p, '24'); await p.click(I); await p.keyboard.press('Backspace'); await p.keyboard.press('Tab'); await eq(p, 'vazio volta ao último', '24 de R$ 50,00');
  await digita(p, 'a-b3,c'); await eq(p, 'letras e sinais ignorados', '3 de R$ 400,00');
  await p.evaluate(() => navigator.clipboard?.writeText).catch(() => {}); await p.click(I); await p.$eval(I, i => { i.select(); document.execCommand('insertText', false, ''); i.value = '120'; i.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' })); }); await eq(p, 'colar 120 vira 99', '99 de R$ 12,12');
  await digita(p, '6'); await p.keyboard.press('ArrowUp'); await eq(p, 'seta para cima', '7 de R$ 171,43'); await p.keyboard.press('ArrowDown'); await eq(p, 'seta para baixo', '6 de R$ 200,00');
  const n = B.log.length; await digita(p, '10'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); t('Enter confirma e não salva', !B.log.slice(n).some(x => x.m === 'POST') && !!await p.$(I));
  await p.fill('#balance-movement-amount', '500,00'); await eq(p, 'mudar o valor mantém as parcelas', '10 de R$ 50,00');
  await digita(p, '36'); await p.click('form[role=dialog] button[type=submit]'); await p.waitForTimeout(500); t('salva com 36', JSON.stringify(enviado()).includes('36'), JSON.stringify(enviado())); await p.close();
  const q = await abre('Adicionar gastos com cartão').catch(() => null); if (q) { await digita(q, '18'); await eq(q, 'cartão: 18', '18 de R$ 66,67'); await q.close(); } else t('cartão', false, 'não abriu');
  const m = await abre('Adicionar saída', 'mensalmente'); await digita(m, '15'); await eq(m, 'mensal com número de vezes: 15', '15 de R$ 1.200,00');
  await m.click('button[aria-controls="balance-movement-repeat-select"]'); await m.click('#balance-movement-repeat-select [role=option]:has-text("não repete")'); await m.waitForTimeout(100); t('não repete: campo some', !await m.$(I));
  await m.click('button[aria-controls="balance-movement-repeat-select"]'); await m.click('#balance-movement-repeat-select [role=option]:has-text("parcelado")'); await eq(m, 'volta para parcelado', '2 de R$ 600,00');
  await digita(m, '8'); await m.keyboard.press('Meta+Enter'); await m.waitForTimeout(2500); t('Cmd+Enter salva com 8', JSON.stringify(enviado()).includes(':8'), JSON.stringify(enviado())); await m.close();
  const x = await abre(); await x.click('[aria-label="Fechar"], form[role=dialog] button:has-text("cancelar")'); await x.click('#adb-ta-nav'); const url = (await (await x.waitForSelector('#adb-ta-overlay iframe')).getAttribute('src')).replace(/page\.html.*/, 'print.html'); await x.close();
  const y = await B.ctx.newPage(); await y.goto(url); await y.evaluate(k => chrome.storage.sync.set({ [k]: 'EUR' }), 'adbCurrency'); await y.close();
  const z = await abre(); await eq(z, 'em euro: começa em 2', '2 de € 600,00'); await digita(z, '12'); await eq(z, 'em euro: digitar 12', '12 de € 100,00'); await z.click(MAIS); await eq(z, 'em euro: +', '13 de € 92,31'); await z.close();
} catch (e) { t('percurso', false, e.message.split('\n').slice(0, 4).join(' ')); }
t('sem erros de JavaScript', !errs.length, errs[0]); L.done(); await B.close();
