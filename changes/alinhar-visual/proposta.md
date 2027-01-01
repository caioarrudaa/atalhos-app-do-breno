# Alinhar o visual ao design system

**Por quê:** a mesma ação aparece com desenhos diferentes. Para ver lado a lado, abra [`design-system/index.html`](../../design-system/index.html), parte "a alinhar".

## O que muda na tela

| O quê | Hoje | Depois |
|---|---|---|
| Editar e apagar, na lista de cenários e na janela do dia | lápis e lixeira cheios, ao lado de um exportar em traço | os de traço, já usados na análise e nas combinações |
| Fechar, adicionar e marcado, nas simulações | cheios | os de traço |
| Fechar, nas janelas da análise | traços 1.8 e 2.4 | 2.2, como no resto |
| "abre uma lista", em escolher tag, filtro por tags e calendário | três desenhos parecidos | o mesmo dos outros seletores |
| Informação, na regra das tags | traço 1.8 | 2, como nos outros |
| Atualizar, na análise, ao passar o mouse | fundo um pouco mais claro que o do app | o mesmo do horizonte |

## O que muda só no código

Desenhos iguais escritos de dois jeitos (setas do calendário, lupa do painel, diário, previsão de diário) passam a vir de um lugar só. Os ícones compartilhados vão para `tag-analysis/icons.js`, que passa a carregar antes dos outros no `manifest.json`.

## Fica como está

Os ícones que imitam o formulário do app (`uso: 'app'`, no catálogo).

## Pronto quando

`tests/0-design-system.mjs` diz "A alinhar: 0 ícones", a suíte passa e o dono aprovou as capturas de antes e depois, nos dois temas.
