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

Product failures (fixed on `integrate/dec9-wiring-gate`, browser-verified unless noted):

- [x] Cowgol: the SHA-256 failures came from a preview built with stale assets, not
  the pinned files. `scripts/verify-cowgol-wasm-build.mjs` now guards the pinned bytes in CI.
- [x] AVR assembly (Uno, Nano, ATmega328P): the debugger never mounted, so the image
  waited in `__bwPendingMedia`; Assemble & Run now opens it. The status then stayed on
  "booting the AVR8js bench" while the program ran; it now changes to "running on the
  … bench" once the debugger starts the machine.
- [x] ARM (Pico, STM32F030) and STC assembly: same missing debugger open. STC labs were
  also listed twice per chip (library copy plus starter); the picker now hides a copy on
  every listed machine that offers the starter.
- [x] Z80 Spectrum assembly: the Spectrum lessons were also offered on the bare Z80
  bench, where they cannot run; they are now Spectrum-only.
- [x] i8086 SmallerC: SmallerC emits 80186 code. The build now names the variant, and
  the debugger's assembly hand-off forwards it to the DOS bench (it was dropped there,
  hence `opcode fe not implemented` and the boot hangs). The 8086 blocks, C and BASIC
  routes now share the assembly delivery: the debugger opens, and the status says
  "running on the 8086 DOS bench" instead of "booting…" after the program has run
  (13 of 13 pass).
- [x] i80386 SQLite: a stale session from an earlier run was reused; it is now
  checked for liveness and replaced (12 of 12 pass).
- [x] micro:bit / Calliope: a harness gap. A still image (`Image.HEART`) never changed
  between pixel samples; the harness now reads the simulator's LED matrix (58 of 58 pass).
  The P0 lesson could never light its LED (this simulator cannot drive `read_digital`);
  it now uses touch, and the Sensors strip offers P0–P2.
- [x] ATtiny88: consecutive sketches run in one page; not reproducible after the
  debugger fixes.
- [x] CrispBASIC SDL: the program waits for the display's own Start; the harness presses
  it (passes).
- [x] KIM-1 trainer: an example picked from another machine loaded the trainer bench,
  and the bench's first board-ready (no KIM-1 part yet) deselected the trainer for a
  moment; that route change cancelled the selection, so the bench's Wired I/O program
  stayed. The selection now owns route changes while its bench loads (12 of 12 pass).
- [x] STM32F030 C: `c-direct-stm32-pa5` passes; `serial-echo` passes (serial stimulus).

Inventory and harness:

- [x] `stage:pascal:pascal-p5` has its own 12 P5 lessons; ACK-only examples are excluded.
- [x] The audit mirrors the picker's starter/library dedupe, gated routes are listed as
  unavailable, MicroPython rows identical to Python rows are dropped, KIM-1 BASIC is mapped.
- [x] Register-only labs: the harness reads `runner.inspect()` and checks an 8051 lab's
  `Observe: R7:R6 = D213 hex`; other assembly counts non-zero or changed registers.
- [x] Input-driven cases: A/B/P0 on the micro:bit simulator, a serial line to UART
  programs; programs that need a learner-wired button report `needs-input`.
- [x] Transient hosted-toolchain network failures are retried once.
- [x] Mega CrispBASIC Circuit (28 of 30 pass) once the engine is packaged. Local
  preview builds lack `static/crispbasic/` unless `npm run build:crispbasic` (or
  `package:crispbasic` from a built `.build/wasm`) runs first; CI packages it. The two
  remaining cases (`ssd1306-stop` with no fresh output, `servo-stop` hitting the hosted
  simulation request limit) passed on 2026-12-15 (see "Open cases closed, 2026-12-15").
- [x] Pico assembly (12 of 12) and AVR assembly (12 of 14; the two wired-button
  lessons reported `needs-input`) on the final build. AVR assembly is 14 of 14 on the
  Uno, Nano and bare ATmega328P since 2026-12-15.
- [x] `--init-script FILE` lets one case run with page instrumentation (the KIM-1 cause
  was found that way); console text is judged line by line.

Unavailable without owner media or hardware: PDP-11 V7 (48), G-Pascal (12),
CPC 6128 BASIC (12), pico-usb (4).

- [ ] Generate the cases with `node scripts/audit-code-example-coverage.mjs --cases`. Resolve every example against its declared machine, language, profile and run or export action. Add expected observable output for each runnable case, and validate produced artifacts for export-only cases. Use an accepted fixture for firmware, ROM and media that require consent. Carry a separate unavailable result for policy-gated or unconfigured routes.
- [ ] Shard the inventory by route, use a real browser for the editor journeys, and retain deterministic compiler or simulator tests where available. Unit and live tests must fail on an empty output, stale output from the previous case, an unexpected route or widget, or a program that never starts. A route count or successful compiler call alone does not qualify execution.
- [x] Fill the three zero-example profiles identified by the inventory. C64 BASIC, CrispBASIC CPC and the owner-ROM CPC BASIC profile each now have twelve lessons.
- [ ] Qualify the owner-ROM CPC BASIC set with supplied media and complete runtime checks across the full inventory.
- [ ] Commit the fixes and qualification together. Close an item only with exact source and runtime evidence, and keep the remaining cases visible.

#### Open cases closed, 2026-12-15

Both were fixed on 2026-12-12 (`da1d6e9a9`, `c20e5113e`) and checked again on
2026-12-15 in the matrix against a production build of `91a2907b3` (integrate,
`build:gui:force`, `package:crispbasic`, `sync:makecode`), served on a Colab CPU VM.

- [x] Mega CrispBASIC `basic-arduino-uno-crispbasic-ssd1306-stop` and `-servo-stop`
  (route `arduino-mega:basic:crispbasic-circuit`): both pass with
  `stoppedPeripheral` set. **Cause:** the generated Stop lessons
  (`code-example-crisplib-bench.js`) wrapped the whole device transaction in
  `FOR repeatCount%=1 TO 60`. Every pass sends simulation requests, so the run used up
  the CrispBASIC session's own simulation or solver request budget ("Simulation request
  limit reached" on the servo) before Stop could be exercised. The OLED run had only
  repeated the same frame when it ended, so the matrix saw no fresh output. This is the
  in-browser session budget, not an external rate limit, so no product decision was needed. **Product fix:** the
  OLED and servo Stop lessons run one transaction, then hold on
  `INPUT "Press Enter to finish, or click Stop"`, so the drawing or servo position stays
  visible until the learner stops. **Harness fix:** for `-ssd1306-stop`/`-servo-stop`
  the matrix waits until the peripheral is active (the OLED is on with the expected
  framebuffer bytes, or the servo signal is a pulse), presses the CrispBASIC Stop, and
  passes only when board power, the external clock and run ownership are released.
- [x] AVR assembly wired-button lessons `avr-input-follow` and `avr-button-latch`:
  14 of 14 on `arduino-uno`, `arduino-nano` and `atmega328p` (`asm:atmega328p`), 42 of 42 in
  all. **Cause:** a harness gap. The lessons read a learner-wired button, and the
  matrix had no stimulus for one. **Fix:** before Run, the harness loads a circuit
  through the page's `bw-load-firmware-circuit` event: a button from D2 (PD2) to ground
  and an LED with a 330 Ω resistor on D8 (PB0). It waits until the installed board
  holds that LED, because the load callback can fire for the board being replaced. It then
  presses and releases the button twice with `board.setControl` and compares the LED
  levels: follow `off,on,off,on,off`, latch `off,on,on,off,off`.

Reproduce: `node scripts/verify-code-example-matrix.mjs <url> --route
arduino-mega:basic:crispbasic-circuit --ids
basic-arduino-uno-crispbasic-ssd1306-stop,basic-arduino-uno-crispbasic-servo-stop --trace`
and `--route arduino-uno:asm:atmega328p` (likewise Nano, ATmega328P).

#### Full sharded matrix, 2026-12-15

How it ran (repeatable; do not run the full matrix on the shared Mac):

- **Build:** `91a2907b3` (main after #2789), made with `npm run integrate`,
  `npm run build:gui:force`, `npm run package:crispbasic`, `npm run sync:makecode` and
  `npm run sync:picomicropython`. `static/makecode/` and `static/pico-micropython/` were then
  copied into `packages/scratch-gui/build/static/`, because they are synced after
  webpack has copied `static/`. The build was packed as a tarball.
- **Harness:** `3148b3b37` = that tree plus a toolchain-pack gate. A fresh profile has no
  CrispLLVM pack, because the learner installs one with consent in Settings → Toolchains. The
  nine LLVM rows (108 cases) therefore report `unavailable`, like owner-ROM routes;
  `scripts/verify-llvm-*.mjs` install the pinned packs and qualify those routes.
  That commit changes only the harness, so the build is the same.
- **Inventory:** `node scripts/audit-code-example-coverage.mjs --cases` at `91a2907b3`,
  frozen and passed as `--cases`. It holds **6,158 cases on 304 rows**, up from 5,561.
- **Where:** two Colab CPU High-RAM VMs (8 vCPU, 50 GB each), started with
  `colab new -s NAME --high-mem`. Each VM had Node 24, Playwright 1.62.1 with its own
  Chromium, and `jszip` (the harness imports `sb3-creator.js` for pseudocode rows).
  The repo was a `--depth 1` clone at the harness commit. The build was served with
  `serve-brickwright-preview.py` on port 8601.
- **Shards:** `--shard i/8`, four parallel pages per VM (1–4 and 5–8), each with
  `--max-load 3 --max-load-wait 300 --out /content/full/shard-i.json --shots
  /content/full/shots-i`. Four pages kept an 8-vCPU VM at load 4–8.
- **Results:** `shard-i.json.jsonl` is written as cases finish; `shard-i.json` is written at
  the end with `summary` and `byReason`. Copy them off the VM before `colab stop`.
- **Summarise:** per route row from the JSONL files, for example
  `cat shard-*.json.jsonl | jq -s 'group_by(.route) | map({route: .[0].route,
  pass: map(select(.status=="pass")) | length, fail: map(select(.status=="fail")) | length,
  unavailable: map(select(.status=="unavailable")) | length})'`; list failures with
  `jq -r 'select(.status=="fail") | [.route,.id,.reason,.detail] | @tsv'`.

Two environment faults were found and fixed before the counted run. Without `jszip`,
every pseudocode row failed as `harness-error`. Without a toolchain-pack gate, every
LLVM row failed as `error-diagnostic`.

**Re-run of failures.** Every failed case was re-run on one page per VM with harness
`9fdd97b46`, which adds two fixes: the Arduino D2 button stimulus and retargeted pin
numbers in the source check. Before that pass, `static/labwired/` (`node
scripts/sync-labwired-wasm.mjs`) and `static/esp32s3/` (`node scripts/sync-esp32s3-roms.mjs`)
were added to the served build. CI's production job syncs both, but the local build steps
had not. The SPIKE row's 153 identical `harness-error` cases were sampled with 5. The
re-run result replaces the full-run result. Of 278 re-run cases, 78 now pass and 12 are
`unavailable`, all of them uninstalled LLVM packs.

**Results (6,158 cases, 304 rows):** 5,321 pass, 500 unavailable and 337 fail.
249 rows pass completely, and 27 rows still have a failure. Recovered on the re-run:
the D2 button lessons (Uno, Nano, Mega: 12), the `as5600` lessons on Mega, ESP8266,
micro:bit, STC89C52RC and STM32F030 (10), and 56 cases that failed only under four-page
load. Those include the STC assembly, C and ACK starters (21), the Pico, ESP8266 and STM32
`direct-c` LED tests, and some Electron gallery examples: 10 on `pico:basic:pico-bbcbasic`,
9 on `stage:basic:crispbasic` and 7 on `z80:basic:bbc`. Also recovered: three
`stage:nqc` starters, the CrispBASIC `dc-motor-pwm` and Pico `button-led` lessons,
`riscv32` `tcl-branch` and `z80` `c-sdcc-z80-port-mask`. A four-page VM is therefore not
enough to call a timing-sensitive case failed. Re-run on one page before filing. The rows
that still fail:

| Route | pass | fail | unavailable |
| --- | --- | --- | --- |
| `spike:pseudocode:blocks-circuit` | 0 | 154 | 0 |
| `pico:basic:pico-crispbasic` | 13 | 37 | 0 |
| `stage:basic:crispbasic-sdl` | 63 | 37 | 0 |
| `stage:basic:bw-crispbasic-wasm-arcade` | 12 | 12 | 0 |
| `stage:basic:bw-crispbasic-wasm-build-run` | 12 | 12 | 0 |
| `stage:basic:bw-crispbasic-wasm-circuit` | 12 | 12 | 0 |
| `i8086:basic:i8086-ubasic` | 0 | 12 | 0 |
| `stage:basic:crispbasic` | 42 | 11 | 0 |
| `rcx:nqc:robot-lab-rcx` | 4 | 10 | 0 |
| `pico:basic:pico-bbcbasic` | 41 | 9 | 0 |
| `z80:basic:bbc` | 44 | 6 | 0 |
| `microbit:pseudocode:microbit-pseudocode` | 17 | 5 | 0 |
| `stage:nqc:robot-lab-rcx` | 9 | 3 | 0 |
| `atmega168p:basic:bw-basic-avr-board-run` | 0 | 2 | 10 |
| `calliopemini:pseudocode:microbit-pseudocode` | 10 | 2 | 0 |
| `stc89c52:asm:stc89c52` | 12 | 2 | 0 |
| `stc12c5a16s2`, `stc12c5a60s2`, `stc15f2k60s2`, `stc15w408as`, `stc89c52rc` `:asm:` | 12 each | 1 each | 0 |
| `stc12c5a60s2`, `stc15f2k60s2`, `stc89c52rc` `:pseudocode:blocks-circuit` | 89–136 | 1 each | 0 |
| `i8086:tcl:dos`, `stage:tcl:dos` | 11, 12 | 1 each | 0 |
| `stm32f030:c:direct-c` | 12 | 1 | 0 |

New failures (each still failed on the single-page re-run):

- [ ] `spike:pseudocode:blocks-circuit` (154): the inventory lists the 153 Robot Lab `.ldr`
  models as SPIKE pseudocode examples, and loading each times out in the harness
  (`locator.waitFor`). `spike01-obstacle-avoid` loads but switches the machine to
  `stage`. Decide whether `.ldr` models belong in the Code inventory. If they do, load
  them through the Robot gallery path, as `runRobotGalleryExample` does.
- [ ] Electron gallery examples on other profiles (`electron-*`): `pico:basic:pico-crispbasic`
  37 `never-started` (Run disabled after loading), `stage:basic:crispbasic-sdl` 37 `timeout`
  (stuck at "Press Start in Controller Widgets."; the SDL Start stimulus does not reach
  these), `stage:basic:crispbasic` 11 and `pico:basic:pico-bbcbasic` 9 ("editor did not
  change after loading", or `locator.fill` timeouts), and `z80:basic:bbc` 6. These arrived
  with the shared gallery (#2668). Check whether the picker's shared selection transaction
  loads them into Code, and teach the harness that path.
- [ ] `stage:basic:bw-crispbasic-wasm-{arcade,build-run,circuit}` (36): the
  `basic-crispbasic-sdl-*` lessons offer only `bw-basic-run` and `bw-basic-run-sdl-arcade`,
  not the profile's compiled-WASM action. The other 12 lessons on each row pass.
- [ ] `i8086:basic:i8086-ubasic` (12 of 12): no output within 150 s.
- [ ] `rcx:nqc:robot-lab-rcx` (10) and `stage:nqc:robot-lab-rcx` (3): `locator.click`
  timeouts or no output within 30 s.
- [ ] micro:bit pseudocode `pin-pulse`, `pin-monitor`, `mb02-sensors`, `mb04-radio`,
  `mb05-faceplate-matrix`, `mb07-stepcounter` (5 of 6 still fail), and Calliope
  `pin-monitor` and `tilt` (2): no output within 30 s. The tilt stimulus applies only to
  `microbit-pseudocode-tilt`, so Calliope's tilt lesson never gets one.
- [ ] `atmega168p:basic:bw-basic-avr-board-run` `c99-output-high` and `c99-pulse`: the
  row has no Run action in this build (10 cases `unavailable`), but these two load a wired
  LED circuit and then offer `bw-crisplib-circuit-run`. Decide which route owns them.
- [ ] STC assembly `asm-stc12c5a60s2-lookup` on six STC routes, plus `carry` once on
  `stc89c52`: assembled and running on the simulator, with no observable output in 90 s.
- [ ] Pseudocode `79-a2-sampler` on `stc12c5a60s2`, `stc15f2k60s2` and `stc89c52rc`:
  `Cannot read properties of undefined (reading 'replace')`.
- [ ] `tcl-branch` on `i8086:tcl:dos` and `tcl-branch-stage` on `stage:tcl:dos`: no
  output within 150 s.
- [ ] `stm32f030-starter-serial-echo`: needs-input. The serial stimulus did not fire
  within 90 s; it passed on 2026-12-10.

Raw results (per-shard JSONL, the re-run JSONL and `merge.py`, which applies re-run
over full run) were kept off the repository and deleted after this summary. Re-create
them with the recipe above.

### December 12 production qualification

The VPS production build was made from `a93d50a5ff01a1d8605705788755674eb92917ac`,
based on `181d14fe4a60821ad27065a8e9b5547397d04575`. All 82 emitted Cowgol
assets match their pins. The 81-file CrispBASIC interpreter package was verified
against the locked build record. Pico firmware was staged and hash-checked
before the full matrix started.

- Chromium passed Pico MicroPython (including the narrow toolbar), Mega D13
  external and onboard blink, Mega D13/A9/D22–D29 rendered anchors in the seated
  and flat variants, ESP8266 chaser via both Run controls, and CP1 → Calliope
  cleanup with editable Controller widgets.
- Both Mega CrispBASIC Stop examples now finish one device transaction and hold
  its result while the learner chooses Stop or Enter. The browser matrix checked
  real OLED framebuffer bytes and the servo pulse before Stop, then checked
  release of power, clock and run ownership. The independent browser harness
  also passed both early cancellation tests.
- All 12 portable BBC BASIC + Z80 lessons ran through Code in Chromium.
  The worker suite independently checked their numbers, guest instruction
  counts and cycles.
- The new physical circuit checks pass on the seated and flat Mega examples.
  They cover the external LED on D13, the individual LED each D22–D29 pin
  drives, and A9 at three potentiometer positions. The geometry inventory
  also checked 7,361 wired Uno, Nano, Mega and Pico endpoints across the corpus.
- Upstream bw-circuit-ui commit `62ef731` uses the designer's device-aware
  footprint resolver in automatic seating and reseating. Its regression
  checks cover ESP8266, ATmega168P and STC89C52RC. The commit is local and
  awaits integration. The current production preview uses the existing
  pinned dependency.

The four full matrix shards cover 5,447 cases across a 284-row inventory.
They run two at a time on the VPS. The build, frozen inventory, per-shard
progress and completed reports are in
`/mnt/volume1/brickwright-dec12-matrix-qualification/.git/evidence`.
The focused reports are `focused-routes.log`, `pico.log`,
`focused-matrix.json`, `crisplib-early-stop-retry.log`, and `z80-matrix.json`.
The full shard reports are pending. A follow-up AVR harness run waits for
the installed board rather than the earlier Circuit load callback. Both Nano
button lessons passed the follow-up. The harness also now derives expected
Pseudocode from the same retargeter as the picker. Three previously reported
source mismatches on ATmega168P and ATtiny85 passed in Chromium after that change.
The remaining board-family rendering and behavioral checks stay open above.

The running baseline exposed board-only examples advertised on machines where the
loader required a missing bench. The picker and coverage inventory now use that
same bench decision for catalog programs, including programs that have no
external circuit on their authored machine. Chromium verified that the two
reported micro:bit and SPIKE examples are absent for ATmega168P and that the
micro:bit lesson remains loadable on micro:bit.

The Arduino GPIO sketches that read D2 now load a real momentary button on the
Uno, Nano and Mega. The browser check presses D2 and verifies that the onboard
LED stays off while held, pulses on release, then goes off again. All three
machines passed on build `ffb3d351d8`. Follow-up builds and the targeted
results are under `/mnt/volume1/brickwright-dec12-catalog-evidence`. The
original four shards retain their original inventory and build identity.

The revised inventory lists 5,327 cases across 284 rows. All 276 available
profiles in the VPS inventory have at least twelve titles. Eight profiles
are reported separately as unavailable. Title coverage does not substitute
for execution evidence.

Build `c3e5c1480a` also fixes two examples that compiled or started without
the expected output. The Calliope P0 lesson now uses simulated touch. Its
browser check observes the centre pixel switch on and off as P0 is touched and
released. The Ben Eater C VIA-mask lesson now loads the wired LED bench and
the browser observed exactly LEDs 1, 3 and 5 light.
