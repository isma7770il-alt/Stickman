#!/usr/bin/env bash
# Builds the full 16:9 video: cuts the voice into scenes, renders the frames in four parallel
# parts, mixes the voice with the sound effects (no music), and joins everything into
# ../output/karak-power.mp4 (about 4:55).
# Needs: Node with Playwright (Chromium), Python 3 with numpy, ffmpeg.
# The voice takes must be in ../05-voiceover/audio/ (take-1.mp3 ... take-8.mp3).
set -euo pipefail
cd "$(dirname "$0")"
OUT=../output
NAME=karak-power
mkdir -p "$OUT"
# Stiko's voice: one WAV per scene, and the timeline (timeline.json) built from it.
python3 -I prepare-voice.py
END=$(node -e "console.log(require('./timing').TOTAL)")
P=4
for i in $(seq 0 $((P - 1))); do
  A=$(python3 -c "print(round($END*$i/$P, 3))"); B=$(python3 -c "print(round($END*($i+1)/$P, 3))")
  node render-video.js range "$A" "$B" "$OUT/part$((i + 1)).mp4" &
done
wait
python3 -I audio.py "$OUT/mix.wav"
: > "$OUT/parts.txt"
for i in $(seq 1 $P); do echo "file part$i.mp4" >> "$OUT/parts.txt"; done
ffmpeg -y -v error -f concat -safe 0 -i "$OUT/parts.txt" -i "$OUT/mix.wav" -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT/$NAME.mp4"
rm -f "$OUT"/part*.mp4 "$OUT/parts.txt"
echo "done: $OUT/$NAME.mp4"
