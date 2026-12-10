# Code route, example and Controller qualification

## Verified reproductions

Use `node scripts/verify-code-example-repairs.mjs <preview-url> <case>` to
repeat a browser case on a production build. With no case names the script runs
every case in a fresh browser context. The rows below cover the reported failures
and identify which broader checks still need fixtures or assertions.

| Case | Observable result | Remaining qualification |
| --- | --- | --- |
| `pico`, `scratch`, `profiles` | Pico MicroPython prints 42 in the Controller at 820 px with Web Serial unavailable. Scratch Pseudocode shows the 42 speech bubble. The single-profile rows stay hidden. | Other zoom levels, splits, and machine/profile transitions. |
| `uno`, `reaction` | Circuit SIM runs the Uno heartbeat and the built-in D13 face pulses. Code Run blinks both the built-in and the wired D3 LED in the class example. Loading Reaction timer from Circuit retires the previous Wire scanner's serial output. The timer lights its LED, and Stop clears live pin readings. | Repeat across other Arduino boards and Circuit example handoffs. |
| `mega` | The Mega blink example's wire starts at the D13 header, and the wired LED changes state when the source runs. The onboard LED on D13 also pulses. | Check other benches for agreement between authored pin declarations, electrical connections and rendered wire endpoints. |
| `esp8266`, `tiny`, `eater` | Both Run controls advance all eight ESP8266 LEDs on the circuit. ATtiny85 Timer0 drives the dimmer circuit. The Eater lessons illuminate only their authored LEDs. | Other recipes with pin declarations, including their observable output. |
| `stc`, `kim1` | STC89 opens Controller and prints `Comfortable`. Native KIM-1 BASIC prints a descending even count with the configured compiler. The invalid-source diagnostic can be dismissed. | Broader console precedence and stale-output checks. |
| `riscv` | Debug from entry reaches C source lines. Normal exit disables further stepping. | Equivalent lifecycle checks on other debugger backends. |
| `calliope` | CP1 clears on machine change. Calliope and its serial console can be moved and resized independently. | All other machine transitions, late runtime events and grid persistence. |
| `arduboy` | The C tab stays usable after selecting Arduboy, and the sketch changes the simulator display. | Repeated transitions from other machines and native Pseudocode support. |
| `retro` | C64 and CrispBASIC CPC load their first lesson and render in Controller. The Amstrad profile prompts for the owner's ROMs. | Running the twelve owner-ROM lessons with supplied media. |

## Intake and builds

- [ ] Fetch Brickwright, bw-board, bw-circuit-ui, ACK, CrispBASIC and Cowgol main branches and PR heads before each batch. Record the exact Brickwright tree, vendor pins, PR heads checked and any outstanding checks in the build receipt. Reconcile already-merged work and qualified open PRs before opening a parallel fix. Merge only the exact green heads. Keep overlapping hosted jobs to a minimum.
- [ ] Serve the clean production web build with the same packaged assets and policy configuration used by the tests. Give the owner its URL, full filesystem path and revision. Keep a previous build available until the replacement passes the reproduction tests.

## Editor, Profiles and choice routing

- [ ] Test narrow Code panes, page zoom and split view. Use the actual toolbar hit targets. Run, Stop, Examples and machine selection must fit, and the overflow menu must expose collapsed actions. Test widths including 820 CSS pixels with Web Serial unavailable.
- [ ] Use the route registry for languages, machine choices, profiles, and the matrix. Hide a Profile row when there is no local choice or meaningful setting. Keep other-machine choices under Code actions. Test Generic 8052 C and Pico Python specifically. Verify switching language after selecting and running Arduboy, plus Stop and switching away.
- [ ] Test Scratch and machine variants of lessons with the same title. Scratch Pseudocode that uses speech opens the Scratch stage and produces the bubble. Pico Python runs MicroPython and prints through Controller. Pico Pseudocode excludes the Scratch-only variant.
- [ ] Keep source, profile, circuit and machine selection transactional. Test cross-machine consent, default selection, Undo and Redo with an actual wired lesson. A user-selected profile and an existing example must survive an unrelated route selection. Stop, a failed build or a cancelled picker must leave the editor interactive.

## Execution and output

- [ ] For each catalog entry with pins or parts, validate the actual target pin vocabulary and its circuit bindings. Load Circuit with the selectors rail and instruments collapsed, then allow either to reopen. Verify the ESP8266 chaser advances all eight LEDs, stays in Circuit, and rejects an old draft that uses GP25. Repeat with the blue Run and green flag.
- [ ] Verify rendered behavior, including the ATtiny85 Timer0 PWM bench and both Eater 6502 reports. The warning-light subroutine may drive only PB0. Alternate two LEDs may drive only PB0 and PB1. A reused circuit must not play another lesson's shipped ROM. Check all remaining GPIO and firmware recipes with declared pin/power/observable-output assertions.
- [ ] On console routes, let first real output select Controller and render in a serial widget. An explicitly wired run stays on its circuit unless the user opens Controller. Test the STC89 temperature lesson, Pico MicroPython and KIM-1 BASIC countdown. Run KIM-1 with the configured compiler and assert 6, 4, 2, 0 in the monitor transcript. Without the compiler configuration, omit Run and retain the supported export.
- [ ] Test debugger entry, breakpoint, line/statement and instruction stepping where supported, Continue, exit and Stop. Verify that RISC-V GCC entry stepping reaches authored lines and that normal exit disables unavailable commands. Put status and PC in the debug toolbar. Leave errors and actionable warnings dismissible with a named close control and preserve the diagnostic in the Code log.
- [ ] Arduboy Pseudocode currently has a Scratch Blocks conversion route. Keep the matrix explicit. For native support, implement a compiler path with documented display, buttons and timing semantics, then qualify actual Arduboy screen or input behavior before publishing simulator examples. Maintain the existing C sketch and HEX routes.

## Controller lifecycle

- [ ] Drive machine transitions in both directions across trainer, console, circuit, console-game and Scratch routes. Include CP1 → Calliope, CARDIAC → ATtiny, Pico console → Scratch and same-machine reruns. Both edit and play must suppress detached faces. User-created controls and undoable layout changes must survive.
- [ ] Put board faces and machine serial output on the shared widget grid. Verify Calliope and micro:bit as independent widgets, then audit the other machine panes for bypasses. Exercise move, resize, Remove, Undo, fullscreen serial, reconnect, Stop, and a late message from the old session. The live board and serial source must remain the same through layout operations.

## Exhaustive test bank

### Reseat audit

Compared the 140 files replaced by `22f2399c9c` with that commit's parent
and replayed the seater on the original inputs. The pass omitted header
terminals in three Mega lessons. The solver reproduced the lost D13 blink
and all eight missing D22–D29 output drives. The A9 potentiometer still
changed the ADC voltage, but its wire missed the drawn header.

- [x] Repair the header lists and wire anchors of all three reseat regressions.
  Exercise D13 and each D22–D29 output on the real seated bench. Move the
  A9 potentiometer to three positions and check the simulated voltage.
- [x] Add the missing header terminals to the two independently generated
  ultrasonic variants, Mega D22 and ATmega168P D12. A trigger produces a
  low–high–low echo on each input before and after the declaration update.
- [x] Trace how the benches lost their terminals and add a regeneration check.
  The Mega and ultrasonic losses came from bw-circuit-ui's seating power pass:
  it compared `D13` with the sidecar's `d13` case-sensitively, skipped the
  wire, then replaced the list with the supply pins (fixed in
  bw-circuit-ui#216, `cdf852c`). The STC losses came from hand edits to the
  vendored benches (`c726c7d8a5`, `ab87dc9f6e`). sb3-creator's authored
  transform declares every MCU net wire and was not at fault.
  `scripts/lib/circuit-terminal-audit.mjs` now fails any wire endpoint that
  names a pin its part does not declare: in `sync-examples.mjs` before
  anything is written, in `test/circuit-terminal-declarations.test.mjs` over
  the shipped corpus, and in sb3-creator's bench generators before each write
  (`gen-device-benches`, `seat-lab-benches`, `reseat-mirrored-dips`,
  `normalize-controller-seating`, `vendor-flat-partitions`). Removing the pin
  from today's benches reproduces all 20 confirmed losses. sb3-creator at
  `980de9f` still carries them, so the next sync would have reverted the repairs.
- [ ] Review the 74 flat Nano/Pico files flagged for omitted supply terminals.
  Their supply nets all resolve and their simulated rail voltages agree within
  50 mV with a copy that declares the terminals explicitly. Check rendering
  and full program behavior through the flat-export route before regenerating.
- [ ] Add a reseat gate for every affected board family. Compare authored
  connection pairs before and after the generator, check that each physical
  endpoint exists in the part's terminals and rendered geometry, and assert
  representative sensor, LED and supply behavior. Done so far: the generators
  already refuse a changed net partition, and the declared-terminal audit
  covers every endpoint on every family. The 780 omitted supply endpoints in
  219 flat files are a ratchet (`SUPPLY_BASELINE`) that may only fall. Still
  open: rendered-geometry checks and per-family behavior assertions.

The expanded chip audit loaded 2,265 files with MCU, board, or related chip
models. It found four remaining signal declarations to fix, all on flat
STC variants. STC12 `arduino-05-while-statement` left its P1.4 PWM LED dark.
Three STC12/STC15/STC89 `arduino-06-ping` variants omitted the P1.1 echo
terminal even though the simulator still read its pulse. The seated and
flat fixtures now declare these wires and have electrical regression tests.
The signal wires had been moved by `c726c7d8a5` (PWM) and
`ab87dc9f6e` (echo) without updating the chip terminals.

The 140 historical reseats touched 69 controller-bearing files. The only
lost MCU terminals were in the three Mega lessons described above. Compared
before and after the pass, Pico's two potentiometer readings, button input,
and two LED paths retained their measured behavior. The wider audit found
219 flat files with omitted supply terminals across seven part kinds.
All supply nets resolved and their voltages stayed within 50 mV when the
missing supply terminals were declared for comparison. Export rendering
and full program behavior remain separate checks.

The LED census measured 1,282 seated and 722 flat responses with a stable
polarity. Each surface reported the same five STC declaration differences.
Direct clocking on the two affected shift-register boards and output
driving on the three optocoupler boards matched the examples' raw pin
instructions. The census now keeps the Nano's seated rail leads connected
to the swapped supplies during its deliberate inversion test.
All selected bench checks passed after rerunning the two larger AVR shift
register cases with a longer test budget. The set covered 10 thermostat
benches, 11 shift-register benches, 11 optocoupler benches and the STC12
calibration bench.

The current catalog has 274 available profile rows and 5,525 example/profile
assignments. Every row has at least twelve titles. The two open-ROM BASIC
profiles now have actual simulator-output checks for all twelve of their new
listings. The third profile uses owner-supplied CPC 6128 ROMs and has source
validation for its twelve listings. The inventory is a selection manifest,
not a record of 5,525 successful executions.

### Functional matrix run, 2026-12-10

`scripts/verify-code-example-matrix.mjs` drives the inventory in a real
browser, one fresh page per route row, and fails a case on empty output,
stale output, a wrong route or a program that never starts. Window chrome,
interpreter banners and boot status lines do not count as output. The first
run was stratified, not exhaustive (the full 5,561 cases would take about
13 hours on this machine): two examples on every one of 277 rows, then up
to twelve on each of the 51 rows with any failure. Of 1,064 distinct cases,
570 passed (58 only on a changed screen canvas), 386 failed and 108 were
unavailable. 218 rows passed completely.

Product failures to fix:

- [ ] Cowgol, every route: the offline asset fails SHA-256 verification
  (`cowfe-16bit.mjs`, `em22/cowfe-em22.mjs`, `em44/cowfe-em44.mjs`); 106 of 108 cases.
- [ ] AVR assembly on Uno, Nano and ATmega328P stops after "Assembled N bytes …
  booting the AVR8js bench" and no bench appears (23 cases).
- [ ] Z80 Spectrum assembly stops after "booting the Z80 bench" (10 cases).
- [ ] i8086 SmallerC: five cases stop at "booting the 8086 DOS bench"; reverse-array
  and factorial raise `8086: opcode fe not implemented`.
- [ ] i80386 SQLite on FreeDOS: only the first run in a page works; later runs
  report "The SQLite machine is no longer running" (11 cases).
- [ ] micro:bit and Calliope (Micro)Python: the REPL banner appears but
  `display.scroll` output does not (5–11 of 12 per row; some need input, check by hand).
- [ ] ATtiny88 Arduino sketches load but stay "not running" (11 of 12).
- [ ] Check by hand: CrispBASIC SDL waits at "Press Start in Controller Widgets";
  STM32F030 C `c-direct-stm32-pa5` and `starter-serial-echo` show nothing.

Inventory and harness gaps:

- [ ] `stage:pascal:pascal-p5` lists the ACK Pascal examples, which that route cannot run.
- [ ] The audit lists both `asmExamplesFor()` starters and their `asm-*` library
  copies; the picker shows one of each pair (19 cases).
- [ ] Pico MicroPython rows duplicate the Pico Python rows; there is no MicroPython tab.
- [ ] rcx, spike and w65c02 rows have no Code machine entry; `stc89c52rc:basic:bbc-c89`
  offers Download only.
- [ ] The audit omits KIM-1 BASIC (it passes when added) and the KIM-1 trainer
  shows its program outside the Code editor.
- [ ] 96 register-only 8051, Pico and STM32F030 lab programs need a register or
  memory assertion; 66 input-driven cases need a stimulus; 22 click timeouts
  need a rerun with the visible-only filter.

Unavailable without owner media or hardware: PDP-11 V7 (48), G-Pascal (12),
CPC 6128 BASIC (12), pico-usb (4).

- [ ] Generate the cases with `node scripts/audit-code-example-coverage.mjs --cases`. Resolve every example against its declared machine, language, profile and run or export action. Add expected observable output for each runnable case, and validate produced artifacts for export-only cases. Use an accepted fixture for firmware, ROM and media that require consent. Carry a separate unavailable result for policy-gated or unconfigured routes.
- [ ] Shard the inventory by route, use a real browser for the editor journeys, and retain deterministic compiler or simulator tests where available. Unit and live tests must fail on an empty output, stale output from the previous case, an unexpected route or widget, or a program that never starts. A route count or successful compiler call alone does not qualify execution.
- [x] Fill the three zero-example profiles identified by the inventory. C64 BASIC, CrispBASIC CPC and the owner-ROM CPC BASIC profile each now have twelve lessons.
- [ ] Qualify the owner-ROM CPC BASIC set with supplied media and complete runtime checks across the full inventory.
- [ ] Commit the fixes and qualification together. Close an item only with exact source and runtime evidence, and keep the remaining cases visible.
