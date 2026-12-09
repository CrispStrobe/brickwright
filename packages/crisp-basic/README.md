# CrispBASIC

CrispBASIC is a BBC BASIC development kit. It builds on Richard Russell’s
[BBC BASIC for SDL (BBCSDL)](https://github.com/rtrussell/BBCSDL) interpreter
and adds an [independent compiler](COMPILER.md), a [command-line interface](CLI.md),
[embeddable runtimes](ARCHITECTURE.md), and tools for shipping and debugging
BASIC programs.

- **Run BASIC** from a terminal, in a desktop SDL application with graphics
  and sound, or in a [restricted WebAssembly runtime](wasm/README.md) in Node.js
  or a browser.
- **Compile BASIC** to C99 or compact C89, then build native executables,
  WebAssembly, retrocomputer programs or microcontroller firmware. The
  compiler supports a [documented subset](COMPILER.md#supported-language) of
  BBC BASIC, with [target-specific limits](COMPILER.md#refusals-and-current-boundaries).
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
