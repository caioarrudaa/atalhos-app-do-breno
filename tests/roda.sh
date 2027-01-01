#!/bin/sh
# roda.sh [parte...]: cada parte é "arquivo[:argumento]". Sem partes, roda a suíte toda (menos volume e PDF gigante).
# 4 por vez (N=2 muda). Mostra só as falhas e o total de cada uma, e sai com erro se alguma falhar.
cd "$(dirname "$0")" || exit 1; mkdir -p out
[ $# -gt 0 ] || set -- 0-design-system 1-numeros 2-falhas:a 2-falhas:b 2-falhas:b2 2-falhas:c 2-falhas:d 2-falhas:e 3-export 4-relogio-tela:relogio 4-relogio-tela:tela \
  7-graficos:eixo 7-graficos:eco 8-papel 9-aviso 10-parcelas 11-esc 12-saidas 13-manter 14-colunas 15-simulacoes 16-horario-app 17-aviso-cenarios 18-pdf-cenario 19-janela-do-dia 20-botoes
printf '%s\n' "$@" | xargs -P "${N:-4}" -I{} sh -c 'p={}; f=${p%%:*}; a=; case $p in *:*) a=${p#*:};; esac; l="out/log-$f-$a.txt"; node "$f.mjs" $a > "$l" 2>&1; echo $? > "$l.fim"'
mal=0
for p in "$@"; do f=${p%%:*}; a=; case $p in *:*) a=${p#*:};; esac; l="out/log-$f-$a.txt"; c=$(cat "$l.fim"); rm -f "$l.fim"
  echo "== $p$([ "$c" = 0 ] || echo "  FALHOU")"; grep -v '^  ok' "$l" | grep -v '^$' | cut -c1-420; [ "$c" = 0 ] || mal=$((mal + 1)); done
echo; [ "$mal" = 0 ] && echo "tudo passou" || { echo "$mal parte(s) com falha"; exit 1; }
