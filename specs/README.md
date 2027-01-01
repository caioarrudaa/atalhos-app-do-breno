# Specs

O que a extensão faz **hoje**, uma página por função. O que ainda vai mudar fica em `changes/`.

| Função | Código | Testes |
|---|---|---|
| [salvar e adicionar outro](salvar-e-adicionar-outro.md) | `save-and-add.js` | `13-manter` |
| [combinações de tags](combinacoes.md) | `bundles.js`, `tag-ids.js` | `15-simulacoes` cobre a seção dentro das simulações. **Sem teste:** a tela de tags do app e "gerir combinações". |
| [parcelas digitáveis](parcelas.md) | `installments.js` | `10-parcelas` |
| [análise](analise.md) | `tag-analysis.js` (menu e leitura), `tag-analysis/` (a página, em um iframe) | `1-numeros` (calculadora independente), `2-falhas`, `4-relogio-tela`, `7-graficos`, `11-esc`. À parte: `5-volume` |
| [exportar a análise](exportar-analise.md) | `tag-analysis/export.js`, `xlsx.js`, `print.*`, `icons.js`; o PDF está em `shared.js` | `3-export`, `8-papel`. À parte: `6-pdf`, `21-firefox` |
| [notificações](notificacoes.md) | `notifications.js` (opções e cópia das saídas), `background.js` (alarmes), `notify-permission.*` | `12-saidas`, `16-horario-app` |
| [simulações](simulacoes.md) | `simulations.js`; PDF do cenário em `tag-analysis/scenario.*`; Excel em `tag-analysis/xlsx.js` | `15-simulacoes`, `18-pdf-cenario`, `19-janela-do-dia`, `20-botoes` |
| [painel de movimentações](painel-de-movimentacoes.md) | `side-panel.js` | `11-esc` passa pela busca. **Sem teste:** o puxador, a posição da lista e reabrir o painel. |
| [colunas dos saldos](colunas-dos-saldos.md) | `columns.js` | `14-colunas`, `20-botoes` |
| [moeda](moeda.md) | `currency.js` | **Sem teste próprio.** |
| [fechar os avisos do app](fechar-avisos.md) | `toast-close.js` | **Sem teste.** |
| [avisos de novidade](novidades.md) | `whats-new.js` | `9-aviso`, `17-aviso-cenarios` |

## Chaves salvas

Renomear ou mudar o formato de uma delas apaga o que as pessoas já salvaram.

| Chave | Onde | Guarda |
|---|---|---|
| `adbBundles` | `storage.sync` | combinações |
| `adbCurrency` | `storage.sync` | moeda |
| `adbNews`, `adbNewsHorizonte`, `adbNewsCenarios`, `adbNewsPrimeiro` | `storage.sync` | respostas aos avisos de novidade; já criou o primeiro cenário |
| `adbSim` | `storage.local` | cenários, por conta |
| `adbNotify`, `adbNotifyDaily` | `storage.local` | avisos: ligado, horário, último dia |
| `adbDue` | `storage.local` | saídas dos próximos 30 dias, só com o aviso ligado |
| `adbPanelWidth` | `localStorage` do site | largura do painel |
| `tagdash.*` | `localStorage` da página da análise | grupos, datas e preferências; parte por conta |
