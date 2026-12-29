#!/bin/bash
# encode.sh <mix.wav> <out.mp4> [crf]          finished frames + final mix -> film for YouTube
# encode.sh <mix.wav> <out.mp4> phone [kbit/s] small 720p copy, two passes
cd "$(dirname "$0")"; VF="in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int+full_chroma_inp+bicubic,format=yuv420p"
IN=(-y -v error -framerate 24 -i render/full/f_%05d.jpg); COL=(-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv)
if [ "$3" = phone ]; then
  X=(-vf "scale=1280:720:$VF" -c:v libx264 -preset slow -tune animation -b:v ${4:-290}k -g 240 -bf 4 "${COL[@]}"); L=$(mktemp -u)
  ffmpeg "${IN[@]}" "${X[@]}" -pass 1 -passlogfile $L -an -f null /dev/null && ffmpeg "${IN[@]}" -i "$1" "${X[@]}" -pass 2 -passlogfile $L -c:a aac -b:a 80k -ar 48000 -movflags +faststart -shortest "$2"; rm -f $L*
else
  ffmpeg "${IN[@]}" -i "$1" -vf "scale=$VF" -c:v libx264 -preset slow -tune animation -aq-mode 3 -crf ${3:-21} -g 48 "${COL[@]}" -c:a aac -b:a 320k -ar 48000 -movflags +faststart -shortest "$2"
fi
