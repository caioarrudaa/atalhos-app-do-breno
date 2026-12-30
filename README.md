# Atalhos para o app do breno

Extensão para Chrome e Firefox que acelera o lançamento de movimentações no [app do breno](https://web.appdobreno.com.br). Quase tudo nela só muda o comportamento das telas no seu navegador. A exceção é a **análise**, que lê suas tags, suas movimentações e a previsão de diário do próprio app, com a sua sessão, para montar a análise. Nada é gravado no app sem um clique seu e nada é enviado para fora.

> Extensão **não oficial**, sem vínculo com o app do breno ou com a Escola do Breno.

## O que ela faz

**1. salvar e adicionar outro** (`save-and-add.js`)
- Um botão contornado logo abaixo do "adicionar …" no formulário de nova movimentação: diário, saída, entrada, economia e cartão.
- Salva o lançamento e já abre um formulário em branco do mesmo tipo, com o cursor no valor.
- Atalho: Cmd+Enter no Mac, Ctrl+Enter no Windows e no Linux.
- O próximo formulário abre sempre com a mesma data do lançamento anterior.
- "manter descrição e tags ao salvar e adicionar outro" repete também a descrição e as tags, para uma série de lançamentos iguais com valores diferentes.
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

**4. parcelas digitáveis** (`installments.js`)
- Em "parcelado", digite o número de parcelas, de 2 a 99, ou use o - e o + do app. O valor de cada parcela se atualiza enquanto você digita.
- Vale também para uma repetição com "número de repetições".

**5. análise** (`tag-analysis.js` e `tag-analysis/`)

Um item **análise** no menu lateral, abaixo de "tags". Abre na análise geral; um clique em uma tag abre a análise dela, no mesmo período.

Nas duas páginas:
- **Período:** mês, trimestre, semestre, ano, todo o período ou datas à sua escolha, com setas para andar entre os períodos fixos. Vai até o fim do ano que vem. "todo o período" vai da primeira à última movimentação, com as que já estão lançadas para o futuro.
- **Grupos:** o lápis abre "gerir grupos", onde você cria grupos (por exemplo "contas e cartões") e escolhe o grupo de cada tag. "ordenar" muda a ordem dos grupos e das tags.
- **Exportar**, sempre com o período escolhido:
  - **PDF:** o que está visível, em tema claro e A4.
  - **Excel:** para mexer nos números ou enviar a uma IA. Traz as abas leia-me (o que é cada aba, conta e coluna), resumo, por mês, tags e movimentações. Os totais são fórmulas: mude uma movimentação e eles acompanham.
  - **CSV:** só as movimentações, uma por linha, no formato que o Excel e o Google Planilhas em português abrem direto (ponto e vírgula entre colunas, vírgula decimal, data aaaa-mm-dd, UTF-8). Um texto que começa com "=", "+", "-" ou "@" ganha um apóstrofo na frente, para não virar fórmula.
- Usa a moeda escolhida nas configurações da extensão e o tema (claro ou escuro) do app.

Análise geral:
- **Cálculos do período:** balanço, economizado, custo de vida (saídas + diários + gastos com cartão + previsão de diário dos dias que faltam) e diário médio. O "i" explica cada conta. Cada conta segue as configurações avançadas das tags no app ("calcular" ou "ignorar"): com várias tags, a movimentação só fica de fora se todas estiverem em "ignorar". No filtro do diário médio da análise é diferente: basta uma tag desmarcada para ela sair.
- **Diário médio:** escolha quais tags entram na média.
- **Gráficos mês a mês:** entradas e custo de vida, diário médio, e economizado e balanço.
- **Movimentações por tag:** o total de cada tag por tipo, com filtro de tipos.

Análise de tag:
- **Custo da tag:** saídas + diários + gastos com cartão.
- **Cálculos da tag:** custo total e quanto já foi pago até hoje, com o que ainda vem.
- **Destacar período** (opcional): marque datas, como as de uma viagem, e veja o custo durante, por dia, e o que veio depois. As datas ficam salvas por tag.
- **Mês a mês:** gráfico empilhado por tipo, com a média do período e a variação de um mês para o outro (aumento em vermelho, redução em verde), cada uma ligada ou desligada em "opções".
- **Movimentações da tag:** a contagem e o total de cada tipo; um clique filtra "por tags".
- **Por tags:** quebra o custo pelas outras tags das mesmas movimentações. Cada grupo vira uma seção.

**6. saídas do dia** (`notifications.js` e `background.js`)
- Em configurações, "notificações" liga um aviso diário às 07:00 com as saídas previstas para hoje. Começa desligado e pede a permissão de notificações na hora de ligar.
- Considera o que estava lançado na última vez em que você abriu o app neste navegador. O navegador precisa estar aberto; se abrir depois das 07:00, o aviso chega na hora. Com o computador dormindo, bloqueado ou parado às 07:00, o aviso espera você voltar.
- Dia sem saída não gera aviso. Depois de 3 dias sem abrir o app, o aviso diz a data da última leitura.

## Instalação

**Pela Chrome Web Store:** [instale aqui](https://chromewebstore.google.com/detail/fbjobahiaeheodljjjfkmaanhmppddnj).

**Manual, a partir do código:**
1. Baixe ou clone este repositório.
2. Abra `chrome://extensions` e ative o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta do repositório (a que contém o `manifest.json`).
4. Abra ou recarregue o app do breno.

Para atualizar, troque os arquivos, clique em recarregar no cartão da extensão e recarregue o app.

Funciona no Chrome 111 ou mais recente e em navegadores baseados no Chromium (Edge, Brave, Arc).

**Firefox (140 ou mais recente, no computador), a partir do código:**
1. Rode `sh scripts/package-firefox.sh` (precisa do Node).
2. Abra `about:debugging#/runtime/this-firefox` e clique em **Carregar extensão temporária**.
3. Escolha `dist/firefox/manifest.json` e recarregue o app do breno.

Carregada assim, a extensão sai quando o Firefox fecha. Para ficar instalada, o zip precisa ser assinado em [addons.mozilla.org](https://addons.mozilla.org/developers/).

## Seus dados

- A análise busca suas tags, suas movimentações e a previsão de diário em `api.appdobreno.com.br`, a mesma API que o app usa, com a sessão que o app já guarda no seu navegador. Os dados ficam só na memória da aba do app, até você recarregá-la ou fechá-la. Ao reabrir a análise, ela lê tudo de novo por trás para conferir se há novidades. Nada é gravado no app.
- Grupos, datas destacadas e preferências da análise ficam no armazenamento local da extensão, neste navegador. Não sincronizam entre dispositivos. Grupos, datas destacadas, tag escolhida e tags fora do diário médio são separados por conta do app: duas pessoas no mesmo navegador não veem as escolhas uma da outra.
- As combinações ficam no armazenamento do Chrome (`chrome.storage.sync`, chave `adbBundles`), com o nome e o identificador de cada tag. Acompanham o seu perfil do Chrome, não a sua conta no app.
- Seus dados não são enviados para lugar nenhum além do próprio app. Detalhes em [PRIVACY.md](PRIVACY.md).
- Trocar de instalação manual para a da Chrome Web Store (ou mover a pasta da instalação manual) começa com a lista de combinações vazia: o Chrome guarda os dados por instalação.

## Limitações conhecidas

- **Uma tag criada durante um lançamento não entra na lista daquele lançamento.** O app carrega a lista de tags uma vez, quando o formulário abre. A tag nova aparece, e passa a valer nas combinações, a partir do próximo lançamento.
- **O app marca sozinho a tag criada dentro de um lançamento.** É o comportamento do próprio app.
- **A análise depende da API do app.** Se o app mudar o formato das respostas, a análise mostra um erro até o código ser atualizado. Falhas passageiras (rede, servidor, pedidos demais) ela resolve sozinha, tentando de novo. Se a sessão expirar, recarregue o app.
- **Contas muito grandes demoram.** O app entrega 100 movimentações por vez: 10 mil levam alguns segundos, 50 mil podem passar de meio minuto.
- **Depende das telas do app.** A extensão encontra botões e campos pelo texto e pelos rótulos de acessibilidade (por exemplo "Selecionar tag", "Nova tag", "salvar"). Se o app mudar esses textos, partes da extensão param de funcionar até o código ser atualizado.

## Desenvolvimento

| Arquivo | Conteúdo |
|---|---|
| `manifest.json` | Nome, versão, permissões (`storage`, `alarms`, `idle` e, opcional, `notifications`), o site onde roda e as páginas da análise acessíveis ao app |
| `tag-ids.js` | Roda no contexto da própria página e copia o identificador de cada tag para a linha, onde o `bundles.js` o lê |
| `save-and-add.js` | salvar e adicionar outro |
| `installments.js` | número de parcelas digitável, pelos botões - e + do próprio app |
| `bundles.js` | combinações, gerir combinações, estados vazios, dicas, confirmação de apagar |
| `notifications.js`, `background.js`, `notify-permission.*` | o aviso das saídas do dia: a opção e a cópia local, o alarme das 07:00 e o pedido de permissão |
| `columns.js` | nos saldos, as tooltips dos títulos das colunas, dos valores e dos dias, o botão de colapsar ou expandir tudo e a borda esquerda fixa ao colapsar ou expandir |
| `toast-close.js` | o X que fecha os avisos do app |
| `tag-analysis.js` | item "análise" no menu lateral; busca tags, movimentações e previsão de diário na API do app e as entrega à página da análise |
| `whats-new.js` | aviso de que o menu tem a página "análise" e de que ela vem da extensão. Aparece até 3 vezes, em dias diferentes, até a pessoa abrir a análise |
| `tag-analysis/` | a página da análise, carregada num iframe da extensão: `page.html`, `page.js` (início e análise de tag), `overview.js` (análise geral), `export.js` (menu exportar, Excel e CSV), `shared.js` (peças das duas), `loading.js` (carregamento), os `.css` e a página de impressão do PDF (`print.html`, `print.js`) |
| `icons/` | Ícone da extensão em 16, 48 e 128 px |
| `store-assets/` | Imagens da Chrome Web Store: `screens.html` e `icon.html` são as fontes, `render.sh` gera os PNG em `store-assets/out/` e `icons/`. `demo.html` é a página de análise com uma conta fictícia em R$ (`demo-data.js`), gerada por `demo.py`: abra no Chrome para tirar capturas. `listing.md` tem o texto da loja; `archive/` guarda as imagens das versões anteriores |
| `scripts/package.sh` | Gera o zip para a Chrome Web Store em `dist/` |
| `scripts/package-firefox.sh` | Gera a versão para Firefox em `dist/`, com o mesmo código e um manifesto derivado do `manifest.json` |

Sem build e sem dependências: JavaScript puro, carregado direto pelo Chrome.

Para publicar uma versão: atualize `version` no `manifest.json`, registre a mudança no [CHANGELOG.md](CHANGELOG.md) e rode:

```sh
sh scripts/package.sh
```

## Licença

[MIT](LICENSE).
