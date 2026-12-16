# Compiled SDL renderer qualification — 13 December 2026

## Result and scope

The Linux x64 renderer/readback development bootstrap passes **16 tests with
no failures or skips**. Three test groups execute the actual pinned BBCSDL
interpreter as an independent program oracle. The graphical fixture matches
its complete 640 × 512 RGB frame, exact VDU/output bytes, palette/readback
results and request order. SDL_QUIT cancels both a compute-only loop and a
pending readback, wakes callbacks and joins the worker before renderer
destruction. AddressSanitizer reports no invalid access in normal completion,
both cancellation paths and the tested renderer bounds.

This establishes the bounded implementation/headless qualification of
**CBAPP-01b.1**. The execution driver was **SDL dummy with software rendering**.
It does not establish a physical desktop session, GPU behavior, keyboard,
mouse, sound, resources, a reusable BASIC instance, distribution packaging or
the Brickwright consumer export path. Those remain explicit roadmap work.

## Inputs and retained evidence

| Input | Executed identity |
| --- | --- |
| Integration base | `51c4dba870bddcb1c9a1df328037167425d8848f` |
| BBCSDL source | `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f` |
| Host | Linux x64 |
| C compiler | GCC 14.2.0, Debian 14.2.0-19 |
| Node used for source emission/test orchestration | 24.24.0 |
| SDL runtime | SDL2 2.32.4 |
| SDL_ttf runtime | 2.24.0 |
| Numeric/application profile | binary64, `bbc-aot-v1`, `direct-c-v1` |

[qualification-summary.json](qualification-summary.json) records the source,
provider, font and executable identities, exact test outcomes, request traces,
frame/output hashes, reference identities and resolved shared-library hashes.
The largest WIDTH argument is represented by its byte count and hash in that
compact summary. [native-tests.log](native-tests.log) preserves the complete
test-run result. The full machine-generated execution receipt and per-fixture
build directories are reproduced under
`.build/native-sdl-qualification/compiled-app-sdl/`; the Linux x64 SDL CI
job uploads that directory with its existing qualification artifacts.

The complete-frame RGBA SHA-256, with opaque alpha added during normalization,
is identical for the compiled app, its fresh-process replay and the reference:

```text
2fd43bbbc984b160b8f7ba781aadb47bc79bde026338fad47f41f4870bc35f61
```

The representative graphics executable is **145,224 bytes**, dynamically
linked against SDL2, SDL2_ttf, libm and libc on this development system.
This size excludes shared libraries and varies with the program/toolchain.
Its map and symbols retain the separately compiled controlled entry and
contain none of the checked interpreter operations or interpreter core/data
objects. Section garbage collection discards the embedded `stb_image` and
`dr_mp3` implementations in this link. The original source notices remain.

## What ran

- The graphical fixture exercises palette changes, POINT/TINT, ordered
  cursor/character/WIDTH queries, clipping and bitwise OR/AND rectangles.
  Independent point/colour anchors complement the complete-frame comparison.
- The existing independent text fixtures cover text windows, Latin-1,
  packed UTF-8 screen characters, mode changes, embedded NUL, high bytes,
  control bytes, truncated controls and 65,536-byte WIDTH requests.
- The deferred-wrap fixture issues POINT/TINT and character queries before
  POS/VPOS at the bottom-right cell, preserving the reference's ordering.
- Each native application is copied alone to another directory and runs
  with an empty command search path. Its system SDL dependencies remain
  available; this is executable execution evidence, not package relocation
  or dependency redistribution acceptance.
- Identical capture paths and hardlink aliases are refused before program
  execution and preserve existing capture bytes.
- A compute-only loop and a worker blocked on POINT receive real queued
  SDL_QUIT events. Cancellation bypasses BASIC error recovery, returns `-3`
  and process status 130, and reports worker join before renderer cleanup.
- AddressSanitizer instruments the generated program, host and extracted
  renderer for normal completion, pending-readback cancellation, compute
  cancellation, full character-map bounds and invalid custom modes. Leak
  detection is explicitly disabled: BASIC allocations and an upstream
  graphics scratch cache still have process lifetime.
- Missing compiler and SDK controls leave no runnable output; an existing
  output directory is refused without replacing its sentinel file. Separate
  source tests reject unsupported capabilities/resources and invalid font
  counts, markers, widths, expressions and canonical digests.

The first qualification run exposed two incorrect test expectations. The
valid operation-21 error-handler notification precedes the cancelled POINT
request. `INT_MIN` is the pinned character reader's current-cursor sentinel,
so the fresh custom mode returns a space (`32`), confirmed by executing the
reference. Correcting these expectations required no provider behavior change.

## Reproduce

Install the documented SDL2/SDL2_ttf C development dependencies. The full
reference also needs NASM, SDL2_net and zlib development inputs:

```sh
npm run build:sdl:native
CRISPBASIC_REQUIRE_APP_SDL=1 \
CRISPBASIC_REQUIRE_APP_SDL_REFERENCE=1 \
SDL_VIDEODRIVER=dummy SDL_RENDER_DRIVER=software SDL_AUDIODRIVER=dummy \
npm run test:compiled-app:sdl
```

The hosted Linux x64 SDL job uses Xvfb with `SDL_VIDEODRIVER=x11` and the
same mandatory reference/sanitizer suite. Local developer SDK overrides and
the individual executable/capture commands are described in the
[development host guide](../../docs/compiled-app-sdl.md).

The source and native host regression suites and workflow contract tests
remain separate from the 16 renderer qualification tests. On the integrated
source, **875 source tests passed with four expected external/platform skips**,
all **52 direct/native app tests passed**, and all **122 workflow contract
tests passed**. [regressions.json](regressions.json) identifies the commands,
counts and complete-log digests.

Earlier concurrent source runs recorded test-process failures in DODGEMS,
the corpus audit and two Starter suites. All affected cases passed in
isolation. The final complete source run used one test-file worker and a
512 MiB V8 heap limit and passed without changing assembler, corpus or
Starter code or test expectations. The failure cause was not established;
this local execution configuration is distinct from hosted CI qualification.
