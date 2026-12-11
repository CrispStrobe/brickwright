# Electron Starter studio · 10 December 2026

[Activity guide](../../examples/electron-starter/README.md) ·
[PIANO composition and ear training](piano.md) ·
[SKETCH fills and reflections](sketch.md) ·
[PATTERNS and PLANETS experiments](explore.md)

## Replaying the English cassette

We repeated **65 trials in ElkJS**. All **401 display checkpoints** matched
their recorded SHA-256 hashes. The latest 14 trials account for 104 of those
checkpoints. Each trial starts a fresh machine. Several trials pass through
the same screens, and a checkpoint can capture an unchanged display.

| Trial set | Trials | Checkpoints | Evidence |
| --- | ---: | ---: | --- |
| [First workflow survey](../electron-starter-workflows-20261210/README.md) | 33 | 123 | [All 19 entries and selected follow-ups](../electron-starter-workflows-20261210/frames.json) |
| [Book exercises](../electron-starter-depth-20261210/book.md) | 3 | 36 | [TURTLE and SOLVER](../electron-starter-depth-20261210/book-frames.json) |
| [Tactics and scoring](../electron-starter-depth-20261210/tactics.md) | 10 | 125 | [GOMOKU and BUGZAP](../electron-starter-depth-20261210/tactics-frames.json) |
| [Flight log](../electron-starter-depth-20261210/lander.md) | 5 | 13 | [MARSLANDER](../electron-starter-depth-20261210/lander-frames.json) |
| [PIANO inputs](piano-cases.json) | 4 | 35 | [Notation, register, pace and stave changes](piano-frames.json) |
| [Workshop inputs](workshop-cases.json) | 8 | 53 | [SKETCH, PATTERNS, INTRO and CLOCK](workshop-frames.json) |
| [Transport inputs](transport-cases.json) | 2 | 16 | [INTRO through the start of KEYBOARD](transport-frames.json) |

The runner observes tape transport, keyboard input and the visible display.
No guest RAM, program listings or disassembly were used. The hashes establish
repeatability for one archived image with this emulator. They do not establish
timing on a physical Electron, identical behaviour across tape editions or
complete parity between the archived and independently authored activities.

## What the new runs showed

### From INTRO to KEYBOARD

In `load-by-hand`, answering **N** to the tape motor question brought up
a stop prompt. **Space** continued to the welcome. In `load-motor`, **Y**
led directly to the welcome. The earlier `intro-manual` trial also caught
the pause before the welcome.

Both paths then followed the same sequence.

1. Press **Space** for the list. Press **Escape** to reach the time exercise.
2. Press **Space**, then enter `08`, `30` and `00`, pressing Return after
   each field.
3. Press **Space** and answer **Y** to advance. The display showed KEYBOARD
   loading. The manual path included another Space before the opening.

Checkpoints 2–7 in `load-by-hand` match 1–6 in `load-motor` respectively.
The last frames, 9 and 7, also match. This verifies that both paths reached
the same KEYBOARD opening. In a separate `intro-clock` run we entered
`23:59:50` and answered **N** at the advance prompt. The green opening
animation returned.

### CLOCK across midnight

In `digital` we pressed Escape, selected **4** and entered `23:59:45` in
three fields. Escape and **2** selected the digital display. The next three
samples showed `0:00:01`, `0:00:11` and `0:00:21`, with 500 emulator
callbacks between samples. Escape and **3** brought up both displays at
`0:00:34`. A transient strip of corrupted pixels appeared near the top of
the ElkJS display. The times remained legible.

### PATTERNS and its two-digit prompt

In `design-gate`, typing **34** on the second instruction screen left the
display unchanged. A second **Space** reached the prompt. The three fresh
starts `design-00`, `design-34` and `design-99` used identical delays.

| Checkpoints in each run | Result |
| --- | --- |
| 1 and 2 | The first digit left the visible frame unchanged. |
| 3, 4 and 5 | The second digit produced a drawing. Its hash stayed the same over two further waits. |
| 6 | Repeating the same pair produced a different frame from checkpoint 5 in each run. |

The new PATTERNS lets a pair vary on repetition. Return replays the current
design and D shows a reproducible preset. See [the geometry exercises](explore.md).

### PIANO and SKETCH

The [paced PIANO experiment](piano.md#cassette-trials) showed 18 notes
before note 19 started a fresh stave. With notation off, earlier marks
remained visible. The [SKETCH fill trial](sketch.md#what-the-tape-showed)
found green pixels on a single row after movement. The new activity keeps
that horizontal tool on F and adds a separate region fill on G.

## Reproduce all 401 checkpoint comparisons

From the repository root, use Node 22 or newer and supply the [pinned ElkJS
checkout, ROMs and English image](../electron-starter-workflows-20261210/README.md#repeat-the-historical-observations-separately).
The [driver](../electron-starter-workflows-20261210/observe.cjs) verifies
the local inputs, then executes the emulator code in Node. It writes raw
640 × 512 RGBA frames and a JSON hash manifest per set. Allow about 502 MiB
for one run. Keep the historical inputs and generated frames outside the
repository. The normal starter build needs none of these files.

```sh
set -eu
elkjs=/path/to/elkjs
tape=/path/to/Intro_E.uef
survey=validation/electron-starter-workflows-20261210
depth=validation/electron-starter-depth-20261210
studio=validation/electron-starter-studio-20261210
out=$(mktemp -d)

node "$survey/observe.cjs" "$elkjs" "$tape" "$out/survey"
cmp "$survey/frames.json" "$out/survey/frames.json"

node "$depth/tactics.mjs" "$out/tactics.json"
node "$survey/observe.cjs" "$elkjs" "$tape" "$out/tactics" "$out/tactics.json"
cmp "$depth/tactics-frames.json" "$out/tactics/frames.json"

for group in book lander piano workshop transport
do
    dir=$studio
    case "$group" in
        book|lander) dir=$depth ;;
    esac
    node "$survey/observe.cjs" "$elkjs" "$tape" "$out/$group" "$dir/$group-cases.json"
    cmp "$dir/$group-frames.json" "$out/$group/frames.json"
done
```

Each case begins with a trial name and the count of tape-forward operations
from rewind. Numbers thereafter advance emulator callbacks, arrays tap key
codes, text supplies keystrokes and `!` samples the display. Held keys use
objects with explicit timing or key-down and key-up events. A successful
`cmp` is silent. The seven comparisons include the [earlier 51 trials](../electron-starter-depth-20261210/README.md#what-happened-on-the-archived-electron).

## Checks on the new collection

In Chromium, open the packaged HTML file and try **INTRO → G → H**. Choose
manual or automatic loading. Set the time, begin KEYBOARD and leave with
**Q**. Switch language with **L** on the next card, then replay with
**R**. In the native launcher the menu uses file-based CHAIN. In the web
version the same BASIC menu selects an entry from the built-in collection.
The host carries the menu position, language, visited activities and running
clock between workers. The editor runs drafts separately.

The [browser journeys](../../tests/helpers/electron-starter-browser.mjs)
save an English tour melody and change its second note in German. A German
drawing reopens with its four reflected panes in English. Undo removes the
four fills together. A different journey taps colours, drags a box and
fills it on a 390 × 844 emulated touch screen. The [interpreter checks](../../tests/electron-starter-tour-wasm.test.mjs)
include two full tours in each language and export after importing empty
projects and projects at both capacity limits. SKETCH can retain 512
actions. PIANO can retain 96 notes or rests. These are limits of the new
programs.

Use the [build steps and external runner setup](../electron-starter-depth-20261210/README.md#runtime-checks)
and run these commands in the repository root. The suites overlap.

| Linux x64 check | Local result |
| --- | --- |
| `npm run test:electron-starter` | 218 passed |
| `npm run test:electron-starter:sdl` | 102 passed |
| `npm run test:electron-starter:launcher` | 27 passed |
| `npm run test:browser` including the optional Brickwright checkout | 25 passed |
| `npm test` | 546 passed, 2 macOS-only checks skipped |
| `npm run test:native` | 269 passed |
| `npm run test:wasm` | 258 passed |
| `npm run test:bundle:sdl-native` | 141 passed |
| `node validation/electron-starter-depth-20261210/compiled.mjs` | All 18 standalone activities compiled, linked and ran in both languages |
| `node scripts/audit-corpus.mjs --static` | 128 inputs, 340 emissions, 172 expected refusals, zero failures |

The [external Brickwright check](../electron-starter-depth-20261210/README.md#external-brickwright-check)
uses this checkout’s runtime with the runner and React terminal. The stock
40 × 16 preview still clips the display. Our 40 × 32 starter canvas handled
the same test streams. The web worker allows ten minutes and 32 MiB of
display output per run. A saved drawing keeps committed marks, including
ink, shape, width and symmetry. Previews and the redo branch are omitted.
Score files preserve the entries, tempo and keyboard layout. The project
buttons require the bundled listings. Browser testing covered Chromium on
Linux, including simulated touch. No physical Electron or phone was used.
