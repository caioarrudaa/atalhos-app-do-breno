# moeda

O que faz: as regras abaixo e o [CHANGELOG](../CHANGELOG.md).

- **Código:** `currency.js`
- **Dados salvos:** `adbCurrency`, em `storage.sync`.
- **Testes:** **Sem teste próprio.**

## Não pode quebrar

- Troca só o símbolo na tela. Não converte valores e não grava nada no app.
- A análise, as simulações e os avisos leem a mesma chave.
- Trocar pede confirmação.
