#!/bin/bash
# Všechny hry ve všech úrovních na projektorech, panelech a noteboocích: velke.sh [hra…]   (VEL=… změní velikosti, P=… počet souběžných prohlížečů)
cd "$(dirname "$0")/../..";  export DOTAZ; export VEL="${VEL:-1920x1080,1920x950,3840x2160,1366x650,1280x720,1024x768,1280x800,1920x1200}"
H="$*"; [ -z "$H" ] && H=$(ls Kapybara/hry | grep -v _sablona)
for u in 0 1 2 3; do printf "$u %s\n" $(printf '%s\n' $H | xargs -n 6 | tr ' ' ','); done | xargs -n 2 -P ${P:-5} bash -c 'S="hry/${2//,//index,hry/}/index"; node podklady/testy/test.mjs --co=velikosti --velikosti=$VEL --uroven=$1 "--dotaz=${DOTAZ:+$DOTAZ&u=$1}" "--stranky=$S" 2>&1 | grep CHYB | grep -v fonts | sed "s/^/u$1 /"' _ | sort -u
echo "=== velke.sh: konec"
