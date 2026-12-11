# CrispBASIC work plan

For desktop packaging, start with **the Linux ARM64 clean installation**. The [Linux x86-64 installation record](validation/linux-x64-install-20261205/README.md) provides the compiler and SDL checks.
For debugger work, start with **hosted verification of the mixed debugger in Code**. See [HISTORY.md](HISTORY.md) for completed work and its evidence.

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
- [x] **Select an Electron backend in Code.** [Brickwright #2666](https://github.com/CrispStrobe/brickwright/pull/2666) shares CPU controls, keyboard, video and sound across source and both compiled targets. The compiled choices require isolation and a configured build service. Local focused checks passed. Full hosted editor qualification remains open.
- [x] **Connect the expanded Starter menu in Brickwright.** Carry the clock, guided tours, visit mask and separate DODGEMS scores across language and backend changes.
- [x] **Provide a local Starter data port.** Source and compiled Electron workers accept bounded, replay-checked data independently of the compiler and keyboard. Brickwright uses it for scores, both drawing pages, saved patterns, typing statistics and additional activity records.
- [x] **Qualify [Starter records](examples/assembler/ELECTRON-EXPANDED.md#continuing-in-brickwright) locally.** Brickwright tested both compiled workers, independent file exchange, deletion and a collection of all 19 activities reopened from a project.
- [x] **Inspect [compiled BASIC in Code](examples/assembler/ELECTRON-COMPILED.md#step-from-basic-into-usr).** Both targets stop on physical lines, step through BASIC and 6502, inspect scalars and array cells, rewind and resume across USR.
- [ ] **Repeat on the deployed editor.** Verify the matching compiler endpoint, isolated worker, build cancellation and saved project with a mixed breakpoint.

## Compact EM and compiler compatibility

- [ ] **Run the micro:bit V2 fixtures on hardware.** Flash the numeric-output and `RETURN` images in the [board record](validation/board-integration-20261205/README.md). Record the board, image hashes and serial output against the expected output.

## Desktop packages and release

- [ ] **Qualify the Linux ARM64 installation (P19).** Adapt the Linux x86-64 packager and verifier to native AArch64. Transfer the archive to a clean ARM64 host, relocate under a path with spaces, compile edited BASIC and execute both SDL samples. Record hashes, notices and the tested OS/libc. Continue with macOS Intel and Windows x64/ARM64. Recheck the [macOS ARM64 pilot](validation/macos-arm64-install-20261205/README.md) against its release candidate. [Six-host acceptance](docs/ack-em-roadmap.md#six-desktop-cells-and-two-delivery-tracks)
- [ ] **Ship the compact EM tools per host.** Qualify the relocated EM22 provider on Linux x86-64 using the staged package, corpus and failure controls, then qualify both models on the remaining desktop hosts with their packaged assembler, linker, libraries and runner. Check missing helpers, corrupt assets and wrong architectures. Document each dependency’s production, optional or reference role. [Dependency policy](docs/ack-em-roadmap.md#sc05)
- [ ] **Stage the release candidate (P11/P12).** Set the selected version (target `0.2.0`) and changelog. For 0.2.0, run `npm run verify:release -- --version 0.2.0 --require-changelog --require-clean-git`. Replay the [native file-record tests](tests/compiler-file-record-native.test.mjs) in both write/read directions, including mixed byte/record I/O. Run the release dry run and verify staged assets, hashes and notices. [Release procedure](docs/ci.md#cutting-a-release)
- [ ] **Qualify macOS distribution.** Sign with Developer ID, notarize and staple the release app. Download and relocate the archive, verify its signature and launch it on the declared macOS/CPU combinations. [Signing procedure](docs/ide-build-status.md#macos-signing-and-distribution)
- [ ] **Publish and test the download (SC07).** After the required hosted checks pass on the candidate, tag that commit. Verify the published checksums and repeat the clean-install test using downloaded assets. Record the exact packages and host results in [platform support](PLATFORM-SUPPORT.md).

## IDE workflows and hosts

- [ ] **Close the installed-editor workflow on Linux ARM64 (P20-C7).** Run open → edit → save → reopen → run child → quit after relocation. Check every saved byte, child output and process cleanup. Record the interpreter-backed package and independently compiled editor separately. Repeat for outstanding hosts. [Package recipe](docs/ide-build-status.md) · [Compiled-editor replay](validation/ide-runtime-qualification-20261205/README.md)
- [ ] **Test editor recovery and resources.** Start with a failed child launch. Verify the diagnostic, return to the editor and save a second edit. Use separate fixtures for chooser paths, help/add-ins and physical touch input. Record the resources, font provider and any editor adjustments. [Packaged macOS verifier](validation/ide-e2e-20261204/README.md#finder-previews-on-macos)
- [ ] **Close one independent-compiler gap (P20-C2–C6).** Run `npm run audit:ide` on both locked originals. Select a reproducible memory-layout, SYS, dynamic loading or event-delivery difference. Match a small fixture against the interpreter, then repeat the unchanged editor workflow on that route. [Compiler milestones](docs/ide-compiler-roadmap.md)
- [ ] **Qualify compiled-editor event timing (P20-C6/C7).** Verify that the event-pending notification (`cb_platform_event_pending`, `CRISPBASIC_GFX_EVENT_FILE`) removes the per-statement op-24 poll on every transport: native pipe, SDL web mailbox, worker and WASM import. Add a regression that counts requests rather than wall-clock time: a timer handler making N renderer reads must not starve a main loop of M iterations, nor nest where the interpreter does not. Compare handler order and re-entry against pinned BBCSDL. [Recorded limit](docs/ide-compiler-roadmap.md#p20-c7--unchanged-whole-ide-qualification) · [End-to-end record](validation/ide-e2e-20261204/README.md)
- [ ] **Cut compiled SDLIDE start-up (about 18 s against about 1 s interpreted).** Profile renderer round trips, static initialisation, EVAL name tables and library set-up. Change only what stays faithful. Record before/after timings and request counts on macOS arm64 and Linux x64.
- [ ] **Open the browser route for the unchanged editors.** Run `node scripts/inventory-ide.mjs --primary-only` and `npm run audit:ide` for `wasm32-wasi`, where SDLIDE has about 800 diagnostics. Take one native-only group (raw memory profile, EVAL, SYS through the web pack, or indirect PROC/FN), give it a faithful WASM contract checked against the WASM reference, and record the editor's next first refusal. Repeat group by group. [Native contracts](docs/ide-compiler-roadmap.md)
- [ ] **Qualify an offline browser editor.** Edit and save to its virtual filesystem, reopen, run, cancel and start a fresh session. Record the browser and device. Qualify mobile input and native mobile packaging separately. [Web host](SDL-WEB.md)

## Debugger and graphics

- [x] **Set and clear compiled breakpoints.** [Both Wasm workers](docs/debug-protocol.md#compiled-wasi-debugger) cover calls, cancellation and a fresh run. The Electron Code tab exposes statement steps, BASIC stops and array inspection.
- [ ] **Qualify remaining debugger transports.** Check interpreter, Windows native and EM separately. [SC06](docs/ack-em-roadmap.md#sc06)
- [ ] **Qualify Windows compiled graphics (SC02).** Exercise draw/readback, input, cancellation and child cleanup on the Windows transport. For combined graphics and debugging, pause a drawing program, inspect it and resume the same graphics stream. [Graphics contract](GRAPHICS.md)

## Consumer adoption and later backends

### Electron-inspired starter collection

- [ ] **Observe and implement BYE.** The English INTRO index identifies the missing nineteenth name. Obtain its visible closing sequence and exit behaviour, then write the missing activity and qualify its launch/exit. Record the physical tape edition separately; names alone do not verify its directory. [Visual evidence and gaps](examples/electron-starter/VISUAL-REVIEW.md)
- [ ] **Correct the game presentation and observed rules.** Start with GOMOKU's 19-by-19 cell board and first-player choice, MARSLANDER's filled terrain and documented landing progression, and BUGZAP's sparse playfield. Find the cassette-specific DODGEMS screen before choosing its layout. Write observation-based briefs, implement new geometry, and compare representative new frames with the cited references. Keep unobserved timing/AI behaviour explicit.
- [ ] **Complete the teaching and demonstration comparison.** Restore the observed keyboard lesson stages, PIANO octave selection and retained musical score, SKETCH's visible drawing controls, and the identified graphics demonstrations. Establish CLOCK/BIORHYTHMS/GREETER/SOLVER references and the book activities' actual user interaction. Check all nineteen names against the visual-review matrix; each needs verified coverage or an explicit remaining gap.
- [ ] **Adopt the starter collection in Brickwright.** After the supplier PR is qualified, pin that commit and expose the examples in the Code tab. Run, edit, stop and restart representative graphics/audio/game examples and check project save/reopen. Coordinate with the current supplier-adoption PR rather than replacing its runtime work.
- [ ] **Qualify an original-Electron edition.** Establish BBC BASIC II compatibility, memory budgets and responsive gameplay for every program, then generate and test a new cassette image. Record hardware/emulator and ROM provenance; keep those claims separate from modern SDL results.

### Other consumer and backend work

- [ ] **Refresh the external corpus pin.** In [the BBC BASIC corpus](https://github.com/CrispStrobe/bbcbasic), pin a qualified supplier commit. Run [the external audit](scripts/audit-external-corpus.mjs) and compare accepted path/profile sets, fixed outputs, target builds and MCU cold boots against the previous lock.
- [ ] **Advance the Brickwright pin.** Run `npm run package:crispbasic:check` in Brickwright and build the production editor. Edit and run BASIC in the Code tab, save the project and reopen it in fresh storage. Record both repositories’ SHAs. [Consumer procedure](BRICKWRIGHT.md)
- [ ] **Publish comparable target results (SC01–SC08).** Join the target catalog to qualification receipts. For each profile show emission, linking, actual execution, release availability and consumer pin. Retain independent output anchors, resource budgets and tool identities. [Shared tasks](docs/ack-em-roadmap.md#sc01)
- [ ] **Implement rich EM in slices (EM04/W64).** Extract common lowering for one expression family. Verify order, errors and ownership in both rich numeric profiles. Add direct EM when exact signed64 and binary64 helpers exist. Test values above 2^53. Qualify wider addresses and native64 output separately, starting with Linux x86-64/AArch64. [EM04](docs/ack-em-roadmap.md#em04) · [W64-4](docs/ack-em-roadmap.md#w64-4)
- [ ] **Deliver the browser EM toolchain (EM05).** Package the frontend, assembler, linker, libraries and runner. In a disconnected worker, compile and run edited BASIC, recover from a compiler error and repeat from fresh state. [EM05](docs/ack-em-roadmap.md#em05)
- [ ] **Prove one mixed-language ABI (EM06).** Link a BASIC module and a second language in both call directions. Check argument widths, results, ownership, stack use and exact output on the selected runner. [EM06](docs/ack-em-roadmap.md#em06)
- [ ] **Evaluate one follow-on platform after desktop delivery.** Choose Linux RISC-V64, FreeBSD or RP2350 for a concrete program. Identify its toolchain, ABI and budget, then run the linked sample on the declared host or CPU. [Platform acceptance](docs/ack-em-roadmap.md#selective-follow-on-platforms)

## Working rules

Keep the independent compiler BSD-3-Clause. Use pinned BBCSDL executions as references. Preserve source locations, keyword boundaries, numeric profiles and explicit refusals. Rebuild and verify artifacts when changing interpreter or toolchain locks.

For compiler changes run `npm test`, `npm run test:compiler`, `npm run test:compiler:parity`, `npm run test:compiler:wasm-parity` and `npm run audit:corpus` with the pinned runtimes staged. Use `node scripts/audit-corpus.mjs --static` for emission-only evidence. Keep original failing fixtures and existing time, memory and board limits. Bind hosted results to the tested head and base. [CI policy](docs/ci.md#automatic-integration)
