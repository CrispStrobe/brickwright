# From the Electron cassette to the CrispBASIC starter

On 10 December 2026 we ran the English Introductory Cassette in emulation,
then tested independently written BBC BASIC activities under full BBCSDL on
Linux x64. The [workflow comparison](../../examples/electron-starter/WORKFLOWS.md)
distinguishes observed interactions from design choices.

![Eight scenes rendered by our own BASIC programs](preview.png)

## Check the modern collection

From the repository root with Node 22+ and the [host build tools](../../PORTABILITY.md)
installed, use the following commands.

```sh
npm run build:native
npm run build:sdl:native
npm run package:electron-starter
npm run test:electron-starter
npm run test:electron-starter:sdl
npm run test:electron-starter:launcher
node .build/electron-starter/run.mjs
```

Press **L** at the welcome, tour index or any tour card. Try the opposite
language with **L** again. After using the clock or visiting an activity,
type `DE` or `EN` with Return at the browser and verify the selection, visits
and time. The direct route `node .build/electron-starter/run.mjs --lang de`
starts in German. Add `--info solver` to read its card without a runtime.

Use **G** at the welcome screen. Enter **T**, then `12`, `34`, `56` with Return
after each field. Press Space for the first card and again to launch. **Q**
finishes an activity, followed by Return at typing prompts. Check that the
next card offers a replay, the clock has advanced when you reach it, the tape
can be flipped in MESSAGE, and the closing BYE page returns you to the
browser. The separate **B** + Return tour covers the book activities.

The [launcher tests](../../tests/electron-starter-launch.test.mjs) drive the
relocated, tokenized programs, including a single uninterrupted tour through
all fourteen stops following INTRO. A second end-to-end test teaches GREETER a
phrase, lands the chicken, follows a route with the original Turtle command
spellings and walks in SOLVER. Both tours also run in German, including a
visit to all four games, diagonal free walking and a SAFE reset. A separate
test switches languages mid-tour before replaying a stop. The SDL tests use scripted input at
actual entry points, frame checks and piano audio samples. Native tests call
the same BASIC state procedures. These test sets overlap.

### Local results on Linux x64

| Check | Result |
| --- | --- |
| Starter source, native behaviour, packaging and standalone C emission for the Brickwright WASM application target | 182 passed |
| Interactive full BBCSDL | 77 passed |
| Relocated launcher | 25 passed |
| Repository `npm test` | 546 passed, 2 macOS-only checks skipped |
| Repository `npm run test:native` | 233 passed |
| Full native SDL bundles, including the pinned IDE resources | 116 passed |
| `node scripts/audit-corpus.mjs --static` | 128 prepared, 340 emitted, 172 precise expected refusals, 0 failures |
| `node --test tests/corpus-audit.test.mjs` | 5 passed |

The native suite includes starter tests. The compiler census checks four
profiles, excluding execution. All eighteen standalone sources in both languages also pass
the separate `wasm32-brickwright` emission gate. INTRO needs the packaged
companions. No physical-device or browser result is inferred.

### Capture the new screens

To reproduce all 31 [screenshots](screenshots/) run
`node validation/electron-starter-workflows-20261210/capture.mjs` with
Python 3 and Pillow available. [Capture metadata](screenshots.json) records
the runtime, its upstream revision, tools, dictionaries, source hashes and frame hashes.
The script sets up representative scenes with BASIC procedure calls and
reads the rendered framebuffer. It uses a software renderer and dummy audio.
Two successive captures gave matching metadata with this build. The gallery
illustrates individual states. The launcher tests establish navigation.

## Repeat the historical observations separately

This step is optional. The build and tests above require no historical media.
The [observation runner](observe.cjs) executes trusted local emulator code in
its Node process. It has no downloader. Supply your own authorised inputs.

- Use a clean LF checkout of [dmcoles/elkjs at ff123355](https://github.com/dmcoles/elkjs/tree/ff123355407f79a91f808e31222dcca5d51ea87f)
  with the matching `os.rom` and `basic.rom` at its root. The runner checks
  the JS inputs together and each ROM separately before execution.
- The English `Intro_E.uef` image is 58,802 bytes, SHA-1
  `3e6773570d60b9e465ea1bcb66b995e00ebcf116`. See the
  [archive catalogue](https://www.stairwaytohell.com/electron/other.html)
  and [MAME Electron cassette list](https://github.com/mamedev/mame/blob/master/hash/electron_cass.xml).
  The exact compressed image SHA-256 is in [frames.json](frames.json).

```sh
v=validation/electron-starter-workflows-20261210
node "$v/observe.cjs" /path/to/elkjs /path/to/Intro_E.uef .build/electron-observation
cmp "$v/frames.json" .build/electron-observation/frames.json
```

Each case boots a fresh machine, skips forward using the tape transport,
enters `CHAIN""` and supplies timed keystrokes. In the case table, numbers
advance the emulated display, arrays tap key codes, strings type text,
`hold(n, ...keys)` holds zero or more keys for n callbacks plus four released
callbacks, and
`!` records the current 640 × 512 RGBA display. For example, the BIORHYTHMS
case enters day, month and year twice, then continues from the elapsed-day
screen with Space. The independent calculation and the displayed result agree
on 2,952 days. The TURTLE case reaches (6,4) facing east, lifts the pen,
turns north and advances to (6,7), then lowers it and leaves marks up to (6,9).
SOLVER loads its first maze, tests a wall and reloads before going around it
to reach the finish at (6,14) facing west. The runner observes the canvas, without reading the program
listing, disassembling the image or inspecting guest variables.

Two fresh runs returned identical SHA-256 values for **123 captures in
33 replays from 19 tape positions**. The first 57-capture baseline is
[available in the earlier revision](https://github.com/CrispStrobe/crispbasic/blob/dad5d526ba40c1e966f1b1262e05622e616a3dc1/validation/electron-starter-workflows-20261210/frames.json).
The new script checks that ISLAND and PLANETS paint the lower 52 rows and
change between two fully loaded samples. We inspected the frames to identify
the changing sea and the yellow object beside the planets. The first capture
now waits 3,745 callbacks after Y. The next waits 3,000 for ISLAND and 138
for PLANETS. A 3,000-callback gap sampled the same phase twice in PLANETS.
Elapsed counts are specific to this build and driver. Some GOMOKU captures
show mixed display modes with residual text across the board. Using different
piece colours makes the moves readable.

The [controlled comparisons](../../examples/electron-starter/WORKFLOWS.md#controlled-comparisons)
include opening choices, turns, burns, timing, and paint commands for both
grid programs. We have yet to establish a successful landing and departure
in the historical flight script, a complete command grammar, the exact scoring
formulas, or a particular physical pressing. These observations do not qualify
BBC BASIC II compatibility on a 32 KB Electron. No historical screenshots,
emulator, tape, ROM, font or music data are included here.
