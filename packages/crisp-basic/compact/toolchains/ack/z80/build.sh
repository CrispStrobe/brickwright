#!/bin/sh
# ACK (Amsterdam Compiler Kit, CrispStrobe/ack: mach/z80 code generator, the
# plat/z80native runtime) build of CrispBASIC Compact for the CPC test
# machine (harness/cpc.mjs), for the toolchain comparison (TOOLCHAINS.md).
#   ACKDIR=/path/to/ack/staging sh compact/toolchains/ack/z80/build.sh OPT [NAME]
#     OPT   O1 (em_opt peephole: -O) | O6 (-O6: + the global optimizer ego)
#           | O0 (no optimizer)
#     NAME  output name, default ack-z80-OPT (e.g. ack-int-z80-O1 for another ACK)
#   -> compact/build/tc/NAME/{cbasic.bin,cbasic.out,image.json,sizes.json}
#
# Pure C float core. The ack driver compiles each module (cemcom.ansi -> EM
# -> mach/z80 cg -> as); the link is the driver's, written out (em_led with
# the z80native descr's section layout, then aslod), so that our boot.s
# (the CPC memory map) replaces plat/z80native/boot.o.
set -e
cd "$(dirname "$0")/../../.."
O=${1:-O1}; N=${2:-ack-z80-$O}
ACKDIR=${ACKDIR:?set ACKDIR to an ACK staging/install directory (bin/ack)}
export ACKDIR
case $O in O0) OF="";; O1) OF="-O";; O*) OF="-$O";; *) exit 2;; esac
P=$ACKDIR/share/ack/z80native
B=build/tc/$N
rm -rf "$B"; mkdir -p "$B/obj"
MODS="fp fpio fmath fconsts strs expr stmt prog token repl out machine"
pids=""
for m in $MODS; do
  nice -n 19 "$ACKDIR/bin/ack" -mz80native -ansi $OF -DCB_NATIVE16 -Isrc -c -o "$B/obj/$m.o" "src/$m.c" 2>"$B/obj/$m.log" & pids="$pids $!"
done
nice -n 19 "$ACKDIR/bin/ack" -mz80native -ansi $OF -DCB_NATIVE16 -Isrc -c -o "$B/obj/hal_cpc.o" toolchains/hal/hal_cpc.c 2>"$B/obj/hal_cpc.log" & pids="$pids $!"
nice -n 19 "$ACKDIR/bin/ack" -mz80native -c -o "$B/obj/boot.o" toolchains/ack/z80/boot.s 2>"$B/obj/boot.log" & pids="$pids $!"
st=0; for p in $pids; do wait $p || st=1; done
[ $st = 0 ] || { cat "$B"/obj/*.log >&2; exit 1; }
OBJS=""; for m in $MODS hal_cpc; do OBJS="$OBJS $B/obj/$m.o"; done
# Memory: the code (about 47 KB) does not fit below &8000 as SDCC's does, so
# .text runs from 0 up to at most &BD00 (the console rings) and .rom, .data and
# .bss follow from &C000 (the upper ROM is off); the stack starts at the top of
# RAM (boot.s). The image is loaded flat (aout2flat.mjs), data in place.
nice -n 19 "$ACKDIR/lib/ack/em_led" -a0:1 -a1:1 -a2:1 -a3:1 -b0:0x0000 -b1:0xC000 -o "$B/cbasic.out" \
  "$B/obj/boot.o" "$P/c-ansi.o" $OBJS \
  "$P/libc.a" "$P/libem.a" "$P/libsys.a" "$P/libc.a" "$P/libem.a" "$P/libsys.a" "$P/libend.a"
TEXT=$("$ACKDIR/bin/asize" "$B/cbasic.out" | awk -F+ '{ print $1 }')
[ "$TEXT" -le 48384 ] || { echo "ACK z80: .text is $TEXT bytes, above &BD00 (48384): does not fit the CPC map" >&2; exit 1; }
node toolchains/ack/aout2flat.mjs "$B/cbasic.out" "$B/cbasic.bin" > "$B/sections.txt"
MARK=$("$ACKDIR/bin/anm" "$B/cbasic.out" | awk '$NF == "_hal_mark" { print $1 }' | head -1)
echo "{\"machine\":\"cpc\",\"bin\":\"cbasic.bin\",\"mark\":$((0x$MARK))}" > "$B/image.json"
# sizes: .text + .rom + .data of each object (asize), total = the image
{
  printf '{"modules":{'
  sep=
  for m in $MODS hal_cpc; do
    n=$("$ACKDIR/bin/asize" "$B/obj/$m.o" | awk -F'[+ ]' 'NR == 1 { print $1 + $2 + $3 }')
    printf '%s"%s":%s' "$sep" "$m" "$n"; sep=,
  done
  printf '},"total":%s}\n' "$("$ACKDIR/bin/asize" "$B/cbasic.out" | awk -F'[+ ]' '{ print $1 + $2 + $3 }')"
} > "$B/sizes.json"
echo "built compact/$B: $(cat "$B/sizes.json")"
