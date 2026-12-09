#!/bin/sh
# Build the Z80 images and run the regression suite on each, inside the
# floooh/chips CPC 6128 core. Needs SDCC 4.5 and BW_CHIPS (dir with bw-chips.mjs).
#   COMPACT_Z80_VARIANTS="asm banked-asm" sh compact/tests/run-z80.sh   # fast compile
set -e
cd "$(dirname "$0")/.."
if [ -z "$BW_CHIPS" ]; then echo "set BW_CHIPS to the directory containing bw-chips.mjs" >&2; exit 2; fi
dirs=""
for v in ${COMPACT_Z80_VARIANTS:-release banked}; do
  sh hal/cpc/build.sh "$v" 2>&1 | grep -v 'warning\|^$\|^  ' || true
  [ "$v" = release ] && d=build/cpc || d=build/cpc-$v
  [ -f "$d/cbasic.ihx" ] || { echo "build $v failed" >&2; exit 1; }
  dirs="$dirs $d"
done
node tests/run-tests.mjs $dirs
