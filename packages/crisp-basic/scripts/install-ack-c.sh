#!/bin/sh
# SPDX-License-Identifier: BSD-3-Clause
# Build the pinned ACK C toolchains used by CrispBASIC's compact profile.
set -eu
prefix=${1:?Usage: install-ack-c.sh ABSOLUTE_PREFIX}
case "$prefix" in /*) ;; *) printf '%s\n' 'The installation prefix must be absolute.' >&2; exit 2 ;; esac
revision=e1fe53f9305e1bdd5b7a6c5c3191d2b2ce469712
source_dir=${ACK_SOURCE_DIR:-$prefix/src/ack}
mkdir -p "$prefix/tmp"
export TMPDIR="$prefix/tmp"
if [ ! -d "$source_dir/.git" ]; then
    mkdir -p "$source_dir"
    git -C "$source_dir" init -q
    git -C "$source_dir" remote add origin https://github.com/CrispStrobe/ack.git
    git -C "$source_dir" fetch -q --depth 1 origin "$revision"
    git -C "$source_dir" checkout -q --detach FETCH_HEAD
fi
[ "$(git -C "$source_dir" rev-parse HEAD)" = "$revision" ] || {
    printf '%s\n' "ACK source must be at pinned commit $revision: $source_dir" >&2; exit 2;
}
# The upstream Makefile explicitly requires editing PLATS instead of passing
# it as a command-line variable. Only select the three required C platforms.
python3 - "$source_dir" <<'PY'
import pathlib, re, subprocess, sys
root = pathlib.Path(sys.argv[1])
original = subprocess.check_output(['git', '-C', str(root), 'show', 'HEAD:Makefile']).decode()
configured, count = re.subn(r'^PLATS = .+$', 'PLATS = cpm msdos86 pdpv7', original, count=1, flags=re.M)
if count != 1:
    raise SystemExit('Pinned ACK Makefile no longer has its expected PLATS setting')
current = (root / 'Makefile').read_text()
if current not in (original, configured):
    raise SystemExit('Refusing to replace user changes to the ACK Makefile')
(root / 'Makefile').write_text(configured)
PY
make -C "$source_dir" -j "${JOBS:-2}" OBJ="$prefix/build" PREFIX="$prefix" +compiler
cp -R "$prefix/build/staging/." "$prefix/"
cat >"$prefix/toolchain-provenance.json" <<EOF
{"repository":"CrispStrobe/ack","commit":"$revision","platforms":["cpm","msdos86","pdpv7"],"sourceAdjustment":"Makefile PLATS selects the three C platforms"}
EOF
printf '%s\n' "ACK=$prefix/bin/ack" "ACK_ROOT=$prefix"
