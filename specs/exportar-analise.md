# exportar a análise

O que faz: [README, item 5](../README.md#o-que-ela-faz).

- **Código:** `tag-analysis/export.js`, `xlsx.js`, `print.*`, `icons.js`; o PDF está em `shared.js`
- **Dados salvos:** Nenhum. O arquivo é montado no navegador.
- **Testes:** `3-export`, `8-papel`. À parte: `6-pdf`, `21-firefox`

## Não pode quebrar

- Exporta sempre o período escolhido.
- No Excel, os totais são fórmulas.
- No CSV, texto que começa com "=", "+", "-" ou "@" ganha um apóstrofo, para não virar fórmula.
- No Firefox, a aba do PDF não tem `opener` e a análise, por ser um iframe, só envia mensagens da extensão, não recebe. Por isso é ela que envia o conteúdo para a aba.
- No Firefox, as folhas dos dois PDFs (análise e cenário) não têm margem em cima e embaixo, para ele não escrever ali o próprio cabeçalho e rodapé. O respiro fica dentro do conteúdo.
- `xlsx.js` e `icons.js` também servem às simulações: mudou aqui, teste lá.
