# Electron starter labs and original cassette results

[Try the activities](../../examples/electron-starter/README.md) ·
[Game controls](../../examples/electron-starter/specs/games.md) ·
[Share a lesson](../../examples/electron-starter/specs/authoring.md) ·
[Training schedule](../../examples/electron-starter/specs/teaching.md#across-days)

## What we observed on 10 December 2026

We drove the English Introductory Cassette through emulated keys and
compared the displayed results. Timing units count callbacks on the pinned
ElkJS build. Each report links to the exact key sequences, display digests
and replay instructions.

| Set | Cassette trials | Display checkpoints | Result |
| --- | ---: | ---: | --- |
| [Earlier sets](../electron-starter-field-20261210/README.md) | 144 | 928 | Opening workflows, book activities, driving, repeated landings and single contacts |
| [Driving](driving/README.md) | 9 | 44 | Boards 5 and 6, a timing-sensitive collision and two sets of three junction choices |
| [Flight and timing](flights/README.md) | 79 | 575 | Matched fuel costs, delivery boundary, reward bands, sixteen contacts and fourteen descents |
| **Total** | **232** | **1,547** | Checkpoints include repeated displays |

The [memory experiments](memory/README.md) add seven separate BASIC prompt
trials with eleven checkpoints. They include original, bilingual, numbered
BASIC II demonstrations. They do not count towards the cassette totals.

## What to try in CrispBASIC

Start with an unedited program in the offline selector. The new shortcuts
supply ordinary keystrokes. Try **Compare rival paths** and press **F**,
then **V** and **E**. Try **Compare landings** and change the fuel reserve.
In the **Six-stage relay**, compare the second lap with the first. These
independent activities let the player test decisions and see consequences.
Their physics, scoring and opponents use the published BASIC rules.

Select **Adjust my schedule** in KEYBOARD. Stop after practising and open
**Compare & print progress** for a calendar comparison or PDF. To exchange
lessons, export the rules of a GREETER visitor or save a RIVERGAME challenge,
including an impossible draft. Reopen from the stopped selector in either
language. Check any typed replies before sending a file to someone else.

## Local qualification

The supplier used by the IDE is
[`d60997b1`](https://github.com/CrispStrobe/crispbasic/commit/d60997b1bd526be0c704c0a0664fe1b698dbcfa5).
Later evidence, corpus checks and documentation leave the shipped BASIC and
player code unchanged. Counts below overlap. They are separate runs.

| Linux x64 check | Result |
| --- | --- |
| `npm run test:electron-starter` | 278 passed, including report arithmetic and maximum-length shared replies |
| `npm run test:electron-starter:sdl` | 154 passed |
| `npm run package:electron-starter` and `npm run test:electron-starter:launcher` | 74 packaged program pairs, 27 launcher tests passed |
| `npm run test:bundle:sdl-native` | 193 passed |
| `npm run test:wasm` | 258 passed |
| `npm run test:browser` | 29 passed in Chromium, including served and offline runs, lesson exchange and progress after reload |
| [Compiled worker](../electron-starter-depth-20261210/compiled.mjs) | All 18 English and 18 German standalone activities built, linked and executed |
| `npm test` | 546 passed, two macOS-only skips |
| `npm run audit:corpus` | 130 programs, 340 emissions, 180 expected refusals, 154 exact comparisons, zero failures |

### Packaged Brickwright IDE

[Consumer PR #2646](https://github.com/CrispStrobe/brickwright/pull/2646)
at [`7765914e`](https://github.com/CrispStrobe/brickwright/commit/7765914e2b8ca9924700bcf65b48853e6dd639e2)
includes the display fix, picker and three numeric learner slots for
KEYBOARD, GREETER and RIVERGAME. A production webpack build passed all
17 CrispBASIC browser scenarios, including 36 standalone launches, eight
workshop runs and five learner runs. The checks covered Web Audio on six
journeys, changing language, switching learners, reloading and edited
source isolation. All 61 focused checks passed.

The local build used a pre-publication stamp. The application sources
matched and the emitted 92 runtime and 20 compiler assets were checked
against the final pin. The optional LabWired WASM file was absent. The
build reported two size warnings. Only the Electron integration branch
was qualified here. Other parts of Brickwright and the deployed main site
are outside those results.
