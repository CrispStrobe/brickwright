#!/bin/sh
# Build CrispBASIC CPC: the generic BBCZ80 interpreter (zlib, R.T. Russell)
# converted to sdasz80 syntax, plus the CPC platform layer (src/cpc.s,
# BSD-3-Clause), as a 16 KiB upper ROM for slot 0.
#
#   rom/cpc/build.sh                 -> rom/cpc/build/crispbasic-cpc.rom
#
# Needs SDCC (sdasz80, sdldz80, makebin), Python 3 and git. BBCZ80 is fetched
# at the pinned commit unless BBCZ80 points at a checkout.
set -eu
cd "$(dirname "$0")"
BBCZ80_COMMIT=1e932b5ad88e13edda54c785d0ce26ff6fa42089
mkdir -p build
if [ -z "${BBCZ80:-}" ]; then
    BBCZ80=build/BBCZ80
    if [ ! -d "$BBCZ80/.git" ]; then
        git clone -q https://github.com/rtrussell/BBCZ80 "$BBCZ80"
    fi
    git -C "$BBCZ80" -c advice.detachedHead=false checkout -q "$BBCZ80_COMMIT"
fi
for m in MAIN EXEC EVAL MATH; do
    python3 -I tools/m80tosdas.py "$BBCZ80/src/$m.Z80" "build/$(echo $m | tr A-Z a-z).s"
done
python3 -I tools/m80tosdas.py "$BBCZ80/src/DATA.Z80" build/data.s _DATA
# zlib licence, clause 2: altered versions are plainly marked. The name
# "BBC BASIC" is not transferable to a derived work.
python3 -I tools/mark-altered.py build/main.s
for m in main exec eval math data; do sdasz80 -plosgff -o "build/$m.rel" "build/$m.s"; done
python3 -I tools/gen-asmb-link.py tramp "$BBCZ80/src/ASMB.Z80" "$BBCZ80/src/DATA.Z80" build/asmb-tramp.inc
sdasz80 -plosgff -o build/cpc.rel src/cpc.s
sdldz80 -n -m -i build/crispbasic-cpc.ihx -b _HEADER=0xC000 -b _CODE=0xC009 -b _DATA=0x4000 \
    build/main.rel build/exec.rel build/eval.rel build/math.rel build/data.rel build/cpc.rel >/dev/null
makebin -s 65536 build/crispbasic-cpc.ihx build/crispbasic-cpc.full
tail -c 16384 build/crispbasic-cpc.full > build/crispbasic-cpc.rom
python3 -I tools/check-layout.py build/crispbasic-cpc.map
echo "build/crispbasic-cpc.rom: $(wc -c < build/crispbasic-cpc.rom | tr -d ' ') bytes"

# Upper ROM 1: the inline assembler. JP ASSEM at &C000 is its signature.
python3 -I tools/m80tosdas.py "$BBCZ80/src/ASMB.Z80" build/asmb.s
python3 -I tools/gen-asmb-link.py syms "$BBCZ80/src/ASMB.Z80" "$BBCZ80/src/DATA.Z80" build/crispbasic-cpc.map build/rom1-syms.s
printf '\t.module rom1head\n\t.globl ASSEM\n\t.area _HEADER (ABS)\n\t.org 0xC000\n\tjp ASSEM\n' > build/rom1-head.s
for m in asmb rom1-syms rom1-head; do sdasz80 -plosgff -o "build/$m.rel" "build/$m.s"; done
sdldz80 -n -m -i build/crispbasic-cpc-asm.ihx -b _HEADER=0xC000 -b _CODE=0xC003 \
    build/rom1-head.rel build/asmb.rel build/rom1-syms.rel >/dev/null
makebin -s 65536 build/crispbasic-cpc-asm.ihx build/crispbasic-cpc-asm.full
tail -c 16384 build/crispbasic-cpc-asm.full > build/crispbasic-cpc-asm.rom
python3 - build/crispbasic-cpc-asm.map <<'PY'
import re, sys
text = open(sys.argv[1]).read()
m = re.search(r'^_CODE\s+([0-9A-F]+)\s+([0-9A-F]+)', text, re.M)
end = int(m.group(1), 16) + int(m.group(2), 16)
print(f'assembler ROM: _CODE ends &{end - 1:04X}, free {0x10000 - end} bytes')
assert end <= 0x10000
PY
echo "build/crispbasic-cpc-asm.rom: $(wc -c < build/crispbasic-cpc-asm.rom | tr -d ' ') bytes"
