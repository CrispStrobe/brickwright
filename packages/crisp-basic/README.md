# CrispBASIC

**Run BBC BASIC, compile independent applications, and build for native computers, browsers and small machines.**

CrispBASIC provides two independent language implementations: a hosted
interpreter using the real [BBCSDL](https://github.com/rtrussell/BBCSDL)
tokenizer and executor, and an original compiler with C99 and compact C89
generators. Write structured BBC BASIC, run it directly, package it with the
interpreter, or compile a supported language profile into native code.

The CLI, session APIs, application bundlers and digital-I/O interfaces work
independently. [Brickwright](https://github.com/CrispStrobe/brickwright), where
CrispBASIC originated, adds an editor, electrical simulation and CAD integration.
Compiler compatibility is checked against pinned BBCSDL implementations and
fixed expected results, including exact bytes, numeric behavior and errors.

## Choose a route

| Goal | Route | Current scope |
| --- | --- | --- |
| Run BASIC in a native console | Default CLI or native session API | BBCSDL in a Linux x86-64, ARM64 or ARMv7 hard-float process |
| Run BASIC in a bounded worker | `--backend wasm` or WASM session API | Restricted BBCSDL in browsers and Node; portable CLI on Linux, macOS and Windows |
| Distribute a graphical application | `bundle` | Source plus full SDL interpreter: Linux executables, macOS ARM64/x64 `.app` ZIPs, Windows x64/ARM64 executables, or a single offline HTML application |
| Distribute a console application | `bundle --profile headless` | Source plus a console interpreter, or a restricted single-file web page |
| Compile an independent program | `compile` / `compile --target NAME` | Generated C99 or compact C89 plus a selected external toolchain; [36 target routes](COMPILATION-TARGETS.md), including the EM44 pilot and EM22 |
| Embed the compiler or run compiled WASM | `compileSource` / `createCompiledWasmSession` | C generation for every target; execution of built WASI and Brickwright WASM applications in Node/browser workers |
| Use digital pins and simulated time | Simulation host or compiled firmware | 18 logical controller profiles; separately qualified MCU compiler/execution routes |
| Run an interpreter on RP2040 | [PicoBB](docs/picobb.md) | Pinned console firmware plus the portable BASIC library |
| Run the upstream BASIC IDE or check whether it compiles | [IDE build and compilation status](docs/ide-build-status.md) | Full SDL runtime route; original SDLIDE launch and Run checked on Linux x64; independent compilation still refuses both full IDE sources |

The compiler catalog covers modern hosts, AVR/RP2040 and SDK board families,
WASM, Linux cross targets, thirteen compact historical-machine routes and
the compact EM44 interpreter pilot.
Each target has its own language, memory, peripheral and toolchain contract.
Logical GPIO simulation, artifact builds, CPU execution and physical hardware
are separate qualification stages. See [platform support](PLATFORM-SUPPORT.md),
[portability](PORTABILITY.md) and the [compiler specification](COMPILER.md).

The commands below build from source. Versioned desktop SDKs, tools, runtime
packs and sample applications are the next
[delivery milestone](docs/ack-em-roadmap.md#em44-and-desktop-delivery-milestone).
CI artifacts and successful test runs do not establish that a durable release
is available; the [active plan](PLAN.md) records the current release and
qualification state.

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

Choose `compile` to generate C and a support runtime containing the program's
compiled control flow and functions.

```sh
mkdir -p .build
node bin/crispbasic.mjs compile examples/structured.bas -o .build/structured
.build/structured

node bin/crispbasic.mjs compile examples/structured.bas --emit-c -o .build/structured.c
gcc -std=c99 -O2 .build/structured.c -lm -o .build/structured
```

With the host toolchain, `native` produces real Linux ELF, macOS Mach-O or
Windows PE applications on x86-64 and ARM64. These are compiled programs,
separate from the SDL packages that embed a BASIC interpreter. `native`
selects the current host; it is not a cross-OS target. See the
[desktop matrix and toolchain contracts](PLATFORM-SUPPORT.md) before building
on another host. This existing C99 route does not depend on planned ACK
native 64-bit backends.

The C99 profile supports typed numbers and byte strings; arrays and structures;
recursive PROC/FN calls with dynamic `LOCAL`, persistent `PRIVATE` and `RETURN`
parameters; structured control flow and supported jumps; scoped errors;
DATA/input; formatting; maths; and VDU/graphics output. The
[language contract](COMPILER.md) specifies supported forms, numeric profiles
and positioned refusals. Native builds can opt in to byte-stream and binary
record file I/O with `--allow-file-io`, including `PRINT#`/`INPUT#`.

The compact `portable-integer` profile is a separate, smaller language:
checked signed32 arithmetic, static arrays, supported loops and static-target
jumps, literal byte strings and console output. It has no heap strings,
real arithmetic, PROC/FN or scoped error handlers. Its static-data and GOSUB
limits are explicit in the [target guide](COMPILATION-TARGETS.md).

Compiled VDU output can be displayed through the [shared SDL replay route](GRAPHICS.md):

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
[typed graphics ABI](docs/compiled-graphics-abi.md).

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
compiled native POSIX C99 programs with scalar inspection. Arrays/structures,
combined native graphics/debug sessions, Windows, WASM, interpreter and compact
debugging require separate work in the [shared roadmap](docs/ack-em-roadmap.md#sc06).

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

Compatibility means observable behavior across independently implemented
execution paths. Pinned BBCSDL provides the language reference; fixed expected
results and original counterexamples preserve independent anchors.

- The [repository audit](AUDITING.md) inventories every tracked BASIC program, including tokenized inputs, plus shared fixtures. It compares native and binary64 C output with their corresponding real interpreter references, records supported outcomes and explicit refusals, and checks compiler generation for Pico and Uno.
- Native/WASM interpreter parity, source/token boundaries and source-mapped errors have separate tests. The interpreter paths share an upstream core; the independent compiler provides a distinct implementation to compare.
- Full SDL packaging tests exercise the real graphical hosts, including Chromium. Headless VDU streams alone are not graphical execution evidence.
- Board qualification uses real toolchains and two cold boots of actual firmware per fixture in MCU adapters, comparing UART output, numeric behavior, error prefixes and GPIO transitions. See [COMPILING-BOARDS.md](COMPILING-BOARDS.md).
- Builds and receipts retain revisions, digests, tool identities and validation scope. Missing required artifacts fail the relevant qualification gate.

Semantic profile comparisons and artifact execution have different scopes.
For example, `test:compiler:wasm-parity` compares generated host C with the
WASM BBCSDL reference; it does not execute every generated WASM artifact.
Actual WASM, native, compact-CPU and MCU package executions have their own
gates. Supplier main, a qualified consumer pin and a release are also distinct.
The [active plan](PLAN.md#active-intake-and-next-work) records current repairs
and integration boundaries, including call ownership and standalone-WASM errors.
The trapping WASM application matrix includes the original rejected-value
programs, exercising unary operations, builtins and numeric stores through
both compiled targets and their production direct/worker hosts.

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

## Compact EM44 and further ACK work

Existing compact C89 routes use ACK for selected native targets. The `em44`
pilot exports readable EM and links that same module with ACK's C runtime
for execution in the full `em_int` interpreter. It keeps the checked signed32
compact language profile. Its compiler/compact qualification remains separate
from the earlier 34-target receipts and from downstream adoption.
The [EM44 build-and-run example](COMPILATION-TARGETS.md#compile-and-run-compact-em44)
uses the separately pinned ACK tools and the full EM interpreter.

Further EM and wide-model work has scoped owners, dependencies and acceptance tests in the
[shared roadmap](docs/ack-em-roadmap.md) and [PLAN.md](PLAN.md):

- **Desktop delivery (SC04/SC05/SC07):** publish durable, versioned packages
  for Linux, macOS and Windows on x86-64 and ARM64, with tool/runtime licences,
  hashes, fresh-install and relocation checks, and exact execution receipts.
  Each C99, SDL and hosted-EM route retains its own qualification status.
- **Compact EM (EM03):** complete EM44 artifact, corpus, provider and packaging
  qualification. Qualify EM22 separately with its smaller memory model.
- **Rich EM later (EM04):** share semantic lowering with the C backend and
  implement a direct emitter/runtime for BBC strings, arrays, scope, errors,
  exact integers and binary64. BBC source keeps its own language semantics.
- **Wide integers and targets (W64-1–W64-4):** adopt exact 64-bit arithmetic
  support, separately versioned word/pointer models and native 64-bit backends.
  Existing C99 tagged signed64 values do not establish ACK 64-bit support;
  the compact signed32 profile remains explicit. Extended floating precision
  requires its own profile and evidence.
- **Shared infrastructure (SC01–SC08, EM05–EM06):** capability metadata, host
  and debugger contracts, semantic vectors/benchmarks, provider identity,
  reproducible and relocated packages, dependency policy, exact-artifact
  receipts, complete browser toolchains and qualified native/foreign calls.

The full EM runner provides an intermediate-code reference for compiler
comparisons; BBCSDL remains the BBC BASIC language reference. ACK's smaller
EMVM is an integer-only runtime with a separate supported-operation contract.
Browser producer-chain integration, deterministic EM instruction budgets and
resumable source stepping remain planned work. After the desktop delivery
gates, Linux RISC-V64, FreeBSD and RP2350/Pico 2 are selective follow-ons with
their own ABI, SDK and execution requirements.

The [ACK integration plan](ACK-INTEGRATION.md) records current consumer pins
and dialect/source-preservation boundaries. The EM44 pilot does not deliver
the rich EM runtime, EM22, browser EM stages or a 64-bit machine model.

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
| Source debugging and planned shared work | [Debugger protocol](docs/debug-protocol.md), [ACK EM and shared roadmap](docs/ack-em-roadmap.md), [PLAN.md](PLAN.md) |

## Provenance and naming

CrispBASIC's original host adapters, compiler, compiler runtime, bundler, simulation interfaces and validation infrastructure are developed in this repository. The interpreter uses Richard Russell's BBCSDL, pinned at [`6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`](https://github.com/rtrussell/BBCSDL/tree/6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f). Its tokenizer and evaluator are upstream work. PicoBB has its own separately locked upstream lineage. CrispBASIC is the project name; BBC BASIC describes compatibility and provenance, and no endorsement is implied.

Original CrispBASIC code is distributed under [BSD-3-Clause](LICENSE). BBCSDL and PicoBB retain their upstream zlib notices; generated modified upstream files are marked. Other components retain their applicable licenses. Read [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) and the target-specific notices before redistributing artifacts.
