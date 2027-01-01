# Atalhos para o app do breno: acordo de trabalho

Leia primeiro. É o único arquivo que toda sessão precisa ler. Menos de 100 linhas.

## O que é

Extensão não oficial, para Chrome e Firefox, que acrescenta atalhos, análise e simulações ao app do breno (`web.appdobreno.com.br`). JavaScript puro, sem build e sem dependências. **Este repositório é público.**

## Onde está cada coisa

| Caminho | O que tem | Regra |
|---|---|---|
| `README.md` | Manual de quem usa e mapa técnico dos arquivos | O que cada função faz está aqui. Não repita em outro lugar |
| `specs/` | Por função: código, dados, o que não pode quebrar, testes | Só o que existe hoje. Leia a da função antes de mexer nela |
| `design-system/` | Ícones, botões, cores e letra | Leia antes de qualquer mudança visível |
| `changes/` | O que está proposto e ainda não foi feito | Uma pasta por mudança; sai daqui quando é feita |
| `CHANGELOG.md` | O que mudou em cada versão, para quem usa | Toda mudança visível entra |
| `PRIVACY.md` | O que é lido, guardado e enviado | Muda junto com o código que muda isso |
| `tests/` | A suíte, com o app real e a API simulada | `tests/README.md` |
| `*.js`, `tag-analysis/`, `manifest.json` | A extensão | Ficam onde estão (ver abaixo) |
| `store-assets/`, `scripts/` | Loja e empacotamento | |

**Os arquivos da extensão ficam na raiz.** Instalada a partir da pasta, a extensão tem o identificador ligado ao caminho do `manifest.json`: mudar de lugar apaga, para quem a usa assim, as combinações e os cenários salvos.

## Como trabalhar

1. Leia a spec da função e, se algo aparece na tela, o `design-system/README.md`.
2. Tamanho decide o papel. **Pequena** (texto, correção): faça. **Média** (comportamento novo): `changes/{nome}/proposta.md`, aprovada antes do código. **Com tela nova:** protótipo em HTML aprovado antes.
3. Escreva ou ajuste o teste, mude o código, rode a suíte.
4. Atualize no mesmo commit o que a mudança tocou: spec, README, CHANGELOG, PRIVACY, catálogo do design system.
5. Ao entregar, diga o que mudou, o que foi reaproveitado do design system e o que não foi testado.

Achado fora do pedido: aponte, não corrija junto.

## Regras que não se quebram

1. **Só um pedido nosso grava no app:** "criar no app", nas simulações, sempre depois de confirmar. Os outros pedidos só leem, e os formulários são salvos pelo botão do próprio app.
2. **Nunca repetir sozinho um pedido que grava.** Sem resposta, diga à pessoa para conferir: repetir pode criar duas vezes.
3. **Nada sai do navegador** além dos pedidos à API do próprio app. Sem analytics, sem servidor, sem script de fora.
4. **A sessão do app é lida na hora e nunca guardada.**
5. **Chaves salvas são para sempre.** Não renomeie nem mude o formato de uma chave sem migrar quem já tem dados. Lista em `specs/README.md`.
6. **O que é de uma conta fica separado por conta.** Duas pessoas podem usar o mesmo navegador.
7. **A tela é do app (React).** Não reescreva os elementos dele: acrescente os nossos, marque com `data-adb-*` e desenhe por CSS. Identificadores nossos começam com `adb`.
8. **Ache os elementos pelo texto e pelo rótulo de acessibilidade**, nunca pelas classes geradas do app.
9. **Permissão nova só com aprovação do dono.** Ela aparece para quem já tem a extensão.
10. **Nada pessoal no repositório:** nomes, valores, tags ou capturas de uma conta de verdade. O código do app baixado para testar fica em `tests/app/`, fora do git.

## Convenções

- Comentários do código em inglês; textos da tela, documentação e testes em português do Brasil.
- Textos da extensão em minúsculas, como no app. "o diário", nunca "a diária".
- Datas em texto `AAAA-MM-DD`, no fuso da pessoa. Nunca `toISOString()` para saber que dia é hoje.
- Cada arquivo de conteúdo é uma função fechada, `(() => { ... })()`. A ordem de carga está no `manifest.json`.
- Arquivo novo da extensão entra no `manifest.json` e na lista de `scripts/package.sh`.

## Testes

```sh
cd tests && npm install && npm run navegador   # só na primeira vez
npm run app                                    # baixa o código público do app, sem login
npm test                                       # tudo; sai com erro se algo falhar
node 0-design-system.mjs                       # instantâneo: ícones e cores
```

Nunca apague, pule ou afrouxe um teste para ele passar. Falhou sem você ter mexido: o app pode ter mudado. Rode `npm run app` e confira.

## Só com o sim do dono

Enviar para o GitHub (`push`), juntar em `main`, mudar `version`, gerar os pacotes de uma versão, publicar nas lojas, pedir permissão nova, e qualquer mudança visível que não foi pedida.
