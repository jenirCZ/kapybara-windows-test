#!/bin/bash
# Zátěž všech her, každá ve vlastním prohlížeči: každá úroveň se spustí KRAT× po sobě. Najde nekonečné cykly.
cd "$(dirname "$0")/../.."; KRAT=${KRAT:-600}
ls Kapybara/hry | xargs -P 5 -I{} sh -c 'node podklady/testy/test.mjs --co=zatez --krat='$KRAT' --stranky=hry/{}/index 2>&1 | grep -v "fonts\.g" | grep -E "zátěž ok|CHYBA|CHYB:" | head -1'
