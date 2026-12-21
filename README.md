# Atalhos para o app do breno

Extensão para Chrome que acelera o lançamento de movimentações no [app do breno](https://web.appdobreno.com.br). Ela só muda o comportamento das telas no seu navegador: não chama a API do app, não lê seus dados financeiros e nunca salva nada sem um clique seu.

> Extensão **não oficial**, sem vínculo com o app do breno ou com a Escola do Breno.

## O que ela faz

**1. salvar e adicionar outro** (`save-and-add.js`)
- Um botão contornado logo abaixo do "adicionar …" no formulário de nova movimentação: diário, saída, entrada, economia e cartão.
- Salva o lançamento e já abre um formulário em branco do mesmo tipo, com o cursor no valor.
- Atalho: Cmd+Enter no Mac, Ctrl+Enter no Windows e no Linux.
- "manter descrição e tags ao salvar e adicionar outro" repete a descrição e as tags do lançamento anterior, para uma série de lançamentos iguais com valores diferentes.
- Formulários de edição ficam como estão.

**2. combinações de tags** (`bundles.js`)
- Uma seção "combinações" no topo da tela de tags, com grupos de tags que você usa juntas (por exemplo, Mercado + o cartão com que você paga).
- Um clique no "+" marca exatamente aquelas tags e salva.
- A busca de tags também filtra as combinações. Uma linha longa termina em "…" e mostra todas as tags ao passar o mouse.
- Quando a busca não encontra nada, aparece **criar nova tag "…"**, que abre o "nova tag" do próprio app com o nome já preenchido.

**3. gerir combinações** (o lápis na seção "combinações")
- Uma tela dentro do próprio modal de tags para criar e apagar combinações. Não há edição: apague e crie de novo.
- Só usa tags que já existem. Para uma tag nova, use "criar nova tag".
- Apagar pede confirmação.
- Renomear uma tag no app não quebra as combinações. Se a tag for apagada, a combinação aparece riscada: apague e crie de novo.

Na primeira instalação não há nenhuma combinação: você monta as suas com as suas tags.

## Instalação

**Pela Chrome Web Store:** [instale aqui](https://chromewebstore.google.com/detail/fbjobahiaeheodljjjfkmaanhmppddnj).

**Manual, a partir do código:**
1. Baixe ou clone este repositório.
2. Abra `chrome://extensions` e ative o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta do repositório (a que contém o `manifest.json`).
4. Abra ou recarregue o app do breno.

Para atualizar, troque os arquivos, clique em recarregar no cartão da extensão e recarregue o app.

Funciona no Chrome 111 ou mais recente e em navegadores baseados no Chromium (Edge, Brave, Arc).

## Seus dados

- As combinações ficam no armazenamento do Chrome (`chrome.storage.sync`, chave `adbBundles`), com o nome e o identificador de cada tag. Acompanham o seu perfil do Chrome, não a sua conta no app.
- Nada sai do seu navegador. Detalhes em [PRIVACY.md](PRIVACY.md).
- Trocar de instalação manual para a da Chrome Web Store (ou mover a pasta da instalação manual) começa com a lista de combinações vazia: o Chrome guarda os dados por instalação.

## Limitações conhecidas

- **Uma tag criada durante um lançamento não entra na lista daquele lançamento.** O app carrega a lista de tags uma vez, quando o formulário abre. A tag nova aparece, e passa a valer nas combinações, a partir do próximo lançamento.
- **O app marca sozinho a tag criada dentro de um lançamento.** É o comportamento do próprio app.
- **Depende das telas do app.** A extensão encontra botões e campos pelo texto e pelos rótulos de acessibilidade (por exemplo "Selecionar tag", "Nova tag", "salvar"). Se o app mudar esses textos, partes da extensão param de funcionar até o código ser atualizado.

## Desenvolvimento

| Arquivo | Conteúdo |
|---|---|
| `manifest.json` | Nome, versão, permissão (`storage`) e o site onde roda |
| `tag-ids.js` | Roda no contexto da própria página e copia o identificador de cada tag para a linha, onde o `bundles.js` o lê |
| `save-and-add.js` | salvar e adicionar outro |
| `bundles.js` | combinações, gerir combinações, estados vazios, dicas, confirmação de apagar |
| `icons/` | Ícone da extensão em 16, 48 e 128 px |
| `store-assets/` | Imagens da Chrome Web Store: `screens.html` e `icon.html` são as fontes, `render.sh` gera os PNG em `store-assets/out/` e `icons/`. `listing.md` tem o texto da loja; `archive/1.14/` guarda as imagens da versão anterior |
| `scripts/package.sh` | Gera o zip para a Chrome Web Store em `dist/` |

Sem build e sem dependências: JavaScript puro, carregado direto pelo Chrome.

Para publicar uma versão: atualize `version` no `manifest.json`, registre a mudança no [CHANGELOG.md](CHANGELOG.md) e rode:

```sh
sh scripts/package.sh
```

## Licença

[MIT](LICENSE).
