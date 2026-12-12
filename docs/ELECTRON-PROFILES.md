# Electron Starter on Brickwright BASIC profiles

Open **Code → BAS → Examples** and search for `electron` or an activity
name. The compact gallery shows the current machine and profile. To see
other editions, open **Examples library**, choose **All machines** and
filter by **BASIC**. Expand one activity and select **EN** or **DE** on
the desired row. The editor selects the machine and profile.

- **Full resolution** offers INTRO and 18 bilingual standalone listings
  on Stage with either CrispBASIC interpreter. Choose
  [INTRO](DEVELOPMENT.md#play-an-electron-starter-listing-in-code) to
  load the verified companions and keep menu edits across visits.
- **Compact Wasm** on Stage, **BBC BASIC** on the Z80 bench and both
  [PicoBB profiles](#play-the-picobb-editions) include INTRO and all 18
  activities. See the [Controller guide](ELECTRON-COMPILERS.md#play-a-compiled-edition-in-brickwright)
  for browser requirements and the [learner guide](ELECTRON-TRANSFER.md)
  for exchanging saved projects.
- **Acorn Electron · BASIC II** offers editable 32 KiB listings.
  [Load your OS and BASIC II ROMs](ELECTRON-ROM-RUNNER.md) to run them
  here. Use **Export UEF** without ROMs to prepare tapes for
  [single programs](../examples/electron-basic-ii/),
  [visits and tours](../examples/electron-cassette/) or
  [project tapes](ELECTRON-PROJECTS.md).

For the 32 KiB Acorn Electron, use the separate [BASIC II cassette
collection](../examples/electron-cassette/). Both guided tours load INTRO
and all 18 activities. [Standalone listings](../examples/electron-basic-ii/)
also run individually in an Electron emulator.
For a PicoBB firmware session with graphics and sound, use **BAS → Raspberry
Pi Pico → PicoBB BBC BASIC** or **CrispBASIC (PicoBB)**. Search the
Examples gallery for `electron`, choose an English or German edition and follow the
[Pico instructions](#play-the-picobb-editions).

## What ran

The [profile probe](../scripts/probe-electron-profiles.mjs) uses all 19 IDs
from the [supplier manifest](../packages/crisp-basic/examples/electron-starter/manifest.json).
Each ID has an English and a German test. The Code routes have
their own [browser checks](DEVELOPMENT.md#run-electron-activities-on-bbc-basic-z80).
The [compiler report](ELECTRON-COMPILERS.md) covers C99, C89 and linked Wasm
applications separately.

| Machine and Code profile | Source | Observed result | Remaining limitations |
| --- | --- | --- | --- |
| Stage · `crispbasic` | Readable bilingual | 36 standalone journeys and all 36 full-resolution INTRO visits in the worker | Fixed companion list and shared run budget. |
| Z80 bench · `bbc` | Adapted and numbered | 38 Code journeys including INTRO | Uses the CP/M adapter for sound, state and handoff. |
| Stage · `crispbasic-sdl` | Readable bilingual | 36 standalone actions and 36 CHAIN visits from edited INTRO in Chromium | Interactive SDL requires isolation. |
| Stage · `crispbasic-sdl` · Wasm | Single-language with interactive line prompts | 38 compiled editions with INTRO, both tours and 12 shared learner records | Requires isolation. Exit with Q to save. Edits run in the interpreter. |
| [Acorn Electron · slim inputs](ELECTRON-MEMORY.md#what-actually-happened-on-run) | Numbered single-language ASCII | 34/38 fit for entry in MODE 6. None started unchanged. | KEYBOARD and SOLVER exceeded entry space. The others needed BASIC II adaptations. |
| [Acorn Electron · BASIC II in Code](ELECTRON-ROM-RUNNER.md) | 32 KiB ports on the pinned NMOS 6502 | 36 standalone actions, two 37-file tours and seven EN → DE → EN data tape round trips | Requires the supported local ROMs. MOS-level keys and files. Approximate timing. |
| [Acorn Electron · BASIC II ports](ELECTRON-MEMORY.md#eighteen-standalone-ports) | Adapted MODE 1, 4, 5 and 6 listings | 36 standalone responses, prompt returns and tape round trips in ElkJS. Two [37-file tours](ELECTRON-MEMORY.md#intro-and-sequential-tours) completed. | Some redraws take seconds. Physical cassette timing remains untested. |
| Pico · `pico-bbcbasic` and `pico-crispbasic` · gallery | Numbered ASCII with the PicoBB terminal adapter | 38 actions with VDU graphics and prompt returns, plus 12 activities with shared learner records. | Exit with Q to save. The simulator supplies the display and speaker. |
| Pico · same profiles · plain UART | Numbered single-language ASCII | 34 UART actions followed by verified prompt returns. Four SOUND errors. | The default console omits graphics and SOUND. |
| [PicoBB · companion terminal](ELECTRON-PICO-UART.md) | Adapted UART run copy | The pinned firmware on rp2040js returned from PIANO to an edited INTRO with the visit marked. | Web Serial and a host computer. No learner transfer. Physical check pending. |
| CPC · `crispbasic-cpc` · ordinary typed input | Numbered single-language | All 38 original slim inputs fail on the shipped ROM. | See the earlier diagnostic below. |
| [CPC 6128 · gallery and offline page](ELECTRON-CPC.md) | 38 editable single-language listings with BOOT and bank 4 | 38 actions, both 18-visit tours, edited menu returns and six longer firmware sessions passed locally. | Four inks and 25 rows. Seven verified standalone activities share learner records in the gallery. The offline page is session-only. |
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

## Play the PicoBB editions

1. Select **BAS → Raspberry Pi Pico** and one of the two PicoBB profiles.
   Open **Examples**, search for **INTRO** and select **EN**. All 19 activities also
   have a German listing. Selecting an activity directly skips the menu.
2. Choose **Learner 1**, **2** or **3**, then click **Run BASIC**. The UART counter tracks line entry. The first run
   needs access to the [pinned media image](#reproduce). Distributions with
   machine downloads disabled cannot start this route.
3. Click **Direct keys** once the screen appears. Press Space, then 3 and
   Return. Play A and S in PIANO. Press P to replay the score or 3 to
   practise the phrase. Q returns to INTRO and marks the visit. Type L
   followed by Return to change language. Q and Return leave the menu.
4. Select **PIANO → DE** in the gallery for either PicoBB profile. Use
   the same learner. Press **P** after loading to replay the two notes. Press **Q**
   to save changes. At a command prompt such as TURTLE, also press Return.
   Wait for the menu or the idle editor before closing the tab.
5. Use [**Transfer work…**](DEVELOPMENT.md#transfer-saved-work) while idle
   to exchange work with Z80, compiled Wasm or another learner. INTRO
   offers all twelve activities. GREETER names and replies need separate
   consent before running, exporting and importing.

**Stop** cancels audio and discards changes since the activity began.
Completed activities retain their saves even if you stop later in INTRO.
Editing the listing pauses access to the selected learner. Reopen the
gallery example to restore access after importing plain source.
When storage is unavailable, export before leaving the editor.

The editor loads the verified BASIC **text** from the single-language
catalogue. Its [Pico adapter](../overlay/scratch-gui/src/lib/bw-basic/electron-pico.js)
transliterates umlauts and ß and adds line numbers. The first four lines
identify the lesson and its entry point. Keep them, the reserved procedure
`PROCbwPico`, the buffer name `bwBuf%` and lines 65000 onward free of
edits. Colour values, shapes, music and exercises can be edited in BASIC.
Only listings with the `2 REM BW-PICOBB` activity marker use this runner.
Other programs still use the regular Pico console and its LittleFS support.

The [runner](../overlay/scratch-gui/src/lib/bw-basic/live-pico.js) boots the
unchanged console UF2 on rp2040js. It checks the echoed lines as they enter
the REPL. PicoBB executes all program logic, evaluates drawing and music
arguments, formats text, and handles keyboard input. A small BASIC procedure
in the run copy calls the SDK's `uart_write_blocking`. It sends a 24-byte
record with a four-byte signature, an operation and four signed 32-bit
arguments. The browser passes the resulting BBC VDU stream to the same
canvas as the Z80 and plays SOUND via the shared BBC scheduler and Web
Audio. The ordinary VT100 text stream supplies PRINT and TAB. INTRO
transfers the menu registers through this same channel. Selection is limited
to the packaged activity list. The collection clock follows emulated time
and excludes the time spent loading the next listing.

### How the PicoBB learner files work

Each visit boots a private copy of the 128 KiB LittleFS partition. The
[bridge](../overlay/scratch-gui/src/lib/bw-basic/pico-files.js) stages
only this learner's data for the current activity. Input travels in
printable pairs, with runs of zero bytes compressed. PicoBB requests
up to 16 characters at a time on UART0 before the keyboard opens. BASIC
writes the input files with `OPENOUT` and `BPUT#` and restores variables
with `INPUT#`. The same [record layouts](../overlay/scratch-gui/src/lib/bw-basic/z80-records.js)
and BASIC checkpoint conditions are used by the compiled programs.

To avoid rewriting a full drawing after every stroke, BASIC marks changes
and writes each changed file once with `PRINT#` on exit. It closes and
reopens the output files, then sends their bytes in length-delimited
blocks. The editor validates the complete files and checks that the
lesson and learner still match before updating browser storage. Large
drawings take longer to restore and save. The slot contains the records
only. The flash image, listing and project stay separate. The editor's
ordinary Pico console and its project flash are unaffected.

The 24 file-aware listings are generated by `npm run package:crispbasic`.
Their byte counts and SHA-256 hashes are pinned in
[electron-pico.json](../overlay/scratch-gui/src/lib/bw-basic/electron-pico.json).
Run `node scripts/package-electron-pico.mjs --check` to verify these
pins. To update them after reviewing a source change, omit `--check`.
The other 14 editions still use the verified Wasm source texts. The
file-aware listings default to disabled file operations at line 6.
Only the selected, unedited simulation run enables those hooks.

### Physical Pico limits

The [optional Web Serial terminal](ELECTRON-PICO-UART.md) uses the
computer as the Pico's display, keyboard and speaker. Choose the
graphics and audio action in the Code editor for a marked Electron
workshop. The action replaces the current listing in board RAM. The
plain console remains available. Only the simulator supports learner
records. The terminal protocol and interpreter have been exercised with
the pinned firmware in rp2040js. Physical key response, audio latency
and disconnect recovery still need a board and a USB-to-UART adapter.

## Try the plain Pico console editions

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

The [CPC gallery route](ELECTRON-CPC.md) covers all 38 editions with the
open ROM set from #2647. The following earlier results describe the
ordinary typed-program ROMs and explain why changing only the
BASIC source was insufficient.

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
The new trial uses the BBC VDU implementation from #2647 and moves
large arrays into expansion bank 4. The separate report lists token
sizes and sampled free space for every edition.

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
node --expose-gc --test test/electron-pico.test.mjs
node scripts/verify-electron-pico.mjs
```

The last two commands exercise the graphical runner. The browser check
needs the repository's Playwright Chromium installation and the esbuild
dependency from `packages/crisp-basic`. It accepts the same Chromium
override as the SDL probe. Without `PICOBB_UF2`, the PicoBB Node tests
only verify the catalogue, translation and terminal protocol.

An SDL failure or an unexpected PicoBB result sets a nonzero exit code.
The CPC probe records diagnostic results, including inconclusive runs.
The regression tests check the MESSAGE transfer, the different CPCBasic
diagnostic, the Pico export and three Compact or C64 ROM entry fixtures.

### Production Z80 checks

Serve the built editor on loopback and run the two checks below. The
first opens INTRO in English and German, plays a note in PIANO, changes
language and checks the visit count in BYE. Omit `--intro-only` to play
every activity in each language.

```sh
node scripts/verify-code-electron-z80.mjs http://127.0.0.1:8621/ --intro-only
node scripts/verify-code-example-matrix.mjs http://127.0.0.1:8621/ \
  --route z80:basic:bbc --ids basic-z80-bbc-greeting,basic-z80-bbc-rectangle-area \
  --out z80-examples.json
```

The second command checks two other BASIC examples in the same gallery. The CrispBASIC
production job checks the report for both named examples on the BBC
profile and requires `pass` on each. A missing or unavailable route fails
the check. The job keeps the report and failed screenshots with the build.
