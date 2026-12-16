#!/usr/bin/env bash
# SPDX-License-Identifier: BSD-3-Clause
# Reuse the base SDL pack, then install the sealed SDK without the checkout.
set -euo pipefail

if [[ $# != 3 || ( "$1" != linux-x64 && "$1" != linux-arm64 ) ]]; then
    printf '%s\n' 'Usage: qualify-linux-desktop-sdk.sh linux-x64|linux-arm64 RUNTIME_PACK OUTPUT_DIR' >&2
    exit 2
fi
target=$1
pack=$(realpath -e "$2")
output=$(realpath -m "$3")
if [[ -e "$output" ]]; then
    printf 'Use a new SDK output directory: %s\n' "$output" >&2
    exit 2
fi
mkdir -p "$(dirname "$output")"
sdk=$(mktemp -d "$(dirname "$output")/.sdk-qualification.XXXXXXXX")
trap 'rm -rf -- "$sdk"' EXIT

cd "$(dirname "$0")/.."
archive="crispbasic-$target.tar.gz"
package=(node scripts/package-linux-x64.mjs --target "$target" --runtime-pack "$pack")
"${package[@]}" --output "$sdk/$archive"
"${package[@]}" --output "$sdk/repeat.tar.gz"
cmp "$sdk/$archive" "$sdk/repeat.tar.gz"
rm "$sdk/repeat.tar.gz"
CRISP_BASIC_SDL_RUNTIME_PACK="$pack" CRISP_BASIC_LINUX_SDK_ARCHIVE="$sdk/$archive" \
    node --test --test-concurrency=1 tests/linux-x64-install-integrity.test.mjs
cp scripts/verify-linux-x64-install.mjs "$sdk/"
(cd "$sdk" && sha256sum "$archive" >"$archive.sha256")
read -r digest filename <"$sdk/$archive.sha256"
test "$filename" = "$archive"

triplet=$(gcc -dumpmachine)
masked=()
for library in libSDL2-2.0.so.0 libSDL2_ttf-2.0.so.0 libSDL2_net-2.0.so.0; do
    if [[ -e "/usr/lib/$triplet/$library" ]]; then
        resolved=$(realpath -e "/usr/lib/$triplet/$library")
        masked+=(--ro-bind /dev/null "$resolved")
    fi
done
report="$sdk/receipt"
mkdir "$report"
source_commit=${GITHUB_SHA:-$(git rev-parse HEAD)}
sandbox=(bwrap --unshare-net --clearenv --setenv CC "${CC:-/usr/bin/clang}"
    --setenv GITHUB_SHA "$source_commit" --setenv PATH /runner-node:/usr/bin:/bin
    --ro-bind /usr /usr --symlink usr/bin /bin --symlink usr/lib /lib --symlink usr/lib64 /lib64
    --ro-bind /etc/os-release /etc/os-release "${masked[@]}"
    --dev /dev --proc /proc --tmpfs /tmp --chdir /tmp
    --ro-bind "$sdk" /sdk --bind "$report" /receipt --ro-bind "$(command -v node)" /runner-node/node
    /runner-node/node /sdk/verify-linux-x64-install.mjs --target "$target"
    --archive "/sdk/$archive" --sha256 "$digest" --output /receipt/install-receipt.json)
if (( EUID != 0 )); then sandbox=(sudo "${sandbox[@]}"); fi
"${sandbox[@]}"
mv "$report/install-receipt.json" "$sdk/"
rmdir "$report"
mv -T "$sdk" "$output"
