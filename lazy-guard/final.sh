#!/bin/bash
# final.sh [dir] [width] [sub-samples]: whole film, 4 processes, small pieces. Start it again after a break: finished frames stay.
cd "$(dirname "$0")"; export D=${1:-render/full} W=${2:-1920} SS=${3:-3} T=14170 C=240; mkdir -p "$D"
seq 0 $C $((T-1)) | xargs -P 4 -I{} bash -c 'a={}; b=$((a+C)); [ $b -gt $T ] && b=$T; Q="&sm=2048" PRE=f NEXT=1 nice -n 12 node render.mjs film $a:$b $W $SS $D 2>&1 | grep -v "GL Driver" > render/fl_$a.log'
echo done > "$D/DONE"
