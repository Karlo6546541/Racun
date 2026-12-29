#!/bin/bash
# short.sh [dir]: the looping Short, 1080x1920, 30 fps, 4 processes, small pieces. Start it again after a break: finished frames stay.
# short.sh encode <mix.wav> <out.mp4>: finished frames + mix
cd "$(dirname "$0")"; export D=render/short C=62 T=$(python3 -c "import json;print(round(json.load(open('data/short/words.json'))['T']*30))")
if [ "$1" = encode ]; then
  ffmpeg -y -v error -framerate 30 -i $D/s_%05d.jpg -i "$2" -vf "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int+full_chroma_inp+bicubic,format=yuv420p" -c:v libx264 -preset slow -tune animation -aq-mode 3 -crf ${4:-18} -g 60 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 320k -ar 48000 -movflags +faststart -frames:v $T "$3"; exit
fi
mkdir -p "$D"
seq 0 $C $((T-1)) | xargs -P 4 -I{} bash -c 'a={}; b=$((a+C)); [ $b -gt $T ] && b=$T; Q="&h=1920&sm=2048" PRE=s NEXT=1 nice -n 12 node render.mjs shortpage $a:$b 1080 3 $D 2>&1 | grep -v "GL Driver" > render/sh_$a.log'
echo done > "$D/DONE"
