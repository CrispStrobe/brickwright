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

- Work the 27 failing full-matrix rows (337 cases; largest: 153 SPIKE `.ldr` models, Electron gallery on other profiles). Heavy runs on Colab CPU, stopped afterwards.
  *Done when:* each row is fixed or carries a written decision.
- Get main's Build (permissive base) to a completed green run (none since 77d78cfc5; two flaky waits in `scripts/lib/sim-lab-measurement-experiments-gate.mjs`).
  *Done when:* one push run on main completes green.
- Owner decides: `i80386-hdd-gui-actual` and `i80386-freedos-interaction-fixture` Linux-only; Tauri audit vs cargo lock; media for PDP-11 V7, G-Pascal, CPC 6128, pico-usb; steam-train hiss flicker.
  *Done when:* the owner has decided each, recorded in the notes.

## Main green, CI and deploy — [notes](notes/ci-deploy.md)

- Handoff T4–T8 (docs/HANDOFF-2026-12-11-MAIN-GREEN.md): P21 blocking again, new circuit not inheriting the previous clock, device reset audit, census drift, Robot Lab speed wait.
  *Done when:* each meets its definition of done in the handoff doc.
- Get main's CrispBASIC production step green: the scripts after `verify-code-machine-profile-regressions` (list in the notes).
  Owned by branch `fix/main-red-crispbasic-routes`.
  *Done when:* every workflow on main is success or skipped, each fix saying whether product or script changed.
- Stage extension for the machine-bus blocks (VIA, VDP, AY, memory, ACIA, CRTC, input buffer), driving the cw-board chip models in the example's circuit.
  Owned by branch `feat/stage-machine-bus` ([claim](lanes/2026-12-19-stage-machine-bus-extension.md)).
  *Done when:* `w65c02-music-workstation` and `z80-text-terminal` run in the real-VM gate and their `compileOnly` marker is gone upstream.
- Fix main's reds left after #2887: the "BrickWright Project" title and ADC point-mode timeout in `scripts/verify-circuit-ux.mjs`, stale translations in the deploy manifest step, and any Build leftover.
  Owned by branch `fix/main-red-followup` ([claim](lanes/2026-12-19-main-red-followup.md)).
  *Done when:* main's Build and deploy complete green, or each remaining red has a written owner decision.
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

## Game Boy integration — [notes](notes/game-boy-integration.md), [emulator packaging](docs/REUSABLE-EMULATORS.md)

- GB-1: qualify a pinned DMG core in reusable native and WASM packages, with fast startup and audited replacement firmware.
  *Done when:* the same authored ROM has matching native and WASM receipts for both documented boot modes and the artifact manifest has complete provenance.
- GB-2: wire cartridge loading, Controller widgets and the machine debugger for DMG.
  *Done when:* Media Lab and local cartridges load, play, hit a breakpoint, step, stop and switch cleanly in headless Chromium and one desktop package.
- GB-3: qualify a named CGB revision and its DMG compatibility mode with Mooneye and Acid2.
  *Done when:* checked-in DMG and CGB model/boot matrices record passing native and WASM receipts for each advertised capability and explicit exclusions.
- GB-4: add RGBDS ASM and GBDK C cartridges, then qualify each generated-C authoring profile separately.
  *Done when:* each advertised route builds an authored ROM and demonstrates display, input and sound in Controller with route-specific regression coverage.
- GB-5: qualify native GBA as a separate ARM/Thumb machine, BIOS and cartridge lane.
  *Done when:* the approved supplier package and independently tested boot modes run an authored ARM/Thumb cartridge in Controller with native and WASM evidence.

## Native graphical applications, NES/Amiga, LLVM/WASM — [notes](notes/native-apps.md)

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

## 386 machines — [notes](notes/386-machines.md), [wired tasks](docs/BREADBOARD-ROADMAP.md#bb-pc)

- Wire PIC and PIT register access and timer output, then interrupt acknowledge and bus ownership (W386 milestones).
  *Done when:* those milestones are qualified by lessons running on the edited circuit.
- Compare accelerated wired execution with clock stepping; drive ISA, DOS and protected-mode exercises from the circuit.
  *Done when:* a parity check passes and those lessons use circuit-driven I/O.
- Adopt the bw-board functional PC worker in Machines/Controller; qualify boot, pause, Stop, reset, keyboard, mouse, debugger stops, floppy export.
  *Done when:* the pin includes the worker and each interaction has a passing check.
- Prototype Tiny386 as functional PC backend; evaluate ao486 (W386-14) as an RTL target.
  *Done when:* benchmark and DOS/ELKS results for browser and native are in the notes, and the ao486 evaluation is recorded.

## Shared Code IDE, profiles and qualification — [notes](notes/code-ide.md)

- Work docs/ROADMAP-2026-12-12-TESTING-FEEDBACK.md (A1–A4, B1–B8, C1–C3, D1–D3, E, F).
  *Done when:* every task there meets its definition of done.
- IDE-04 to IDE-08 per docs/CODE-IDE-ROADMAP.md (the Python/Skulpt provider from #2636 is on main via #2687).
  *Done when:* each stage meets its gate.
- Close the source-debug gaps in lanes/2026-12-06-source-debug-gaps.md (hosted compile endpoints, Cowgol line info, KIM-1 BASIC, Xtensa line tables), and add line debugging for JavaScript, Logo, CrispBASIC WASM and Pascal-P5.
  *Done when:* each route steps through source in the hosted app with a passing check.
- Qualify every advertised Code profile route (Run, green flag, Stop, output, second run, switch) per docs/LANGUAGE-DEVICE-MATRIX-PLAN.md.
  *Done when:* each profile's record lists passing evidence or a named pending supplier or media item.
- Blocks conversion: BASIC GPIO/LCD, Circuit operation blocks, and per-direction conversion for ACK BASIC/Pascal, Logo, Cowgol, JS, MicroPython, ASM, NQC.
  *Done when:* each enabled direction has a round-trip test and unsupported operations give preserving diagnostics.
- ELKS DeSmet C: reproduce the publisher tools from identified source; qualify the library and output persistence.
  *Done when:* binaries match and a prepared image passes both checks.

## Electron in Code and the Examples gallery — [notes](notes/electron.md)

- Qualify the hosted editor against the deployed compiler: mixed BASIC/6502 debug, cancellation, project replay.
  *Done when:* one hosted check passes all three.
- Physical and ROM checks: EGallery-03 timing and key scans, BASIC II tours with local ROMs, BIORHYTHMS default, PicoBB terminal on a board.
  *Done when:* results are recorded in the Electron docs named in the notes and the BIORHYTHMS decision is made.
- CPC follow-ups: help/editor states, GRID stamps, German SOLVER gap, faster CLOCK start.
  *Done when:* each has a recorded result in docs/ELECTRON-CPC-LAYOUT.md.
- Answer the open historical-comparison questions (scoring, controls, timing, teaching).
  *Done when:* each in docs/ELECTRON-HISTORICAL.md is answered or closed.

## Retro machines: CPC, C64, Spectrum, Bill Shen — [notes](notes/retro-machines.md)

- Re-land or drop the retro follow-ups closed unmerged: #2647 (re-vendored CPC/C64 ROMs by script and more; closed 12-12) and #2639 (Electron starter BASIC programs; closed 12-11). Neither head is on main.
  *Done when:* each change is on main through a new PR, or recorded in notes/retro-machines.md as dropped with a reason.
- Finish CPC 6128/C64 tasks T-B3 to T-H2 in docs/RETRO-MACHINES.md, and Spectrum TZX/snapshot intake.
  *Done when:* each meets its definition of done there and in lanes/2026-12-06-spectrum-picker-tape-snapshot.md.
- SHEN-0/1: Z80ALL provenance contract, then a bw-board engine (banking, video RAM, PS/2, VBlank IRQ).
  *Done when:* the contract exists without upstream asset intake and own fixtures pass with no Z80 regression.
- SHEN-2/3: owned firmware with CF/ATA cold-booting CP/M 2.2; adopt the pin in Machines, Code and the debugger with EN/DE examples.
  *Done when:* persistence checks pass without host BDOS shortcuts and examples have browser, native and offline receipts.
- SHEN-4 to SHEN-6: a drawn Z80ALL circuit lesson, then expansions and follow-on machines, each under its own revision contract.
  *Done when:* each has its own provenance gate, tests and fidelity label.

## Breadboard computers and laboratory projects — [notes](notes/circuits.md#breadboard-computers-and-instruments), [tasks](docs/BREADBOARD-ROADMAP.md)

- P0 · Publish TTL-01–02, MUSIC-01–02 and Z80-01–02 using the checked supplier revisions.
  *Done when:* the seated stack and CALL/RET, playable music and text terminal examples pass their positive and broken-wire checks after reopening.
- P1 · Deliver interchangeable Z80 cards, matrix and tile displays and EEPROM programming.
  *Done when:* a verified image boots a second circuit, the edited card map resolves the serial conflict and the display tests pass.
- P2–P3 · Qualify the 8088, 68000, ELF, 8-bit and banked computers, programmable TTL trainer and [laboratory projects](docs/BREADBOARD-LABS.md) per task.
  *Done when:* each corresponding task has a reproducible measurement or guest trace and a discriminating failure case.
- P4 · Complete the remaining processor, lab and graphics tasks and compare wired logic with exported HDL.
  *Done when:* each named design passes its own reference and fault tests, and FPGA-03–05 record synthesis, trace parity and hardware results separately.

- Retrocomputer/console breadboards · RB-P0–P5 · deliver the [strict permissive profile and machine tasks](docs/BREADBOARD-ROADMAP.md#retrocomputer-and-console-breadboards) across Brickwright, bw-board, bw-circuit-ui and bw-parts. Prioritize Spectrum, CPC and C64; then MSX1/SG-1000, VIC-20, NES, Atari 2600, Master System, Game Boy/Color, Apple II and Amiga as their dependencies qualify.
  *Done when:* each machine meets its own original-ROM, wiring/fault, debugger and delivery DoD, and the RB-LIC gates establish the full required permissive dependency/asset/tool chain, including remediation of current MPL packages. Track independently qualified simulation and hardware claims.

## Circuits, instruments and CrispLib peripherals — [notes](notes/circuits.md)

- Publish the micro:bit V2 Circuit gallery on the qualified LabWired pin; open all five mixed-bus cards on a combined release deployment.
  *Done when:* each card shows `BUS OK` and drives MAX7219 and SSD1306 on the served revision.
- Make the package record board, compiler, CrispLib and image revisions; reconcile open Circuit PRs (ACK #324, CrispLogo #88) in dependency order.
  *Done when:* the inventory lists the four revisions and `vendor-pins.json` resolves to published commits.
- Finish hosted gallery qualification: ESP32-S3 flash and S040 replays with provenance manifest; rerun the LLVM navigation job (run 49083618738 failed).
  *Done when:* both replays pass with recorded hashes and the job succeeds.
- Qualify the next CrispLib driver batch (environmental sensor, buffered SSD1306, timed actuator) in five languages; make the three skipped STC cases run.
  *Done when:* recorded in docs/CRISPLIB-CIRCUIT-QUALIFICATION.md and the STC cases pass instead of skipping.
- Older campaign residue: the causes of the four failed gates in Build 40869128682 (from the retained originals), the profiling-build initial-JavaScript byte guard, and reconciliation notes on the closed PRs #1515, #1516, #1517 and #1538.
  *Done when:* docs/CIRCUIT-INSTRUMENT-REGRESSION.md names a cause per failed gate (or the owner closes them as superseded by green Build 41735633603), a hosted run shows the byte guard failing on growth, and each closed PR names its landing.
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
- Finish BW-PAS-04, 05 and 06 (stepping, per-artifact export, examples, capability matrix).
  *Done when:* each meets its stated condition and `npm run gen:matrix:check` passes.

## Logo — [notes](notes/logo.md)

- CL04: qualify the Logo Code/Controller route (authored source, console, turtle, save/reopen).
  *Done when:* edited Logo runs with both outputs, survives reopen, and Berkeley Logo launch does not regress.
- CL05: source stepping through the shared IDE adapter.
  *Done when:* stepping, breakpoints, Stop/reset and nested-procedure tests pass.
- CL06/CL09: SDL desktop turtle and console/SDL and offline web bundles; CL07 device callbacks.
  *Done when:* the first native host and the bundles pass their launch tests, and one board passes in simulation.
- CL00/CL08 admission and jslogo comparison; CL10–CL12 JS, C99 and bytecode profiles; CL13 EN/DE lessons.
  *Done when:* each meets its condition in docs/LOGO-LANGUAGE-PLAN.md.

## Languages across Simulator and silicon, ACK — [notes](notes/languages.md)

- ACK runtime receipts: rerun the eight-cell matrix on a bw-board that contains the DOS handle fix (cw-board #792), and fix or refuse Pascal/DOS86 (exit 103) and ACK BASIC/CP/M (`TRAP!`).
  *Done when:* docs/ACK-LANGUAGE-PLAN.md has a passing run receipt for every pair the service offers, and the service refuses by name any pair without one.
- LP0: generate the visible language/device matrix from capability data.
  *Done when:* host, simulation, compile and silicon capabilities are separate, declared vs measured.
- LP1 follow-up: license evidence per toolchain component and hosted SDCC managed-install qualification.
  *Done when:* both are recorded and prohibited payloads are absent from bundles.
- LP2/LP3: MicroPython and Pyodide modes, then Pico C to firmware simulation to silicon with flash boot.
  *Done when:* Pico passes the acceptance program in Simulator and on hardware.
- LP4/LP5: evaluate Kaluma JavaScript on the Pico simulator; portable WASM only when a workload needs it.
  *Done when:* the Kaluma report is recorded, and an LP5 decision when a workload exists.

## Code runtimes and game export — [notes](notes/game-export.md)

- Qualify the owned JS console and watchdog beyond the server browser: the deployed site's CSP and the native WebViews.
  *Done when:* a check against the deployed site passes the 16 CSP cases, and the console journey passes on each native WebView target.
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
- Milestone 2 acceptance: add a test that every starter journey has at least one lesson, and show `test/guided-lesson-session.test.mjs` (per-version progress and Reset) passing in a green hosted unit run.
  *Done when:* both tests pass in one hosted run on main.
- Owner decides the Academy authoring format and content license (EDU-0).
  *Done when:* recorded in docs/ACADEMY-PLAN.md before any course asset ships.
- EDU-9a then 9b: three, then twelve canonical Python lessons on the minimum EDU contracts.
  *Done when:* the pilot counts are reached with browser, native and offline receipts.
- EDU-10 to EDU-13: full Python course, then a second-language pilot.
  *Done when:* the counts in docs/ACADEMY-PLAN.md are reached without an engine fork.

## Milestone 0: what we ship is correct — [notes](notes/milestone-0-correctness.md)

- Extend the electrical-equivalence oracle from the STC12 buzzer bench to all 1,034 circuit variants.
  *Done when:* the gate solves every variant, a broken one turns it red, and the receipt names the denominator.
- Close lesson review debt: Wave 7 and its defects, `languages-pins-peripherals`, `machines-gates-registers`; reconcile "27 of 79 unreviewed".
  *Done when:* docs/LESSON-REVIEW-WAVE-7.md records zero open defects (each fixed or decided), the two lesson re-checks are recorded, and the notes state the current unreviewed count in place of "27 of 79".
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
- Join the 8086 assembler's `symbols` to the disassembler's `labels`, so a learner's `delay_loop:` shows by name rather than as an address.
  *Done when:* a test assembles a labelled program and the disassembly shows the label.
- 74-series example wave: blocked on Milestone 0's review-debt rule (Wave 7 still open) and the bw-board gate-delay enablers.
  *Done when:* the gates are clear and the wave is authored, or the owner drops it.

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

## Next wave: Instruments, HIL, ESP32/Wi-Fi/BT, Web Serial, MCP & `cw-*` rename

- **HIL-RCONTROL — Live simulator JSON-RPC bridge & `sim load` CLI:** Expose a local WebSocket/IPC control API (load firmware, pause/step/reset, read/write pins & part controls, query scope/meter, dump memory) and a CLI command for external IDE upload and automated lab grading.
  *Done when:* an automated Playwright/Node harness drives a live session end-to-end via the RPC API (upload HEX/ELF → toggle input → assert LED/UART/scope reading).
- **HIL-PTY-GDB — Host PTY UART bridge & local GDB RSP server (desktop/Tauri):** Allow simulated MCU UARTs to bind to a host PTY/TCP port and expose a GDB Remote Serial Protocol stub over the existing debug adapters.
  *Done when:* a host serial test client exchanges bytes with simulated firmware over PTY and GDB attaches, sets a breakpoint, and inspects registers on STM32/RV32/AVR.
- **MCP-READONLY — Read-only local/CLI MCP server:** Expose a zero-key, read-only MCP subcommand letting external coding assistants query part pinouts/footprints, `LANGUAGE-DEVICE-MATRIX.md`, circuit SPICE/DRC diagnostics, and CLI measurements.
  *Done when:* MCP tool calls return structured part metadata, netlist diagnostics, and measurement JSON with zero external network calls.
- **CIRCUIT-PREFLIGHT — Plain-language pre-flight Circuit Check & stress indicators:** Elevate operating-point checks into instant plain-language warnings (missing LED current-limiting resistor, rail short, 3.3V/5V logic-level mismatch) plus optional visual overcurrent stress and battery-life estimation.
  *Done when:* faulted breadboard fixtures surface exact human-readable warnings with pin/component names before and during simulation.
- **WEBSERIAL-UNIFIED — Zero-install Web Serial flasher across MCUs:** Extend the DOM-free flasher ESM package to support one-click browser Web Serial flashing for `esptool` SLIP (ESP32/S3/C3) and `stk500v1` (AVR) alongside STC 8051 and Pico UF2.
  *Done when:* protocol unit tests verify SLIP/STK500 framing and checksums against mock serial streams.
- **ESP32-WIFI-BT-UI — Surface `CrispStrobe/esp32sim` Wi-Fi AP, Live Network/pcap & Virtual BT/BLE in UI:** Wire `CrispStrobe/esp32sim`'s `BwBoard`, virtual 802.11 AP/Network inspector, and `Esp32BtAirAdapter` (`ble:adv` / `ble:gatt` / `btc:rfcomm`) into the Circuit & Debugger panes (keeping external host networking gated by `BW_REMOTE_CODE_POLICY`).
  *Done when:* an unmodified ESP32 bridge firmware boots in Wasm, advertises over `air.js`, and exchanges packets with a virtual hub offline.
- **PART-WIZARD — Custom simulatable component wizard:** Guided part creator (SVG footprint + pin roles + SPICE subcircuit or sandboxed behavioral model), exportable inside `.sb3`.
  *Done when:* a user-authored part round-trips through `.sb3` save/load and simulates cleanly on a breadboard.
- **CAD-ENCLOSURE-STL — Board-aware 3D enclosure / mount STL export:** Generate a parametric 3D-printable tray/case with port and screen cutouts from active Circuit board/display/button coordinates.
  *Done when:* exported STL passes manifold/watertight validation with cutouts matching board footprint dimensions.
- **ROBOT-MATS — Robot Lab challenge mats & multi-run telemetry overlay:** Selectable challenge mats (line-follower, obstacle course, mission scoring) with A/B run comparison overlays in Time Plot.
  *Done when:* two recorded runs overlay cleanly in Time Plot and deterministic mat scoring passes in CI.
- **EDU-TRAINER — All-in-one university trainer preset & PID/protocol lab wave:** Locked trainer-board circuit preset (MCU + mux 7-seg + 4x4 keypad + 16x2 LCD + `thermal_plant` + buzzer) with 5 bilingual EN/DE guided labs.
  *Done when:* all 5 lab circuits pass automated functional checks across English and German locales.
- **SPICE-PARITY-UI-MCP — Full SPICE3 / Analog IC Solver Parity in Circuit Lab & MCP:** Wire `bw-board`'s SPICE3 parity wave (`SPICE-AC-COMPLEX` native complex sparse LU, `SPICE-TRAN-TRAP` trapezoidal + adaptive timestep transient, `SPICE-SOURCES` `E`/`G`/`H`/`F`, `SPICE-PARASITICS` cap ESR/ESL & inductor DCR/core-loss, `SPICE-VDMOS`, `SPICE-BSIM3` `LEVEL=49`, `SPICE-BATCH-MOS`, `SPICE-DECK-PARSER` `.subckt`/`.lib`/`.include`/`.param`, `SPICE-DIAG-STREAM`, and `SPICE-PARITY-100`) into CrispWright's Circuit Lab (SPICE `.cir`/`.sp` deck import, Bode/transient controls, `.measure` readouts) and `scripts/crispwright-mcp.mjs` (`spice_validate`, `spice_simulate`, `spice_measure` returning typed diagnostics with node/element IDs).
  *Done when:* vendor `.subckt`/`.lib` SPICE decks import and simulate offline in Circuit Lab and MCP with `ngspice`-verified parity across the 100-circuit benchmark suite.
- **AGENT-COEDIT-LINT — Live agent presence, Activity log & schematic drawing-quality linter (`check_drawing`):** Show a live presence banner, cursor highlight, and Activity log when MCP/control API edits an open schematic; add file-locking/conflict detection for concurrent headless runs; and enforce a schematic drawing-quality linter (`check_drawing`) rejecting placeholder boxes, label-only spaghetti, and wire-through-pin shorts with actionable fixes.
  *Done when:* headless MCP edits surface live presence/Activity entries, concurrent edits detect conflicts cleanly, and `check_drawing` catches and reports layout defects deterministically.
- **MCP-CARDS-BUDGETS — MCP rich visual cards, async long-run tasks & resource budgets:** Attach compact schematic/plot preview payloads to MCP tool responses for capable clients, expose async task status/cancel endpoints for long analyses (Monte Carlo/FMEA/corner sweeps), and enforce `--max-memory` / `--timeout` budgets with actionable error hints.
  *Done when:* long-running MCP analyses report progress and cancel cleanly, and budget-exceeded runs exit with structured diagnostics instead of OOMing.
- **MCU-SYNC-BREAKPOINTS — Synchronized circuit-wide MCU breakpoints & pin-map HAL export:** Allow line breakpoints in MCU code to freeze the entire analog/digital circuit solver at the exact instant (with Step/Continue/Variables inspection), overlay color-coded live pin states (`HIGH`/`LOW`/`Hi-Z`/`PWM`/`ANALOG`) on MCU symbols, and export starter pin-map/HAL code directly from schematic wiring.
  *Done when:* hitting a breakpoint in AVR/RP2040/STM32/ESP32 firmware freezes analog node voltages and scope traces in lockstep and resumes cleanly on Continue.
- **PARITY-TIERS-LIVE — Tiered verification harness & live-vs-batch solver parity gate:** Organize analog/mixed-signal verification into quick/pre-release/full tiers with JSON/HTML reports explicitly separating SPICE-reference parity from closed-form/datasheet checks, and add a CI gate verifying live-engine frames match batch transient results.
  *Done when:* tiered verification produces deterministic JSON/HTML reports and the live-vs-batch gate passes across reference RC/RLC/nonlinear fixtures.
- **MODEL-PROVENANCE-CMP — Component model provenance badges & side-by-side model comparator:** Track datasheet verification status (`verified`, `datasheet-corrected`, `unverified`) and extracted key specs (GBW, slew rate, `Rds(on)`, `Vf`) per part model, with a picker dialog plotting 2–3 candidate models' curves and specs side by side before assignment.
  *Done when:* part picker displays provenance badges and renders live overlaid comparison curves for at least 2 candidate transistors/op-amps.
- **RENAME-CW — Final repository & package prefix rename (`Brickwright` → `CrispWright`, `bw-*` → `cw-*`):** After active release and feature waves settle, rename GitHub repositories (`brickwright` → `crispwright`, `bw-board` → `cw-board`, `bw-circuit-ui` → `cw-circuit-ui`, `brickwright-bridges` → `crispwright-bridges`, etc.), update package prefixes/imports/pins/CI paths atomically in one coordinated sweep, and verify all tests and distribution channels stay green.

