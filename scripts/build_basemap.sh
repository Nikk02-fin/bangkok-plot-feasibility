#!/bin/sh
# Basemap: a PMTiles extract of the Protomaps daily build for the demo area -> public/data/basemap.pmtiles.
# Needs the pmtiles CLI (brew install pmtiles). Reads only the byte ranges it needs from the remote build.
# Data: (c) OpenStreetMap contributors, ODbL; Protomaps basemap, https://protomaps.com
# Usage: scripts/build_basemap.sh [YYYYMMDD]   (default: today's build, falling back up to 3 days)
set -e
cd "$(dirname "$0")/.."
BBOX=100.556,13.722,100.585,13.750
MAXZOOM=15
mkdir -p public/data
if [ -n "$1" ]; then D="$1"; else
  for i in 0 1 2 3; do
    D=$(date -v-${i}d +%Y%m%d 2>/dev/null || date -d "-$i day" +%Y%m%d)
    [ "$(curl -s -o /dev/null -w '%{http_code}' -I "https://build.protomaps.com/$D.pmtiles")" = 200 ] && break
  done
fi
echo "Protomaps build $D, bbox $BBOX, maxzoom $MAXZOOM"
pmtiles extract "https://build.protomaps.com/$D.pmtiles" public/data/basemap.pmtiles --bbox=$BBOX --maxzoom=$MAXZOOM
ls -l public/data/basemap.pmtiles
