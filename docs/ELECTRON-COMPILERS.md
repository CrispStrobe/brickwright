# Compiling Electron Starter

All 18 standalone activities ran in English and German as compiled programs
on three routes. The compiled native INTRO also opened its menu and quit in
both languages. The two WebAssembly targets reject INTRO at `CHAIN`.

## Play a compiled edition in Brickwright

1. Choose **Code → BAS → Stage → CrispBASIC · SDL (Controller)**.
2. In **Electron examples…** scroll to **Wasm · English** or **Wasm · Deutsch**.
   Select **PIANO · Wasm**. Check that **Offline Wasm** appears beside the picker.
3. Click **Run Wasm**, then **Start** in Controller Widgets. Play A and S.
   Press 3, then A and S for a phrase exercise. Q exits. **Stop** also works
   while the program is waiting for a key.
4. Edit the BASIC listing. The indicator changes to **Edited · SDL interpreter**
   and Run uses the source in the editor. Undoing the edit restores the
   compiled route if the listing still matches the selected edition.

The regular groups keep the longer bilingual sources. The Wasm groups load
the matching single-language, compact BASIC listing and its application.
They require a secure, cross-origin isolated host with WebGL, WebAssembly,
shared memory and gzip decompression. On a non-isolated host use a regular
example for VDU preview. No compilation service or circuit is required for
the packaged modules. All assets must be installed or served locally for
disconnected use. A previously visited web page may lack uncached editions.

The [loader](../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.js)
verifies the source, compressed file and decompressed module against an
[embedded catalogue](../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.json).
A failed check leaves the existing editor buffer intact. The selection is
local to the current editor session. Saving a listing saves its BASIC text.
An imported program cannot use a filename or REM marker to select a binary.
All compiled activities start fresh. The Z80 learner slots and the INTRO
tour are separate features.

The [isolated SDL viewer](../overlay/scratch-gui/static/crispbasic-sdl/compiled-viewer.mjs)
runs the compiled worker with ordered VDU delivery and synchronous graphics
requests. The pinned SDL renderer supplies key reads, waits and audio.
Start enables browser audio and focuses the display. The Controller keeps
the last frame at normal exit. The packaged lessons have a 10-minute run
limit and a 16 MiB output cap. User-imported binaries retain their 30-second
and 1 MiB limits.

### Build and qualification

The original compiler probe below passes a single newline to the fixed WASI
input buffer of CLOCK and BIORHYTHMS. For real play the [source adapter](../scripts/lib/electron-wasm-source.mjs)
uses a small BASIC line editor with GET, Return, Backspace and a 20-character
limit. This permits custom times, dates and retries. The other 32 executables
are unchanged. Together the 36 interactive modules occupy 10,852,426 bytes
or 3,913,891 bytes compressed, plus the editable listings and catalogue.
Only the selected pair is fetched.

```sh
# Use the checked-in assets. No C compiler is needed.
node scripts/package-electron-wasm.mjs --check
node --test test/crispbasic-electron*.test.mjs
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
selects German PIANO in the Code tab and tests Stop and editing on CLOCK.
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
