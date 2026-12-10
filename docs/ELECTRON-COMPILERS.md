# Compiling Electron Starter

All 18 standalone activities ran in English and German as compiled programs
on three routes. The compiled native INTRO also opened its menu and quit in
both languages. The two WebAssembly targets reject INTRO at `CHAIN`.

## What actually ran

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

- **Compiled WASM** needs the [graphics request interface](../packages/crisp-basic/docs/compiled-graphics-abi.md).
  The probe uses CrispBASIC's Node worker and the SDL renderer. Brickwright's
  [generic Controller worker](../overlay/scratch-gui/static/crispbasic-sdl/wasi-display-worker.mjs)
  currently supplies output callbacks only. Interactive deployment there needs
  a keyboard and graphics provider. A plain WASI console is insufficient.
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
