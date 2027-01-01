// O app de verdade (código público, baixado por baixa-app.mjs em tests/app) com API simulada. Nada sai do computador
import fs from 'fs'; import path from 'path'; import * as L from './lib.mjs'; import { TESTS, relogio } from './copia.mjs';
const DIR = process.env.APP_DIR || path.join(TESTS, 'app'); if (!fs.existsSync(DIR + '/i.html')) { console.error('Falta a cópia do app. Rode: npm run app'); process.exit(1); }
// os avisos de novidade já respondidos, para nenhum cobrir a tela
export const AVISOS = Object.fromEntries([['adbNews', 'analise'], ['adbNewsHorizonte', 'horizonte'], ['adbNewsCenarios', 'cenarios']].map(([k, id]) => [k, { id, no: 0, day: '', done: true }]));
export const semAvisos = async B => (B.ctx.serviceWorkers()[0] || await B.ctx.waitForEvent('serviceworker')).evaluate(o => chrome.storage.sync.set(o), AVISOS);
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const BASE = { 'GET /v1/app/perfil': { id: 'u1', email: 'a@b.c', nome: 'Ana', sobrenome: '', statusAssinatura: 'ativa', tipoPrazo: null, validoAte: '2099-01-01' }, 'GET /v1/app/perfil/beta': { permitido: true, liberado: true, allowed: true, beta: true }, 'GET /v1/app/conta': { id: 'c1', previsaoDiario: 50, previsaoDivisor: 30 } };
// now: o dia em que o teste acontece, sempre o mesmo. Vale para o app, para a extensão e para o próprio teste.
// Sem isso, um teste com datas escritas quebra sozinho quando o mês ou o ano vira
export async function app(api = {}, dyn = () => null, { now = '2026-12-28T15:00:00' } = {}) {
  const B = await L.launch({ now }), log = B.log = []; await B.ctx.unroute(/^https?:/);
  const jwt = `${b64({ alg: 'HS256' })}.${b64({ sub: 'u1', exp: 4102444800, email: 'a@b.c' })}.x`, user = { id: 'u1', email: 'a@b.c', nome: 'Ana', name: 'Ana' };
  if (now) { await B.ctx.addInitScript(relogio(now)); (0, eval)(relogio(now)); }
  await B.ctx.addInitScript(([jwt, user]) => { if (!localStorage.getItem('brenoschool-auth')) localStorage.setItem('brenoschool-auth', JSON.stringify({ state: { session: { accessToken: jwt, access_token: jwt, refreshToken: 'r', refresh_token: 'r', expiresAt: 4102444800, expires_at: 4102444800, user }, user, isAuthenticated: true }, version: 0 })); }, [jwt, user]);
  await B.ctx.route(/^https?:/, r => { const q = r.request(), u = new URL(q.url()), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (u.host === 'web.appdobreno.com.br') { const f = path.join(DIR, path.basename(u.pathname)); if (/\.\w+$/.test(u.pathname)) return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); return r.fulfill({ contentType: 'text/html', body: fs.readFileSync(DIR + '/i.html', 'utf8').replace(/<script[^>]*googletag[\s\S]*?<\/script>/g, '') }); }
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h });
    if (/\/auth\/v1\/user/.test(u.pathname)) return r.fulfill({ headers: h, json: { ...user, role: 'authenticated', aud: 'authenticated', email_confirmed_at: '2026-01-01T00:00:00Z', user_metadata: {}, app_metadata: {} } });
    if (u.host !== 'api.appdobreno.com.br') return log.push({ m: 'FORA', p: u.host + u.pathname }), r.abort();
    log.push({ m: q.method(), p: u.pathname, body: q.postData() }); const k = `${q.method()} ${u.pathname}`; return r.fulfill({ status: 200, headers: h, json: (q.method() === 'GET' && dyn(u)) || ({ ...BASE, ...api }[k] ?? { itens: [] }) }); });
  return B;
}
