# Brickwright plan

Rules for this file (read before editing):

- PLAN.md holds open, scoped tasks only. Every task ends with *Done when:* and a
  checkable condition. No status narration, no "what landed", no tasks marked done.
- When a task is done, delete it here and add it to [HISTORY.md](HISTORY.md) under
  its date (`## YYYY-MM-DD`) with PR and commit links, in the same commit.
- Context, evidence, commands and design go in `notes/<lane>.md`, linked from the
  lane heading. Keep each lane block to a few tasks of one or two lines each.
- Read only your lane. Claims and ownership stay in [LANES.md](LANES.md) and `lanes/`.
- "(verify whether done)" means the source text was unclear: check first, then
  either delete the task (and record it in HISTORY.md) or do it.

## Code example matrix and wiring gate — [notes](notes/code-matrix-wiring-gate.md), [route plan](docs/CODE-ROUTE-REGRESSION-PLAN.md)

- Land brickwright #2805 and #2781 after #2806 (the 6b54697e45 test fix) merges: merge main into each, then merge when green (#2781 before #2803). Land sb3-creator #308 after bw-board #889 (seed the transducer tone tracker from the coil's DC operating point) and a pin bump. Never `--auto`; `--merge` once every check is success, skipped or neutral.
  *Done when:* all three are merged.
- Repair the 25 byte-checked workflow tests broken by 6b54697e45 (#2806, `fix/workflow-byte-tests-6b54697`), keeping the draft guards and never editing sealed files.
  *Done when:* those 25 tests pass on main.
- Adopt sb3-creator main with #308: sync script, pins, `LIVE_X86_SB3` in two tests, delete all speaker entries in `test/seated-part-matches-declared-name.test.mjs`, bw-circuit-ui pin at `fa996cfb` or later.
  *Done when:* the counts are 0 and the entries are gone.
- Work the 27 failing full-matrix rows (337 cases; largest: 153 SPIKE `.ldr` models, Electron gallery on other profiles). Heavy runs on Colab CPU, stopped afterwards.
  *Done when:* each row is fixed or carries a written decision.
- Get main's Build (permissive base) to a completed green run (none since 77d78cfc5; two flaky waits in `scripts/lib/sim-lab-measurement-experiments-gate.mjs`).
  *Done when:* one push run on main completes green.
- Fix the ESP8266 seat mismatch upstream: the bw-circuit-ui seat generator must use `breadboardFootprintForPart`, not `FOOTPRINTS[part.kind]`.
  *Done when:* a bw-circuit-ui test covers it per device and sb3-creator `unseat-unhonoured` is a no-op on regeneration (verify whether done by #241).
- Owner decides: `i80386-hdd-gui-actual` and `i80386-freedos-interaction-fixture` Linux-only; Tauri audit vs cargo lock; media for PDP-11 V7, G-Pascal, CPC 6128, pico-usb; steam-train hiss flicker.
  *Done when:* the owner has decided each, recorded in the notes.

## Main green, CI and deploy — [notes](notes/ci-deploy.md)

- Handoff T1, T4–T8 (docs/HANDOFF-2026-12-11-MAIN-GREEN.md): bw-board pin #2665 for `browser (light2)`, P21 blocking again, new circuit not inheriting the previous clock, device reset audit, census drift, Robot Lab speed wait.
  *Done when:* each meets its definition of done in the handoff doc (verify whether T1 is done).
- Get main's CrispBASIC production step green: the scripts after `verify-code-machine-profile-regressions` (list in the notes).
  *Done when:* every workflow on main is success or skipped, each fix saying whether product or script changed (verify whether done).
- Owner decides on required status checks for main (T11) and on fanning browser gates out beyond the two shards.
  *Done when:* both decisions are recorded in the notes.
- Make the deploy guard check deployment success, not record existence, so a failed newest `deploy-pages` cannot leave the site a commit behind.
  *Done when:* `test/pages-deploy-ordering.test.mjs` covers it, or the owner accepts the residual in the notes.
- Detect browser gate steps deleted from `build.yml`, which no current census sees.
  *Done when:* a declared gate list fails by name on a removed step, proven by mutation.
- Audit cross-repo gates for skip-reads-as-pass (standing-debt §5.1a).
  *Done when:* each gate is listed in the notes with its option, and none skips silently in CI.

## Reusable emulator packages — [notes](notes/reusable-emulators.md), [plan](docs/REUSABLE-EMULATORS.md)

- EMBED-0: inventory file provenance, supplier ownership and media terms; define versioned CPU and machine APIs.
  *Done when:* the inventory and API boundaries are recorded in docs/REUSABLE-EMULATORS.md.
- EMBED-1/2: a reusable 6502/65C02 package, then Z80 with CP/M and Spectrum profiles separate from the CPU.
  *Done when:* an external CLI and one Brickwright consumer pass against the same artifact.
- EMBED-3/4: standalone x86 PC runner on the shared worker; then CARDIAC, CP1, Microtronic, circuit simulation, RV32.
  *Done when:* each package meets its release criteria in docs/REUSABLE-EMULATORS.md, after the license audit.
- EMBED-5: versioned ESM/TypeScript API, CLI and browser worker; W65C02 and NMOS 6502 first, then Z80.
  *Done when:* an external consumer and Brickwright use the same release and pass the same fixture.
- EMBED-6/7: standalone Node/V8 and Deno binaries on macOS, Linux, Windows; then measure Bun and QuickJS on the same fixtures.
  *Done when:* the runtime choice is backed by guest parity, size, startup, throughput and clean-target runs.
- EMBED-8: Porffor native AOT of the unchanged 6502 and Z80 cores.
  *Done when:* the generated C is reproducible and matches the reference CPU and bus traces on every advertised target.
- EMBED-9: embeddable browser player and Tauri installers; other desktop architectures and mobile separately.
  *Done when:* one session API drives standalone and Brickwright surfaces and each installer passes signed clean-machine checks.
- EMBED-10: repeat x86 timing comparisons on a quiet host and add TOPBENCH and Whetstone before changing the default runtime.
  *Done when:* repeated FreeDOS, TOPBENCH and Whetstone runs agree on guest outcomes with valid baseline and candidate comparisons.

## Native graphical applications, NES/Amiga, LLVM/WASM — [notes](notes/native-apps.md)

- Land integration PR #2759 (CrispLib breadboard fixtures, external-ROM and matrix references, Electron CPC census).
  *Done when:* #2759 is merged with green CI on its final head (verify whether done).
- NES/Amiga P0 per docs/NES-AMIGA-ROADMAP.md (RETRO-00–04: contracts, core audits, 68000 bare image, MOS pack, Arcade runtime split, debugger adapters), no proprietary ROMs.
  *Done when:* each P0 item meets its gate in that roadmap.
- NA-02: pick the lowering (PXT typed IR vs project model) and prove one graphical AOT app beyond the Arcade TypeScript subset.
  *Done when:* the choice is recorded in docs/NATIVE-APP-COMPILATION-ROADMAP.md and that app runs as a native binary.
- NA-03 to NA-05: compiled semantics, sprite APIs, versioned SDL host, then Linux, macOS, Windows packages per CPU.
  *Done when:* each NA-05 OS/CPU cell has a packaged binary passing its qualification on a clean machine.
- NA-06 to NA-11: Android, iOS and Wasm hosts, CrispBASIC compiled-app SDK, editor/CLI export for non-Arcade sources, corpus and release gates.
  *Done when:* each NA item meets its gate in docs/NATIVE-APP-COMPILATION-ROADMAP.md.
- Build separate browser packages for the Z80 and Xtensa CrispLLVM targets.
  *Done when:* both load in the browser and pass their checks in docs/LLVM-WASM-ROADMAP.md.

## 386 machines — [notes](notes/386-machines.md)

- Land the combined wired-386DX lessons PR (SRAM/POST, COM1 UART) with the exact supplier pins.
  *Done when:* it is merged with green CI (verify whether done; see #2781 in the code-matrix lane).
- Wire PIC and PIT register access and timer output, then interrupt acknowledge and bus ownership (W386 milestones).
  *Done when:* those milestones are qualified by lessons running on the edited circuit.
- Compare accelerated wired execution with clock stepping; drive ISA, DOS and protected-mode exercises from the circuit.
  *Done when:* a parity check passes and those lessons use circuit-driven I/O.
- Adopt the bw-board functional PC worker in Machines/Controller; qualify boot, pause, Stop, reset, keyboard, mouse, debugger stops, floppy export.
  *Done when:* the pin includes the worker and each interaction has a passing check.
- Give the 386 debugger pump the 8086's cooperative wall-time budget.
  *Done when:* it uses the shared budget and a test pins it (verify whether done by f76cbc71bb).
- Prototype Tiny386 as functional PC backend; evaluate ao486 (W386-14) as an RTL target.
  *Done when:* benchmark and DOS/ELKS results for browser and native are in the notes, and the ao486 evaluation is recorded.

## Shared Code IDE, profiles and qualification — [notes](notes/code-ide.md)

- Work docs/ROADMAP-2026-12-12-TESTING-FEEDBACK.md (A1–A4, B1–B8, C1–C3, D1–D3, E, F).
  *Done when:* every task there meets its definition of done.
- Land the Python/Skulpt provider #2636, then IDE-04 to IDE-08 per docs/CODE-IDE-ROADMAP.md.
  *Done when:* #2636 is merged (verify whether done) and each stage meets its gate.
- Close the source-debug gaps in lanes/2026-12-06-source-debug-gaps.md (hosted compile endpoints, Cowgol line info, KIM-1 BASIC, Xtensa line tables), and add line debugging for JavaScript, Logo, CrispBASIC WASM and Pascal-P5.
  *Done when:* each route steps through source in the hosted app with a passing check.
- Qualify every advertised Code profile route (Run, green flag, Stop, output, second run, switch) per docs/LANGUAGE-DEVICE-MATRIX-PLAN.md.
  *Done when:* each profile's record lists passing evidence or a named pending supplier or media item.
- Blocks conversion: BASIC GPIO/LCD, Circuit operation blocks, and per-direction conversion for ACK BASIC/Pascal, Logo, Cowgol, JS, MicroPython, ASM, NQC.
  *Done when:* each enabled direction has a round-trip test and unsupported operations give preserving diagnostics.
- ELKS DeSmet C: reproduce the publisher tools from identified source; qualify the library and output persistence.
  *Done when:* binaries match and a prepared image passes both checks.

## Electron in Code and the Examples gallery — [notes](notes/electron.md)

- Land the gallery and CPC 6128 ports work (EGallery-04) with green hosted checks on its head.
  *Done when:* it is merged (verify whether done).
- Qualify the hosted editor against the deployed compiler: mixed BASIC/6502 debug, cancellation, project replay.
  *Done when:* one hosted check passes all three.
- Physical and ROM checks: EGallery-03 timing and key scans, BASIC II tours with local ROMs, BIORHYTHMS default, PicoBB terminal on a board.
  *Done when:* results are recorded in the Electron docs named in the notes and the BIORHYTHMS decision is made.
- CPC follow-ups: help/editor states, GRID stamps, German SOLVER gap, faster CLOCK start.
  *Done when:* each has a recorded result in docs/ELECTRON-CPC-LAYOUT.md.
- Answer the open historical-comparison questions (scoring, controls, timing, teaching).
  *Done when:* each in docs/ELECTRON-HISTORICAL.md is answered or closed.

## Retro machines: CPC, C64, Spectrum, Bill Shen — [notes](notes/retro-machines.md)

- Land #2647 with #2641 and #2638; rebase or close #2639.
  *Done when:* the first three are merged and #2639 is merged or closed with a reason (verify whether done).
- Finish CPC 6128/C64 tasks T-B3 to T-H2 in docs/RETRO-MACHINES.md, and Spectrum TZX/snapshot intake.
  *Done when:* each meets its definition of done there and in lanes/2026-12-06-spectrum-picker-tape-snapshot.md.
- SHEN-0/1: Z80ALL provenance contract, then a bw-board engine (banking, video RAM, PS/2, VBlank IRQ).
  *Done when:* the contract exists without upstream asset intake and own fixtures pass with no Z80 regression.
- SHEN-2/3: owned firmware with CF/ATA cold-booting CP/M 2.2; adopt the pin in Machines, Code and the debugger with EN/DE examples.
  *Done when:* persistence checks pass without host BDOS shortcuts and examples have browser, native and offline receipts.
- SHEN-4 to SHEN-6: a drawn Z80ALL circuit lesson, then expansions and follow-on machines, each under its own revision contract.
  *Done when:* each has its own provenance gate, tests and fidelity label.

## Circuits, instruments and CrispLib peripherals — [notes](notes/circuits.md)

- Publish the micro:bit V2 Circuit gallery on the qualified LabWired pin; open all five mixed-bus cards on a combined release deployment.
  *Done when:* each card shows `BUS OK` and drives MAX7219 and SSD1306 on the served revision.
- [x] Rebuild the Uno/Nano ACK and STC89 CrispLogo Stop and motor gallery batch using the merged native compilers.
  *Evidence:* [27 image build records and 45 wired replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-compiler-rebuilds-for-stop-and-motor-examples).
- [x] Rebuild the standalone Uno/Nano ACK and STC89 CrispLogo GPIO, display, and first sensor batch.
  *Evidence:* [Firmware build records and standalone wired replay commands](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#standalone-gpio-display-and-sensor-rebuilds).
- [x] Record and replay the remaining Uno/Nano ACK and STC89 CrispLogo GPIO, SPI, and I²C examples, including the shared I²C recovery fixtures.
  *Evidence:* [Native device firmware rebuilds and replay commands](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#remaining-avr-and-stc89-native-device-firmware).
- [x] Rebuild the first Pico, Pico 2, and micro:bit V2 Circuit examples with the installed CrispBASIC compiler pin. Cover the shared GPIO, motor, LED PWM, mixed-bus, and two Stop cards.
  *Evidence:* [CrispBASIC firmware releases and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#crispbasic-rebuilds-for-pico-pico-2-and-microbit-v2).
- [x] Rebuild the remaining 99 Pico, Pico 2, and micro:bit V2 CrispBASIC device images. Replay the standalone devices, the remaining Stop cards, and the shared PCF8574 recovery circuits.
  *Evidence:* [Complete CrispBASIC build records for the three boards](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#complete-crispbasic-device-rebuilds-for-pico-and-microbit).
- [x] Rebuild the 92 STM32F030 and STM32G030 CrispBASIC gallery images with the installed compiler. Replay GPIO, motor, display, sensor and Stop firmware, including the two shared I²C recovery circuits.
  *Evidence:* [STM32 build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#complete-crispbasic-device-rebuilds-for-stm32).
- [x] Rebuild the 92 CrispBASIC gallery images for Z80/CP/M and 65C02/W65C22 with the installed compiler. Record the compiler and binary hashes and verify the load maps and all 94 wired routes.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#complete-crispbasic-device-rebuilds-for-z80-and-65c02).
- [x] Rebuild the remaining 92 Uno/Nano and STC89 CrispBASIC gallery images. Record the compiler and memory usage and verify all 141 wired routes, including Stop and recovery.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#complete-crispbasic-device-rebuilds-for-uno-nano-and-stc89).
- [x] Rebuild the 92 CrispLogo images for Uno/Nano and Eater 65C02. Record the SDK, compiler, image hashes, and memory limits. Verify all 141 wired routes.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#complete-crisplogo-device-rebuilds-for-uno-nano-and-eater).
- [x] Adopt compact C89 `forever` in CrispLogo main and rebuild the 92 STM32F030 and STM32G030 CrispLogo images. Verify all 94 wired routes and record the compiler, SDK, hashes, reset vectors, and memory limits.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#complete-crisplogo-device-rebuilds-for-stm32).
- [x] Rebuild the 92 Pico and Pico 2 CrispLogo images with the main compiler. Verify all 94 wired routes, the RP2040 UF2 boot layout, and RP2350 ELF load and entry addresses. Record build revisions and image hashes.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#complete-crisplogo-device-rebuilds-for-pico-and-pico-2).
- [x] Rebuild the remaining 92 CrispLogo gallery images for micro:bit V2 and Z80 CP/M. Verify all 94 wired routes, the HEX and COM load maps, and the Z80 port assignments. Record build revisions and hashes.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#complete-crisplogo-device-rebuilds-for-microbit-v2-and-z80).
- [x] Rebuild the 92 Cowgol gallery images for Uno/Nano and STC89C52RC. Verify 141 wired routes, including Stop and I²C recovery, and record board memory usage, compiler and SDK revisions, and hashes.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#complete-cowgol-device-rebuilds-for-uno-nano-and-stc89).
- [x] Rebuild the 92 Cowgol gallery images for STM32F030 and STM32G030. Verify 94 wired routes, including Stop and I²C recovery, and record build revisions, flash and RAM limits, reset vectors, and image hashes.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#complete-cowgol-device-rebuilds-for-stm32f030-and-stm32g030).
- [x] Rebuild the 92 Cowgol gallery images for Pico and Pico 2. Verify 94 wired routes, including Stop and I²C recovery, the Pico UF2 boot layout, and the Pico 2 ELF load and entry addresses. Record build revisions and hashes.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#complete-cowgol-device-rebuilds-for-pico-and-pico-2).
- [x] Rebuild the 92 Cowgol gallery images for micro:bit V2 and Z80 CP/M. Verify 94 wired routes, including Stop and I²C recovery. Record build revisions, the nRF52833 reset vector, Z80 load bounds and I/O port map, and hashes.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#complete-cowgol-device-rebuilds-for-microbit-v2-and-z80).
- [x] Rebuild the remaining 46 Cowgol gallery ROMs for Eater 65C02 and W65C22. Verify all 47 wired routes, including Stop and I²C recovery. Record compiler and SDK revisions, the 32 KiB ROM and interrupt vectors, the W65C22 decode, and firmware hashes.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#complete-cowgol-device-rebuilds-for-eater-65c02).
- [x] Rebuild 92 ACK EM BASIC and ACK Pascal ROMs for 65C02 and W65C22 using the G-Pascal fixture. Verify all 94 wired routes, including Stop and I²C recovery. Record compiler, SDK and binary revisions, reset vectors, the ROM/RAM decode, and the W65C22 at `$7FF0`.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#ack-em-basic-and-ack-pascal-rebuilds-for-g-pascal-65c02).
- [x] Rebuild 92 ACK EM BASIC and ACK Pascal COM images for Z80 CP/M. Verify all 94 wired routes, including Stop and I²C recovery. Record build revisions, hashes, the COM and BSS bounds below BDOS, and ports `$40` and `$41`.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#ack-em-basic-and-ack-pascal-rebuilds-for-z80-cpm).
- [x] Rebuild 92 ACK EM BASIC and ACK Pascal HEX images for micro:bit V2. Verify all 94 wired routes, including Stop and I²C recovery. Record build revisions, image hashes, the nRF52833 reset vector, and the flash and SRAM map.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#ack-em-basic-and-ack-pascal-rebuilds-for-microbit-v2).
- [x] Rebuild 92 ACK EM BASIC and ACK Pascal images for STM32F030. Verify all 94 wired routes, including Stop and I²C recovery. Record build revisions, hashes, reset vectors, the flash and RAM bounds, and the Thumb peripheral provider map.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#ack-em-basic-and-ack-pascal-rebuilds-for-stm32f030).
- [x] Rebuild 92 ACK EM BASIC and ACK Pascal images for STM32G030. Verify all 94 wired routes, including Stop and I²C recovery. Record build revisions, hashes, reset vectors, the flash and RAM bounds, and the Thumb peripheral provider map.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#ack-em-basic-and-ack-pascal-rebuilds-for-stm32g030).
- [x] Rebuild 92 ACK EM BASIC and ACK Pascal gallery images for Pico. All 94 wired routes passed, including Stop and I²C recovery. The records cover the ROM boot stage, flash and SRAM bounds, compiler revisions, and image hashes.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#ack-em-basic-and-ack-pascal-rebuilds-for-pico-rp2040).
- [x] Rebuild 92 ACK EM BASIC and ACK Pascal gallery images for Pico 2. All 94 wired routes passed, including Stop and I²C recovery. The records cover the RP2350 host and ACK guest load maps, flash and RAM bounds, companion UF2s, and image hashes.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#ack-em-basic-and-ack-pascal-rebuilds-for-pico-2-rp2350).
- [x] Rebuild 92 ACK EM BASIC and ACK Pascal gallery images for STC89C52RC. All 94 wired routes passed, including Stop and I²C recovery. The records cover the Intel HEX load map, flash and RAM limits, compiler revisions, and image hashes.
  *Evidence:* [Build records and simulator replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#ack-em-basic-and-ack-pascal-rebuilds-for-stc89c52rc).
- [x] Integrate the two-panel MAX7219 Uno/Nano gallery card and its matching board pin. The ten wired routes and ten disconnected-DOUT cases passed.
  *Evidence:* [Integration PR](https://github.com/CrispStrobe/brickwright/pull/2814) · [Qualification](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#two-max7219-matrices-on-uno-and-nano).
- Add editable Code examples for the two-panel MAX7219 Uno/Nano card.
  *Done when:* all five sources and build recipes are published, each generated HEX has a compiler and SDK build record, and both Circuit and Code load the correct wiring and run all ten wired routes.
- Finish hosted gallery qualification: ESP32-S3 flash and S040 replays with provenance manifest; rerun the LLVM navigation job (run 49083618738 failed).
  *Done when:* both replays pass with recorded hashes and the job succeeds.
- Qualify the next CrispLib driver batch (environmental sensor, buffered SSD1306, timed actuator) in five languages; make the three skipped STC cases run.
  *Done when:* recorded in docs/CRISPLIB-CIRCUIT-QUALIFICATION.md and the STC cases pass instead of skipping.
- Older campaign residue: PR1536 deployment and reconciliation, FPGA flag-on acceptance, causes of failed Build 40869128682, CUI S040 adoption via PR1622.
  *Done when:* each is recorded as done or has a cause in docs/CIRCUIT-INSTRUMENT-REGRESSION.md (verify whether done).
- Owner chooses the next circuit priority from the candidates in the notes.
  *Done when:* the decision is recorded and a lane claim is opened.

## Pascal variants — [notes](notes/pascal.md)

- Verify the merge state and landing commit of the 5 December Pascal PRs (#2318 … #2366, listed in the notes).
  *Done when:* each is recorded as merged or closed, with the deployed pin.
- Profile the Firefox P5 interpreter (#2363) on the seven-vector CRC workload before promoting it.
  *Done when:* it finishes within budget or a profile explains why, and the decision is in services/pascal-variants/p5/README.md.
- Adopt ACK #177's live-output SDK and a provider-capable ACK package (#171/#172) for BW-PAS-03.
  *Done when:* the pins are published releases and the worker, burst and C89 provider checks pass on three browsers.
- Wire the Pascual translator (#2361) and browser-wasm export (#2351) into the Code-tab export action.
  *Done when:* the export matches the CLI reference for the six programs.
- Qualify Pascal-P6 on edited source (#2360) and finish the Pascal-M and G-Pascal assembled journeys (#2355, BW-ENG-05).
  *Done when:* each runs two edited programs offline and its browser jobs are green.
- Finish BW-PAS-01, 04, 05 and 06 (stepping, per-artifact export, examples, capability matrix).
  *Done when:* each meets its stated condition and `npm run gen:matrix:check` passes (verify BW-PAS-01).

## Logo — [notes](notes/logo.md)

- Confirm pico-logo PR #4 (CL02 serial session) merged in the supplier.
  *Done when:* its landing commit is in docs/LOGO-LANGUAGE-PLAN.md (verify whether done).
- CL04: qualify the Logo Code/Controller route (authored source, console, turtle, save/reopen).
  *Done when:* edited Logo runs with both outputs, survives reopen, and Berkeley Logo launch does not regress.
- CL05: source stepping through the shared IDE adapter.
  *Done when:* stepping, breakpoints, Stop/reset and nested-procedure tests pass.
- CL06/CL09: SDL desktop turtle and console/SDL and offline web bundles; CL07 device callbacks.
  *Done when:* the first native host and the bundles pass their launch tests, and one board passes in simulation.
- CL00/CL08 admission and jslogo comparison; CL10–CL12 JS, C99 and bytecode profiles; CL13 EN/DE lessons.
  *Done when:* each meets its condition in docs/LOGO-LANGUAGE-PLAN.md.

## Languages across Simulator and silicon, ACK — [notes](notes/languages.md)

- ACK: explicit language and DOS/CP/M ABI selection for C, Pascal and BASIC.
  *Done when:* each offered pair has a compile/run receipt in docs/ACK-LANGUAGE-PLAN.md (verify whether done).
- LP0: generate the visible language/device matrix from capability data.
  *Done when:* host, simulation, compile and silicon capabilities are separate, declared vs measured.
- LP1 follow-up: license evidence per toolchain component and hosted SDCC managed-install qualification.
  *Done when:* both are recorded and prohibited payloads are absent from bundles.
- LP2/LP3: MicroPython and Pyodide modes, then Pico C to firmware simulation to silicon with flash boot.
  *Done when:* Pico passes the acceptance program in Simulator and on hardware.
- LP4/LP5: evaluate Kaluma JavaScript on the Pico simulator; portable WASM only when a workload needs it.
  *Done when:* the Kaluma report is recorded, and an LP5 decision when a workload exists.

## Code runtimes and game export — [notes](notes/game-export.md)

- Hosted qualification of the first R1/R2/J1 console candidate and the JS console watchdog, incl. CSP.
  *Done when:* hosted CI is green on the candidate head (verify whether done).
- R1: persist source, projections and runtime target; fix or refuse wrong Python conversions in sb3-creator.
  *Done when:* reopen tests pass and floor division, augmented assignment, loop control convert or refuse by name.
- R3/R4/J2: selectable Pyodide and MicroPython runtimes and a shared versioned device bridge.
  *Done when:* modes are explicit with a browser matrix and blocks/Python/JS agree on device state.
- G2 export semantics incl. the Arcade profile; G3, G4, J4–J6 standalone packages.
  *Done when:* a differential corpus passes and each target has its own clean-machine evidence.

## Academy and guided lessons — [notes](notes/academy.md)

- Validate every lesson the UI loads in one global test (UI loads 102, test covers 79).
  *Done when:* one test covers the full current count.
- Translation review and learner field testing for waves 1–7.
  *Done when:* the ledger's Translation and Field test columns read done for every wave.
- Confirm the Milestone 2 acceptance criteria hold on main.
  *Done when:* each links to a passing test or is listed open in the notes (verify whether done).
- Owner decides the Academy authoring format and content license (EDU-0).
  *Done when:* recorded in docs/ACADEMY-PLAN.md before any course asset ships.
- EDU-9a then 9b: three, then twelve canonical Python lessons on the minimum EDU contracts.
  *Done when:* the pilot counts are reached with browser, native and offline receipts.
- EDU-10 to EDU-13: full Python course, then a second-language pilot.
  *Done when:* the counts in docs/ACADEMY-PLAN.md are reached without an engine fork.

## Milestone 0: what we ship is correct — [notes](notes/milestone-0-correctness.md)

- Extend the electrical-equivalence oracle from the STC12 buzzer bench to all 1,034 circuit variants.
  *Done when:* the gate solves every variant, a broken one turns it red, and the receipt names the denominator.
- Run extension conformance in CI for every gallery device family with no silent skip.
  *Done when:* it fails loudly where it cannot run (verify whether done).
- Close lesson review debt: Wave 7 and its defects, `languages-pins-peripherals`, `machines-gates-registers`; reconcile "27 of 79 unreviewed".
  *Done when:* no open wave is older than the newest shipped one (verify whether done).
- Work the open defects in docs/WAVE-OPEN-DEFECTS.md (D12, D-SMOKE1, D-EMU-BP1–3, D-CORPUS1, D-FIRSTLOAD1, D-METHOD1, D26, others in the notes).
  *Done when:* each is fixed with a gate or has a written decision there.
- Owner decides labelled non-defects D13, D22, D30 and `75-battery-tester`.
  *Done when:* each decision is recorded in the notes.
- Corpus residue: `cNum` truncation warning, assert-physics `current` and 42 unknown kinds, pin polarity, 24 uncomparable current claims.
  *Done when:* each has a mutation-proven gate or a decision, and zero unknown-kind skips remain.

## Product milestones and release sequence — [notes](notes/product-milestones.md)

- Milestone 3, product identity: first-screen story, site/README/About copy, captioned App Store screenshots.
  *Done when:* every Milestone 3 acceptance criterion in the notes is met.
- Milestone 4, representation switching: selection correspondence and a Blocks/Code/Python/JS round-trip corpus.
  *Done when:* all four acceptance criteria pass in CI.
- Scope Milestone 5 (one run and debug model) into tasks.
  *Done when:* the notes hold a task list with acceptance per task.
- 68000 serial SBC (bw-board #818) to the acceptance bar; owner decides on asking for `SingleStepTests/680x0` permission.
  *Done when:* every 68000 acceptance bullet passes, and the decision is recorded.
- Reconcile the three historical-priority tracks (bwcx refresh, FPGA canvas, Tang Nano USB id) with LANES.md.
  *Done when:* each is in HISTORY.md or has a live owner (verify whether done).

## Hardware, debugger and the 8086 tier — [notes](notes/hardware-debugger.md)

- Flasher ESM package (§3.6 F1–F4): extract it from stc-compiler, adopt in Lite, retire both `flasher.js` mirrors and `sync-flasher.mjs`.
  *Done when:* both consumers import it with identical flash transcripts and the mirrors and pin are gone.
- Owner decides the 8051 checkpoint ABI and the W65C02 cycle provider (JSMoo).
  *Done when:* both decisions are recorded with their receipts.
- Re-measure debugger surface coverage (§3.1) against Milestone 5.
  *Done when:* the notes list surfaces lacking run control, or §3.1 is closed as subsumed.
- M68K0: Moira WASM feasibility build in CI with pinned hash and receipts.
  *Done when:* receipts are recorded and a wrong hash fails closed.
- Tang Nano 20K: identify the USB-JTAG bridge; TN3 refuses GPL cores by name.
  *Done when:* the bridge is in docs/TANG-NANO.md and the refusal is tested.
- 8086 and circuit follow-ups: `pc84-led-herz` rail short plus a static check, `ne2000.js`, divergence files, asm symbols in the disassembler; 74-series example wave once its gates clear.
  *Done when:* each is done or recorded as blocked in the notes (verify whether done).

## Standing debt — [notes](notes/standing-debt.md)

- Wire the RCX extension to call `runtime.rcxDownload`.
  *Done when:* the pin moves into Lite and a test drives blocks through the hook.
- `generateNQC(project)` in sb3-creator with refusal by name for NQC limits.
  *Done when:* it returns `{ok, nqc, reasons}` with refusal tests for the limits.
- Wire the Robot Lab virtual transports into `sim-lab-pane.jsx`.
  *Done when:* the six files leave KNOWN_DEAD in `test/no-dead-overlay-modules.test.mjs`.
- Localize the Code route labels (§4.13).
  *Done when:* German shows translations and the three entries leave the i18n exemption sets.
- Schematic electrical-equivalence gate (§6).
  *Done when:* schematic connectivity is compared with the solved netlist across the corpus.
- Give the unowned vendored leaves of §4.3/§4.4 and the Sim Lab leftovers an owner or decision.
  *Done when:* each is recorded, wired or removed.

## Costume designer and GUI layout — [notes](notes/gui-layout.md)

- Owner decides whether restoring the collapsed stage strip uses the `FIT` width instead of the `m` share.
  *Done when:* recorded in the notes, and if FIT, `npm run probe:layout -- --report` shows it.
