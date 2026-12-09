#!/bin/sh
# Z80 builds of CrispBASIC Compact for the Amstrad CPC (SDCC 4.5).
#   sh compact/hal/cpc/build.sh [VARIANT]
#
# Variants (output directory in brackets):
#   release      flat image, asm float core, --max-allocs-per-node 100000  [build/cpc]
#   asm          flat image, asm float core, default allocator (fast)       [build/cpc-asm]
#   c            flat image, pure C float core (portability check)          [build/cpc-c]
#   banked       two upper ROMs (hot core / cold code) + common RAM code,
#                release flags                                              [build/cpc-banked]
#   banked-asm   the same with the default allocator (fast)                 [build/cpc-banked-asm]
#
# Flat images: cbasic.{ihx,map,full}; the first 16 KiB go in the lower ROM and the
# start-up code continues from a RAM copy (see hal/cpc/crt0.s).
# Banked images: lower.rom (common), slot0.rom (ROM 1), slot1.rom (ROM 2); see
# hal/cpc/bank.s and tools/bank.mjs.
#
# Flags follow compact/README.md: keep the default __sdcccall(1) ABI; NEVER use
# --opt-code-speed (larger, not faster, and SDCC 4.5 miscompiled VAL() with it);
# --opt-code-size is not worth it (<1%). Extra flags may be passed in $SDCCFLAGS.
set -e
cd "$(dirname "$0")/../.."
V=${1:-release}
ALLOC="--max-allocs-per-node 100000"
BANKED=
case $V in
  release)    FLAGS="-DFP_ASM $ALLOC"; ASM=1; B=build/cpc;;
  asm)        FLAGS="-DFP_ASM"; ASM=1; B=build/cpc-asm;;
  c)          FLAGS=""; ASM=; B=build/cpc-c;;
  banked)     FLAGS="-DFP_ASM $ALLOC"; ASM=1; BANKED=1; B=build/cpc-banked;;
  banked-asm) FLAGS="-DFP_ASM"; ASM=1; BANKED=1; B=build/cpc-banked-asm;;
  *) echo "unknown variant $V (release|asm|c|banked|banked-asm)" >&2; exit 2;;
esac
case " $SDCCFLAGS " in *" --opt-code-speed "*) echo "refusing --opt-code-speed (see compact/README.md)" >&2; exit 2;; esac
SDCC=${SDCC:-sdcc}
command -v "$SDCC" >/dev/null 2>&1 || SDCC=/opt/homebrew/bin/sdcc
BIN=$(dirname "$(command -v "$SDCC")")
HOT="fp fpio fmath fconsts strs expr stmt prog"   # ROM 1 when banked
COLD="token repl"                                # ROM 2 when banked
rm -rf "$B"; mkdir -p "$B"

# cc FLAGS... : compile every C module in parallel (nice'd), wait for all
cc_all() {
  pids=""
  for s in $HOT; do
    nice -n 19 "$SDCC" -mz80 --std-c89 -c "$@" $(seg HOT) -Isrc -I"$B" -o "$B/$s.rel" "src/$s.c" & pids="$pids $!"
  done
  for s in $COLD; do
    nice -n 19 "$SDCC" -mz80 --std-c89 -c "$@" $(seg COLD) -Isrc -I"$B" -o "$B/$s.rel" "src/$s.c" & pids="$pids $!"
  done
  nice -n 19 "$SDCC" -mz80 --std-c89 -c "$@" $(seg COMMON) -Isrc -I"$B" -o "$B/out.rel" src/out.c & pids="$pids $!"
  nice -n 19 "$SDCC" -mz80 --std-c89 -c "$@" $(seg COMMON) -Isrc -I"$B" -o "$B/hal_cpc.rel" hal/cpc/hal_cpc.c & pids="$pids $!"
  st=0; for p in $pids; do wait $p || st=1; done
  return $st
}
seg() {
  [ -n "$BANKED" ] || return 0
  case $1 in
    HOT)    echo "-DCB_BANKED -DCB_BANK_HOT --codeseg HOT --constseg HOT";;
    COLD)   echo "-DCB_BANKED -DCB_BANK_COLD --codeseg COLD --constseg COLD";;
    COMMON) echo "-DCB_BANKED -DCB_BANK_COMMON";;
  esac
}

RELS=""; for s in $HOT $COLD out hal_cpc; do RELS="$RELS $B/$s.rel"; done
if [ -n "$ASM" ]; then RELS="$RELS $B/fp_z80.rel"; fi

if [ -z "$BANKED" ]; then
  cc_all $FLAGS $SDCCFLAGS
  nice -n 19 "$BIN/sdasz80" -plosgff "$B/crt0.rel" hal/cpc/crt0.s
  [ -z "$ASM" ] || nice -n 19 "$BIN/sdasz80" -plosgff "$B/fp_z80.rel" src/z80/fp_z80.s
  nice -n 19 "$SDCC" -mz80 $FLAGS $SDCCFLAGS --no-std-crt0 --code-loc 0x0080 --data-loc 0x8000 \
    -o "$B/cbasic.ihx" "$B/crt0.rel" $RELS
  nice -n 19 "$BIN/makebin" -s 65536 "$B/cbasic.ihx" "$B/cbasic.full"
else
  # the asm float core goes into ROM 1 with the rest of the hot core
  sed 's/^\([[:space:]]*\.area[[:space:]]*\)_CODE/\1_HOT/' src/z80/fp_z80.s > "$B/fp_z80.s"
  nice -n 19 "$BIN/sdasz80" -plosgff "$B/fp_z80.rel" "$B/fp_z80.s"
  # pass 1 (fast allocator: only the symbol tables matter) -> cross-bank call list
  for g in hot cold common; do : > "$B/bank_$g.h"; done
  cc_all -DFP_ASM $SDCCFLAGS
  node tools/bank.mjs gen "$B"
  # pass 2: the real build, every cross-bank call renamed to its RAM stub
  cc_all $FLAGS $SDCCFLAGS
  node tools/bank.mjs check "$B"
  nice -n 19 "$BIN/sdasz80" -plosgff "$B/crt0.rel" hal/cpc/crt0_banked.s
  nice -n 19 "$BIN/sdasz80" -plosgff "$B/bank.rel" hal/cpc/bank.s
  nice -n 19 "$BIN/sdasz80" -plosgff "$B/bank_stubs.rel" "$B/bank_stubs.s"
  nice -n 19 "$SDCC" -mz80 $FLAGS $SDCCFLAGS --no-std-crt0 --code-loc 0x0080 --data-loc 0x8000 \
    -Wl-b_HOT=0xC000 -Wl-b_COLD=0x1C000 \
    -o "$B/cbasic.ihx" "$B/crt0.rel" "$B/bank.rel" "$B/bank_stubs.rel" $RELS
  node tools/bank.mjs split "$B"
fi
echo "built compact/$B ($FLAGS $SDCCFLAGS)"
