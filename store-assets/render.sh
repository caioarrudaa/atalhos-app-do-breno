#!/bin/sh
# Renders the icon and the Chrome Web Store images with headless Chrome.
# Usage: sh store-assets/render.sh   (macOS: needs Google Chrome and sips)
set -eu
cd "$(dirname "$0")"
here=$(pwd)
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
shot() { # url width height out
  "$chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --default-background-color=00000000 --virtual-time-budget=6000 \
    --window-size="$2,$3" --screenshot="$4" "$1" >/dev/null 2>&1
}
mkdir -p out ../icons
shot "file://$here/icon.html#128" 128 128 ../icons/icon128.png
shot "file://$here/icon.html#96" 96 96 out/icon-fullbleed.png
sips -z 48 48 out/icon-fullbleed.png --out ../icons/icon48.png >/dev/null
sips -z 16 16 out/icon-fullbleed.png --out ../icons/icon16.png >/dev/null
rm out/icon-fullbleed.png
# the análise in the images is the page itself, with the made-up account
python3 -I demo.py
for n in 1 2 3 4 5; do shot "file://$here/screens.html#$n" 1280 800 "out/screenshot-$n.png"; done
shot "file://$here/screens.html#tile" 440 280 out/promo-small-440x280.png
# The marquee must have no alpha: render it, then flatten to JPEG.
shot "file://$here/screens.html#marquee" 1400 560 out/marquee.tmp.png
sips -s format jpeg -s formatOptions 92 out/marquee.tmp.png --out out/promo-marquee-1400x560.jpg >/dev/null
rm out/marquee.tmp.png
ls -1 ../icons out
