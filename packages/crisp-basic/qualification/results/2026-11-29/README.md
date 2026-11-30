# Compiler and target qualification — 29 November 2026

All final validation workflows passed for [PR #14](https://github.com/CrispStrobe/crispbasic/pull/14), implementation commit `39c727fef05f12e9497b38795a425fc0e914400a`.

The actual CI checkout was merge `cbe5d0aaa86f6967d174daecc9836676e8545ae9`. Its parents include the implementation head, and it differs from that head only in `README.md`. The source, generated-code and runtime receipts identify this distinction explicitly.

## Gaps closed

The changes fix source-overwrite hazards through output/build aliases, allocation-overhead overflow on small `size_t` targets, exact-integer conversions and evaluation order in `QUIT`, `TIME`, `ERROR` and `FOR`, and array bound/subscript/storage semantics. Actual AArch64 CI exposed an additional `QUIT` signed-32 control error, which was fixed before this final successful run.

The firmware verifier now exercises prompt-paced UART input and accepts unchanged external plain-text sources. The external-corpus auditor records exact source identities and separates source preparation, unsupported formats, compiler refusals, emitted C, actual builds and selected interpreter comparisons. Its reports are incremental and its generated paths are checked against source and artifact aliases before writing.

## Final target matrix

| Workflow | Result | Evidence |
| --- | --- | --- |
| Native, WASM, portable CLI and firmware | 11 validation jobs passed; release intentionally skipped for the PR | [Run 46304329898](https://github.com/CrispStrobe/crispbasic/actions/runs/46304329898) |
| ARM CPU emulation | Both ARMv7 Cortex-A7 and AArch64 Cortex-A53 passed | [Run 46304329830](https://github.com/CrispStrobe/crispbasic/actions/runs/46304329830) |
| Full BBCSDL and offline HTML | All four jobs passed | [Run 46304329976](https://github.com/CrispStrobe/crispbasic/actions/runs/46304329976) |

The native/WASM matrix includes hosted Linux x64 and ARM64, WASM/browser checks, portable CLI checks on Windows, macOS and ARM64 Linux, and generated Pico/Uno firmware. Each emulated ARM CPU ran the 314-test compiler differential suite with zero failures or skips; its ledger verifies 278 generated ELF programs and their target architecture.

| MCU target | Compiler fixtures | Independent cold boots | Result |
| --- | ---: | ---: | --- |
| Arduino Uno / ATmega328P | 6 | 12 | Passed |
| Raspberry Pi Pico / RP2040 | 6 | 12 | Passed |

The six fixtures cover GPIO, console output, decimal arithmetic, overflow, formatted data and UART input. The INPUT fixture supplies 28 bytes in three prompt-paced responses on every boot. The overflow fixture compares the exact output prefix and expected runtime error; the other UART comparisons use exact bytes. All 12 generated C files and 30 firmware artifacts have independently checked hashes and byte counts.

The repository corpus contains 75 programs (25 tracked BASIC files and 50 shared fixtures). Across four profiles it produced 288 emissions and 12 expected refusals. The audit performed 134 interpreter executions, 144 compiled executions and 129 exact comparisons, with zero failures. Sixteen native pin references are explicitly unavailable and are not counted as exact comparisons.

Local final-code checks passed 86 compiler tests, 314 native compiler differential tests and 272 WASM differential tests: 672 test executions, zero failures and zero skips. The vendor-export check verified 411 files against source tree `a08ad992fc4c159a51b6c4fbe620a9415b788924` and passed all 230 source/API tests. Logs, hashes and a source-input manifest are preserved in the evidence archive.

## Evidence and verification

This directory preserves the verified results independently of CI artifact expiry. `evidence.tar.xz` includes the board firmware and generated C, full board and repository-corpus receipts, exact WASM reference, authenticated CI metadata, source snapshots, local test logs, CPU receipts and interpreter artifacts, and member manifests. Build caches and SDK intermediates are excluded.

`archive-metadata.json` records the archive byte count, SHA256 and Git blob SHA1. `boards-summary.json`, `cpu-sdl-summary.json` and `local-summary.json` provide browsable summaries. Verification scripts in the archive check the member hashes and the receipt/artifact relationships.

The archive is 4,053,900 bytes and contains 303 files.

```text
SHA256: f4d759da7ca166b5c34c80d7c8be48faeebf547deb253eb8f224a34feacb635f
Git blob SHA1: cf7b25c649247c9b588aafcfb5d6ea577a6b0d00
```

After downloading this directory, compare the archive digest above, extract into an empty directory, and verify using only Python's standard library:

```sh
sha256sum evidence.tar.xz
mkdir extracted-evidence
tar -xJf evidence.tar.xz -C extracted-evidence
cd extracted-evidence
python3 verify-all.py
sha256sum -c SHA256SUMS
```

This verifies retained evidence without executing its binaries or rerunning the toolchains.

CPU generated ELF ledgers preserve hashes and architecture records; individual generated CPU test ELF binaries are not retained. SDL job and artifact metadata is preserved; SDL binary archives were not independently downloaded or rehashed. These distinctions are recorded in the CPU/SDL summary.

## Boundaries

Firmware tests execute generated machine instructions in pinned MCU simulators and compare bounded UART/GPIO behavior. Physical boards, circuit behavior and arbitrary dynamic heap/stack bounds are not tested. Firmware completion is observed through expected output and a quiet window; it is not a claim that the MCU stops executing instructions.

The broad repository corpus board profiles test C emission. The separate six-fixture matrix establishes actual MCU firmware compilation and execution. External archive-specific sources and results are not included in this public evidence record.

The project's full compiler/hardware matrix remains selected by `ci:full`, the narrower CI labels, manual dispatch or release triggers. This PR used `ci:full`; a routine source-only green check does not imply that the full target matrix ran.

This separate evidence branch leaves the tested implementation commit unchanged. The implementation remains in PR #14; this record is not a claim that the PR has been merged or a release published.
