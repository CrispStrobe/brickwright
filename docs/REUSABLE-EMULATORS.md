# Reusable emulator packages

Keep the existing suppliers as the source of truth. Start with versioned
packages and documented entry points in bw-board and bw-circuit-ui. Give a
module its own repository when it has an independent release cycle, a useful
consumer outside Brickwright, and a dependency graph that stands on its own.
Brickwright should consume the same released artifact as those consumers.
The Media Lab supplies versioned media manifests and source provenance.

## Candidates

| Order | What exists | First standalone deliverable |
| --- | --- | --- |
| 1 | W65C02 and documented-opcode NMOS 6502 cores | Bus callback API and a CLI that runs a redistributable ROM fixture. Next expose a functional 6502 bench and a KIM-1 monitor profile. |
| 2 | Instruction-stepped Z80 core, Z80 bench, CP/M and Spectrum machine support | Core API and CLI, then a CP/M serial profile and Spectrum screen/input profile. Keep the optional floooh/chips cycle backend separately declared. |
| 3 | Functional 8086/8088, experimental 286 and 386 AT machines, and the 386 worker session | Headless PC runner with media slots, keyboard, screen capture, terminal I/O and disk export. Add a standalone PC player over the same worker API. Report coverage per CPU and profile. |
| 4 | CARDIAC, MCS-48/8049 with Kosmos CP1, and TMS1600 with Busch Microtronic | Small standalone trainers. Provide program loading and stepping in the CLI and the corresponding card tray, keypad or display in an embeddable player. Keep optional firmware packages separate. |
| 5 | Circuit engines and device models in bw-board, with board authoring in bw-circuit-ui | CLI for circuit validation, simulation and signal capture, plus an embeddable editor. Start with shared VIA, ACIA, UART, video and timer devices. Keep circuit-owned clocks and buses in the wired API. |
| 6 | RV32 core and machine, UART, interrupts, timer and virtual block device | Deterministic execution API and serial CLI using a bare-metal fixture. Add a Linux serial/disk profile once its separate guest-image contract passes. |
| Later | AVR, 8051/STC, RP2040, ESP8266 and LabWired adapters | Publish a stable adapter contract over the existing suppliers. Record each supplied engine and firmware license. Take NES and Amiga through their own supplier qualification before advertising reusable targets. |

Keep a CPU-only package distinct from complete computers. Publishing a CPU
API does not require bundling its ROMs, device graphics, disks or operating
system. A functional machine owns its configured peripherals. A wired machine
takes memory, I/O and timing from the circuit and must detect disconnections.
Expose these as explicit capabilities, with independent tests for each mode.

## Public surfaces

- **API.** Begin with JS/TypeScript exports for reset, bounded stepping, state,
  memory and bus callbacks. Add versioned machine capabilities and media
  slots. Keep worker transport, frame production and input at the machine
  boundary. Expose a C or WASM ABI only for a qualified portable backend.
- **CLI.** Run an authored program or load a manifest with explicit limits.
  Offer scriptable input, standard output for guest output and an optional
  machine-readable result. Keep media acquisition explicit. Ship one fixture
  and a reproducible invocation with each package.
- **GUI.** Provide a small embeddable emulator or trainer. Use the same
  session API for Controller integration and the standalone demo. Reuse
  bw-circuit-ui for circuit-authoring surfaces. Keep Brickwright's project
  format and editor outside the emulator package.

## Standalone delivery

Publish the engine as an ESM package with explicit exports and TypeScript
declarations. Keep the CPU and functional machine modules independent of
host filesystem, console and worker APIs. A thin host supplies I/O and a
clock. The CLI, a browser page and Brickwright all use the same public
session contract and guest fixtures.

| Deliverable | Initial build path | Qualification |
| --- | --- | --- |
| JavaScript library and browser demo | Versioned ESM package and browser build with a Web Worker for machine sessions | Install in a clean Node project and a plain browser page. Keep optional firmware and disks in separately verified packs. |
| Desktop CLI | Bundle the Node CLI, then package the Node runtime and its worker assets. Evaluate Node single-executable applications for a one-file download. | Run without a system Node installation. Prove worker loading, media paths, file permissions, keyboard, deterministic stop and exit status after relocating the release. |
| Compact desktop CLI | Prototype a dependency-free 6502 or Z80 CLI using QuickJS and a small host adapter. Use `qjsc` and the target compiler to generate an executable for each target. | Measure binary size, startup and sustained execution against Node. Check terminal behavior and the same CPU/guest fixtures. Pin the QuickJS compiler and runtime together, as its bytecode is version-specific. |
| Desktop graphical player | Reuse the browser player under Tauri, including display, keyboard, optional audio and explicit media open/save | Package and sign per platform. Test a clean install and all relevant input/display features on each qualified system. |
| Native embedding | Evaluate a C ABI or WASM package for a qualified portable core when a consumer needs it | Version the ABI, verify bounds and timing, and compare the same guest and trace fixtures with the JavaScript engine. |

Targets start with macOS arm64, Linux x86-64, and Windows x86-64. Add macOS
x86-64, Linux arm64 and Windows arm64 where builds and clean-machine checks
are available. Keep Linux libc compatibility explicit. A download matrix
contains target-specific binaries from a shared source revision alongside
their checksums and notices. Release builds run on demand after the relevant
source checks, with target-system smoke tests before publishing.

QuickJS provides its own host interfaces. Replace Node-specific imports
through an adapter and bundle dynamic modules deliberately. The existing
386 worker uses a Node adapter today, so begin with the Node package
there. QuickJS is a size and portability experiment for small cores, with
throughput measured separately. Tauri hosts the graphical player on the
platform WebView and keeps the CLI independently installable.
[QuickJS documentation](https://www.bellard.org/quickjs/quickjs.html)
[Node single executable applications](https://nodejs.org/api/single-executable-applications.html)
[Tauri distribution](https://v2.tauri.app/distribute/)

### Runtime comparison

Use Node/V8 as the baseline for existing machine workers. Test Bun's
JavaScriptCore with the identical ESM core and guest. Its bundled executable
is also a CLI delivery candidate after worker and media loading are checked.
Bun's experimental ahead-of-time mode is a separate benchmark arm. Deno's
default V8 build is another packaging path. Its QuickJS target is
experimental.
[Node and V8](https://nodejs.org/learn/getting-started/the-v8-javascript-engine)
[Bun runtime](https://bun.com/docs/runtime)
[Bun compiler](https://bun.com/docs/compiler)
[Deno compile](https://docs.deno.com/runtime/reference/cli/compile/)

Measure cold startup and binary size separately from sustained guest
throughput, CPU time, memory and I/O responsiveness. Use matching program,
media and runtime configuration, and compare paused registers, memory and
visible output before interpreting timings. Audit the complete standalone
binary before publishing, including Bun's statically linked LGPL
JavaScriptCore and any source or relinking obligations that apply.
[Bun license and linked libraries](https://bun.com/docs/project/license)

### Porffor native experiment

Porffor is an MIT-licensed ahead-of-time JavaScript compiler that emits C
or builds a native executable. Evaluate the unchanged W65C02 core with a
synchronous RAM and ROM harness before trying Z80. Pin the compiler
revision, preserve the generated C and record executable size, startup,
CPU time and conformance against Node/V8. Verify instruction and bus
traces, interrupt delivery and fault behavior before broadening the
host surface. Include a clean build and run for every advertised target.
[Porffor repository](https://github.com/CanadaHonk/porffor)
[Compiler and compatibility documentation](https://porffor.dev/docs)

Porffor's current documentation lists macOS and Linux on x64 and arm64,
with the compiler under WSL on Windows. Establish native Windows output
with a real target build before promising a Windows release. Its partial
worker support and missing WebAssembly runtime leave the existing 386
worker and optional Wasm acceleration outside this pilot. A qualified pure
CPU build can still be useful as an independently installable CLI.
[Porffor platform and runtime limits](https://porffor.dev/docs)

## Licensing and release evidence

Retain the existing license and notices on each file and track contributions
and dependencies before deciding to add MPL 2.0. Use MPL for new first-party
files where we want reciprocal sharing of distributed changes. Existing MIT
releases remain available on those terms. If a new MPL file incorporates
permissive code, keep the original notices and follow Mozilla's combination
guidance. Third-party cores, ROMs, disks and OS images retain their own terms
and need independent redistribution decisions.
[Mozilla MPL FAQ](https://www.mozilla.org/en-US/MPL/2.0/FAQ/)
[Permissive code in MPL files](https://www.mozilla.org/en-US/MPL/2.0/permissive-code-into-mpl/)

MPL 2.0 permits combining covered code with separately licensed files,
including proprietary ones. Distributors of covered executable files must
make the corresponding covered source available and tell recipients how to
obtain it. Check the actual release contents, including bundled or minified
JavaScript and WASM, before publishing.
[Mozilla Public License 2.0, sections 3.1–3.3](https://www.mozilla.org/en-US/MPL/2.0/)

For a first release, require a clean external install, a public API version,
artifact checksums and dependency notices, the existing CPU conformance suite
for the admitted variants, and one real headless guest result. A GUI claim
adds a real screen/input run. A wired claim adds a test proving a missing
wire affects execution. Validate Brickwright against the exact released
artifact before updating its pin.
