// O que o código da extensão desenha e pinta: usado pelo teste do design system
import fs from 'fs'; import path from 'path';
export const RAIZ = path.resolve(import.meta.dirname, '..');
export const arquivos = () => ['.', 'tag-analysis'].flatMap(d => fs.readdirSync(path.join(RAIZ, d)).filter(f => /\.(js|css|html)$/.test(f)).map(f => path.join(d, f)));
// o mesmo desenho escrito de dois jeitos (1.500 e 1.5) é um só
export const normal = d => d.replace(/(\.\d*?)0+(?=\D|$)/g, '$1').replace(/\.(?=\D|$)/g, '').replace(/\s+/g, ' ').trim();
const linha = (s, i) => s.slice(0, i).split('\n').length;
function junta(re, chave) { const m = new Map(); for (const f of arquivos()) { const s = fs.readFileSync(path.join(RAIZ, f), 'utf8');
  for (const x of s.matchAll(re)) { const k = chave(x); if (k) m.set(k, [...(m.get(k) || []), `${f}:${linha(s, x.index)}`]); } } return m; }
// desenhos: todo texto que é um caminho de SVG, mais os polígonos. Os que têm conta dentro (gráficos) ficam de fora
export const desenhos = () => junta(/(?<=["'`])([Mm]\s?-?[\d.][\d\s.,a-zA-Z-]{5,})(?=["'`])|points="([\d., ]+)"/g, x => x[1] ? /\d/.test(x[1]) && !/[b-gijknopruwxy]{2}/.test(x[1]) && normal(x[1]) : normal(x[2]));
// cores: "r,g,b" ou "r,g,b,a"
export const cor = t => { if (t[0] === '#') { let h = t.slice(1); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(','); } const n = t.match(/[\d.]+/g).map(Number); return (n[3] === 1 ? n.slice(0, 3) : n).join(','); };
export const cores = () => junta(/(?<![&\w])#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![\w-])|rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*(?:,\s*[\d.]+\s*)?\)/g, x => cor(x[0]));
