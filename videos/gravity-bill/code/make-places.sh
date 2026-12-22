#!/usr/bin/env bash
# Draws the vertical places for the Short into places-tall/. PY = a Python with bpy, opencv-python-headless and numpy.
cd "$(dirname "$0")"; T="${T:-$(mktemp -d)}"; mkdir -p places-tall; PY="${PY:-python3}"
one() { TALL=1 "$PY" -W ignore places.py $1 "$T/$1.png" 100 > "$T/$1.log" 2>&1 && "$PY" ink.py "$T/$1.png" places-tall/$1.png "$2" $3; }
one room '#8A8FC4' .38 & one window '#8A8FC4' .38 & one street '#7C86C8' .5 & wait
one moon '#7F8AC8' .2 & one ropes '#7A6FA8' .5 & wait; echo done
