#!/usr/bin/env bash
# SPDX-License-Identifier: BSD-3-Clause
set -euo pipefail

if [[ $# != 1 ]]; then
    echo "Usage: $0 NEW_DEPLOYMENT_DIRECTORY" >&2
    exit 2
fi
root=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
revision=$(git -C "$root" rev-parse HEAD)
output=$(realpath -m "$1")
mkdir "$output"
scratch=$(mktemp -d)
trap 'rm -r -- "$scratch"' EXIT

cc65_sha=8f8f3120e8888694d8b77fc52e762c7bc865709e2c83d149c9f937e53950d126
cc65_url=https://archive.ubuntu.com/ubuntu/pool/universe/c/cc65/cc65_2.19-1_amd64.deb
curl --fail --silent --show-error --location --retry 3 "$cc65_url" -o "$scratch/cc65.deb"
printf '%s  %s\n' "$cc65_sha" "$scratch/cc65.deb" | sha256sum --check
dpkg-deb --extract "$scratch/cc65.deb" "$scratch/package"

# Keep the driver's relative layout. This target only links against none.lib.
prefix="$output/vendor/cc65"
share="$prefix/share/cc65"
upstream="$scratch/package/usr"
install -d "$prefix/bin" "$share/lib" "$share/cfg"
for tool in cl65 cc65 ca65 ld65; do
    install -m 0755 "$upstream/bin/$tool" "$prefix/bin/$tool"
done
cp -R "$upstream/share/cc65/include" "$upstream/share/cc65/asminc" "$share/"
install -m 0644 "$upstream/share/cc65/lib/none.lib" "$share/lib/none.lib"
install -m 0644 "$upstream/share/cc65/cfg/none.cfg" "$share/cfg/none.cfg"
install -m 0644 "$upstream/share/doc/cc65/copyright" "$prefix/COPYRIGHT"

git -C "$root" archive "$revision" packages/crisp-basic/src packages/crisp-basic/compiler-platforms/retro \
    packages/crisp-basic/LICENSE packages/crisp-basic/THIRD-PARTY-NOTICES.md \
    services/basic-firmware-server.mjs services/basic-firmware-compiler-worker.mjs \
    overlay/scratch-gui/src/lib/basic-source-lines.js \
    services/kim1-crispbasic/server.mjs services/kim1-crispbasic/vercel | tar -xf - -C "$output"
mv "$output/services/kim1-crispbasic/vercel/"{api,package.json,vercel.json} "$output/"
rmdir "$output/services/kim1-crispbasic/vercel"
printf '%s\n' "$revision" > "$output/brickwright-revision.txt"
printf '%s  cc65_2.19-1_amd64.deb\n' "$cc65_sha" > "$prefix/UPSTREAM.sha256"
printf 'Staged Brickwright %s and cc65 2.19-1 in %s\n' "$revision" "$output"
