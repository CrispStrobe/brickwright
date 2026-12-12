# Electron Starter · 10 December 2026

[Activity guide](../../examples/electron-starter/README.md) ·
[Browser player](../../examples/electron-starter/web/) ·
[Earlier emulator runs and 31 SDL frames](../electron-starter-workflows-20261210/README.md)

## What happened on the archived Electron

We supplied keyboard and tape transport input to the same English cassette
in ElkJS, observed the display and repeated the runs. The inputs and hashes are
here. The software, emulator, ROMs and historical display images stay external.
See the linked notes for the input sequences, setup and comparison commands.

| Measurements | Trials | Matching display checkpoints | Main result |
| --- | ---: | ---: | --- |
| [MARSLANDER](lander.md#archived-cassette-experiment) | 5 | 13 | Five credited landings in one flight. A short hop returned to the same spot without earning points. |
| [GOMOKU and BUGZAP](tactics.md) | 10 | 125 | Two different broken fours, a race to win, a crossing fork with and without an earlier block, and single-burst scoring trials with an idle control. |
| [TURTLE and SOLVER](book.md#replaying-the-archived-prompts) | 3 | 36 | Arithmetic, fractional arguments, negative and zero inputs, counted loops, a guard, wall crossing and maze selection. |
| New measurements | 18 | 174 | All hashes matched on repeat. |
| Earlier measurements | 33 | 123 | All 19 tape entries covered, including loaded ISLAND and PLANETS. |
| Combined | 51 | 297 | Includes starting screens and shared checkpoints. |

A checkpoint is a sampled display, so two trials can share a frame. Durations
count emulator callbacks. A displayed score, net fuel change or selected move
is evidence about that run. It cannot establish a universal equation or search
strategy. The modern activities have their own scoring, layouts, timing, code,
drawings and lesson design. No claim of exhaustive behavioural parity is made.

## Five experiments in the new programs

* Fly the three-leg [practice route](lander.md) with T. Take over mid-flight
  with T again. Use S for a four-site survey and V to test the braking arrow.
* Open [Fivefold](tactics.md#gomoku) with T. Try puzzle 3 to make two threats.
  Compare the colours marked by V with the reply after placing a stone.
* Press B for [Storm](tactics.md#bugzap). Dodge after the target locks on.
  Watch the separate rewards for drops, streaks and avoiding the spark.
* [Teach TURTLE a shape](book.md#build-a-drawing-command). Change its definition,
  then run a second procedure which calls it. One undo reverses the whole drawing.
* [Compare maze robots](book.md#teach-a-maze-robot). On MAZE 7 one rule
  loops in four steps, another reaches the exit in 22. BIG 2 needs at least
  112 steps. All 24 priorities on all eleven boards were tested against live
  walks, including the empty large board.

## Runtime checks

Use Node 22 or newer. The local run used Linux x64, Node 24.22.3, Emscripten
3.1.64 and Chromium 143.0.7499.0. Build the pinned runtimes with the
[host prerequisites](../../PORTABILITY.md). The two extra command-line scripts
also need a native C compiler and the standalone WASM toolchain.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build:native
npm run build:sdl:native
npm run build:wasm
npm run package:electron-starter
npm run package:electron-starter:web
npm run test:electron-starter
npm run test:electron-starter:sdl
npm run test:electron-starter:launcher
node validation/electron-starter-depth-20261210/typography.mjs
node validation/electron-starter-depth-20261210/compiled.mjs
npx playwright install chromium
npm run test:browser
```

* **Native collection** — 201 source, packaging and rule checks, 89 full
  BBCSDL checks and 25 launcher journeys. These overlap the wider suites.
  The package contains 19 top-level files and 18 menu-return companions per
  language, each with a matching tokenized program.
* **German** — [typography.mjs](typography.mjs) checks ÄÖÜäöüß as source and
  tokenized input on the native and WASM interpreters, then checks the
  rendered SDL cells against one another, blanks and AOUaous. Native C99,
  wasm32-wasi and wasm32-brickwright each produced
  `c4 d6 dc e4 f6 fc df 0d 0a`. The source files and dictionaries use UTF-8.
  The BASIC character and VDU streams use one byte per supported letter.
  Font appearance still depends on the host.
* **Independent compiler** — [compiled.mjs](compiled.mjs) generates C, links
  36 standalone wasm32-brickwright binaries, runs them in workers and supplies
  keys and line input. All completed with zero exit codes, expected text and
  consumed input. The tests also check selected SOUND calls. These are
  headless compiled runs. Browser audio and graphics below use the interpreter.
* **Browser** — [playStarter](../../tests/helpers/electron-starter-browser.mjs)
  runs 18 standalone activities in both languages over HTTP and repeats those
  runs from one local HTML file with networking disabled. It checks painted
  pixels and exits, a bounded SKETCH fill, a four-sided TURTLE drawing,
  command input, Stop and edited BASIC. A pointer plays PIANO. The analyser
  also detects BUGZAP and GOMOKU on the actual Web Audio graph. A separate
  test counts periods on each isolated tone channel at 440 Hz and checks silence
  after the note. The timing check uses an offline audio context.
* **Two runtime repairs** — before a positive INKEY wait the worker now flushes
  the display and reports a key prompt once until input arrives. This lets
  interactive hosts show a complete initial screen. Each tone oscillator now
  feeds its gain node. Previously the noise channel could make a mixed audio
  test pass while all three pitched channels were silent.

## External Brickwright check

The optional [consumer test](brickwright.mjs) bundles the real
[runner and React component](https://github.com/CrispStrobe/brickwright/tree/bdea09f3d4b110b9e9c7eb8f5a165c0f9c0456d2/overlay/scratch-gui/src)
with the board sources at `d3143a8a27cbf2606a4c65054c5c3a529ac72321`.
Make React and react-dom 18.3.1 resolvable from that checkout or the test's
node_modules. Supply the board path if bw-board is not installed. An existing
Chromium executable can be selected with CRISP_BASIC_CHROMIUM.

```sh
CRISP_BASIC_BRICKWRIGHT=/path/to/brickwright \
CRISP_BASIC_BOARD=/path/to/bw-board npm run test:browser
```

The host serves this branch's browser entry, worker and WASM files. All 36
English and German standalone journeys passed with lower-screen pixels on the
starter canvas. The stock preview issued warnings in all 36. PIANO
emitted pitches 53 and 61, BUGZAP 176 and GOMOKU 140. All three produced
measurable audio. The stock 40 × 16 preview reports clipped text, unsupported
palette and cursor commands, graphics text and some plots. A second canvas
feeds the same output bytes into [the starter renderer](../../examples/electron-starter/web/screen.mjs)
and exercises its 40 × 32 display. This checks a possible consumer integration.
The full IDE and its published runtime pins have not been changed.

## Scope of this earlier run

The [later studio validation](../electron-starter-studio-20261210/README.md)
covers the subsequent addition of INTRO and both tours to the browser.

At this stage the portable HTML player used its own selector in place of
INTRO’s file-based CHAIN. The native collection retains both guided tours, shared clock and menu
return. The player limits each run to ten minutes and 32 MiB of VDU output.
Its canvas implements the subset used here. Only Chromium was qualified.
Original 32 KB hardware, BBC BASIC II, Compact, physical tape editions, other
browser engines and arbitrary BASIC programs remain outside these checks.
