# AArch64 file-I/O sanitizer boundary qualification

Implementation: [`d2c2e2333faab2cbabeafa2a5cd57126b4e63fa9`](https://github.com/CrispStrobe/crispbasic/commit/d2c2e2333faab2cbabeafa2a5cd57126b4e63fa9).

The repaired native file-I/O suite passed **47 tests with zero failures or
skips**, executing **94 generated AArch64 ELFs** through QEMU against a freshly
built pinned AArch64 BBCSDL reference. Host ASan/UBSan checks remain active in a
separate compiler test. This change alters test placement, not compiler or
runtime behavior, and introduces no guest test skips.

## Reproduced failure

PR #41's [ARM64 job](https://github.com/CrispStrobe/crispbasic/actions/runs/46747898860/job/143002659262)
and dependent PR #45's [ARM64 job](https://github.com/CrispStrobe/crispbasic/actions/runs/46748660360/job/143005389890)
each passed 812 native differential tests and failed the one file-I/O test that
unconditionally cross-compiled with `-fsanitize=address,undefined`. The failing
assertion received QEMU's `uncaught target signal 11` diagnostic.

The independent two-line `minimal.c` contains no CrispBASIC code. Compiled with
the same GCC executable and run with the same dynamic QEMU executable, it gives:

| Instrumentation | Exit result | Standard output |
| --- | --- | --- |
| None | 0 | `entered main\n` |
| UBSan | 0 | `entered main\n` |
| ASan | signal 11 | empty |
| ASan + UBSan | signal 11 | empty |

Both failing variants emit exactly
`qemu: uncaught target signal 11 (Segmentation fault) - core dumped`.
`ASAN_OPTIONS=detect_leaks=0` is set for every variant. Thus this failure does
not require generated BASIC code or its file-I/O implementation. The experiment
establishes failure before the program's output marker; it does not identify
the particular instruction within sanitizer startup.

The repaired differential test executes the shared fixture without ASan on each
selected CPU. `tests/compiler-file-io-sanitizer.test.mjs` executes the same
source and independent output/file-byte anchors with ASan **and** UBSan in both
numeric profiles on the host. Instrumentation has not been disabled or changed
into a skipped test. Leak detection remains disabled, as in the original test.

## Verified results

| Check | Passed | Explicit skips | Failures |
| --- | ---: | ---: | ---: |
| AArch64 file-I/O differential suite | 47 | 0 | 0 |
| Linux x64 source/API suite | 370 | 0 | 0 |
| Linux x64 compiler suite | 386 | 34 | 0 |
| Linux x64 focused native + host sanitizer | 48 | 0 | 0 |
| Workflow contracts | 26 | 0 | 0 |

Counts overlap. The compiler skips concern unavailable optional toolchains.
The focused host result comprises 47 differential tests and one sanitizer test
which executes both `native-bbcsdl` and `binary64`.

The AArch64 suite took 33.8 seconds. All 11 fingerprinted implementation, test,
and oracle-build inputs remained unchanged across its execution. A separate
retained execution of the shared fixture confirms both numeric profiles produce
`6|6\r\n65|hi|no|-1\r\n65|0\r\n0\r\n`, empty stderr, exit 0, and file bytes
`4168690a6e6f` (`Ahi\nno`), matching the freshly built reference.

## Exact tool identities

These executable SHA-256 values match the failing hosted receipts:

| Executable | SHA-256 |
| --- | --- |
| AArch64 GCC 13.3.0, Ubuntu `13.3.0-6ubuntu2~24.04.1` | `cd90adc7801f4595267f61a5d25bd3a0c6beb2f9f1f107ab919a97a12972dc9a` |
| Dynamic QEMU 8.2.2, Ubuntu `1:8.2.2+ds-0ubuntu1.18` | `0338d0ed6013abe5e0f41c5a22976ac6fe2f1b5869edf05d4a9098c121248f02` |
| Fresh AArch64 BBCSDL reference | `a83fb8baf88aa878690abb67a0631b808799d6d6f35a9c9e179394aca9c25c3d` |

The oracle uses locked BBCSDL revision
`6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`. Its build used an isolated copy of
the current native build inputs; the existing pinned upstream checkout was
read only. `toolchain-packages.json` retains package versions, download URLs,
sizes, and SHA-256 values verified against Ubuntu's HTTPS package metadata.
Packages were extracted into a user-owned prefix without running install
scripts or changing the system.

## Reproduction

Use a checkout containing the implementation above. On an Ubuntu x64 host with
`gcc-13-aarch64-linux-gnu`, `qemu-user`, the matching ARM64 cross libc and
sanitizer libraries installed, reproduce the independent failure with:

```sh
repro_dir=$(mktemp -d)
cp validation/arm64-file-io-sanitizers-20261201/minimal.c "$repro_dir/minimal.c"
aarch64-linux-gnu-gcc-13 -std=c99 -O1 -g "$repro_dir/minimal.c" -o "$repro_dir/ordinary"
aarch64-linux-gnu-gcc-13 -std=c99 -O1 -g -fsanitize=undefined -fno-sanitize-recover=all "$repro_dir/minimal.c" -o "$repro_dir/ubsan"
aarch64-linux-gnu-gcc-13 -std=c99 -O1 -g -fsanitize=address "$repro_dir/minimal.c" -o "$repro_dir/asan"
aarch64-linux-gnu-gcc-13 -std=c99 -O1 -g -fsanitize=address,undefined -fno-sanitize-recover=all "$repro_dir/minimal.c" -o "$repro_dir/asan-ubsan"
for variant in ordinary ubsan asan asan-ubsan; do
    ASAN_OPTIONS=detect_leaks=0 qemu-aarch64 -cpu cortex-a53 -L /usr/aarch64-linux-gnu "$repro_dir/$variant"
    printf '%s exit=%s\n' "$variant" "$?"
done
```

For focused guest qualification, build the locked reference, then configure the
repository's existing compiler wrapper. It verifies ELF architecture and wraps
the generated executable with QEMU while retaining its real ELF identity:

```sh
CC=aarch64-linux-gnu-gcc-13 CRISP_BASIC_TARGET=linux-arm64 npm run build:native
export CRISP_CPU_REPRO_DIR=$(mktemp -d)
python3 - <<'PY'
import json, os, pathlib, shlex, shutil, sys
directory = pathlib.Path(os.environ['CRISP_CPU_REPRO_DIR'])
configuration = {
    'cc': shutil.which('aarch64-linux-gnu-gcc-13'),
    'emulator': shutil.which('qemu-aarch64'), 'cpu': 'cortex-a53',
    'sysroot': '/usr/aarch64-linux-gnu', 'target': 'linux-arm64',
    'elf_class': 2, 'machine': 183,
    'elf_log': str(directory / 'compiled-elfs.jsonl')
}
config_path = directory / 'configuration.json'
config_path.write_text(json.dumps(configuration))
command = [sys.executable, str(pathlib.Path('scripts/run-compiler-cpu-tests.py').resolve()),
           '--compiler-wrapper', str(config_path)]
wrapper = directory / 'gcc-through-qemu'
wrapper.write_text('#!/bin/sh\nexec ' + shlex.join(command) + ' "$@"\n')
wrapper.chmod(0o755)
PY
CRISP_BASIC_C99_CC="$CRISP_CPU_REPRO_DIR/gcc-through-qemu" \
CRISP_BASIC_TEST_NATIVE_TARGET=linux-arm64 \
CRISP_BASIC_TEST_NATIVE_EXECUTABLE="$PWD/.build/targets/linux-arm64/crispbasic-native" \
CRISP_BASIC_TEST_NATIVE_RUNNER='{"executable":"/usr/bin/qemu-aarch64","args":["-cpu","cortex-a53","-L","/usr/aarch64-linux-gnu"]}' \
node --test tests/compiler-file-io-native.test.mjs
node --test tests/compiler-file-io-sanitizer.test.mjs
```

The final command runs on the native host compiler, outside the guest wrapper.
The complete existing guest parity gate can also be rerun through
`scripts/run-compiler-cpu-tests.py`; this receipt records only the targeted
47-test rerun, not a fresh execution of all 813 tests.

Without system installation, download the packages in `toolchain-packages.json`,
verify their hashes, and extract them with `dpkg-deb -x` into one private prefix.
The extracted GCC needs `-B<prefix>/usr/bin/ --sysroot=<prefix>` because the
cross libc linker script contains `/usr/aarch64-linux-gnu` paths. QEMU instead
needs `-L <prefix>/usr/aarch64-linux-gnu`. The original reproduction scripts and
configuration are retained in `original-reproduction/`; their paths describe
the actual scratch layout and should be adapted to a new checkout.

## Retained evidence and limits

Raw receipts preserve their original absolute paths as provenance. The files
named `file-io-arm64-*` contain the guest suite log and result;
`file-io-compiled-elfs.jsonl` records all 94 guest identities;
`completed-fixture-receipt.json` records exact fixture outputs and hashes.
The `fileio-*.log` and `workflow-checks.log` files retain the host suites, with
counts and commands in `host-qualification.json`. `qualified-inputs.json`
also fingerprints the separate sanitizer test and package registration.

No downloaded tools, package archives, generated binaries, or upstream source
copies are included. `SHA256SUMS` covers every retained file except itself:

```sh
cd validation/arm64-file-io-sanitizers-20261201
sha256sum -c SHA256SUMS
```

This is Linux x64 host and AArch64 guest-CPU evidence, not physical hardware,
new macOS/Windows execution, leak-sanitizer qualification, or a completed
hosted integration gate. Fresh current-head hosted results remain necessary.
