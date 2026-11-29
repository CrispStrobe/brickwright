# CrispBASIC final compiler MCU evidence, 2026-11-28

This archive preserves the actual images executed in 20 successful simulator
cold boots: five fixtures, two boots each, on Uno/ATmega328P and Pico/RP2040.
The tested compiler source is `2934a742097b2719d7b05ae13be62f26716db717` (tree `6fd1d270278e395e82d42b2365ad83f7dbd19168`).

`artifacts/` contains all 25 firmware files, 10 generated C files, 10 per-fixture
reports, both target summaries and both process logs from the observed runs.
`examples/compiler/` contains the five exact BASIC fixture sources.
`metadata/qualification.json` records source/tool/SDK/simulator identities,
commands, measured sizes, independent BBCSDL WASM oracle hashes and limits.
`MANIFEST.json` binds every other archive member by byte count and SHA-256.
Every firmware and generated-C digest was checked against the original reports
before archiving. Archive extraction does not execute the firmware.

The source compiler and generated support runtime are original BSD-3-Clause
code. No ABC, !BBC_C or other proprietary compiler was studied or copied.
Permitted BBCSDL zlib code supplies the independent interpreter reference.
Generated firmware also links target SDK/C/compiler runtimes; their supplied
copyright notices and license terms are retained under `notices/`, including
the GCC Runtime Library Exception. Simulator notices are retained for context;
simulator packages and compiler tool binaries themselves are not redistributed.

No physical board was flashed. UART output is exact for successful fixtures;
overflow diagnostics have separately checked prefix/source-line semantics.
Pin timing uses a 1 ms tolerance. This is qualification of the named fixtures,
not an unrestricted memory or electrical-circuit guarantee.

## Download and verify

The adjacent `compiler-main-boards-20261128.tar.xz` is 612,804 bytes.
SHA-256: `3fb8cc259f80bea4dbaf4ce7d60f3e2e572bfb867f0ad744058bdb11f261726c`.
Git blob: `69d43ba4393aca07045977f2ca156a222da363df`.

This evidence branch retains binary artifacts separately from the product's main branch.
