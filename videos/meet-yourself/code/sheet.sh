#!/bin/bash
# A contact sheet of stills. Usage: ./sheet.sh SCENES NAME [gap]
D=$(mktemp -d); node film.js --stills $D $1 ${3:-1.3} && montage $D/*.jpg -label '%t' -tile 5x -geometry 480x270+3+3 -background '#222' -fill white ../output/$2.jpg; rm -r $D; identify ../output/$2.jpg
