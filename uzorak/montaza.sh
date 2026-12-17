#!/usr/bin/env bash
# Spaja PNG kadrove u 10 s video, dodaje titlove i jednostavne zvučne efekte (sve ffmpegom).
# Uporaba: ./montaza.sh <mapa_s_kadrovima> <izlaz.mp4>
set -e
FR=${1:-frames}; OUT=${2:-uzorak.mp4}
FONT=${FONT:-/usr/share/fonts/opentype/inter/Inter-Medium.otf}
[ -f "$FONT" ] || FONT=/System/Library/Fonts/Helvetica.ttc
dt() { # tekst, od, do, y
  echo "drawtext=fontfile='$FONT':text='$1':fontsize=48:fontcolor=white:shadowcolor=black@0.55:shadowx=2:shadowy=2:x=(w-text_w)/2:y=h*$4:enable='between(t,$2,$3)'"
}
VF="$(dt 'If you dig a hole' 0.1 1.3 0.74),$(dt 'in your driveway,' 1.3 2.5 0.74),$(dt 'the water pours in' 2.7 4.0 0.80),$(dt 'and your car' 4.0 5.3 0.80),$(dt 'lifts off.' 5.3 6.5 0.80),$(dt 'Next flood,' 6.6 7.8 0.80),$(dt 'your car stays dry.' 7.8 9.9 0.80)"
# zvuk: rumor stroja (0-2.4), voda (2.6-10), zamah (whoosh) na prijelazima
AF="anoisesrc=d=10:c=brown:a=0.5:r=44100,lowpass=f=220,volume='if(lt(t,2.4),1.0,0.0)':eval=frame[a1];\
anoisesrc=d=10:c=pink:a=0.25:r=44100,highpass=f=300,lowpass=f=3500,volume='if(gt(t,2.6),0.5+0.3*sin(t*1.7),0)':eval=frame[a2];\
anoisesrc=d=10:c=white:a=0.6:r=44100,highpass=f=600,lowpass=f=6000,volume='(between(t,2.2,2.7)+between(t,5.4,5.9)+between(t,7.7,8.2))*abs(sin((t-2.2)*3.14159/0.5))':eval=frame[a3];\
[a1][a2][a3]amix=inputs=3:normalize=0,afade=t=in:d=0.2,afade=t=out:st=9.6:d=0.4,volume=0.8"
ffmpeg -y -v error -framerate 24 -i "$FR/f%04d.png" -f lavfi -i "color=c=black:s=16x16:d=10" \
  -filter_complex "[0:v]${VF},format=yuv420p[v];${AF}[a]" -map "[v]" -map "[a]" -t 10 \
  -c:v libx264 -crf 17 -preset slow -c:a aac -b:a 160k -movflags +faststart "$OUT"
echo "gotovo: $OUT"
