# Texto do addons.mozilla.org, 1.16.0

Mesmo conteúdo da Chrome Web Store ([listing.md](listing.md)), sem menções ao Chrome.

## Name

Atalhos para o app do breno

## Add-on URL

atalhos-app-do-breno

## Summary (até 250 caracteres)

Extensão não oficial para o app do breno: análise com gráficos, busca, lançamentos em sequência e combinações de tags.

## Description

Atalhos para o app do breno mostra para onde vai o seu dinheiro e deixa o app mais rápido de usar.

NOVO: página de análise
Um item "análise" no menu do app abre o seu período em uma página: balanço, economizado, custo de vida e diário médio, com gráficos mês a mês. Escolha mês, trimestre, semestre, ano ou as datas que quiser.

Quanto custou aquela viagem? Clique em uma tag e veja o total, o que já foi pago, o que ainda vem e em que meses o dinheiro saiu. Marque as datas da viagem e separe o que foi gasto durante e depois.

Leve com você. Exporte a análise em PDF, Excel ou CSV.

Ache qualquer gasto em segundos. A busca no painel de movimentações procura por título, tag ou valor e continua quando você troca de dia ou de mês. Não achou? Um "+" abre o lançamento já com o nome que você digitou.

Lance vários gastos seguidos. "Salvar e adicionar outro" já abre o próximo lançamento e, se você quiser, com a mesma descrição e as mesmas tags, só esperando o valor. As combinações marcam todas as tags com um clique. E o número de parcelas agora pode ser digitado.

Leia tudo sem esforço. Arraste a borda e deixe o painel até duas vezes mais largo, com títulos e tags inteiros.

Use a sua moeda. Mora fora do Brasil? Escolha real (R$), dólar ($), euro (€) ou libra (£). Só o símbolo muda na tela, nenhum valor é convertido.

Extensão não oficial, sem relação com o app do breno. A análise lê suas tags e movimentações do próprio app, com a sua sessão, e faz as contas no seu navegador. Nada é enviado para fora.

## Outros campos

| Campo | Valor |
|---|---|
| Plataforma | Firefox (computador). Não marcar Android |
| Experimental | não |
| Requires payment | não |
| Support email | atalhosappdobreno@caioarruda.com |
| Support website | https://github.com/caioarrudaa/atalhos-app-do-breno/issues |
| License | MIT |
| Privacy policy | sim: colar o texto de [PRIVACY.md](../PRIVACY.md), sem o título |
| Imagens | `out/screenshot-1.png` a `out/screenshot-5.png`, nesta ordem |
| Ícone | `../icons/icon128.png` |

## Release notes

Primeira versão para Firefox, igual à 1.16.0 para Chrome: página de análise, parcelas digitáveis, busca no painel, painel mais largo, escolha de moeda, combinações de tags e "salvar e adicionar outro".

## Notes to reviewer

```
Plain JavaScript: no build step, no minification, no dependencies, no remote code.

It runs only on https://web.appdobreno.com.br, a paid personal finance web app, so no test account can be provided. Demo video (Chrome build, same code): https://cap.so/s/7hh11sypdxghzm0

Network: only the "análise" page. It reads the user's tags, entries and daily budget from the app's own API (api.appdobreno.com.br, GET only) with the session the app already holds, as requests from the app origin. Results are computed and shown locally. Nothing is sent to the developer or to any third party.

innerHTML: templates built from the extension's own strings and SVG icons. User text (tag names, descriptions, group names) goes through textContent or an HTML escape function.

tag-ids.js runs in the MAIN world because each tag's id exists only in the page's React internals. It copies that id to a data attribute on the tag's row and does nothing else.

"storage" keeps the tag combinations, the currency symbol and the answer to the new-page notice.
```
