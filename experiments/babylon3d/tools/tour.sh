#!/bin/bash
# Pictures of many places from one browser. tools/tour.sh out.png <chapter> map:x,y map:x,y ... (env SAY=1 taps through arrival scenes)
out=$1; ch=$2; shift 2
dir=$(mktemp -d); first=${1%%:*}; p=${1##*:}
steps="s:0"; i=0; files="$dir/0.png"
for a in "${@:2}"; do i=$((i+1)); steps="$steps js:void(__rpg.world.warp('${a%%:*}',${a##*:})) w:450 100 settle w:450 ${SAY:+say} 500 s:$i"; files="$files $dir/$i.png"; done
timeout 170 npx tsx "$(dirname "$0")/world-shot.mts" $dir "map=$first&x=${p%,*}&y=${p#*,}&ch=$ch" "$steps" ${SIZE:-390 844} 2>&1 | grep -v "404\|undefined\|^ready"
python3 - "$out" $files <<'P'
import sys
from PIL import Image
out,*fs=sys.argv[1:]
ims=[]
for f in fs:
    try: ims.append(Image.open(f).convert('RGB'))
    except OSError: pass
w,h=(300,int(ims[0].height*300/ims[0].width)) if ims[0].height>ims[0].width else (600,int(ims[0].height*600/ims[0].width))
n=6 if h>w else 3
s=Image.new('RGB',(w*min(n,len(ims)),h*((len(ims)+n-1)//n)))
for i,m in enumerate(ims): s.paste(m.resize((w,h)),(i%n*w,i//n*h))
s.save(out)
P
rm -r $dir
