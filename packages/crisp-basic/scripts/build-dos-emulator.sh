#!/usr/bin/env bash
# SPDX-License-Identifier: BSD-3-Clause
# Standalone independent DOS CPU oracle. Nothing is linked into target programs.
set -euo pipefail
repo=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
destination=${1:-"$repo/.build/dos-emulator"}
mkdir -p "$destination"
destination=$(cd "$destination" && pwd)
source="$destination/source"
revision=9d8698d06e67359bc8b230c2d19d5b1503e60819
url=https://github.com/dmsc/emu2.git
host_cc=${CC:-cc}

if [[ ! -d "$source/.git" ]]; then
    mkdir -p "$source"
    git -C "$source" init -q
    git -C "$source" remote add origin "$url"
fi
[[ $(git -C "$source" remote get-url origin) == "$url" ]] || { echo 'Unexpected emu2 origin' >&2; exit 1; }
if ! git -C "$source" cat-file -e "$revision^{commit}" 2>/dev/null; then
    git -C "$source" fetch --quiet --depth 1 origin "$revision"
fi
git -C "$source" -c advice.detachedHead=false checkout --quiet --detach "$revision"
[[ $(git -C "$source" rev-parse HEAD) == "$revision" ]]
[[ -z $(git -C "$source" status --porcelain) ]] || { echo 'emu2 checkout has local edits' >&2; exit 1; }

work=$(mktemp -d "$destination/.build-XXXXXX")
trap 'rm -rf "$work"' EXIT
git -C "$source" archive "$revision" | tar -xf - -C "$work"
mkdir -p "$work/tmp"
source_epoch=$(git -C "$source" show -s --format=%ct "$revision")
TMPDIR="$work/tmp" SOURCE_DATE_EPOCH="$source_epoch" make -C "$work" -j2 CC="$host_cc" \
    CFLAGS='-O2 -Wall -Werror=implicit-function-declaration'
mkdir -p "$destination/bin"
mv "$work/emu2" "$destination/bin/emu2"
cp "$work/LICENSE" "$destination/LICENSE.emu2"
python3 - "$destination" "$revision" "$url" "$host_cc" "$source_epoch" <<'PY'
import hashlib, json, pathlib, subprocess, sys
root = pathlib.Path(sys.argv[1])
record = {'schemaVersion': 1, 'purpose': 'independent test-only 8086/DOS CPU oracle; never linked into target programs',
          'repository': sys.argv[3], 'commit': sys.argv[2], 'patches': [], 'sourceDateEpoch': int(sys.argv[5]),
          'license': {'name': 'GNU General Public License, Version 2 (upstream LICENSE)', 'file': 'LICENSE.emu2',
                      'sha256': hashlib.sha256((root/'LICENSE.emu2').read_bytes()).hexdigest()},
          'compiler': {'executable': sys.argv[4], 'cflags': '-O2 -Wall -Werror=implicit-function-declaration',
                       'version': subprocess.check_output([sys.argv[4], '--version'], text=True).splitlines()[0]},
          'binary': {'path': 'bin/emu2', 'bytes': (root/'bin/emu2').stat().st_size,
                     'sha256': hashlib.sha256((root/'bin/emu2').read_bytes()).hexdigest()}}
(root/'manifest.json').write_text(json.dumps(record, indent=2)+'\n')
PY
printf 'Built independent DOS test oracle: %s/bin/emu2\n' "$destination"
printf 'DOS_EMULATOR=%s/bin/emu2\n' "$destination"
