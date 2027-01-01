// Onde está a extensão e como copiá-la para testar: só o que ela roda, nunca a pasta de trabalho
import fs from 'fs'; import os from 'os'; import path from 'path';
export const TESTS = import.meta.dirname, RAIZ = path.resolve(TESTS, '..');
export const repo = () => path.resolve(process.env.REPO || RAIZ); // REPO=/outro/caminho testa outra cópia
const FORA = new Set(['.git', 'dist', 'store-assets', 'tests', 'specs', 'changes', 'design-system', 'scripts', 'node_modules']);
export const copia = (para, de = repo()) => fs.cpSync(de, para, { recursive: true, filter: s => !FORA.has(path.relative(de, s).split(path.sep)[0]) });
// uma cópia temporária, com a permissão de notificações já concedida: sem tela, a janela que a pede não abre
export const comNotificacoes = () => { const c = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-notif-')); copia(c);
  const m = JSON.parse(fs.readFileSync(c + '/manifest.json')); m.permissions = [...new Set([...m.permissions, 'notifications'])]; delete m.optional_permissions; fs.writeFileSync(c + '/manifest.json', JSON.stringify(m)); return c; };
// relógio fixo: o mesmo texto serve para a página, para a extensão e para o Node
export const relogio = now => `(()=>{const R=Date,off=new R(${JSON.stringify(now)}).getTime()-R.now();class D extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}}globalThis.Date=D})();`;
