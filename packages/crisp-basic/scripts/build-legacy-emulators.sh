#!/usr/bin/env bash
# SPDX-License-Identifier: BSD-3-Clause
# Independent test CPU oracles only; no compiler/runtime is fetched from Cowgol.
set -euo pipefail
repo=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
destination=${1:-"$repo/.build/legacy-emulators"}
mkdir -p "$destination"
destination=$(cd "$destination" && pwd)
host_cc=${CC:-cc}
apout_commit=e88a446ace064f5a41e1a47d9ae8278b83b27a20
musashi_commit=313ebf1bd9f4d0d93341eb5ce21fd8a119e9dbdd

fetch_pinned() {
    local name=$1 url=$2 revision=$3 source="$destination/sources/$1"
    if [[ ! -d "$source/.git" ]]; then
        mkdir -p "$source"
        git -C "$source" init -q
        git -C "$source" remote add origin "$url"
    fi
    [[ $(git -C "$source" remote get-url origin) == "$url" ]] || { echo "Unexpected $name origin" >&2; exit 1; }
    if ! git -C "$source" cat-file -e "$revision^{commit}" 2>/dev/null; then
        git -C "$source" fetch --quiet --depth 1 origin "$revision"
    fi
    git -C "$source" -c advice.detachedHead=false checkout --quiet --detach "$revision"
    [[ $(git -C "$source" rev-parse HEAD) == "$revision" ]]
    [[ -z $(git -C "$source" status --porcelain) ]] || { echo "$name checkout has local edits" >&2; exit 1; }
}
fetch_pinned apout https://github.com/DoctorWkt/Apout.git "$apout_commit"
fetch_pinned musashi https://github.com/kstenerud/Musashi.git "$musashi_commit"

work=$(mktemp -d "$destination/.build-XXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/apout" "$work/musashi" "$destination/bin"
git -C "$destination/sources/apout" archive "$apout_commit" | tar -xf - -C "$work/apout"
git -C "$destination/sources/musashi" archive "$musashi_commit" | tar -xf - -C "$work/musashi"
patch -s -d "$work/apout" -p1 < "$repo/tests/fixtures/apout-align-stack.patch"
patch -s -d "$work/apout" -p1 < "$repo/tests/fixtures/apout-fixed-width.patch"

apout_sources=(aout branch bsd_ioctl bsd_signal bsdtrap cpu debug double ea fp itab ke11a magic main single v1trap v7trap)
apout_files=()
for name in "${apout_sources[@]}"; do apout_files+=("$work/apout/$name.c"); done
"$host_cc" -O2 -fcommon -DEMUV1 -DNATIVES -DRUN_V1_RAW -DDEBUG -DZERO_MEMORY -DWRITEBASE -DHEX \
    "${apout_files[@]}" -lm -o "$work/apout-v7"
"$host_cc" -O2 -fcommon -I"$work/apout" "$repo/tests/fixtures/compiler-bk-oracle.c" \
    "$work/apout/"{cpu,itab,branch,double,ea,single,fp,ke11a}.c -lm -o "$work/bk-oracle"

cp "$repo/tests/fixtures/m68000-oracle-config.h" "$work/musashi/m68kconf.h"
"$host_cc" -O2 "$work/musashi/m68kmake.c" -o "$work/m68kmake"
"$work/m68kmake" "$work/musashi" "$work/musashi/m68k_in.c" > "$work/m68kmake.log"
"$host_cc" -O2 -I"$work/musashi" "$repo/tests/fixtures/compiler-m68000-oracle.c" \
    "$work/musashi/"{m68kcpu,m68kops,m68kdasm}.c "$work/musashi/softfloat/softfloat.c" \
    -lm -o "$work/m68000-oracle"

for name in apout-v7 bk-oracle m68000-oracle; do mv "$work/$name" "$destination/bin/$name"; done
python3 - "$destination" "$apout_commit" "$musashi_commit" "$repo" <<'PY'
import hashlib, json, pathlib, sys
root, apout, musashi, repo = pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3], pathlib.Path(sys.argv[4])
record = {'schemaVersion': 1, 'purpose': 'independent test CPU oracles; never linked into target programs',
          'apout': {'repository': 'https://github.com/DoctorWkt/Apout', 'commit': apout,
                    'patches': {name: hashlib.sha256((repo/'tests/fixtures'/name).read_bytes()).hexdigest()
                                for name in ['apout-align-stack.patch', 'apout-fixed-width.patch']}},
          'musashi': {'repository': 'https://github.com/kstenerud/Musashi', 'commit': musashi},
          'binaries': {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((root/'bin').iterdir())}}
(root/'manifest.json').write_text(json.dumps(record, indent=2)+'\n')
PY
printf 'Built independent test oracles in %s/bin\n' "$destination"
printf 'CRISP_BASIC_M68000_ORACLE=%s/bin/m68000-oracle\n' "$destination"
printf 'CRISP_BASIC_BK_ORACLE=%s/bin/bk-oracle\n' "$destination"
printf 'CRISP_BASIC_V7_ORACLE=%s/bin/apout-v7\n' "$destination"
