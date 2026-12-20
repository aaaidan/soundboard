#!/bin/sh
# Encodes sounds/*.wav to src/sounds/*.m4a, skipping up-to-date outputs.
# Usage: npm run encode-sounds (requires ffmpeg)
set -eu
mkdir -p src/sounds
for wav in sounds/*.wav; do
    m4a="src/sounds/$(basename "$wav" .wav).m4a"
    if [ ! "$m4a" -ot "$wav" ] && [ -e "$m4a" ]; then continue; fi
    echo "Encoding $wav"
    ffmpeg -v error -y -i "$wav" -c:a aac -b:a 128k "$m4a"
done
