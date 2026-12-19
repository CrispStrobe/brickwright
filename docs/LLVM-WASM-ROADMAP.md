# LLVM in WebAssembly: executable roadmap

## Related NES and base-68000 compiler profiles — 14 December 2026

The [NES/Amiga roadmap](NES-AMIGA-ROADMAP.md) adds NES-01/07 to the existing MOS supplier, AMIGA-06 as an independently qualified M68k profile, RETRO-02 for the existing Code source maps/debugger and RETRO-04 for immutable intake. Eater W65C02 0.1.0 is released and remains distinct; select Ricoh 2A03 SDK/startup/linker/runtime and actual iNES artifacts, not its ROM with a new label. ACK leads the original-68000 bare and HUNK route, while LLVM M68k is an optional C/C++ feasibility/qualification path. Native-vs-offline bytes, guest observations and relocated debug metadata gate each new target; no change to current package pins or existing release claims.

## Related strict permissive breadboard lane — 17 December 2026

The [retro breadboard roadmap](BREADBOARD-ROADMAP.md#retrocomputer-and-console-breadboards)
adds a distinct strict permissive profile (RB-LIC, RB-APP, RB-MACH).
Start each wired target with original system-specific assembly. Qualify
only permissive compiler/linker/runtime paths for this profile, including
the exact Z80, MOS/2A03 and M68k profile artifacts and any later SM83 tool.
Share LLVM-09/10, NES-01/07, AMIGA-06 and existing source-map work when
applicable. SM83 is a separate CPU/ABI profile from Z80, and existing
LLVM-MOS Eater support alone does not qualify 2A03. Do not change
existing compiler releases or their qualification scope.

## Current scope

Brickwright pins [CrispLLVM v0.4.0](https://github.com/CrispStrobe/CrispLLVM/releases/tag/v0.4.0)
with adapter 0.7.0. See the [compiler walkthroughs](COMPILER-WORKFLOWS.md#compile-c-in-the-browser-with-clang)
for the offline C, WASI C++20, and RV32 workflows, and the
[Code guide](CODE-IDE.md#c-with-crispllvm) for STM32 debugging.
The [separate LLVM-MOS 0.1.0 Eater package](COMPILER-WORKFLOWS.md#run-c-on-the-eater-w65c02) uses a dedicated
IndexedDB installation. [Its reference comparison](https://github.com/CrispStrobe/CrispLLVM/actions/runs/48935429115)
covers six native ROMs on each of three browser engines. The [Z80 reference](https://github.com/CrispStrobe/CrispLLVM/pull/17)
covers native Linux builds and CP/M command loading.

### Reproduce the production checks

- The [general editor run](https://github.com/CrispStrobe/crispwright/actions/runs/48938270641/job/150520445375)
  exercised the optional Clang profiles and the existing Arduino gallery.
- The [combined editor run](https://github.com/CrispStrobe/crispwright/actions/runs/48939993821/job/150525189088)
  installed both compilers from their published mirrors. Eater printed
  `M42`, `M48` after an edit and `M54` after reloading. The editor removed
  LLVM-MOS in Settings, then ran WASI, libc++ and STM32 with the original
  general installation. Repeat with `node scripts/verify-llvm-route.mjs --built`
  from a production checkout with Playwright and the GUI assets in place.
- The [offline Worker run](https://github.com/CrispStrobe/crispwright/actions/runs/48939993913)
  disabled the network and stopped its server before reloading. It verified
  both stacks, serial output, an IRQ handler breakpoint, a single step and
  the final halt. Run `node scripts/verify-llvm-mos-consumer.mjs eater/pack`
  with the [verified archive](https://github.com/CrispStrobe/CrispLLVM/blob/48205f55395781db45ad6d8fa37dd7f240ba590b/README.md#eater-w65c02-with-llvm-mos-010)
  extracted into `eater/`.

[Symbol navigation](CODE-IDE.md#clang-symbol-navigation-on-development-builds)
requires adapter 0.8.0 or later and a Worker advertising the requested
operations. The released v0.4.0 journey checks that those controls stay
hidden. Completion, signature help and syntax checks work with v0.4.0.

### Check navigation before changing the application pin

Use Node 24, `playwright-core` and Chromium. Set
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` if using a system browser. Both commands
serve a temporary test inventory on loopback. The production inventory stays
on v0.4.0.

1. Extract the `llvm-01-qualification` artifact from [CrispLLVM main run
   48941474097](https://github.com/CrispStrobe/CrispLLVM/actions/runs/48941474097).
   Run `node scripts/verify-llvm-navigation.mjs --candidate /path/to/crispllvm-wasm-minimal`.
   The verifier checks the original manifest and computes the expected v0.5.0
   digest by changing the version in memory. Chromium installs the original
   CI package. Its receipt says `main-build`.
2. After publication, run `node scripts/verify-llvm-navigation.mjs --published`
   or select `published_navigation` in the **CrispLLVM consumer** workflow.
   This requires identical release and Pages manifests with the reviewed
   v0.5.0 digest. Chromium then installs every file from Pages. Its receipt
   says `pages-and-release`. Missing assets fail this check.

The check opens a fresh tab, loads the Code modules, stops the local server
and disables networking. With the IndexedDB compiler, C hover must name
`calc.h` and the definition must select `scale` in `calc.c` after a Unicode
comment. An edit invalidates the old result and moves the selection. Two
bodies must suppress the jump. A C++20 call must select the integer overload.
The two-unit C build returns 42 with zero offline HTTP requests. This covers
the language service and compiler. The assembled editor journey remains a
separate check when updating the pin.

#### Published navigation replay

On December 13, Chromium 153 installed all 287 v0.5.0 package members from
GitHub Pages into IndexedDB. The checked release and Pages manifests had SHA-256
`fc261c0e8d072383a44f36f4546d7dc2ebad50509c8dcb08767c724a9d9d90ff`.
A fresh offline tab passed C hover and definition, declaration relocation,
ambiguity handling, and C++ overload selection. It compiled the two-unit
example to 42 with zero offline HTTP requests.

The GitHub runner reached the published browser installer and failed fetching
the empty WASI `bits/socket.h` member. The local browser received HTTP 200 and
zero bytes for that same manifest entry. [Hosted run](https://github.com/CrispStrobe/crispwright/actions/runs/49083618738)

The numbered tasks below describe acceptance criteria. Follow the
[supplier plan](https://github.com/CrispStrobe/CrispLLVM/blob/main/PLAN.md)
for individual backend and release status.

## Decision and document ownership

[`CrispStrobe/CrispLLVM`](https://github.com/CrispStrobe/CrispLLVM) owns
reproducible compiler builds, the Worker API, runtime packages and release
evidence. Its [plan](https://github.com/CrispStrobe/CrispLLVM/blob/main/PLAN.md)
tracks active supplier tasks and its [history](https://github.com/CrispStrobe/CrispLLVM/blob/main/HISTORY.md)
records completed work. This document defines the shared acceptance criteria.
Brickwright owns the application integration and its browser checks.

| Repository | Responsibility |
| --- | --- |
| **CrispLLVM** | Source/toolchain pins, small patches, native build tools, WASM-hosted Clang/LLD, generic worker interface, target packages, manifests, tests and releases. Keep compiler sources in a build cache, not vendored into this repository. |
| **Brickwright — existing** | Package installation, Code routes, diagnostics, project persistence and actual editor-to-runner journeys. Consume immutable supplier artifacts. |
| **CrispLib — existing** | Existing C89 API, bindings and known-answer vectors; qualify selected compiler/ABI combinations upstream. |
| **crispbasic / CrispLogo — existing** | Generated-C semantics, runtime requirements and source maps. Fix exporter assumptions in their owning repositories. |
| **bw-board — existing** | Machine loaders, CPU execution and debug hooks. Change it only for a demonstrated missing capability, then adopt its exact pin. |
| **sb3-creator / bw-circuit-ui — existing** | Their existing generated-source and UI ownership remains in place. Follow the [vendoring regime](VENDORING-REGIME.md). |
| **stc-compiler / existing hosted routes** | Optional later consumers of the same recipes. No service is required for the first offline browser route. |

ACK, Cowgol and the existing compact compilers remain available. Native 8086,
8080 and 8051 routes are outside the initial LLVM scope.

## Source dependencies and fork policy

| Source | Initial action | Create an owned fork only when |
| --- | --- | --- |
| [llvm/llvm-project](https://github.com/llvm/llvm-project) | The [general compiler lock](https://github.com/CrispStrobe/CrispLLVM/blob/v0.4.0/lock/inputs.json) pins LLVM 23.1.7 by commit and archive digest. | A tested compiler/host fix needs continuing source development or an upstream PR. Proposed name: `CrispStrobe/llvm-project`. |
| [BertalanD/browsercc](https://github.com/BertalanD/browsercc) | Use the public MIT build/wrapper code as a reference; attribute any reused files. | We choose to maintain that wrapper itself. A separate fork is unnecessary for our small adapter. |
| [llvm-mos/llvm-mos](https://github.com/llvm-mos/llvm-mos) and [llvm-mos-sdk](https://github.com/llvm-mos/llvm-mos-sdk) | The [MOS lock](https://github.com/CrispStrobe/CrispLLVM/blob/mos-v0.1.0/packs/mos/inputs.json) pins the compiler and SDK inputs for the Eater W65C02. | A WASM-host, backend or reusable SDK port requires maintained changes. Candidate names: `llvm-mos` and `llvm-mos-sdk`. |
| [llvm-z80/llvm-z80](https://github.com/llvm-z80/llvm-z80) | The [native reference](https://github.com/CrispStrobe/CrispLLVM/blob/48205f55395781db45ad6d8fa37dd7f240ba590b/packs/z80/README.md) pins 23.1.6-r1 for the Z80 ELF route. | A demonstrated codegen, runtime or WASM-host fix needs a maintained branch. Candidate name: `llvm-z80`. |
| [espressif/llvm-project](https://github.com/espressif/llvm-project) | Pin an Espressif release for the optional Xtensa pack at LLVM-11. | The selected chip requires maintained compiler/linker changes. Use an owned vendor branch, or `llvm-project-xtensa` if GitHub's fork-network relationships permit it. |

Each family has its own source pin and build. Combining upstream, MOS, Z80 and
Xtensa into a single compiler source tree is not a milestone. Before creating
multiple GitHub forks, inspect their network relationships; distinct names do
not by themselves make multiple forks in one account possible. A small ordered
patch series is sufficient until a sustained source-development need exists.

[live-codes/clang-wasm](https://github.com/live-codes/clang-wasm) is useful
packaging evidence, but its [lock file](https://github.com/live-codes/clang-wasm/blob/54562a144338663c9cf8019eb7e29b9e949a3010/toolchain.lock.json)
identifies mirrored Clang/LLD binaries with trust-on-first-use hashes and an
unpublished producer build. It is not our reproducible build foundation.
[binji/wasm-clang](https://github.com/binji/wasm-clang) is a historical reference;
its bundled [vasm license](https://github.com/binji/wasm-clang/blob/master/LICENSE.vasm)
has noncommercial restrictions. Do not import either repository wholesale.
Wasmer/WASIX and an additional WASI compiler-host adapter are later options.

## Compiler architecture

Use a **single-threaded Emscripten-hosted compiler in a dedicated Worker**.
Compile and link through explicit in-memory stages; a browser has no ordinary
POSIX compiler subprocess model. Package the Clang resource directory with the
matching compiler. Keep internal `-cc1` arguments behind a versioned adapter.
The public [browsercc recipe](https://github.com/BertalanD/browsercc/blob/f4fea7fbd8fb678d0feb32c4e3be5779fb4f3f5d/build.sh)
and [invocation wrapper](https://github.com/BertalanD/browsercc/blob/f4fea7fbd8fb678d0feb32c4e3be5779fb4f3f5d/index.ts)
are useful starting points; their versions and build environment still need
locking and qualification.

Keep these identities separate in manifests and UI:

| Identity | First choice | Qualification meaning |
| --- | --- | --- |
| Build host | Pinned native Linux toolchain/container | Builds matching native TableGen generators and the WASM compiler. Native reference tools are build/test dependencies. |
| Compiler host | Browser Worker; `wasm32-unknown-emscripten` | Where Clang/LLD themselves execute. No pthreads or SharedArrayBuffer requirement in the baseline. |
| Generated-program target | Freestanding `wasm32-unknown-unknown` | A small module with an exported function and explicitly declared imports, executed by a separate runner. The WASI console uses a separate runtime profile. |
| Machine target | Named CPU, ABI, runtime and image format | ARM/RISC-V/AVR machine code can be emitted by the same kind of WASM-hosted compiler. Each combination needs its own proof. |

Clang source support, LLVM code generation, linking, board execution, physical
flashing and source debugging are separate capabilities. A target manifest
records evidence for each; the presence of a backend never creates a selectable
board route automatically. Separate compiler packs can duplicate some LLVM code
initially. Measure before choosing a combined core pack or one pack per backend;
do not assume LLVM backends are browser-loadable plugins.

## Delivery order

**LLVM-00 → LLVM-01 → LLVM-02 → LLVM-03 → LLVM-04** covers the source
build, Worker, offline package and first Brickwright route. LLVM-05 extends
that chain to native output on RV32. The ARM, AVR, generated-C, MOS, Z80
and Xtensa profiles have independent checks. LLVM-12–14 cover runtime
support, language services and debugging.

Status of each task is tracked by its owner: CrispLLVM `PLAN.md` for supplier
work, this repository's plans for LLVM-04 and the Brickwright halves of later
tasks. Each needs a scoped branch/PR in its owning
repository. Claim implementation ownership under that repository's current
rules when work begins; this planning document claims no implementation lane.

### LLVM-00 — Create the supplier repository and lock its inputs

**P0 · CrispLLVM · no dependencies.** Create the repository with Apache-2.0 for
our own code and retained upstream notices. Add `README.md`, lean `PLAN.md`,
`HISTORY.md`, a source/toolchain lock, build scripts, `patches/`, `packages/`,
original fixtures and qualification reports. Pin source commits, source/archive
digests, host tools, Emsdk version and container digest; exclude downloaded LLVM
trees and generated binaries from Git. Release assets carry generated payloads.

**Done when:** an empty build environment resolves every declared input to an
immutable revision/digest, validates a machine-readable file/license allowlist,
and rejects an altered input. Compiler, compiler-host dependencies and libraries
linked into generated programs are inventoried separately. No `latest` tag,
unrecorded SDK bootstrap download or undeclared CDN fallback remains.

### LLVM-01 — Rebuild Clang and LLD; prove the smallest compile/link chain

**P0 · CrispLLVM · depends on LLVM-00.** Start with `WebAssembly` as the only
backend. Build the matching native `llvm-tblgen`, `clang-tblgen` and any other
required generators before cross-building Clang/LLD. Produce a native reference
toolchain from the same source revision. Prefer a current stable release that
passes the build; explicitly document a fallback to an older working release.

**Done when:** two C translation units and a project header compile in a browser
Worker, link to actual WASM bytes and return `42` in a separate runner. Changing
the header produces `48`. `-O0` and one optimized mode agree. Missing include,
syntax error and undefined symbol are distinguished, and a failed build cannot
run a previous artifact as its result. Repeat the source build in two clean
directories and compare payload hashes; resolve or document exact remaining
nondeterministic fields before calling the package bit-reproducible.

The first fixture is freestanding C. libc, C++ libraries, command-line tools
inside generated programs and a full WASI environment do not block this proof.

### LLVM-02 — Define the reusable worker API and lifecycle

**P0 · CrispLLVM · depends on LLVM-01.** Expose `compile`, `cancel`, `dispose` and
capability discovery. A request includes a unique job ID, source document IDs
and revisions, a bounded file set, exact compiler/runtime package identities,
target profile and declared options. Results return artifacts/digests, raw
logs, structured diagnostics and timings bound to that request. No compilation
request implicitly runs the generated program.

**Done when:** 100 sequential small jobs, alternating successful and failing
builds, leave no files, diagnostics or artifacts attributed to another job.
Stop terminates an occupied Worker and a fresh job succeeds; messages from the
old instance cannot reach the replacement. File count, total input/output,
memory and elapsed-time limits are enforced. Fatal compiler/linker errors
dispose of unusable state; use LLD's reuse contract rather than assuming every
failed invocation can run again. Record how WASM modules, virtual filesystems
and buffers are released between jobs and after disposal.

### LLVM-03 — Ship a measured, installable offline package

**P0 · CrispLLVM · depends on LLVM-02.** Publish a versioned archive and manifest
containing hashes/lengths for every file, source/build pins, host requirements,
target capabilities and notices. Qualify Chromium, Firefox and WebKit in the
supplier harness; native Safari and packaged mobile hosts require later named
receipts. Reuse an immutable compiled module only where measured and supported.

**Done when:** install once, disable the network, reload and repeat the two-file
fixture. A missing, truncated or changed member produces a recoverable package
error. Measure compressed transfer, installed bytes, compilation/instantiation
latency, cold/warm compile-and-link time and simultaneous linear-memory use.
Include browser/version, hardware, flags, fixture digest and sample count.
No browser family is marked supported from another engine's result.

Initial desktop **design budgets, not measured promises**: at most 40 MiB
compressed and 128 MiB installed for the minimal pack; at most 512 MiB of
simultaneously allocated compiler/linker linear memory; cached cold-start
compile/link p95 at most 10 seconds, warm p95 at most 2 seconds on the small
fixture; Stop settles within 1 second. Use at least 20 timing samples, separate
download time and engine caches, and report JS/engine overhead where measurable.
If the pack misses a budget, profile or split it and record a justified decision
before product admission. Larger C++ projects need a separate benchmark class.

### LLVM-04 — Integrate the first route into Brickwright

**P0 · Brickwright · depends on LLVM-03.** Extend the existing
[package inventory](../overlay/scratch-gui/src/lib/runtime-package-inventory.json)
and installation/cache machinery with a bounded generalization from its
SDCC-specific schema. Add LLVM to the existing
[language](../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js) and
[compiler](../overlay/scratch-gui/src/lib/bw-matrix/compiler-routes.js) registries.
Reuse the [Code IDE contract](CODE-IDE.md) and its Problems/source/session
adapters. The first run profile explicitly invokes the freestanding fixture's
declared export; qualify a console ABI separately in LLVM-12.

**Done when:** an assembled-app journey installs/selects the pack, edits C,
compiles and runs `42 → 48`, then shows a clickable error on the correct current
document. Stop/rerun, language/target changes and late responses preserve the
existing execution owner. `.sb3` save/reopen preserves exact source, profile and
package identity, with a clear missing-package state. Discovery and normal app
startup download no compiler bytes. Offline reinstall/cache inspection,
interrupted installation and cache eviction are recoverable; packages activate
only after complete verification. Existing optional packages still work.

Update [compiler workflows](COMPILER-WORKFLOWS.md) only after this route works.
The compiler can accept several files before the editor has IDE-07 project tabs;
do not claim a finished multi-file workspace from the supplier fixture alone.

### LLVM-05 — Prove native cross-compilation on the existing RV32 console

**P1 · CrispLLVM + Brickwright; bw-board only if needed · depends on LLVM-04.**
Add the RISC-V backend and one precise RV32 ISA/ABI profile matching the current
console runner. Package permitted startup, linker layout and required builtins;
do not infer ESP32-C3/C6 board support from this console result.

**Done when:** the browser compiler emits the expected machine/ABI ELF, links
multiple objects and produces the runner's required image. A simulator fixture
checks calls, signed arithmetic, an operation needing a runtime helper,
initialized data, zeroed BSS and observable console output. Native-reference and
browser-compiled results agree. Invalid ABI and image bounds are refused.
Record flash/image bytes, static RAM and measured stack use where available.

### LLVM-06 — Qualify one ARM board

**P1 · CrispLLVM + Brickwright · depends on LLVM-05's common image contract.**
Start with the existing STM32F103 Cortex-M3 route. Pin its CPU/Thumb/float ABI,
memory map, vector table, reset code and compiler builtins. Additional ARM
boards, including Pico, micro:bit and PyBadge, are separate follow-up profiles.

**Done when:** a cold-reset simulator journey initializes data/BSS correctly and
shows one timer-driven GPIO or UART result from browser-compiled C. Verify
interrupt entry/return if the fixture uses interrupts, multi-object relocations
and the exact exported BIN/HEX format. Physical flash/power-cycle testing is a
separate capability; an emulator result cannot mark it complete.

### LLVM-07 — Qualify AVR without assuming linker/runtime completeness

**P1 · CrispLLVM + Brickwright · depends on LLVM-05's common image contract.**
Start with integer freestanding C for ATmega328P/Uno. Exercise the selected
LLD revision against actual AVR relocations and runtime helpers before choosing
it. A required non-permitted production linker/runtime is a blocked gate, not
an implicit substitute. See the [upstream AVR linker](https://github.com/llvm/llvm-project/blob/main/lld/ELF/Arch/AVR.cpp).

**Done when:** separately compiled objects link, startup initializes stack,
data/BSS and vectors, and the emitted Intel HEX runs an observable UART/GPIO
fixture in the Uno simulator. Test flash/SRAM placement, program-memory access,
division helpers and size overflow. Classify failure as backend, linker,
runtime or board-adapter work and create a bounded follow-up if needed.

The current [CrispBASIC AVR route](CRISPBASIC-C99.md) requires binary64 AVR
GCC/libf7 features and rejects incompatible toolchains. Successful integer C
does not qualify LLVM as a drop-in backend for that generated-C profile.

### LLVM-08 — Admit CrispLib and generated-C consumers independently

**P1 · owning suppliers + Brickwright · depends on LLVM-04; native profiles also
depend on their target milestone.** Use three independently mergeable slices:

- **LLVM-08a, CrispLib:** compile the existing C89 bindings and selected common
  vectors with the WASM-output profile and the first native profile. Check
  integer widths, signedness and ABI assumptions against independent expected
  results. Retain the existing API and [circuit qualification](CRISPLIB-CIRCUIT-QUALIFICATION.md).
- **LLVM-08b, CrispBASIC:** feed actual exported C99 plus its matching runtime
  into the compiler. Compare arithmetic, arrays, strings, procedures, errors
  and relevant I/O with the current qualified execution route. Preserve
  authored/generated diagnostic locations; refuse unsupported numeric/runtime
  combinations explicitly.
- **LLVM-08c, CrispLogo:** repeat with actual `logoc` output and its runtime,
  covering procedures, supported scope/value behavior, arithmetic, errors and
  one output/turtle case where the selected host supports it. Compare with the
  existing interpreter or qualified compiler route.

Generated-C profiles also depend on the applicable LLVM-12 runtime slice unless
their real exported fixture is freestanding. A minimal libc/allocation/I/O or
host-import adapter may instead be packaged and qualified as an explicit
prerequisite within LLVM-08; promote that work before the consumer slice.

**Done per slice/profile:** supplier CI records source and runtime pins, real
compile/run results and intentional limitations; the downstream application
consumes that exact package and passes a changed-source plus failing-source
journey. A successful hand-written C stand-in cannot satisfy an exporter gate.
Pascal and Cowgol LLVM/C adapters require separate proposals; no new frontend
or LLVM IR generator is implicit here.

### LLVM-09 — Add the optional MOS pack

**P1 expansion · CrispLLVM + Brickwright · depends on LLVM-05.** The
[separate browser pack](https://github.com/CrispStrobe/CrispLLVM/releases/tag/mos-v0.1.0)
targets the existing Eater W65C02 simulator. The SDK libraries use the matching
native compiler to keep their bitcode and LTO archives compatible with the
browser compiler.

**Done when:** browser-compiled C links and cold-boots on that machine with
correct arithmetic, data initialization, calls and one observable output.
Qualify zero-page reservations, stack limits and the actual image layout.
The selected SDK file list and its licenses are recorded, and its mutable
bootstrap download is replaced by a pinned input. No proprietary ROM is added.

6502 and 65C02 are separate CPU profiles. BBC Micro/Electron runtimes need
their own platform work. Full 65816 native-mode/24-bit C remains research;
limited opcode/CPU support does not establish it
([upstream #32](https://github.com/llvm-mos/llvm-mos/issues/32),
[#320](https://github.com/llvm-mos/llvm-mos/issues/320)).

### LLVM-10 — Add the optional Z80 pack, then CP/M

**P1 expansion · CrispLLVM + Brickwright · depends on LLVM-05.** Use the
integrated LLVM-Z80 assembler, ELF linker, object conversion and permitted
builtins. Start with Z80 C and the existing bench's explicit memory/I/O map;
do not require SDCC or Z88DK tools in the shipped package.

**Done first:** browser-compiled multi-object C runs with correct calls, signed
division/multiplication helpers, stack and data initialization. **Next slice:**
produce a CP/M `.COM` with origin `0x100`, startup/termination and BDOS adaptation,
and run it through the real CP/M machine. The generic flat-image result does not
qualify CP/M, CPC or Spectrum. SM83/Game Boy is a later separate profile.

The [23.1.6-r1 release](https://github.com/llvm-z80/llvm-z80/releases/tag/llvmz80-23.1.6-r1)
removes several previously exposed CPU names, including eZ80; record the exact
selected release's capabilities. Its C++ support needs independent tests.
Defer the [CE-Programming eZ80 fork](https://github.com/CE-Programming/llvm-project)
unless a named ADL consumer requires it.

### LLVM-11 — Add one Xtensa chip through Espressif LLVM

**P2 · CrispLLVM + Brickwright · depends on LLVM-05.** Choose ESP32 first, pin
the vendor compiler/linker revision and qualify its specific ABI. Keep this
pack separate from upstream LLVM while its patch requirements differ.

**Done when:** a freestanding browser build links, loads and produces one
observable result in the current ESP32 simulator; calls, literal pools and
relocations pass reference checks. Audit every runtime input rather than
copying a native vendor distribution with undeclared GNU dependencies. ESP8266,
ESP32-S3, full ESP-IDF and Arduino compatibility each require their own scope.
Current vendor [LLD Xtensa support](https://github.com/espressif/llvm-project/blob/release/esp_22.x/lld/ELF/Arch/Xtensa.cpp)
is a candidate to test, not a reason to require an external linker in advance.

### LLVM-12 — Extend C/C++ and application runtimes

**P2 · CrispLLVM + consumer · depends on LLVM-04.** Separate freestanding C++,
WASI console C, and C++ standard-library profiles. Pin headers, libc,
compiler-rt, libc++ and any ABI support to a compatible tested combination;
declare exception, RTTI, threads, allocation and filesystem behavior per profile.

**Done per profile:** representative language/library programs, a multi-file
build and malformed-source/link failures pass against an independent reference;
the actual imported host functions and limits are enumerated and exercised.
The consumer runs the emitted program under the advertised runtime offline.
Measure the incremental sysroot and memory cost. Compiling a trivial C++
function does not establish a complete hosted C++ environment.

**Graphical application follow-on, 13 December 2026:**
[NA-08](NATIVE-APP-COMPILATION-ROADMAP.md#na-08--deliver-graphical-wasm-applications)
scopes a separate SDL/browser graphics profile: pinned compatible
Emscripten/sysroot/runtime inputs, actual imports and lifecycle, resources,
audio/input and a standalone exported Wasm application. Qualify its compiler
payload and memory cost, original emitted artifact and consumer execution;
the existing WASI console profile supplies no graphical-host claim.
[NA-05 through NA-07](NATIVE-APP-COMPILATION-ROADMAP.md#platform-completion-matrix)
initially use platform-native Clang/SDK build providers. Optional browser-hosted
desktop/mobile packs need separately admitted ISA backends, object/link formats,
SDK distribution, ABI/library closure and real package execution. They do not
block native app delivery through installed or CI build providers.

### LLVM-13 — Add C/C++ language intelligence separately

**P2 · CrispLLVM + Brickwright IDE-03 · depends on LLVM-04.**
The [Clang provider](../overlay/scratch-gui/src/lib/code-language-services/crispllvm-c.js)
uses the installed compiler through the [existing language-service API](CODE-IDE-ROADMAP.md#ide-03--completion-and-navigation).
After a general release includes symbol queries, repeat the editor checks
with that release pinned and installed offline.

**Done when:** the selected provider uses the actual target macros, include
paths and runtime headers; completion and definition navigation agree with a
real compile. Changed document/profile requests cannot apply stale results.
Keep its payload lazy and measure its memory separately from compilation.

### LLVM-14 — Bind debug information to real machine sessions

**P2 · CrispLLVM + bw-board + Brickwright IDE-05/06 · depends on a qualified
native target.** Emit supported DWARF/map data and adapt it to the existing
source/image and debug-session contracts. Start with one target at `-O0`.

**Done when:** an authored C loop stops on a bound breakpoint, steps and inspects
one scalar through the existing execution owner; source and artifact digests
match. An edited source or replaced run cannot retain stale bindings/handles.
Optimized-out values and unsupported operations remain explicit. Generated C
needs its supplier's source maps before BASIC/Logo source stepping is advertised.
LLVM output does not itself implement a debugger or require embedding LLDB.

## Shared release gate and expansion decisions

Every advertised profile records the full compiler-host, target CPU/ABI,
runtime and consumer versions; input/expected-output fixtures; produced artifact
hashes; license inventory; measured bytes/memory/timing; and the browser or
machine evidence that passed. Distinguish backend present, object generated,
image linked, simulator execution, hardware execution and debugger support.
Unexecuted stages remain unqualified. Two clean builds and package verification
guard releases; supplier CI covers changed compiler/target surfaces, while
Brickwright qualifies the exact adopted archive and its user journey.

Ship only reviewed permissive components under the project's existing policy.
LLVM uses Apache-2.0 with LLVM exceptions, but SDKs and sysroots have per-component
licenses. For example, the [MOS SDK license](https://github.com/llvm-mos/llvm-mos-sdk/blob/main/LICENSE)
also identifies cc65-derived and MIT portions; [wasi-libc](https://github.com/WebAssembly/wasi-libc/blob/main/LICENSE)
has multiple licenses. A restrictive file is omitted or replaced for the
selected package; a repository-level license is not clearance of all its assets.

After the first two compiler-host/target combinations work, reassess shared vs
separate packs using measured download and memory totals. Native desktop packs,
assembler/disassembler-only packs, x86-64, M68k and further LLVM backends are
candidate additions only for named consumer needs. DOS 8086, 8080 and 8051 keep
their existing compilers. 65816 native mode, eZ80 ADL, Rust, Flang and Pascal
frontend development require separately scoped projects.

## Evidence and corrections to the initial feasibility discussion

- **Versioned targets:** [LLVM 23.1.7's CMake target list](https://github.com/llvm/llvm-project/blob/6532c21545b74e8dbc62183785d397da73e2442e/llvm/CMakeLists.txt)
  has 20 default families and five experimental ones. The earlier 21-plus-five
  enumeration described development main; DirectX is experimental and PISA is
  absent at this release. Generate our capability list from the selected build.
- **Build recipe:** browsercc demonstrates Emscripten-hosted Clang/LLD, with
  [LLVM 20.1.2 in its public build script](https://github.com/BertalanD/browsercc/blob/f4fea7fbd8fb678d0feb32c4e3be5779fb4f3f5d/build.sh).
  Its [Dockerfile](https://github.com/BertalanD/browsercc/blob/f4fea7fbd8fb678d0feb32c4e3be5779fb4f3f5d/Dockerfile)
  uses a moving Emsdk version. Neither this reference nor the current release
  number establishes a qualified CrispLLVM build.
- **Size:** [LiveCodes' reported approximately 28.8 MB compressed / 85 MB expanded](https://github.com/live-codes/clang-wasm/blob/54562a144338663c9cf8019eb7e29b9e949a3010/README.md)
  describes its WASM-producing package. [CrispLLVM v0.4.0](https://github.com/CrispStrobe/CrispLLVM/blob/48205f55395781db45ad6d8fa37dd7f240ba590b/README.md#v040)
  has 286 members totaling 99.2 MiB installed and 28.3 MiB compressed at
  Brotli quality 9, excluding the manifest. Measure peak memory separately.
- **Build and embedding details:** use [LLVM's CMake cross-build controls](https://llvm.org/docs/CMake.html),
  [Clang's toolchain model](https://clang.llvm.org/docs/Toolchain.html) and the
  [LLD reuse contract](https://github.com/llvm/llvm-project/blob/main/lld/include/lld/Common/Driver.h).
  A successful native build is only the first reference, not browser acceptance.

## Repeat the application checks

Run `node scripts/generate-runtime-package-inventory.mjs --check` and
`node --test test/llvm-wasm-*.test.mjs` after installing root dependencies.
The [consumer workflow](../.github/workflows/llvm-consumer.yml) compares
the release with the Pages mirror and tests the installed Worker in Chromium.
The [production job](../.github/workflows/crispbasic.yml) also stages LabWired
and runs `node scripts/verify-llvm-route.mjs --built` on LLVM branches.
