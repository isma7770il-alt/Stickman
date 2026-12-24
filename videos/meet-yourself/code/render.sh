#!/bin/bash
# Renders the picture in pieces of 7 scenes, so one mistake costs one piece. Usage: ./render.sh [first scenes, such as "1 8 15"]
cd "$(dirname "$0")"; mkdir -p ../output/parts
for a in ${1:-$(seq 1 7 98)}; do node film.js ../output/parts/p$(printf %02d $a).mp4 $a $((a+6)) > /dev/null && echo "$a done $(date +%T)" >> ../output/parts/log.txt || echo "$a FAILED" >> ../output/parts/log.txt; done
