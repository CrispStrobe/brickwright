# Electron starter upgrade — 10 December 2026

Eleven activities were improved and qualified on **Linux x86-64** with the
pinned native BBCSDL tokenizer and full SDL runtime. This record identifies the
actual source, runtime, tests and rendered frames. It does not claim historical
fidelity, original-Electron execution or browser qualification.

![Six of the updated activities](preview.png)

## Result

| Check | Result |
| --- | --- |
| Collection source, actual BASIC rules and packaging (`test:electron-starter`) | **96 passed** |
| Full SDL entry points, populated graphics and piano audio (`test:electron-starter:sdl`) | **34 passed** |
| Generated launcher journeys and recovery (`test:electron-starter:launcher`) | **11 passed** |
| Repository baseline (`npm test`) | **533 passed, 2 expected macOS-only skips, 0 failures** |
| Repository native suite (`test:native`) | **150 passed** |
| Static corpus audit | **127 programs, 340 emissions, 168 precisely reviewed refusals, 0 failures** |
| Standalone WASM application C emission | **17/17 activities**; INTRO remains a native SDL launcher |
| Rendered review frames | **11 captured and viewed**; repeated captures produced identical PNGs and metadata |

The first three rows comprise **141 dedicated collection checks**. The broader
repository suites include some of the same tests; the rows are not additive.
The two skipped baseline tests require native macOS codesign/ditto or the
macOS IDE preview launcher. They are not failures and do not qualify macOS.

[qualification.json](qualification.json) records the source and harness hashes,
compiler/runtime identity, test summaries and log hashes. Hosted CI is separate
from this local record; consult the eventual PR for its current head/base checks.

## Changes exercised

- **INTRO / CLOCK:** menu return without repeating the welcome, remembered page,
  multiple activities per session, strict time entry, cancelled entry, elapsed
  shared time and fractional/midnight handling.
- **KEYBOARD:** key finding, exact case and sentence lessons, keyboard feedback,
  results and timing. A regression checks that Space at the menu restarts all
  three lessons after returning from the case lesson.
- **PIANO:** C4 pitch 53, octaves 3–7, 24 retained note/octave pairs, bounded
  scrolling, print toggle, playback completion/interruption and rendered audio.
- **SKETCH:** arrows/WASD, bounded movement steps, 512 retained coloured strokes,
  undo/replay, pen-up motion and explicit capacity refusal.
- **GOMOKU:** 361 cells, either starter, legal moves, wins/blocks, complete winning
  lines and draw handling, with a rendered cell-centred red/white board.
- **DODGEMS:** speed limits, pause, turning/collision rules, one point per dot and
  board bonus, plus speed/best-score retention through restart.
- **MARSLANDER:** continued takeoff/landing, next-site distance, landing-speed
  reward, fuel cap, same-site reward prevention, collision and pause.
- **BUGZAP:** long visible beam and two-axis swept collision, one-shot gating,
  pause, accuracy statistics, speed bounds and restart semantics.
- **ISLAND / PLANETS:** actual filled island/palm/sea frames, optional-boat bounds,
  orbit depth ordering, bounded wire-sphere projection, pause and speed state.

Three issues found during integration were corrected: a dormant CHAIN blocked
standalone WASM application compilation; the menu adapter initially assumed
`@dir$` changed after CHAIN; and Space at the keyboard menu retained the old
lesson. The tests exercise the corrected behavior rather than duplicate models.

## Integration with current main

Before publication, main advanced through PRs #153–#155. The changes merged
without conflicts. The repository baseline, native suite and generated launcher
journeys were rerun successfully on the combined tree. BASIC sources and image
hashes remained unchanged; `qualification.json` records both base revisions
and the refreshed package metadata identity.

## Package boundaries

The package keeps **18 canonical source/token pairs** and adds **17 visible
`menu/` source/token pairs** with an optional return adapter. Each tokenized file
decodes exactly to its prepared companion source. The root source files remain
byte-identical to the canonical examples. The generated copies preserve the
standalone examples' compilation route by isolating native-only CHAIN there.

The adapter uses BBCSDL's initial `@dir$`, which remains unchanged across CHAIN.
Real journeys run from relocated directories containing spaces. Missing outward
and return targets are exercised. Direct canonical activity launches end normally,
even with a stale launcher cookie; a generated companion without a cookie also
ends normally. The package contains source and program data, not a runtime.

[package-manifest.json](package-manifest.json) is the recorded output inventory:
79 hashed content files plus the manifest itself. Tests separately verify
repeated-build equality, file inventory, modes, timestamps and failure recovery.

## Reproduce

Build the repository's pinned native and full SDL runtimes, then run:

```sh
npm run test:electron-starter
npm run test:electron-starter:sdl
npm run test:electron-starter:launcher
npm test
npm run test:native
node scripts/audit-corpus.mjs --static
npm run package:electron-starter
```

This qualification used Debian GNU/Linux 13.7, Node 24.22.3, GCC 14.2.0 and NASM
2.16.03. Both runtimes use BBCSDL commit
`6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`. SDL uses the `offscreen` video driver
and software renderer; the piano audio assertion records the SDL disk mixer.

For deterministic review frames, with Python/Pillow available:

```sh
node validation/electron-starter-20261210/capture.mjs
```

The capture script uses `CRISP_BASIC_CAPTURE_PYTHON`, then
`CODEX_PRIMARY_RUNTIME_PYTHON`, then `python3`. These are scripted populated
states rendered by the actual BASIC procedures. The interactive entry-point
journeys are a separate test. [screenshots.json](screenshots.json) records each
source hash, full capture body, image hash and the runtime/supporting-code hashes.

| Full-size frame | Full-size frame | Full-size frame |
| --- | --- | --- |
| [INTRO](screenshots/intro.png) | [KEYBOARD](screenshots/keyboard.png) | [SKETCH](screenshots/sketch.png) |
| [PIANO](screenshots/piano.png) | [GOMOKU](screenshots/gomoku.png) | [DODGEMS](screenshots/dodgems.png) |
| [MARSLANDER](screenshots/marslander.png) | [BUGZAP](screenshots/bugzap.png) | [CLOCK](screenshots/clock.png) |
| [ISLAND](screenshots/island.png) | [PLANETS](screenshots/planets.png) | |

## Remaining limits

BYE remains unimplemented pending observation of its original closing sequence.
Historical AI, timing, complete teaching sequences, track topology, physics and
original machine compatibility remain distinct tasks in
[PLAN.md](../../PLAN.md) and the
[current visual gap matrix](../../examples/electron-starter/VISUAL-REVIEW.md).
The new visuals and mechanics are independently authored adaptations.

All seventeen standalone activities pass C emission for `wasm32-brickwright`.
That result does not establish compiled execution, browser audio/input,
Brickwright adoption, Compact or BBC BASIC II compatibility. Only Linux x64
was exercised here; other OS/CPU results require their own qualification.
