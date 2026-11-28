#!/usr/bin/env bash
# Rebuild the pinned, unmodified PicoBB console firmware used by CrispBASIC's
# Pico route, compare it byte-for-byte with the reviewed media, and write a
# build receipt. Run on Linux with gcc-arm-none-eabi, cmake, make, python3,
# git and a host C compiler (CI: .github/workflows/crispbasic-picobb.yml).
#
#   packages/crisp-basic/pico/build-firmware.sh OUTPUT_DIR
#
# Sources and toolchain come from picobb.lock.json. Nothing upstream is
# patched: CrispBASIC's portable library is BASIC text typed into this
# interpreter (picobb-library.mjs), not firmware code.
#
# Adapted from CrispStrobe/brickwright-media-lab projects/picobb-rp2040/
# fetch.sh and prepare-filesystem.sh (the scripts that produced the reviewed
# media), with the pins moved into the lock file.
set -euo pipefail

if [[ $# != 1 ]]; then
    printf 'Usage: %s OUTPUT_DIR\n' "$0" >&2
    exit 2
fi
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$1"
out=$(cd "$1" && pwd)
lock="$here/picobb.lock.json"
field () { python3 -c 'import json,sys; v=json.load(open(sys.argv[1]))
for k in sys.argv[2].split("."): v=v[k]
print(v)' "$lock" "$1"; }

PICOBB_REPO=$(field picobb.repository)
PICOBB_COMMIT=$(field picobb.commit)
BBCSDL_REPO=$(field submodules.BBCSDL.repository)
BBCSDL_COMMIT=$(field submodules.BBCSDL.commit)
LITTLEFS_REPO=$(field submodules.littlefs.repository)
LITTLEFS_COMMIT=$(field submodules.littlefs.commit)
SDK_REPO=$(field picoSdk.repository)
SDK_TAG=$(field picoSdk.tag)
SDK_COMMIT=$(field picoSdk.commit)
UF2_SHA=$(field firmware.uf2.sha256)
FLASH_SHA=$(field firmware.flash.sha256)
export SOURCE_DATE_EPOCH=$(field toolchain.sourceDateEpoch)

work="${PICOBB_WORK:-$out/work}"
rm -rf "$work"
mkdir -p "$work"

fetch () { # <dir> <repo> <commit>
    git init -q "$1"
    git -C "$1" remote add origin "$2"
    git -C "$1" fetch -q --depth 1 origin "$3"
    git -C "$1" checkout -q FETCH_HEAD
    test "$(git -C "$1" rev-parse HEAD)" = "$3"
}

fetch "$work/pico-sdk" "$SDK_REPO" "$SDK_COMMIT"
# PicoBB guards its executable on TARGET tinyusb_device, so even this UART
# build needs the SDK's tinyusb submodule at the SDK's own recorded commit.
git -C "$work/pico-sdk" submodule update -q --init --depth 1 lib/tinyusb
TINYUSB_COMMIT=$(git -C "$work/pico-sdk/lib/tinyusb" rev-parse HEAD)
export PICO_SDK_PATH="$work/pico-sdk"
fetch "$work/PicoBB" "$PICOBB_REPO" "$PICOBB_COMMIT"
rm -rf "$work/PicoBB/BBCSDL" "$work/PicoBB/littlefs"
fetch "$work/PicoBB/BBCSDL" "$BBCSDL_REPO" "$BBCSDL_COMMIT"
fetch "$work/PicoBB/littlefs" "$LITTLEFS_REPO" "$LITTLEFS_COMMIT"

MAP="-ffile-prefix-map=$work/PicoBB=PicoBB -ffile-prefix-map=$work/pico-sdk=pico-sdk"
( cd "$work/PicoBB/console/pico" &&
  CFLAGS="$MAP" CXXFLAGS="$MAP" ASMFLAGS="$MAP" make BOARD=pico STDIO=UART SERIAL_DEV=0 SOUND=NONE )
cp "$work/PicoBB/console/pico/bbcbasic_console_pico.uf2" "$out/bbcbasic_console_pico.uf2"

# The reviewed flash image: the UF2 plus an empty 128 KiB LittleFS made by
# PicoBB's own utilities, placed at 320 KiB.
scratch="$work/flash"
mkdir -p "$scratch/empty"
make -s -C "$work/PicoBB/src/lfsutil" mklfsimage
cc -O2 "$work/PicoBB/src/lfsutil/uf2conv.c" -o "$scratch/uf2conv"
printf '#include <stdlib.h>\n' > "$scratch/malloc.h"
cc -O2 -I"$scratch" "$work/PicoBB/src/lfsutil/uf2merge.c" -o "$scratch/uf2merge"
( cd "$scratch" &&
  "$work/PicoBB/src/lfsutil/mklfsimage" -o littlefs.bin -s 128K empty &&
  ./uf2conv -m "$out/bbcbasic_console_pico.uf2" littlefs.bin littlefs.uf2 320K &&
  ./uf2merge -e -o "$out/bbcbasic_console_pico_filesystem.uf2" "$out/bbcbasic_console_pico.uf2" littlefs.uf2 )

uf2=$(sha256sum "$out/bbcbasic_console_pico.uf2" | cut -d' ' -f1)
flash=$(sha256sum "$out/bbcbasic_console_pico_filesystem.uf2" | cut -d' ' -f1)
python3 - "$out/receipt.json" <<PY
import json, subprocess, sys
version = lambda *cmd: subprocess.run(cmd, capture_output=True, text=True).stdout.splitlines()[0]
receipt = {
    "schemaVersion": 1,
    "sources": {
        "picobb": "$PICOBB_COMMIT", "bbcsdl": "$BBCSDL_COMMIT", "littlefs": "$LITTLEFS_COMMIT",
        "picoSdk": {"tag": "$SDK_TAG", "commit": "$SDK_COMMIT", "tinyusb": "$TINYUSB_COMMIT"}
    },
    "toolchain": {
        "arm-none-eabi-gcc": version("arm-none-eabi-gcc", "--version"),
        "cmake": version("cmake", "--version"),
        "make": version("make", "--version"),
        "cc": version("cc", "--version"),
        "sourceDateEpoch": $SOURCE_DATE_EPOCH
    },
    "build": "make BOARD=pico STDIO=UART SERIAL_DEV=0 SOUND=NONE",
    "artifacts": {
        "bbcbasic_console_pico.uf2": {"sha256": "$uf2", "expected": "$UF2_SHA", "identical": "$uf2" == "$UF2_SHA"},
        "bbcbasic_console_pico_filesystem.uf2": {"sha256": "$flash", "expected": "$FLASH_SHA", "identical": "$flash" == "$FLASH_SHA"}
    }
}
json.dump(receipt, open(sys.argv[1], "w"), indent=2)
print(json.dumps(receipt, indent=2))
PY
rm -rf "$work"
if [[ "$uf2" != "$UF2_SHA" || "$flash" != "$FLASH_SHA" ]]; then
    echo "MISMATCH: the rebuilt firmware differs from the reviewed media (see receipt.json)." >&2
    exit 1
fi
echo "OK: rebuilt UF2 and flash image are byte-identical to the reviewed media."
