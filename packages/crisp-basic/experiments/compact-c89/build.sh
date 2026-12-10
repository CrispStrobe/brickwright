#!/bin/sh
# build.sh VARIANT [extra sdcc flags...]
#   builds build/VARIANT/cbasic.{ihx,map,bin} for the Z80 (CPC synthetic ROM image)
#   e.g. ./build.sh default ; ./build.sh size --opt-code-size ; ./build.sh cc0 --sdcccall 0
set -e
cd "$(dirname "$0")"
V=${1:-default}; [ $# -gt 0 ] && shift
B=build/$V
rm -rf "$B"; mkdir -p "$B"
python tools/gen_consts.py
SRCS="fp fpio fmath fconsts strs token expr stmt hal_cpc"
for s in $SRCS; do
  nice -n 19 sdcc -mz80 --std-c89 -c "$@" -Isrc -o "$B/$s.rel" "src/$s.c"
done
nice -n 19 sdasz80 -plosgff "$B/crt0.rel" src/crt0.s
RELS=""; for s in $SRCS; do RELS="$RELS $B/$s.rel"; done
case " $* " in *" -DFP_ASM "*)
  nice -n 19 sdasz80 -plosgff "$B/fp_z80.rel" src/fp_z80.s
  RELS="$RELS $B/fp_z80.rel";;
esac
nice -n 19 sdcc -mz80 "$@" --no-std-crt0 --code-loc 0x0080 --data-loc 0x8000 \
   -o "$B/cbasic.ihx" "$B/crt0.rel" $RELS
nice -n 19 makebin -s 65536 "$B/cbasic.ihx" "$B/cbasic.full"
echo "built $B ($*)"
