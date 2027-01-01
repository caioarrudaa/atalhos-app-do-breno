# Política de privacidade

**Atalhos para o app do breno**, para Chrome e Firefox, não vende seus dados e não os envia para nenhum servidor próprio ou de terceiros. O que ela lê é usado só no seu navegador, para as funções da extensão.

Na Chrome Web Store, isso é declarado como informações financeiras (suas movimentações, na análise e nas simulações, e seus saldos, nas simulações), informações de autenticação (a sessão que o app já guarda no seu navegador, usada só para consultar o próprio app e nunca guardada pela extensão) e conteúdo do site (os textos das telas do app). A loja pede essa declaração mesmo quando os dados não saem do seu computador.

- **O que lê:**
  - os textos e rótulos das telas do app do breno, e o identificador interno de cada tag na lista de tags, apenas para posicionar botões e marcar tags;
  - na **análise**, suas tags, suas movimentações (data, tipo, descrição, valor e tags) e os dados da sua conta no app, de onde a extensão usa só a previsão de diário por dia e o identificador interno da conta. São buscados na API do próprio app (`api.appdobreno.com.br`) com a sessão que o app já guarda no seu navegador. São só leituras: a análise nunca cria, altera ou apaga nada no app;
  - nas **simulações**, os saldos e os totais por dia dos meses do horizonte, as movimentações do dia que você abre (tipo, descrição, valor e tags), suas tags, seus cartões cadastrados (nome, dia de fechamento e de vencimento) e a previsão de diário, da mesma API e com a mesma sessão.
- **O que grava no app:** só o que você confirma ao criar no app, nas simulações: uma movimentação, as de um dia ou as do cenário inteiro, cada uma com a data, o tipo, a descrição, o valor, as tags e a repetição que você escolheu. A extensão nunca altera nem apaga movimentações por esse caminho.
- **O que guarda:**
  - no armazenamento da extensão (`storage.sync`): as combinações de tags (nome e identificador interno de cada tag), a moeda escolhida e a sua resposta aos avisos de novidade, o da análise, o do horizonte e o dos cenários (se já abriu, quantas vezes adiou e o dia da última), e se você já criou o primeiro cenário. O Chrome ou o Firefox podem sincronizar esse armazenamento entre os seus dispositivos se a sincronização estiver ativa no seu navegador;
  - no armazenamento local do site: a largura do painel de movimentações;
  - no armazenamento local da extensão, só neste navegador: os grupos de "por tags", as datas destacadas por tag e as preferências da análise (tag escolhida, período e datas personalizadas, ordem das listas, tags fora do diário médio, opções dos gráficos). O que depende das suas tags é guardado com o identificador interno da sua conta no app, para não misturar duas contas no mesmo navegador. Ao exportar PDF, a análise visível passa direto para a aba de impressão, na memória do navegador, sem ser gravada.
  - também só neste navegador: os cenários das simulações (nome, e a data, o tipo, a descrição, o valor, as tags, a repetição e, em gasto com cartão, o nome do cartão e o dia da compra de cada movimentação simulada, e a previsão de diário simulada por mês), separados pelo identificador interno da sua conta. Os saldos, os totais e as movimentações lidos para a simulação ficam só na memória da aba. "exportar" salva um cenário em uma planilha, com os saldos de cada mês, ou em PDF, com os saldos de cada dia, onde você escolher. O arquivo é seu e a extensão não o envia. Para o PDF, o cenário passa direto para a aba de impressão, na memória do navegador, sem ser gravado; "importar" lê só os arquivos que você escolher.
  - Ao exportar Excel ou CSV, o arquivo é montado no seu navegador e salvo nos seus downloads, com as movimentações do período. Ele é seu: a extensão não guarda cópia nem o envia. Se você o enviar a outra pessoa ou a uma IA, vale a política de quem recebe.
  - com o aviso **saídas do dia** ligado (começa desligado), no armazenamento local da extensão, só neste navegador: data, descrição e valor das saídas dos próximos 30 dias, lidas da API do próprio app. Desligar o aviso ou sair da conta apaga essa cópia na próxima vez que o app é aberto. O horário escolhido também fica guardado neste navegador. O **lembrete do diário** não lê nem guarda movimentações: só se está ligado, o horário e o dia do último aviso. O texto do aviso aparece na tela do computador.
  - Fora isso, as movimentações em si não são guardadas: ficam só na memória da aba do app, para a análise reabrir na hora, até você recarregar ou fechar a aba.
- **Para onde envia:** seus dados não saem do seu navegador, a não ser nas requisições ao próprio app descritas acima.
- **Terceiros:** nenhum. A fonte da análise (DM Sans) vem dentro da extensão, e a extensão não usa analytics nem anúncios. O PDF exportado traz um link para a página da extensão na Chrome Web Store, que só abre se você clicar.
- **Onde roda:** apenas em `https://web.appdobreno.com.br/*`.
- **Permissões pedidas:** `storage`, para guardar as combinações, a moeda, a resposta aos avisos de novidade e as notificações; `alarms`, para tocar nos horários escolhidos; `idle`, para saber se há alguém usando o computador e só então mostrar o aviso (nada disso é guardado); e `notifications`, opcional, pedida só quando você liga um dos avisos.

Para apagar tudo, remova a extensão na página de extensões do navegador.

Contato: atalhosappdobreno@caioarruda.com.

Última atualização: 2026-12-30.
