// Harness: carrega a extensão real num Chromium isolado, com o app e a API fictícios.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { chromium } from 'playwright'; import { TESTS, repo, copia, relogio } from './copia.mjs';
export const REPO = repo(); process.chdir(TESTS); fs.mkdirSync('out', { recursive: true });
export const p2 = n => String(n).padStart(2, '0');
export const day = (y, m, d) => `${y}-${p2(m)}-${p2(Math.min(d, new Date(y, m, 0).getDate()))}`;
let seed = 7; export const reseed = n => { seed = n; }; export const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
export const pick = a => a[Math.floor(rnd() * a.length)];
export const cents = (lo, hi) => Math.round((lo + rnd() * (hi - lo)) * 100) / 100;
export const tag = (id, nome, cor = 1, off = {}) => ({ id, nome, cor, contaSaldoDia: true, contaPerformance: true, contaEconomizado: true, contaCustoVida: true, contaDiarioMedio: true, ...off });
let mid = 0; export const mv = (data, tipo, valor, tags = [], descricao = 'x') => ({ id: 'm' + mid++, data, tipo, valor, descricao, tags: tags.map(id => ({ id, cor: 1, nome: id })) });
export function monthly(y0, m0, y1, m1, f) { const r = []; for (let a = y0 * 12 + m0 - 1; a <= y1 * 12 + m1 - 1; a++) r.push(...f(Math.floor(a / 12), a % 12 + 1)); return r; }
const APP = `<!doctype html><body style="background:rgb(29,31,35);margin:0"><aside style="position:fixed;left:0;top:0;bottom:0;width:80px"><nav><button class="a" aria-label="saldos"><span></span><span>saldos</span></button><button class="b" aria-label="totais"><span></span><span>totais</span></button><button class="b" aria-label="tags"><span></span><span>tags</span></button></nav></aside></body>`;
const jwt = sub => 'x.' + Buffer.from(JSON.stringify({ sub })).toString('base64url') + '.y';
// now: relógio fictício (iso local), aplicado ao content script e à página
export async function launch({ tz = 'America/Sao_Paulo', now = null, viewport = { width: 1400, height: 900 }, locale = 'pt-BR', reduced = true } = {}) {
  const ext = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-ext-')); copia(ext, REPO);
  if (now) {
    fs.writeFileSync(ext + '/tag-analysis/clock.js', relogio(now));
    const mf = JSON.parse(fs.readFileSync(ext + '/manifest.json')); mf.content_scripts[1].js.unshift('tag-analysis/clock.js'); fs.writeFileSync(ext + '/manifest.json', JSON.stringify(mf));
    const h = ext + '/tag-analysis/page.html'; fs.writeFileSync(h, fs.readFileSync(h, 'utf8').replace('<script src="shared.js">', '<script src="clock.js"></script><script src="shared.js">'));
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-prof-'));
  const ctx = await chromium.launchPersistentContext(dir, { channel: 'chromium', headless: true, viewport, timezoneId: tz, locale, acceptDownloads: true, reducedMotion: reduced ? 'reduce' : 'no-preference', args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`] });
  const S = { acc: null, hook: null, calls: [], errs: [], tz };
  await ctx.route(/^https?:/, async r => {
    const u = new URL(r.request().url()), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (u.host === 'web.appdobreno.com.br') return r.fulfill({ contentType: 'text/html', body: APP });
    if (u.host !== 'api.appdobreno.com.br') { S.errs.push('PEDIDO EXTERNO ' + u.host); return r.abort(); }
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h });
    const kind = u.pathname.split('/').pop(), q = u.searchParams, n = S.calls.push({ kind, off: +q.get('offset'), t: Date.now(), auth: r.request().headers().authorization, url: u.pathname + u.search });
    const ok = (json, status = 200) => r.fulfill({ status, headers: h, json }).catch(() => {});
    if (S.hook) { const x = await S.hook({ kind, off: +q.get('offset'), n, r, h, ok, q }); if (x === 'done') return; }
    const a = S.acc;
    if (kind === 'tags') return ok({ itens: a.tags });
    if (kind === 'conta') return ok({ id: a.id, previsaoDiario: a.prev, previsaoDivisor: 30 });
    const o = +q.get('offset'), all = a.sorted ||= a.movs.filter(m => String(m.data) >= q.get('dataInicio') && String(m.data) <= q.get('dataFim') + 'T99');
    return ok({ itens: all.slice(o, o + +q.get('limit')) });
  });
  const login = (page, sub) => page.evaluate(t => localStorage.setItem('brenoschool-auth', JSON.stringify({ state: { session: { accessToken: t } } })), jwt(sub));
  async function open(acc, { hook = null, wait = true, timeout = 15000 } = {}) {
    acc.id ||= 'acc-' + Math.random().toString(36).slice(2); S.acc = acc; S.hook = hook; S.calls.length = 0;
    const page = await ctx.newPage(); page.on('pageerror', e => S.errs.push(e.message)); page.on('console', m => m.type() === 'error' && !/status of|ERR_|Failed to load/.test(m.text()) && S.errs.push('console: ' + m.text()));
    await page.goto('https://web.appdobreno.com.br/'); await login(page, acc.id);
    page.t0 = Date.now(); await page.click('#adb-ta-nav');
    const f = await (await page.waitForSelector('#adb-ta-overlay iframe')).contentFrame();
    if (wait) await ready(f, timeout);
    return { page, f, ms: Date.now() - page.t0 };
  }
  return { ctx, S, open, login, async close() { await ctx.close(); fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(ext, { recursive: true, force: true }); } };
}
export const ready = (f, timeout = 15000) => f.waitForFunction(() => document.querySelector('#ld')?.hidden && document.querySelector('#oCards')?.children.length, null, { timeout });
export const loader = f => f.evaluate(() => { const $ = i => document.getElementById(i); return { hidden: $('ld').hidden, cls: $('ld').className, msg: $('ldMsg').textContent, sub: $('ldSub').textContent, n: $('ldN').textContent, retry: !$('ldRetry').hidden }; });
export const gran = async (f, g) => { await f.click('#oPill'); await f.click(`#oMenu [data-g="${g}"]`); };
export const custom = async (f, a, b) => { await f.click('#oPill'); if (!await f.isVisible('#oMenu .rangebox')) await f.click('#oMenu [data-rangeopen]'); await f.fill('#oMenu .rtxt[data-n="0"]', a); await f.fill('#oMenu .rtxt[data-n="1"]', b); await f.click('#oMenu [data-rangeapply]'); };
export const cards = f => f.$$eval('#oCards .ocard', c => c.map(x => { const y = x.cloneNode(true); y.querySelectorAll('.infotip').forEach(n => n.remove()); return { big: y.querySelector('.big').textContent.replace(/\s/g, ' '), all: y.textContent.replace(/\s+/g, ' ') }; }));
export const bad = f => f.evaluate(() => { const h = document.body.innerHTML.match(/.{0,50}(NaN|undefined|Infinity|\[object).{0,30}/g) || []; return h.slice(0, 5); });
export const num = s => { const m = String(s).replace(/\s/g, '').replace('−', '-').match(/-?(?:R\$|€|\$|£)?-?[\d.]+(?:,\d+)?/); return m ? +m[0].replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.') : null; };
let pass = 0, fail = []; export const t = (name, ok, extra = '') => { ok ? pass++ : fail.push(name); console.log(`${ok ? '  ok  ' : ' FALHA'} ${name}${extra !== '' ? '  → ' + extra : ''}`); return ok; };
export const done = () => { console.log(`\n${pass} ok, ${fail.length} falhas`); fail.forEach(x => console.log('  - ' + x)); if (fail.length || !pass) process.exitCode = 1; }; // nada rodou também é falha
