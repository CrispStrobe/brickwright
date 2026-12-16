# CrispBASIC work plan

## NES and Amiga native compilation — 14 December 2026

See [shared NES/Amiga roadmap](https://github.com/CrispStrobe/brickwright/blob/main/docs/NES-AMIGA-ROADMAP.md) for **NES-04, AMIGA-07, RETRO-01/02/04**. Use the independent compact C89 and rich C99 exporters, parser, interpreter oracle and existing compiler/platform contracts. The existing `bbct6502`, `eater6502`, KIM-1, `ataritos` and `amigacpm` routes establish reusable pieces; `amigacpm` is CP/M-68K, not AmigaOS. SDL CBAPP development ELF and `direct-c-v1` are already working host seams; preserve them, not a new BBC renderer or compiler.

- [ ] **RETRO-01 BASIC adapter (P0; CBAPP/NA-04 coordination).** Inventory direct-c-v1 callbacks/graphics operations, memory/host requirements and compact exporter limitations. Keep BBC VDU/graphics, input/sound/error semantics owned by CrispBASIC; share only low-level platform capabilities with Arcade/Scratch. Define bounded guest-facing provider and explicit unsupported operations, not SDL on guest or a forced rich C99/host ABI. Preserve current Linux SDL native and WASM replays, ordered readback/input/cancel behavior and existing debug protocol; independently qualify lifecycle/reclamation under CBAPP.
- [ ] **NES-04a — Compact compiled NES (P1; NES-01/03).** Extend existing target registry and compact C89 codegen/profile with LLVM-MOS NROM provider, signed32 arithmetic and static array/byte text/tile output; retain located refusals for unsupported numeric, string, procedural, input or graphics operations. Prove native and offline browser C emission/link from exact same source, actual .nes header, edited 42->48 guest result, independently checked tile/output/control example, stack/ZP/RAM/ROM/vblank budgets and malformed/oversize controls. No generic NES framebuffer or interpreter fallback.
- [ ] **NES-04b — Optional Compact resident interpreter (P2).** Measure the existing compact C89 interpreter separately on standard/expanded cartridge RAM. Admit only fitting editor/program/storage profiles; document each numeric/language and graphics limit. Do not gate compiled cartridge support.
- [ ] **AMIGA-07a — Compact base-68000 (P1; AMIGA-02/04/05).** Reuse legacy platform C89 startup/checked arithmetic, relocation/format validation and ABI lessons; use ACK or qualified M68k Clang as declared (current GNU reference optional). Add bare target first, then genuine HUNK only after AMIGA-03/compatible OS. Validate actual boot/artifact, dirty-RAM startup, 42->48 edits, numeric/array and graphics/input fixture, big-endian data and stack budgets, located refusal; never substitute Linux ELF or CP/M-68K. Preserve original 68000 mode, no unqualified 68881/68020.
- [ ] **AMIGA-07b — Rich C99 graphics (P1/P2; AMIGA-07a and proven richer compiler/runtime).** Measure binary64, setjmp/error, strings, arrays, stack and heap requirements and support only those verified. Adapt the existing graphics/VDU, keyboard, timing and SOUND provider to CrispLib OCS (or OS-friendly) services, not full SDL. Compare supported output, pixels/coordinate rules, audio and events against pinned interpreter/desktop oracle; separate expanded memory profile if needed.
- [ ] **RETRO-02/04 — Composed source maps, release and Brickwright intake.** Existing compact cross-target debug option refuses; extend actual generated-C mapping/relocated debug metadata using Code IDE source-stepper (not native debug protocol assumed portable). Test line/statement stops, calls and stale map, bound exact source/image/pin, stop/reset, refusal and budgets. Supplier native and offline browser builds and consumer run/exports separate; publish exact profile capability/notice inventory. Current compiler, CBAPP-00–11, NCOMP and ACK/EM gates remain independent.

For desktop SDK delivery, start with **native Linux ARM64 qualification of the staged SDK**. The [Linux installation replay](validation/linux-sdk-20261213/README.md) covers native x86-64 and AArch64 under QEMU.
For debugger work, start with **verification of the mixed debugger on Brickwright's deployed site and compiler service**. See [HISTORY.md](HISTORY.md) for completed work and its evidence.

## Native compiler host and library

The [native compiler roadmap](NATIVE-COMPILER-ROADMAP.md) defines NCOMP-00–11,
with dependencies, scoped work, conformance and artifact acceptance gates.
Start directly with a QuickJS(-NG) spike rather than Node SEA; the embedded
compiler is Node-free, not JavaScript-free. Keep the existing JS compiler
and CBAPP/NA export work moving independently.

- [ ] **Prove QuickJS compatibility and pin the engine (NCOMP-00).** Bundle the actual browser-safe compiler core, compare generated C and diagnostics with Node, measure latency/size/memory and document the chosen runtime.
- [ ] **Provide a versioned C ABI and restricted compiler library (NCOMP-01/02).** Define context, ownership, errors, limits, cancellation and trusted embedded source/bytecode; prove independent compilations and resource-failure recovery.
- [ ] **Ship a Node-free compiler CLI, then toolchain drivers (NCOMP-03/04).** Emit C first; port actual build routes separately and preserve source/target/diagnostic contracts, SDK checks and atomic output.
- [ ] **Qualify packages and embedded consumers (NCOMP-05/06).** Differential tests, six native desktop cells, offline relocation, mobile and browser worker/FFI paths, license and release receipts. C emission does not imply local native app linkage or execution.
- [ ] **Extract shared assets and incrementally port the compiler to C++ (NCOMP-07–10).** Keep the JS oracle, preserve C99/C89 and target semantics, and gate every parser, generator and advanced-feature slice.
- [ ] **Adopt the JS-free native core only after parity (NCOMP-11).** Qualify the same C ABI across platforms, use a pinned supplier in Brickwright and retain explicit rollback before retiring the redundant implementation.

## Compiled graphical application export

The [compiled application roadmap](COMPILED-APP-ROADMAP.md) scopes native
Linux, macOS, Windows, Android and iOS apps plus compiled web applications.
It connects the existing C99 compiler and IDE-specific in-process SDL work to
[Brickwright's Blocks/pseudocode export plan](https://github.com/CrispStrobe/brickwright/blob/main/docs/NATIVE-APP-COMPILATION-ROADMAP.md).
The newly accepted dependency policy includes LGPL; each shipped component
still retains its license and required distribution material. Interpreter
bundles and AOT applications keep distinct capability and package receipts.

- [x] **Implement the supplier app descriptor and source gate (CBAPP-00a).** [The app preparation API and CLI](COMPILED-APPS.md) validate the versioned descriptor, admit a bounded Linux x64/binary64 BASIC profile, report positioned capability refusals, verify resource hashes and emit C with input identities. Native graphical packaging remains unavailable.
- [ ] **Adopt and qualify the descriptor in Brickwright (CBAPP-00b).** Consume the supplier API and positive/negative fixtures at an immutable pin. Agree on the host provider and composed source maps; demonstrate unsupported source, profile and unavailable host/SDK as distinct results. This closes CBAPP-00 only after both repositories pass.
- [x] **Export a callable program and direct C host boundary (CBAPP-01a/02a).** [Direct C emission](docs/compiled-app-host.md) supplies a versioned callback header, exact byte/input/clock/request routing and one valid invocation per compiled unit. END, QUIT and unhandled errors return to the native provider. The separately linked native tests cover ordered requests, invalid hosts and reentry; a reusable SDL provider and instance cleanup remain open.
- [x] **Add cooperative compiled-app cancellation (CBAPP-02b.1).** A separate versioned control table and `crispbasic_app_run_controlled` entry preserve host ABI 1. Statement/loop and callback polls stop compute-only loops and return `-3` outside BASIC error recovery. Native tests exercise invalid/reentrant calls, error handlers and provider wake/join. The Linux [deadline/Ctrl-C example](docs/compiled-app-host.md#build-a-cancellable-console-example) produces a standalone executable; cancellation does not reclaim BASIC allocations or qualify renderer shutdown/restart.
- [x] **Link a compiled program to the extracted SDL renderer (CBAPP-01b.1).** The [Linux x64 development builder](docs/compiled-app-sdl.md) links generated BASIC, the pinned patched renderer and hash-checked bitmap fonts without the interpreter or dispatcher. Exact bytes, complete RGB frames, palette/readback, binary WIDTH and cursor behavior are compared with the pinned reference. SDL_QUIT cancels compute loops and pending readback before worker join and renderer destruction, with AddressSanitizer coverage. [Evidence](validation/compiled-app-sdl-20261213/README.md) is dummy/software; the executable uses system SDL dependencies and retains one-run/process-owned BASIC storage.
- [x] **Add SDL keyboard input and cancellable waits (CBAPP-01b.2a).** The direct host owns its bounded byte queue and held-key state, implements GET/INKEY and WAIT, and keeps the event loop responsive while the compiled worker waits. Pinned keyboard mappings, input bytes, timer boundaries, handled Escape and cancellation are covered by [headless qualification](validation/compiled-app-sdl-input-20261213/README.md). Physical keyboard/layout/IME behavior remains unqualified.
- [x] **Read and control the SDL pointer (CBAPP-01b.2b.1).** The [paint example](examples/compiler/compiled-app-mouse.bas) uses the [Linux SDL host](docs/compiled-app-sdl.md#mouse-coordinates-and-cursor-control) for MOUSE reads, system cursors and pointer movement. Reads share button state with INKEY and account for graphics origin, pan and zoom. The display thread owns cursor changes and shutdown. Physical desktop qualification remains open.
- [x] **Edit line input in the compiled SDL app (CBAPP-01b.2b.2).** The [form example](examples/compiler/compiled-app-line-input.bas) uses a bounded 255-byte editor for INPUT and INPUT LINE. A separate optional input table preserves host/control ABI 1 and reports catchable Escape; close wakes the active read and joins the worker. Pinned editor and interpreter comparisons cover prompts, edits, termination and field parsing. History, screen copy, clipboard commands and physical IME/device behavior remain outside this slice. [Evidence](validation/compiled-app-sdl-line-input-20261214/README.md)
- [x] **Own SOUND/ENVELOPE in the compiled SDL app (CBAPP-01b.2b.3a).** The [sound example](examples/compiler/compiled-app-sound.bas) uses bounded per-channel queues, pinned synthesis tables and an SDL device opened on demand. A full queue keeps the display responsive and can be cancelled; final audio-state destruction follows worker join and callback termination. Escape quiets sound before error-handler recovery. Invalid level-table arguments and unavailable devices fail explicitly. END closes without draining queued notes. [Headless evidence](validation/compiled-app-sdl-audio-20261214/README.md) records PCM and lifecycle qualification separately from physical device acceptance.
- [ ] **Promote the in-process prototype into a reusable C graphics host (CBAPP-01/02).** Reuse the proven IDE bridge and BBC renderer behavior, replace its interpreted control dispatcher on the AOT path, and define the generated program's entry, event loop and cleanup. First prove a window, drawing, input, sound and readback in one native app.
  Next qualify physical keyboard/mouse/audio devices and window behavior
  (CBAPP-01b.2b.3b), then reclaim process-owned BASIC
  and graphics scratch state before admitting reusable instances.
- [ ] **Package resources and compiled apps (CBAPP-03).** Record exact compiler/SDK/runtime inputs and license obligations, compose source maps and run after relocation without installed Node, Python, BASIC or build tools.
- [ ] **Qualify Linux, macOS and Windows packages separately (CBAPP-04/05/06).** Cover x64 and ARM64 with actual native execution, platform dependencies, window/input/audio behavior and downloaded artifacts. Signing and store/installer delivery have their own acceptance.
- [ ] **Deliver Android and iOS hosts (CBAPP-07/08).** Build AOT native code through the NDK or Xcode and exercise graphics, touch/IME, sound, storage and suspend/resume on physical devices. Keep simulator/emulator and signed distribution results separate.
- [ ] **Export compiled graphical web apps (CBAPP-09).** Package Wasm, its SDL/browser host and assets independently of the editor and compiler service; qualify required headers/workers, offline use, input/audio and storage on named browsers.
- [ ] **Close language and consumer evidence (CBAPP-10/11).** Preserve BASIC and pseudocode semantics, source diagnostics and explicit unsupported features; adopt an immutable supplier in Brickwright and run the actual exported Blocks/pseudocode and BASIC projects on every advertised platform.

## Inline assembly

- [x] **Qualify the [compiled 6502 guest](examples/assembler/README.md).** A WASI SDK build passed all 253 input pairs. Compare each return against the [source interpreter](examples/assembler/INTERPRETER.md), including memory and CPU traces, with `npm run test:assembler:wasm`.
- [x] **Debug editable source offline.** Rebuild and exercise the [single-file lab](examples/assembler/README.md#offline-6502-lab) with `npm run test:assembler:browser`. Test [structured CALL](examples/assembler/CALL.md) and existing [machine listings](examples/assembler/EXISTING.md) on their own routes.
- [x] **Exercise the NMOS profile in Brickwright's Code tab.** [PR #2651](https://github.com/CrispStrobe/brickwright/pull/2651) at the earlier supplier revision `bbf3ca0f` passed the debugger and offline project checks. Hosted integration and deployment are separate.
- [x] **Run W65C02 source offline.** Select the processor in the lab, trace [Bit flag](examples/assembler/w65c02/flag.bas) and change the taken branch. The [assembler roadmap](docs/assembler-roadmap.md) records the 212-form check and guest limits.
- [x] **Compile W65C02 for both WASM targets.** The [versioned guest imports](examples/assembler/README.md#compiled-guest-abi) preserve the NMOS ABI. Run `npm run test:assembler:wasm` and the browser suite with a WASI or Emscripten compiler.
- [x] **Verify both 6502 Code profiles in Brickwright.** [PR #2651](https://github.com/CrispStrobe/brickwright/pull/2651) at `4485277e` passed all 28 offline lesson runs and restored both edited projects. The integration hold still applies.
- [x] **Assemble and debug [portable Z80 source](examples/assembler/Z80.md).** Compare all 696 encodings on the console runner, CP/M, CPC and portable guest. Verify both HL banks and structured CALL.
- [x] **Adopt portable Z80 in Brickwright.** [PR #2652](https://github.com/CrispStrobe/brickwright/pull/2652) ran the edited project offline and retained the machine route.
- [x] **Compile portable Z80.** Exercise [ABI 3](examples/assembler/Z80.md#compile-and-debug-the-same-listing), including all seven opcode pages and a debugger stop at EXX.
- [x] **Pass reals and arrays by reference.** Check both five-byte layouts, BBCZ80 whole arrays and aliased elements. See [CALL](examples/assembler/CALL.md).
- [x] **Provide portable BBC MOS services.** Replay [nine Model B programs](qualification/assembler-mos/README.md) on each 6502 CPU in source and compiled WASM.
- [x] **Connect an Electron machine display.** ASM-11b covers video, held keys, sound registers and interrupts on the source and compiled guests.
- [x] **Play and debug the [live teaching edition](examples/assembler/ELECTRON-WORKSHOPS.md).** ASM-11c covers 38 English and German lessons, a patched PIANO call, audio, rewind and live input inside BASIC and machine code.
- [ ] **Extend [the timing comparison](qualification/assembler-electron/README.md).** Capture display-end and interrupt latency independently and check additional instruction families across row boundaries.
- [x] **Integrate [expanded Starter](examples/assembler/ELECTRON-EXPANDED.md).** ASM-11e adds 38 editable workshops from `527d59be` beside the 38 teaching listings. Qualify scripted and live interactions in both languages.
- [x] **Reopen a [live source pause](examples/assembler/ELECTRON.md#save-and-restore-a-live-pause).** Save an input history, reproduce a nested wait or a paused USR and retain the debugger's edit boundary.
- [x] **Suspend [compiled Electron programs](examples/assembler/ELECTRON-COMPILED.md).** WASI and Brickwright workers accept live keyboard, time, 6502 execution slices, watches, steps and in-memory edits.
- [x] **Emit [ACK objects and Eater firmware](examples/assembler/STATIC-6502.md).** ASM-09b covers NMOS 6502 and W65C02 static units, relocation and a serial result in an independent machine simulator.
- [x] **Replay a [compiled Electron pause](examples/assembler/ELECTRON-COMPILED.md#resume-a-compiled-session).** Both targets can rewind within a long Continue, recompile from a saved listing, restore an edited CALL and resume with new input.
- [x] **Select an Electron backend in Code.** [Brickwright #2666](https://github.com/CrispStrobe/brickwright/pull/2666) shares CPU controls, keyboard, video and sound across source and both compiled targets. The compiled choices require isolation and a configured build service.
- [x] **Connect the expanded Starter menu in Brickwright.** Carry the clock, guided tours, visit mask and separate DODGEMS scores across language and backend changes.
- [x] **Provide a local Starter data port.** Source and compiled Electron workers accept bounded, replay-checked data independently of the compiler and keyboard. Brickwright uses it for scores, both drawing pages, saved patterns, typing statistics and additional activity records.
- [x] **Qualify [Starter records](examples/assembler/ELECTRON-EXPANDED.md#continuing-in-brickwright) locally.** Brickwright tested both compiled workers, independent file exchange, deletion and a collection of all 19 activities reopened from a project.
- [x] **Inspect [compiled BASIC in Code](examples/assembler/ELECTRON-COMPILED.md#step-from-basic-into-usr).** Both targets stop on physical lines, step through BASIC and 6502, inspect scalars and array cells, rewind and resume across USR.
- [x] **Compare [MARSLANDER final approach](examples/assembler/ELECTRON-EXPANDED.md#marslander-final-approach).** Replay the same descent in BASIC and editable 6502, change gravity during a CALL, restore the suspended worker and compare the first differing tick. Keep full free flight independent.
- [x] **Compare [DODGEMS drivers](examples/assembler/DRIVER.md).** The street replay covers turns, collisions, the first divergent step and separate guest instruction counts.
- [x] **Compare [BIORHYTHMS plots](examples/assembler/WAVE.md).** The fixed-point plot records pixel error and guest instruction counts per point for three full periods.
- [x] **Restore compiled checkpoints offline in the same browser.** [Brickwright #2673](https://github.com/CrispStrobe/brickwright/pull/2673) validates saved artifacts against the compiler revision, target, source and debug mode. [The integration job](https://github.com/CrispStrobe/brickwright/actions/runs/48795150838/job/150023699628) reopened edited projects for both compiled targets with both servers stopped.
- [ ] **Repeat on the deployed editor.** Verify the matching compiler endpoint, isolated worker, build cancellation and saved project with a mixed breakpoint.

## Compact EM and compiler compatibility

- [ ] **Run the micro:bit V2 fixtures on hardware.** Flash the numeric-output and `RETURN` images in the [board record](validation/board-integration-20261205/README.md). Record the board, image hashes and serial output against the expected output.

## Desktop packages and release

- [x] **Publish the desktop IDE previews on all six hosts.** [Dev.11](https://github.com/CrispStrobe/crispbasic/releases/tag/v0.1.0-dev.11) includes both compiled editors for macOS, Linux and Windows on x64 and ARM64, plus the WASM interpreter and CrispLib archive. The published asset digests were verified.
- [x] **Build and relocate the Linux x64 and ARM64 SDK candidates (P19).** Both archives passed reproducible staging, integrity controls and offline installation. The ARM64 replay used an emulated Ubuntu userspace. [Installation receipts](validation/linux-sdk-20261213/README.md)
- [x] **Include both Linux SDKs in the release pipeline.** The Linux IDE jobs also stage the SDKs and run the offline installer. The collector checks their target, version, commit, receipt and archive digest before writing the release assets. [Release procedure](docs/ci.md#cutting-a-release)
- [ ] **Qualify the Linux ARM64 SDK on native hardware and verify the release download (P19).** Run the one-target native qualification, then repeat from the published archive on a clean ARM64 desktop. Extend the installed-toolchain checks to the remaining desktop hosts. [Six-host acceptance](docs/ack-em-roadmap.md#six-desktop-cells-and-two-delivery-tracks)
- [x] **Qualify the relocated EM22 provider on Linux x86-64.** The installed SDK compiled and ran the compact fixture offline, and the relocated provider passed the live corpus and package failure controls. [EM22 receipts](validation/em22-package-20261213/README.md)
- [ ] **Ship the compact EM tools per host.** Qualify both models on the remaining desktop hosts with their packaged assembler, linker, libraries and runner. Check missing helpers, corrupt assets and wrong architectures. Document each dependency’s production, optional or reference role. [Dependency policy](docs/ack-em-roadmap.md#sc05)
- [ ] **Stage the release candidate (P11/P12).** Set the selected version (target `0.2.0`) and changelog. For 0.2.0, run `npm run verify:release -- --version 0.2.0 --require-changelog --require-clean-git`. Repeat the [native byte and record exchange](validation/host-file-io-contract-20261201/README.md#release-replay--13-december-2026) on the candidate. Run the release dry run and verify staged assets, hashes and notices. [Release procedure](docs/ci.md#cutting-a-release)
- [ ] **Qualify macOS distribution.** Sign with Developer ID, notarize and staple the release app. Download and relocate the archive, verify its signature and launch it on the declared macOS/CPU combinations. [Signing procedure](docs/ide-build-status.md#macos-signing-and-distribution)
- [ ] **Publish and test the download (SC07).** After the required hosted checks pass on the candidate, tag that commit. Verify the published checksums and repeat the clean-install test using downloaded assets. Record the exact packages and host results in [platform support](PLATFORM-SUPPORT.md).

## IDE workflows and hosts

- [x] **Exercise both installed compiled editors headlessly on Linux ARM64 (P20-C7).** The [dev.11 replay](docs/ide-build-status.md#010-dev11-linux-arm64-candidate) verified open, edit, exact save, reopen, second edit, child output and exit after archive relocation.
- [x] **Build and verify the in-process preview on a native Linux ARM64 runner.** The [ARM64 replay](docs/ide-build-status.md#linux-arm64-in-process-ide-preview) verified SDLIDE failed-Run recovery and debugger stepping, plus TouchIDE save and CHAIN in the relocated archive.
- [ ] **Repeat the installed-editor workflow on a Linux ARM64 desktop.** Exercise the downloaded compiled editors with window-system input, then run the interpreter-backed SDLIDE package separately. Record saved bytes, child output, process cleanup and real window timings.
- [ ] **Test editor recovery and resources.** Start with a failed child launch. Verify the diagnostic, return to the editor and save a second edit. Use separate fixtures for chooser paths, help/add-ins and physical touch input. Record the resources, font provider and any editor adjustments. [Packaged macOS verifier](validation/ide-e2e-20261204/README.md#finder-previews-on-macos)
- [x] **Qualify missing IDE symbols on WASM (P20-C3).** The pinned SDL web reference and both compiled WASM targets agree on missing lookups, error 51 and argument evaluation order. The unchanged TouchIDE audit now advances past `SDL_PushEvent` to the display origin variables on line 37. [WASM lookup evidence](validation/ide-sys-20261204/README.md#absent-ide-symbols-on-wasm)
- [x] **Qualify timer progress and polling in a bounded fixture (P20-C6/C7).** Native and both compiled browser targets complete three iterations with two renderer reads per tick. The browser check measures BBCSDL nesting under load and requires a compiled depth of one. The direct and worker WASM tests also enqueue further ticks during each handler and verify that the main program advances. [Polling measurements](validation/ide-events-20261204/README.md#timer-progress-and-polling)
- [ ] **Repeat SDLIDE Run and timing on a physical Linux ARM64 desktop.** The [mailbox comparison](docs/ide-build-status.md#linux-arm64-mailbox-comparison) recorded matching compiled menu pixels in Xvfb, with 91–105 ms candidate samples and a 126 ms dev.11 sample. The [Linux x64 trace](docs/ide-build-status.md#linux-x64-run-input-and-request-trace) verified both Run inputs and exposed a slow path before child launch. Check repeated Run and exit with real desktop input, and compare the candidate's rendering and launch timings with the interpreter.
- [x] **Support TouchIDE's display origin on both WASM targets.** Read and write `@ox%` and `@oy%` through revision 7 and check their effect on mouse coordinates against the SDL web interpreter. [Display origin contract](docs/compiled-graphics-abi.md#sdl-web-display-origin-revision-7-operations-5556)
- [x] **Support TouchIDE's audio device lifecycle on both WASM targets.** Read `@hwo%`, close its device on the GUI thread and clear the slot so sound can reopen it. [Audio device contract](docs/compiled-graphics-abi.md#sdl-web-audio-device-revision-8-operations-5759)
- [x] **Support TouchIDE's pan and zoom on both WASM targets.** Read and write `@panx%`, `@pany%` and `@zoom%` through revision 9. Compare the transformed mouse coordinates and canvas pixels against the SDL web interpreter. [Pan and zoom contract](docs/compiled-graphics-abi.md#sdl-web-pan-and-zoom-revision-9-operations-6061)
- [x] **Support TouchIDE’s fullscreen statements and selected VDU fields on both WASM targets.** Query the renderer’s flags, request fullscreen through the browser and read, write and localize the listed VDU fields. [Browser contract](docs/compiled-graphics-abi.md#sdl-web-window-controls-and-vdu-fields-revision-10-operations-6265)
- [x] **Support TouchIDE’s directory sort and `EVAL` lookups on both WASM targets.** Use the locked sortlib’s WASM entries and verify the resulting directory order and browser host directory lookups. [Sort and lookup evidence](validation/ide-rest-20261204/README.md#wasm-directory-sort-and-eval)
- [x] **Support the IDEs’ browser memory operations.** Both WASM targets handle the static-word reset, `@dir$` descriptor and `PAGE/HIMEM` settings. [WASM memory evidence](validation/ide-memory-20261204/README.md#wasm-memory-profile)
- [x] **Support browser CHAIN on both WASM targets.** Load a tokenized program from the SDL filesystem, preserve the static integers, directory and HIMEM, and let the compiled caller trap a failed load. [Browser CHAIN validation](validation/ide-chain-20261204/README.md#browser-handoff)
- [x] **Support SDLIDE’s browser startup calls.** Set the SDL window title, read the 64-bit performance counter and set the render-scale quality hint on both WASM targets. [Startup call contract](docs/compiled-graphics-abi.md#sdlide-web-startup-calls-revision-12-operations-6769)
- [x] **Support the browser IDE tokeniser’s accumulator read.** Both WASM targets expose logical accumulator pointers and read back the bytes from the guarded `EVAL` statement. [WASM tokeniser evidence](validation/ide-memory-20261204/README.md#wasm-eval-accumulator)
- [x] **Support SDLIDE’s browser palette and VDU status reads.** Both WASM targets can save and restore palette entries and read the selected VDU bytes. [Palette and VDU status contract](docs/compiled-graphics-abi.md#sdl-web-palette-and-vdu-status-revision-13-operations-7072)
- [x] **Preserve the browser tokeniser’s accumulator across timer calls.** Both WASM targets handle `LOCAL $$Accs%%` and restore the guarded `EVAL` snapshot when the timer procedure returns. [Accumulator scope evidence](validation/ide-memory-20261204/README.md#wasm-local-accumulator)
- [x] **Match SDLIDE’s mouse-capture and clipboard status calls in the browser.** Both WASM targets preserve the pinned SDL backend’s results and the GUI-thread return convention. [Mouse-capture and clipboard contract](docs/compiled-graphics-abi.md#sdl-web-mouse-capture-and-clipboard-status)
- [x] **Support SDLIDE’s window identity check in the browser.** Both WASM targets can compare a numeric expression with `@hwnd%` and receive a BASIC Boolean. [Window identity contract](docs/compiled-graphics-abi.md#sdl-web-window-identity-comparison)
- [x] **Support the string-array moves in both unchanged editors.** Both WASM targets support insertion and deletion using the editors’ two-word descriptor copies and clears. [String-array descriptor evidence](validation/ide-memory-20261204/README.md#wasm-string-array-descriptors)
- [x] **Preserve TouchIDE's binary save template.** Both WASM targets read the original records after `DEF PROCinit` and write the exact bytes for a new `.bbc` file. [Binary save evidence](validation/ide-rest-20261204/README.md#wasm-binary-save-template)
- [x] **Support TouchIDE’s private browser clipboard.** Compiled WASM can allocate, copy, read and release its NUL-terminated clipboard buffers and reproduce the pinned SDL clipboard wrappers.
- [x] **Read and renumber tokenized lines through WASM string views.** Both targets support byte and word reads and in-bounds byte writes through `PTR(string$)`, including strings stored in arrays.
- [x] **Recognize SDLIDE’s direct window flag query and desktop print request.** Window flags use the existing SDL mailbox. The desktop printer command reports BASIC error 255 in the browser.
- [x] **Compile SDLIDE’s Undo records and popup initializers.** Both targets handle bounded `$^byteArray&(index)` reads and `INPUT#` destinations, and parameterized `FN` calls at the start of an array initializer inside a routine.
- [x] **Emit C for unchanged TouchIDE on both WASM targets.** The trailing Android-only function raises BASIC error 51 if called in a browser.
- [x] **Render TouchIDE’s browser file list.** Both WASM targets spool the `*DIR` listing and read it back with the editor’s `WIDTH` and `COUNT` behavior. The unchanged editor displays its file menu and runs a seeded program in headless Chromium.
- [x] **Give SDLIDE’s launcher a browser child-session provider.** A compiled launcher fixture runs a tokenized workspace program in a separate SDL browser session and then accepts more input in the editor session.
- [x] **Save and restore SDLIDE’s toolbar VDU state in the browser.** The renderer handles the graphics colour word and previous cursor coordinates. Each `LOCAL` saves and clears the field in one request. The transport uses shared-memory wakeups where available.
- [x] **Compile SDLIDE Compare's allocation calls.** Both WASM targets support `SYS FNmalloc, DIM(edit{}) TO new%%` and indirect `SDL_free` against their program-owned heap. [WASM allocation evidence](validation/ide-memory-20261204/README.md#wasm-sdl-allocation)
- [x] **Walk SDLIDE Compare's allocated edit list on both WASM targets.** Numeric structure views support aliases, null links, and `PTR(s{})` rebinding through `RETURN` parameters. [WASM structure view evidence](validation/ide-memory-20261204/README.md#wasm-numeric-structure-views)
- [x] **Support synthetic keyboard input from SDLIDE on both WASM targets.** Use the SDL keyboard queue for `PROCputkey`, including byte order, wraparound and the full-queue boundary. [Keyboard queue contract](docs/compiled-graphics-abi.md#synthetic-keyboard-input-revision-18-operations-7879)
- [x] **Save SDLIDE's character dimensions across a BASIC scope on both WASM targets.** The renderer clears the localized dimensions, restores them on return and discards the saved values on error unwind. [Character metric scopes](docs/compiled-graphics-abi.md#character-metric-scopes-revision-19-operation-81)
- [x] **Save and restore the SDLIDE message box's VDU state and font on both WASM targets.** The renderer keeps live fonts and clipping references behind VDU snapshot tickets. [VDU snapshot contract](docs/compiled-graphics-abi.md#vdu-snapshots-revision-20-operation-82)
- [x] **Save and restore the message box palette and clipping rectangle on both WASM targets.** The renderer transfers the first 16 palette entries and the active rectangle through [bounded VDU region operations](docs/compiled-graphics-abi.md#vdu-regions-revision-21-operations-8385).
- [x] **Allocate and alias SDLIDE's packed dialog records on both WASM targets.** BASIC-owned blocks hold numeric and managed string fields and survive the creating routine. A short view and the full record share field updates.
- [x] **Dispatch stored dialog callbacks on both WASM targets.** The compiler accepts named routine handles and definition values passed through `RETURN` parameters. Indirect calls bind arguments through the compiled routine table.
- [x] **Read the graphics origin in browser dialog mouse handlers.** The revision 22 mailbox exposes the two signed origin coordinates as read-only VDU fields.
- [x] **Share list-box arrays on both compiled WASM targets.** Named arrays can be rebound through `PTR(a())` or a scalar `RETURN` argument. The compiler checks the element type and keeps an array live while a BASIC binding owns it.
- [x] **Prepare complex-script drawing on both WASM targets.** Compose SDL blend modes, read and update cursor coordinates through checked VDU handles, and measure UTF-8 text with the active TrueType font through the revision 23 mailbox.
- [x] **Build SDLIDE's script textures in the browser renderer.** Revision 24 supports glyph surfaces, texture conversion, rectangle copies and cleanup. Both WASM targets emit C from unchanged SDLIDE.
- [x] **Build both IDEs on both WASM targets.** Group statements and conditions in large error-handling frames. SDLIDE starts and runs with a 64 MiB build. The optional File menu variant restores readable contrast and reduces renderer requests. [Browser builds](docs/ide-compiler-roadmap.md#full-browser-builds)
- [x] **Replay SDLIDE edit, save, reopen and Run in headless Chromium.** Check cursor movement, typing, Backspace, exact tokenized save bytes and the child interpreter output. [Browser replay](docs/ide-compiler-roadmap.md#full-browser-builds)
- [x] **Replay SDLIDE debugging and profiling in headless Chromium.** Check breakpoints, Step Over, Step Into, Run to Cursor, paused values and Stop. Profile Program reports elapsed time and statement counts by line. [Browser debugger and profiler](docs/ide-compiler-roadmap.md#browser-debugger-and-profiler)
- [ ] **Complete SDLIDE browser qualification.** Measure menu latency across browsers and devices, exercise file selection and debugging on those hosts, and add font script and direction controls for bidirectional text.
- [x] **Connect managed browser saves to CHAIN.** Apply workspace changes before the renderer loads a tokenized program. Both compiled WASM targets run the newly saved bytes and recover from a deleted file in headless Chromium.
- [x] **Edit, save and run in compiled TouchIDE in Chromium.** Open a tokenized program from the file menu, edit a string, confirm Save, and run from the file list. The child displays the updated string.
- [ ] **Qualify an offline browser editor.** Edit and save to its virtual filesystem, reopen, run, cancel and start a fresh session. Record the browser and device. Qualify mobile input and native mobile packaging separately. [Web host](SDL-WEB.md)

## Debugger and graphics

- [x] **Set and clear compiled breakpoints.** [Both Wasm workers](docs/debug-protocol.md#compiled-wasi-debugger) cover calls, cancellation and a fresh run. The Electron Code tab exposes statement steps, BASIC stops and array inspection.
- [ ] **Qualify remaining debugger transports.** Check interpreter, Windows native and EM separately. [SC06](docs/ack-em-roadmap.md#sc06)
- [ ] **Qualify Windows compiled graphics (SC02).** Exercise draw/readback, input, cancellation and child cleanup on the Windows transport. For combined graphics and debugging, pause a drawing program, inspect it and resume the same graphics stream. [Graphics contract](GRAPHICS.md)

## Consumer adoption and later backends

### Electron-inspired starter collection

All 19 names have independent implementations. See [observed workflows](examples/electron-starter/WORKFLOWS.md),
[replay and screenshots](validation/electron-starter-workflows-20261210/README.md)
and [completed work](HISTORY.md).

- [x] [Qualify new practice labs and learner projects](validation/electron-starter-followup-20261210/README.md). All 36 compiled editions and the packaged IDE sample passed locally. KEYBOARD supports schedules, comparisons and printing. The player exchanges GREETER rules and RIVERGAME challenges.
- [ ] **Finish the IDE rollout.** [Brickwright #2646](https://github.com/CrispStrobe/brickwright/pull/2646) includes #2637 through `55976d52` and pins the supplier at `d60997b1`. Reconcile #2637 with #2609 in the upstream integration work, verify both supplier locks, then repeat the production Chromium and learner checks on the integrated tree.
- [ ] **Extend [232 cassette trials](validation/electron-starter-followup-20261210/README.md).** Vary the timing of a lane choice at another DODGEMS junction and reach board 7. Repeat the MARSLANDER fuel comparison at a different marker and change approach angle independently. Separate time from contact count in BUGZAP and test a prediction for when the measured descent rate changes.
- [ ] **Extend the book and keyboard observations.** Add a representative typed sequence for each remaining keyboard stage and probe more book commands beyond the [verified subset](examples/electron-starter/BOOK-REPLAY.md). Record inputs, visible results and reproducible frame hashes.
- [ ] **Qualify an original-Electron edition.** The [BASIC II experiments](validation/electron-starter-followup-20261210/memory/README.md) leave 8,704 bytes in MODE 1. Split KEYBOARD into lessons and charts. Extend the packed SOLVER search with path tracing and a usable editor. Measure stack space and speed in each mode, then check a new cassette image on the emulator and hardware.

### Other consumer and backend work

- [ ] **Refresh the external corpus pin.** In [the BBC BASIC corpus](https://github.com/CrispStrobe/bbcbasic), pin a qualified supplier commit. Run [the external audit](scripts/audit-external-corpus.mjs) and compare accepted path/profile sets, fixed outputs, target builds and MCU cold boots against the previous lock.
- [ ] **Advance the Brickwright pin.** Run `npm run package:crispbasic:check` in Brickwright and build the production editor. Edit and run BASIC in the Code tab, save the project and reopen it in fresh storage. Record both repositories’ SHAs. [Consumer procedure](BRICKWRIGHT.md)
- [ ] **Publish comparable target results (SC01–SC08).** Join the target catalog to qualification receipts. For each profile show emission, linking, actual execution, release availability and consumer pin. Retain independent output anchors, resource budgets and tool identities. [Shared tasks](docs/ack-em-roadmap.md#sc01)
- [ ] **Implement rich EM in slices (EM04/W64).** Extract common lowering for one expression family. Verify order, errors and ownership in both rich numeric profiles. Add direct EM when exact signed64 and binary64 helpers exist. Test values above 2^53. Qualify wider addresses and native64 output separately, starting with Linux x86-64/AArch64. [EM04](docs/ack-em-roadmap.md#em04) · [W64-4](docs/ack-em-roadmap.md#w64-4)
- [ ] **Deliver the browser EM toolchain (EM05).** Package the frontend, assembler, linker, libraries and runner. In a disconnected worker, compile and run edited BASIC, recover from a compiler error and repeat from fresh state. [EM05](docs/ack-em-roadmap.md#em05)
- [ ] **Prove one mixed-language ABI (EM06).** Link a BASIC module and a second language in both call directions. Check argument widths, results, ownership, stack use and exact output on the selected runner. [EM06](docs/ack-em-roadmap.md#em06)
- [ ] **Evaluate one follow-on platform after desktop delivery.** Choose Linux RISC-V64, FreeBSD or RP2350 for a concrete program. Identify its toolchain, ABI and budget, then run the linked sample on the declared host or CPU. [Platform acceptance](docs/ack-em-roadmap.md#selective-follow-on-platforms)

## CPC 6128 and C64 targets (CrispBASIC CPC, Compact)

Checkpoint 2026-12-11. The cross-repository handoff is Brickwright's [docs/RETRO-MACHINES.md](https://github.com/CrispStrobe/brickwright/blob/main/docs/RETRO-MACHINES.md). It holds the state of every repository, the test environment (`BW_CHIPS`, `CPC_FIRMWARE`, `CPC_FONT`, `C64_ROMS`) and the rules.

**State:**
- `rom/cpc` (CrispBASIC CPC) passes 26/26: BBC MOS layer, slot 0+1 ROMs, host request block at &AE90, KL ROM WALK.
- `compact/` passes host 47/47, run-z80 162/162, fw-keywords 104/104 and C64 29/29 + 45/45.
  - cpc-fw is three ROMs in slots 0–2 on the Open CPC firmware, with the RAM map of a real 6128.
  - The C64 build uses llvm-mos.

**Tasks:**
- [ ] **T-C1: Compact Locomotive gaps,** by corpus frequency:
  - RSX `|commands` (the firmware supports KL FIND COMMAND);
  - variables named like keywords;
  - `XOR`, `PEN 1,0`, `WINDOW SWAP`, `ON BREAK GOSUB`;
  - `n!` alongside `n` under `DEFINT`;
  - `LIST` ranges.

  *Done when* each has a `compact/tests` case and the private locomotive-basic-corpus CPC sample (47 programs) has more than 18 programs without error.
- [ ] **T-C2: `Ready` after `Break in N`** on every Compact target. *Done when* the expected outputs are updated and all suites pass.
- [ ] **T-C3: CPC `SOUND` pitch.** chips plays `SOUND 1,284` at 220 Hz; the 125000/period formula gives 440 Hz. *Done when* a real-CPC measurement or primary source settles it, and the firmware, `rom/cpc` and Compact agree.
- [ ] **T-C4: BBC qualification of CrispBASIC CPC** (57/86 exact matches on the private bbcbasic corpus). *Done when* it is re-run and the top differences are fixed or recorded.

## Working rules

Keep the independent compiler BSD-3-Clause. Use pinned BBCSDL executions as references. Preserve source locations, keyword boundaries, numeric profiles and explicit refusals. Rebuild and verify artifacts when changing interpreter or toolchain locks.

For compiler changes run `npm test`, `npm run test:compiler`, `npm run test:compiler:parity`, `npm run test:compiler:wasm-parity` and `npm run audit:corpus` with the pinned runtimes staged. Use `node scripts/audit-corpus.mjs --static` for emission-only evidence. Keep original failing fixtures and existing time, memory and board limits. Bind hosted results to the tested head and base. [CI policy](docs/ci.md#automatic-integration)
