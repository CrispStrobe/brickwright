# Electron Starter on Brickwright BASIC profiles

For the full collection with INTRO, choose **BAS → Z80 bench → BBC BASIC
(Z80)**. For the 18 self-contained activities with readable, bilingual source,
choose **CrispBASIC (in app)** or **CrispBASIC · SDL (Controller)** on the
Stage. The Controller needs cross-origin isolation and a WebGL-capable
browser. Click **Start** in its display. For a compiled, single-language listing, choose one of the **Wasm** groups in that same picker. See the [Controller guide](ELECTRON-COMPILERS.md#play-a-compiled-edition-in-brickwright).

For the 32 KiB Acorn Electron, use the separate [BASIC II cassette
collection](../examples/electron-cassette/). Both guided tours load INTRO
and all 18 activities. [Standalone listings](../examples/electron-basic-ii/)
also run individually in an Electron emulator.

## What ran

The [profile probe](../scripts/probe-electron-profiles.mjs) uses all 19 IDs
from the [supplier manifest](../packages/crisp-basic/examples/electron-starter/manifest.json).
Each ID has an English and a German test. The two existing Code routes have
their own [browser checks](DEVELOPMENT.md#run-electron-activities-on-bbc-basic-z80).
The [compiler report](ELECTRON-COMPILERS.md) covers C99, C89 and linked Wasm
applications separately.

| Machine and Code profile | Source | Observed result | Remaining limitations |
| --- | --- | --- | --- |
| Stage · `crispbasic` | Readable bilingual | 36 standalone Code journeys | The picker omits disk-based INTRO. |
| Z80 bench · `bbc` | Adapted and numbered | 38 Code journeys including INTRO | Uses the CP/M adapter for sound, state and handoff. |
| Stage · `crispbasic-sdl` | Readable bilingual | 36 standalone actions and two INTRO menu checks in Chromium | INTRO was supplied directly to the viewer. Its companion files are absent. |
| Stage · `crispbasic-sdl` · Wasm | Single-language with interactive line prompts | 36 standalone compiled modules | Requires isolation. Edits run in the interpreter. |
| [Acorn Electron · slim inputs](ELECTRON-MEMORY.md#what-actually-happened-on-run) | Numbered single-language ASCII | 34/38 fit for entry in MODE 6. None started unchanged. | KEYBOARD and SOLVER exceeded entry space. The others needed BASIC II adaptations. |
| [Acorn Electron · BASIC II ports](ELECTRON-MEMORY.md#eighteen-standalone-ports) | Adapted MODE 1, 4, 5 and 6 listings | 36 standalone responses, prompt returns and tape round trips in ElkJS. Two [37-file tours](ELECTRON-MEMORY.md#intro-and-sequential-tours) completed. | Some redraws take seconds. Physical cassette timing remains untested. |
| Pico · `pico-bbcbasic` and `pico-crispbasic` | Numbered single-language ASCII | 34 UART actions followed by verified prompt returns. Four SOUND errors. | Console firmware. Graphics and sound remain unavailable. |
| CPC · `crispbasic-cpc` | Numbered single-language | All 38 fail on the shipped ROM. The separate translated experiment below gets farther. | BBC graphics commands need a different CPC ROM or a dedicated adapter. |
| Stage · `cpcbasic` | Numbered single-language | The actual Locomotive BASIC worker rejects all 38 at `2 PROCmain`. | A shorter listing still needs a dialect port. |
| `compact-cpc`, `compact-c64`, `c64-basic` | Six-line entry fixture | All three ROMs report a syntax error at `2 PROCmain`. | Only this shared construct was executed. |
| `cpc6128-basic` with user ROMs | Numbered single-language ASCII | No listing passed the current 64-character editor limit. | No user ROMs were used. |

An action check sends keys, requires a specific response in the chosen
language and waits for the program to finish. For example, SKETCH adds a
dot, CLOCK draws the noon dial, SOLVER selects Weirs and PIANO plays its
A key. The probe checks output bytes. Independent checks are needed for
pixel accuracy, audio quality and long sessions. The probes do not cover
the Circuit hosts or physical hardware. See the [32 KiB study](ELECTRON-MEMORY.md)
for the separate memory measurements.

## Try the Pico console editions

From the repository root, generate the 34 listings that passed the UART
check in a **new** directory.

```sh
node scripts/probe-electron-profiles.mjs --pico-out pico-starters > admission.json
```

Choose either PicoBB profile and paste `message.bas` or `de-message.bas`
into Code. Run it, wait for the program to finish loading, press Space to
see side B and Q to exit. The UART loader sends each numbered line separately.
The two profiles produce identical command streams for these programs.

Neither Pico profile admits the original bilingual listings. The
[single-language generator](../packages/crisp-basic/scripts/electron-starter-slim.mjs)
removes the translations for the other language. This admits 19 English
programs. The German ones still use characters outside printable ASCII.
For the Pico experiment the generator's output is numbered and umlauts and
ß are written as ae, oe, ue and ss. This can change text width. The longest
typed line is 130 characters including its number. PicoBB accepts 240.

The firmware's missing SOUND implementation interrupts INTRO on its welcome
screen and PIANO on its first note. The export omits these two programs.
BYE, BUGZAP, DODGEMS, GOMOKU and MARSLANDER also contain sound commands.
The checked paths avoid those commands. Playing further can still fail.
Graphics-dependent activities can respond over UART while essential parts
of their screen remain invisible.

## CPC measurements

The [CPC probe](../scripts/lib/electron-profile-cpc.mjs) boots the
[shipped firmware and both CrispBASIC ROMs](../overlay/scratch-gui/static/cpc-open/manifest.json)
on the chips CPC 6128. It lets BBCBASIC.COM tokenise numbered source, checks
every record and compares a control file byte for byte with the CPC's own
SAVE. The CPC then uses CHAIN to request each file from its ordinary host.
This tests the interpreter independently of typing thousands of keys.

The stock slim listings produce 36 syntax errors at four-argument RGB
`COLOUR` statements. Both ISLAND editions stop at `PRIVATE`. The second
measurement uses the Z80 converter with CP/M record services disabled.
It omits INTRO because its Z80 menu depends on a private CP/M call.

| Translated editions | CPC observation |
| --- | --- |
| SKETCH, MESSAGE, BYE | Six action responses and final prompts. |
| BIORHYTHMS, CLOCK, GOMOKU | Six expected responses without a confirmed final prompt. |
| PIANO | Both report the pitch, then fail at `SOUND OFF`. |
| TURTLE, SOLVER | All four fail with `DIM space` while allocating arrays. |
| Other nine activities | No checked response within the fixed frame sequence. Timing and input delivery remain possible causes. |

These are traces at the firmware's `TXT OUTPUT` entry before it draws
characters. The pinned ROM can send BBC VDU operands as text to the CPC
screen. Even the six completed traces provide **no visual qualification**.
Check a newer BBC VDU implementation and remeasure RAM before enabling this
profile. In particular, the Z80 bench's TURTLE packing alone does not solve
the CPC memory limit.

## Reproduce

The default report checks the actual source validators. Missing sections
in the JSON mean the corresponding runtime was not requested. Filter with
`--activity message` to check just one pair. The optional runtime probes
can also be combined.

```sh
node --test test/electron-profiles.test.mjs
node scripts/probe-electron-profiles.mjs > admission.json
node scripts/probe-electron-profiles.mjs --cpc > cpc.json
node scripts/probe-electron-profiles.mjs --sdl > sdl.json
```

The SDL probe uses Playwright Chromium and the production
[Controller viewer](../overlay/scratch-gui/static/crispbasic-sdl/viewer.mjs).
It serves local assets with isolation headers, starts a new page for each
program and requires the expected text and exit code zero.
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` can select another Chromium installation.

Use the [pinned PicoBB flash image](https://github.com/CrispStrobe/brickwright-media-lab/blob/d6f09f79a6c73a2fcdf7f53b75624aa01f096baf/projects/picobb-rp2040/bbcbasic_console_pico_filesystem.uf2)
with its LittleFS filesystem. The probe verifies the SHA-256 in the
[lockfile](../scripts/picobb/picobb.lock.json) and starts an emulated RP2040
for each edition. It sends keys 100 emulated milliseconds after RUN. A final
prompt is confirmed by asking the interpreter to evaluate `PRINT 6*7`.
This distinguishes the BASIC prompt from a lesson printing its own `>`.

```sh
export PICOBB_UF2=/path/to/bbcbasic_console_pico_filesystem.uf2
node scripts/probe-electron-profiles.mjs --pico > pico.json
node --test test/crispbasic-picobb-rp2040.test.mjs
```

An SDL failure or an unexpected PicoBB result sets a nonzero exit code.
The CPC probe records diagnostic results, including inconclusive runs.
The regression tests check the MESSAGE transfer, the different CPCBasic
diagnostic, the Pico export and three Compact or C64 ROM entry fixtures.
