# Mudanças propostas

O que está combinado ou sugerido e **ainda não foi feito**. Uma pasta por mudança, com `proposta.md`. Feita a mudança, a spec e o CHANGELOG passam a contar a história, e a pasta sai daqui.

| Mudança | Situação |
|---|---|
| [alinhar-visual](alinhar-visual/proposta.md) | Aguarda aprovação |
| Dividir `simulations.js` (quase 2 mil linhas) em partes, sem mudar comportamento | Sugerida. Não começar sem aprovação |
| Um arquivo só para falar com a API, no lugar de três cópias | Sugerida. Não começar sem aprovação |

## Achados pequenos

- `PRIVACY.md`: a data de última atualização é anterior às últimas mudanças do texto.
- `tag-analysis.js`: o comentário do topo diz que só ele lê dados da conta; as notificações e as simulações também leem.
- Sem teste: gerir combinações, moeda, fechar avisos e quase todo o painel de movimentações.
