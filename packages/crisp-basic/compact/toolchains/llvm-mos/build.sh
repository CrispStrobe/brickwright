#!/bin/sh
# llvm-mos build of CrispBASIC Compact for the toolchain comparison
# (TOOLCHAINS.md): the core with the console-only HAL (toolchains/hal/hal_c64.c)
# on the C64 machine of harness/c64.mjs, with the SDK's c64 target (PRG with a
# BASIC SYS stub at $0801, BASIC ROM banked out, RAM to $CFFF, zero page
# $02-$8F, as cc65's set-up).
#   LLVM_MOS=/path/to/llvm-mos sh compact/toolchains/llvm-mos/build.sh OPT
#     OPT  Oz | Os | O1 | O2 | O3, each with -flto (whole-program, the SDK's
#          default; its zero-page allocation works across modules), or
#          Oz-nolto / O2-nolto (-fno-lto)
#   -> compact/build/tc/llvm-mos-OPT/{cbasic.prg,cbasic.elf,image.json,sizes.json}
# Pure C float core: src/m6502/fp_6502.s is ca65 syntax with the cc65 ABI.
set -e
cd "$(dirname "$0")/../.."
O=${1:-Oz}
LLVM_MOS=${LLVM_MOS:?set LLVM_MOS to the llvm-mos SDK directory}
CC="$LLVM_MOS/bin/mos-c64-clang"
case $O in
  *-nolto) OF="-${O%-nolto}"; LTO=;;
  *) OF="-$O"; LTO=-flto;;
esac
B=build/tc/llvm-mos-$O
rm -rf "$B"; mkdir -p "$B/obj"
MODS="src/fp src/fpio src/fmath src/fconsts src/strs src/expr src/stmt src/prog src/token src/repl src/out src/machine toolchains/hal/hal_c64 toolchains/llvm-mos/kernal"
CFLAGS="-std=c89 -DCB_NATIVE16 -Isrc $OF -Wno-everything"
pids=""
for m in $MODS; do
  # without LTO: plain objects, also used for the per-module sizes
  nice -n 19 "$CC" $CFLAGS -fno-lto -c -o "$B/obj/$(basename $m).o" "$m.c" & pids="$pids $!"
done
st=0; for p in $pids; do wait $p || st=1; done; [ $st = 0 ]
SRCS=""; for m in $MODS; do SRCS="$SRCS $m.c"; done
if [ -n "$LTO" ]; then
  nice -n 19 "$CC" $CFLAGS $LTO -Wl,-Map,"$B/cbasic.map" -o "$B/cbasic.prg" $SRCS
else
  OBJS=""; for m in $MODS; do OBJS="$OBJS $B/obj/$(basename $m).o"; done
  nice -n 19 "$CC" $OF -fno-lto -Wl,-Map,"$B/cbasic.map" -o "$B/cbasic.prg" $OBJS
fi
NM="$LLVM_MOS/bin/llvm-nm"
sym() { "$NM" "$B/cbasic.prg.elf" | awk -v s="$1" '$3 == s { print $1 }' | head -1; }
MARK=$(sym hal_mark); WAIT=$(sym hal_waiting)
[ -n "$MARK" ] && [ -n "$WAIT" ] || { echo "llvm-mos: hal_mark/hal_waiting not in the ELF" >&2; exit 1; }
echo "{\"machine\":\"c64\",\"prg\":\"cbasic.prg\",\"mark\":$((0x$MARK)),\"waiting\":$((0x$WAIT))}" > "$B/image.json"
# sizes: text + rodata + data of each non-LTO object (llvm-size), total = the
# PRG minus its load address (with LTO, inlining across modules makes per-module
# figures those of the non-LTO objects)
SZ="$LLVM_MOS/bin/llvm-size"
{
  printf '{"modules":{'
  sep=
  for m in $MODS; do
    b=$(basename $m)
    n=$("$SZ" -A "$B/obj/$b.o" | awk '$1 ~ /^\.(text|rodata|data)/ { s += $2 } END { print s + 0 }')
    printf '%s"%s":%s' "$sep" "$b" "$n"; sep=,
  done
  printf '},"total":%s}\n' "$(( $(wc -c < "$B/cbasic.prg") - 2 ))"
} > "$B/sizes.json"
echo "built compact/$B: $(cat "$B/sizes.json")"
