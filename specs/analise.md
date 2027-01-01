# análise

O que faz: [README, item 5](../README.md#o-que-ela-faz).

- **Código:** `tag-analysis.js` (menu e leitura), `tag-analysis/` (a página, em um iframe)
- **Dados salvos:** Chaves `tagdash.*`, no `localStorage` da página da extensão. `groups`, `win`, `dmsem` e `sel` levam o identificador da conta.
- **Testes:** `1-numeros` (calculadora independente), `2-falhas`, `4-relogio-tela`, `7-graficos`, `11-esc`. À parte: `5-volume`

## Não pode quebrar

- Só lê. A página não faz pedido nenhum: recebe tudo do `tag-analysis.js` por `postMessage`.
- As contas são as do app: custo de vida = saídas + diários + cartão + previsão de diário dos dias que faltam; economizado = economias / entradas.
- As configurações avançadas das tags ("calcular" ou "ignorar") valem em cada conta.
- A API não diz quantas movimentações existem: a leitura só termina em uma página vazia.
- Falha passageira é tentada de novo; sessão expirada, não.
- Esc fecha o que está aberto na análise e nunca sai dela.
