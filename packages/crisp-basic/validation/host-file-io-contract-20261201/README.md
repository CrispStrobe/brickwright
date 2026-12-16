# Hosted file-I/O contract repair — 1 December 2026

## Release replay — 13 December 2026

The [native record suite](../../tests/compiler-file-record-native.test.mjs)
now checks a second file exchange. BBCSDL and the C99 compiler each write a
file with interleaved byte, numeric and string records. Each implementation
then opens the other's file for input and output, reads all fields, replaces
the first byte and appends a byte and string. The final cross-read checks
output, position and EOF. Fixed byte sequences cover the file before and
after the update.

The replay used the headless interpreter built from pinned BBCSDL
`6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`. All 130 file I/O checks passed
on each host, macOS ARM64 with Apple Clang and Ubuntu x86-64 with GCC.
All 12 native record tests also passed with AddressSanitizer and
UndefinedBehaviorSanitizer on macOS ARM64.

Run the four suites with a native interpreter built by `npm run build:native`.

```sh
node --test --test-concurrency=1 tests/compiler-file-{io,record}-native.test.mjs \
  tests/compiler-file-io.test.mjs tests/compiler-file-record-core.test.mjs
```

## Result

The opt-in native byte-stream implementation now matches the tested BBCSDL
file bytes, output, error order, channel allocation and 256-byte buffering.
Unqualified `PRINT#` / `INPUT#` record operations fail at their source location.
Filesystem access requires an actual boolean opt-in and the canonical `native`
target; the standard WASM hosts have no filesystem ABI.

This continues [PR #37](https://github.com/CrispStrobe/crispbasic/pull/37) from
main `11f2d0bac6ac9bae9325963743d0695543725477`. The repaired implementation is
`ca831ffbb9f1eb3c9d516cffbfae04c43254bb0b`; Windows gate wiring and explicit test
executable names are `7e75d9ecc889f334bc2180be7663376e50f5b996`. The latter changes
no compiler/runtime source. Baseline suites ran on the implementation revision;
the workflow checks and isolated source-only file checks also ran after wiring.

## Why the repair was necessary

The previous file test wrote and read each implementation's own records, then
compared only stdout. That cannot establish record interchange. For
`PRINT#f%,42,"hello",3.5`, the independent native interpreter produced:

```text
000000288568656c6c6f0d0000006081
```

The original compiled extension instead produced:

```text
402a00000000000000000500000068656c6c6f800000000000000c40
```

The compiler's tagged records are incompatible with BBCSDL's five-byte numeric
records and CR-terminated strings. That record codec has been removed. The
earlier independent record experiment remains in its existing WIP branch;
neither self-roundtripping nor corrected completed records alone qualifies
record operations across buffered/error paths.

The review also reproduced wrong EOF values, swallowed CRLF boundaries, wrong
channel numbers, missing invalid-channel errors, premature/later argument
validation, and unwanted publishing of pending bytes on abnormal exit.

## Implemented and checked

- Eight regular-file slots use channels 5–12, including reuse and error 192 on
  exhaustion. Unopened managed channels report error 222.
- `BGET#` returns zero at EOF without advancing the pointer. `GET$#` preserves
  NUL/high bytes and consumes each CR or LF independently.
- Channel type conversion occurs before RHS evaluation; channel validity is
  checked afterward. A value function can close a channel, and the later write
  then sees that closure. Numeric `BPUT#…,value;` writes the byte before error 16.
- An original byte-window implementation preserves pending 256-byte blocks,
  second-reader visibility, mixed reads/writes, seeks and alias truncation.
  Explicit `END` and `CLOSE` flush; source fallthrough, `QUIT` and unhandled
  errors leave the last pending window unpublished.
- Trapped file failures release operation-owned strings and growing line
  buffers. Portable allocation instrumentation compares one and 200 calls in
  four error scenarios, in both numeric profiles. Only the current error report
  remains allocated; there is no per-call growth.
- File-type checks inspect the path and the opened descriptor. Regular-file
  symlinks work; device aliases are refused. This is not a filesystem sandbox.
- `PRINT#` / `INPUT#`, both standard WASM targets and all cross targets remain
  explicit refusals. Quoted/control-byte paths, raw native pointer channels,
  device streams, offsets beyond the host `long` range and operations on a
  channel after a failed buffered write are explicit runtime boundaries.
  `CLOSE` still permits cleanup of a failed channel.
- Runtime-dependent checks moved out of the source/compiler suite. An isolated
  run with an intentionally nonexistent native interpreter passes all nine
  file-contract checks.

## Executed local qualification

| Suite | Passed | Explicit skips | Failures |
| --- | ---: | ---: | ---: |
| Source/package | 364 | 0 | 0 |
| Compiler | 376 | 34 | 0 |
| Native compiler differential | 811 | 0 | 0 |
| WASM compiler differential | 719 | 0 | 0 |
| Workflow contracts | 25 | 0 | 0 |
| Isolated file contracts with no native interpreter | 9 | 0 | 0 |

The 54 focused file checks (nine source/ownership checks and 45 native
differential checks) are included in those broader suites, not additional
independent totals. Native file fixtures execute generated C in both numeric
profiles, compare resulting file bytes and stdout with BBCSDL, and include
fixed independent output/file-byte anchors. The successful byte-stream scenario
also runs with ASan/UBSan. Allocation counters supply lifetime evidence where
LeakSanitizer cannot run under the container's tracing environment.

The full repository corpus passed: **97 programs, 340 emissions, 48 reviewed
refusals, 156 interpreter executions, 170 compiled executions and 154 exact
comparisons, with zero unexpected failures**. Its 38 unavailable native pin
references remain explicit. No corpus refusal allowlist was relaxed.

Before reusing reference artifacts, their SHA-256 values were checked and all
ten locked local WASM source inputs matched this checkout. The exact identities,
source hashes, commands, counts and archive digest are in
[`qualification.json`](qualification.json). [`qualification.tar.gz`](qualification.tar.gz)
retains the complete logs and full repository-corpus receipt.

## Hosted gate and remaining work

The existing Linux x64/ARM64 parity jobs exercise the new native differential
tests. macOS x64/ARM64 compiler jobs include the source/ownership checks; both
Windows x64/ARM64 native jobs now explicitly include them too, so Windows
`_stat64` / `_fstat64` code must compile and execute there. Hosted current-head
results remain required before merging [PR #41](https://github.com/CrispStrobe/crispbasic/pull/41).

The external 34-target / 68-build corpus gate is already implemented, as
recorded by [PR #40](https://github.com/CrispStrobe/crispbasic/pull/40); its compiler
pin remains `38117d7`. This repair does not advance that pin, publish a release,
flash hardware or claim native Windows/macOS execution from local Linux tests.
