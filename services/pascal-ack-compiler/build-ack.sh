#!/usr/bin/env bash
# Build the service's ACK platforms without editing the pinned source.
#
# This pins the repaired compiler on our fork and retains its upstream provenance,
# and stops after building msdos86, cpm and z80bench. It produces the staging tree at
# $ACK_WORK/ack/.obj/staging and prints the ACKDIR/ACK_BIN to export. The
# endpoint (lib/compile-pascal.js) reads ACKDIR + ACK_BIN from the environment.
#
# Build deps (Debian/Ubuntu): build-essential flex bison ninja-build lua5.3
# lua-posix python3 pkg-config libconfig-dev. The native optimizer uses libconfig.
# ACK's ab build checks for ninja/cmp/python3 and its Makefile
# calls Lua (this recipe explicitly selects lua5.3, or ACK_LUA).
# Cost: ~1 GB of build tree, a few minutes. Set ACK_WORK to a roomy scratch dir.
set -euo pipefail

ACK_REPO="https://github.com/CrispStrobe/ack.git"
ACK_COMMIT="c9155c3bca046bc09a1113477608cb454466515a"
work="${ACK_WORK:-$(cd "$(dirname "$0")" && pwd)/.ack-build}"
jobs="${ACK_JOBS:-$(nproc)}"
ack_lua="${ACK_LUA:-lua5.3}"
[[ "$jobs" =~ ^[1-9][0-9]*$ ]] || { echo 'ACK_JOBS must be a positive integer' >&2; exit 1; }

mkdir -p "$work"
work="$(cd "$work" && pwd)"
if [ ! -d "$work/ack/.git" ]; then
	git clone --filter=blob:none --no-checkout "$ACK_REPO" "$work/ack"
else
	git -C "$work/ack" diff --quiet && git -C "$work/ack" diff --cached --quiet \
		|| { echo 'ACK source has tracked changes; use a clean ACK_WORK directory' >&2; exit 1; }
fi
git -C "$work/ack" fetch --depth 1 "$ACK_REPO" "$ACK_COMMIT"
git -C "$work/ack" checkout --detach -q "$ACK_COMMIT"
test "$(git -C "$work/ack" rev-parse HEAD)" = "$ACK_COMMIT" \
	|| { echo 'ACK checkout did not land on the pinned commit' >&2; exit 1; }

# ACK refuses PLATS on the make command line. Generate a narrowly configured
# Makefile outside the checkout instead of changing its tracked Makefile.
python3 - "$work/ack/Makefile" "$work/ack-brickwright.Makefile" <<'PY'
from pathlib import Path
import sys
source = Path(sys.argv[1]).read_text()
for before, after in [
    ('DEFAULT_PLATFORM ?= pc86', 'DEFAULT_PLATFORM ?= msdos86'),
    ('PLATS = all', 'PLATS = msdos86 cpm z80bench'),
]:
    if source.splitlines().count(before) != 1:
        raise SystemExit('Pinned ACK Makefile configuration changed: ' + before)
    source = source.replace(before + '\n', after + '\n')
Path(sys.argv[2]).write_text(source)
PY

# Preserve the host's normal temporary-directory policy; ACK's host tools also
# use libc tmpfile(), so a working /tmp is required on the supported build host.
( cd "$work/ack" && make -f "$work/ack-brickwright.Makefile" -j"$jobs" \
	LUA="$ack_lua" NINJA="ninja -j$jobs" )
git -C "$work/ack" diff --exit-code "$ACK_COMMIT" --

ACKDIR="$work/ack/.obj/staging"
test -x "$ACKDIR/bin/ack"
test -s "$ACKDIR/share/ack/descr/msdos86"
test -s "$ACKDIR/share/ack/descr/cpm"
test -s "$ACKDIR/share/ack/descr/z80bench"
python3 - "$ACKDIR" "$ACK_COMMIT" "$ACK_REPO" "$work/ack-brickwright.Makefile" "$jobs" "$ack_lua" "${BASH_SOURCE[0]}" <<'PY'
import hashlib
import json
from pathlib import Path
import sys
staging, revision, repository, makefile, jobs, lua, script = sys.argv[1:]
record = {
    'schemaVersion': 1, 'stage': 'build', 'repository': repository,
    'upstream': 'https://github.com/davidgiven/ack', 'revision': revision,
    'platforms': ['msdos86', 'cpm', 'z80bench'], 'trackedSourceModified': False,
    'command': ['make', '-f', '../ack-brickwright.Makefile', '-j' + jobs, 'LUA=' + lua, 'NINJA=ninja -j' + jobs],
    'commandDirectory': 'ack',
    'buildScriptSha256': hashlib.sha256(Path(script).read_bytes()).hexdigest(),
    'generatedMakefileSha256': hashlib.sha256(Path(makefile).read_bytes()).hexdigest(),
    'ackSha256': hashlib.sha256((Path(staging) / 'bin/ack').read_bytes()).hexdigest(),
    'qualification': 'build only; real compile and guest execution are separate gates',
}
(Path(staging) / 'share/ack/brickwright-service-build.json').write_text(json.dumps(record, indent=2) + '\n')
PY
echo
echo "ACK built. Export these for the endpoint:"
echo "  export ACKDIR=$ACKDIR"
echo "  export ACK_BIN=$ACKDIR/bin/ack"
echo
echo "Smoke test:"
echo "  ACKDIR=$ACKDIR $ACKDIR/bin/ack -mmsdos86 -O -o /tmp/x.com <a .pas file>"
echo "  ACKDIR=$ACKDIR $ACKDIR/bin/ack -mcpm -O -o /tmp/x.com <a .pas file>"
