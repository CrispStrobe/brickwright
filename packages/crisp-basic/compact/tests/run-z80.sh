#!/bin/sh
# Build the Z80 images and run the regression suite on each, inside the
# floooh/chips CPC 6128 core. Needs SDCC 4.5 and BW_CHIPS (dir with bw-chips.mjs).
# With CPC_FIRMWARE (Open CPC firmware ROM) the firmware-hosted build (cpc-fw)
# runs too: the regression suite typed on its keyboard, then the graphics,
# sound and clock keyword checks (tests/fw-keywords.mjs; CPC_FONT = the
# firmware's font/charset.bin, for reading the screen as text).
#   COMPACT_Z80_VARIANTS="asm banked-asm cpc-fw-asm" sh compact/tests/run-z80.sh   # fast compile
set -e
cd "$(dirname "$0")/.."
if [ -z "$BW_CHIPS" ]; then echo "set BW_CHIPS to the directory containing bw-chips.mjs" >&2; exit 2; fi
default="release banked"
if [ -n "$CPC_FIRMWARE" ]; then default="$default cpc-fw"
else echo "CPC_FIRMWARE not set: skipping the firmware-hosted build (cpc-fw)" >&2; fi
dirs=""; fwdirs=""
for v in ${COMPACT_Z80_VARIANTS:-$default}; do
  sh hal/cpc/build.sh "$v" 2>&1 | grep -v 'warning\|^$\|^  ' || true
  [ "$v" = release ] && d=build/cpc || d=build/cpc-$v
  case $v in cpc-fw*) d=build/$v; fwdirs="$fwdirs $d";; esac
  [ -f "$d/cbasic.ihx" ] || { echo "build $v failed" >&2; exit 1; }
  dirs="$dirs $d"
done
node tests/run-tests.mjs $dirs
for d in $fwdirs; do node tests/fw-keywords.mjs "$d"; done
for d in $dirs; do [ -f "$d/banks.json" ] && echo "$d ROM bytes: $(cat "$d/banks.json")"; done; true
