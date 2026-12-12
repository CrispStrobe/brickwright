# Electron starter: guided learning and creative tools

This second improvement pass for [PR #156](https://github.com/CrispStrobe/crispbasic/pull/156)
qualifies eight further activity upgrades on **Linux x86-64** with the pinned
native BBCSDL tokenizer and full SDL runtime. It builds on the
[first upgrade record](../electron-starter-20261210/README.md); that earlier
record is preserved with its original sources, screenshots and results.

![Eight current activity screens](preview.png)

## Result

| Check | Result |
| --- | --- |
| Collection source, actual BASIC rules and packaging (`test:electron-starter`) | **129 passed** |
| Full SDL entry points, populated graphics, input editing and piano audio (`test:electron-starter:sdl`) | **38 passed** |
| Relocated generated launcher journeys and recovery (`test:electron-starter:launcher`) | **13 passed** |
| Repository baseline (`npm test`) | **533 passed, 2 expected macOS-only skips, 0 failures** |
| Repository native suite (`test:native`) | **183 passed** |
| Static corpus audit | **127 programs, 340 emissions, 168 precisely reviewed refusals, 0 failures** |
| Standalone WASM application C emission | **17/17 activities**; INTRO remains a native SDL launcher |
| Rendered review frames | **12 captured and viewed**; repeated captures produced identical PNGs and metadata |

The first three rows comprise **180 dedicated collection checks**, up from 141
in the first pass. The broader suites include some of the same tests; the rows
are not additive. The two baseline skips require native macOS codesign/ditto
or the macOS IDE preview launcher; they do not qualify macOS.

[qualification.json](qualification.json) records the source, compiler, runtime
and harness identities, the test summaries and the hashes of retained logs.
GitHub Actions results are separate; consult the PR for its current head checks.

## Changes exercised

| Activity | New behavior and meaningful checks |
| --- | --- |
| **INTRO** | Arrow browsing; launch by full name or number; activity cards with controls, a challenge and source filename; help tour; remembered selection. Real packaged journeys exercise input editing, unknown names, cards, Return-to-launch and selection restoration after CHAIN. Native tests keep catalog text consistent with the manifest and screen widths. |
| **TURTLE** | Aliases, semicolon sequences, bounded `REPEAT` blocks, colour, HOME and three shape recipes. Undo restores an entire changed command, including repeated shapes. Tests cover validation before execution, capacity, clipping, history rollover and real scrolling input with overflow/backspace recovery. |
| **SKETCH** | Redo restores the original endpoints and ink after undo. Pen-up movement and setting changes retain redo; a new ink stroke or clear discards it. |
| **PIANO** | Tempo from 40 to 240 BPM, silent rests, deletion, eighth-note notation and active playback highlighting. Tests cover fractional deadlines, final-slot completion, tempo changes, timer rollover and stalled frames. The actual SDL mixer produces a note followed by a constant silent baseline for a rest. |
| **RIVERGAME** | Drawn characters and crossing trail, optional shortest-route next-move hints, and undo after a loss or win. Tests exercise safe and unsafe moves, the seven-crossing route, history bounds and repeated resets. |
| **SOLVER** | Three editable layouts; animated frontier and explored cells; pause, one-cell stepping and stop; shortest-route reconstruction. Tests cover editing during search, endpoint protection, unreachable goals and reset behavior. |
| **MARSLANDER** | Fuel gauge, altitude, drift, descent, tilt/readiness, target direction, numbered pads, level-hull control and a flight guide. Tests ensure the guide freezes flight and restores the previous pause state, and check crash feedback and retained best score. |
| **BUGZAP** | Three speeds, capped consecutive-hit bonuses, hit effects, readiness and a guide. Tests cover difficulty bounds, miss/reset behavior, best score and guide/pause state. |

RIVERGAME and SOLVER explicitly reuse their allocated arrays. Actual BASIC heap
measurements show **zero growth over 1,000 mutate/reset cycles** for each. This
is a stability check, not a claim that the earlier equal-dimension arrays leaked.

The generated command-line launcher also provides `--help`, `--list` and
`--info ACTIVITY` without starting a runtime. Names ignore case and accept a
`.bas` or `.bbc` suffix; invalid names produce a useful message and exit status.

## Boundaries retained

Turtle validates a complete command before changing the drawing. It accepts up
to 120 input characters, sixteen operations and one unnested repeat block of
1–36 repetitions. It retains 512 strokes and the last 32 changed commands.
Its input row scrolls and reports overflow instead of executing a truncated
command. Sketch retains 512 strokes, Rivergame 128 crossings, and Piano 24
note/rest entries on an even eighth-note grid.

The repository corpus gate still checks exact unsupported constructs and source
positions. The moved CHAIN, GET$ and INKEY$ statements were reviewed, and only
their expected positions were updated. The audit still records all 168 reviewed
refusals; successful standalone WASM emission is checked separately.

The package keeps **18 canonical source/token pairs**, **17 generated menu
source/token pairs**, the visible launcher and the authored documentation.
Tokenized files decode exactly to their prepared companion sources, while each
canonical `.bas` stays byte-identical to its repository source. Native-only
return adapters remain isolated in the generated menu companions.

[package-manifest.json](package-manifest.json) records the final inventory:
**79 hashed content files plus the manifest itself**. Package tests cover
repeated-build equality, file inventory, modes, timestamps and failure recovery.
Launcher tests run the real programs from relocated directories containing
spaces, including outward/return failures and standalone launch cases.

Repository-only links and the preview image in the distributed documentation
use the published activity revision `5d1a7848438ccc736d338f9b48a8e694724b0eaa`.
Links between shipped documents remain relative. The reproducible-package test
also checks that every relative Markdown link stays inside the generated
package and reaches an existing target.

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
and software renderer; piano audio checks record the SDL disk mixer.

For deterministic screenshots, with Python/Pillow available:

```sh
node validation/electron-starter-polish-20261210/capture.mjs
```

The script uses `CRISP_BASIC_CAPTURE_PYTHON`, then
`CODEX_PRIMARY_RUNTIME_PYTHON`, then `python3`. These are scripted populated
states rendered by the actual BASIC procedures. Interactive entry-point
journeys are a separate test. [screenshots.json](screenshots.json) records each
source, capture body, image and runtime/supporting-code hash.

| Full-size frame | Full-size frame | Full-size frame |
| --- | --- | --- |
| [INTRO menu](screenshots/intro-menu.png) | [INTRO activity card](screenshots/intro-card.png) | [TURTLE](screenshots/turtle.png) |
| [SKETCH](screenshots/sketch.png) | [PIANO](screenshots/piano.png) | [RIVERGAME](screenshots/rivergame.png) |
| [SOLVER search](screenshots/solver.png) | [SOLVER route](screenshots/solver-path.png) | [MARSLANDER](screenshots/marslander.png) |
| [MARSLANDER guide](screenshots/marslander-help.png) | [BUGZAP](screenshots/bugzap.png) | [BUGZAP guide](screenshots/bugzap-help.png) |

## Remaining scope

These additions are independently authored design choices, informed by the
repository's documented observations and our own rendered programs. No new
historical screenshots, code, assets or observations are claimed by this pass.
BYE remains unimplemented pending observation of its original closing sequence.
Historical timing, AI, physics, maze topology and remaining teaching/demo
differences remain in [PLAN.md](../../PLAN.md) and the
[visual gap matrix](../../examples/electron-starter/VISUAL-REVIEW.md).

All seventeen standalone activities pass C emission for `wasm32-brickwright`.
This does not establish compiled execution, browser audio/input, Brickwright
adoption, Compact or BBC BASIC II compatibility. Only Linux x64 was exercised
here; other OS/CPU results require their own qualification. The collection
package contains program data and source, not a bundled runtime.
