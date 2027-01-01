# avisos de novidade

O que faz: as regras abaixo e o [CHANGELOG](../CHANGELOG.md).

- **Código:** `whats-new.js`
- **Dados salvos:** `storage.sync`: `adbNews` (análise), `adbNewsHorizonte`, `adbNewsCenarios`.
- **Testes:** `9-aviso`, `17-aviso-cenarios`

## Não pode quebrar

- Cada aviso aparece até 3 vezes, em dias diferentes. Abrir o que ele mostra encerra para sempre.
- `adbNews` é a chave da 1.16.0 e não muda: é ela que evita repetir o aviso para quem já abriu a análise.
- Aviso novo entra na lista `NEWS`, com chave própria.
