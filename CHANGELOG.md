# Changelog

## 1.17.0, 2026-12-31

- **Saídas do dia:** em configurações, "notificações" liga um aviso com as saídas previstas para hoje, no horário que você escolher (07:00 no começo). Começa desligado, e a permissão de notificações só é pedida quando você liga. O navegador precisa estar aberto; se abrir depois do horário, o aviso chega logo. Se no horário o computador estiver dormindo, bloqueado ou parado, o aviso espera você voltar e a tela terminar de desbloquear. Sem os dados do app, ou se algo falhar, tenta de novo no mesmo dia. Novos `notifications.js`, `background.js` e `notify-permission.html`.
- **Lembrete do diário:** um segundo aviso, com interruptor e horário próprios (19:00 no começo), lembra todos os dias de adicionar as movimentações do diário. Dá para ligar um, o outro ou os dois. Não lê nem guarda nenhuma movimentação.
- Com o aviso das saídas ligado, a extensão guarda neste navegador a data, a descrição e o valor das saídas dos próximos 30 dias. Desligar apaga. Novas permissões: `alarms` e `idle`; `notifications` é opcional.
- **Simulações:** no horizonte, até 3 cenários com movimentações que só existem na simulação. Um clique no dia abre uma janela para adicionar movimentações, com tipo, valor, descrição, cartão e vencimento da fatura, tags e repetição, e para mudar a previsão de diário só daquele mês. A tabela mostra os saldos simulados, marca os dias com simulação e termina com a diferença de cada mês para o saldo atual. O topo mostra o menor saldo e os dias no vermelho, do atual para o cenário, e um botão sincroniza com o app. Dá para criar no app, depois de confirmar, uma movimentação, todas as do dia ou o cenário inteiro. A janela do dia também mostra, em entradas, saídas, diário (com a previsão), cartão de crédito e economias, o que já está no app, em uma seção que abre e fecha; clicar em um deles abre as movimentações, só para consulta. No fim, a diferença entre os saldos, com um "i" que explica cada parte. Limpar tudo, renomear, excluir, exportar e importar. A janela do dia cresce com o conteúdo até um limite e depois rola. Novos `simulations.js` e `tag-analysis/xlsx.js`.
- **Exportar um cenário** em **PDF**, em A4 deitado, para ler e decidir em conjunto. A primeira página é um relatório do que o cenário ocasiona: o veredito, o menor saldo, os dias no mar vermelho, o saldo no fim, os meses que mais pesam, quanto falta para a planilha ficar no verde e o que foi simulado. A segunda traz o horizonte inteiro, dia a dia, com as cores do app. A terceira, o gráfico do saldo e o mês a mês. Ou em **Excel**, para importar de volta. O menu abre ao lado do ícone, sobre a lista de cenários. Os ícones são os mesmos da análise. Novos `tag-analysis/scenario.html` e `tag-analysis/icons.js`.
- Dois avisos apresentam as **simulações**: um no menu, que leva ao horizonte, e outro dentro do horizonte, na lista de cenários, que mostra em 4 passos como criar o primeiro e destaca "novo cenário" ao abrir a lista. Cada um aparece até 3 vezes, em dias diferentes, até você abrir o que ele mostra. Quem já abriu a análise não vê de novo o aviso dela.
- Ao criar o primeiro cenário, uma janela explica que ele fica salvo só neste navegador, e não no app do breno, e como levar para outro: exportar em Excel e importar lá. Ao fechar, o dia de hoje fica em destaque na tabela, com "clique aqui para simular", até o primeiro clique em um dia.
- As combinações de tags aparecem também na janela de tags das simulações: aplicar, criar e apagar. No tema escuro, a seção e o "gerir combinações" seguem as cores do app.
- "salvar e adicionar outro" mantém sempre a **data** do lançamento anterior. Descrição e tags continuam só com a opção marcada.
- Depois de editar ou adicionar pelo painel de movimentações, a lista volta para o ponto em que estava, em vez de ir para o topo.
- Ao voltar da página de detalhes de uma movimentação, o painel reabre no mesmo dia, no mesmo tipo e no mesmo ponto da lista, com a busca.
- Os avisos do app na base da tela ("movimentação salva!" e outros) ganham um **X** para fechar. Novo `toast-close.js`.
- Nos saldos, passar o mouse no título de uma coluna mostra "Colapsar coluna" ou "Expandir coluna", e no valor de uma célula, "Ver movimentações de…", com a coluna e o dia. Nos totais do mês, "Ver total de…". No dia, "Marcar dia como ✅" ou "Remover ✅ do dia". Um botão no canto direito do topo colapsa ou expande todas as colunas. Ao clicar no título, a borda esquerda da coluna fica parada e só a direita se move. Novo `columns.js`.
- Na análise, o aviso de novidades ficou mais claro e o botão é **atualizar**, com texto branco.
- O puxador que alarga o painel de movimentações não fica mais por cima do "adicionar" e das outras janelas do app.
- **Visual:** apagar, fechar, adicionar, buscar e as setas usam os mesmos ícones do app, em toda a extensão, e editar é sempre o mesmo lápis, e o botão de colapsar todas as colunas ficou igual aos botões do horizonte e da análise.
- **Firefox:** exportar a análise em PDF voltou a funcionar. A página abria vazia, com "nada para exportar". Os PDFs também saem sem o cabeçalho e o rodapé do navegador, que mostravam o endereço da extensão.

## 1.16.0, 2026-12-28

- **Parcelas digitáveis:** em "parcelado", o número de parcelas agora é um campo. Digite de 2 a 99 (os limites do app) ou continue usando o - e o +. Vale também para uma repetição com "número de repetições". Novo `installments.js`.
- Esc na análise não volta mais para a página anterior: fecha só o que estiver aberto dentro dela.
- O gráfico "entradas e custo de vida" mostra o símbolo do balanço ao lado dos valores, como em "economizado e balanço por mês".
- Novas imagens da Chrome Web Store, com a análise e uma conta fictícia em R$ (`store-assets/demo.html`).
- Novo item **análise** no menu lateral, abaixo de "tags". Abre em uma **análise geral** do período: balanço, economizado, custo de vida e diário médio, com os gráficos mês a mês e as movimentações por tag. Um clique em uma tag abre a análise dela, no mesmo período.
- Custo de vida e balanço contam a previsão de diário dos dias que faltam, lida do app. Os cálculos seguem as configurações avançadas de cada tag no app ("calcular" ou "ignorar"). No filtro do diário médio, basta uma tag desmarcada para a movimentação sair, e a janela destaca essa regra.
- **diário médio** com as tags que você quiser: desmarque as que não fazem parte do seu dia a dia, em cartão e gráfico. A escolha fica salva. O gráfico compara cada mês com a média do período e com o diário previsto (a sua previsão de diário no app), que também fica sempre visível no cartão.
- **período personalizado**, com data de início e de fim, nas duas páginas. As datas são digitadas ou escolhidas em um calendário próprio, em português e no tema do app, com dois meses lado a lado.
- **ordenar** grupos e tags por maior valor ou ordem alfabética. A barra "grupos" e o título do grupo ficam fixos ao rolar a lista.
- Funciona com mais de uma conta no mesmo navegador: ao trocar de conta, a análise lê os dados de novo e usa os grupos e as escolhas daquela conta.
- Em um período que ainda não começou, o cartão do diário médio mostra o diário previsto e avisa que o cálculo não está completo.
- Quem tem tags em "ignorar" vê no "i" de cada cálculo o que fica fora. A performance segue a configuração própria dela em cada tag.
- Explicações no "i" dos cálculos e gráficos, com os ícones do app, e nova tela de carregamento.
- Leitura que aguenta contas grandes e rede ruim: se o app falha, demora ou pede uma pausa, a análise espera e tenta de novo sozinha. Se ainda assim parar, "tentar de novo" continua de onde estava. Lê até a última movimentação, sem limite de quantidade.
- Ao reabrir, a análise mostra na hora o que já tinha lido e confere por trás se há novidades. Se houver, a tela se atualiza; se você já estiver mexendo nela, um aviso deixa você escolher quando.
- Se "atualizar" falhar, os dados que já estavam na tela continuam nela, com a hora da leitura.
- No gráfico do economizado, um mês quase sem entradas (R$ 0,01 de rendimento, por exemplo) não achata os outros: a barra aparece com um corte e o valor fica no tooltip.
- **análise de tag**: veja o custo dela (saídas + diários + gastos com cartão), o que já foi pago e o que ainda vem, mês a mês, e as outras tags das mesmas movimentações.
- Filtro de período no topo (mês, trimestre, semestre, ano, todo o período ou personalizado) com setas para o período anterior e o seguinte. Vai até o fim do ano que vem, o último dia que a análise lê. "todo o período" inclui o que já está lançado para o futuro, nas duas páginas.
- Gráfico mês a mês com a média do período e a variação de um mês para o outro (aumento em vermelho, redução em verde), cada um ligado ou desligado por checkbox; valores na vertical quando o gráfico está cheio.
- Usa a moeda escolhida nas configurações da extensão e mostra um carregamento no tema do app.
- **destacar período**, recolhível: datas digitadas em dd/mm/aaaa (ou pelo calendário), salvas por tag neste navegador até clicar em limpar; mostra o custo durante o período, por dia, e o que veio depois.
- **por tags** com grupos próprios: o lápis abre "gerir grupos", onde você cria grupos (como "contas e cartões") e escolhe o grupo de cada tag. Cada grupo vira uma seção; o resto vai para "tags sem grupo". Guardado no navegador, separado por conta do app.
- **exportar**, em um menu com três formatos, nas duas páginas e no período escolhido:
  - **PDF**: abre a impressão do navegador com o que está visível na análise, em tema claro, com cabeçalho (período, data e, na análise de tag, a tag) e sem os controles.
  - **Excel**: abas leia-me, resumo, por mês, tags e movimentações, com fórmulas nos totais e a explicação de cada conta, para uma pessoa ou uma IA entender sem conhecer o app.
  - **CSV**: só as movimentações, para importar em outra ferramenta. Abre em colunas no Excel e no Google Planilhas em português (ponto e vírgula entre colunas, vírgula decimal), e uma descrição que começa com "=", "+", "-" ou "@" não vira fórmula.
  - Excel e CSV mostram, em cada movimentação, se ela está em "calcular" ou "ignorar" em saldos, performance, economizado, custo de vida e diário médio, com os nomes do app. As tags vêm separadas por ponto e vírgula, e o Excel usa as cores do app nos tipos e nas tags.
- Média e variação ficam no menu **opções** do gráfico; o valor da média aparece ao lado do título e no tooltip.
- **Lê dados do app:** chama a API do próprio app com a sessão aberta no navegador para buscar tags, movimentações e a previsão de diário. Não grava nada no app e não envia nada para fora.
- Com a análise aberta, o menu lateral do app expande e recolhe normalmente, só "análise" fica em destaque, e as janelas da análise escurecem a tela inteira.
- Um aviso mostra o item "análise" no menu e explica que a página vem da extensão, não do app do breno. "agora não" adia para outro dia, até 3 vezes. Quem abre a análise não vê mais o aviso.
- Novos `tag-analysis.js`, `whats-new.js` e `tag-analysis/` (página carregada num iframe da extensão).

## 1.15.1, 2026-12-22

- Abaixo de "salvar e adicionar outro", a opção "manter descrição e tags ao salvar e adicionar outro". Marcada, o formulário seguinte já abre com a descrição e as tags da movimentação que acabou de ser salva e o cursor no valor. Continua assim até você desmarcar ou fechar o formulário. Marcar não muda nada no formulário aberto: vale a partir do próximo. Acompanha a cor do tipo.
- Menos espaço entre as tags e o botão "adicionar …".

## 1.15.0, não publicada

- O botão "salvar e adicionar outro" acompanha a cor do tipo quando você troca o tipo com o formulário aberto (diário, entrada, saída).
- Painel de movimentações mais largo: arraste a alça na borda esquerda até o dobro da largura. Duplo clique volta ao normal. A largura fica salva.
- Tags no painel terminam em "…" sem cortar dos dois lados, usam o espaço livre da linha e mostram o nome completo ao passar o mouse. O título ganha o espaço que sobra ao lado do valor.
- Busca no painel, abaixo do filtro de tipo: procura por título, tag ou valor, mantém o texto ao trocar de dia ou mês e limpa ao fechar. O cursor já abre na busca.
- Busca sem resultado mostra um "+" que abre o adicionar na categoria do painel, com o texto buscado como título.
- Esc fecha uma camada por vez, sem salvar: "nova tag", "gerir combinações" (volta para as tags), as listas de tags, "mudar para", "repetir" e data, e por fim o formulário. No painel, fecha primeiro o "mostrar" e depois o painel. O X do formulário mostra "fechar (Esc)".
- As tags no formulário de adicionar e editar ganham o mesmo ajuste do painel: alinhadas à esquerda, ocupando o espaço da linha e terminando em "…" só quando não cabem.
- Corrigido: na busca de tags, marcar a única tag encontrada fazia aparecer "nenhuma tag encontrada". A tag marcada passa a contar como encontrada, e as combinações também a reconhecem.
- Configurações ganham "moeda": real (R$), dólar ($), euro (€) ou libra (£). Só troca o símbolo na tela da versão web, sem conversão, e pede confirmação.
- Novos `side-panel.js` e `currency.js`.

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
