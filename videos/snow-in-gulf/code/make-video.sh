#!/usr/bin/env bash
# Builds the full video: renders the frames in three parallel parts, mixes the audio,
# and joins everything into ../output/snow-in-gulf.mp4 (about 3 minutes).
# Needs: Node with Playwright (Chromium), Python 3 with numpy, ffmpeg.
set -euo pipefail
cd "$(dirname "$0")"
OUT=../output
mkdir -p "$OUT"
END=$(node -e "const fs=require('fs');const t=fs.existsSync('timeline.json')?JSON.parse(fs.readFileSync('timeline.json')).durations:[6,8,7,10,9,9,10,7,13,11];console.log(t.reduce((a,b)=>a+b,0))")
A=$(python3 -c "print(round($END/3, 2))"); B=$(python3 -c "print(round(2*$END/3, 2))")
node render-video.js range 0 "$A" "$OUT/part1.mp4" &
node render-video.js range "$A" "$B" "$OUT/part2.mp4" &
node render-video.js range "$B" "$END" "$OUT/part3.mp4" &
wait
python3 -I audio.py "$OUT/mix.wav"
printf "file part1.mp4\nfile part2.mp4\nfile part3.mp4\n" > "$OUT/parts.txt"
ffmpeg -y -v error -f concat -safe 0 -i "$OUT/parts.txt" -i "$OUT/mix.wav" -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT/snow-in-gulf.mp4"
rm -f "$OUT"/part*.mp4 "$OUT/parts.txt" "$OUT"/frame-shell-*.html
echo "done: $OUT/snow-in-gulf.mp4"
