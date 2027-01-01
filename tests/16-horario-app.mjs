// A opção "saídas do dia" com o horário, no código real do app. A cópia testada já vem com a permissão concedida
import { comNotificacoes } from './copia.mjs'; process.env.REPO = comNotificacoes(); const { app } = await import('./lib-app.mjs'), { t, done } = await import('./lib.mjs');
const B = await app(); const sw = B.ctx.serviceWorkers()[0] || await B.ctx.waitForEvent('serviceworker');
await sw.evaluate(() => chrome.storage.sync.set({ adbNews: { id: 'analise', no: 0, day: '', done: true }, adbNewsCenarios: { id: 'cenarios', no: 0, day: '', done: true } }));
const p = await B.ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('https://web.appdobreno.com.br/menu/configuracoes'); const sec = '#adb-notify';
await p.waitForSelector(sec); t('desligado: sem horário', !(await p.isVisible(`${sec} input`)));
await p.click(`${sec} [role=switch]`); await p.waitForSelector(`${sec} input`, { state: 'visible' });
const g = await p.evaluate(s => { const q = x => document.querySelector(s + ' ' + x).getBoundingClientRect(), a = q('[role=switch]'), b = q('[data-when]'), c = q('[data-field]'), k = q('[data-track]'); return { abaixo: b.top >= a.bottom - 1, largura: Math.abs(document.querySelector(s + ' [role=switch] > span').getBoundingClientRect().left - b.left) < 1, direita: Math.abs(c.right - k.right) < 1 }; }, sec);
t('horário abaixo da opção, alinhado ao nome e à direita', g.abaixo && g.largura && g.direita, JSON.stringify(g));
await p.click(`${sec} input`); await p.keyboard.type('0937'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
t('alarme no horário', await sw.evaluate(async () => new Date((await chrome.alarms.get('adb-due')).scheduledTime).toTimeString().slice(0, 5)) === '09:37');
const di = `${sec} [data-kind=daily]`; t('diário: desligado, sem horário', await p.getAttribute(`${di} [role=switch]`, 'aria-checked') === 'false' && !(await p.isVisible(`${di} input`)));
await p.click(`${di} [role=switch]`); await p.waitForSelector(`${di} input`, { state: 'visible' }); t('diário: sugere 19:00', await p.inputValue(`${di} input`) === '19:00'); await p.click(`${di} input`); await p.keyboard.type('2110'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
t('cada um com o seu alarme', JSON.stringify(await sw.evaluate(async () => (await chrome.alarms.getAll()).map(a => a.name + ' ' + new Date(a.scheduledTime).toTimeString().slice(0, 5)).sort())) === '["adb-daily 21:10","adb-due 09:37"]');
for (const nome of ['escuro', 'claro']) { await p.locator('[role=radiogroup][aria-label="aparência"] [role=radio]', { hasText: nome }).first().click().catch(() => {}); await p.waitForTimeout(500); await p.locator(sec).scrollIntoViewIfNeeded(); await p.screenshot({ path: `out/horario-app-${nome}.png` }); }
await p.reload(); await p.waitForFunction(s => document.querySelector(s + ' input')?.value === '09:37', sec); t('continua depois de recarregar', await p.inputValue(`${di} input`) === '21:10'); await p.click(`${sec} [data-kind=due] [role=switch]`); await p.waitForTimeout(300); t('desligar as saídas não desliga o diário', await p.getAttribute(`${di} [role=switch]`, 'aria-checked') === 'true' && await p.isVisible(`${sec} [data-test]`));
t('sem erros', !errs.length, errs[0]); await B.close(); done();
