# Build and develop Brickwright

Run the following commands from the repository root unless a step changes
directories. Use Node.js 22, as declared in [`.nvmrc`](../.nvmrc).

## Source-only checks

Use this route for work that touches the owned source, CLI, or package
contracts.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run check:setup
npm run test:source
```

Look for application source under `overlay/`. Tests that exercise the
assembled workspace or packaged assets need the integrated GUI setup below.
See the [vendoring guide](VENDORING-REGIME.md) for the boundary between
owned source, installed packages, and prepared GUI files.
The [testing guide](TESTING-WORKFLOWS.md) covers focused runs, test sets,
and how to audit a shard's results.

### Check Code editor changes

After the source-only setup, run the focused Node tests for source drafts,
example selection, and console lifecycle.

```sh
node --import ./scripts/lib/register-gui-scope.mjs --test \
  test/code-source-document.test.mjs test/code-source-document-bundle.test.mjs \
  test/code-machine-picker.test.mjs test/code-example-selection-handoff.test.mjs \
  test/code-document-editor-integration.test.mjs test/code-runtime-source-ownership.test.mjs
```

These tests exercise draft persistence, example and profile changes, and
cleanup when a console or VM is replaced. When adapting a test fixture
that calls real editor methods, run the `setState` callback after applying
the update. Some example changes wait for that callback before publishing
the project title or switching the circuit view.

## Build the web editor

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run vendor
npm run integrate
(cd packages/scratch-gui && npm install --ignore-scripts --legacy-peer-deps)
node scripts/apply-vm-overlay.mjs
node scripts/apply-paint-overlay.mjs
node scripts/apply-render-overlay.mjs
npm run check:setup -- --integrated
NODE_ENV=production npm run build:gui
```

The build produces `packages/scratch-gui/build/`. For a change to an overlay,
edit its owned source under `overlay/` and repeat the integration or overlay
step that installs it. Use [the CLI guide](CLI.md) for terminal workflows and
`npm link` if you want to invoke `brickwright` from outside the checkout.

### Play an Electron Starter listing in Code

Use **Code → BAS → Examples** (**Beispiele**) for the current machine
and profile. To compare editions, open **Examples library**
(**Beispielbibliothek**), select **All machines**, filter by **BASIC**
and search for `electron` or a title. Expand one activity. Choose **EN**
or **DE** beside the edition you want. The editor sets the machine and
profile. Save any edits before accepting the replacement prompt.

For **Full resolution** on Stage with **CrispBASIC (in app)**, see the
controls in the status line. The listing contains both languages. Switch between
English (`lang%=0`) and German (`lang%=1`) at the top, then choose **Run**.
In PIANO focus **Direct keys**, then press A, S and D.
Escape returns keyboard control to the page. The regular input form also
accepts a single character or a line. In the standalone browser profile
a run can last ten minutes or emit 8 MiB of output. Circuit and interpreted Controller
sessions retain their 60-second limit.

For the full-resolution **INTRO**, press Space at the welcome screen.
Type **3** and Enter to visit PIANO. Play **A**, press **Q** to return,
then type **L** and Enter to change language. Your visit stays marked.
Type **Q** and Enter to finish. Changes to the bilingual title survive
the return. Keep the unnumbered language setting, PROCmain and END,
named slots and CHAIN statements. Selecting INTRO loads and checks 18
bilingual companion files. Its visits stay in this run. To continue a
learner record, select that activity directly.

The restricted interpreter uses the supplier’s tour protocol between
workers. Only the packaged menu entries can be requested. Isolated SDL
tokenizes the two versions of INTRO and all 36 visits with BBCSDL in
a private memory filesystem and executes CHAIN. The editable source stays
in the Code document. The offline SDL export uses the same preparation.
Run `node scripts/verify-electron-wasm.mjs --built --full-intro` after
building the GUI to exercise both interpreters in Chromium.

For a separate display, select **CrispBASIC · SDL (Controller)** on the
Stage. The gallery offers the same 18 bilingual activities and INTRO. On
a cross-origin isolated host, press **Start** in the Controller to enable
SDL input and audio. Other hosts use the VDU preview. The
regular SDL listings start fresh. Choose **Compact Wasm** for INTRO
with both tours, or for any standalone compiled activity.
Choose a learner before **Run Wasm**. The [compiled editions](ELECTRON-COMPILERS.md)
share the Z80 slots below. Use **Q** to finish an activity and save its work.
**Stop** discards the current compiled visit, including any unsaved work.

For the [open CPC 6128](ELECTRON-CPC.md), choose **CPC 6128** in the
same gallery. **Run** uses your numbered BASIC text. Click the display
for keys and clear **10× · muted** for sound. The IDE mounts a temporary
program disk. Only INTRO can launch the rest of the collection.
Use **Home** for Tab. The seven unedited standalone [project activities](ELECTRON-CPC.md#continue-a-learner-project)
share learner slots with Z80. Quit with **Q**, then press **Stop** before
transferring work.

For the 32 KiB Electron, choose a **BASIC II** row and select
[the two local ROM files](ELECTRON-ROM-RUNNER.md). Run the listing and
click the screen to type. **Export UEF** also works without ROMs. See the
[guided tours](../examples/electron-cassette/), [project tapes](ELECTRON-PROJECTS.md)
and [learner exchange](ELECTRON-TRANSFER.md). Rows labelled **6502** opt
into [accelerated editions](ELECTRON-MOTION-6502.md#gallery-choices).
The existing editions, their project IDs and default choices are unchanged.

See the [machine and firmware checks](ELECTRON-PROFILES.md) for measured
compatibility and PicoBB export, the [compiler report](ELECTRON-COMPILERS.md)
for C99 and WebAssembly, and the [redraw measurements](ELECTRON-RENDER.md)
for ISLAND and PLANETS.

#### Continue a lesson

Open **KEYBOARD**, **GREETER** or **RIVERGAME** from the gallery.
Choose learner 1, 2 or 3 before pressing **Run**. Reopen the listing from the
gallery and choose the same number to continue, even after reloading or
switching between English and German. Each number keeps separate results
for each activity. These slots are shared on this browser and origin.
Anyone sharing this browser can read or clear them.

- In KEYBOARD, press **1**, type **xa** and quit with **Q**. The results
  show one hit and one miss. Open **9 → S** to change the review intervals
  and daily goal. **9 → H** shows practice history.
- In GREETER enter a name and press Return. The visit count changes.
  In RIVERGAME ask for a hint with **H**. Only numerical counters, settings
  and practice dates enter the progress book. Neither names nor typed
  exercises are included.
- **Clear results** asks before removing one activity for one learner.
  If browser storage is unavailable, results stay in the current editor
  instance and a temporary-storage warning appears.
- Edits and Circuit runs pause progress. The gallery binds the exact
  unmodified listing to its lesson. The BASIC file remains editable
  and exported text contains no injected records. Projects and drafts keep a gallery ID.
  After importing plain text, choose the original in the gallery to
  restore the progress controls.

`npm run integrate` stages the [offline interpreter](../services/crispbasic-browser/README.md)
when there is no local WASM build. To exercise the Code controls with the
packaged worker, run `node scripts/verify-crispbasic-browser.mjs` with the
CrispBASIC browser test dependencies installed. The checks use a small
React shell with the production controls. They include a Web Audio meter,
a timed INKEY to INPUT transition and all 18 standalone activities in both
languages.

### Run Electron activities on BBC BASIC (Z80)

In **Code**, choose **BAS → Z80 bench → BBC BASIC (Z80)**. Pick an
activity in **Examples**, select **EN** or **DE**, press **Run**
and click **Direct keys**. The program receives Tab. Use Escape or
Shift+Tab to leave the keyboard area. Stop ends the session and clears
pending input and sound. The Z80 profile offers all 18 standalone activities
plus **INTRO** in both languages.

**Start with INTRO for a guided session.** At the welcome screen, press
**G** for the cassette tour, **B** for the book tour or **Space** to browse.
Press **L** on the welcome screen or a tour card to switch between English
and German. In the menu, finish commands with **Return**. Type **L** to
switch languages, **T** to set the shared clock, or a name or number to
launch an activity. **Tab** opens the selected activity card.

Try **3** for PIANO, play **A**, then press **Q**. INTRO marks the visit.
Choose **19** for BYE to check the count. Quitting a tour activity opens
the next card. At a text prompt, finish **Q** with **Return**. The editor
keeps the INTRO listing during transitions. Choose a standalone listing
directly in the gallery to edit its program.

Clock, language, visit flags and tour position travel between programs in
one INTRO run. Starting a new run resets this menu state.

#### Saved Z80 work

The same slots and records work in the Controller's **Wasm** editions
and [both emulated PicoBB profiles](ELECTRON-PROFILES.md#play-the-picobb-editions).
The Z80 saves at activity checkpoints. Compiled Wasm and PicoBB programs
publish changes when the activity exits normally. Finish with **Q** before
switching machines or closing the tab. At a text prompt, press Return too.

Choose **Learner 1**, **2** or **3** before **Run**. A slot works in either
language, both through INTRO and directly from the gallery. Reopen the
example from the gallery if you loaded plain source.
The slot belongs to this browser and origin. Anyone using the same browser
can read or clear it. The project and editable BASIC listing contain no
saved records. Editing the listing pauses access.

Try **INTRO → Space → 3 → Return**, play **A S D**, then press **Q**.
Type **L** and Return, then **3** and Return. The other language opens
with three notes in the score. Reload, open PIANO directly in the same
slot and press Return for playback. A different learner gets a separate score.

| Activity | What the slot remembers |
| --- | --- |
| KEYBOARD | The 582 counters and settings, including key and finger statistics, review dates, daily goal and practice plan. Practice history uses local calendar days. Typed exercises stay out of storage. |
| RIVERGAME | Results, hints, crossings and solved puzzles. A new visit starts a fresh crossing. |
| GREETER | Teaching counters. **Remember GREETER names and replies in this browser** also enables the eight visitor pages, visits, voices, greetings and custom rules. |
| MARSLANDER | Best score and the last 12 flight log entries, including contact readings, fuel, rewards and practice flags. Press **L**. Crash explanations follow the current language. |
| BUGZAP | Last 24 attempts with bonuses, speed and results, plus the endless, ten-try, storm and relay records and the best relay’s timing marks. Press **L**. |
| DODGEMS | Separate street and ring records, selected board and driving speed. A new game starts paused. Press **T** to switch boards. |
| PATTERNS | Press **S** to save the first comparison. The bookmark and current drawing then both persist, including completed digit pairs, palette, geometry and construction step. Both reopen paused. Press **B** to swap them. |
| SOLVER | Edited walls, endpoints, cursor, walk mode, position, pen, stamps, step count, last 512 undo actions and selected robot rule. Command text, running searches and robot execution stay in one visit. |
| GOMOKU | Win, draw and loss totals, and which of the six tactics were solved. The board starts fresh. |
| PIANO | Up to 96 notes and rests, tempo, layout, octave and note length. Playback starts on request. |
| SKETCH | Up to 512 marks with undo, redo and clear recovery, cursor, step, pen, colour, width and mirror. |
| TURTLE | Both 512-stroke pages, fractional positions, headings, ink, stamps, active page, target and both 32-command undo histories. Typed commands and named recipes remain local to one visit. |

KEYBOARD, GREETER and RIVERGAME share their numeric progress with the
in-app slots. Z80, compiled Wasm and emulated PicoBB share all twelve records. Use **Clear saved work**
from one listing to reset that activity. The same button in INTRO clears
all twelve for this learner, including shared counters. Both ask first.
The visitor option starts unchecked whenever you select an example or
change learners. Leave it off to work without opening or updating a saved
visitor book. To remove one saved page, enable it before Run, select the
visitor, then press **F** and **Y**. Unchecking alone leaves existing
pages in storage.

To try SOLVER, choose **2** for a blank board, then press **D**, **W**
and **Space** to add a wall. Press **Return**, type `PAINT X;R 90;F 2`
and press **Return** again. Quit and reopen the other language in the same
slot. The turtle faces east at (3, 1) with two steps and an X stamp.
Type `Z` and press **Return** to move back one step. A new search starts
from the saved board. A robot needs a fresh **STEP** or **GO**.

The [record adapter](../overlay/scratch-gui/src/lib/bw-basic/z80-checkpoint.js)
uses private BDOS service 245. The generator binds the reviewed array
endpoints before variable renaming. The adapter checks field types, lengths
and value ranges and publishes a project only after its last group arrives.
BASIC allocates visitor strings. The adapter copies Latin-1 characters
into those buffers as data. A marker in pasted source cannot enable saving.
On Z80, Stop retains the last complete checkpoint. In KEYBOARD, finish the drill
or use Tab to return to the menu before stopping. If storage is unavailable,
a warning indicates that work is temporary for the current editor instance.

#### Transfer saved work

Use **Transfer work…** (**Lernstand übertragen…**) beside the learner
selector. This control appears while an unedited Z80, compiled Wasm or PicoBB
example with saved work support is idle. Exit with **Q** first. The
regular in-app KEYBOARD, RIVERGAME and GREETER also see the imported
counters through their shared learner slots.

1. Select **INTRO** for the full collection, or a standalone activity to
   transfer just that lesson. Choose the source learner. Open **Transfer
   work…**, review the selected records and click **Export JSON**. A PIANO file
   includes the composition and playback settings. KEYBOARD includes its
   practice calendar, up to 730 days.
2. On the other computer open an example from the gallery. Choose the
   destination learner first. The language, machine and slot can all differ.
   In **Transfer work…** choose **Open JSON or UEF…** and review the preview.
   A standalone activity shows only its own records in a larger file.
3. Select the records to import. If any would replace existing work,
   confirm the replacement and click **Import**. The other records and
   learners stay untouched. The import replaces each selected record in
   full, including its history. Use **Cancel** to leave everything as it
   was. Run the example to resume.

For a [BASIC II project](ELECTRON-PROJECTS.md), select **UEF…** beside
one saved activity, review its limits and use **Save UEF**. To bring a
recording back, open its data file through the same transfer dialog.
[Exchange a project](ELECTRON-TRANSFER.md) covers all seven formats and
walks through a melody and a maze.

**GREETER names and custom replies** are separate from the teaching
counters. The visitor book starts unchecked at both export and import.
Choose it only with permission. Enabling it for a lesson and transferring
it are separate choices. After import, enable the visitor option again
before running GREETER. JSON files are plain text and can contain personal
information, including practice dates and drawings. Store them privately.

If the browser blocks storage, the editor can import and export using
temporary memory. Download the changes before closing or reloading the tab.
If storage fails during a session, export the work before reopening Code.

The [file reader](../overlay/scratch-gui/src/lib/bw-basic/electron-archive.js)
accepts at most 256 KiB of UTF-8 JSON. Version 1 uses format
`brickwright-electron-learner` and a `records` array of unique
`{name, value}` entries. Activity names use lowercase. The optional
GREETER book has its own `visitors` entry. Files carry no destination slot,
storage keys, executable listing, suspended machine state or INTRO session.
The reader checks every entry on an isolated copy of the learner book
before offering the preview. It rechecks selected destination values
before writing and attempts to undo completed writes on a storage error.
Avoid editing the same learner in two tabs during import.

Run `node --test test/electron-wasm-records.test.mjs test/electron-tape.test.mjs`
for the cross-machine round trips. The staged Code browser checks cover
JSON transfer between two isolated contexts and UEF exchange between
learners.

#### Activity controls

| Activity | Try it |
| --- | --- |
| KEYBOARD | Press **1**, type **xa** and wait a second. Press **Tab**, then **9** to see one hit, one miss and 50% accuracy. |
| SOLVER | Press **8** for Weirs, then **N** for one step. **P** runs or pauses the search. The shortest path takes 68 steps. **C** clears the board for a 48-step route. |
| MESSAGE | Press **Space**, **L**, **P** to inspect the first position, then **S** to stop. |
| GREETER | Enter a name and press Return. Press **N** and enter it again to test recognition. |
| RIVERGAME | Try **C 0 F C G 0 C** without spaces for a seven-crossing solution. |
| CLOCK | Press Return for noon. Press **L**, type **0915** and press Return to check the first answer. |
| BIORHYTHMS | Press Return to plot three sine waves on 29 February 2000. Right arrow advances to 1 March. |
| SKETCH | Press Return to make a dot, **U** to undo and **Y** to redo. **H** opens a stained glass exercise. |
| PATTERNS | Type **12** to start a new pattern, **S** to save it and **B** to compare designs. |
| ISLAND | Press **2** for dusk, **W** for the wave lab or **S** for the sailing school. |
| PLANETS | Press **2** to pause with the moon hidden behind the planet. Compare with **1** at the same tilt. |
| PIANO | Play **A S**, press Return to replay, then **3** for the ear test. A is middle C on the studio layout. |
| BYE | Press **L** for the farewell lab. Right arrow increases the repeat count. **S** steps once and **R** runs the loop. |
| GOMOKU | Press **T D W E** to test a winning move, then Space to play it. Repeat **T** to explore the other five positions. |
| DODGEMS | Try **J W J**, then **U** to rewind. **P** resumes driving. **T** opens the traffic lab. |
| BUGZAP | Use **T 3** to predict a hit in 360 ms. Press Space to fire and **J** to step. |
| MARSLANDER | **M** opens the landing lab. Change the tilt with **X**. Use **T** from flight for the tutor or **L** for the log. |
| TURTLE | Type `SQUARE`, `GRID`, `F 3; R 90; F 5` and `FREE`, pressing Return after each. The grid target is (6,4). **Z** undoes the last command on the active page. |

ISLAND caches the shoreline and PLANETS reuses computed paths. The
[controlled traces](ELECTRON-RENDER.md) compare all display bytes and
instruction counts. The BASIC clock still uses elapsed time during redraws.

**Memory and speed.** The [TURTLE converter](../scripts/lib/electron-z80-turtle.mjs)
stores each pair of plotted endpoints, ink and stamp in two 32-bit integers.
It keeps the live pose and undo coordinates at full precision. Both pages
keep 512 strokes and 32 undo commands each. At four bytes per integer and
five per real, the affected array payloads fall from 34,072 to 12,076 bytes.
Those sizes exclude array headers and unaffected storage. The 576 expanded
operations per command are still available. The [board converter](../scripts/lib/electron-z80-music.mjs)
uses a padded board and winning-square masks. The [motion converter](../scripts/lib/electron-z80-motion.mjs)
reuses unchanged traffic forecasts and skips collision scans only where
both ends of a flight step are clear of the terrain and boundaries.

The gallery and packager use the activities in
[`live-electron-activities.js`](../overlay/scratch-gui/src/lib/bw-basic/live-electron-activities.js).
The [converter](../scripts/lib/electron-z80.mjs) starts from the pinned
bilingual BASIC sources, selects the language, compacts the listing and
translates the supported drawing operations into VDU commands. It checks
the expected source patterns for program-specific changes. Add a real
interpreter test and a browser journey when enabling another activity.
The [INTRO converter](../scripts/lib/electron-z80-intro.mjs) checks the
order of all 19 choices before replacing the two disk CHAIN operations.
Private BDOS service 246 transfers only the integer values S% through Z%.
The editor resolves selections against packaged names, keeps a common
clock origin and cancels outstanding loads when the run ends. Arbitrary
file access and general CHAIN are outside this interface.

The [Z80 adapter](../overlay/scratch-gui/src/lib/bw-basic/live-bbc-z80.js)
supplies console input and elapsed milliseconds through the CP/M calls
used by the bundled BBCBASIC.COM. Programs can use GET, INPUT, INKEY$
and TIME. Recheck the prompt and input wait locations when replacing the
interpreter. A long calculation such as SOLVER's full strategy comparison
can take some time. The watchdog limits uninterrupted computation while
allowing the user to pause at a prompt.

**Sound in your own programs.** Try this in the same Z80 profile, with
the browser tab unmuted.

```basic
10 FOR I%=0 TO 2
20 SOUND 1,-8,53+I%*16,4
30 NEXT
40 PRINT "Press a key to silence the channel"
50 K%=GET
60 SOUND OFF
```

The [sound adapter](../overlay/scratch-gui/src/lib/bw-basic/z80-sound.js)
translates uppercase SOUND, SOUND OFF and ENVELOPE in a temporary run copy.
Use ordinary space-separated BASIC syntax. The COM evaluates the arguments
and passes integers to BDOS service 247 via CALL 5. The packaged CrispBASIC
scheduler handles four voices, queueing, flush, synchronisation and envelopes
even without an audio device. Durations use 50 ms ticks. Channel 0 is noise.
Channels 1–3 play pitched notes. The fifth note on a full channel waits for
a free slot. END allows finite notes to finish. Stop cancels queued playback.
Reserve the names PROCbwnote, PROCbwoff and PROCbwenvelope and leave four
line numbers free at the end. The original COM and batch runner are unchanged.

Run the interpreter tests from the repository root. For the browser
checks, serve a production build on loopback and pass its URL to both
scripts. They need Playwright and Chromium. On memory-constrained machines,
set `BW_ELECTRON_SERIAL=1` to run one page at a time and release Chromium
between activities.

```sh
node --test test/live-bbc-z80.test.mjs test/electron-z80*.test.mjs
node scripts/verify-code-electron-z80.mjs http://127.0.0.1:8080/
node scripts/verify-code-basic-stop.mjs http://127.0.0.1:8080/
```

## Build or run the native app

Stage and verify the in-app CrispBASIC interpreter before packaging a local
native preview. Use the Emscripten version pinned in
`packages/crisp-basic/wasm/toolchain.lock.json`.

```sh
npm run build:crispbasic
npm run build:gui
node scripts/verify-crispbasic-production-assets.mjs packages/scratch-gui/build
```

If Tauri's `frontendDist` points to a different directory, verify that exact
directory. The PyBadge simulator compiler and the in-app WASM interpreter
are separate, so a PyBadge firmware smoke test alone cannot check the
interpreter. Open Code, choose **CrispBASIC (in app)**, and run a `PRINT`
example in the packaged app.

For native development, prepare the web editor first, then run the Tauri wrapper:

```sh
cd apps/tauri
npm ci
npx tauri dev
```

Use the platform SDK for the intended build host and target. The
[desktop release workflow](../.github/workflows/release.yml) and
[mobile workflow](../.github/workflows/mobile.yml) list the CI setup.
For a physical iPad development build that can open offline, run
`npm run ios:device-build` from `apps/tauri`. That script packages the
production web assets. Do not package a device app with `tauri ios dev --no-dev-server`:
it compiles Tauri in development mode, where `tauri://localhost` expects a live dev
server instead of serving the embedded web build, so the app installs but cannot open
its start page offline. See the [local macOS guide](LOCAL-MACOS-ROBOT-CAD.md)
for preparing a build to test Robot Lab and CAD.

For a hosted Apple Silicon test build, run the [macOS test app workflow](../.github/workflows/macos-test-app.yml)
and download its `brickwright-macos-arm64-test` artifact. Run
`shasum -a 256 -c SHA256SUMS` in the artifact directory to check the app ZIP
and its source commit receipt before unpacking the ad-hoc-signed test app.
Use the desktop release workflow for the App Store package and bundled SPIKE
firmware runtime.

## Find the right repository

| Area | Where to work |
| --- | --- |
| App UI, project integration, lessons, and debugger views | `overlay/scratch-gui/` |
| Shared circuit gallery files and expected behavior | [Circuit example authoring](CIRCUIT-EXAMPLE-AUTHORING.md) |
| Built-in Scratch VM extensions | `overlay/scratch-vm/` |
| Device transport and native app packaging | `apps/tauri/` |
| Shared emulator and board behavior | [bw-board](https://github.com/CrispStrobe/bw-board) |
| Shared circuit editor, solvers, and instrument tools | [bw-circuit-ui](https://github.com/CrispStrobe/bw-circuit-ui) |
| Blocks and text conversion | [sb3-creator](https://github.com/CrispStrobe/sb3-creator) |
| Compiler and runtime behavior | [ACK](https://github.com/CrispStrobe/ack), [Cowgol](https://github.com/CrispStrobe/cowgol), or [CrispBASIC](https://github.com/CrispStrobe/crispbasic) |

For a shared behavior change, update its owning repository first and then
update Brickwright's pin or packaged artifact. Use the
[dependency update workflow](DEPENDENCY-UPDATES.md) to install and verify it.
Check [LANES.md](../LANES.md) when choosing a contribution.

Record which example, machine, profile, and artifact you verified. Compiler
success, the program's guest output, and a physical hardware test each cover
different parts of the workflow. The [target matrix](TARGET-EMULATOR-PERFORMANCE.md)
and [ACK qualification](ACK-EXECUTION-QUALIFICATION.md) describe the checks for
their supported routes.
