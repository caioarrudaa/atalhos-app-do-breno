// Esc na análise: nunca sai da página, só fecha o que está aberto nela. No código real do app (precisa de `npm run app`)
import * as L from './lib.mjs'; import { B, nova } from './loja.mjs'; const { t } = L;
try {
  const p = await nova(); await p.waitForSelector('#adb-news'); await p.keyboard.press('Escape'); await p.click('#adb-ta-nav');
  const f = await (await p.waitForSelector('#adb-ta-overlay iframe')).contentFrame(); await f.waitForFunction(() => document.querySelector('#ld').hidden && document.querySelector('#oCards > *'));
  const na = async () => { await p.waitForTimeout(250); return !!await p.$('#adb-ta-overlay'); }, url = p.url(), esc = async () => { await p.keyboard.press('Escape'); };
  const focoApp = () => p.evaluate(() => { document.activeElement?.blur?.(); window.focus(); document.querySelector('#adb-ta-nav').focus(); });
  await esc(); t('logo depois do clique no menu', await na()); await focoApp(); await esc(); await esc(); t('foco no menu do app, duas vezes', await na());
  await f.click('#oCards'); await esc(); t('foco dentro da análise', await na());
  await f.click('#oPill'); await esc(); t('menu de período: fecha só o menu', await na() && !await f.$('#oMenu.show'));
  const janela = () => f.evaluate(() => { document.querySelector('#semOv').classList.add('show'); }), aberta = () => f.$('#semOv.show');
  await janela(); await f.focus('#semX'); await esc(); t('janela, foco dentro: fecha só a janela', await na() && !await aberta());
  await janela(); await p.waitForSelector('#adb-ta-shade').catch(() => {}); await focoApp(); await esc(); t('janela, foco no app: fecha só a janela', await na() && !await aberta());
  await f.click('#oTags [data-open]'); await f.waitForSelector('#main #cards > *'); await focoApp(); await esc(); t('página de uma tag, foco no app', await na() && await f.evaluate(() => document.documentElement.dataset.view) !== 'geral');
  await f.click('#cards'); await esc(); t('página de uma tag, foco dentro', await na() && await f.evaluate(() => document.documentElement.dataset.view) !== 'geral'); t('o app não mudou de página', p.url() === url, p.url());
  await p.click('aside:not([role=dialog]) button[aria-label="saldos"]'); t('o menu do app continua saindo da análise', !await na());
  await p.click('button[aria-label="Ver total de cartão de dezembro de 2026"]'); await p.waitForSelector('#adb-panel-search'); await p.waitForTimeout(500); await esc(); await p.waitForTimeout(700); t('Esc continua fechando o painel do app', !await p.$('#adb-panel-search'));
} catch (e) { t('percurso', false, e.message.split('\n').slice(0, 4).join(' ')); }
L.done(); await B.close();
