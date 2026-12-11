#!/usr/bin/env bash
# Converte o vídeo da página inicial em pedaços HLS (1080p e 720p), para tocar no iPhone e permitir
# pular no vídeo mesmo sem pedidos em partes (Range) na hospedagem estática da Cloudflare.
# Uso: bash scripts/video-hls.sh <video.mp4> public/landing/apresentacao
set -euo pipefail
in="${1:?informe o .mp4}"
out="${2:?informe a pasta de saída}"
in="$(cd "$(dirname "$in")" && pwd)/$(basename "$in")"
rm -rf "$out" && mkdir -p "$out"
cd "$out"
ffmpeg -v error -y -i "$in" \
  -filter_complex "[0:v]split=2[a][b];[a]null[v1080];[b]scale=1280:720:flags=lanczos[v720]" \
  -map "[v1080]" -map "[v720]" -map 0:a -map 0:a \
  -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -x264-params aq-mode=3 \
  -g 60 -keyint_min 60 -sc_threshold 0 \
  -crf:v:0 23 -maxrate:v:0 2600k -bufsize:v:0 5200k -level:v:0 4.1 \
  -crf:v:1 23 -maxrate:v:1 1400k -bufsize:v:1 2800k -level:v:1 3.1 \
  -c:a aac -b:a 128k -ac 1 -map_metadata -1 \
  -f hls -hls_time 4 -hls_playlist_type vod -hls_segment_type fmp4 -hls_flags independent_segments \
  -hls_fmp4_init_filename init.mp4 -hls_segment_filename "%v/s%03d.m4s" \
  -master_pl_name index.m3u8 -var_stream_map "v:0,a:0,name:1080 v:1,a:1,name:720" "%v/index.m3u8"
du -sh .
