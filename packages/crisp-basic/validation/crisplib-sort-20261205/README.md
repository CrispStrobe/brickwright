# Signed-16 range sort on the joined CrispBASIC compiler

The tested compiler has Git tree `3a2996fd037d2754034487bb12bb6835dea5784e`, matching [the public integration commit](https://github.com/CrispStrobe/crispbasic/commit/7d0eea84a552304b7e711b925b8332baacbcf595). The SDK's [tested revision](https://github.com/CrispStrobe/CrispLib/tree/259574574bd57690ec3708d1b2c6b89390844daf) contains the three providers together. Its tree is `c1a88c46bf1768a0f9fc42f8d762c5b5a71d2f39`.

The original sort PR selected SDK `08c26a51778de3a2a2a24c6f5822eb4b8474a530`. Every C source, public header, BASIC binding and interpreter adapter from that revision is byte-identical at the tested revision. Only the historical frontend patch changed in the binding directories. The earlier CRC and search pin `942ab904cd0d10dc0ec537fba107e38b28bbd953` likewise retains identical bytes for every existing file there. The tested revision adds the sort files. Both comparisons can be repeated from the SDK checkout:

```sh
PIN=259574574bd57690ec3708d1b2c6b89390844daf
git diff --exit-code 08c26a51778de3a2a2a24c6f5822eb4b8474a530 "$PIN" -- \
  c/core include/crisp bindings/basic ':(exclude)bindings/basic/sort-frontend.patch'
git diff --no-renames --exit-code --diff-filter=CDMRTUXB \
  942ab904cd0d10dc0ec537fba107e38b28bbd953 "$PIN" -- c/core include/crisp bindings/basic
```

## Executed checks

Each row ran six programs. The sort-only example checks a half-open subrange and invalid input, including preservation of an out-of-range element. Four small programs check all resulting elements against twelve supplier vectors. The sixth program sorts both signed extrema, searches the resulting array for −32768 and computes the CRC of `123456789`. Its six numeric outputs are `0, -32768, 32767, 0, 1, 10673`.

| Execution environment | Provider |
| --- | --- |
| Linux x86-64 host, strict C89 and C99 | Clang 19.1.7 linked the actual SDK C files in each profile |
| Node 24.22.3, standalone Wasm/WASI | Emscripten 4.0.23 linked the rich C99 program |
| ACK EM22 and EM44 | Compact C89 programs on the ACK EM interpreter |
| Linux i386 and CP/M 8080 | QEMU and cpmemu executed ACK outputs, with the 4096-byte per-program CP/M startup for all six |
| Linux x86-64 native BBCSDL | SDK SYS adapters called the C implementation |
| Chromium 151.0.7922.34 | A Worker ran the stock Wasm interpreter with the BASIC fallback |

The nine routes account for 54 program/output comparisons. The host replay also requires failure without the opt-in or without the linked sort provider. The three-provider CLI and linked-library tests exercise nested calls, option validation and diagnostics in a library's original file.

Five more Linux host executables ran under GCC 14.2.0 with ASan/UBSan. The compact and both rich profiles checked signed minima and maxima, equality, adjacent out-of-range values and signed32 extrema. Both rich profiles also rejected fractional inputs and raised error 6 for owned strings in either argument. After 25 repetitions the program recorded 50 errors at the correct BASIC lines and 25 side effects. The left-argument error skipped the right expression each time. This run disabled LeakSanitizer.

## Reproduction

Set `SDK` to the clean supplier checkout at the tested revision. The replay calls that SDK’s unmodified `tools/test-sort-basic-logo.py` qualification routines on this compiler checkout. The original supplier CLI reapplies frontend patches to an older checkout. Use the explicit interpreter, toolchain and simulator paths from the [CRC/search qualification instructions](../crisplib-consumer-20261205/README.md). The first command runs the host suites and the five sanitized scalar fixtures. The second uses Clang and adds the interpreter, Wasm and emulated-target routes.

```sh
V=validation/crisplib-sort-20261205
python3 "$V/replay.py" "$SDK" --cc gcc --sanitize
python3 "$V/replay.py" "$SDK" --cc clang --basic-native "$BASIC_NATIVE" --clang-dispatch \
  --emcc "$EMCC" --ack-sdk "$ACKDIR" --ack-boot "$CPM_BOOT" \
  --i386-runner "$QEMU_I386" --cpm-runner "$CPMEMU" \
  --basic-wasm "$BASIC_WASM" --chromium "$CHROMIUM"
```
