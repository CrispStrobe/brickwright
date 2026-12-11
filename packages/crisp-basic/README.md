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

## Electron-inspired starter programs

The [starter collection](examples/electron-starter/README.md) contains eighteen
new BSD-3-Clause programs: games, drawing and music tools, animated demonstrations
and teaching activities. Build the full SDL runtime and the collection package
to explore them through its menu. The sources and presentation are independently
authored; original Electron hardware compatibility remains unqualified.
These are functional prototypes. The [original screenshot review](examples/electron-starter/VISUAL-REVIEW.md)
records presentation and behaviour gaps, and identifies the still-unimplemented
nineteenth activity, BYE.

## CrispLib

Optional [CrispLib](https://github.com/CrispStrobe/CrispLib) providers add
checksums, encoders, parsers and arithmetic routines. Use the separate
CrispLib-enabled WASM release archive or link individual providers into a
compiled BASIC program. [Provider setup](docs/workflows.md#use-crisplib-providers)

## Documentation and licensing

The [documentation index](docs/README.md) covers the CLI, language,
embedding APIs, platform support, and [CI and release procedures](docs/ci.md).
Original CrispBASIC code is [BSD-3-Clause](LICENSE). BBCSDL and PicoBB retain
their upstream zlib notices. [Third-party notices](THIRD-PARTY-NOTICES.md)
