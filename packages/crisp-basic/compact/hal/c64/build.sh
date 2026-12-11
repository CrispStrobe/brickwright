#!/bin/sh
# Commodore 64 build of CrispBASIC Compact.
#   sh compact/hal/c64/build.sh [TOOLCHAIN]
#     (none)     the default toolchain (llvm-mos)            -> compact/build/c64/
#     llvm-mos   llvm-mos SDK, -Oz -flto (Apache-2.0 WITH LLVM-exception)
#                                                            -> compact/build/c64-llvm-mos/
#     cc65       cc65 2.18+, -Oirs (zlib), the fallback       -> compact/build/c64-cc65/
#
# The llvm-mos SDK is found in $LLVM_MOS, else in ~/.cache/llvm-mos-sdk*/llvm-mos
# (the release archive llvm-mos-macos.tar.xz / llvm-mos-linux.tar.xz unpacked
# there; built and tested with v23.4.0).
#
# Output: cbasic.prg, a standard C64 program loaded at $0801 with a one-line
# BASIC stub (SYS to the start-up code), so it can be LOADed (or quickloaded)
# and RUN from Pascual's BASIC or any other C64 BASIC. Also cbasic.map and
# cbasic.lbl (VICE label file, cc65 names with a leading underscore; the
# harness reads hal_mark and hal_waiting from it).
#
# Memory: the start-up code banks the BASIC ROM out ($01 = $36), so RAM runs
# from $0801 to $CFFF. The KERNAL ($E000) and I/O ($D000) stay visible. The
# 1 KiB C stack sits just below $D000 and the program arena (program text,
# arrays and strings) takes all of the rest: the build links twice, the
# second time with ARENA_SIZE set to fill the gap exactly.
# Zero page: $02-$8F (BASIC's, unused while Compact runs; the KERNAL keeps
# $90-$FF): cc65's registers and the float core's scratch, or llvm-mos's
# imaginary registers, the assembly's scratch and the variables its
# whole-program optimisation puts there. The hires bitmap of MODE 2 / PLOT /
# DRAW sits in RAM no program can otherwise use: colour matrix under the I/O
# area ($D000), bitmap under the KERNAL ROM ($E000).
#
# The assembly (kernal.s, bitmap.s, sound.s, src/m6502/fp_6502.s) is ca65
# source; the llvm-mos build translates it with tools/ca65-gnu.mjs (the parts
# that depend on the calling convention are under .ifdef LLVM_MOS).
#
# Compiler flags may be overridden with $CC65FLAGS (default: -Oirs; -O -Or is
# 1.75 KB smaller and about 5% slower) or $LLVMMOSFLAGS (default: -Oz -flto;
# -Os is 4.1 KB larger, -O1 6.3 KB, which the program arena loses).
set -e
cd "$(dirname "$0")/../.."
DEFAULT=llvm-mos
TC=${1:-$DEFAULT}
case $TC in
  cc65|llvm-mos) ;;
  *) echo "unknown toolchain $TC (cc65|llvm-mos)" >&2; exit 2;;
esac
if [ -n "$1" ]; then B=build/c64-$TC; else B=build/c64; fi
STACK=0x400
HIMEM=0xD000
DEFS="-DFP_ASM -DFP_ASM_COPY -DHAL_HAS_TIME -DHAL_HAS_INKEY -DHAL_HAS_GRAPHICS -DHAL_HAS_SOUND -DHAL_HAS_ENVELOPES -DHAL_HAS_BREAK -DHAL_HAS_PEEKPOKE"
MODS="src/fp src/fpio src/fmath src/fconsts src/strs src/expr src/stmt src/prog src/token src/repl src/out src/machine hal/c64/hal_c64 hal/c64/gfx_c64 hal/c64/sound_c64"
ASMS="hal/c64/kernal hal/c64/bitmap hal/c64/sound src/m6502/fp_6502"
rm -rf "$B"; mkdir -p "$B/obj"

if [ "$TC" = llvm-mos ]; then
  if [ -z "$LLVM_MOS" ]; then
    for d in "$HOME"/.cache/llvm-mos-sdk*/llvm-mos; do [ -x "$d/bin/mos-c64-clang" ] && LLVM_MOS=$d; done
  fi
  CC="$LLVM_MOS/bin/mos-c64-clang"
  [ -x "$CC" ] || { echo "llvm-mos SDK not found: set LLVM_MOS (or build with: sh $0 cc65)" >&2; exit 2; }
  OPT=${LLVMMOSFLAGS:--Oz -flto}
  # the assembly: ca65 source -> GNU syntax -> objects
  AOBJS=""
  for a in $ASMS; do
    n=$(basename $a)
    node tools/ca65-gnu.mjs "$a.s" "$B/obj/$n.s"
    nice -n 19 "$CC" -c -o "$B/obj/$n.o" "$B/obj/$n.s"
    AOBJS="$AOBJS $B/obj/$n.o"
  done
  # the assembly's zero page, kept out of the compiler's LTO allocation
  ZP=0; for o in $AOBJS; do
    ZP=$(( ZP + $("$LLVM_MOS/bin/llvm-size" -A "$o" | awk '$1 ~ /^\.zp/ { s += $2 } END { print s + 0 }') ))
  done
  OPT="$OPT -mreserve-zp=$ZP"
  SRCS=""; for m in $MODS; do SRCS="$SRCS $m.c"; done
  NM="$LLVM_MOS/bin/llvm-nm"
  # link ARENA_SIZE: the whole program in one compile (LTO)
  link() {
    nice -n 19 "$CC" -std=gnu89 -Isrc $OPT -Wno-everything $DEFS -DARENA_SIZE=$1 \
      -Wl,-Map,"$B/cbasic.map" -o "$B/cbasic.prg" $SRCS $AOBJS
  }
  heap() { "$NM" "$B/cbasic.prg.elf" | awk '$3 == "__heap_start" { print substr($1, length($1) - 3) }'; }
  link 1024
  ARENA=$(( HIMEM - STACK - 0x$(heap) + 1024 ))
  link $ARENA
  END=$(heap)
  [ $(( 0x$END )) -le $(( HIMEM - STACK )) ] || { echo "data ends at \$$END, above the stack" >&2; exit 1; }
  # VICE label file with cc65's names (the harness and tools read it)
  "$NM" "$B/cbasic.prg.elf" | awk 'NF == 3 && $2 ~ /[TtDdBbRr]/ && $3 !~ /^\./ { printf "al %s ._%s\n", toupper(substr($1, length($1) - 3)), $3 }' > "$B/cbasic.lbl"
  SIZE=$(wc -c < "$B/cbasic.prg" | tr -d ' ')
  echo "built compact/$B/cbasic.prg: $SIZE bytes (load \$0801), arena $ARENA bytes, data ends \$$END (llvm-mos $OPT)"
  exit 0
fi

CC65=${CC65:-cc65}
command -v "$CC65" >/dev/null 2>&1 || CC65=/opt/homebrew/bin/cc65
BIN=$(dirname "$(command -v "$CC65")")
OPT=${CC65FLAGS:--Oirs}

# Every module is compiled for each link: ARENA_SIZE is used all over the core.
# cc1 ARENA_SIZE MODULE: compile one C module. The core is compiled for target
# "none": the c64 target would translate string and character literals to
# PETSCII, while the core works in ASCII and the HAL converts at the console.
# Modules none of whose functions is re-entered while its locals are live get
# static locals (-Cl: no C-stack traffic, much faster on the 6502). expr.c
# (recursive descent) and strs.c (fn_string -> eval -> fn_string) keep them
# on the C stack.
STATIC_LOCALS="fp fpio fmath fconsts stmt prog token repl out hal_c64 gfx_c64 sound_c64"
cc1() {
  o="$B/obj/$(basename "$2")"
  cl=; case " $STATIC_LOCALS " in *" $(basename "$2") "*) cl=-Cl;; esac
  nice -n 19 "$CC65" -t none --cpu 6502 -g $OPT $cl $DEFS -DARENA_SIZE=$1 -Isrc -o "$o.s" "$2.c" &&
  nice -n 19 "$BIN/ca65" --cpu 6502 -g -o "$o.o" "$o.s"
}
compile_all() {
  pids=""
  for m in $MODS; do cc1 $1 $m & pids="$pids $!"; done
  st=0; for p in $pids; do wait $p || st=1; done
  return $st
}
nice -n 19 "$BIN/ca65" -t c64 -o "$B/obj/kernal.o" hal/c64/kernal.s
nice -n 19 "$BIN/ca65" --cpu 6502 -o "$B/obj/fp_6502.o" src/m6502/fp_6502.s
nice -n 19 "$BIN/ca65" --cpu 6502 -o "$B/obj/bitmap.o" hal/c64/bitmap.s
nice -n 19 "$BIN/ca65" --cpu 6502 -o "$B/obj/sound.o" hal/c64/sound.s
OBJS=""; for m in $MODS; do OBJS="$OBJS $B/obj/$(basename $m).o"; done
link() {  # link ARENA_SIZE
  compile_all $1
  nice -n 19 "$BIN/ld65" -C hal/c64/c64.cfg -D __STACKSIZE__=$STACK -D __HIMEM__=$HIMEM \
    -m "$B/cbasic.map" -Ln "$B/cbasic.lbl" -o "$B/cbasic.prg" $OBJS "$B/obj/fp_6502.o" "$B/obj/bitmap.o" "$B/obj/sound.o" "$B/obj/kernal.o" c64.lib
}
link 1024
# end of BSS from the segment list of the map: "BSS  <start> <end> <size> <align>"
END=$(awk '$1 == "BSS" && $2 ~ /^[0-9A-F]+$/ { print $3 }' "$B/cbasic.map" | head -1)
ARENA=$(( HIMEM - STACK - 0x$END - 1 + 1024 ))
link $ARENA
END=$(awk '$1 == "BSS" && $2 ~ /^[0-9A-F]+$/ { print $3 }' "$B/cbasic.map" | head -1)
SIZE=$(wc -c < "$B/cbasic.prg" | tr -d ' ')
echo "built compact/$B/cbasic.prg: $SIZE bytes (load \$0801), arena $ARENA bytes, BSS ends \$$END (cc65 $OPT)"
