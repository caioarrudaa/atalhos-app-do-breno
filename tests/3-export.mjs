import * as L from './lib.mjs'; import * as C from './contas.mjs'; import fs from 'fs'; import { execFileSync } from 'child_process'; const { t } = L;
const B = await L.launch({ now: '2026-12-26T14:00:00-03:00' }); const near = (a, b) => Math.abs((+a || 0) - (+b || 0)) < .006;
async function exp(page, f, id, k, name) { const [d] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), (async () => { await f.click('#' + id); await f.click(`#${id}Menu [data-exp="${k}"]`); })()]); const p = `out/${name}.${k}`; await d.saveAs(p); return { p, nome: d.suggestedFilename() }; }
// lê o xlsx com um leitor XML de verdade (python) e recalcula cada fórmula do zero
fs.writeFileSync('out/readx.py', `import sys,zipfile,json,re
import xml.etree.ElementTree as E
z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None
n='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'; names=[s.get('name') for s in E.fromstring(z.read('xl/workbook.xml')).iter(n+'sheet')]; out={}
for x in z.namelist(): E.fromstring(z.read(x))
for i,nm in enumerate(names):
  d={}
  for c in E.fromstring(z.read(f'xl/worksheets/sheet{i+1}.xml')).iter(n+'c'):
    f=c.find(n+'f'); v=c.find(n+'v'); t=c.get('t'); val=''.join(x.text or '' for x in c.iter(n+'t')) if t=='inlineStr' else (float(v.text) if v is not None and v.text else '')
    d[c.get('r')]={'v':val,'f':f.text if f is not None else None}
  out[nm]=d
print(json.dumps(out))`);
function recalc(p) { const X = JSON.parse(execFileSync('python3', ['-I', 'out/readx.py', p], { maxBuffer: 1e9 })), mv = X['movimentações'], N = Math.max(...Object.keys(mv).map(k => +k.replace(/\D/g, ''))), memo = {}, serial = (y, m, d) => Date.UTC(y, m - 1, d) / 864e5 + 25569;
  const colv = {}; const col = c => colv[c] ||= Array.from({ length: N }, (_, i) => mv[c + (i + 1)]?.v ?? '');
  const EDATE = (s, n) => { const d = new Date((s - 25569) * 864e5); return serial(d.getUTCFullYear(), d.getUTCMonth() + 1 + n, d.getUTCDate()); };
  const SUMIFS = (sum, ...a) => { let z = 0; const S = col(sum); for (let i = 0; i < N; i++) { let ok = true; for (let j = 0; ok && j < a.length; j += 2) { const v = col(a[j])[i], m = /^(<=|>=|<|>)(.*)$/.exec(String(a[j + 1])); ok = m ? typeof v === 'number' && ({ '<=': v <= +m[2], '>=': v >= +m[2], '<': v < +m[2], '>': v > +m[2] })[m[1]] : v === a[j + 1]; } if (ok && typeof S[i] === 'number') z += S[i]; } return z; };
  const cell = (sh, r) => { const k = sh + '!' + r; if (k in memo) return memo[k]; const c = X[sh][r]; return memo[k] = !c ? 0 : c.f ? ev(c.f, sh) : c.v; };
  const rng = (sh, a, b) => { const [, c1, r1] = /([A-Z]+)(\d+)/.exec(a), [, c2, r2] = /([A-Z]+)(\d+)/.exec(b), o = []; for (let c = c1.charCodeAt(0); c <= c2.charCodeAt(0); c++) for (let r = +r1; r <= +r2; r++) o.push(cell(sh, String.fromCharCode(c) + r)); return o; };
  const ev = (f, sh) => { let s = f.replace(/'movimentações'!\$([A-Z]):\$\1/g, '§$1§').replace(/&/g, '+').replace(/'por mês'!([A-Z]\d+):([A-Z]\d+)/g, '¤por mês|$1|$2¤').replace(/(?<![A-Z§|])([A-Z]\d+):([A-Z]\d+)/g, `¤${sh}|$1|$2¤`); s = s.split(/(¤[^¤]+¤|"[^"]*"|§[A-Z]§)/).map((x, i) => i % 2 ? (x[0] === '¤' ? `...rng(${x.slice(1, -1).split('|').map(q => JSON.stringify(q)).join()})` : x[0] === '§' ? JSON.stringify(x[1]) : x) : x.replace(/\$?([A-Z])(\d+)/g, (_, c, r) => `cell(${JSON.stringify(sh)},"${c}${r}")`).replace(/\)=0/g, ')==0').replace(/IF\(cell\(([^)]*)\)=0/g, 'IF(cell($1)==0')).join('');
    return new Function('SUM', 'SUMIFS', 'EDATE', 'DATE', 'cell', 'rng', 'IF', 'return ' + s.replace(/([^<>=])=0/g, '$1==0'))((...a) => a.reduce((z, x) => z + (+x || 0), 0), SUMIFS, EDATE, serial, cell, rng, (c, a, b) => c ? a : b); };
  const wrong = []; let n = 0; for (const sh in X) for (const r in X[sh]) if (X[sh][r].f) { n++; let v; try { v = cell(sh, r); } catch (e) { v = 'ERRO ' + e.message; } if (typeof v === 'string' && v.startsWith('ERRO') || !(near(v, X[sh][r].v) || !isFinite(v) && X[sh][r].v === '')) wrong.push(`${sh}!${r} ${X[sh][r].f.slice(0, 60)} = ${v}, gravado ${X[sh][r].v}`); } return { X, n, wrong }; }
for (const [name, mk] of Object.entries({ clt: C.clt, mei: C.mei, estranha: C.estranha, vazia: () => ({ prev: 50, tags: [], movs: [] }) })) { const acc = mk(), { page, f } = await B.open(acc);
  for (const [lab, set] of [['ano', () => L.gran(f, 'y')], ['cortado', () => L.custom(f, '15/11/2026', '10/01/2027')], ['tudo', () => L.gran(f, 'all')]]) { await set(); try { const { p, nome } = await exp(page, f, 'oExport', 'xlsx', `${name}-${lab}`), r = recalc(p); t(`Excel ${name}/${lab}: ${r.n} fórmulas recalculadas batem`, !r.wrong.length, r.wrong.slice(0, 2).join(' | '));
      const c = (await L.cards(f)).map(x => L.num(x.big)), R = r.X.resumo, g = k => Object.entries(R).find(([a, o]) => a[0] === 'A' && o.v === k)?.[0].replace('A', 'B'); t(`Excel ${name}/${lab}: resumo igual à tela`, near(c[0], R[g('balanço')].v) && near(c[2], R[g('custo de vida')].v) && near(c[3], Math.round((+R[g('diário médio')].v || 0) * 100) / 100), JSON.stringify(c)); } catch (e) { t(`Excel ${name}/${lab}`, false, e.message.split('\n')[0]); } }
  if (acc.tags.length) { await L.gran(f, 'y'); await f.click('#oTags [data-open]'); const { p } = await exp(page, f, 'tExport', 'xlsx', name + '-tag'), r = recalc(p); t(`Excel ${name}/tag: ${r.n} fórmulas batem`, !r.wrong.length, r.wrong.slice(0, 2).join(' | ')); await f.click('#oBack'); }
  const { p } = await exp(page, f, 'oExport', 'csv', name), s = fs.readFileSync(p, 'utf8');
  if (name === 'clt') { console.log('     CSV:', s.split('\r\n')[1]); const rows = s.replace(/^\uFEFF/, '').trim().split('\r\n').map(l => l.split(';').map(x => x.replace(/^"|"$/g, ''))), iv = rows[0].indexOf('valor'); t('CSV abre em colunas no Excel em português (separador ";", decimal ",")', iv > 0 && rows.every(r => r.length >= rows[0].length) && rows.slice(1).every(r => /^\d+(,\d{1,2})?$/.test(r[iv])), rows[0].join(';').slice(0, 60)); const tela = acc.movs.reduce((z, m) => z + (m.data.startsWith('2026') ? m.valor : 0), 0), soma = rows.slice(1).reduce((z, r) => z + +r[iv].replace(',', '.'), 0); t('CSV: soma dos valores do ano bate com a conta', Math.abs(soma - tela) < .01, `${soma.toFixed(2)} e ${tela.toFixed(2)}`); }
  if (name === 'estranha') { const danger = s.split(/\r\n/).flatMap(l => l.match(/(?:^|;)"?[=+@][^;]*/g) || []); t('CSV: texto que começa com = + @ não vira fórmula no Excel', !danger.length, danger.slice(0, 3).join(' ')); }
  await page.close(); }
{ const acc = C.estudante(); acc.movs.push(L.mv('2026-12-20', 'Saida', 10, [], 'a'.repeat(40000))); const { page, f } = await B.open(acc); const { p } = await exp(page, f, 'oExport', 'xlsx', 'longa'), r = recalc(p); const m = Math.max(...Object.values(r.X['movimentações']).map(c => String(c.v).length)); t('Excel: descrição de 40 mil letras respeita o limite de 32.767 por célula', m <= 32767, `célula com ${m}`); await page.close(); }
t('sem erros de JavaScript', !B.S.errs.length, B.S.errs[0]); L.done(); await B.close();
