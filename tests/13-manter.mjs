// "salvar e adicionar outro": a data vai sempre; descrição e tags só com a opção marcada. Código real do app, precisa de `npm run app`
import * as L from './lib.mjs'; import { app } from './lib-app.mjs'; const { t } = L;
const tags = [L.tag('t1', 'Mercado'), L.tag('t2', 'Lazer', 2)];
const B = await app({ 'GET /v1/app/tags': { itens: tags }, 'POST /v1/app/movimentacoes': { id: 'm1', itens: [] } }), errs = [];
const M = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const alvo = new Date(); alvo.setDate(1); alvo.setMonth(alvo.getMonth() - 2); alvo.setDate(14); // outro mês
const br = `${L.p2(alvo.getDate())}/${L.p2(alvo.getMonth() + 1)}/${String(alvo.getFullYear()).slice(2)}`;
const p = await B.ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(8000);
const F = 'form[role=dialog]', D = '#balance-movement-description', KEEP = '#adb-keep-description-tags input', DB = 'button[aria-controls="balance-movement-date-select"]';
const st = () => p.evaluate(([D, DB]) => ({ data: document.querySelector(DB)?.textContent.match(/\d\d\/\d\d\/\d\d/)?.[0], desc: document.querySelector(D)?.value, tags: document.querySelector('button[aria-controls="balance-movement-tags-select"]')?.textContent.replace(/^\s*tags/, ''), valor: document.querySelector('#balance-movement-amount')?.value, foco: document.activeElement?.id, seletor: !!document.querySelector('button[aria-label="Fechar seletor"]') }), [D, DB]);
const outro = async v => { const n = B.log.filter(x => x.m === 'POST').length; await p.fill('#balance-movement-amount', v); await p.click('#adb-save-and-add-another'); await p.waitForTimeout(3000); return { posts: B.log.filter(x => x.m === 'POST').length - n, ...await st() }; };
const J = JSON.stringify;
try {
  await p.goto('https://web.appdobreno.com.br/saldos'); await p.waitForSelector('#adb-ta-nav'); await p.waitForSelector('#adb-news'); await p.keyboard.press('Escape');
  await p.click('aside button[aria-label="adicionar"], aside button:has-text("adicionar")'); await p.click('[aria-label="Adicionar saída"]'); await p.waitForSelector(KEEP);
  t('texto da opção', (await p.textContent('#adb-keep-description-tags')) === 'manter descrição e tags ao salvar e adicionar outro'); t('começa desmarcada', !await p.isChecked(KEEP));
  await p.fill(D, 'Feira');
  await p.click('button[aria-controls="balance-movement-tags-select"]'); await p.click('button[aria-label="Selecionar tag Mercado"]'); await p.click('[aria-label="Selecionar tags"] button:text-is("salvar")'); await p.waitForTimeout(300);
  await p.click(DB); for (let i = 0; i < 2; i++) { await p.click('button[aria-label="Ir para o mês anterior"]'); await p.waitForTimeout(80); }
  await p.click(`button[aria-label*=", 14 de ${M[alvo.getMonth()]} de ${alvo.getFullYear()}"]`); await p.waitForTimeout(150);
  await p.evaluate(() => { const c = document.querySelector('#balance-movement-date-select[role=dialog], [role=dialog][aria-label="Selecionar data"]'); if (c) ([...c.querySelectorAll('button')].find(b => /^(salvar|ok|confirmar)$/i.test(b.textContent.trim())) || document.querySelector('button[aria-label="Fechar seletor"]')).click(); }); await p.waitForTimeout(300);
  const a = await st(); t('preparo: data, descrição e tag', a.data === br && a.desc === 'Feira' && /Mercado/.test(a.tags), J(a));
  let s = await outro('10,00'); t('desmarcada: salva e mantém só a data', s.posts === 1 && s.data === br && s.desc === '' && !/Mercado/.test(s.tags), J(s));
  t('cursor no valor, calendário fechado', s.foco === 'balance-movement-amount' && !s.seletor, J(s));
  s = await outro('11,00'); t('segunda seguida: mesma data', s.posts === 1 && s.data === br && s.desc === '', J(s));
  await p.fill(D, 'Feira'); await p.click('button[aria-controls="balance-movement-tags-select"]'); await p.click('button[aria-label="Selecionar tag Mercado"]'); await p.click('[aria-label="Selecionar tags"] button:text-is("salvar")'); await p.waitForTimeout(300); await p.check(KEEP);
  s = await outro('12,00'); t('marcada: data, descrição e tags', s.posts === 1 && s.data === br && s.desc === 'Feira' && /Mercado/.test(s.tags) && await p.isChecked(KEEP), J(s));
  await p.screenshot({ path: 'out/manter.png' });
  await p.uncheck(KEEP); s = await outro('13,00'); t('desmarcar: volta a manter só a data', s.posts === 1 && s.data === br && s.desc === '' && !/Mercado/.test(s.tags), J(s));
  t('datas enviadas ao app', B.log.filter(x => x.m === 'POST').every(x => x.body.includes(`${alvo.getFullYear()}-${L.p2(alvo.getMonth() + 1)}-14`)), J(B.log.filter(x => x.m === 'POST').map(x => x.body)));
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.click('aside button[aria-label="adicionar"], aside button:has-text("adicionar")'); await p.click('[aria-label="Adicionar saída"]'); await p.waitForSelector(KEEP); await p.waitForTimeout(500);
  s = await st(); t('fechar e abrir de novo: data normal do app', s.data !== br, J(s));
} catch (e) { t('roteiro', false, e.message.slice(0, 500)); await p.screenshot({ path: 'out/manter-erro.png' }); }
t('sem erros', !errs.length, errs[0]); await B.close(); L.done();
