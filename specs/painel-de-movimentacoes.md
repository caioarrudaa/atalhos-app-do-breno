# painel de movimentações

O que faz: as regras abaixo e o [CHANGELOG](../CHANGELOG.md).

- **Código:** `side-panel.js`
- **Dados salvos:** `adbPanelWidth`, no `localStorage` do site: a largura.
- **Testes:** `11-esc` passa pela busca. **Sem teste:** o puxador, a posição da lista e reabrir o painel.

## Não pode quebrar

- O puxador alarga da largura do app até o dobro, e a largura é lembrada.
- A busca só esconde cartões, por título, tag ou valor: não muda nenhum dado.
- Depois de editar, adicionar ou voltar de uma movimentação, a lista fica no ponto em que estava.
- O puxador não fica por cima de outras janelas do app.
