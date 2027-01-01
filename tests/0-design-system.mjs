// Design system, sem abrir navegador: nenhum ícone ou cor novo entra sem estar no catálogo. Regras em design-system/README.md
// --atualiza: baixa o teto das cores que diminuíram. Nunca aceita cor nova
import fs from 'fs'; import path from 'path'; import { desenhos, cores, normal, RAIZ } from '../design-system/le-codigo.mjs';
const DS = path.join(RAIZ, 'design-system'), CAT = new Function(fs.readFileSync(DS + '/catalogo.js', 'utf8') + ';return CATALOGO')(), icones = CAT.flatMap(g => g.icones);
let n = 0; const mal = [], t = (nome, erros) => { n++; console.log(`${erros.length ? ' FALHA' : '  ok  '} ${nome}`); erros.forEach(e => console.log('         ' + e)); mal.push(...erros); };
const no = desenhos(), teto = new Map(); for (const i of icones) for (const d of i.d) teto.set(d, Math.max(teto.get(d) || 0, i.vezes));
t('todo ícone do código está no catálogo', [...no].filter(([d]) => !teto.has(d)).map(([d, o]) => `${o.join(', ')}: desenho novo "${d.slice(0, 40)}". Procure a ação em design-system/catalogo.js e use o que já existe. Se a ação é mesmo nova, inclua lá`));
t('nenhum ícone foi copiado de novo', [...no].filter(([d, o]) => teto.has(d) && o.length > teto.get(d)).map(([d, o]) => `"${icones.find(i => i.d.includes(d)).acao}" está escrito em ${o.length} lugares, o limite é ${teto.get(d)}: ${o.join(', ')}. Referencie em vez de copiar`));
t('o catálogo não tem ícone que saiu do código', icones.filter(i => i.d.some(d => !no.has(d))).map(i => `"${i.acao}" (${i.pegar}) não está mais no código: tire do catálogo`));
t('uma ação tem um padrão só', [...new Set(icones.map(i => i.acao))].filter(a => icones.filter(i => i.acao === a && i.uso === 'padrao').length > 1).map(a => `"${a}" tem mais de um padrão`));
t('o que falta alinhar tem um padrão para seguir', icones.filter(i => i.uso === 'alinhar' && !icones.some(x => x.acao === i.acao && x.uso === 'padrao')).map(i => `"${i.acao}"`));
const APP = path.join(RAIZ, 'tests/app');
if (fs.existsSync(APP)) { const app = fs.readdirSync(APP).filter(f => f.endsWith('.js')).map(f => normal(fs.readFileSync(path.join(APP, f), 'utf8'))).join('\n');
  t('o que é do app continua igual ao do app', icones.filter(i => i.doApp && !i.d.every(d => app.includes(d))).map(i => `"${i.acao}" (${i.pegar}): o app não tem mais este desenho. Veja qual ele usa agora`)); }
else console.log('  sem a cópia do app (npm run app): não comparei os ícones com os dele');
const arq = DS + '/cores.json', C = JSON.parse(fs.readFileSync(arq, 'utf8')), ha = cores(), livre = new Set(C.livres);
t('nenhuma cor nova escrita à mão', [...ha].filter(([c, o]) => !livre.has(c) && o.length > (C.existentes[c] || 0)).map(([c, o]) => `rgb(${c}) ${C.existentes[c] ? `passou de ${C.existentes[c]} para ${o.length} usos` : 'é nova'}: ${o.join(', ')}. Use uma variável de cor (design-system/README.md)`));
const menos = Object.entries(C.existentes).filter(([c, q]) => (ha.get(c)?.length || 0) < q);
if (menos.length && process.argv.includes('--atualiza')) { for (const [c] of menos) { const q = ha.get(c)?.length; if (q) C.existentes[c] = q; else delete C.existentes[c]; } fs.writeFileSync(arq, JSON.stringify(C, null, 1) + '\n'); console.log(`  teto de ${menos.length} cor(es) baixado`); }
else if (menos.length) console.log(`  ${menos.length} cor(es) diminuíram: rode com --atualiza para baixar o teto`);
console.log(`\n${n} verificações, ${mal.length} falhas. A alinhar: ${icones.filter(i => i.uso === 'alinhar').length} ícones, ${Object.keys(C.existentes).length} cores escritas à mão`); if (mal.length) process.exitCode = 1;
