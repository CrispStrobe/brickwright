# Circuits, instruments and CrispLib peripherals — notes

Detail for the `circuits` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- Publish the micro:bit V2 Circuit gallery on the qualified LabWired pin and check both benches in all five CrispLib consumers through the installed Circuit Editor.
  *Done when:* installed Circuit Editor opens both micro:bit V2 benches for all five consumers with correct output; the gallery entry ships and its result is linked from docs/CRISPLIB-CIRCUIT-QUALIFICATION.md.
- Make the installed package record board, compiler, CrispLib and image revisions; align gallery and per-device docs with the completed native cells.
  *Done when:* package inventory lists those four revisions per image, and gallery cells match per-device documentation one-to-one; remaining five-language native cells listed as open.
- Reconcile open Circuit PRs (incl. ACK #324, CrispLogo #88) with current main, rerun qualification on merge candidates, and merge to main in dependency order.
  *Done when:* superseded duplicates closed, merged revisions recorded, and Brickwright app/compiler/provider/firmware pins in vendor-pins.json resolve to published commits matching the package inventory.
- From a clean checkout of the published Brickwright revision, follow every CrispLib README Circuit peripheral link and redo the offline firmware round trip plus five-language hosted regressions.
  *Done when:* each link's APIs/coverage/examples/build guide match published sources, round trip and regressions pass, and merged revisions plus results are recorded.
- Finish hosted Circuit gallery qualification: repeat ESP32-S3 flash and S040 display/touch replays with hosted provenance manifest and pinned Chromium; rerun LLVM navigation job with a working asset transfer.
  *Done when:* both firmware replays pass in the combined release run with recorded hashes, and the published LLVM navigation job succeeds (previously failed run 49083618738).
- Run one combined release build, confirm the served app revision, and open all five mixed-bus micro:bit V2 Circuit cards on that deployment.
  *Done when:* each card loads schematic and native firmware, reports `BUS OK`, and updates the MAX7219 matrix and SSD1306 display on the deployed revision.
- Qualify the next CrispLib Circuit driver batch: register-oriented environmental sensor, SSD1306 with bounded image buffer, and a timed actuator or pulse input, in all five languages.
  *Done when:* each device passes the five-language host-driven browser matrix with Stop/failure checks and observable device readout, recorded in docs/CRISPLIB-CIRCUIT-QUALIFICATION.md.
- Supply an emu8051 build and prebuilt HEX inputs so the three skipped STC firmware headless cases run; then do the first physical-board comparison for a driver slice.
  *Done when:* the three STC cases pass headless instead of skipping, and one physical-board replay matches the golden input/output of the pin-driven circuit test (verify whether done).
- Reconcile PR1516/1515/1517/1538 as integrated through the PR1536 landing and finish the four campaign documents of lanes/2026-10-26-reference-qualified-instrument-campaign.md.
  *Done when:* each original PR carries a reconciliation note and the four campaign documents record PR1536 as the landing (verify whether done).
- Verify that the PR1536 circuit/editor integration is actually deployed: guarded production deployment, live version endpoint and a live GUI journey.
  *Done when:* the live version endpoint reports a main SHA that contains the PR1536 merge and an actual live GUI journey is recorded in the handoff (verify whether done).
- Complete FPGA flag-on browser acceptance and the unchanged profiling-build byte guard for the combined circuit/editor head.
  *Done when:* hosted FPGA flag-on job and profiling-build byte guard pass on a recorded main head (verify whether done; main Build41735633603 FPGA surface job succeeded).
- Find the causes of the failed gates in the full Build 40869128682 (Machine Loader, Circuit UX, Code chrome/Controller/Instruments, CPX circuit) using the retained originals only. Do not rerun the consumed study.
  *Done when:* docs/CIRCUIT-INSTRUMENT-REGRESSION.md names a cause per failed gate, or records it as undetermined, citing the retained original logs.
- Adopt CUI S040 Stop/restart fix (CUI PR135, `9d7a9a26`) in Lite via existing PR1622: resolve 26 conflicts, qualify one package/lock update and firmware-to-screen GUI journey.
  *Done when:* PR1622 (or successor) merged with green hosted checks, installed package identity recorded and the S040 consumer firmware journey passes.
- Owner chooses the next circuit priority. Candidates: a bounded authored analogue reference study, capture rearm attribution, long passive 5,000-point watch design, LM741 supply/bias physics, static-asset provenance refresh, census redaction of assignment-prefixed paths.
  *Done when:* decision recorded in notes and a lane claim opened for the chosen item.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Circuit peripherals for CrispLib consumers

Use the [CrispLib peripheral roadmap](https://github.com/CrispStrobe/CrispLib/blob/main/PLAN.md#circuit-peripherals-for-the-five-language-consumers) for the part inventory, driver order and provider acceptance. Brickwright owns authored circuit selection and persistence, runtime admission, clock/pin ownership, Controller and instrument readouts, and offline package adoption. The Circuit canvas uses bw-circuit-ui for part placement and terminal mapping and bw-board for the circuit and device state. Keep the driver's view of wires identical across the editor, instrument and runner.

### Native named CrispBASIC calls

The compact compiler can link the generated CrispLib signatures against
the selected native provider. The Circuit gallery has compiled motor,
LCD, OLED, and sensor examples for the qualified board profiles.
Code Editor → … → Export CrispLib firmware project downloads the edited
source, provider, board recipe, reference circuit, and the active schematic
when a circuit is open. Build with the selected local toolchain and Node.js.
In the original Code Editor project, choose **Load rebuilt CrispLib
firmware…** and select `build/crispbasic-result.json`. The loader checks
the current source, schematic, SDK and firmware before passing the image to
the board's native firmware loader. Export again after changing the source
or wiring. All 16 profiles have prior native build and replay evidence.
In-app firmware builds still need a compiler and linker with the selected
provider and board toolchain.
[Simulator qualification](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#editable-crispbasic-firmware-projects)

### Circuit delivery tasks

Start with the firmware round trip and the device coverage pages. Adopt
the new native profiles as their supplier builds qualify. [CrispLib device documentation and native provider tasks](https://github.com/CrispStrobe/CrispLib/blob/main/PLAN.md#circuit-delivery-tasks)

#### Load rebuilt firmware back onto the authored circuit

**Scope.** Extend the existing CrispBASIC firmware project export so a
locally rebuilt image can return to the same Brickwright project and
wired board. Reuse the current board adapters and native image loaders.
Keep the local toolchain as the build route for this milestone.

**Definition of done**

- [x] From the Code Editor, export the edited source, authored schematic, and selected board and provider identity. Save and reopen the project with its draft, wiring, target, and native firmware recipe. Check the returned image against its source and circuit revision. [Save and reopen evidence](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#import-a-local-build-onto-the-same-circuit)
- [x] Load the result through ordinary editor controls. Validate the board profile, format, address range or slot, and build identity as applicable to the profile. A malformed, mismatched, or stale result yields a specific diagnostic and preserves the active program and circuit. Cancel and Stop leave the board in the expected idle state.
- [x] Offer board-matched export recipes for the open schematic and keep detached reference exports available. Bind file selection and validation to the originating project. Exercise board and provider mismatches, malformed results, and cancelled reads. [Import checks](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#import-a-local-build-onto-the-same-circuit)
- [x] Check artifact loading against all 16 existing export profiles. In assembled offline Chromium, edit and rebuild an L293D motor program, an HD44780 LCD program and a TCS34725 sensor program, then load each returned image through the editor. Confirm the changed drive timing or direction at the bridge, the edited text on the LCD, and the edited sensor program's result against a measured simulated input.
- [x] A second edit and rebuild runs the new image on the same board. Headless replay confirms the resulting pin or bus behavior, and the UI agrees after Stop and project reopen.

[Existing export and native replay evidence](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#editable-crispbasic-firmware-projects)

#### Adopt qualified native AVR, micro:bit and STC89 firmware in Circuit Examples

**Scope.** Adopt AVR first, then take the qualified micro:bit and STC89
image sets independently. Reuse the wired fixtures and generated
schematic previews. Add a board and language choice only when the image
and its exact board route have passed their supplier replay.

**Definition of done**

- [x] Launch ACK EM BASIC and ACK Pascal L293D firmware from the Uno and classic Nano picker and rerun the three existing native consumers on both boards. [Production Chromium and headless replays](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-atmega328p-l293d-motor-control)
- [x] Run all five native SPI and I²C fixtures for MAX7219, MCP3008, BH1750, AS5600, and SSD1306. Open each card on Uno and Nano through the chip picker and verify the displayed output. [Production Chromium and headless replays](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-atmega328p-spi-and-i²c-peripherals)
- [x] Open the STC89 GPIO and L293D lessons for all five CrispLib consumers in Chromium. Verify each schematic and image, press the wired button, measure the LED state and motor phases, and confirm the motor enable drops on leaving Sim mode. [STC89 browser replay](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-stc89c52rc-gpio-and-motor-control)
- [ ] Publish the micro:bit V2 gallery with the qualified LabWired pin. Check both benches in all five consumers through the installed Circuit Editor. [Native build and replay results](https://github.com/CrispStrobe/CrispLib/blob/86a7ff9/docs/microbit-v2-circuit.md)
- [x] Compile and run native CrispLogo on STC89 through the same two gallery fixtures. [MCS-51 build and replay results](https://github.com/CrispStrobe/CrispLib/blob/40518af/docs/stc89-circuit.md)
- [ ] The installed package records board, compiler, CrispLib and image revisions. The gallery and per-device documentation advertise the same completed cells, and the wider five-language work remains tracked until its remaining native cells pass.

#### Publish the qualified Circuit work to GitHub main

**Scope.** Reconcile pending Circuit work with the current main branches and
resolve conflicts in the open CrispLib PRs. Publish supplier changes before
adopting their revisions in Brickwright. Run the affected checks locally
and group release changes into one hosted build.

The earlier browser round trip used bw-board `1732efc66d`,
bw-circuit-ui `723da73243`, and the CrispBASIC CLI `13dd4f8c`.
The refreshed package includes the current export inputs, and Circuit UI
`cc1ff08` supplies the STM32 LCD2004 face. Offline Uno and STM32F030
exports rebuilt and replayed on the pinned simulator.
[December 13 build results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#import-a-local-build-onto-the-same-circuit)

**Definition of done**

- [ ] Review the relevant open PRs and reconcile them with current main. Preserve concurrent changes, remove superseded duplicate work from the review set, and rerun qualification on the actual merge candidates.
- [ ] Merge the qualified changes to GitHub remote main in dependency order. Verify Brickwright's app, compiler, provider, and firmware pins resolve to the published commits and that the package inventory agrees with those versions.
- [ ] Open the public CrispLib README on main and follow every Circuit peripheral link. Check that the device APIs, coverage, examples, and build guide match the published sources. From a clean checkout of the published Brickwright revision, verify the packaged gallery and redo the offline firmware round trip and the five-language hosted regressions. Record the merged revisions and results.

#### Finish hosted Circuit gallery qualification

**Scope.** The previous hosted build reached the browser gates and reported
failures. The wired micro:bit V2 mixed-bus examples have separate simulator
receipts. [Hosted build](https://github.com/CrispStrobe/brickwright/actions/runs/49027466263) ·
[Wired replay and firmware hashes](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-microbit-v2-spi-and-i²c-peripherals)

**Definition of done**

- [x] Complete the local ESP32-S3 flash and ESP32-S040 display and touch
  replays on the pinned LabWired engine. Record the retained fixture and
  executing engine identities and the hashes Chrome observed.
  [Local browser evidence](../docs/ESP32-S3-4848S040-PLAN.md#local-browser-replay-on-labwired-71be0f25)
- [ ] Repeat both firmware replays with the hosted build's provenance
  manifest and pinned Chromium in the combined release run.
- [x] Refresh the CI step census from completed runs for the three new
  workflows. [Recorded observations](../docs/generated/ci-step-census.json)
- [x] Pass the wait census by replacing unconditional sleeps with observable
  conditions. The local census measured 195 sleeps overall and 106 in CI
  scripts, totaling 117,930 ms in those scripts.
- [ ] Rerun the published LLVM navigation job with a successful asset transfer.
  The published navigation check passed a local Chromium replay.
  [Local LLVM result](../docs/LLVM-WASM-ROADMAP.md#published-navigation-replay) ·
  [GitHub download failure](https://github.com/CrispStrobe/brickwright/actions/runs/49083618738)
- [x] Open and run all 25 native micro:bit V2 Circuit cards on the current
  pinned engine in local Chromium. [Gallery replay and simulator results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-microbit-v2-gallery-replay)
- [x] Replay the editable Circuit gallery and Code library in local Chromium.
  Check the chip and language picker, schematic artwork, visible PWM and Stop,
  both LCD lines on Nano and Pico, the Scratch stage filter, and the 8051 picker.
  [Gallery checks](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#circuit-gallery-chip-selection)
- [ ] Run one combined release build, confirm the served app revision,
  and open all five mixed-bus Circuit cards on that deployment. Each card
  loads its schematic and native firmware, reports `BUS OK`, and updates the
  MAX7219 matrix and SSD1306 display.

### Baseline and integration order

- Use the installed package and engine revisions as the replay baseline. The 25-card micro:bit V2 replay used Brickwright `94f2dc3c`, bw-board `8318abe`, bw-circuit-ui `cc1ff08`, CrispBASIC `f7c66b1a`, and LabWired `71be0f25`. Check [the current app pins](../vendor-pins.json) and [the engine synchronizer](../scripts/sync-labwired-wasm.mjs) before each new round. Qualify new supplier revisions in isolation against the same wired fixtures.
- Check active review work against current main before implementing a change. The earlier CrispBASIC compiler [#2320](https://github.com/CrispStrobe/brickwright/pull/2320), compact Logo [#2436](https://github.com/CrispStrobe/brickwright/pull/2436), and compact STC [#2284](https://github.com/CrispStrobe/brickwright/pull/2284) candidates are closed. Cowgol integration [#2441](https://github.com/CrispStrobe/brickwright/pull/2441) and CrispLib’s packed BCD [#27](https://github.com/CrispStrobe/CrispLib/pull/27) merged. Brickwright graphics recovery [#2731](https://github.com/CrispStrobe/brickwright/pull/2731) and guest media verification [#2732](https://github.com/CrispStrobe/brickwright/pull/2732) also merged. The parallel PyBadge and micro:bit graphics lessons [#2733](https://github.com/CrispStrobe/brickwright/pull/2733) and machine media preflight [#2734](https://github.com/CrispStrobe/brickwright/pull/2734) merged. [ACK AVR #324](https://github.com/CrispStrobe/ack/pull/324) and [CrispLogo MCS-51 #88](https://github.com/CrispStrobe/CrispLogo/pull/88) remain draft supplier changes. Record the merged supplier and installed artifact hashes for features that use them.
- Use the existing [CrispBASIC board host](../overlay/scratch-gui/src/lib/crispbasic-board-host.js) and [Circuit session](../overlay/scratch-gui/src/lib/crispbasic-circuit-session.js) for the first GPIO lesson. The portable GPIO profiles resolve one controller and explicit logical pads. The host currently admits digital output, input and toggle, with solved electrical readback and explicit whole-millisecond simulation time. ADC, PWM, interrupts and microsecond capture need additional qualified capabilities. Start with Uno LED plus button and publish trace, circuit source, program source and an unavailable-pin fixture.
- For ACK BASIC, ACK Pascal and Cowgol, use the existing EM22/EM44 console and provider-link machinery as the execution baseline. Prototype a single explicit EM-to-Circuit binding using the same clock/session and no guest access outside admitted pins. Keep console profiles available as console profiles. Prove worker stop and a missing-host diagnostic before enabling the binding for a second frontend. For CrispLogo, use a qualified interpreter/compiler adapter or the compact EM route once its runtime ships and demonstrates the same contract. Keep compiled firmware and host-driven execution separately selectable.
- Expand Circuit parts one device at a time. First extend the existing catalog/engine contracts with the variant's netlist and wiring case, then use an existing example or publish a minimal editable fixture. Require the device's observable state in Controller or instruments to respond to the executed program. Add a sidebar entry only where it improves discoverability and wire placement is proven. Coordinate terminal art updates with bw-parts.

The first replay uses the existing Pico button circuit and Uno zoetrope circuit.
The Pico filters bounce and drives GP15 after three samples. The Uno GPIO
lesson exercises both motor directions, coast and brake on the bridge.
The [packaged runtime test](../test/crispbasic-integration/circuit-peripherals.test.mjs)
checks actual current, signed shaft speed, pin order and cleanup. Both lessons
also ran in loopback-only Chromium with the pinned engine and interpreter.
The software PWM lesson passed in loopback-only Chromium with 32 measured
D9 edges and bridge release. The packaged runtime suite compares average
motor speed with a separate 25%-only run and checks 0%, 100%, invalid duty
and Stop. The five-language Uno route below extends this initial CrispBASIC evidence.

### First five libraries qualified

The host-driven Uno route passes all 25 library and language combinations
in loopback-only Chromium. The qualification uses the packaged compilers,
the application run adapters and the electrical solver. It also checks
Stop during both PWM and I²C in all five consumers, missing pull-ups,
and the EM instruction limit. The supported browser route uses EM44 for
ACK BASIC, compact CrispLogo, Cowgol and ACK Pascal and the restricted
BBC BASIC WASM interpreter for CrispBASIC.
[Execution record](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md)

### Second five libraries qualified

DS3231, MCP4725, AT24C02, MAX7219, and MCP3008 pass in the same five
languages. The new route uses combined I²C and SPI mode 0 and adopts the
MCP3008 timing correction in bw-board `a334bedb`. The two batches now
have 50 browser matrix cells and 26 additional cancellation and failure
checks. Retain the single-byte transport for the existing GPIO expander
and LCD. [Second-batch execution record](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#second-five-library-batch)

The next candidates are a register-oriented environmental sensor, SSD1306
with a bounded image buffer, and a timed actuator or pulse input.
Physical boards and additional execution models have separate replay
requirements.

### Simulator acceptance

| Layer | Use and evidence |
| --- | --- |
| Headless board | Drive `BoardImpl` against the authored netlist using pin states and deterministic nanosecond time. Check voltages/levels and device outputs. The mixed-signal solver in `mna.js` and device registrations provide external circuit behavior. Use device controls to set environmental inputs and inspect resulting pins or visible state. For analog comparisons, use closed-form cases or the existing ngspice oracle where the deck represents the circuit. |
| Host-driven Circuit | Begin with the existing portable GPIO profile. Preserve session serialization, clock lease and pin cleanup on Stop, edits, reset, power change and competing owners. Add a trace with time, logical pin and edge/sample, plus independent device readout. For I²C/SPI/timed devices, measure edge order and granularity and use bounded timeouts. Avoid polling on wall-clock time. |
| CPU/firmware | Use one real AVR or RP2040 artifact after host GPIO. Reuse avr8js or rp2040js and the matching adapter to cross the MCU pad boundary. Compare the same physical netlist and outputs. Cover each required TWI/SPI/ADC/timer function of the selected adapter with an explicit test. STC via emu8051, STM32 via LabWired, and retro via VIA/PPI or port I/O are separate route qualifications. |
| Editor and offline packages | In shared Chromium, open a saved circuit, compile/run edited source on the selected Circuit profile, compare measured transitions and device readout, Stop and reopen offline. Test disconnected and incompatible cases, edit while running, power-off and simulator/debugger handoff. Verify package and compiler identities, notices, build receipts and toolchain diagnostics. |

Use the same golden input/output, allowable timing and failure cases in the CrispLib fake transport, the pin-driven circuit test, the installed Code test and the first physical-board replay. A successful console print is a linker/runtime witness. Device qualification also needs observable circuit activity. Use the existing [board host tests](../test/crispbasic-board-host.test.mjs), [Circuit session tests](../test/crispbasic-circuit-session.test.mjs), [ACK worker replay](../test/ack-em-console-worker.test.mjs), and the upstream [palette](https://github.com/CrispStrobe/bw-circuit-ui/blob/72173f3/test/palette-engine-coverage.test.js) and [terminal contract](https://github.com/CrispStrobe/bw-circuit-ui/blob/72173f3/test/catalog-engine-contract.test.js) tests as baselines.

The Dec 6 baseline replay on the installed pin passed 18 palette/terminal checks, 154 headless engine checks and 111 Brickwright board-host, session, guard and ACK worker checks. The headless selection skipped three STC firmware cases that require an emu8051 build and prebuilt HEX input. Supply those inputs when qualifying STC. Browser replay and physical-board comparison are milestones for the first driver slice.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Current status — 2026-11-05

The integration has merged, and later browser gates passed after an earlier full
run failed. The dated material below is historical. See the [current circuit/editor
handoff](../docs/CIRCUIT-INSTRUMENT-REGRESSION.md#current-circuiteditor-status--2026-11-05) for exact evidence, open work and acceptance boundaries.


Status: active execution plan  
Started: 2026-08-21  
Product promise: **Build circuits. Program machines. See how they work.**

Brickwright is a native, open-source visual computing workbench. It combines
block programming, editable structured code, circuit design and simulation,
debugging, and direct control of supported LEGO hubs. It is not a TurboWarp fork.
It uses upstream Scratch components where they are useful, alongside Brickwright's
own editor, code model, circuit engine, device runtimes, and native shell.

This document turns the product review into an ordered implementation plan.
`ROADMAP.md` remains the detailed engineering backlog; `HISTORY.md` records
completed and rejected work. This file defines outcomes, sequencing and release
gates.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Current circuit/instrument handoff — 2026-10-29

The [six-item campaign](../lanes/2026-10-26-reference-qualified-instrument-campaign.md)
remains open through final consumer qualification and documentation reconciliation.
The accepted v2 study at historical Board `c7bcbe4b` / CUI `da28bb8c` measured
31/31 conforming designs, 4,260 values and 15/15 captures, with one named refusal
among 32 inputs. All four earlier disagreements remain noncomparable; no model
repair was inferred from them. Historical supplier identities never advance.

Scope PR128 and its unmerged negative PR129 establish the injected re-render
mechanism. Combined [Lite PR1536](https://github.com/CrispStrobe/brickwright/pull/1536)
preserves the frozen `93aba754` longer-capture, LM741 and provenance ancestry
previously gathered in the now-closed, unmerged PR1538. Board remains `8785e468`;
the current adoption targets qualified CUI PR131 landing `4b65f154`. Consumer
source landing and deployment remain pending.
Hosted evidence at the earlier `e85dc904` candidate accepts 60 AC values and
three actual supplier mutants, the LM741 settled-window assertion and the
long-capture assertions. Its unit-6 documentation-trigger failure is preserved;
`93aba754` repairs only the TODO documentation pointer and its dedicated record.
Thirty-five focused successor checks and all six hosted unit shards pass. The
corrected unit-6 original accepts the three long captures, four historical seals
and documentation-trigger check; final combined application qualification is
still pending. The frozen source's final fast-tier checkpoint has 17 successful
checks, nine declared skips and no pending checks; only the explicitly excepted
absent-`ci:full` verdict remains red. The final combined UI target has no such
exception.

CUI PR131 has now landed as `4b65f15485abbc039958d8e1a8a29ac3459b75f9`
after its three enabled checks and retained browser evidence were accepted.
PR1538 was closed without merging to consolidate the queue. Its complete
source ancestry is preserved in PR1536, whose main landing remains pending.
Do not reopen the old PR or infer main adoption from its closure.

The operator transferred the remaining integration to this campaign's maintainer.
PR1536 now preserves the frozen Circuit source and adopts this CUI head with
Board unchanged. The packaged native confirmation journey passes at `17bbefca`;
subsequent editor repairs include the measured hidden-stage viewport, Pixel
controls and trigger-owned Escape/Tab dismissal. The source checkpoint
`a0c0a60e` contains those repairs; it is not final consumer or delivery acceptance.

Fast-tier PR checks are the operator's default, without `ci:full` labels. Claim
PR1558 registered alignment of the legacy policy verdict with selected CI
execution at `f5acf3b3`; the bounded repair is published in PR1536 at `0f5dca52`. Every enabled
selected check and actual affected application acceptance must still pass.
Production GUI observations require exact source/configuration/artifact binding;
FPGA flag-on behavior and the unchanged profiling-build byte guard remain owed.
A production entry-byte count is not the profiling-build metric. Preserve the
accepted component results without calling the combined application qualified.

Consumed-study identities stay historical. The live authored regression contract
and current adoption assertions follow the adopted package; neither authorizes
replaying the completed cohort. After qualified combined landing, reconcile the
original PRs, verify actual production delivery and finish these four documents.
No seventh task is opened.

The frozen combined successor is `2e7846f8a901726a296e3a8ef006cff24bc457b5`.
It includes main `19c073bd` and both registered CI follow-through repairs:
selected-tier admission and supported-event numeric-consumer selection. The
manual consumer is skipped because its existing artifact trust admits push/PR
only; successful supported events remain required. The obsolete wiring-message
assertion now executes the real classifier-output forwarding and verifies its
tier bindings. Locally, 39 focused CI controls and 11 gate-shape checks pass,
and three isolated wiring mutants fail. These are source controls, not browser
or delivery acceptance. The reduced FPGA browser journey now switches all three
workspaces and checks visibility, selected controls and exact retained node/HDL
state; its live synthesis path remains byte-identical. Actual hosted acceptance
is still required. The preceding `09a4f407` run set was superseded before any
child started; cancellation followed explicit zero-running-child verification.

Fresh fast [Build40869114327](https://github.com/CrispStrobe/brickwright/actions/runs/40869114327)
and necessary full [Build40869128682](https://github.com/CrispStrobe/brickwright/actions/runs/40869128682)
are pending on that exact source. The earlier manual run `40856189963` was
cancelled before application execution after its unsupported consumer context
was identified; it is not qualification. The prior fast head `d32860b8` had one
real unit-2 wiring-assertion failure. Both originals remain distinct from this
successor; neither failures nor cancelled checks are waived. No main landing or
production deployment is claimed yet.

The [active handoff](../docs/CIRCUIT-INSTRUMENT-REGRESSION.md#active-continuation--2026-10-28)
keeps exact actions, evidence boundaries and remaining limits.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Current imported-circuit and model-accuracy sequence — 2026-10-25

The separately authorized five-item sequence has reached its bounded consumer
acceptance endpoint through [PR1413](https://github.com/CrispStrobe/brickwright/pull/1413),
merged as `b26ae0aedde4e53a254b0bc48c83b156be7cb026`. Its
[campaign record](../lanes/2026-10-25-imported-circuit-instrument-campaign.md)
keeps the remaining limits and earlier failures explicit.
Shared model/importer/instrument work belongs only in the operator-owned
`CrispStrobe/bw-board` and `CrispStrobe/bw-circuit-ui` repositories, followed by
qualified Lite package adoption. No third-party original is patched.

1. **Current-consumer baseline: accepted.**
   [Run40172711900](https://github.com/CrispStrobe/brickwright/actions/runs/40172711900)
   qualifies consumer `4c416bcfe1a219faaec371ac638f607628f347a7`, Board
   `761153ff92d521c01107ee7b32922ba7adc10ee2` and CUI
   `91d8434a79d373cef2837c137ab356356f1a3b44`. Independent original-only readers
   accepted 312/312 cases and 87,488 numerical checks. The inputs and bounds
   are unchanged; all 240 waveform CSVs match the preceding baseline exactly.
2. **Imported-circuit evidence: collected with explicit limits.** A frozen
   offline cohort contains 307 graph-distinct small source structures,278 with
   MOS devices:299 OP-only and8 OP/AC inputs. This is not broad teaching-family
   coverage or public redistribution clearance. Unchanged comparison bounds
   give 67 passes,8 partials,4 disagreements and228 not-run cases;339 of 350
   compared values agree. All failures/refusals remain in the denominator.
   An actual installed-CLI cross-check of32 overlapping inputs executes 64
   static commands;19 cases provide 169 passing conservation checks and 81
   descriptive oracle agreements. The reference-method admission remains
   unknown for those comparisons,so do not call them physical accuracy proof.
   Two separate5,000-sample RC watch requests refuse before capture creation;
   their conditional references are not run. They are not acquired waveforms.
   Private payloads remain outside public repositories,workflows and artifacts.
3. **Recurring-cause repairs: accepted and adopted.** Owned CUI PR120
   landed `408c179a9bf5ffc28a4626e9ff5a78fc35cdc671`; Lite PR1397 adopted it
   at `7f9edea2cc648d7139d1f57099d5121361d48a01`. Exact PMOS bulk wiring,
   genuine implicit NMOS bulk-current conservation and authored work preflight
   are covered by causal negatives and actual CLI/browser checks. The one
   affected 307-input native recheck preserved all previous observable results.
   This repairs demonstrated causes without fitting four weakly anchored
   disagreements to an arbitrary reference root.
4. **LM741 assessment and measurement-honesty repair: adopted.**
   Eleven related requests across two authored topologies distinguish endpoint
   voltage from a continuous meter mean. Four valid observations and seven
   named refusals expose no basis for a new physical calibration claim. The
   signal model has no quiescent/bias-current law: a connected supply terminal
   must not be reported as measured zero. Board PR704 repairs that false zero
   while preserving represented finite zero, signs and power-off behavior;
   qualified descendant `836867513c3e7fac420ddaa32c17e1c7b6d3e513` is adopted
   by PR1413. The hosted GUI verified represented-current recovery and
   unavailable supply current. No electrical stamp or device law changed.
5. **Ideal ADC view: adopted within its stated model.**
   CUI PR122 landed `1bc233c9297e03abb9b7eb603e045b4e92b0bb40` after all
   three checks, including 83 actual browser scenarios. Explicit point-sample
   acquisition can opt into a bounded ideal uniform ADC view with reconstructed
   trace/trigger/readout, paired raw/code CSV, clipping and externally expected
   receipt settings. Raw samples, electrical loading and meter means remain
   unchanged. This is an ideal reconstruction model, not a real oscilloscope's
   bandwidth, noise, calibration or complete analogue front end. The
   [joint adoption](../lanes/2026-10-25-meter-adc-package-adoption.md) passed
   exact-head qualification: 36 successful checks and six source-declared
   skips. Original-log readback accepted 10 new browser checks, six preserved
   checks and three unit checks, including rearm and failed-source refusal.
   The protected 312-case numerical result remains attached to its original
   run and source; it was not repeated or relabelled as this GUI run.
   Earlier intermittent mode-publication/rearm causes remain open; this
   successful journey establishes acceptance for this run, not a causal fix.

Aperture/audio is already adopted through PR1338; retain and regress its actual
capture, Chromium/WebKit, WAV and lifecycle evidence rather than reimplement it.
The v0.1.27 release owner retains signing/upload/distribution readback. This
sequence ends at this bounded fifth-item acceptance and result reconciliation.
The [scoped follow-ons](circuits.md#scoped-follow-ons-after-consumer-acceptance)
remain unclaimed; select a new priority before starting another lane.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Current circuit/instrument campaign — 2026-10-15

This is the historically completed sequence; current work is the 2026-10-25
sequence above. Historical receipts retain their original package identities.

The ordered acceptance contract is the upstream
[circuit/instrument campaign](https://github.com/CrispStrobe/bw-circuit-ui/blob/master/docs/CIRCUIT-INSTRUMENT-NEXT.md).
`lanes/` controls current ownership; the older priority tables below are dated
history, not reservations or evidence that their work is still pending.

1. **Upstream LM741 CLI qualification: complete.** Six signed/phase-shifted
   precision captures passed independent waveform, meter and work-receipt audits.
   This is a bounded nominal-model result, not vendor-model or hardware accuracy.
2. **Consumer adoption and existing TestFlight delivery: complete.** PR965
   landed as `5cb83052330b400b48293315260cb4293b4f6bcf`, adopting CUI
   `1db1bb9ee565338672c7acfefec4cf94b27196e1`. Its qualified CLI and built-GUI
   checks do not prove a newer signed or installed release. PR1011's release
   ownership claim is merged, not a delivery receipt. The read-only
   [audit 40048235422](https://github.com/CrispStrobe/brickwright/actions/runs/40048235422)
   independently verified existing v0.1.26 on iOS and macOS in both TestFlight
   groups, with matching bilingual notes and approved reviews. No write or new
   upload was required. The earlier metadata-wait failure remains preserved.
3. **Fixed installed-consumer regression: complete.**
   [Run 40057471489](https://github.com/CrispStrobe/brickwright/actions/runs/40057471489)
   executed all 312 authored parameter cases across 12 topologies: 264 ngspice
   and 48 explicitly nominal analytic comparisons. Independent original readers
   agreed on all cases and 87,488 numerical checks; no failed, refused,
   noncomparable or missing case was removed. The
   [handoff and result](../docs/CIRCUIT-INSTRUMENT-REGRESSION.md) record exact
   package identities, original hashes, measured coverage and remaining limits.
4. **Causal triage: complete for this matrix.** No numerical defect was
   demonstrated, so no model patch or tolerance change is justified. This does
   not close unrelated model/oracle work or establish physical-device accuracy.
5. **Bounded scope-display adoption and consumer proof: complete.**
   CUI [PR117](https://github.com/CrispStrobe/bw-circuit-ui/pull/117) passed all
   three checks and 71/71 actual browser scenarios. Lite
   [PR1334](https://github.com/CrispStrobe/brickwright/pull/1334) adopts
   `420f3e15bd0064119416386853bd35713347c252`. The new consumer passed the
   separate [312-case campaign](https://github.com/CrispStrobe/brickwright/actions/runs/40077158320),
   with 87,488 independent numerical checks and all 240 waveform CSVs
   byte-identical to the preceding campaign. The exact built GUI passed actual
   metadata, warning/clear, prefix/wrap and HOLD/resume checks; both raw CSV
   downloads are byte-identical. Its tested tree equals the qualified candidate
   tree. No ADC/analogue-front-end behavior or newer signed binary is claimed.

Status reconciliation: 2026-10-24. All five bounded tasks are complete. The
[handoff](../docs/CIRCUIT-INSTRUMENT-REGRESSION.md) records separate release,
CLI and built-browser evidence and scopes possible follow-ups. This sequence
stops here; consult `lanes/` before claiming any further work.

Shared engine, importer and instrument changes land upstream first. Lite adopts
one reviewed full SHA with derived specifications, locks and provenance. A
package update is not proof that an installed or deployed application was tested;
report those evidence boundaries separately.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Current status — 2026-11-05

The integration has merged, and later browser gates passed after an earlier full
run failed. The dated material below is historical. See the [current circuit/editor
handoff](../docs/CIRCUIT-INSTRUMENT-REGRESSION.md#current-circuiteditor-status--2026-11-05) for exact evidence, open work and acceptance boundaries.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Circuit/instrument resume queue — 2026-10-29

Use the [active handoff](../docs/CIRCUIT-INSTRUMENT-REGRESSION.md#active-continuation--2026-10-28)
and refresh live heads before acting. The
[six-item contract](../lanes/2026-10-26-reference-qualified-instrument-campaign.md)
remains open through qualification and final reconciliation.

| Order | Verified state | Next bounded endpoint |
| --- | --- | --- |
| 1. Supplier return and reference study | Historical adoption PR1478; accepted v2 run 40681635060: 31/31, 4,260 values, 15 captures, one named refusal | Preserve original source/pins; never replay the consumed study |
| 2. Four disagreements | All noncomparable; no demonstrated model defect (PR1495) | Preserve classification and original denominators |
| 3. Scope rearm | PR128 merged; identical before-fix PR129 fails the injected re-render control | Accepted for that mechanism; no blanket race attribution |
| 4. Long captures | Three hosted 5,000-point waveform assertions pass at `93aba754` | Qualify and land the preserved ancestry through combined PR1536 |
| 5. LM741 currents/power | Hosted settled-window/refusal/default-off checks pass at `e85dc904`; v1 TODO retained | Whole-app metadata/GUI checks remain in combined PR1536 qualification |
| 6. Provenance and realism | Provenance/redaction ancestry preserved in PR1536, now targeting qualified CUI `4b65f154`; four hosted AC tests and 60 independent numerical rows pass at `e85dc904` | Complete hosted qualification, preserve historical study seals, verify source landing |

The forward checkpoint `93aba754` fixes the original unit-6 documentation-trigger
failure with a dedicated receipt and TODO pointer only. Pins, numerical bodies
and workflow policy are unchanged; 35 focused checks pass. All six hosted unit
shards now pass, including the repaired documentation-trigger gate; final
combined application qualification remains pending. The source checkpoint is
now terminal: 17 successful checks, nine declared skips, no pending jobs and
only the earlier approved absent-`ci:full` verdict exception. Full combined UI
qualification must pass every enabled check.

CUI PR131 landed as `4b65f15485abbc039958d8e1a8a29ac3459b75f9` with its
three enabled checks and retained browser evidence accepted.

PR1538 was closed without merging to consolidate the queue. Its complete
source ancestry is preserved in PR1536, whose main landing remains pending.
Do not reopen the old PR or infer main adoption from its closure.

The operator transferred the remaining delivery to this campaign's maintainer.
PR1536 preserves the complete `93aba754` ancestry and adopts the landed CUI
head without changing Board. Packaged native confirmation is accepted at
`17bbefca`; checkpoint `a0c0a60e` adds the measured editor and menu repairs.
Neither component result establishes final application acceptance. Do not
independently merge the superseded PR1538 or change its pins.

Use fast-tier PR qualification without `ci:full` labels. Claim PR1558 scopes the
policy guard's admission of selected execution; registration landed at `f5acf3b3`
and the bounded repair is published at `0f5dca52`. Preserve every enabled job, tier selector and numerical/bundle
bound. Complete exact combined-head checks, actual affected GUI evidence with
source/artifact binding, FPGA flag-on acceptance and the unchanged profiling
byte guard. A normal production byte inventory is a separate observation.
Before numerical-original acquisition, freeze exact final head/pin/run/job
identities. Preserve four consumed-study seals separately from live current-pin
contracts, acquire originals once and never replay the completed study.

After qualified combined landing, reconcile PR1516/1515/1517/1538 as integrated
through the actual PR1536 landing, update the four campaign documents and verify
the existing guarded production deployment and live version/UI. Queued checks,
a component pass or supplier adoption cannot close this sequence.
Then ask for the next priority.
Physical calibration, probe loading, a GUI AC-coupling selector and the unreachable
32 MiB output-cap boundary remain outside this acceptance. Source/package
adoption is not installed release or deployment evidence. No seventh lane is
opened by this list.


The frozen combined successor is `2e7846f8a901726a296e3a8ef006cff24bc457b5`.
It includes main `19c073bd` and both registered CI follow-through repairs:
selected-tier admission and supported-event numeric-consumer selection. The
manual consumer is skipped because its existing artifact trust admits push/PR
only; successful supported events remain required. The obsolete wiring-message
assertion now executes the real classifier-output forwarding and verifies its
tier bindings. Locally, 39 focused CI controls and 11 gate-shape checks pass,
and three isolated wiring mutants fail. These are source controls, not browser
or delivery acceptance. The reduced FPGA browser journey now switches all three
workspaces and checks visibility, selected controls and exact retained node/HDL
state; its live synthesis path remains byte-identical. Actual hosted acceptance
is still required. The preceding `09a4f407` run set was superseded before any
child started; cancellation followed explicit zero-running-child verification.

Fresh fast [Build40869114327](https://github.com/CrispStrobe/brickwright/actions/runs/40869114327)
and necessary full [Build40869128682](https://github.com/CrispStrobe/brickwright/actions/runs/40869128682)
are pending on that exact source. The earlier manual run `40856189963` was
cancelled before application execution after its unsupported consumer context
was identified; it is not qualification. The prior fast head `d32860b8` had one
real unit-2 wiring-assertion failure. Both originals remain distinct from this
successor; neither failures nor cancelled checks are waived. No main landing or
production deployment is claimed yet.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Current circuit measurement sequence — 2026-10-25

Follow the [ordered plan](circuits.md#current-imported-circuit-and-model-accuracy-sequence--2026-10-25)
and [current claim](../lanes/2026-10-25-imported-circuit-instrument-campaign.md):
current-pinned baseline → source-admitted distinct imported inputs → demonstrated
recurring-cause repairs in owned repositories → one existing part's reference
accuracy → one demonstrated deterministic instrument effect. This five-item
sequence reached its bounded consumer endpoint with PR1413 at
`b26ae0aedde4e53a254b0bc48c83b156be7cb026`; it claims no follow-on lane.

The first item is accepted: run40172711900 passed 312/312 and 87,488 independent
checks at Board761153ff/CUI91d8434, with unchanged case definitions and all 240
waveform CSVs identical to the preceding originals. See the
[result handoff](../docs/CIRCUIT-INSTRUMENT-REGRESSION.md) for exact identities.
Imported evidence now covers307 graph-distinct small structures in private
no-egress research,not307 passing or redistributable designs:67 pass,8 partial,
4 disagree,228 not-run. ActualCLI 32-input cross-checks provide19 consistent
cases/169 conservation checks/81 descriptive oracle agreements; uncertain
reference eligibility remains explicit. Both long passive-RC watch requests
refuse before capture creation. The three demonstrated importer/conservation/work causes landed in CUI PR120
and were adopted by Lite PR1397. The LM741 assessment distinguishes real
signal observations from missing supply-current physics; Board PR704 replaces
false zero measurements with named refusal. CUI PR122 supplies opt-in ideal
ADC reconstruction over actual voltage point captures, with 83 browser checks.
Both suppliers are adopted by the [joint Lite lane](../lanes/2026-10-25-meter-adc-package-adoption.md).
[Build40264899201](https://github.com/CrispStrobe/brickwright/actions/runs/40264899201)
and all enabled exact-head checks passed with six source-declared skips.
Original-log readback accepted 10 new browser checks, six preserved checks and
three unit checks. The actual checkout and reviewed source trees match.
Compiled-artifact body provenance, physical ADC/LM741 accuracy and deployment
are outside this acceptance. Earlier intermittent mode/rearm causes remain open.
A separate future long-passive stream design must distinguish acquisition from
report cadence, retain all 5000 requested samples and whole-capture work,handle
meter history/quadrature truthfully,and keep existing defaults/refusals intact.
Generated twins and alternate formats never increase distinct-design coverage.
Aperture/audio already landed and is regression coverage, not an unimplemented
follow-up. The older sequence below remains completed historical evidence.

### Scoped follow-ons after consumer acceptance

These dated proposals were subsequently incorporated into the ordered six-item
campaign above. They are retained as design context, not competing claims or
authority to start duplicate work:

- **Attribute intermittent capture-mode/rearm failures:** preserve the earlier
  mode-publication timeout and point-rearm failure. Start with the ordered
  handle/getter/event evidence in the
  [consumer closeout](../lanes/2026-10-25-meter-adc-package-adoption.md).
  Identify the failed transition before choosing a fix in the owning
  repository; require a failing-before/passing-after control and affected
  hosted GUI qualification. Keep the original errors, raw path and thresholds;
  no selection retry, forced state, extra engine advance or pin change is a fix.
- **Long passive precision watches:** preserve the refused 5ms/1MHz/5,000-point
  requests and their full raw CSV. Design a separate whole-capture work/history
  budget and coalesced reporting; test meter quadrature and every old refusal.
- **Balanced imported families and reference admission:** select lawful inputs
  across teaching families; retain graph-distinct counts and source/transform/
  oracle identity. Establish reference-method eligibility before grading the
  currently unknown comparisons. Resolve weakly anchored DC roots before any
  model fitting; expanded AC grids need a separately bounded profile.
- **Physical LM741 supply/bias behavior:** choose datasheet conditions and add
  actual current laws, rail-power accounting and KCL/energy tests before
  reporting quiescent or bias current. Loading, offset, slew, temperature and
  noise need their own references; typical values are not guaranteed limits.
- **Complete static-asset provenance refresh:** the canonical package-forward
  transaction must either re-admit all current-package provenance records or
  refuse by name before writing. Add tests for omitted records and changed
  source/asset bytes; retain original hashes and licence text. Require explicit
  reviewed asset/build-input identity, without implicit rebuild or fetching.
- **Public census hygiene:** extend location redaction to assignment-prefixed
  discovery strings (for example `TOOL_DIR=/example/tool`) and add a causal
  negative proving those values cannot enter public generated snapshots. Keep
  stable source/availability facts intact and do not publish host locations.
- **Further instrument realism:** investigate demonstrated raw-voltage
  authority gaps first. Any bandwidth/coupling/noise model needs explicit
  parameters, independent time-domain expectations and preservation of the
  ideal/raw path; do not add cosmetic randomness as evidence.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Current circuit/instrument sequence — 2026-10-15

Follow the [current plan](circuits.md#current-circuitinstrument-campaign--2026-10-15)
and upstream [acceptance contract](https://github.com/CrispStrobe/bw-circuit-ui/blob/master/docs/CIRCUIT-INSTRUMENT-NEXT.md):
qualified LM741 source → installed-consumer adoption and TestFlight release →
stratified measurement regression → demonstrated causal repairs → bounded
instrument-realism proof. As reconciled on 2026-10-24, upstream qualification
and consumer adoption PR965 are complete. Existing v0.1.26 TestFlight delivery
is now independently verified by read-only
[audit 40048235422](https://github.com/CrispStrobe/brickwright/actions/runs/40048235422):
iOS/macOS, both groups, matching bilingual notes and approved reviews. No new
upload or metadata write was needed. The original failed metadata wait remains
preserved; it did not describe the current Apple state.

The [CLI instrument result](../docs/CIRCUIT-INSTRUMENT-REGRESSION.md) now records
[run 40057471489](https://github.com/CrispStrobe/brickwright/actions/runs/40057471489):
312/312 comparable passes, independently recomputed across 87,488 checks;
264 ngspice and 48 nominal analytic cases, with zero refusals or missing cases.
There is no demonstrated numerical cause to patch in this fixed matrix.
The bounded scope acquisition/overrange/aliasing disclosure is implemented in
upstream [PR117](https://github.com/CrispStrobe/bw-circuit-ui/pull/117), qualified
by all three checks and 71/71 actual browser scenarios. Lite's exact-pin
adoption [PR1334](https://github.com/CrispStrobe/brickwright/pull/1334)
completes the fifth item. Its new-consumer
[campaign 40077158320](https://github.com/CrispStrobe/brickwright/actions/runs/40077158320)
passed 312/312 and 87,488 independent checks; all 240 waveform CSVs equal the
preceding campaign byte-for-byte. The independently audited actual built GUI
passed capture metadata, prefix/wrap, viewport warning/clear and HOLD/resume
controls, with unchanged raw CSV. Raw data and electrical behavior are preserved.
This bounded sequence is closed; the handoff scopes further work without
automatically starting another campaign. Exact
historical package identities and source hashes remain attached to the original
result; future adoption does not relabel it. This is not corpus-wide or physical
accuracy. `lanes/`, not the older priority tables, controls current ownership.

The entries below retain dated measurements and rejected approaches. Their
presence is not proof that a gap remains open; check current source before
claiming or implementing one.

Engineering backlog and dated measurements, including work that may since have
landed. Two rules for interpreting this file:

- **Each entry carries its evidence.** Numbers, not impressions. An item that says "feels cramped"
  costs its next reader a day; one that says "the rail pins the editor's min-content at 776px"
  costs them nothing.
- **Cross-reference, do not copy.** `BLOCKED.md` is bw-bundle's own log and stays authoritative
  for its items; the long-horizon hardware tracks live in `CLAUDE.md`. This file points at both.

Ownership: **owner** is the human. Named agents (**bw-bundle**, **bw-board**, **bw-cui2** …) were
long-lived VPS sessions that owned CI guards, bundle budget, vendoring, extension conformance and
deploy verification.

**Fleet status, measured 2026-08-22: nine of twelve of those sessions are gone** — `Killed` by the
VPS OOM killer, their `exec bash` guard leaving a shell where the agent was. Only `mbit-fw`
(holding), `ucsim-stc` (idle) and `embed-lang` survive. **Treat every agent name in this file as
an unowned label, not a live owner.** A revived session is a fresh context that knows only what is
written down — which is the whole reason this file and `PLAN.md` must stay true. Do not assume any
item marked with an agent name is being worked on.

---

## Native CrispLib board coverage

#### Extend the standalone button, LED, and PWM cards

**Scope.** Keep the five lessons on shared gallery cards. Provide matching
schematics, named CrispLib calls, and native firmware for each chip choice.
Extend board coverage in batches that can be replayed independently.

- Qualify Pico and Pico 2, STM32F030 and STM32G030, and Uno R3 and classic
  Nano across all five lessons and consumers. For each new route, confirm the
  picker opens the matching schematic and image, cold-boot the firmware, and
  measure GPIO state and LED current. Rebuild and replay an edited CrispBASIC
  ZIP for each board and lesson.
  [Uno and Nano results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#standalone-basic-gpio-and-led-pwm-on-uno-r3-and-classic-nano)
- Qualify micro:bit V2 for all five lessons with the LabWired breakout
  fixture. Check active-low input, simulated bounce and live release, LED
  current, PWM duty and period, and a low output after the last pulse.
  Verified 25 new picker routes, 75 wired runs, and five edited ZIPs.
  [Micro:bit V2 results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#standalone-basic-gpio-and-led-pwm-on-microbit-v2)
- Qualify the 65C02/W65C22 lessons with both the Eater and G-Pascal
  memory maps. Check the external pull-up, LED current, Timer 1 ticks,
  PWM waveforms and final low state. Verified 25 picker routes, 75 wired
  runs, and five edited ZIPs.
  [65C02 results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#standalone-basic-gpio-and-led-pwm-on-65c02-with-w65c22)
- Qualify the Z80/CP/M lessons with the port 0x41 input buffer and
  port 0x40 output latch. Verify 25 picker routes, 75 wired runs, and five
  edited ZIPs. Measure the PWM waveform and check invalid arguments and
  the 0% and 100% duty cases.
  [Z80 results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#standalone-basic-gpio-and-led-pwm-on-z80cpm)
- Qualify all five lessons on STC89C52RC. Verify 25 picker routes, 75
  wired runs, and five edited ZIPs. Check button transitions, inverter and
  LED current, PWM timing, and stable output after the program completes.
  [STC89 results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#standalone-basic-gpio-and-led-pwm-on-stc89c52rc)

#### Finish the standalone servo and pressure sensor board choices

**Scope.** Keep RC servo and BMP280 on shared cards. Add the separate
native images and schematics for 65C02 with W65C22 and Z80/CP/M.

- Add both RC servo routes and all five languages. Verify ten
  picker paths, 30 wired runs, five W65C22 timer-stall runs, and two
  edited CrispBASIC project round trips.
  [Servo results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#rc-servo-on-65c02-and-z80cpm)
- Add both BMP280 routes. Verified ten chip and language choices,
  60 wired runs, and two edited CrispBASIC ZIPs. The reference firmware
  reads address 0x77. The edited projects also run at address 0x76.
  [BMP280 results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#bmp280-on-65c02-and-z80cpm)

#### Extend the seven lessons that combine peripherals or run continuously

**Scope.** The 31 standalone native cards have all five languages on
the ten current board profiles. Apply the same picker and schematic
checks to the continuous button and combined lessons. Each combination
needs a compatible wiring, pin budget, and firmware image.

- Extend the continuous button and LED to all ten board choices.
  Verified 200 wired cases across the eight new boards and five
  languages, all 50 chip and language picker choices, and eight
  edited CrispBASIC export round trips. The replay measured LED current
  and verified power-off while the LED was lit.
  [Continuous button results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#continuous-button-and-led-across-ten-board-choices)
- Extend the digital and analog workbench to all ten board choices.
  Verified 25 wired STC89 runs across five languages, all five new
  picker routes, and an edited CrispBASIC export round trip.
  [Combined workbench results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#combined-shift-registers-display-and-tmp36-on-stc89c52rc)
- Extend the shift-register and display workbench to all ten board
  choices. Verified normal and wrong-input replays for all 50
  chip-and-language combinations, all 50 Chromium picker routes, and
  nine edited CrispBASIC firmware projects.
  [Shift-register results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#shift-registers-and-seven-segment-digit-across-ten-board-choices)
- Add Uno, classic Nano and 65C02 to the combined GPIO and motor
  workbench. All 15 new board and language routes have a wired replay,
  including held-button, PWM-timer and motor-timer tests.
  [GPIO and motor results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#gpio-and-motor-timing-on-uno-nano-and-65c02)
- Extend the combined GPIO and motor workbench to micro:bit V2,
  STC89C52RC and Z80/CP/M. The shared card now has all ten board
  choices in five languages. The 15 added routes passed normal and
  held-button wired replays, with three edited CrispBASIC ZIPs.
  [GPIO and motor results for the three boards](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#gpio-and-motor-timing-across-ten-board-choices)
- Add the W65C22 routes to the combined I²C peripherals and I²C
  sensor snapshots cards. Use the actual gallery schematics for two cold
  boots and four fault cases in each language.
- Finish the shared 65C02 route for the mixed SPI/I²C workbench.
  Select the ACK machine preset for the two ACK languages. Recheck all
  five ROMs and their picker routes. Export, build, and reimport an edited
  CrispBASIC project from each of the three workbenches.
  [65C02 workbench results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#combined-i²c-and-spi-workbenches-on-65c02)
- Add the three combined workbenches to RP2040 Pico. Keep the 5 V
  device bench behind a level shifter. Qualify all five native languages
  per card, power-up output and fault cases, picker launches, schematic
  previews, and edited CrispBASIC builds. The Pico and Pico 2 snapshot
  lessons use named sensor calls and a separate 1.8 V SGP30 branch.
  [Pico workbench results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#combined-i²c-and-spi-workbenches-on-rp2040-pico)
- Add STC89C52RC to the three combined workbenches. All three
  cards now offer ten board choices in five languages. The 15 STC89
  images fit in 8 KiB and pass the simulated bus, device, and fault
  checks. The picker routes, schematics, and three edited CrispBASIC
  projects passed.
  [STC89 workbench results](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#combined-i²c-and-spi-workbenches-on-stc89c52rc)

#### Qualify continuous peripherals and fault lessons across board choices

The shared gallery has 39 cards with native firmware in five languages
on all ten boards. The eight peripheral Stop cards also have native Uno
and Nano routes as well as native Pico and Pico 2 routes. The missing-pull-up fault and ACK instruction limit
use the hosted Circuit runtime.

- Add an explicit held-bus and recovery lesson. Replay SCL and SDA
  separately and verify a valid transfer on a fresh run after release
  for every native language and board choice. Offer editable Code in
  the five languages and verify the hosted Uno and Pico routes.
- Explain the ACK instruction-limit lesson in the card and test the
  visible limit status and released outputs.
- Recheck hosted Stop on Uno and Pico for PCF8574, DS3231, MCP3008,
  BH1750, AS5600, SSD1306, BMP280, and servo. Require observed pin
  activity before Stop and verify that the clock, power, and pins are
  released afterward.
- Add native Uno and Nano routes for all eight Stop cards in all
  five languages. Replay an active bus or servo pulse, verify AVR pin
  release and a frozen firmware clock, and start again from a fresh
  simulated circuit. Check the OLED framebuffer before restart.
  [AVR Stop qualification](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-peripheral-stop-on-uno-and-nano)

- The eight Stop cards also have Pico and Pico 2 routes in all five
  languages. [Pico and Pico 2 qualification](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-peripheral-stop-on-pico-and-pico-2)
- The same eight cards offer STM32F030 and STM32G030 in all five languages.
  [STM32 qualification](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-peripheral-stop-on-stm32f030-and-stm32g030)
- The micro:bit V2 breakout has native firmware for the same eight Stop
  cards and five languages. [micro:bit V2 qualification](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-peripheral-stop-on-microbit-v2)
- STC89C52RC also has eight native Stop cards and five languages, within
  its 8 KiB program space. [STC89 qualification](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-peripheral-stop-on-stc89c52rc)
- 65C02/W65C22 and Z80/CP/M complete native coverage for the eight Stop
  cards across all ten board profiles and five languages.
  [65C02 and Z80 qualification](../docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-peripheral-stop-on-65c02-and-z80cpm)
