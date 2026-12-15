#!/bin/bash
# Hry pro 2 až 4 hráče: vejde se každá úroveň do úzké části? (rozměry, které vychází na panelech 1920×1080, 1366×768, 1280×800 a 1024×768)
cd "$(dirname "$0")/../.."; H="$*"; [ -z "$H" ] && H=$(ls Kapybara/hry | grep -v "_sablona\|bubny\|dychej\|kapi-cvici\|pohybova-kostka\|poslechni\|listen\|zvukove-pexeso\|pruzkum\|jiny-konec\|pribehove-kostky\|animak")
DOTAZ='?hrac=1' VEL="${VEL:-360x640,360x757,405x640,465x640,487x640,548x640,608x640,698x640,735x640}" podklady/testy/velke.sh $H
