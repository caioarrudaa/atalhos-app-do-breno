# Changelog

## 1.14.1, 2026-12-20

- Corrigido: na busca de tags, marcar a única tag encontrada fazia aparecer "nenhuma tag encontrada". A tag marcada passa a contar como encontrada, e as combinações também a reconhecem.

## 1.14.0, 2026-12-19

- Combinações continuam funcionando quando você renomeia uma tag no app. Elas passam a guardar o identificador da tag, não só o nome. As combinações já salvas são atualizadas sozinhas na próxima vez que a lista de tags abre.
- Uma combinação com uma tag apagada aparece riscada e avisa para apagar e criar de novo, em vez de falhar ao clicar.
- Ícone da extensão e imagens para a Chrome Web Store.
- Novo `tag-ids.js`, que lê o identificador de cada tag na tela. Exige Chrome 111 ou mais recente.

## 1.13.0, 2026-12-19

Primeira versão preparada para publicação.

- Instalações novas começam sem combinações, com um atalho "criar a primeira combinação".
- O botão "guardar e adicionar outro" passa a se chamar "salvar e adicionar outro", como o "salvar" do próprio app.
- Nome da extensão: "Atalhos para o app do breno", marcada como não oficial.
- `content.js` passa a se chamar `save-and-add.js`.
- Removido código sem uso de um fluxo antigo de criar tag em outra aba.
- Adicionados README público, política de privacidade, licença e script de empacotamento.

## 1.12.1 e anteriores

Versões de uso pessoal, sem publicação.
