# Política de privacidade

**Atalhos para o app do breno** não coleta, não vende e não envia seus dados para nenhum servidor próprio ou de terceiros.

- **O que lê:**
  - os textos e rótulos das telas do app do breno, e o identificador interno de cada tag na lista de tags, apenas para posicionar botões e marcar tags;
  - na **análise de tag**, suas tags e movimentações (data, tipo, descrição, valor e tags), buscadas na API do próprio app (`api.appdobreno.com.br`) com a sessão que o app já guarda no seu navegador. São só leituras: a extensão nunca cria, altera ou apaga nada no app por esse caminho.
- **O que guarda:**
  - em `chrome.storage.sync`: as combinações de tags (nome e identificador interno de cada tag) e a moeda escolhida. O Chrome pode sincronizar esse armazenamento entre os seus dispositivos se a sincronização estiver ativa no seu perfil;
  - no armazenamento local do site: a largura do painel de movimentações;
  - no armazenamento local da extensão, só neste navegador: os grupos de "por tags", as datas destacadas por tag e as preferências da análise (tag escolhida, período, opções do gráfico). Ao exportar PDF, uma cópia da análise visível fica ali por instantes e é apagada assim que a página de impressão abre.
  - As movimentações em si não são guardadas: ficam só na memória da página da análise enquanto ela está aberta.
- **Para onde envia:** seus dados não saem do seu navegador, a não ser nas requisições ao próprio app descritas acima. A extensão não usa analytics nem anúncios.
- **Terceiros:** a página da análise carrega a fonte DM Sans do Google Fonts (`fonts.googleapis.com`), o que faz o seu navegador pedir a fonte ao Google. Nenhum dado seu vai junto. O PDF exportado traz um link para a página da extensão na Chrome Web Store.
- **Onde roda:** apenas em `https://web.appdobreno.com.br/*`.
- **Permissão pedida:** `storage`, para guardar as combinações e a moeda.

Para apagar tudo, remova a extensão em `chrome://extensions`.

Última atualização: 2026-12-20.
