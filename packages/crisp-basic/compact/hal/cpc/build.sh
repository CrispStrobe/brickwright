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
#   cpc-fw       firmware-hosted: three upper ROMs on a CPC firmware's jumpblock
#                (Open CPC firmware): graphics, sound with envelopes, TIME,
#                INKEY$, ESC break, the Locomotive extensions; release flags
#                                                                           [build/cpc-fw]
#   cpc-fw-asm   the same with the default allocator (fast)                 [build/cpc-fw-asm]
#
# Flat images: cbasic.{ihx,map,full}; the first 16 KiB go in the lower ROM and the
# start-up code continues from a RAM copy (see hal/cpc/crt0.s).
# Banked images: lower.rom (common), slot0.rom (ROM 1), slot1.rom (ROM 2); see
# hal/cpc/bank.s and tools/bank.mjs.
# Firmware-hosted images: slot0.rom (ROM 1), slot1.rom (ROM 2), slot2.rom (ROM 3
# with the common code appended); the lower ROM is the firmware. See
# hal/cpc/crt0_fw.s.
#
# Flags follow compact/README.md: keep the default __sdcccall(1) ABI; NEVER use
# --opt-code-speed (larger, not faster, and SDCC 4.5 miscompiled VAL() with it);
# --opt-code-size is not worth it (<1%). Extra flags may be passed in $SDCCFLAGS.
set -e
cd "$(dirname "$0")/../.."
V=${1:-release}
ALLOC="--max-allocs-per-node 100000"
BANKED=
FW=
case $V in
  release)    FLAGS="-DFP_ASM $ALLOC"; ASM=1; B=build/cpc;;
  asm)        FLAGS="-DFP_ASM"; ASM=1; B=build/cpc-asm;;
  c)          FLAGS=""; ASM=; B=build/cpc-c;;
  banked)     FLAGS="-DFP_ASM $ALLOC"; ASM=1; BANKED=1; B=build/cpc-banked;;
  banked-asm) FLAGS="-DFP_ASM"; ASM=1; BANKED=1; B=build/cpc-banked-asm;;
  cpc-fw)     FLAGS="-DFP_ASM $ALLOC"; ASM=1; BANKED=1; FW=1; B=build/cpc-fw;;
  cpc-fw-asm) FLAGS="-DFP_ASM"; ASM=1; BANKED=1; FW=1; B=build/cpc-fw-asm;;
  *) echo "unknown variant $V (release|asm|c|banked|banked-asm|cpc-fw|cpc-fw-asm)" >&2; exit 2;;
esac
case " $SDCCFLAGS " in *" --opt-code-speed "*) echo "refusing --opt-code-speed (see compact/README.md)" >&2; exit 2;; esac
SDCC=${SDCC:-sdcc}
command -v "$SDCC" >/dev/null 2>&1 || SDCC=/opt/homebrew/bin/sdcc
BIN=$(dirname "$(command -v "$SDCC")")
HOT="fp fpio fmath fconsts strs expr stmt prog"   # ROM 1 when banked
COLD="token repl machine"                        # ROM 2 when banked
HAL=hal_cpc                                      # RAM-ring console for the test harness
FEATURES=
COMMON=0xB000                                    # banked: (unused); cpc-fw: see below
COLDHAL=                                         # cold HAL modules (hal/cpc)
COLDOPT=
COLDASM=
ROM3=                                            # cpc-fw: ROM 3 (upper slot 2)
ROM3HAL=
ROM3ASM=
if [ -n "$FW" ]; then
  HAL=hal_fw
  FEATURES="-DHAL_HAS_TIME -DHAL_HAS_INKEY -DHAL_HAS_GRAPHICS -DHAL_HAS_SOUND -DHAL_HAS_ENVELOPES -DHAL_HAS_BREAK -DHAL_ECHO"
  # the Locomotive extensions (src/loco.c, src/files.c), the machine keywords
  # (machine.c) and the extensions' firmware hooks in ROM 3.
  # RAM as on a CPC 6128 (the firmware hands over the pool &0040-&ABFF and the
  # static area &AC00-&B0FF): the common code from &4000 (up to DATA), the
  # data from DATA, the program arena ending at ARENA_TOP, so that the
  # direct-mode line (the arena's top 256 bytes) starts at &AB80 and HIMEM is
  # &AB7F as on a 6128 without a disc ROM; the stack in the static area from
  # &B100 down to ARENA_TOP. tools/bank.mjs split-fw checks that they fit.
  COMMON=0x4000
  DATA=0x4800
  ARENA=19200
  ARENA_TOP=0xAC80
  FEATURES="$FEATURES -DHAL_HAS_PEEKPOKE -DCB_LOCO -DHAL_HAS_LOCO -DARENA_SIZE=$ARENA -DARENA_AT=$((ARENA_TOP - ARENA)) -DMAXVARS=200 -DNAMESZ=1400"
  # files (src/files.c, ROM 3) through the cassette/AMSDOS entries, 2 KiB buffers
  FEATURES="$FEATURES -DHAL_HAS_FILES -DHAL_FILE_BUF=2048"
  COLD="token repl"
  ROM3="machine loco files"
  ROM3HAL=hal_fwx
  ROM3ASM=fwx
  COLDOPT=--opt-code-size                        # cold code: size over speed
fi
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
  for s in $COLDHAL; do
    nice -n 19 "$SDCC" -mz80 --std-c89 -c "$@" $(seg COLD) -Isrc -I"$B" -o "$B/$s.rel" "hal/cpc/$s.c" & pids="$pids $!"
  done
  for s in $ROM3; do
    nice -n 19 "$SDCC" -mz80 --std-c89 -c "$@" $(seg ROM3) -Isrc -I"$B" -o "$B/$s.rel" "src/$s.c" & pids="$pids $!"
  done
  for s in $ROM3HAL; do
    nice -n 19 "$SDCC" -mz80 --std-c89 -c "$@" $(seg ROM3) -Isrc -I"$B" -o "$B/$s.rel" "hal/cpc/$s.c" & pids="$pids $!"
  done
  nice -n 19 "$SDCC" -mz80 --std-c89 -c "$@" $(seg COMMON) -Isrc -I"$B" -o "$B/out.rel" src/out.c & pids="$pids $!"
  nice -n 19 "$SDCC" -mz80 --std-c89 -c "$@" $(seg COMMON) -Isrc -I"$B" -o "$B/$HAL.rel" hal/cpc/$HAL.c & pids="$pids $!"
  st=0; for p in $pids; do wait $p || st=1; done
  return $st
}
seg() {
  [ -n "$BANKED" ] || return 0
  case $1 in
    HOT)    echo "-DCB_BANKED -DCB_BANK_HOT --codeseg HOT --constseg HOT";;
    COLD)   echo "-DCB_BANKED -DCB_BANK_COLD --codeseg COLD --constseg COLD $COLDOPT";;
    ROM3)   echo "-DCB_BANKED -DCB_BANK_ROM3 --codeseg ROM3 --constseg ROM3";;
    COMMON) echo "-DCB_BANKED -DCB_BANK_COMMON";;
  esac
}

RELS=""; for s in $HOT $COLD $COLDHAL $COLDASM $ROM3 $ROM3HAL $ROM3ASM out $HAL; do RELS="$RELS $B/$s.rel"; done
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
  for g in hot cold rom3 common; do : > "$B/bank_$g.h"; done
  for s in $COLDASM; do nice -n 19 "$BIN/sdasz80" -plosgff "$B/$s.rel" hal/cpc/$s.s; done
  for s in $ROM3ASM; do nice -n 19 "$BIN/sdasz80" -plosgff "$B/$s.rel" hal/cpc/$s.s; done
  cc_all -DFP_ASM $FEATURES $SDCCFLAGS
  node tools/bank.mjs gen "$B"
  # pass 2: the real build, every cross-bank call renamed to its RAM stub
  cc_all $FLAGS $FEATURES $SDCCFLAGS
  node tools/bank.mjs check "$B"
  if [ -n "$FW" ]; then
    for s in crt0_fw crt0_fw_cold crt0_fw_rom3 bank fw; do nice -n 19 "$BIN/sdasz80" -plosgff "$B/$s.rel" hal/cpc/$s.s; done
    nice -n 19 "$BIN/sdasz80" -plosgff "$B/bank_stubs.rel" "$B/bank_stubs.s"
    # the program arena at its fixed address (src/token.c leaves it out)
    printf '\t.module arena\n\t.globl _arena\n_arena == 0x%04X\n' $((ARENA_TOP - ARENA)) > "$B/arena.s"
    nice -n 19 "$BIN/sdasz80" -plosgff "$B/arena.rel" "$B/arena.s"
    nice -n 19 "$SDCC" -mz80 $FLAGS $SDCCFLAGS --no-std-crt0 --code-loc $COMMON --data-loc $DATA \
      -Wl-b_HOT=0xC000 -Wl-b_COLD=0x1C000 -Wl-b_ROM3=0x2C000 \
      -o "$B/cbasic.ihx" "$B/crt0_fw.rel" "$B/crt0_fw_cold.rel" "$B/crt0_fw_rom3.rel" "$B/bank.rel" "$B/fw.rel" "$B/bank_stubs.rel" "$B/arena.rel" $RELS
    ARENA_AT=$((ARENA_TOP - ARENA)) node tools/bank.mjs split-fw "$B"
    echo "built compact/$B ($FLAGS $FEATURES $SDCCFLAGS)"
    exit 0
  fi
  nice -n 19 "$BIN/sdasz80" -plosgff "$B/crt0.rel" hal/cpc/crt0_banked.s
  nice -n 19 "$BIN/sdasz80" -plosgff "$B/bank.rel" hal/cpc/bank.s
  nice -n 19 "$BIN/sdasz80" -plosgff "$B/bank_stubs.rel" "$B/bank_stubs.s"
  nice -n 19 "$SDCC" -mz80 $FLAGS $SDCCFLAGS --no-std-crt0 --code-loc 0x0080 --data-loc 0x8000 \
    -Wl-b_HOT=0xC000 -Wl-b_COLD=0x1C000 \
    -o "$B/cbasic.ihx" "$B/crt0.rel" "$B/bank.rel" "$B/bank_stubs.rel" $RELS
  node tools/bank.mjs split "$B"
fi
echo "built compact/$B ($FLAGS $SDCCFLAGS)"
