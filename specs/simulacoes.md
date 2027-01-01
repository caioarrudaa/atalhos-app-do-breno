# simulações

O que faz: [README, item 7](../README.md#o-que-ela-faz).

- **Código:** `simulations.js`; PDF do cenário em `tag-analysis/scenario.*`; Excel em `tag-analysis/xlsx.js`
- **Dados salvos:** `adbSim`, em `storage.local`, separado por conta. `adbNewsPrimeiro`, em `storage.sync`: já criou o primeiro cenário.
- **Testes:** `15-simulacoes`, `18-pdf-cenario`, `19-janela-do-dia`, `20-botoes`

## Não pode quebrar

- Até 3 cenários por conta e 500 movimentações em cada um.
- Abrir ou recarregar o app volta sempre para "atual".
- A tabela é do app: só recebe atributos `data-adb-*`. Voltar para "atual" é tirá-los.
- **"criar no app" é o único pedido da extensão que grava.** Um por movimentação, depois de confirmar, nunca repetido sozinho.
- Se a conta muda com a tela aberta, nada é criado.
- Gasto com cartão entra no dia do vencimento da fatura, não no da compra.
- Importar um arquivo exportado devolve o cenário igual.
