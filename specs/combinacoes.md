# combinações de tags

O que faz: [README, item 2 e 3](../README.md#o-que-ela-faz).

- **Código:** `bundles.js`, `tag-ids.js`
- **Dados salvos:** `adbBundles`, em `storage.sync`: lista de combinações, cada uma com `{ id, name }` por tag.
- **Testes:** `15-simulacoes` cobre a seção dentro das simulações. **Sem teste:** a tela de tags do app e "gerir combinações".

## Não pode quebrar

- A tag é reconhecida pelo `id` do app. O nome é só o último visto: renomear a tag não quebra a combinação.
- Entradas antigas são só o nome, sem `id`, e continuam valendo.
- Instalação nova começa sem nenhuma combinação.
- A mesma seção serve a janela de tags do app e a das simulações: o que muda em uma, muda na outra.
- `tag-ids.js` roda no contexto da página e só copia o `id` para `data-adb-id`.
