#!/bin/sh
# z88dk build of CrispBASIC Compact for the CPC test machine (harness/cpc.mjs),
# for the toolchain comparison (compact/toolchains/TOOLCHAINS.md).
#   Z88DK=/path/to/z88dk sh compact/toolchains/z88dk/build.sh COMPILER OPT
#     COMPILER  sccz80 | zsdcc      (z88dk's own compiler, or its patched SDCC)
#     OPT       size | speed
#   -> compact/build/tc/z88dk-COMPILER-OPT/{cbasic.bin,cbasic.map,image.json,sizes.json}
#
# Pure C float core (as hal/cpc/build.sh c): fp_z80.s is SDCC-assembler syntax
# with the __sdcccall(1) ABI; z88dk's assembler (z80asm) does not read it.
# Start-up: z88dk's classic +z80 crt0 (zlib-style z88dk licence, the
# "Clarified Artistic License"), configured with pragmas to the memory map of
# hal/cpc/crt0.s: code at 0 (ROM model: initialised data copied to RAM),
# data/BSS from &8000, stack at &BD00, no stdio, and crt_preamble.asm
# switching the CPC ROMs off. HAL: toolchains/hal/hal_cpc.c.
set -e
cd "$(dirname "$0")/../.."
C=${1:-sccz80}; O=${2:-size}
Z88DK=${Z88DK:?set Z88DK to the z88dk directory (bin/zcc, lib/config)}
export ZCCCFG=$Z88DK/lib/config PATH=$Z88DK/bin:$PATH
case $C in
  sccz80) CF="-clib=classic -DCB_NATIVE16"
          case $O in size) OF="-O3";; speed) OF="-O3 --opt-code-speed";; esac;;
  zsdcc)  CF="-clib=classic -compiler=sdcc"
          case $O in size) OF="-SO3 --opt-code-size --max-allocs-per-node200000";; speed) OF="-SO3 --max-allocs-per-node200000";; esac;;
  *) echo "COMPILER: sccz80 | zsdcc" >&2; exit 2;;
esac
# OFLAGS (with a name in OPT, e.g. OFLAGS=-O2 ... sccz80 O2) overrides the flags
case $O in size|speed) ;; *) OF=${OFLAGS:?OPT is size or speed, or set OFLAGS};; esac
B=build/tc/z88dk-$C-$O
rm -rf "$B"; mkdir -p "$B/obj"
MODS="fp fpio fmath fconsts strs expr stmt prog token repl out machine"
PRAGMAS="-pragma-define:CRT_ORG_CODE=0 -pragma-define:CRT_ORG_BSS=0x8000 -pragma-define:REGISTER_SP=0xBD00
  -pragma-define:CRT_ENABLE_STDIO=0 -pragma-define:CLIB_EXIT_STACK_SIZE=0 -pragma-define:CRT_INCLUDE_PREAMBLE=1"
# objects (also for the per-module sizes), compiled in parallel
pids=""
for m in $MODS; do
  nice -n 19 zcc +z80 $CF $OF -Isrc -c -o "$B/obj/$m.o" "src/$m.c" 2>"$B/obj/$m.log" & pids="$pids $!"
done
nice -n 19 zcc +z80 $CF $OF -Isrc -c -o "$B/obj/hal_cpc.o" toolchains/hal/hal_cpc.c 2>"$B/obj/hal_cpc.log" & pids="$pids $!"
st=0; for p in $pids; do wait $p || st=1; done
[ $st = 0 ] || { cat "$B"/obj/*.log >&2; exit 1; }
OBJS=""; for m in $MODS hal_cpc; do OBJS="$OBJS $PWD/$B/obj/$m.o"; done
# link from the folder with crt_preamble.asm (the crt0 INCLUDEs it)
(cd toolchains/z88dk && nice -n 19 zcc +z80 $CF $OF -m $PRAGMAS -o "../../$B/cbasic.bin" $OBJS)
MARK=$(awk '$1 == "_hal_mark" { sub(/^\$/, "", $3); print $3 }' "$B/cbasic.map")
echo "{\"machine\":\"cpc\",\"bin\":\"cbasic.bin\",\"mark\":$((0x$MARK))}" > "$B/image.json"
# sizes: code + rodata + initialised data per object (z80nm), total = the image
{
  printf '{"modules":{'
  sep=
  for m in $MODS hal_cpc; do
    n=$(z88dk-z80nm "$B/obj/$m.o" | awk '/^  Section (code|rodata|data)/ { s += $3 } END { print s + 0 }')
    printf '%s"%s":%s' "$sep" "$m" "$n"; sep=,
  done
  printf '},"total":%s}\n' "$(wc -c < "$B/cbasic.bin" | tr -d ' ')"
} > "$B/sizes.json"
echo "built compact/$B: $(cat "$B/sizes.json")"
