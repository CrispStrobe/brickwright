# CrispBASIC work plan

For desktop packaging, start with **the public dev.11 archive on a clean Linux ARM64 desktop**. The [Linux x86-64 installation record](validation/linux-x64-install-20261205/README.md) provides the compiler and SDL checks.
For debugger work, start with **verification of the mixed debugger on Brickwright's deployed site and compiler service**. See [HISTORY.md](HISTORY.md) for completed work and its evidence.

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
- [ ] **Qualify the downloaded Linux ARM64 installation (P19).** Use the public archive on a clean ARM64 desktop. Relocate under a path with spaces, then run both SDL samples and compile edited BASIC through the installed toolchain. Record hashes, dependencies, notices and the tested OS/libc. Repeat the installed-toolchain checks on the remaining desktop hosts. [Six-host acceptance](docs/ack-em-roadmap.md#six-desktop-cells-and-two-delivery-tracks)
- [ ] **Ship the compact EM tools per host.** Qualify the relocated EM22 provider on Linux x86-64 using the staged package, corpus and failure controls, then qualify both models on the remaining desktop hosts with their packaged assembler, linker, libraries and runner. Check missing helpers, corrupt assets and wrong architectures. Document each dependency’s production, optional or reference role. [Dependency policy](docs/ack-em-roadmap.md#sc05)
- [ ] **Stage the release candidate (P11/P12).** Set the selected version (target `0.2.0`) and changelog. For 0.2.0, run `npm run verify:release -- --version 0.2.0 --require-changelog --require-clean-git`. Replay the [native file-record tests](tests/compiler-file-record-native.test.mjs) in both write/read directions, including mixed byte/record I/O. Run the release dry run and verify staged assets, hashes and notices. [Release procedure](docs/ci.md#cutting-a-release)
- [ ] **Qualify macOS distribution.** Sign with Developer ID, notarize and staple the release app. Download and relocate the archive, verify its signature and launch it on the declared macOS/CPU combinations. [Signing procedure](docs/ide-build-status.md#macos-signing-and-distribution)
- [ ] **Publish and test the download (SC07).** After the required hosted checks pass on the candidate, tag that commit. Verify the published checksums and repeat the clean-install test using downloaded assets. Record the exact packages and host results in [platform support](PLATFORM-SUPPORT.md).

## IDE workflows and hosts

- [x] **Exercise both installed compiled editors headlessly on Linux ARM64 (P20-C7).** The [dev.11 replay](docs/ide-build-status.md#010-dev11-linux-arm64-candidate) verified open, edit, exact save, reopen, second edit, child output and exit after archive relocation.
- [ ] **Repeat the installed-editor workflow on a Linux ARM64 desktop.** Exercise the downloaded compiled editors with window-system input, then run the interpreter-backed SDLIDE package separately. Record saved bytes, child output, process cleanup and real window timings.
- [ ] **Test editor recovery and resources.** Start with a failed child launch. Verify the diagnostic, return to the editor and save a second edit. Use separate fixtures for chooser paths, help/add-ins and physical touch input. Record the resources, font provider and any editor adjustments. [Packaged macOS verifier](validation/ide-e2e-20261204/README.md#finder-previews-on-macos)
- [ ] **Close one independent-compiler gap (P20-C2–C6).** Run `npm run audit:ide` on both locked originals. Select a reproducible memory-layout, SYS, dynamic loading or event-delivery difference. Match a small fixture against the interpreter, then repeat the unchanged editor workflow on that route. [Compiler milestones](docs/ide-compiler-roadmap.md)
- [ ] **Qualify compiled-editor event timing (P20-C6/C7).** The [native pipe regression](tests/compiler-native-graphics-host.test.mjs) verifies zero empty polls and progress across three main-loop iterations while each timer handler performs two reads that enqueue further ticks. Compare handler order and re-entry against pinned BBCSDL. Repeat the request and progress checks for the SDL web mailbox and compiled WASM hosts, and measure their bounded polling before changing the transport. [End-to-end record](validation/ide-e2e-20261204/README.md)
- [ ] **Measure and improve compiled SDLIDE start-up and menu response.** The dev.11 Linux ARM64 headless run accepted input after 0.96–0.97 s and opened the Run menu in 75–79 ms. Measure matching compiled and interpreter runs under the same display and host conditions. Profile renderer round trips, static initialisation, EVAL name tables and library set-up, and record before/after timings and request counts.
- [ ] **Open the browser route for the unchanged editors.** Run `node scripts/inventory-ide.mjs --primary-only` and `npm run audit:ide` for `wasm32-wasi`, where SDLIDE has about 800 diagnostics. Take one native-only group (raw memory profile, EVAL, SYS through the web pack, or indirect PROC/FN), give it a faithful WASM contract checked against the WASM reference, and record the editor's next first refusal. Repeat group by group. [Native contracts](docs/ide-compiler-roadmap.md)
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
