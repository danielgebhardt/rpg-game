#!/bin/bash
# Pictures of several maps side by side: tools/shots.sh out.png "map=a&x=1&y=2" "map=b&x=.." ...   (SIZE="390 844")
out=$1; shift; d=$(mktemp -d); i=0; cd "$(dirname "$0")/.."
for q in "$@"; do
  timeout 100 npx tsx tools/world-shot.mts "$d" "$q" "${STEPS:-500} s:$i" ${SIZE:-390 844} > "$d/$i.log" 2>&1 &
  i=$((i+1)); [ $((i % 3)) = 0 ] && wait
done; wait
grep -h "ERROR\|^error\|warning" "$d"/*.log | grep -v "Failed to load" | sort | uniq -c | head -20; tail -qn1 "$d"/*.log | cut -c1-${CUT:-0}
python3 - "$d" "$i" "$out" <<'P'
import sys
from PIL import Image
d,n,o=sys.argv[1],int(sys.argv[2]),sys.argv[3]
ims=[Image.open(f'{d}/{k}.png') for k in range(n)]
w,h=ims[0].size; r=(n+4)//5 if w<h else (n+1)//2; c=(n+r-1)//r
s=Image.new('RGB',(w*c,h*r))
for k,im in enumerate(ims): s.paste(im,(w*(k%c),h*(k//c)))
s.save(o)
P
