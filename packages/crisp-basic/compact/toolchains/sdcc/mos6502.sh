#!/bin/sh
# SDCC 4.5 mos6502 build of CrispBASIC Compact for the C64 machine of
# harness/c64.mjs, for the toolchain comparison (TOOLCHAINS.md).
#   sh compact/toolchains/sdcc/mos6502.sh OPT [--as-is]
#     OPT  default | size (--max-allocs-per-node 100000 --opt-code-size)
#          | speed (--max-allocs-per-node 100000 --opt-code-speed)
#   -> compact/build/tc/sdcc-6502-OPT/{cbasic.prg,cbasic.map,image.json,sizes.json}
#
# SDCC 4.5's mos6502 back end crashes (SIGSEGV) on "pointer minus a
# non-constant integer" (minimal case: extern unsigned char *p;
# void f(unsigned char n) { p = p - n; }), which the core has three times:
# gc() and str_alloc() in strs.c, store_line() in token.c. With --as-is the
# sources are compiled unchanged (and those two modules fail); by default
# this script compiles copies of strs.c and token.c in the build folder in
# which `x -= n;` is written `x += -(s16)n;` (the same pointer, valid C89),
# the only change. src/ is not modified.
# --stack-auto: SDCC's mos6502 functions are not reentrant by default (locals
# and arguments in static memory), and the core recurses (expr.c's recursive
# descent, eval -> fn_string -> eval); without it every expression with an
# operator after * / ^ or a unary minus goes wrong (BM3-BM7: "Syntax error in
# 510"). Unlike cc65's -Cl it cannot be chosen per module: callers in other
# modules would use the static calling convention.
# Start-up: toolchains/sdcc/crt0_c64.s (BASIC stub, BASIC ROM out, data
# copy, BSS clear); KERNAL calls: toolchains/sdcc/kernal_c64.c. Code from
# $080D, DATA/BSS right after it (below $D000); zero page from $02, which
# must end below $90 (the KERNAL's): --no-zp-spill keeps the register
# spill locations out of it (without it the zero page needs 306 bytes). Pure C
# float core (fp_6502.s is ca65 syntax with the cc65 ABI).
set -e
cd "$(dirname "$0")/../.."
O=${1:-default}
SDCC=${SDCC:-sdcc}
command -v "$SDCC" >/dev/null 2>&1 || SDCC=/opt/homebrew/bin/sdcc
BIN=$(dirname "$(command -v "$SDCC")")
case $O in
  default) OF="--stack-auto --no-zp-spill";;
  size)    OF="--stack-auto --no-zp-spill --max-allocs-per-node 100000 --opt-code-size";;
  speed)   OF="--stack-auto --no-zp-spill --max-allocs-per-node 100000 --opt-code-speed";;
  *) exit 2;;
esac
# ARENA=n: -DARENA_SIZE=n (the stack-auto image does not fit $0801-$CFFF with
# the default 9216-byte arena), build folder sdcc-6502-OPT-arenaN
A=; [ -z "$ARENA" ] || { OF="$OF -DARENA_SIZE=$ARENA"; A=-arena$ARENA; }
B=build/tc/sdcc-6502-$O$A
rm -rf "$B"; mkdir -p "$B/src"
if [ "$2" != --as-is ]; then
  sed 's/^\([[:space:]]*\)dest -= gc_len;/\1dest += -(s16)gc_len;/; s/^\([[:space:]]*\)str_bot -= len;/\1str_bot += -(s16)len;/' src/strs.c > "$B/src/strs.c"
  sed 's/^\([[:space:]]*\)prog_end -= len;/\1prog_end += -(s16)len;/' src/token.c > "$B/src/token.c"
  [ "$(cat src/strs.c src/token.c | grep -c -- '-= \(gc_len\|len\);')" = 3 ] &&
  [ "$(cat "$B/src/strs.c" "$B/src/token.c" | grep -c -- '+= -(s16)')" = 3 ] ||
    { echo "sdcc mos6502: the workaround no longer matches src/strs.c, src/token.c" >&2; exit 1; }
fi
MODS="fp fpio fmath fconsts strs expr stmt prog token repl out machine"
pids=""
for m in $MODS; do
  s=src/$m.c; [ -f "$B/src/$m.c" ] && s=$B/src/$m.c
  nice -n 19 "$SDCC" -mmos6502 --std-c89 $OF -c -Isrc -o "$B/$m.rel" "$s" 2>"$B/$m.log" & pids="$pids $!"
done
nice -n 19 "$SDCC" -mmos6502 --std-c89 $OF -c -Isrc -o "$B/hal_c64.rel" toolchains/hal/hal_c64.c 2>"$B/hal_c64.log" & pids="$pids $!"
nice -n 19 "$SDCC" -mmos6502 $OF -c -o "$B/kernal_c64.rel" toolchains/sdcc/kernal_c64.c 2>"$B/kernal_c64.log" & pids="$pids $!"
st=0; for p in $pids; do wait $p || st=1; done
if [ $st != 0 ]; then
  for m in $MODS hal_c64 kernal_c64; do [ -f "$B/$m.rel" ] || echo "sdcc mos6502: $m.c: $(grep -v warning "$B/$m.log" | tail -1)" >&2; done
  exit 1
fi
"$BIN/sdas6500" -plosgff "$B/crt0.rel" toolchains/sdcc/crt0_c64.s
RELS=""; for m in $MODS hal_c64 kernal_c64; do RELS="$RELS $B/$m.rel"; done
# two links: the first finds the end of the code (XINIT), the second puts
# DATA/BSS there (--xram-loc)
link() { nice -n 19 "$SDCC" -mmos6502 $OF --no-std-crt0 --code-loc 0x0801 --data-loc 0x0002 --xram-loc $1 \
  -o "$B/cbasic.ihx" "$B/crt0.rel" $RELS; }
link 0x8000
END=$(printf '0x%X' $(( $(perl -ne 'if (/^XINIT\s+([0-9A-F]+)\s+([0-9A-F]+)/) { print hex($1) + hex($2); exit }' "$B/cbasic.map") )))
link $END
# PRG: load address + the bytes from $0801 to the end of the code
node --input-type=module -e "
import fs from 'node:fs';
const mem = new Uint8Array(65536); let lo = 65536, hi = 0;
for (const l of fs.readFileSync('$B/cbasic.ihx', 'utf8').split(/\r?\n/)) {
  if (!l.startsWith(':') || l.slice(7, 9) !== '00') continue;
  const n = parseInt(l.slice(1, 3), 16), a = parseInt(l.slice(3, 7), 16);
  for (let i = 0; i < n; i++) mem[a + i] = parseInt(l.slice(9 + 2 * i, 11 + 2 * i), 16);
  lo = Math.min(lo, a); hi = Math.max(hi, a + n);
}
if (lo !== 0x0801) throw new Error('image starts at ' + lo.toString(16));

const bss = fs.readFileSync('$B/cbasic.map', 'utf8').match(/^BSS\s+([0-9A-F]+)\s+([0-9A-F]+)/m);
if (bss && parseInt(bss[1], 16) + parseInt(bss[2], 16) > 0xD000) throw new Error('BSS ends at ' + (parseInt(bss[1], 16) + parseInt(bss[2], 16)).toString(16) + ', above \$CFFF: does not fit');
fs.writeFileSync('$B/cbasic.prg', Buffer.concat([Buffer.from([1, 8]), Buffer.from(mem.subarray(0x0801, hi))]));
"
sym() { awk -v s="$1" '$2 == s { print $1 }' "$B/cbasic.map" | head -1; }
MARK=$(sym _hal_mark); WAIT=$(sym _hal_waiting)
echo "{\"machine\":\"c64\",\"prg\":\"cbasic.prg\",\"mark\":$((0x$MARK)),\"waiting\":$((0x$WAIT))}" > "$B/image.json"
# sizes: CODE + RODATA + XINIT (+ _CODE, GSINIT, GSFINAL) per module from the
# .rel area headers; total = the PRG minus its load address
{
  printf '{"modules":{'
  sep=
  for m in $MODS hal_c64; do
    n=$(perl -ne '$s += hex($2) if /^A (_CODE|CODE|RODATA|XINIT|GSINIT|GSFINAL) size ([0-9A-F]+)/; END { print $s + 0 }' "$B/$m.rel")
    printf '%s"%s":%s' "$sep" "$m" "$n"; sep=,
  done
  printf '},"total":%s}\n' "$(( $(wc -c < "$B/cbasic.prg") - 2 ))"
} > "$B/sizes.json"
echo "built compact/$B: $(cat "$B/sizes.json")"
