#!/bin/sh
# cc65 build of CrispBASIC Compact for the toolchain comparison (TOOLCHAINS.md):
# the core with the console-only HAL (toolchains/hal/hal_c64.c), on the
# C64 machine of harness/c64.mjs.
#   sh compact/toolchains/cc65/build.sh OPT
#     OPT  size   -O -Or, pure C float core
#          speed  -Oirs (hal/c64/build.sh's default), pure C float core
#          asm    -Oirs with the 6502 float core (src/m6502/fp_6502.s,
#                 -DFP_ASM -DFP_ASM_COPY as hal/c64/build.sh)
#   -> compact/build/tc/cc65-OPT/{cbasic.prg,cbasic.map,cbasic.lbl,sizes.json}
# As in hal/c64/build.sh: the core is compiled for target "none" (ASCII
# literals), modules that are never re-entered get static locals (-Cl), and
# the link uses hal/c64/c64.cfg (cc65's c64.cfg with zero page $02-$8F; the
# start-up code banks the BASIC ROM out). ARENA_SIZE stays at the default of
# cbasic.h (9216), as for every compiler in the comparison.
set -e
cd "$(dirname "$0")/../.."
O=${1:-speed}
CC65=${CC65:-cc65}
command -v "$CC65" >/dev/null 2>&1 || CC65=/opt/homebrew/bin/cc65
BIN=$(dirname "$(command -v "$CC65")")
DEFS=; ASMFP=
case $O in
  size)  OPT="-O -Or";;
  speed) OPT="-Oirs";;
  asm)   OPT="-Oirs"; DEFS="-DFP_ASM -DFP_ASM_COPY"; ASMFP=1;;
  *) exit 2;;
esac
B=build/tc/cc65-$O
rm -rf "$B"; mkdir -p "$B/obj"
MODS="src/fp src/fpio src/fmath src/fconsts src/strs src/expr src/stmt src/prog src/token src/repl src/out src/machine toolchains/hal/hal_c64"
STATIC_LOCALS="fp fpio fmath fconsts stmt prog token repl out hal_c64"
pids=""
for m in $MODS; do
  b=$(basename $m); cl=; case " $STATIC_LOCALS " in *" $b "*) cl=-Cl;; esac
  ( nice -n 19 "$CC65" -t none --cpu 6502 -g $OPT $cl $DEFS -Isrc -o "$B/obj/$b.s" "$m.c" &&
    nice -n 19 "$BIN/ca65" --cpu 6502 -g -o "$B/obj/$b.o" "$B/obj/$b.s" ) & pids="$pids $!"
done
st=0; for p in $pids; do wait $p || st=1; done; [ $st = 0 ]
"$BIN/ca65" --cpu 6502 -o "$B/obj/kernal.o" toolchains/cc65/kernal.s
OBJS=""; for m in $MODS; do OBJS="$OBJS $B/obj/$(basename $m).o"; done
[ -z "$ASMFP" ] || { "$BIN/ca65" --cpu 6502 -o "$B/obj/fp_6502.o" src/m6502/fp_6502.s; OBJS="$OBJS $B/obj/fp_6502.o"; }
"$BIN/ld65" -C hal/c64/c64.cfg -D __STACKSIZE__=0x400 -D __HIMEM__=0xD000 \
  -m "$B/cbasic.map" -Ln "$B/cbasic.lbl" -o "$B/cbasic.prg" $OBJS "$B/obj/kernal.o" c64.lib
# sizes: CODE + RODATA + DATA of each object (od65), total = the PRG minus its
# 2-byte load address
{
  printf '{"modules":{'
  sep=
  for m in $MODS; do
    b=$(basename $m)
    n=$("$BIN/od65" --dump-segsize "$B/obj/$b.o" | awk '$1 ~ /^(CODE|RODATA|DATA):$/ { s += $2 } END { print s + 0 }')
    printf '%s"%s":%s' "$sep" "$b" "$n"; sep=,
  done
  [ -z "$ASMFP" ] || printf ',"fp_6502":%s' "$("$BIN/od65" --dump-segsize "$B/obj/fp_6502.o" | awk '$1 ~ /^(CODE|RODATA|DATA):$/ { s += $2 } END { print s + 0 }')"
  printf '},"total":%s}\n' "$(( $(wc -c < "$B/cbasic.prg") - 2 ))"
} > "$B/sizes.json"
echo "built compact/$B: $(cat "$B/sizes.json")"
