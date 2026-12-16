# Run, bundle and compile BASIC

Start with the [command-line quick start](../README.md#try-it). Use the interpreter for BBC BASIC compatibility, the bundler to distribute that interpreter with a program, or the compiler to produce a separate executable or firmware image.

## Build and run SDLIDE

For a compiled desktop package, download SDLIDE or TouchIDE for your operating
system and CPU from [GitHub Releases](https://github.com/CrispStrobe/crispbasic/releases).
The [IDE platform guide](ide-build-status.md) records the package checks.

Build the full SDL host, collect the pinned editor and its resources with
`stage:ide`, then use `bundle:ide` to preserve the original tokenized SDLIDE and
its filename in a development package. On an M1 or other Apple Silicon Mac,
use native ARM64 Node/tools and the [desktop prerequisites](../SDL-BUNDLING.md):

```sh
CRISP_BASIC_TARGET=macos-arm64 npm run build:sdl:native
npm run stage:ide -- --upstream .build/BBCSDL \
  --runtime-pack .build/sdl/native/macos-arm64/runtime \
  --output .build/ide/macos-arm64
npm run bundle:ide -- --runtime-pack .build/ide/macos-arm64 \
  --target macos-arm64 --output .build/CrispBASIC-IDE-macos-arm64.app.zip
```

The stage directory and package output must be new. Rebuild and restage for the
new launcher; older runtime packs are refused by `bundle:ide`. Staging and
packaging verify resource hashes and retain their original notices. On macOS,
without signing environment overrides, the bundler applies an ad-hoc app/resource
seal and verifies the archived result. Developer ID signing and notarization
require their explicit [distribution configuration](../SDL-BUNDLING.md).

The same verified directory remains directly runnable:

```sh
CRISP_BASIC_TARGET=macos-arm64 \
CRISP_BASIC_SDL_RUNTIME_PACK="$PWD/.build/ide/macos-arm64" \
  npm run run:sdl -- .build/ide/macos-arm64/examples/tools/SDLIDE.bbc
```

See the [SDLIDE guide](ide-build-status.md) for Linux and Windows packaging,
resource layout, launcher behavior, and platform qualification.

## Use CrispLib providers

The optional release archive `crispbasic-wasm-crisplib.tar.gz` contains the
restricted WASM interpreter with Base64 encoding and decoding, packed BCD
decoding, Gregorian calendar routines, ceiling division, CRC-8/SMBUS, GCD,
hexadecimal encoding, INI lookup, integer square root, JSON tokenization,
16-bit population count and Q8.8 arithmetic. Extract the archive and keep
`crispbasic.mjs`, `crispbasic.wasm` and `build.json` together. The
[WASM host guide](../wasm/README.md) describes how to load a built runtime.
The [CrispLib checkout used for this release](https://github.com/CrispStrobe/CrispLib/tree/fe67c5b903ae572f524f0f71b8ee42f812ff6f75)
contains the BASIC bindings and provider examples.

For independently compiled BASIC, enable each selected provider when emitting
C and link its CrispLib sources. The compiler also supports providers beyond
the WASM archive, such as CRC-16, search, sort and the explicit-state PRNG.
Use the [compiler's provider reference](../COMPILER.md#optional-crisplib-crc-16-library)
for the flags, exact inputs and host requirements.

## Bundle or compile

### Bundle a standalone application

Choose `bundle` for programs that need the interpreter's broader language surface, graphics or sound. The default profile includes the full SDL runtime.

```sh
# Native Linux SDL application
npm run build:sdl:native
node bin/crispbasic.mjs bundle examples/hello.bas -o .build/hello
.build/hello

# One offline web application
npm run build:sdl:web
node bin/crispbasic.mjs bundle examples/hello.bas --target web -o .build/hello.html
node bin/crispbasic.mjs serve .build/hello.html
```

Install the route-specific dependencies in [SDL-BUNDLING.md](../SDL-BUNDLING.md) and [SDL-WEB.md](../SDL-WEB.md). The web bundle has no external assets; full SDL web uses a local HTTP server. The explicit headless web profile can also run from `file:` with networking disabled. See [BUNDLING.md](../BUNDLING.md).

On macOS, the native builder selects the host's ARM64 or x64 target and `bundle`
defaults to an `.app.zip` (with optional Developer ID signing configuration); on
Windows x64 and ARM64 it produces an `.exe`. These packages
include pinned static SDL/font/network dependencies and retained notices.
[PLATFORM-SUPPORT.md](../PLATFORM-SUPPORT.md) separates these full-interpreter
packages from independent compilation and records the remaining target gaps.

### Compile to C and native code

Choose `compile` to generate C and a support runtime containing the program's
compiled control flow and functions.

```sh
mkdir -p .build
node bin/crispbasic.mjs compile examples/structured.bas -o .build/structured
.build/structured

node bin/crispbasic.mjs compile examples/structured.bas --emit-c -o .build/structured.c
gcc -std=c99 -O2 .build/structured.c -lm -o .build/structured
```

The `native` target uses the current host toolchain. See the [desktop
matrix](../PLATFORM-SUPPORT.md) for platform prerequisites and output formats.

The C99 profile supports typed numbers and byte strings; arrays and structures;
recursive PROC/FN calls with dynamic `LOCAL`, persistent `PRIVATE` and `RETURN`
parameters; structured control flow and supported jumps; scoped errors;
DATA/input; formatting; maths; and VDU/graphics output. The
[language contract](../COMPILER.md) specifies supported forms, numeric profiles
and positioned refusals. Native builds can opt in to byte-stream and binary
record file I/O with `--allow-file-io`, including `PRINT#`/`INPUT#`.

The compact `portable-integer` profile is a separate, smaller language:
checked signed32 arithmetic, static arrays, supported loops and static-target
jumps, literal byte strings and console output. It has no heap strings,
real arithmetic, PROC/FN or scoped error handlers. Its static-data and GOSUB
limits are explicit in the [target guide](../COMPILATION-TARGETS.md).

Compiled VDU output can be displayed through the [shared SDL replay route](../GRAPHICS.md):

```sh
node bin/crispbasic.mjs compile examples/compiler/graphics.bas -o .build/graphics
.build/graphics > .build/graphics.vdu
node bin/crispbasic.mjs render .build/graphics.vdu --target web -o .build/graphics.html
node bin/crispbasic.mjs serve .build/graphics.html
```

Replay displays captured bytes. The browser `createSDLStream` API also
connects a running compiled WASM worker to the same SDL host. Both WASM
compiler targets, and Linux/macOS native programs opting in with
`--allow-native-graphics`, support ordered pixel/cursor/character/width
queries, keyboard/mouse input, waits and sound through the
[typed graphics ABI](../docs/compiled-graphics-abi.md).

If the SDL web renderer cannot initialize, `createSDLStream` rejects
with a `startup-failed` error and the SDL diagnostic. The embedding app
can display that message beside the canvas.

### Debug a compiled program

On Linux or macOS with a native C99 compiler, use the interactive debugger:

```sh
node bin/crispbasic.mjs debug examples/structured.bas --break 3
node bin/crispbasic.mjs debug examples/structured.bas --commands 'step; vars; continue' --json
```

Breakpoints use physical source lines by default. For numbered BASIC source,
`--line-kind basic --break 200` stops at BASIC line 200. `step`, `next` and `out`
follow procedure/function calls. Use `vars` to list scalars or
`watch grid%(1,2)` to follow a single array element across stops. Both
scalars and array cells can be read immediately with `print`. Program input
comes from `--input FILE`, leaving the terminal for debug commands.
The [debugger guide](../docs/debug-protocol.md#command-line-debugger)
describes scripting, limits and process cleanup. A compiled WASI program can
also step or inspect scalars in a Node or browser worker. [Build and run the
WASI debugger](debug-protocol.md#compiled-wasi-debugger)

### Compile to microcontroller firmware

```sh
# Real Pico SDK / ARM GCC output
node bin/crispbasic.mjs compile examples/compiler/pins.bas --target pico --pico-sdk /path/to/pico-sdk -o .build/pins.uf2

# Real AVR GCC output
node bin/crispbasic.mjs compile examples/compiler/pins.bas --target arduino-uno -o .build/pins.hex

# Export the target C without running its cross compiler
node bin/crispbasic.mjs compile examples/compiler/pins.bas --target pico --emit-c -o .build/pico.c
```

The Uno requires a binary64-capable AVR toolchain (GCC 14.2 is qualified); older tools that only offer 32-bit doubles are rejected. The compiler includes its own qualified decimal formatting and arithmetic support for the constrained AVR environment. Firmware builds check toolchain, flash and static RAM limits. They do not prove that every possible program will fit the MCU.

Use `node bin/crispbasic.mjs compile --list-targets --json` to discover every
compiler route. The [target guide](../COMPILATION-TARGETS.md) documents installation,
the compact profile's language limits, real executable formats and repeatable
CPU execution tests. The target inventory is compared with the Cowgol
repository; all compilation and runtime code for BASIC remains in CrispBASIC.

[COMPILING-BOARDS.md](../COMPILING-BOARDS.md) covers dependencies, artifact formats, UART/GPIO contracts and execution of actual generated firmware in AVR and RP2040 machine adapters.

## Physical computing

The portable BASIC library exposes a small, explicit contract:

```basic
PROCpinMode(13, "output")
PROCdigitalWrite(13, 1)
PROCdelay(10)
PROCdigitalToggle(13)
PRINT FNmillis
END
```

Available operations include `PROCpinMode`, `PROCdigitalWrite`, `PROCdigitalToggle`, `FNdigitalRead`, `PROCdelay` and `FNmillis`. Toggle acts on the retained output latch, not an externally driven electrical reading; supported modes and pins are target-specific.

### Logical boards and deterministic simulation

```sh
node bin/crispbasic.mjs --list-targets
node bin/crispbasic.mjs --backend wasm --target pico --capabilities
node bin/crispbasic.mjs --backend wasm --target nano --simulation examples/board-targets/nano.json examples/board-targets/nano.bas --json
```

The standalone host supplies reproducible digital pins, scheduled inputs, integer-millisecond time and a trace. The 18 named profiles admit exact pins for families including Pico, Nano, STC/8051, STM32F030, ESP8266 and micro:bit. It does not simulate voltages, peripherals or a controller CPU. Use [SIMULATION.md](../SIMULATION.md) and [BOARD-TARGETS.md](../BOARD-TARGETS.md) for the API, constraints and target discovery.

### PicoBB interpreter on RP2040

The [PicoBB route](../pico/picobb.lock.json) is different from the C99 firmware compiler: it uses the pinned, unmodified [PicoBB](https://github.com/Memotech-Bill/PicoBB) console firmware and our [portable library written in BASIC](../pico/picobb-library.mjs). The [firmware rebuild script](../pico/build-firmware.sh) verifies the reviewed images against locked digests. The [qualification corpus](../pico/qualification-corpus.mjs) records fixed expected behavior for both the WASM reference and the RP2040 execution route.

## CLI and embedding

```sh
node bin/crispbasic.mjs my-program.bas --input answers.txt
node bin/crispbasic.mjs my-program.bas --timeout 1000 --max-output 65536 --json
```

The CLI separates source loading from program input; ordinary output is the raw VDU stream, while JSON retains status, exact output bytes (Base64), source-mapped errors and backend identity. See [CLI.md](../CLI.md) for command options, exit codes and fixtures.

### Native session API

```js
import {createNativeSession} from './index.mjs';

const session = createNativeSession({timeoutMs: 5000});
try {
    const result = await session.run('PRINT "Hello from BASIC"\nEND\n', {
        filename: 'hello.bas'
    });
    console.log(result.status, result.text);
} finally {
    await session.dispose();
}
```

### WASM session API

```js
import {createWasmSession} from './browser.mjs';

const session = createWasmSession({timeoutMs: 5000, simulation: {}});
try {
    const result = await session.run('PRINT STR$(FNmillis)\nEND\n');
    console.log(result.status, result.text);
} finally {
    await session.dispose();
}
```

Both APIs support output and input events, fixed or interactive input, `writeInput()`, `endInput()`, `cancel()`, `reset()`, `dispose()`, and independent fresh execution instances. The browser entry avoids native process dependencies. Custom simulation adapters can be supplied for WASM sessions under the ownership and cancellation contract in [SIMULATION.md](../SIMULATION.md); the native headless backend does not implement that bridge.

### Compiled WASM application API

```js
import {compileSource, listCompilerTargets, createCompiledWasmSession} from './browser.mjs';

const generated = compileSource('PRINT "hello"\nEND\n', {target: 'wasm32-wasi'});
console.log(listCompilerTargets(), generated.c);
// Build the C with the documented toolchain, then load the resulting module.
const bytes = new Uint8Array(await (await fetch('./hello.wasm')).arrayBuffer());
const session = createCompiledWasmSession({timeoutMs: 5000});
try {
    const result = await session.run(bytes);
    console.log(result.exitCode, result.stdout, result.stderr);
} finally { await session.dispose(); }
```

Compiled applications accept finite byte input and synchronous GPIO/timing
callbacks. Worker execution provides deadlines even for loops without host
calls. This is separate from the interpreter's interactive input API above.
[COMPILED-WASM.md](../COMPILED-WASM.md) specifies options, error handling,
simulation ownership, browser asset loading and reproducible qualification.

See [ARCHITECTURE.md](../ARCHITECTURE.md) for the runtime, process and worker protocols.
