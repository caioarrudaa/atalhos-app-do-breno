# Texto da Chrome Web Store, 1.17.0

## Descrição curta (até 132 caracteres; vem do `manifest.json`)

Extensão não oficial para o app do breno: análise com gráficos, busca, lançamentos em sequência e combinações de tags.

## Descrição

Atalhos para o app do breno mostra para onde vai o seu dinheiro e deixa o app mais rápido de usar.

NOVO: página de análise
Um item "análise" no menu do app abre o seu período em uma página: balanço, economizado, custo de vida e diário médio, com gráficos mês a mês. Escolha mês, trimestre, semestre, ano ou as datas que quiser.

Quanto custou aquela viagem? Clique em uma tag e veja o total, o que já foi pago, o que ainda vem e em que meses o dinheiro saiu. Marque as datas da viagem e separe o que foi gasto durante e depois.

Leve com você. Exporte a análise em PDF, Excel ou CSV.

Ache qualquer gasto em segundos. A busca no painel de movimentações procura por título, tag ou valor e continua quando você troca de dia ou de mês. Não achou? Um "+" abre o lançamento já com o nome que você digitou.

Lance vários gastos seguidos. "Salvar e adicionar outro" já abre o próximo lançamento e, se você quiser, com a mesma descrição e as mesmas tags, só esperando o valor. As combinações marcam todas as tags com um clique. E o número de parcelas agora pode ser digitado.

Leia tudo sem esforço. Arraste a borda e deixe o painel até duas vezes mais largo, com títulos e tags inteiros.

Simule antes de decidir. No horizonte, crie até 3 cenários, adicione movimentações que ainda não existem, mude a previsão de diário de um mês e veja como cada mês fica. Gostou? Crie no app sem digitar de novo. Quer decidir em conjunto? Exporte o cenário em PDF, com o resumo e o horizonte inteiro em uma página.

Use a sua moeda. Mora fora do Brasil? Escolha real (R$), dólar ($), euro (€) ou libra (£). Só o símbolo muda na tela, nenhum valor é convertido.

Extensão não oficial, sem relação com o app do breno. A análise e as simulações leem suas tags, movimentações e saldos do próprio app, com a sua sessão, e fazem as contas no seu navegador. Nada é enviado para fora.

## O que há de novo na 1.17.0

Simulações no horizonte: até 3 cenários, com o efeito em cada dia e em cada mês, para exportar em PDF ou Excel. Dois avisos opcionais, cada um no horário que você escolher (em configurações > notificações): as saídas previstas para o dia e um lembrete para adicionar o diário. E o puxador do painel não cobre mais as janelas do app.

## Imagens, na ordem

`out/screenshot-1.png` a `out/screenshot-5.png`, `out/promo-small-440x280.png` (bloco pequeno) e `out/promo-marquee-1400x560.jpg` (banner).

## Aba Privacidade

**Único propósito**

Deixar o app do breno mais rápido de usar e mais fácil de entender: lançar movimentações com menos cliques, encontrar e ler as movimentações com mais facilidade e ver uma análise delas, com totais e gráficos por período e por tag.

**Justificativa de storage**

Guardar, no navegador do usuário, as combinações de tags que ele cria, a moeda escolhida nas configurações e a resposta ao aviso da página nova (se já abriu a análise ou quantas vezes adiou). Com o aviso das saídas ligado, também a data, a descrição e o valor das saídas dos próximos 30 dias, só neste navegador. Também se cada aviso está ligado e o seu horário. Também os cenários de simulação que ele cria no horizonte, só neste navegador. Fora isso, as movimentações não são guardadas.

**Justificativa de alarms**

Tocar uma vez por dia, no horário escolhido pelo usuário, cada um dos dois avisos opcionais: as saídas previstas e o lembrete para adicionar o diário.

**Justificativa de idle**

Saber se o computador está em uso no momento do aviso. Se estiver dormindo, bloqueado ou parado nessa hora, o aviso espera a pessoa voltar. O estado não é guardado nem enviado.

**Justificativa de notifications (opcional)**

Mostrar esses dois avisos. Só é pedida quando o usuário liga um deles em configurações.

**Justificativa de permissão do host**

A extensão só funciona nas telas do app do breno: adiciona botões, opções e o número de parcelas digitável ao formulário de lançamento, combinações à lista de tags, busca e ajuste de largura ao painel de movimentações, a escolha de moeda às configurações, as simulações ao horizonte de saldos e a página "análise" ao menu. O script tag-ids.js roda no contexto da página apenas para ler o identificador de cada tag, para que as combinações sobrevivam a renomeações. A análise lê as tags, as movimentações e a previsão de diário do usuário na API do próprio app (api.appdobreno.com.br), com a sessão já aberta no navegador. As simulações leem os saldos e os totais por dia, as movimentações do dia aberto, as tags, os cartões e a previsão de diário na mesma API. São só leituras, e os cálculos são feitos no navegador. A única gravação é criar no app uma movimentação simulada, quando o usuário clica em "criar no app" e confirma. A extensão não roda em nenhum outro site e não envia dados a nenhum outro servidor.

**Uso de dados:** marcar informações financeiras e de pagamento, informações de autenticação e conteúdo do site. As três declarações finais continuam marcadas.

## Instruções de teste (até 500 caracteres)

Runs only on web.appdobreno.com.br, a paid personal finance app, so no test account can be provided. Demo video: https://cap.so/s/7hh11sypdxghzm0. New: "análise" in the side menu reads the user's own tags and entries from the app's API (read only, existing session) and draws charts locally; nothing is sent elsewhere. Add form: save and add another, typed installments. Tags: saved combinations. Day panel: search, resize. Settings: currency symbol. Horizonte: what-if scenarios. See screenshots.
