# CrispBASIC

CrispBASIC is a BBC-BASIC-compatible development kit. It builds on Richard Russell’s
[BBC BASIC for SDL (BBCSDL)](https://github.com/rtrussell/BBCSDL) interpreter
and adds an [independent compiler](COMPILER.md), a [command-line interface](CLI.md),
[embeddable runtimes](ARCHITECTURE.md), and tools for shipping and debugging
BASIC programs.

- **Run BASIC** from a terminal, in a desktop SDL application with graphics
  and sound, or in a [restricted WebAssembly runtime](wasm/README.md) (with
  BBC SOUND/ENVELOPE through Web Audio) in Node.js or a browser.
- **Compile BASIC** to C99 or compact C89, then build native executables,
  WebAssembly, retrocomputer programs or microcontroller firmware. The
  compiler supports a [documented subset](COMPILER.md#supported-language) of
  BBC BASIC, with [target-specific limits](COMPILER.md#refusals-and-current-boundaries).
- **Write inline assembly** with [native, Z80 and Pico examples](examples/assembler/EXISTING.md)
  or the [NMOS 6502, W65C02 and Z80 guests](examples/assembler/README.md) for compiled WebAssembly.
  The 6502 profiles support [BBC MOS text, keyboard and timer calls](examples/assembler/MOS.md).
  Run `npm run package:assembler` after `npm ci` to build the standalone
  [offline editor and debugger](examples/assembler/README.md#offline-6502-lab)
  for editable NMOS 6502, W65C02 and [Z80](examples/assembler/Z80.md) programs.
  Use `npm run package:assembler -- --electron` to start the
  [Electron lab](examples/assembler/ELECTRON.md) at a video RAM write. To play PIANO, pause
  inside USR and transpose a note without restarting, build
  `npm run package:assembler -- --live` and open
  [the live workshops](examples/assembler/ELECTRON-WORKSHOPS.md).
- **Edit and debug** in [native builds of SDLIDE and TouchIDE](docs/ide-build-status.md).
  CrispBASIC also provides a [source debugger](docs/debug-protocol.md) for
  independently compiled code.
- **Embed a small interpreter** with [CrispBASIC Compact](compact/README.md),
  a portable C89 BASIC core for 8-bit ROMs and microcontrollers.
- **Package and embed** programs as [standalone desktop applications](SDL-BUNDLING.md)
  or [offline web bundles](SDL-WEB.md), or connect BASIC to
  [Brickwright’s simulated devices](BRICKWRIGHT.md).

## Download the IDEs

Get SDLIDE and TouchIDE for macOS 15, Linux or Windows 11 on x64 or ARM64
from [GitHub Releases](https://github.com/CrispStrobe/crispbasic/releases).
On macOS, each editor comes in its own app ZIP. On Linux and Windows, extract
the entire archive and run either launcher beside its shared resources.
[Installation and platform details](docs/ide-build-status.md)

## Run an example from source

On a supported native host, install Node.js 22 or later, Git, and the
[host build tools](PORTABILITY.md).

```sh
npm run build:native
node bin/crispbasic.mjs examples/hello.bas
node bin/crispbasic.mjs compile examples/structured.bas -o .build/structured
```

See the [examples](examples), [workflow guide](docs/workflows.md),
and [compiler target list](COMPILATION-TARGETS.md) for more routes.

For the developing Brickwright-to-native-app route,
[`crispbasic app check`](COMPILED-APPS.md) validates an explicit application
profile, source capabilities and resource hashes. `app emit-c` produces C
and an input receipt; [`--host direct-c-v1`](docs/compiled-app-host.md) adds
a callable entry and a versioned C provider header. The
[Linux SDL development host](docs/compiled-app-sdl.md) links native drawing
and readback programs with editable line input, keyboard/mouse queries,
cancellable waits and SOUND/ENVELOPE audio.
Try the [paint example](examples/compiler/compiled-app-mouse.bas) or
[editable form](examples/compiler/compiled-app-line-input.bas), or play the
[soundboard](examples/compiler/compiled-app-sound.bas) on Linux x64
with SDL2 and SDL2_ttf. Physical device qualification, reusable instances and
distributable graphical packages remain in the
[application roadmap](COMPILED-APP-ROADMAP.md).

## Electron-inspired starter programs

The [starter collection](examples/electron-starter/README.md) covers all
19 identified names from the English Introductory Cassette and its companion
book. Build the native and full SDL runtimes, run `npm run package:electron-starter`
and launch `node .build/electron-starter/run.mjs`. Add `--lang de` to start
in German. **L** switches English and German at the welcome or during tour
selection. In the program list use **L** then Return. Press **G** for a guided tour
from INTRO through BYE or **Space** to choose an activity. Try a keyboard hunt,
draw in seven inks, record a tune or walk a maze before watching the search.

For **offline browser play and editing**, install the development dependencies
and run `npm run build:wasm` followed by `npm run package:electron-starter:web`.
Open `.build/Electron-Starter.html` in Chromium. Try T for the MARSLANDER
practice flight or GOMOKU tactics, B for BUGZAP Storm, and LAB at the SOLVER
prompt. The [worked examples and replay evidence](validation/electron-starter-depth-20261210/README.md)
include editable TURTLE procedures, 30 × 20 mazes and bilingual runtime checks.

Each BASIC listing now contains both languages. Set `lang%=0` for English
or `lang%=1` for German. Try KEYBOARD's 28-day chart with **9 H**, compare
DODGEMS rivals with **T J I L**, or plan a 12-site MARSLANDER trek with **E**.
The [latest replay series](validation/electron-starter-field-20261210/README.md)
measures four boards, 29 firing heights and ten credited landings.

These independently written BSD-3-Clause programs target modern BBCSDL.
[Emulator observations](examples/electron-starter/WORKFLOWS.md) describe how
the historical programs behaved. [Screenshots and tests](validation/electron-starter-workflows-20261210/README.md)
show the new implementation. Original Electron hardware remains unqualified.

## CrispLib

Optional [CrispLib](https://github.com/CrispStrobe/CrispLib) providers add
checksums, encoders, parsers and arithmetic routines. Use the separate
CrispLib-enabled WASM release archive or link individual providers into a
compiled BASIC program. [Provider setup](docs/workflows.md#use-crisplib-providers)
For device firmware, the portable-integer compiler can link
[named CrispLib Circuit calls](COMPILER.md#crisplib-circuit-firmware) to a
matching board provider.

## Documentation and licensing

The [documentation index](docs/README.md) covers the CLI, language,
embedding APIs, platform support, and [CI and release procedures](docs/ci.md).
Original CrispBASIC code is [BSD-3-Clause](LICENSE). BBCSDL and PicoBB retain
their upstream zlib notices. [Third-party notices](THIRD-PARTY-NOTICES.md)
