# notificações

O que faz: [README, item 6](../README.md#o-que-ela-faz).

- **Código:** `notifications.js` (opções e cópia das saídas), `background.js` (alarmes), `notify-permission.*`
- **Dados salvos:** `storage.local`: `adbNotify`, `adbNotifyDaily` (ligado e horário) e `adbDue` (saídas dos próximos 30 dias).
- **Testes:** `12-saidas`, `16-horario-app`

## Não pode quebrar

- Os dois avisos começam desligados. A permissão só é pedida ao ligar o primeiro.
- `background.js` não faz pedido nenhum nem conhece a sessão: lê só a cópia `adbDue`.
- Desligar o aviso das saídas, ou sair da conta, apaga a cópia.
- O lembrete do diário não lê movimentações.
- Com o computador parado ou bloqueado, o aviso espera a pessoa voltar.
