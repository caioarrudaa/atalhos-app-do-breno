# Testes

Abrem a extensão de verdade em um Chromium à parte, no código real do app, com a API simulada. Nenhum usa conta, login ou a API real.

```sh
npm install && npm run navegador   # só na primeira vez
npm run app                        # baixa o código público do app para app/, que fica fora do git
npm test                           # tudo, 4 por vez; N=2 npm test para menos
sh roda.sh 15-simulacoes 2-falhas:a   # só algumas partes
```

`npm test` mostra as falhas e o total de cada parte, e sai com erro se algo falhar. Cada teste também roda sozinho: `node 14-colunas.mjs`. Os resultados ficam em `out/`, fora do git.

| Teste | Confere |
|---|---|
| `0-design-system` | ícones e cores fora do catálogo; não abre navegador |
| `1-numeros` | as contas da análise, contra uma calculadora independente |
| `2-falhas` (a, b, b2, c, d, e) | rede, servidor, sessão e respostas ruins |
| `3-export` | Excel e CSV |
| `4-relogio-tela` (relogio, tela) | datas e fusos; tamanhos de tela |
| `7-graficos` (eixo, eco) | os gráficos da análise |
| `8-papel` | o PDF da análise, gerado de verdade |
| `9-aviso`, `17-aviso-cenarios` | os avisos de novidade e quem atualiza da 1.16.0 |
| `10-parcelas` | parcelas digitáveis |
| `11-esc` | Esc na análise |
| `12-saidas`, `16-horario-app` | notificações |
| `13-manter` | salvar e adicionar outro |
| `14-colunas` | colunas dos saldos |
| `15-simulacoes`, `18-pdf-cenario`, `19-janela-do-dia` | simulações |
| `20-botoes` | o mesmo botão é igual em telas diferentes, claro e escuro |
| `5-volume`, `6-pdf` | contas enormes; demorados, fora do `npm test` |
| `21-firefox` | o pacote do Firefox num Firefox de verdade, com perfil temporário; fora do `npm test`. Rode antes de publicar |

- O relógio dos testes no app é fixo (28/12/2026, em `lib-app.mjs`): eles não quebram com a virada do mês.
- `17-aviso-cenarios` lê a 1.16.0 do histórico do git: precisa de um clone completo.
- `loja*.mjs` não são testes, são as imagens da loja: `node loja-capturas.mjs` fotografa o app com a conta fictícia e `node loja-imagens.mjs` monta `store-assets/out/`.
- Falhou sem ninguém mexer na extensão? O app pode ter mudado: `npm run app` e rode de novo.
