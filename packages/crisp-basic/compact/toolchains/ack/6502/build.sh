#!/bin/sh
# ACK (CrispStrobe/ack: mach/6500 code generator and runtime, the
# plat/eater65c02 libraries) build of CrispBASIC Compact for the C64 machine
# of harness/c64.mjs, for the toolchain comparison (TOOLCHAINS.md).
#   ACKDIR=/path/to/ack/staging sh compact/toolchains/ack/6502/build.sh OPT [NAME]
#     OPT   O0 | O1 (-O, em_opt) | O2 .. O6 (+ the global optimizer ego)
#     NAME  output name, default ack-6502-OPT
#   -> compact/build/tc/NAME/{cbasic.prg,cbasic.out,image.json,sizes.json}
#
# The modules are compiled by the ack driver for eater65c02 (the only 6500
# platform: the same code generator and libraries on any 6502); the link is
# written out (em_led with the platform's 256-byte section alignment) so that
# toolchains/ack/6502/c64head.s replaces its boot.o and head.s with the C64
# memory map, and aout2prg.mjs makes the PRG.
set -e
cd "$(dirname "$0")/../../.."
O=${1:-O1}; N=${2:-ack-6502-$O}
ACKDIR=${ACKDIR:?set ACKDIR to an ACK staging/install directory (bin/ack)}
export ACKDIR
case $O in O0) OF="";; O1) OF="-O";; O*) OF="-$O";; *) exit 2;; esac
P=$ACKDIR/share/ack/eater65c02
B=build/tc/$N
rm -rf "$B"; mkdir -p "$B/obj"
MODS="src/fp src/fpio src/fmath src/fconsts src/strs src/expr src/stmt src/prog src/token src/repl src/out src/machine toolchains/hal/hal_c64"
pids=""
for m in $MODS; do
  nice -n 19 "$ACKDIR/bin/ack" -meater65c02 -ansi $OF -DCB_NATIVE16 -Isrc -c -o "$B/obj/$(basename $m).o" "$m.c" 2>"$B/obj/$(basename $m).log" & pids="$pids $!"
done
nice -n 19 "$ACKDIR/bin/ack" -meater65c02 -c -o "$B/obj/c64head.o" toolchains/ack/6502/c64head.s 2>"$B/obj/c64head.log" & pids="$pids $!"
st=0; for p in $pids; do wait $p || st=1; done
[ $st = 0 ] || { cat "$B"/obj/*.log >&2; exit 1; }
OBJS=""; for m in $MODS; do OBJS="$OBJS $B/obj/$(basename $m).o"; done
nice -n 19 "$ACKDIR/lib/ack/em_led" -a0:256 -a1:256 -a2:256 -a3:256 -a4:256 -a5:256 -a6:1 -a7:256 \
  -b0:0x0900 -b5:0x0000 -o "$B/cbasic.out" \
  "$B/obj/c64head.o" "$P/c-ansi.o" $OBJS \
  "$P/libc.a" "$P/libem.a" "$P/libsys.a" "$P/libc.a" "$P/libem.a" "$P/libsys.a" "$P/libend.a"
FITS=true
if node toolchains/ack/aout2prg.mjs "$B/cbasic.out" "$B/cbasic.prg" 2304 2>"$B/prg.log"; then
  sym() { "$ACKDIR/bin/anm" "$B/cbasic.out" | awk -v s="$1" '$NF == s { print $1 }' | head -1; }
  MARK=$(sym _hal_mark); WAIT=$(sym _hal_waiting)
  echo "{\"machine\":\"c64\",\"prg\":\"cbasic.prg\",\"mark\":$((0x$MARK)),\"waiting\":$((0x$WAIT))}" > "$B/image.json"
else
  FITS=false; grep Error "$B/prg.log" >&2
fi
# sizes: .text + .rom + .data of each object (asize); total = .text + .rom +
# .data of the linked image (the PRG also holds the alignment padding)
{
  printf '{"modules":{'
  sep=
  for m in $MODS; do
    n=$("$ACKDIR/bin/asize" "$B/obj/$(basename $m).o" | awk -F'[+ ]' 'NR == 1 { print $1 + $2 + $3 }')
    printf '%s"%s":%s' "$sep" "$(basename $m)" "$n"; sep=,
  done
  printf '},"total":%s,"fits":%s}\n' "$("$ACKDIR/bin/asize" "$B/cbasic.out" | awk -F'[+ ]' '{ print $1 + $2 + $3 }')" $FITS
} > "$B/sizes.json"
echo "built compact/$B: $(cat "$B/sizes.json")"
[ $FITS = true ] || { echo "ACK 6502: the image does not fit the C64's RAM (\$0900-\$CFFF)" >&2; exit 3; }
