// node baixa-app.mjs: baixa a parte pública do app do breno (o HTML e os arquivos de assets/) para tests/app/.
// Os testes que usam o código real do app leem dali. A pasta fica fora do git: o código é do app, não deste repositório.
// Não entra em conta nenhuma e não chama a API.
import fs from 'fs'; import path from 'path'; import { TESTS } from './copia.mjs';
const SITE = 'https://web.appdobreno.com.br', DIR = path.join(TESTS, 'app'), NOVO = DIR + '.novo';
const pega = async u => { const r = await fetch(SITE + u); if (!r.ok || (u !== '/' && /html/.test(r.headers.get('content-type')))) throw Error(`${u}: ${r.status}`); return Buffer.from(await r.arrayBuffer()); };
fs.rmSync(NOVO, { recursive: true, force: true }); fs.mkdirSync(NOVO);
const html = await pega('/'); fs.writeFileSync(NOVO + '/i.html', html);
const nomes = s => [...s.matchAll(/(?:\/?assets\/|["'`]\.\/)([\w.-]+\.(?:js|css|woff2))\b/g)].map(m => m[1]);
const fila = [...new Set(nomes(html.toString()))], visto = new Set(fila), falhou = [];
if (!fila.length) throw Error('o HTML do app não aponta para nenhum arquivo: o formato mudou');
const lote = async () => { for (let n; (n = fila.shift());) { let s; try { s = await pega('/assets/' + n); } catch (e) { falhou.push(e.message); continue; }
  fs.writeFileSync(path.join(NOVO, n), s); if (/\.(js|css)$/.test(n)) for (const x of nomes(s.toString())) if (!visto.has(x)) { visto.add(x); fila.push(x); } } };
while (fila.length) await Promise.all([1, 2, 3, 4].map(lote));
if (falhou.length) { fs.rmSync(NOVO, { recursive: true, force: true }); throw Error('não baixou tudo, a cópia anterior continua: ' + falhou.slice(0, 5).join(', ')); }
fs.rmSync(DIR, { recursive: true, force: true }); fs.renameSync(NOVO, DIR); console.log(`${visto.size + 1} arquivos em tests/app`);
