#!/usr/bin/env bash
# Builds the full video: renders the frames in three parallel parts, mixes the audio,
# and joins everything into ../output/snow-in-gulf.mp4 (about 3 minutes).
#   ./make-video.sh        vertical 9:16 (Shorts)
#   ./make-video.sh wide   horizontal 16:9 -> ../output/snow-in-gulf-16x9.mp4
# Needs: Node with Playwright (Chromium), Python 3 with numpy, ffmpeg.
set -euo pipefail
cd "$(dirname "$0")"
OUT=../output
mkdir -p "$OUT"
FLAG=""; NAME=snow-in-gulf
if [ "${1:-}" = wide ]; then FLAG=--wide; NAME=snow-in-gulf-16x9; fi
END=$(node -e "const fs=require('fs');const t=fs.existsSync('timeline.json')?JSON.parse(fs.readFileSync('timeline.json')).durations:[6,8,7,10,9,9,10,7,13,11];console.log(t.reduce((a,b)=>a+b,0))")
A=$(python3 -c "print(round($END/3, 2))"); B=$(python3 -c "print(round(2*$END/3, 2))")
node render-video.js range 0 "$A" "$OUT/part1.mp4" $FLAG &
node render-video.js range "$A" "$B" "$OUT/part2.mp4" $FLAG &
node render-video.js range "$B" "$END" "$OUT/part3.mp4" $FLAG &
wait
# Stiko's voice: turn the saved clips into the WAV files timeline.json points to.
mkdir -p "$OUT/voice"
for f in ../05-voiceover/audio/scene-*.mp3; do
  [ -e "$f" ] || continue
  w="$OUT/voice/$(basename "${f%.mp3}").wav"; [ -e "$w" ] || ffmpeg -y -v error -i "$f" -ac 1 -ar 44100 "$w"
done
python3 -I audio.py "$OUT/mix.wav"
printf "file part1.mp4\nfile part2.mp4\nfile part3.mp4\n" > "$OUT/parts.txt"
ffmpeg -y -v error -f concat -safe 0 -i "$OUT/parts.txt" -i "$OUT/mix.wav" -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT/$NAME.mp4"
rm -f "$OUT"/part*.mp4 "$OUT/parts.txt" "$OUT"/frame-shell-*.html
echo "done: $OUT/$NAME.mp4"
