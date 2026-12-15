#!/bin/bash
# Kompletní test vybraných her: nove.sh hra1 hra2 …
cd "$(dirname "$0")/../.."; ST=$(printf "hry/%s/index," "$@"); ST=${ST%,}
node podklady/testy/test.mjs --co=hry --stranky=$ST
for u in 00 1 2; do echo "== úroveň $u"; node podklady/testy/test.mjs --co=velikosti --stranky=$ST --uroven=$u; done
node podklady/testy/test.mjs --co=zatez --krat=60 --stranky=$ST
node podklady/testy/test.mjs --co=velikosti --stranky=skolka,skola,ucitele
