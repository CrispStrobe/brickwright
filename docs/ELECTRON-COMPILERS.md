# Compiling Electron Starter

The Controller offers 38 offline Wasm editions. English and German each
have INTRO and 18 standalone activities. The [original compiler survey](#original-compiler-survey)
measures the unadapted programs separately. Their disk-based `CHAIN`
still requires a native host.

## Play a compiled edition in Brickwright

1. Open **Code → BAS → Examples → Examples library**. Choose **All
   machines**, filter by **BASIC** and search for **Electron INTRO**.
2. Expand **INTRO** and choose **EN** or **DE** on the **Compact Wasm**
   row for Stage · CrispBASIC · SDL (Controller). Choose a learner and
   check for **Offline Wasm**.
3. Click **Run Wasm**, then **Start** in Controller Widgets. Press **G**
   for the cassette tour or **Space** for the menu. Type **3** and Return
   to open PIANO. Play **A S** and quit with **Q**. At the menu type
   **L** and Return to change languages, then **3** and Return to hear
   the same score with Return. Use **Q** to return and **Q** followed
   by Return to finish the menu.
4. Choose **PIANO → Compact Wasm** in the gallery. Editing the listing
   switches Run to the SDL interpreter and pauses access to learner data.
   Undoing the change restores compiled execution for the same selection.
   An edited INTRO previews its menu and cards. To launch activities or
   switch languages, reopen the original in the gallery.

The **Full resolution** rows keep the longer bilingual sources. **Compact Wasm** loads
the matching single-language, compact BASIC listing and its application.
It requires a secure, cross-origin isolated host with WebGL, WebAssembly,
shared memory and gzip decompression. On a non-isolated host use a regular
example for VDU preview. No compilation service or circuit is required for
the packaged modules. All assets must be installed or served locally for
disconnected use. A previously visited web page may lack uncached editions.

The [loader](../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.js)
verifies the source, compressed file and decompressed module against an
[embedded catalogue](../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.json).
A failed check leaves the current editor buffer intact. A saved project
can restore the gallery ID against the local catalogue.
Plain BASIC exports contain only the listing. An imported program cannot
use a filename or REM marker to select a binary.

### Tours and saved work

The [editor session](../overlay/scratch-gui/src/lib/bw-basic/electron-wasm-session.js)
resolves each transition against the built-in catalogue. INTRO passes its
selection, visited activities, tour position, screen and clock in eight
BASIC integers. The host accounts for elapsed time between workers. It
fetches and verifies the next edition on demand. The display, audio and
selected learner stay in place. **Start** is needed only once per session.
The editor keeps the original INTRO source throughout the tour.

All [12 saved activities](DEVELOPMENT.md#saved-z80-work) share three
browser-local slots with Z80 and both PicoBB profiles. The selected activity receives a
private in-memory snapshot of its own data. GREETER names, greetings
and rules require the separate visitor checkbox. **Clear saved work**
on INTRO clears all 12 for that learner after confirmation.

**Exit an activity normally to save.** Use **Q**, followed by Return at
a text prompt. A successful exit validates the activity's records before
loading the next program. **Stop**, a failed worker or an edit discards
changes from the current visit. Earlier completed visits remain saved.
Tour position, clock and visit flags end with that INTRO run.

After exiting, use [**Transfer work…**](DEVELOPMENT.md#transfer-saved-work)
to export selected records or import them into a different browser or
learner slot. INTRO offers all 12 activities. GREETER visitor details
require a separate choice in each direction. Seven activities also
[exchange UEF data tapes](ELECTRON-TRANSFER.md) with the
[BASIC II project editions](ELECTRON-PROJECTS.md).

The [isolated SDL viewer](../overlay/scratch-gui/static/crispbasic-sdl/compiled-viewer.mjs)
runs the compiled worker with ordered VDU delivery and synchronous graphics
requests. The pinned SDL renderer supplies key reads, waits and audio.
Start enables browser audio and focuses the display. The Controller keeps
the last frame at normal exit. The packaged lessons have a 10-minute run
limit and a 16 MiB output cap per module. User-imported binaries retain their 30-second
and 1 MiB limits.

### Build and qualification

The original compiler probe below passes a single newline to the fixed WASI
input buffer of CLOCK and BIORHYTHMS. For real play the [source adapter](../scripts/lib/electron-wasm-source.mjs)
uses a small BASIC line editor with GET, Return, Backspace and a 20-character
limit. INTRO also uses the live keyboard for time entry. The editable files
contain no learner data or file operations. The build adds [menu transfers](../scripts/lib/electron-wasm-intro.mjs)
and [record hooks](../scripts/lib/electron-wasm-records.mjs) before compiling.
Only catalogue sessions get an in-memory workspace. Imported executables
receive none. The compressed modules total 4,299,713 bytes (11,997,662
uncompressed). Editable listings add 502,238 bytes.

```sh
# Use the checked-in assets. No C compiler is needed.
node scripts/package-electron-wasm.mjs --check
node --test test/crispbasic-electron*.test.mjs test/electron-wasm*.test.mjs test/crispbasic-ui.test.mjs
npm run test:electron-controller
# After a full GUI build, use the production Code tab.
node scripts/verify-electron-wasm.mjs --built

# With Emscripten 3.1.64 on PATH or EMCC set to its executable.
node scripts/package-electron-wasm.mjs --check --rebuild
# Regenerate after an intentional source or compiler update.
node scripts/package-electron-wasm.mjs
```

The worker journeys check activity-specific answers, localized output and
requested pitches. The [Chromium probe](../scripts/verify-electron-wasm.mjs)
uses actual keyboard events, checks for painted pixels, watches the compiled
worker's display bytes, and samples PIANO's Web Audio output. Its built mode
checks the Code gallery, edits and learner controls. Run it with `--intro`
for the language switch, clock, two learner scores, reload and Stop during
a key read or a pending download. Worker tests also traverse every stop in
both languages and exchange scores and drawings with BBC BASIC (Z80).
The [32 KiB study](ELECTRON-MEMORY.md) measures what the Electron ROM
can store independently of the Wasm results.

## Original compiler survey

The probe uses the [single-language generator](../packages/crisp-basic/scripts/electron-starter-slim.mjs)
on the [original activity sources](../packages/crisp-basic/examples/electron-starter/).
That includes packed SOLVER. The Z80 listing adaptations are specific to
BBCBASIC.COM and are outside this measurement.

| Compiler configuration | Standalone editions emitting C | INTRO editions emitting C | Linked and exercised |
| --- | ---: | ---: | ---: |
| Native C99, graphics enabled | 36/36 | 2/2 | 38/38 |
| `wasm32-brickwright` | 36/36 | 0/2 | 36/36 |
| `wasm32-wasi` | 36/36 | 0/2 | 36/36 |
| Native C99 console and 18 other C99 targets | 0/36 each | 0/2 each | No C emitted |
| 17 compact C89 targets | 0/36 each | 0/2 each | No C emitted |

The compiler pinned by [Brickwright](../crispbasic-compiler.lock.json) at
`986aa687` lists 38 targets. Testing native with and without
`allowNativeGraphics` yields 39 configurations and 1,482 compilation attempts
across the 38 listings. GCC 14.2 on Linux x64 and Emscripten 3.1.64 linked
the 110 successful outputs with the standard CrispBASIC build settings.

The [probe](../scripts/probe-electron-compilers.mjs) runs each compiled program
with a fresh SDL renderer, sends scripted GET and INKEY responses and supplies
line input to CLOCK and BIORHYTHMS on stdin. It checks that the program used
all keys, produced its expected localized result, sent all display bytes to
the renderer, wrote no diagnostics and exited successfully. For example,
RIVERGAME solves the shortest route, GREETER recognizes a second visit,
KEYBOARD records one hit and one miss, and TURTLE draws a square before
reaching its grid target. PIANO, BYE, BUGZAP, GOMOKU and native INTRO also
have pitch assertions. The SDL audio driver is silent. These checks cover
sound commands, with no measurement of speaker output or frame timing.

| Output | Smallest binary | Largest binary | Total bytes |
| --- | ---: | ---: | ---: |
| Linux x64, 38 executables | 75,232 | 320,328 | 8,074,672 |
| Each WASM route, 36 modules | 119,333 | 462,288 | 10,846,435 |

The two WASM builds were byte-identical for **36 of 36** matching editions.
These programs import no Brickwright GPIO services. One module per language
and activity would suffice for both hosts with this build. File size excludes
the host and renderer. The WASM builds use the standard 16 MiB linear
memory with a 1 MiB stack reservation. This gives no estimate of peak RAM
use on an Electron or a microcontroller.

## Reproduce the measurements

Run from the Brickwright root. The default probe runs the real BASIC-to-C
front end without a C toolchain. JSON includes each listing's emitted C
size or its first diagnostic with the line and column in the slim source.

```sh
node --test test/electron-compilers.test.mjs
node scripts/probe-electron-compilers.mjs
node scripts/probe-electron-compilers.mjs --activity keyboard --json
```

The linked tests require a [native SDL runtime pack](../packages/crisp-basic/SDL-BUNDLING.md)
matching this host. Build it in place or set `CRISP_BASIC_SDL_RUNTIME_PACK`
to an existing runtime directory. The native compiler defaults to GCC and
accepts `CC`. Use Emscripten 3.1.64 on PATH or set `EMCC` for the WASM routes.

```sh
npm --prefix packages/crisp-basic run build:sdl:native
node scripts/probe-electron-compilers.mjs --run native-sdl
node scripts/probe-electron-compilers.mjs --run wasm32-brickwright
node scripts/probe-electron-compilers.mjs --run wasm32-wasi
```

Each successful journey prints one JSON record with the binary size,
SHA-256, key count, display bytes and SOUND count. By default the probe
removes its temporary build. To keep the slim BASIC listings, generated C
and linked binaries in a new directory, use `--out`. For example, to build
both PIANO editions, run

```sh
node scripts/probe-electron-compilers.mjs --run wasm32-brickwright --activity piano --out piano-build
```

## What still needs a host

- **Non-isolated hosts** still lack the [graphics request interface](../packages/crisp-basic/docs/compiled-graphics-abi.md)
  required for interactive play. The generic WASI console only handles output.
- **INTRO** on native uses Space to browse and Q then Return to exit. On this
  route, CHAIN would transfer control to the renderer's interpreter. Running
  a tour across independently compiled activities would require the host
  to switch modules and carry the collection registers. No such transfer
  was tested here.
- **Console and compact targets** reject interactive input before a link or
  memory measurement is possible. The first diagnostic is
  `unsupported-graphics-target` at GET$ in BYE and TURTLE, and at INKEY$ in
  the other 16 activities. INTRO reports `unsupported-chain`. The CP/M
  `cpmz80` compact compiler and Brickwright's live BBC BASIC Z80 interpreter
  are separate routes. Smaller listings alone cannot add an interactive
  input, sound and display interface to the compiler's byte console.
