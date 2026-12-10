# CrispBASIC work plan

For desktop packaging, start with **the Linux ARM64 clean installation**. The [Linux x86-64 installation record](validation/linux-x64-install-20261205/README.md) provides the compiler and SDL checks.
For debugger work, start with **WASI breakpoints and Code-tab adoption**. See [HISTORY.md](HISTORY.md) for completed work and its evidence.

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

- [ ] **Add breakpoints to the WASI worker.** Set and clear a BASIC-line breakpoint across a call, then verify cancellation and a fresh run. In Brickwright, adopt the [WASI source-step API](docs/debug-protocol.md#compiled-wasi-debugger) and verify stepping and reset from the Code tab. Qualify interpreter, Windows native and EM transports separately. [SC06](docs/ack-em-roadmap.md#sc06)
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

## Working rules

Keep the independent compiler BSD-3-Clause. Use pinned BBCSDL executions as references. Preserve source locations, keyword boundaries, numeric profiles and explicit refusals. Rebuild and verify artifacts when changing interpreter or toolchain locks.

For compiler changes run `npm test`, `npm run test:compiler`, `npm run test:compiler:parity`, `npm run test:compiler:wasm-parity` and `npm run audit:corpus` with the pinned runtimes staged. Use `node scripts/audit-corpus.mjs --static` for emission-only evidence. Keep original failing fixtures and existing time, memory and board limits. Bind hosted results to the tested head and base. [CI policy](docs/ci.md#automatic-integration)
