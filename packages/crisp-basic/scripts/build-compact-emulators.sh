#!/bin/sh
# SPDX-License-Identifier: BSD-3-Clause
# Build test-only CPU harnesses. No target compiler or target runtime is reused.
set -eu
destination=${1:?Usage: FCC_SOURCE_DIR=... build-compact-emulators.sh ABSOLUTE_DESTINATION}
case "$destination" in /*) ;; *) printf '%s\n' 'Destination must be absolute.' >&2; exit 2 ;; esac
fcc_source=${FCC_SOURCE_DIR:?Set FCC_SOURCE_DIR to the pinned FCC checkout used by install-fcc6303.sh}
lib6502=${LIB6502_SOURCE_DIR:-$destination/lib6502}
repository=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
host_cc=${CC:-cc}
mkdir -p "$destination" "$lib6502"
# Ian Piumarta's MIT-licensed lib6502, maintained in the independent CP/M-65 project.
# Four exact source files suffice; no CP/M-65 compiler or OS runtime is downloaded.
python3 - "$lib6502" <<'PY'
import pathlib, sys, urllib.request
root = pathlib.Path(sys.argv[1])
revision = 'ff7f5f938607195c562e53f0a4558086aab4663a'
for filename in ['lib6502.c', 'lib6502.h', '6502data.h', 'COPYING.lib6502']:
    target = root / filename
    url = 'https://raw.githubusercontent.com/davidgiven/cpm65/' + revision + '/third_party/lib6502/' + filename
    data = urllib.request.urlopen(url, timeout=60).read()
    target.write_bytes(data)
PY
make -C "$fcc_source/test/libz80" libz80.o
"$host_cc" -O2 -I"$fcc_source/test/libz80" "$repository/tests/support/compact-cpm-emulator.c" \
    "$fcc_source/test/libz80/libz80.o" -o "$destination/emulatecpm"
"$host_cc" -O2 -I"$lib6502" "$repository/tests/support/compact-6502-emulator.c" \
    "$lib6502/lib6502.c" -o "$destination/emulate6502"
"$host_cc" -O2 -I"$fcc_source/test" "$repository/tests/support/compact-fuzix6303-emulator.c" \
    "$fcc_source/test/6800.c" -o "$destination/emulate6303"
printf '%s\n' "CRISPBASIC_COMPACT_EMULATORS=$destination"
