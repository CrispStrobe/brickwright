# CrispBASIC

**A BBC BASIC-compatible runtime, independent compiler, and application toolchain for modern computers, the web, and embedded systems.**

CrispBASIC is an open-source programming system for writing new software in BASIC, not just running historical programs. Write ordinary structured BBC BASIC, run it directly, distribute it as a standalone application, or compile a supported subset into C and native machine code. A portable digital-I/O and timing interface connects programs to logical devices, electrical circuit simulation and supported MCU runtimes.

The project has two deliberately independent language implementations: a hosted interpreter based on the real [BBCSDL](https://github.com/rtrussell/BBCSDL) engine, and an original BASIC compiler developed here, with C99 and compact C89 code generators. The interpreter is also a reference for differential testing of the compiler. We aim for observable BBC BASIC semantics, not simply syntax that looks like BASIC.

CrispBASIC originated within [Brickwright](https://github.com/CrispStrobe/brickwright), which remains an important integration and test environment. The compiler, runtime, CLI, bundler and simulation interfaces are independently usable; they do not require the Brickwright GUI.

## What makes CrispBASIC different

- **Run real BBC BASIC.** Native Linux processes and restricted WebAssembly workers use the upstream tokenizer and executor. Our host adapters provide source maps, raw VDU byte streams, interactive input, structured errors, cancellation, and bounded execution sessions.
- **Compile BASIC, rather than package an interpreter.** Our independent lexer, parser, C99 code generator and support runtime translate a documented language subset. Generated programs contain compiled control flow and functions, not a BASIC parser, evaluator or bytecode dispatch loop.
- **Distribute applications.** Produce Linux executables, macOS ARM64/x64 `.app` ZIPs (with optional Developer ID signing/notarization hooks), or Windows x64/ARM64 executables containing the full SDL interpreter and program. The web route produces a single offline HTML application with WASM, JavaScript, source, resources and notices. Explicit headless bundles are available too.
- **Share the SDL graphics path.** Stream compiled WASM output — or opt-in native compiled graphics on Linux/macOS (`--allow-native-graphics`) — into the full SDL renderer, with ordered `POINT`/`TINT`/`POS`/`VPOS`/`GET(x,y)`/`WIDTH(string$)` queries, keyboard/mouse input, waits, `SOUND` and `ENVELOPE`. Captured VDU output can also use `render` for a viewer or offline web page. [The shared interface, supported operations and target boundaries are explicit](GRAPHICS.md).
- **Compile for modern and historical machines.** The [34 compiler targets](COMPILATION-TARGETS.md) cover native hosts, AVR, RP2040, Espressif, STM32, micro:bit, PyBadge, WASM, Linux cross targets, CP/M, DOS, BBC/Eater 6502, FUZIX, BK, Atari TOS and CP/M-68K. Small targets use an explicit checked-integer profile.
- **Use the compiler and compiled WASM in browser applications.** Browser code can discover every compiler target and generate its C. The [portable application host](COMPILED-WASM.md) executes generated WASI and Brickwright WASM in Node or browser workers, with exact byte I/O, fresh state, cancellation and all 18 logical board profiles. Final C compilation still uses the selected external toolchain.
- **Connect software to physical-computing models.** The opt-in simulation bridge supports 18 named logical controller profiles, deterministic pin and clock traces, and custom host adapters. Brickwright can connect it to its electrical solver and CAD motor/physics world.
- **Test compatibility against real implementations.** Compare generated programs with pinned native and WASM BBCSDL, including numeric behavior, string operations, error locations, exact output bytes and GPIO traces. Record unsupported features rather than silently accepting different semantics.

## Choose an execution or distribution route

| Route | What executes | Targets |
| --- | --- | --- |
| Native CLI (default) | Real BBCSDL in a headless process | Linux x86-64, ARM64, ARMv7 hard-float |
| `--backend wasm` | Real BBCSDL in a restricted WASM worker | Browser and Node; qualified portable CLI on Linux, macOS and Windows |
| `bundle` | Original BASIC source plus full SDL interpreter | Native Linux executables; single offline HTML application |
| `bundle --profile headless` | Original source plus restricted/console interpreter | Native console executable; restricted single-file web page |
| `compile` | Independently generated C99 and support runtime | Native executable or C source |
| `compile --target pico` / `arduino-uno` | Generated C and a real MCU cross toolchain | Pico UF2/ELF/BIN; Uno HEX/ELF |
| `compile --target NAME` | CrispBASIC C99 or compact C89 plus the selected C toolchain | [Target-specific firmware and OS executables](COMPILATION-TARGETS.md) |
| Browser `compileSource` and `createCompiledWasmSession` | Shared compiler catalog/C generation; portable WASI command host | C for all 34 targets; execution of built WASM applications and 18 logical profiles |
| PicoBB | Unmodified pinned PicoBB firmware executing BASIC plus our library | RP2040 console interpreter |

The [platform support matrix](PLATFORM-SUPPORT.md), [portability guide](PORTABILITY.md) and [compiler specification](COMPILER.md) define the exact platform, language and host boundaries. A logical GPIO target is **not** a firmware target, and a successful build is not proof of execution on a physical board.

## Try it

### Native CLI

You need Node.js 22+, Git, GCC/binutils and Linux x86-64, ARM64 or ARMv7 hard-float. x86-64 also needs NASM. On Debian/Ubuntu, install `build-essential` and (on x64) `nasm`.

```sh
git clone https://github.com/CrispStrobe/crispbasic.git
cd crispbasic
npm run build:native
node bin/crispbasic.mjs examples/hello.bas
node bin/crispbasic.mjs examples/structured.bas --json
```

The native CLI and core Node tests need no npm dependencies. The build obtains locked BBCSDL sources, verifies each SHA-256 digest and writes generated files to `.build/`. Use `CC`, `NASM` or `CRISP_BASIC_UPSTREAM` to select tools or a local Git checkout. See [CPU-EMULATION.md](CPU-EMULATION.md) for cross-compiling ARM targets and running the verified guest ELF under QEMU.

### A first program

```basic
total% = 0
FOR i% = 1 TO 10
    total% += i%
NEXT

IF total% = 55 THEN
    PRINT "Hello, CrispBASIC!"
ENDIF
END
```

Save as `hello.bas` and run `node bin/crispbasic.mjs hello.bas`. Both numbered and unnumbered programs are accepted. The original source is executed, not translated into blocks or an approximation of BASIC.

### Restricted WASM

Install [Emscripten 3.1.64](https://emscripten.org/docs/getting_started/downloads.html), the validated SDK, and make `emcc` available (or set `EMCC`). With Node 22+ and Git:

```sh
npm run build:wasm
node bin/crispbasic.mjs --backend wasm examples/hello.bas
node bin/crispbasic.mjs --backend wasm --capabilities
node examples/run-wasm.mjs
```

The generated `.build/wasm/` directory includes the JavaScript loader, WASM module, license and build receipt. Browser applications can use the same artifact in a worker; no host-native interpreter or cross-origin isolation headers are needed. See [wasm/README.md](wasm/README.md).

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

Install the route-specific dependencies in [SDL-BUNDLING.md](SDL-BUNDLING.md) and [SDL-WEB.md](SDL-WEB.md). The web bundle has no external assets; full SDL web uses a local HTTP server. The explicit headless web profile can also run from `file:` with networking disabled. See [BUNDLING.md](BUNDLING.md).

On macOS, the native builder selects the host's ARM64 or x64 target and `bundle`
defaults to an `.app.zip` (with optional Developer ID signing configuration); on
Windows x64 and ARM64 it produces an `.exe`. These packages
include pinned static SDL/font/network dependencies and retained notices.
[PLATFORM-SUPPORT.md](PLATFORM-SUPPORT.md) separates these full-interpreter
packages from independent compilation and records the remaining target gaps.

### Compile to C and native code

Choose `compile` when you want independent generated C rather than an interpreter in your executable.

```sh
mkdir -p .build
node bin/crispbasic.mjs compile examples/structured.bas -o .build/structured
.build/structured

node bin/crispbasic.mjs compile examples/structured.bas --emit-c -o .build/structured.c
gcc -std=c99 -O2 .build/structured.c -lm -o .build/structured
```

The compiler supports typed numeric and string variables, arrays (including whole-array copies/arithmetic, matrix dot product `.`, and `RETURN` array parameters), user-defined structures and structure arrays (including `s{()}` parameters and `DIM(s{()})` queries), procedures and functions (including recursion, dynamic `LOCAL` and persistent `PRIVATE` scope, and single-line `DEF FN`), structured loops, conditionals, `GOTO`/`GOSUB`/`RETURN`/`ON`, scoped `ON ERROR` / `ON ERROR LOCAL` / `ERR` / `ERL` / `REPORT$`, `DATA`/`READ`/`RESTORE`, multi-segment `INPUT` prompts, `PRINT` `TAB`/`SPC` tabulation, string operations, maths, and VDU/graphics commands that emit bytes. Native builds can explicitly opt in to byte-stream and default binary-record file I/O (`--allow-file-io`, including `PRINT#`/`INPUT#`) and, on Linux/macOS, the native compiled SDL graphics pipe host (`--allow-native-graphics`); both remain refused by default. It preserves target-specific numeric and conversion behavior rather than relying on C's accidental overflow or rounding behavior.

It is **not a full BBCSDL replacement**: unsupported constructs receive mapped diagnostics. Compiled VDU output can be displayed through the [shared SDL replay route](GRAPHICS.md):

```sh
node bin/crispbasic.mjs compile examples/compiler/graphics.bas -o .build/graphics
.build/graphics > .build/graphics.vdu
node bin/crispbasic.mjs render .build/graphics.vdu --target web -o .build/graphics.html
node bin/crispbasic.mjs serve .build/graphics.html
```

Replay displays captured bytes. The browser `createSDLStream` API also displays bytes from a running compiled WASM worker and answers interactive requests through the same SDL host. Both WASM compiler targets — and Linux/macOS `native` builds opting in via `--allow-native-graphics` — support pixel/cursor/character/width queries, keyboard/mouse input, waits and sound through the [typed graphics ABI](docs/compiled-graphics-abi.md). Consult [COMPILER.md](COMPILER.md) for the actual subset and numeric profiles, and [PLATFORM-SUPPORT.md](PLATFORM-SUPPORT.md) for native Windows/macOS and architecture qualification.

### Debug a compiled program

On Linux or macOS with a native C99 compiler, use the interactive debugger:

```sh
node bin/crispbasic.mjs debug examples/structured.bas --break 3
node bin/crispbasic.mjs debug examples/structured.bas --commands 'step; vars; continue' --json
```

Breakpoints use physical source lines by default. For numbered BASIC source,
`--line-kind basic --break 200` stops at BASIC line 200. `step`, `next` and `out`
follow procedure/function calls; `vars`, `print` and `watch` inspect exact scalar
values. Program input comes from `--input FILE`, leaving the terminal for
debug commands. The [debugger guide](docs/debug-protocol.md#command-line-debugger)
describes scripting, limits and process cleanup. This initial debugger covers
compiled native POSIX programs; Windows, WASM and interpreter debugging remain
outside its supported routes.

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
compiler route. The [target guide](COMPILATION-TARGETS.md) documents installation,
the compact profile's language limits, real executable formats and repeatable
CPU execution tests. The target inventory is compared with the Cowgol
repository; all compilation and runtime code for BASIC remains in CrispBASIC.

[COMPILING-BOARDS.md](COMPILING-BOARDS.md) covers dependencies, artifact formats, UART/GPIO contracts and execution of actual generated firmware in AVR and RP2040 machine adapters.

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

The standalone host supplies reproducible digital pins, scheduled inputs, integer-millisecond time and a trace. The 18 named profiles admit exact pins for families including Pico, Nano, STC/8051, STM32F030, ESP8266 and micro:bit. It does not simulate voltages, peripherals or a controller CPU. Use [SIMULATION.md](SIMULATION.md) and [BOARD-TARGETS.md](BOARD-TARGETS.md) for the API, constraints and target discovery.

### PicoBB interpreter on RP2040

The [PicoBB route](pico/picobb.lock.json) is different from the C99 firmware compiler: it uses the pinned, unmodified [PicoBB](https://github.com/Memotech-Bill/PicoBB) console firmware and our [portable library written in BASIC](pico/picobb-library.mjs). The [firmware rebuild script](pico/build-firmware.sh) verifies the reviewed images against locked digests. The [qualification corpus](pico/qualification-corpus.mjs) records fixed expected behavior for both the WASM reference and the RP2040 execution route.

## CLI and embedding

```sh
node bin/crispbasic.mjs my-program.bas --input answers.txt
node bin/crispbasic.mjs my-program.bas --timeout 1000 --max-output 65536 --json
```

The CLI separates source loading from program input; ordinary output is the raw VDU stream, while JSON retains status, exact output bytes (Base64), source-mapped errors and backend identity. See [CLI.md](CLI.md) for command options, exit codes and fixtures.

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

Both APIs support output and input events, fixed or interactive input, `writeInput()`, `endInput()`, `cancel()`, `reset()`, `dispose()`, and independent fresh execution instances. The browser entry avoids native process dependencies. Custom simulation adapters can be supplied for WASM sessions under the ownership and cancellation contract in [SIMULATION.md](SIMULATION.md); the native headless backend does not implement that bridge.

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
[COMPILED-WASM.md](COMPILED-WASM.md) specifies options, error handling,
simulation ownership, browser asset loading and reproducible qualification.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the runtime, process and worker protocols.

## Compatibility and qualification

Our goal is observable correctness across independently implemented execution paths. The actual BBCSDL interpreter is the language reference, not an approximation or an expected output generated by the compiler under test.

- The [repository audit](AUDITING.md) inventories every tracked BASIC program, including tokenized inputs, plus shared fixtures. It compares native and binary64 C output with their corresponding real interpreter references, records supported outcomes and explicit refusals, and checks compiler generation for Pico and Uno.
- Native/WASM interpreter parity, source/token boundaries and source-mapped errors have separate tests. The interpreter paths share an upstream core; the independent compiler provides a distinct implementation to compare.
- Full SDL packaging tests exercise the real graphical hosts, including Chromium. Headless VDU streams alone are not graphical execution evidence.
- Board qualification uses real toolchains and two cold boots of actual firmware per fixture in MCU adapters, comparing UART output, numeric behavior, error prefixes and GPIO transitions. See [COMPILING-BOARDS.md](COMPILING-BOARDS.md).
- Builds and receipts retain revisions, digests, tool identities and validation scope. Missing required artifacts fail the relevant qualification gate.

### Test suites

```sh
npm test                        # source and contract tests
npm run test:native             # requires native build
npm run test:wasm               # requires WASM build
npm run test:parity              # requires both
npm run test:compiler
npm run test:compiler:parity
npm run test:compiler:wasm-parity
npm run audit:corpus
npm run test:all
```

Real browser testing additionally needs `npm ci --ignore-scripts` and `npx playwright install chromium`; run `npm run test:browser`. SDL bundle, ARM emulator and MCU tests have their own prerequisites and workflows.

The [GitHub Actions workflows](.github/workflows) distinguish automatic source checks from expanded qualification (manual dispatch, applicable PR qualification labels, and tag-triggered checks). Consult the actual workflow and [VALIDATION.md](VALIDATION.md) for tested revisions and scope, not just the presence of a target or a passing source-only check.

## Brickwright integration

[Brickwright](https://github.com/CrispStrobe/brickwright) consumes this repository at an immutable package revision. Its Code tab runs the visible BASIC source directly, with interactive input, Stop/Reset, mapped diagnostics and a partial VDU renderer. The retro BBC BASIC Z80 engine remains a separate choice.

The optional **Connect Circuit** adapter uses the real electrical solver; **Connect CAD motors** advances the coordinated circuit/physics clock and retains the paused world after completion or Stop. An explicitly selected portable BASIC subset can be converted back to pseudocode with qualification and refusal checks. Ordinary BASIC programs are not required to round-trip through blocks.

See [BRICKWRIGHT.md](BRICKWRIGHT.md), [BOARD-SIMULATION.md](BOARD-SIMULATION.md), [PORTABILITY.md](PORTABILITY.md) and the [CAD robot example](examples/cad-robot/README.md). These are integrations of the runtime, not dependencies of the core compiler or CLI.

## Current capabilities and boundaries

- Native headless execution retains upstream host files, memory and native calls: use it for **trusted local programs**, not as a security sandbox.
- Restricted WASM runs in a bounded worker with fixed 64 MiB linear memory. It denies file/network access, native calls, raw memory interfaces, arbitrary host JavaScript and other excluded facilities. Worker isolation is not a claim that the interpreter is immune to internal faults.
- Full SDL web/native bundles have a different host contract from the restricted session. Native SDL needs system libraries and drivers; ARMv7 SDL requires NEON. Browser facilities remain subject to the upstream WASM host's documented limits.
- Source is UTF-8 text with representable Latin-1 contents; numbered and unnumbered statements must not be mixed. Source maps retain physical lines. Text takes precedence over binary in automatic file detection; explicit byte-array APIs can preserve tokenized semantics. The independent compiler rejects tokenized input. See [CLI.md](CLI.md) and [COMPILER.md](COMPILER.md).
- Logical pins, electrical networks, emulated MCU instructions and physical hardware are distinct environments. MCU evidence is simulation/qualification evidence, not a claim of physical-board testing. The portable library currently covers digital I/O and timing, not arbitrary peripherals.
- Source-level debugging and the deferred [ACK compatibility work](ACK-INTEGRATION.md) remain separate development tasks.

## How the pieces fit

| Component | Purpose |
| --- | --- |
| `src/source.mjs` | Source preparation and physical-line mapping |
| `src/native-session.mjs`, `native/` | Native host and process lifecycle |
| `src/wasm-session.mjs`, `src/wasm-worker.mjs`, `wasm/` | Restricted WASM host and worker lifecycle |
| `src/compiler/`, `src/compiler-targets.mjs` | Independent compiler, runtime and target toolchains |
| `src/bundle.mjs` | Application bundling |
| `src/simulation-host.mjs`, `src/simulation-protocol.mjs`, `src/board-targets.mjs` | Logical device and simulation contracts |
| [`pico/`](pico) | PicoBB library, source lock and qualification fixtures |
| `upstream.lock.json`, `scripts/`, `tests/` | Reproducible inputs, builds and compatibility checks |

## Documentation

Start with the [documentation index](docs/README.md) for a task-oriented map of the manuals.

| Topic | Guide |
| --- | --- |
| BASIC language and independent compilation | [COMPILER.md](COMPILER.md) |
| All compiler targets, C toolchains and executable formats | [COMPILATION-TARGETS.md](COMPILATION-TARGETS.md) |
| Commands, source/input handling, sessions | [CLI.md](CLI.md), [ARCHITECTURE.md](ARCHITECTURE.md) |
| Native and web applications | [SDL-BUNDLING.md](SDL-BUNDLING.md), [SDL-WEB.md](SDL-WEB.md), [BUNDLING.md](BUNDLING.md) |
| Shared graphics and architecture coverage | [GRAPHICS.md](GRAPHICS.md), [PLATFORM-SUPPORT.md](PLATFORM-SUPPORT.md) |
| Embedded targets and simulation | [COMPILING-BOARDS.md](COMPILING-BOARDS.md), [BOARD-TARGETS.md](BOARD-TARGETS.md), [SIMULATION.md](SIMULATION.md), [PicoBB guide](docs/picobb.md) |
| Host portability and CPU emulation | [PORTABILITY.md](PORTABILITY.md), [CPU-EMULATION.md](CPU-EMULATION.md) |
| Verification | [AUDITING.md](AUDITING.md), [VALIDATION.md](VALIDATION.md) |
| Consumer integration and repository coordination | [BRICKWRIGHT.md](BRICKWRIGHT.md), [.github/README.md](.github/README.md), [ACK-INTEGRATION.md](ACK-INTEGRATION.md) |

For the earlier extended session API examples and detailed command reference, see the [previous README snapshot](https://github.com/CrispStrobe/crispbasic/blob/3cf0ec84/README.md).

## Provenance and naming

CrispBASIC's original host adapters, compiler, compiler runtime, bundler, simulation interfaces and validation infrastructure are developed in this repository. The interpreter uses Richard Russell's BBCSDL, pinned at [`6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`](https://github.com/rtrussell/BBCSDL/tree/6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f). Its tokenizer and evaluator are upstream work. PicoBB has its own separately locked upstream lineage. CrispBASIC is the project name; BBC BASIC describes compatibility and provenance, and no endorsement is implied.

Original CrispBASIC code is distributed under [BSD-3-Clause](LICENSE). BBCSDL and PicoBB retain their upstream zlib notices; generated modified upstream files are marked. Other components retain their applicable licenses. Read [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) and the target-specific notices before redistributing artifacts.
