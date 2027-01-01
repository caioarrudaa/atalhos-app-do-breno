// node loja-capturas.mjs (precisa de `npm run app`): grava em store-assets/src as capturas do app usadas em store-assets/screens.html
const { B, nova, SA, D, FONTE } = await import('./loja.mjs'); const to = n => ({ path: SA + 'src/' + n + '.png' });
const p0 = await nova(); await p0.waitForSelector('#adb-news'); await p0.keyboard.press('Escape'); await p0.click('#adb-ta-nav'); const url = (await (await p0.waitForSelector('#adb-ta-overlay iframe')).getAttribute('src')).replace(/page\.html.*/, 'print.html'); await p0.close();
const tg = i => { const t = D.tags.find(x => x.id === i); return { id: t.id, name: t.nome }; };
const set = async o => { const y = await B.ctx.newPage(); await y.goto(url); await y.evaluate(o => chrome.storage.sync.set(o), o); await y.close(); };
await set({ adbBundles: [['merc', 'cartao'], ['rest', 'cartao'], ['casa', 'conta'], ['tran', 'cartao'], ['laz', 'cartao']].map(b => b.map(i => tg({ cartao: 'nu', conta: 'itau' }[i] || i))) });
const painel = p => p.locator('#adb-panel-search').locator('xpath=ancestor::*[@role="dialog"][1]');
const passo = async (n, f, w, h) => { const p = await nova(w, h); try { await f(p); } catch (e) { console.log(n, e.message.split('\n').slice(0, 3).join(' ')); await p.screenshot({ path: 'out/loja-' + n + '.png' }); } await p.close(); };
const total = async (p, t = 'cartão') => { await p.click(`button[aria-label="Ver total de ${t} de dezembro de 2026"]`); await p.waitForSelector('#adb-panel-search'); await p.waitForTimeout(700); };
const form = async (p, tipo) => { await p.click('aside button:has-text("adicionar")'); await p.click(`[aria-label="Adicionar ${tipo}"]`); await p.waitForSelector('#balance-movement-amount'); await p.waitForTimeout(400); return p.locator('form[role=dialog]'); };
const fora = p => p.mouse.move(2, 2); // nenhuma linha realçada pelo mouse
await Promise.all([
  passo('busca-resultados', async p => { await total(p); await p.fill('#adb-panel-search', 'restaurante'); await fora(p); await p.waitForTimeout(500); await painel(p).screenshot(to('busca-resultados')); }, 1280, 860),
  passo('busca-sem-resultado', async p => { await total(p); await p.fill('#adb-panel-search', 'farmácia'); await fora(p); await p.waitForTimeout(500); await painel(p).screenshot(to('busca-sem-resultado')); }, 1280, 572),
  passo('combos', async p => { await form(p, 'gastos com cartão'); await p.click('form[role=dialog] button:has-text("tags")'); await p.waitForSelector('#adb-tag-bundles'); await fora(p); await p.waitForTimeout(500); await p.locator('#balance-movement-tags-select').screenshot(to('combos')); }, 1280, 860),
  passo('keep-preenchido', async p => { const f = await form(p, 'gastos com cartão'); await p.fill('#balance-movement-amount', '186,40'); await p.fill('#balance-movement-description', 'Supermercado'); await p.click('form[role=dialog] button:has-text("tags")'); await p.waitForSelector('#adb-tag-bundles');
    const tags = p.locator('#balance-movement-tags-select'); for (const n of ['mercado', 'cartão']) await tags.locator(`text=${n}`).last().click(); await tags.locator('button:has-text("salvar")').click(); await p.waitForTimeout(300);
    await p.check('#adb-keep-description-tags input').catch(() => p.click('#adb-keep-description-tags')); await fora(p); await p.waitForTimeout(300); await f.screenshot(to('keep-preenchido')); }, 1280, 860),
  passo('analise-app', async p => { await p.click('#adb-ta-nav'); const f = await (await p.waitForSelector('#adb-ta-overlay iframe')).contentFrame(); await f.waitForSelector('#oCards > *'); await f.waitForFunction(() => document.querySelector('#ld').hidden); await f.click('#oPill'); await f.click('#oMenu [data-g=y]'); await fora(p); await p.waitForTimeout(500); await p.screenshot(to('analise-app')); }, 1280, 860),
]);
await passo('painel-largo', async p => { await p.evaluate(() => localStorage.setItem('adbPanelWidth', '720')); await p.reload(); await p.waitForSelector('#adb-ta-nav'); await p.addStyleTag({ content: FONTE }); await total(p); await p.fill('#adb-panel-search', 'restaurante'); await fora(p); await p.waitForTimeout(400); await p.screenshot(to('painel-largo')); await p.evaluate(() => localStorage.removeItem('adbPanelWidth')); }, 1500, 1060);
await B.close();
