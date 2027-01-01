# Design system

A mesma ação tem o mesmo ícone, e o mesmo botão tem a mesma cara em qualquer tela. Este é o lugar para conferir antes de desenhar e a referência do que já existe. Para ver tudo, abra [`index.html`](index.html) no navegador.

## Antes de criar qualquer coisa na tela

1. **Procure a ação em [`catalogo.js`](catalogo.js).** Se ela está lá como `padrao`, use aquele ícone, a partir do lugar indicado em `pegar`. Não copie o desenho para outro arquivo.
2. **Procure o botão na tabela abaixo**, pelo lugar e pelo papel dele. Use as mesmas medidas.
3. **Use as variáveis de cor.** Cor escrita à mão só entre as fixas.
4. Não existe? Pergunte ao dono antes. Aprovado, inclua no catálogo ou na tabela **na mesma mudança**.

Ao entregar, diga o que foi reaproveitado e o que é novo. "Nada novo" é a resposta esperada.

## Ícones

- **Se o app tem um ícone para a ação, é o dele que vale**, em qualquer tela nossa, análise inclusive. Apagar, fechar, adicionar, buscar, marcado e setas são os do app. No catálogo, `doApp: true`, e o teste compara o desenho com o código do app.
- **Exceção, decidida pelo dono:** editar é o lápis com a linha embaixo (`UI_ICONS.edit`). O lápis do app, sem linha, é só para o campo de descrição (`UI_ICONS.write`).
- **Só quando o app não tem:** traço, `fill="none"`, `currentColor`, pontas redondas, em 24 por 24. É o caso de exportar, importar e atualizar.
- Para saber se o app tem, abra a tela dele ou procure o desenho em `tests/app/` (`npm run app`).
- **Tipos de movimentação:** sempre `TYPE_ICONS`, com a cor do tipo.
- Ícone usado em mais de um arquivo mora em `tag-analysis/icons.js`, o primeiro a carregar no app e na análise. No código, `UI_ICONS.edit(18)`, com o tamanho em pixels. No `page.html`, `<i data-icon="edit" data-size="18"></i>`.
- `uso: 'alinhar'` é dívida: está no código, mas a mesma ação já tem um padrão. Não copie. Hoje não há nenhum.
- Botão só com ícone tem `title` e `aria-label`.

## Botões

| Papel | Onde | Medidas | Referência |
|---|---|---|---|
| **Redondo, no cabeçalho** | à direita do título: atualizar, sincronizar, colapsar tudo | 32 px, ícone de 18, traço 2, borda 1 px de linha, cor apagada; ao passar o mouse, cor de texto e fundo suave | `.adb-s-sync` no app, `.hicon` na análise |
| **Com texto, no cabeçalho** | exportar | borda 1 px de linha, redondo, 13 px em negrito, cor apagada, ícone de 20 | `.exportpdf` |
| **Seletor** | período, cenário | 30 px de altura, borda 2 px, redondo, 16 px em negrito, seta "abre uma lista" | `.adb-s-pill`, `.ppill` |
| **Ação em uma linha** | editar, exportar, apagar em uma lista | 32 px, sem borda, ícone de 20, cor apagada; apagar fica vermelho ao passar o mouse | `.adb-s-line > .adb-s-icon` |
| **Item de menu** | exportar em PDF, novo cenário | 40 px de altura (48 com segunda linha), raio 8, 14 px em negrito, ícone de 20 | `.adb-s-act` |
| **Fechar** | canto de janela e de aviso | 32 px, sem borda, redondo | `.adb-s-x` |
| **Principal e secundário** | base de uma janela | 40 px de altura, raio 64, 16 px em negrito, largura toda | `.adb-s-main`, `.adb-s-plain` |
| **Criar no app** | só para o que grava no app | 30 px, borda 2 px e texto em laranja | `.adb-s-create` |

## Cores

| Papel | Nas telas do app | Na análise |
|---|---|---|
| Texto | `--color-text-primary` | `--text` |
| Texto apagado, ícone parado | `--color-text-muted` | `--muted` |
| Fundo | `--color-bg-surface` | `--bg` |
| Fundo ao passar o mouse, em botão redondo | `--color-bg-subtle` | `--subtle` |
| Fundo ao passar o mouse, no resto | `--color-bg-subtle` | `--hover` |
| Linha, borda fina | `--border-hairline` | `--line` |
| Foco do teclado | `--color-border-focus` | `--accent` |

As do app são dele e acompanham os dois temas sozinhas.

Fixas, iguais nos dois temas: laranja `#FF5917` (destaque e o que grava no app), entrada `#529952`, saída e apagar `#E62D2D`, diário `#EC4899`, economia `#84CC16`, cartão `#7C3AED`, branco sobre uma delas. As outras escritas à mão estão em [`cores.json`](cores.json): é uma lista para diminuir, nunca para crescer.

## Letra

DM Sans, 500 ou 700. Tamanhos: 12 (apoio), 13, 14 (padrão nas janelas), 16 (campos e botões), 20 (título da página), 24 (título de janela), 32 (número em destaque). Textos da extensão em minúsculas, como no app.

## O que confere isso sozinho

| Teste | Falha quando |
|---|---|
| `tests/0-design-system.mjs` (instantâneo) | aparece um ícone fora do catálogo, um ícone é copiado para mais um lugar ou surge uma cor nova escrita à mão |
| `tests/20-botoes.mjs` (no app real, claro e escuro) | o botão redondo do cabeçalho difere entre saldos, horizonte e análise, ou as ações de um cenário diferem entre si |

Medidas de outros botões, espaçamento e letra não têm teste: confira pela tabela e pela `index.html`.
