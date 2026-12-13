#!/bin/sh
# Remakes public/fonts/*.woff2: the two fonts cut down to Latin letters and the weights the app uses.
# Only needed to change the fonts. Needs Python fonttools: pip install fonttools brotli
set -e
tmp=$(mktemp -d)
npm pack --silent --pack-destination "$tmp" @fontsource-variable/archivo @fontsource/atkinson-hyperlegible >/dev/null
for f in "$tmp"/*.tgz; do tar -xzf "$f" -C "$tmp" && mv "$tmp/package" "$tmp/$(basename "$f" .tgz)"; done
chars="U+0020-007E,U+00A0-00FF,U+2018-201D,U+2026,U+2013,U+2014,U+2190-2193,U+203A,U+25CF"
# Archivo: headings only, weights 700-900, widths 75-100%.
fonttools varLib.instancer "$tmp"/fontsource-variable-archivo-*/files/archivo-latin-wdth-normal.woff2 wght=700:900 wdth=75:100 -o "$tmp/archivo.ttf"
pyftsubset "$tmp/archivo.ttf" --unicodes="$chars" --layout-features='kern,liga' --flavor=woff2 --output-file=public/fonts/archivo-subset.woff2
for w in 400 700; do
  pyftsubset "$tmp"/fontsource-atkinson-hyperlegible-*/files/atkinson-hyperlegible-latin-$w-normal.woff2 \
    --unicodes="$chars" --layout-features='kern,liga' --flavor=woff2 --output-file=public/fonts/atkinson-$w.woff2
done
cp "$tmp"/fontsource-variable-archivo-*/LICENSE public/fonts/LICENSE-Archivo.txt
cp "$tmp"/fontsource-atkinson-hyperlegible-*/LICENSE public/fonts/LICENSE-Atkinson-Hyperlegible.txt
rm -rf "$tmp"
ls -la public/fonts
