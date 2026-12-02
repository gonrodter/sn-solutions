#!/bin/sh
# Convierte las fotos de source-assets/unsplash (placeholders) a WebP en 640, 1280 y 1920 px de ancho.
# Uso: sh tools/build_images.sh   (cuando lleguen las fotos reales, ponerlas en source-assets/fotos con el mismo nombre)
set -e
cd "$(dirname "$0")/.."
OUT=public/assets/img; mkdir -p "$OUT"
for SRC in source-assets/unsplash/*.jpg source-assets/fotos/*.jpg; do
  [ -f "$SRC" ] || continue
  N=$(basename "$SRC" .jpg)
  for W in 640 1280 1920; do
    [ "$OUT/$N-$W.webp" -nt "$SRC" ] && continue
    cwebp -quiet -q 72 -m 6 -resize $W 0 "$SRC" -o "$OUT/$N-$W.webp"
  done
done
du -sh "$OUT"
