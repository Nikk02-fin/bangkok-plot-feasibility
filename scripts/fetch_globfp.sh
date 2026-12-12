#!/usr/bin/env bash
# Download the 3D-GloBFP tile that covers the demo block (Che et al., CC BY 4.0,
# https://zenodo.org/records/15487006). Tile list: Figshare article 28904453.
# Output: data/raw/globfp/<tile>.zip, checked against Figshare's md5.
set -euo pipefail
cd "$(dirname "$0")/.."
out=data/raw/globfp
mkdir -p "$out"
fetch() { # name url md5
  local f="$out/$1"
  if [[ ! -f "$f" ]] || [[ "$(md5 -q "$f" 2>/dev/null || md5sum "$f" | cut -d' ' -f1)" != "$3" ]]; then
    curl -fL --retry 3 -o "$f" "$2"
  fi
  local got; got="$(md5 -q "$f" 2>/dev/null || md5sum "$f" | cut -d' ' -f1)"
  [[ "$got" == "$3" ]] || { echo "md5 mismatch for $1: $got" >&2; exit 1; }
  echo "ok $1 $got"
}
fetch 2089_100.0_12.5_101.25_13.75_TH.zip https://ndownloader.figshare.com/files/54098081 0450ca44da5d27e7edaf2794d2b8407a
if [[ "${WITH_NORTH:-0}" == 1 ]]; then
  fetch 2087_100.0_13.75_101.25_15.0_TH.zip https://ndownloader.figshare.com/files/54098096 64cd12aa4205eea04da8c2d96e59fe7c
fi
