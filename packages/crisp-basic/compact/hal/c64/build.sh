#!/bin/sh
# Commodore 64 build of CrispBASIC Compact (cc65 2.18+; zlib licence).
#   sh compact/hal/c64/build.sh            -> compact/build/c64/cbasic.prg
#
# Output: cbasic.prg, a standard C64 program loaded at $0801 with a one-line
# BASIC stub (10 SYS 2061), so it can be LOADed (or quickloaded) and RUN from
# Pascual's BASIC or any other C64 BASIC. Also cbasic.map and cbasic.lbl
# (VICE label file; the harness reads hal_mark from it).
#
# Memory: cc65's start-up code banks the BASIC ROM out ($01 = $36) and restores
# it on exit, so RAM runs from $0801 to $CFFF. The KERNAL ($E000) and I/O ($D000)
# stay visible. The 1 KiB C stack sits just below $D000 and the program arena
# (program text, arrays and strings) takes all of the rest: the build links
# twice, the second time with ARENA_SIZE set to fill the gap exactly.
# Zero page: cc65 uses $02-$1B; the KERNAL keeps $90-$FF. The hires bitmap
# of MODE 2 / PLOT / DRAW sits in RAM no program can otherwise use: colour
# matrix under the I/O area ($D000), bitmap under the KERNAL ROM ($E000).
#
# Compiler flags may be overridden with $CC65FLAGS (default: -Oirs; -O -Or is
# 1.75 KB smaller and about 5% slower).
set -e
cd "$(dirname "$0")/../.."
B=build/c64
CC65=${CC65:-cc65}
command -v "$CC65" >/dev/null 2>&1 || CC65=/opt/homebrew/bin/cc65
BIN=$(dirname "$(command -v "$CC65")")
OPT=${CC65FLAGS:--Oirs}
STACK=0x400
HIMEM=0xD000
DEFS="-DFP_ASM -DFP_ASM_COPY -DHAL_HAS_TIME -DHAL_HAS_INKEY -DHAL_HAS_GRAPHICS -DHAL_HAS_SOUND -DHAL_HAS_ENVELOPES -DHAL_HAS_BREAK -DHAL_HAS_PEEKPOKE"
MODS="src/fp src/fpio src/fmath src/fconsts src/strs src/expr src/stmt src/prog src/token src/repl src/out src/machine hal/c64/hal_c64 hal/c64/gfx_c64 hal/c64/sound_c64"
rm -rf "$B"; mkdir -p "$B/obj"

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
echo "built compact/$B/cbasic.prg: $SIZE bytes (load \$0801), arena $ARENA bytes, BSS ends \$$END ($OPT)"
