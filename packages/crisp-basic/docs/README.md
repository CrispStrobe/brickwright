# CrispBASIC documentation

CrispBASIC combines an embeddable BBCSDL-based interpreter, independent BASIC-to-C99/compact-C89 compilation, standalone application bundlers and portable physical-computing interfaces. The root-level manuals remain the authoritative specifications; this directory groups the reading paths and documents routes that did not previously have their own guide.

All standalone shell commands below and in the linked manuals are relative to the CrispBASIC checkout unless a guide explicitly calls for the Brickwright checkout or another dependency.

## Start here

| I want to… | Read |
| --- | --- |
| Run, package, compile or debug a BASIC program | [Workflow recipes](workflows.md) |
| Download SDLIDE or TouchIDE for macOS, Linux or Windows | [Desktop IDE downloads](../README.md#desktop-ide-downloads), [package and validation details](ide-build-status.md) |
| Use CrispLib from the WASM interpreter or compiled BASIC | [Provider guide](workflows.md#use-crisplib-providers), [provider reference](../COMPILER.md#optional-crisplib-crc-16-library) |
| Run a program or embed a native/worker session | [Getting started](../README.md#try-it), [CLI](../CLI.md), [native host](../native/README.md), [restricted WASM host](../wasm/README.md) |
| Render captured graphics or compare architecture support | [Shared SDL graphics](../GRAPHICS.md), [platform support matrix](../PLATFORM-SUPPORT.md) |
| Write programs that compile independently of BBCSDL | [Compiler language and API](../COMPILER.md) |
| Follow the Node-free compiler CLI, embedded library and native-core port | [Native compiler roadmap (NCOMP)](../NATIVE-COMPILER-ROADMAP.md) |
| Step through a compiled native program and inspect scalars or array elements | [Native source debug protocol](debug-protocol.md), [debugger architecture](../ARCHITECTURE.md#2-source-debugger) |
| Verify the source package before a release | [Package inventory and release gates](ci.md#verify-the-source-package-before-a-release) |
| Package a graphical BASIC application | [Linux/macOS/Windows SDL bundles](../SDL-BUNDLING.md), [offline HTML bundles](../SDL-WEB.md) |
| Prepare a compiled graphical app and follow desktop/mobile/web delivery | [App descriptor, checks and C emission](../COMPILED-APPS.md), [direct C provider and entry](compiled-app-host.md), [compiled application roadmap](../COMPILED-APP-ROADMAP.md), [active export tasks](../PLAN.md#compiled-graphical-application-export) |
| Build the graphical runtime, stage/run unchanged SDLIDE or investigate whole-IDE compilation | [IDE build and compilation status](ide-build-status.md), [pinned resource inventory](../ide/resources.lock.json) |
| Build a native desktop executable or assess release readiness | [C99 compilation](workflows.md#compile-to-c-and-native-code), [platform matrix](../PLATFORM-SUPPORT.md), [versioned delivery milestone](ack-em-roadmap.md#em44-and-desktop-delivery-milestone) |
| Package a console application | [Headless bundles](../BUNDLING.md) |
| Cross-build or execute on an emulated Linux CPU | [Host portability](../PORTABILITY.md), [CPU emulation](../CPU-EMULATION.md) |
| Compile real MCU firmware | [All compiler targets and SDK routes](../COMPILATION-TARGETS.md), [selected firmware execution gates](../COMPILING-BOARDS.md) |
| Run BASIC on the PicoBB interpreter on RP2040 | [PicoBB interpreter route](picobb.md) |
| Control simulated digital devices without the GUI | [Simulation contract](../SIMULATION.md), [named board targets](../BOARD-TARGETS.md) |
| Connect BASIC to an electrical circuit, canvas or robot | [Brickwright integration](../BRICKWRIGHT.md), [board solver adapter](../BOARD-SIMULATION.md), [CAD robot example](../examples/cad-robot/README.md) |
| Translate between portable BASIC and pseudocode | [Generator contract](../GENERATOR.md) |
| Compile and execute the compact EM44 profile | [EM44 build and run](../COMPILATION-TARGETS.md#compile-and-run-compact-em44), [ACK integration boundary](../ACK-INTEGRATION.md) |
| Extend EM output, shared 64-bit support or browser toolchains | [Detailed shared roadmap](ack-em-roadmap.md), [active work plan](../PLAN.md), [browser EM boundary](../COMPILED-WASM.md#planned-em-execution-path) |

## Architecture and compatibility

[Architecture](../ARCHITECTURE.md) explains the separate interpreter hosts, worker/process lifetime, simulation bridge, compiler and distribution paths. It also distinguishes implemented mechanisms from future milestones.

The compiler's supported language, numeric profiles and diagnostic behavior are specified in [COMPILER.md](../COMPILER.md). The interpreter routes have different host capabilities: restricted WASM is not full SDL, and interpreter bundling is not independent compilation. PicoBB has its own pinned interpreter revision and console/device restrictions.

## Testing and contributing

- [Open work plan](../PLAN.md) and [development history](../HISTORY.md) track outstanding tasks and the revisions that delivered earlier work.
- [Compatibility audit](../AUDITING.md): the complete tracked BASIC corpus and shared fixtures, the real interpreter oracles, and explicit compiler refusals.
- [Validation records](../VALIDATION.md): historical runs, exact source identities and observed results.
- [MCU execution evidence](../COMPILING-BOARDS.md): firmware vs reference output, cold boots, pins, timing and memory limitations.
- [Repository CI and release workflow](ci.md): baseline checks, opt-in qualification, immutable supplier adoption and release staging.
- [ACK integration boundary](../ACK-INTEGRATION.md): existing compact C89/EM44 routes, separate dialects and planned rich-runtime adoption.
- [ACK EM and shared toolchain roadmap](ack-em-roadmap.md): current pilot versus remaining SC01–SC08, EM01–EM06 and W64-1–W64-4 work, owners, prerequisites, completion evidence and negative controls; includes six-cell desktop delivery and selective platform follow-ons.
- [Third-party notices](../THIRD-PARTY-NOTICES.md): upstream and toolchain provenance.

For a new feature, first identify the route that owns it. Add a language fixture or source-mapped refusal test when semantics change; add host tests for capabilities and lifecycle changes; qualify the actual artifact for a new platform. Record source and toolchain identities, output and exit status, and explicit limitations. Do not equate source preparation, C generation, linking, logical simulation, CPU execution and physical hardware testing.

Keep the implementation here independent of the GUI. Brickwright can adopt an immutable supplier revision and qualify its own adapter, editor, circuit or physics behavior separately.
