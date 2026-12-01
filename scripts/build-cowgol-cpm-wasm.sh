#!/usr/bin/env bash
# SPDX-License-Identifier: BSD-3-Clause
# Reproduce the legacy zmac payload. Use stage-cowgol-cpm-upstream.py for the shipped CP/M package.
# Run stc-compiler/scripts/build-cowgol-bundle.py for z80-cpm and i8080-cpm
# first. Pass its clean Cowgol checkout, resulting bundle, and a new output.
set -euo pipefail
if [[ $# != 3 ]]; then
    echo 'Usage: build-cowgol-cpm-wasm.sh COWGOL_CHECKOUT NATIVE_BUNDLE NEW_OUTPUT' >&2
    exit 2
fi
cow=$(cd "$1" && pwd)
bundle=$(cd "$2" && pwd)
mkdir "$3"
out=$(cd "$3" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

cowgol_commit=79fae512b5c81133bad9243e3e72d100e1135bbf
service_commit=b6eb7a33298c79c550a5ac50fefcd632e0bf7144
emscripten_commit=7a2d97d627ff4945eae28847ce0387ac52b92c09 # 6.0.2
[[ $(git -C "$cow" rev-parse HEAD) == "$cowgol_commit" ]]
[[ -z $(git -C "$cow" status --porcelain --untracked-files=no) ]]
[[ $(emcc --version | sed -n '1p') == *' 6.0.2'* ]]
python3 - "$bundle/manifest.json" "$cowgol_commit" <<'PY'
import json, sys
with open(sys.argv[1]) as manifest:
    assert json.load(manifest)["source_commit"] == sys.argv[2]
PY

# Fixed WebAssembly memory keeps its buffer compatible with browser TextDecoder.
flags=(-sMODULARIZE=1 -sEXPORT_ES6=1 -sENVIRONMENT=web,worker,node -sEXIT_RUNTIME=1
       -sFORCE_FILESYSTEM=1 -sEXPORTED_RUNTIME_METHODS=FS -sALLOW_MEMORY_GROWTH=0
       -sINITIAL_MEMORY=33554432
       -sSTACK_SIZE=1048576 -sDYNAMIC_EXECUTION=0)
while IFS=: read -r area target name; do
    generated="$cow/.obj/src/$area/+src/$area/+$target/cowlink/$target.c"
    emcc -std=gnu99 -O2 -w -fwrapv -fno-strict-aliasing -I"$cow/rt/cgen" "$generated" "${flags[@]}" -o "$out/$name.mjs"
done <<'STAGES'
cowfe:cowfe-for-16bit-with-nncgen:cowfe-16bit
cowbe:cowbe-for-z80-with-ncgen:cowbe-z80
cowbe:cowbe-for-8080-with-ncgen:cowbe-8080
cowlink:cowlink-for-ncpmz-with-ncgen:cowlink-ncpmz
cowlink:cowlink-for-ncpm-with-ncgen:cowlink-ncpm
STAGES

parser="$cow/.obj/third_party/zmac/+parser/parser.c"
zmac="$cow/third_party/zmac"
emcc -O2 -w -include unistd.h -I"$zmac" -I"${parser%/*}" -c "$parser" -o "$work/parser.o"
emcc -O2 -w -I"$zmac" -c "$zmac/mio.c" -o "$work/mio.o"
em++ -O2 -w -I"$zmac" -c "$zmac/zi80dis.cpp" -o "$work/dis.o"
em++ "$work/parser.o" "$work/mio.o" "$work/dis.o" "${flags[@]}" -o "$out/zmac.mjs"

for family in cpm cpmz; do
    mkdir -p "$out/rt/$family"
    cp "$bundle/rt/$family/"*.coh "$bundle/rt/$family/cowgol.coo" "$out/rt/$family/"
done
cp "$bundle/rt/"*.coh "$out/rt/"
mkdir "$out/licenses"
cp "$cow/COPYING" "$out/licenses/Cowgol-BSD-2-Clause.txt"
cp "$zmac/COPYING.publicdomain" "$out/licenses/zmac-public-domain.txt"
emroot=$(em-config EMSCRIPTEN_ROOT)
cp "$emroot/system/lib/libc/musl/COPYRIGHT" "$out/licenses/MUSL-COPYRIGHT.txt"
cp "$emroot/system/lib/compiler-rt/LICENSE.TXT" "$out/licenses/COMPILER-RT-LICENSE.txt"
cp "$emroot/system/lib/libcxx/LICENSE.TXT" "$out/licenses/LIBCXX-LICENSE.txt"
cp "$emroot/system/lib/libcxxabi/LICENSE.TXT" "$out/licenses/LIBCXXABI-LICENSE.txt"
for notice in LICENSE AUTHORS; do
    if [[ -f "$emroot/$notice" ]]; then
        cp "$emroot/$notice" "$out/licenses/EMSCRIPTEN-$notice.txt"
    else
        curl -fsSL "https://raw.githubusercontent.com/emscripten-core/emscripten/${emscripten_commit}/$notice" -o "$out/licenses/EMSCRIPTEN-$notice.txt"
    fi
done

python3 - "$out" "$cowgol_commit" "$service_commit" <<'PY'
import hashlib, json, sys
from pathlib import Path

out = Path(sys.argv[1])
tools = {}
for glue in sorted(out.glob("*.mjs")):
    tools[glue.stem] = {
        "module": glue.name, "wasm": glue.with_suffix(".wasm").name,
        "license": "public domain" if glue.stem == "zmac" else "BSD-2-Clause",
    }
files = {}
for path in sorted(entry for entry in out.rglob("*") if entry.is_file()):
    data = path.read_bytes()
    files[path.relative_to(out).as_posix()] = {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
manifest = {
    "schemaVersion": 1, "format": "brickwright-cowgol-wasm", "payload": "bundled",
    "cowgolCommit": sys.argv[2], "serviceCommit": sys.argv[3],
    "compiler": "Emscripten 6.0.2", "tools": tools, "files": files,
}
(out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
PY
