#!/bin/sh
# SPDX-License-Identifier: BSD-3-Clause
# Build the separately pinned ACK EM toolchain for CrispBASIC's em44 and em22 routes:
# the em44, em22 and linux386 platforms plus the em_int EM interpreter. The C targets
# keep their own pin in install-ack-c.sh.
set -eu
prefix=${1:?Usage: install-ack-em.sh ABSOLUTE_PREFIX}
case "$prefix" in /*) ;; *) printf '%s\n' 'The installation prefix must be absolute.' >&2; exit 2 ;; esac
jobs=${JOBS:-2}
case "$jobs" in ''|*[!0-9]*) printf '%s\n' 'JOBS must be a positive integer.' >&2; exit 2 ;; esac
test "$jobs" -gt 0 || { printf '%s\n' 'JOBS must be a positive integer.' >&2; exit 2; }
revision=13eee468bcae3f8374efb3413ed8f4cd4b340a1b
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
# it as a command-line variable. Only select the three required platforms.
python3 - "$source_dir" <<'PY'
import pathlib, re, subprocess, sys
root = pathlib.Path(sys.argv[1])
original = subprocess.check_output(['git', '-C', str(root), 'show', 'HEAD:Makefile']).decode()
configured, count = re.subn(r'^PLATS = .+$', 'PLATS = em44 em22 linux386', original, count=1, flags=re.M)
if count != 1:
    raise SystemExit('Pinned ACK Makefile no longer has its expected PLATS setting')
current = (root / 'Makefile').read_text()
if current not in (original, configured):
    raise SystemExit('Refusing to replace user changes to the ACK Makefile')
(root / 'Makefile').write_text(configured)
PY
# ACK's bubblewrap rules resolve OBJ inside their source directory.
object_dir=$(mktemp -d "$source_dir/.ack-em.XXXXXXXX")
trap 'rm -rf -- "$object_dir"' EXIT
make -C "$source_dir" OBJ="${object_dir##*/}" PREFIX="$prefix" NINJA="${NINJA:-ninja} -j $jobs" +compiler +em-interpreter
cp -R "$object_dir/staging/." "$prefix/"
cat >"$prefix/toolchain-provenance.json" <<EOF
{"repository":"CrispStrobe/ack","commit":"$revision","platforms":["em44","em22","linux386"],"interpreter":"lib/ack/em_int","sourceAdjustment":"Makefile PLATS selects em44, em22 and linux386"}
EOF
test -x "$prefix/lib/ack/em_int"
printf '%s\n' "ACK_EM=$prefix/bin/ack" "ACK_EM_ROOT=$prefix"
