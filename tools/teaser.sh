#!/usr/bin/env bash
# Gera um teaser em loop para o pôster (bloco TEASERS de js/site.js).
#
#   tools/teaser.sh <master> <inicio> <duracao> <saida.mp4> [posicao_x]
#
#   master     arquivo original em boa qualidade (não baixar do YouTube)
#   inicio     onde o trecho começa, ex.: 00:00:42.5
#   duracao    em segundos, 10 a 20 é o ideal
#   saida      ex.: assets/teasers/galera-fc.mp4
#   posicao_x  onde cortar o quadro 2:3 dentro do 16:9, de 0 (esquerda)
#              a 1 (direita). Padrão 0.5, o centro.
#
# Sai 480x720 (a moldura 2:3 dos pôsteres), H.264 sem áudio, com moov no
# começo (+faststart) para começar a tocar antes de baixar inteiro.
# Alvo: 2 a 5 MB por teaser. O GitHub Pages tem teto de 1 GB para o site.
set -euo pipefail
[ $# -ge 4 ] || { sed -n '2,15p' "$0"; exit 1; }
src=$1; ss=$2; t=$3; out=$4; x=${5:-0.5}
mkdir -p "$(dirname "$out")"
ffmpeg -hide_banner -loglevel error -y -ss "$ss" -t "$t" -i "$src" \
  -vf "crop=ih*2/3:ih:(iw-ih*2/3)*${x}:0,scale=480:720:flags=lanczos,fps=24,format=yuv420p" \
  -an -c:v libx264 -preset slow -crf 27 -profile:v high -movflags +faststart \
  "$out"
ls -lh "$out" | awk '{print $5, $9}'
