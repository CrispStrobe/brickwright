#!/bin/sh
# SPDX-License-Identifier: BSD-3-Clause
# Install the digest-pinned Linux x64 GCC/newlib package for the RV32IMAC gate.
set -eu
prefix=${1:?Usage: install-riscv32-toolchain.sh ABSOLUTE_FRESH_PREFIX}
case "$prefix" in /*) ;; *) printf '%s\n' 'The installation prefix must be absolute.' >&2; exit 2 ;; esac
[ "$(uname -s):$(uname -m)" = Linux:x86_64 ] || {
    printf '%s\n' 'This pinned package requires a Linux x86_64 host.' >&2; exit 2;
}
[ ! -e "$prefix" ] || {
    printf '%s\n' "Use a fresh installation directory: $prefix" >&2; exit 2;
}
version=15.2.0-1
asset=xpack-riscv-none-elf-gcc-15.2.0-1-linux-x64.tar.gz
url=https://github.com/xpack-dev-tools/riscv-none-elf-gcc-xpack/releases/download/v15.2.0-1/$asset
sha256=aaaa8060c914851a3e5ee1ba82cc3d6f80972f90638a05c6e823a37557a33758
mkdir -p "$(dirname "$prefix")"
work=$(mktemp -d "$(dirname "$prefix")/.riscv32-install.XXXXXX")
trap 'rm -rf "$work"' EXIT HUP INT TERM
archive=${RISCV_TOOLCHAIN_ARCHIVE:-$work/$asset}
if [ -z "${RISCV_TOOLCHAIN_ARCHIVE:-}" ]; then
    curl --fail --location --retry 3 --proto '=https' --tlsv1.2 "$url" -o "$archive"
fi
actual=$(sha256sum "$archive")
[ "${actual%% *}" = "$sha256" ] || {
    printf '%s\n' 'Pinned RISC-V toolchain SHA-256 verification failed.' >&2; exit 2;
}
mkdir "$work/package"
tar -xzf "$archive" --strip-components=1 -C "$work/package"
python3 - "$work/package" "$version" "$asset" "$url" "$sha256" "$archive" <<'PY'
import hashlib, json, pathlib, subprocess, sys
root = pathlib.Path(sys.argv[1]).resolve()
cc = root / 'bin/riscv-none-elf-gcc'
def run(*args):
    return subprocess.check_output([str(cc), *args], text=True).strip()
def identity(file):
    return {'path': str(file.relative_to(root)), 'bytes': file.stat().st_size,
            'sha256': hashlib.sha256(file.read_bytes()).hexdigest()}
assert run('-dumpmachine') == 'riscv-none-elf'
libraries = {}
for name in ('libc.a', 'libm.a', 'libgcc.a'):
    selected = run('-march=rv32imac', '-mabi=ilp32', '-print-file-name=' + name)
    assert selected != name, 'RV32IMAC/ILP32 library missing: ' + name
    libraries[name] = identity(pathlib.Path(selected).resolve())
report = {'schemaVersion': 1, 'package': 'xpack-riscv-none-elf-gcc',
          'version': sys.argv[2], 'host': 'linux-x64', 'asset': sys.argv[3],
          'url': sys.argv[4], 'sha256': sys.argv[5],
          'archiveBytes': pathlib.Path(sys.argv[6]).stat().st_size,
          'compilerVersion': run('--version'), 'compiler': identity(cc),
          'targetFlags': ['-march=rv32imac', '-mabi=ilp32'], 'libraries': libraries}
(root / 'toolchain-provenance.json').write_text(json.dumps(report, indent=2) + '\n')
PY
mv "$work/package" "$prefix"
printf '%s\n' "RISCV_CC=$prefix/bin/riscv-none-elf-gcc"
