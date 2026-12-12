#!/bin/sh
# Raw OpenStreetMap data for the demo block (ย.10-4) and about 500 m around it, as four bbox tiles.
# The public Overpass servers were at capacity on 2026-12-12; the main API answers in about 5 s a tile.
# Output: data/raw/osm/osm_{a,b,c,d}.xml (not committed, about 19 MB). ODbL, (c) OpenStreetMap contributors.
set -e
cd "$(dirname "$0")/.." && mkdir -p data/raw/osm
get() { curl -sS --max-time 120 -A 'feasibility-research/1.0' -o "data/raw/osm/osm_$1.xml" "https://api.openstreetmap.org/api/0.6/map?bbox=$2"; sleep 1; }
get a 100.5560,13.7220,100.5705,13.7360
get b 100.5705,13.7220,100.5850,13.7360
get c 100.5560,13.7360,100.5705,13.7500
get d 100.5705,13.7360,100.5850,13.7500
