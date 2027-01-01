// node loja-imagens.mjs [1 2 tile marquee]: desenha store-assets/out a partir de store-assets/screens.html, no Chromium dos testes
import { execFileSync } from 'child_process'; import path from 'path'; import { pathToFileURL } from 'url'; import { chromium } from 'playwright'; import { REPO } from './lib.mjs';
const SA = path.join(REPO, 'store-assets'), TODAS = { ...Object.fromEntries([1, 2, 3, 4, 5].map(n => [n, [1280, 800, `screenshot-${n}.png`]])), tile: [440, 280, 'promo-small-440x280.png'], marquee: [1400, 560, 'promo-marquee-1400x560.jpg'] };
execFileSync('python3', ['-I', path.join(SA, 'demo.py')]); // a análise nas imagens é a página de verdade, com a conta fictícia
const so = process.argv.slice(2), b = await chromium.launch();
await Promise.all(Object.entries(TODAS).filter(([k]) => !so.length || so.includes(k)).map(async ([k, [width, height, nome]]) => {
  const p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', e => console.log('ERRO', k, e.message));
  await p.goto(pathToFileURL(path.join(SA, 'screens.html')).href + '#' + k); await p.evaluate(() => document.fonts.ready);
  for (const f of p.frames().slice(1)) if (await (await f.frameElement()).isVisible()) await f.waitForSelector('body[data-demo=ready]'); await p.waitForTimeout(600);
  await p.screenshot({ path: path.join(SA, 'out', nome), ...(nome.endsWith('jpg') && { type: 'jpeg', quality: 92 }) }); await p.close(); // as lojas não aceitam transparência: o fundo é sempre cheio
}));
await b.close();
