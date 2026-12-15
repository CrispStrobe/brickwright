# Brickwright improvement plan

## NES and Amiga — scoped native guest roadmap, 14 December 2026

The [cross-project NES/Amiga roadmap](docs/NES-AMIGA-ROADMAP.md) scopes RETRO-00–04, NES-01–07 and AMIGA-01–09 with exact owners, dependencies and measurable gates. All new guest tasks open. Reuse released LLVM-MOS, revived ACK 6502 and 68000/Musashi, CrispBASIC and CrispLogo C generation, existing SDL/Arcade AOT and Code source-stepper; do not redo them. P0: NROM/OCS machine and artifact contracts, TetaNES/vAmiga core audits, base-68000 bare image/minimal ROM, extend existing MOS pack, split portable Arcade runtime and add shared debugger adapters. Then qualify CrispLib services, compact BASIC/Logo and constrained Arcade guest output; HUNK/OS and expanded mappers/other languages separately. Scratch C backend stays NA-03d; modern NA/CBAPP packages remain independent. Original media only, no proprietary ROMs or silent license expansion. Supplier plans are linked from the shared roadmap.

## Native graphical applications — 14 December 2026

The [native application compilation roadmap](docs/NATIVE-APP-COMPILATION-ROADMAP.md)
scopes actual compiled app exports for macOS, Windows, Linux, Android, iOS and
web, with graphics, input, audio, resources and saved data. All NA tasks are
open at the parent level. The [first source/build contract](docs/NATIVE-APP-CONTRACT.md)
implements the NA-00/01 snapshot and receipt foundation and the NA-10 CLI
validation path, with default PR source checks. A bounded Linux provider is
available below. Broader native lowering, SDL host integration and platform
qualification remain open. Existing MCU firmware,
JS/Python packages and interpreter bundles retain
their own support claims; none alone closes this new application goal.

| Tasks | Scoped delivery |
| --- | --- |
| NA-00/01 | Current authored-source/Blocks snapshot, strict loss diagnostics, application profiles and immutable build receipts |
| NA-02 | Compare PXT typed-IR and project-model lowering; reuse SDL/runtime code; prove one graphical AOT app |
| NA-03/04 | Compiled profile semantics and scheduling, sprite/game APIs, versioned SDL host |
| NA-05a/b/c | Linux, macOS and Windows binaries/packages, qualified per CPU |
| NA-06/07/08 | Android, iOS and graphical Wasm apps with actual lifecycle/device/browser evidence |
| NA-09 | Adopt the [CrispBASIC compiled-app SDK](https://github.com/CrispStrobe/CrispBASIC/blob/main/COMPILED-APP-ROADMAP.md), including its C graphics host and platform packages |
| NA-10/11 | Editor/CLI build providers returning real artifacts, source maps, corpus and release qualification |

Pseudocode can own the authored document; the current block graph remains the
shared converter representation. Derived C/BASIC/game models stay tied to that
source revision. SDL is the platform library, and Clang plus each target SDK
is the initial modern app toolchain; CrispLLVM graphics profiles and ACK
targets require their own qualification. **LGPL is accepted by the owner**;
record the actual dependency and distribution requirements rather than
replacing a suitable component solely because of that license.

Start with NA-00/01/02 and one Linux graphical AOT slice, then deliver the
desktop cells and mobile/web hosts independently. CrispBASIC supplier work
can proceed in parallel. Generated source projects are useful intermediate
exports; NA-10 completes only when it returns the requested runnable package.

The [experimental Linux package command](docs/LINUX-AOT-PACKAGING.md) now
delivers a relocatable x86-64 ELF archive for the admitted Arcade TypeScript
subset, with source/runtime hashes and declared system SDL2 dependencies.
Its focused qualification executes the extracted binary without the original
build tree or development tools on PATH. The [experimental NA-10 CLI
provider](docs/NATIVE-APP-LINUX-PROVIDER.md) now connects an explicitly admitted
authored JavaScript/Arcade snapshot to this builder through `brickwright app
build`, with shared receipts, statement maps, progress and cancellation.
Ordinary authored Arcade Code documents can now keep their reviewed editor
preferences, including either BASIC line-number setting, in that build input.
The actual editor save/reopen path and the public CLI-to-ELF replay share one
complete fixture. Preference-only edits keep the native program unchanged but
change the source/receipt identity; authored edits change native behavior.
Unknown modes and external assets still refuse. See the
[saved document milestone](docs/NATIVE-APP-COMPILATION-ROADMAP.md#saved-editor-document-delivery--14-december-2026).
The [authored saved-project handoff](docs/NATIVE-APP-COMPILATION-ROADMAP.md#authored-saved-project-delivery--14-december-2026)
also reads that selected Arcade document directly from a current `.sb3`.
The source receipt binds the original archive separately from executable
resources. The actual editor/GUI save routine supplies the native fixture;
relocated ELF checks distinguish unrelated saved media changes from authored
program edits. Other project surfaces and external runtime resources remain
explicitly outside this bounded adapter.
After relocation, `brickwright app desktop my-app --out launchers` checks
the delivery and generates a Linux desktop entry for its installed path.
The general Blocks/pseudocode/BASIC and editor export, qualified platform floor,
desktop menu presentation and other OS/CPU cells remain open under NA-05/10.

**14 December continuation.** The Linux executable, shared receipts and
desktop launcher have been rechecked, and the production editor now meets
its unchanged startup budget. Electron lesson rendering and offline project
replay also pass the supplementary browser check. [Integration PR #2759](https://github.com/CrispStrobe/brickwright/pull/2759)
remains unmerged: five CrispLib breadboard fixtures (including a keypad that
needs an upstream connector/footprint), remaining external-ROM/compiled-matrix
execution references and the zero-test Electron CPC census still block landing.
The preceding candidate passed hosted native packaging and compiled
Electron/6502 execution. The stale simulation/audit/matrix fixtures are repaired;
fresh selected integration CI is required on the resulting head.
The [continuation evidence](docs/NATIVE-APP-COMPILATION-ROADMAP.md#integration-continuation--14-december-2026)
records those integration blockers and the open native platform cells.

## 386DX on a breadboard and functional PC

The [wired 386DX milestones](docs/TARGET-EMULATOR-PERFORMANCE.md#wired-386dx-breadboard)
track W386-00 through W386-14. The supplier lessons now execute the
owned reset ROM, exercise four SRAM lanes and POST, and echo serial
input through a wired COM1 UART. Hosted acceptance passed on the
Brickwright candidate with the exact supplier pins. The combined app PR
remains open.

Next, wire PIC and PIT register accesses and timer output, then qualify
interrupt acknowledge and ordered bus ownership changes. Compare the
accelerated wired region with clock stepping before claiming equivalent
execution. ISA, DOS and protected-mode exercises need the same edited
circuit to drive the guest's I/O.

The functional PC worker on the bw-board integration branch owns CPU, memory
and devices across execution slices. It reports debugger stops, publishes video,
accepts ordered keyboard and PS/2 input, and copies mounted floppy media.
Bring the worker into the functional Machines route after the upstream pin
advances. Qualify boot, pause, Stop, reset, keyboard, mouse, and floppy export
from Controller. While the synchronous 386 route is active, give its debugger
pump the same cooperative wall-time budget as the 8086.

The [functional 386 plan](docs/TARGET-EMULATOR-PERFORMANCE.md#functional-386-performance)
evaluates Tiny386 with one backend owning CPU, memory, virtual time and
devices. Use Sieve, TOPBENCH, Whetstone and live DOS/ELKS interaction to
qualify speed and compatibility. The CPU-only comparison informs the
experiment. ao486 is a separate RTL-based 486 investigation.

## Open work — [testing feedback and profile matrix, 2026-12-12](docs/ROADMAP-2026-12-12-TESTING-FEEDBACK.md)

That roadmap carries the open tasks with definitions of done: the nine Controller
and Code defects from a testing session (A1–A4 ship the integration, B1–B8 the
defects, C1–C3 the optional AVR binary64 compiler route, D1–D3 the corpus
differential, E the sibling repositories, F housekeeping).

## Optional Clang compiler in Code

[Compiler walkthroughs](docs/COMPILER-WORKFLOWS.md#compile-c-in-the-browser-with-clang)
cover the pinned CrispLLVM v0.4.0 package. The [LLVM roadmap](docs/LLVM-WASM-ROADMAP.md)
defines the separate acceptance checks for browser compilers, board simulators,
language services and debugging. The [Eater W65C02](docs/COMPILER-WORKFLOWS.md#run-c-on-the-eater-w65c02)
uses a separate LLVM-MOS 0.1.0 pack. The v0.4.0 release includes signature
help. [Hover and definition lookup](docs/CODE-IDE.md#clang-symbol-navigation-on-development-builds)
require the development adapter 0.8.0 or a later compatible version.

## Electron in Code — 11 December 2026

- [x] **ASM-11c** shares the [Electron debugger](docs/BBC-BASIC-6502.md#choose-how-to-run-electron) across the offline interpreter and two optional compiled Wasm targets. A single gallery feeds all three. Rewind and restore reproduce the paused CPU and live operand edits.
- [x] **ASM-11e** carries language, visits, clock, cassette and book tours, and both DODGEMS records between activities. The execution copy retains physical source lines.
- [x] **Debug compiled BASIC and 6502 together.** Both Wasm targets support F9 source breakpoints, F10 statement steps, F11 CPU steps, scalar and indexed array reads, operand edits and rewind across USR. [Walk through PIANO](docs/BBC-BASIC-6502.md#trace-a-piano-note-in-compiled-basic).
- [x] **ASM-11e learner records.** [Starter progress](docs/BBC-BASIC-6502.md#save-completed-starter-work) carries PIANO, TURTLE, SKETCH, PATTERNS, KEYBOARD and eleven more activity records. Save a separate project copy or transfer a versioned JSON file. Restore does not execute a listing.
- [x] **Qualify transfers locally.** All 152 listing and target combinations passed both ordinary and debug builds. Chromium completed all 19 Expanded activities across both targets and recovered their shared project offline.
- [x] **Preserve the offline editor during project restore.** A missing optional chunk can no longer trigger cache deletion on a worker-controlled page without evidence of a new build. Chromium verified a second offline reload after the origin closed.
- [x] **Trace [MARSLANDER](docs/BBC-BASIC-6502.md#change-gravity-in-marslander) in the editor.** Follow the English and German listings from a BASIC breakpoint to a 6502 operand edit. Keep the instruction highlighted through checkpoint replay, watch the velocity store and compare both results in BASIC. The production CI build now runs the compiled exercise against the pinned loopback service.
- [ ] **Qualify the hosted editor.** Verify the deployed compiler accepts mixed debug requests, cancellation and project replay from the isolated editor. Keep the [original Electron RAM and timing work](docs/CODE-IDE-ROADMAP.md#ide-08--runtime-expansion) separate.

## Simulated CPC 6128 and C64 with open ROMs — checkpoint 2026-12-11

The CPC 6128 and the C64 run in the browser on our chips fork. They use open ROMs: the Open CPC
firmware with its slot-7 extension ROM, and Pascual's BASIC/KERNAL. Both pass every testable
conformance entry against the original ROMs. CrispBASIC CPC and CrispBASIC Compact run on top.

**Start here:** [docs/RETRO-MACHINES.md](docs/RETRO-MACHINES.md). It lists the state of every
repository involved, the rules, the test commands and tasks T-B1 to T-H2 with definitions of
done. First is **T-B1**: land #2647 (with #2641 and #2638) on main. Then **T-B2**: rebase or
close #2639.

## Checkpoint 2026-12-11: wiring gate, Code example matrix and suite repair (#2637)

Start here if you are picking up `integrate/dec9-wiring-gate` (PR #2637). This section is
the whole handoff; the history behind it is in `lanes/2026-12-09-wiring-gate.md` and
`docs/CODE-ROUTE-REGRESSION-PLAN.md` ("Functional matrix run, 2026-12-10").

### Checkpoint 2026-12-15 (read this first)

Merged since 2026-12-11: brickwright #2784 (87cf51cbc), #2747 (2faa35228); bw-circuit-ui
#241 (fa996cfb); sb3-creator #306 (6978b0d0, main green again) and #307 (3cb21642, siblings
at bw-board 0d5c4eb6 / bw-circuit-ui e6154446; all four lab measurements pass, including
the steam-train hiss); bw-board #887 (1134d45e, closes #885).

Open, each waiting only on GitHub's queue (the free-tier account had about 290 queued runs).
Main has no required checks, so merge by hand with `gh pr merge <n> --merge`, never
`--auto`, once every check is success, skipped or neutral; if main has moved and the PR
conflicts, merge main in first:
- **brickwright #2805** (`fix/matrix-open-cases`): the matrix harness fixes and the full
  matrix results (tasks 2-4), plus this checkpoint.
- **brickwright #2781** (`feat/wired-386dx-machines`, head 2631d0969): main merged in, pins
  moved to bw-board fd543317a6 / bw-circuit-ui dc30669e7a (first merges containing both
  lines). The PR's checkpoint comment has the details.
- **sb3-creator #308**: speakers seated with a 220 ohm series resistor (task 7), on bw-board
  1134d45e. Every check green, then merge.
- **brickwright #2786** belongs to the CAD session; leave it to them.

New red on main, unowned: **6b54697e45** (CI draft guards) reformatted workflow files whose
bytes tests check. Locally about 33 tests fail against main, among them `pin-move-chain`,
`i80386-hdd-gui-*`, `ack-service-workflows`, `crispbasic-cad-ci` and `rust-notices`. See
task 10.

Main's Build (permissive base) has not completed since 77d78cfc5 (red). Each later merge
cancelled the previous run. The robot-lab groups that were red there were repaired by
#2790 to #2797 (CAD session), and two waits in
`scripts/lib/sim-lab-measurement-experiments-gate.mjs` (lines 28 and 117) are still known flaky.

### Where it stands (2026-12-11)

- #2637 carries: the declared-terminal gate; the Codex lanes (trainer browser mode,
  CrispBASIC intake, green merge gate, Code toolbar 42ca7a807, visual sketches on the
  Circuit 9009fdab3); every fix from the functional matrix run (SmallerC/8086 delivery,
  AVR/ARM/STC debugger open, KIM-1 selection ownership, CrispBASIC profile resolution,
  micro:bit/Calliope); and the repair of every unit-test failure found in a full local run.
- #2609 and then #2637 have both merged into main (#2637 as 10b14e92c, 2026-12-11).
  Main has no required status checks, so `gh pr merge --auto` merged #2637 at once,
  before CI on its final head. That head (cb3d756ed) merged main in; its CI is main's
  push CI on 10b14e92c.
- Pins: bw-board a4e8d567, bw-circuit-ui afc665ee (from the #2609 base), sb3-creator
  f7c50205 = sb3-creator main after merging its stack #300 -> #302 -> #301 (identical tree
  to the green fa7ec87f; the 47 stale ESP8266 MCU seats are gone).
- CI at fe9bc54c1: everything green except the CrispBASIC workflow's production job,
  step "Drive the Code editor routes with the qualified WASM payload". Its first five
  scripts now pass (three were brought in line with 42ca7a807/9009fdab3 and pass locally,
  `verify-code-machine-profile-regressions.mjs` end to end). The eight scripts after it in
  that step have never run on this branch, because the step stops at the first failure.
- Local full suite (`npm test` with the CI env vars below): green except the documented
  expected failures (`docs/ARCADE-888-OPEN-FAILURES.md`, LM741 v1 start-up window) and
  three host requirements listed under task 6.

Run the suite like CI: `BW_ARRAY_MENU_FAILURE_ROOT=$PWD/test-results`, and
`BW_ARRAY_NUMBER_VALUE_SOURCE`, `BW_ARRAY_NAMED_JSON_SOURCE`, `BW_ARRAY_PRIOR_BINDING_SOURCE`
each `=$PWD/test-results/arrays-number-value-input/arrays.js`, then
`node --test --import ./scripts/lib/register-gui-scope.mjs test/*.test.mjs`. Do not commit
while it runs: the atlas-six acceptance records HEAD at start and fails if it moves.

### Tasks

1. **Get main green after #2637.** (CrispBASIC workflow green on main since 77d78cfc5;
   what remains is task 10 and the first completed Build run on main.)
   Watch every workflow on main at 10b14e92c (and later). In the CrispBASIC production job, For each failing script in the step (in order:
   `verify-code-machine-and-serial-widget`, `-wired-examples`, `-example-repairs`,
   `-wired-run`, `-pseudocode-roms`, `-arduboy-python`, `-spectrum-examples`,
   `-stage-c-examples`), reproduce against a local production build: `npm run integrate`
   (build:gui:force does NOT integrate), `npm run build:gui:force`,
   `npm run package:crispbasic`, then serve `packages/scratch-gui/build` and run
   `node scripts/<name>.mjs http://127.0.0.1:<port>/`. Decide per failure whether the
   product regressed or the script predates a deliberate change (42ca7a807 and 9009fdab3
   landed with [skip ci], so several scripts were never updated); fix the right side and
   say which in the commit.
   *Done when:* every workflow on main is success or skipped. If auto-merge on green is
   wanted in future, the owner has to add required status checks to main's branch
   protection first; without them, auto-merge merges immediately.

2. **Finish the two open matrix cases.**
   Mega CrispBASIC `ssd1306-stop` (no fresh output after Stop) and `servo-stop` (hosted
   simulation request limit). Reproduce with
   `node scripts/verify-code-example-matrix.mjs <url> --ids <id> --trace`.
   *Done when:* both pass in the matrix, or each has a written product decision in
   `docs/CODE-ROUTE-REGRESSION-PLAN.md`.
   **Done 2026-12-15:** both pass on `91a2907b3`. The Stop lessons repeated the whole device
   transaction 60 times and used up the CrispBASIC session's own request budget (not an
   external limit). They now run once and hold on `INPUT` until Stop. The matrix presses
   Stop only once the OLED or servo is observably active (`da1d6e9a9`). Cause and evidence:
   "Open cases closed, 2026-12-15" in the regression plan.

3. **Teach the matrix to wire a button.**
   The two AVR wired-button lessons report `needs-input`. Add a stimulus that presses
   the circuit button (the harness already drives micro:bit A/B/P0 and serial lines).
   *Done when:* AVR assembly is 14 of 14 in the matrix.
   **Done 2026-12-15:** 14 of 14 on the Uno, Nano and ATmega328P (42 of 42). The harness
   loads a D2 button and D8 LED circuit through the page and waits for the installed board
   (`da1d6e9a9`, `c20e5113e`). It then presses the button twice and checks the LED sequence.

4. **Run the full matrix, sharded.**
   5,561 cases take about 13 hours on one machine. Run with `--shard i/n` against a
   served production build with `static/crispbasic/`.
   *Done when:* the per-row results are recorded in `docs/CODE-ROUTE-REGRESSION-PLAN.md`
   and every new failure is a checklist item there.
   **Done 2026-12-15:** 6,158 cases on 304 rows ran as 8 shards on two Colab CPU VMs, not
   on the shared Mac. Failures were then re-run on one page. Result: 5,321 pass, 500 unavailable and
   337 fail. 249 rows pass completely, and the 27 failing rows are checklist items under "Full
   sharded matrix, 2026-12-15" in the regression plan. The largest are 153 SPIKE `.ldr` models
   and the Electron gallery examples on other profiles. Harness fixes from the run:
   toolchain-pack gate, Arduino D2 button stimulus, and retargeted pin numbers. Production
   builds also need `sync-labwired-wasm` and `sync-esp32s3-roms`.

5. **Fix the ESP8266 seat bug at its root, upstream.**
   bw-circuit-ui's seat generator uses `FOOTPRINTS[part.kind]`, so an `mcu` with
   `device: 'esp8266'` got an 8051 seat. sb3-creator now drops unhonoured seats
   (`dropUnhonouredSeats`). The generator should ask `breadboardFootprintForPart` instead.
   *Done when:* a bw-circuit-ui PR makes the seater and `breadboardFootprintForPart`
   agree, with a test for a device-parameterised MCU, and sb3-creator's
   `unseat-unhonoured` pass becomes a no-op on regeneration.
   **Done 2026-12-15:** the seater had been fixed on master by f99d69f (12-14); bw-circuit-ui
   #241 (fa996cfb) fixed the remaining callers (`studgrid/keep-seats.js`,
   `gen-logic-examples.mjs`) and folded `infer-seated.js`'s copy of the rule into the
   resolver, with `test/seat-footprint-agreement.test.js`. A bare ATmega328P now gets its
   28-pin footprint. Brickwright pins ac8a1d9 (has the seater fix); re-pin to fa996cfb or later for
   the keep-seats fix.

6. **Host requirements on macOS (optional; CI is unaffected).**
   - `i80386-freedos-interaction-fixture` needs GNU binutils `as`/`ld` on PATH; it fails by
     name by design.
   - `tauri-embedded-asset-audit` needs `$CARGO_HOME/bin/cargo` (here: rust from Homebrew;
     `ln -s /opt/homebrew/bin/cargo ~/.cargo/bin/cargo` satisfies it; ask the owner first).
   - Six `i80386-hdd-gui-actual` tests run the original reader, which needs Linux `O_PATH`
     and Python 3.12. They cannot be platform-gated in place: their file is sealed and
     `i80386-conf-control-projection` rebuilds its historical bytes.
   *Done when:* the owner has chosen to install the tools or to leave these as Linux-only.
   **2026-12-15:** on this Mac, `i686-elf-binutils` is installed (put
   `$(brew --prefix i686-elf-binutils)/i686-elf/bin` on PATH; the FreeDOS fixture then passes)
   and `~/.cargo/bin/cargo` links to Homebrew's cargo. The Tauri audit still times out at
   110 s when another session holds cargo's package lock. The HDD tests stay Linux-only.

7. **Speaker drawn as buzzer.**
   `test/seated-part-matches-declared-name.test.mjs` records exact counts (tone-melody
   14, sk-p07-keyboard 12, melody-lists 12, tone-multiple 42, ...). The fix is upstream:
   sb3-creator's seating rule must seat a `speaker` with its series resistor.
   *Done when:* sb3-creator regenerates those benches, the counts drop to zero and the
   entries are deleted.
   **2026-12-15:** sb3-creator #308 regenerates them: pin -> 220 ohm -> speaker -> GND, in the seven
   lessons (72 device benches, 19 flat twins). bw-board #887 lets `setTone()` reach a sounder
   through series resistors and reads pitch correctly (440 Hz square = 440.00 Hz). Remaining:
   merge #308, then adopt that sb3-creator main in brickwright (`scripts/sync-sb3creator.mjs`,
   pins, `LIVE_X86_SB3` in `test/pin-move-chain.test.mjs`, `test/lego-spike-roundtrip.test.mjs`)
   and delete all speaker entries from `seated-part-matches-declared-name.test.mjs`. That test
   fails when counts drop, so this must happen in the same commit.

8. **Owner-supplied media.**
   PDP-11 V7 (48 cases), G-Pascal (12), CPC 6128 BASIC (12) and pico-usb (4) stay
   unavailable until the owner provides media or hardware.
   *Done when:* each is qualified with the owner's media, or recorded as permanently
   unavailable.

9. **Open owner question.**
   A steam-train hiss flicker was reported and has not been investigated.
   *Done when:* reproduced and fixed, or closed with the owner.
   **2026-12-15:** `lab-steam-train` ("the astable switches the hiss on and off") passes at
   sb3-creator's new sibling pins and is judged as majority-noise over each burst. A visible
   flicker in the app has not been reproduced. Ask the owner whether it persists.

10. **Repair the byte-checked workflow tests broken by 6b54697e45.**
    That main commit added CI draft guards and reformatted workflow files that tests compare
    byte for byte. Run `pin-move-chain`, `i80386-hdd-gui-*`, `ack-service-workflows`,
    `crispbasic-cad-ci` and `rust-notices` on main and record the failing set. Decide whether each
    projection should accept the guarded form, or whether a sealed history needs a new dated
    entry; sealed files must not be edited.
    *Done when:* those tests pass on main and the CI workflows touching them are green.

11. **Work the full-matrix failures.**
    27 rows fail (337 cases): see "Full sharded matrix, 2026-12-15" in
    `docs/CODE-ROUTE-REGRESSION-PLAN.md`. The largest are 153 SPIKE `.ldr` models that the
    harness cannot load and the Electron gallery examples on other profiles. Heavy runs go to
    Colab CPU VMs, not the shared Mac. Stop every session afterwards (`colab sessions` empty,
    `colab usage` 0.00/hr).
    *Done when:* each checklist item there is fixed or carries a written decision.

## Shared Examples library and Electron projects · 11 December 2026

[Integration PR #2668](https://github.com/CrispStrobe/brickwright/pull/2668)
combines the two runtime branches for the [gallery roadmap in #2667](https://github.com/CrispStrobe/brickwright/pull/2667).
Keep the original stacks and review the combined head before merging.

| Work | Implemented in the integration branch | Still open |
| --- | --- | --- |
| EGallery-01 | 19 cards and 372 choices. The 266 modern choices include 38 CPC editions. Of the 106 BASIC II choices, 16 use optional 6502 routines. Both full-resolution interpreters launch editable INTRO with all 18 companions. | Repeat the edited launcher, language switch and all returns when the supplier changes. |
| EGallery-02 | Shared selection transaction, draft and SB3 identity, capability checks, learner isolation | Repeat the full browser and hardware matrix whenever the pinned runtimes change. |
| EGallery-03 | [In-app BASIC II](docs/ELECTRON-ROM-RUNNER.md) with private ROMs, keyboard, Stop and seven data tapes. UEF export remains available without ROMs. | Check physical timing, sustained play, additional ROM revisions and hardware key scans. |
| EGallery-04 | Removed the separate selector. Packaged browser checks cover EN, DE and narrow screens. | Require green hosted checks for the current head before landing. |

See [profiles and limits](docs/ELECTRON-PROFILES.md) and
[transferring learner work](docs/ELECTRON-TRANSFER.md). Keep the gallery
independent of each runtime. A new collection supplies labels, variant
IDs, compatibility and a loader. File exchange belongs to the activity.

### Electron ports and longer sessions · 11 December 2026

| Work | Local result | Next check |
| --- | --- | --- |
| [CPC 6128](docs/ELECTRON-CPC.md) | All 38 standalone actions, both 18-visit firmware tours and three edited INTRO returns per language in Chromium passed locally. The browser checks cover PIANO sound and mute. | Require hosted checks on the latest head and repeat the tests after firmware changes. |
| [CPC layout and speed](docs/ELECTRON-CPC-LAYOUT.md) | Reviewed 38 action screens, both TURTLE GRID views and 32 teaching screens. Fixed Home/Pos1 instructions, typing feedback, charts and both PIANO staves. Checked 1,678 fixed row placements. All six longer sessions passed. SKETCH reached 512 marks in both languages. KEYBOARD saves 1,221/1,224 bytes. Weirs takes about 48% fewer emulation slices. | Check other help and editor states and adjacent GRID stamps. Monitor German SOLVER's 471-byte sampled minimum gap. |
| [CPC CLOCK](docs/ELECTRON-CPC-LAYOUT.md#clock-and-the-midnight-exercise) | Both languages showed 27 consecutive seconds across midnight. The restored dial matched all 16,384 display bytes of a fresh draw at 00:00:11. | Initial face construction still takes about eight emulated seconds. Check large digits separately. |
| [CPC learner work](docs/ELECTRON-TRANSFER.md) | All seven full tapes passed EN CPC → DE CPC → compact Wasm → live Z80 and both simulated PicoBB profiles. KEYBOARD rolls 730 days in JSON and exports the latest 28. The browser checks downloading a continued score. | Repeat the full exchanges in the BASIC II listings with private ROMs. Edited listings, guided visits and the offline page remain session-only. |
| [PicoBB terminal](docs/ELECTRON-PICO-UART.md) | Optional Web Serial action uses the computer for graphics, keys and sound. The pinned firmware in rp2040js ran edited INTRO → PIANO → visited INTRO. | On a physical board check both languages, key latency, redraws, note spacing and disconnect recovery. Keep learner files disabled on this route. |
| [BIORHYTHMS](docs/ELECTRON-WAVE-6502.md) | Opt-in standalone, visit and guided tour. The earlier 6502 wide plot used about 37% fewer frames. All four accelerated listings save 252 bytes. The NMOS plotter passed 8,172 calls and 223,728 points. | Strongest default candidate. Recheck date correction, help, calendar limits and both language tours with the pinned ROMs before switching. |
| [MARSLANDER and DODGEMS](docs/ELECTRON-MOTION-6502.md#gallery-choices) | Opt-in standalone, visit and guided tour plus DODGEMS project tape. The synthetic NMOS drive tests exercise 148 loads and 46 learner transfers, including all seven formats. All 88 existing source hashes are unchanged. | Repeat the four 37-load tours and the long sessions with local firmware. Keep MARSLANDER optional given its 321-byte minimum sampled gap. Check DODGEMS cached comparisons and data compatibility on physical media. |
| [Historical comparisons](docs/ELECTRON-HISTORICAL.md) | 109 archived trials cover all 19 entries and 403 checkpoints. Matched 15 displays across reports. Reproduced the 2,952-day exercise on both CPC editions. | Resolve open scoring, controls, timing and teaching questions with new observations. Keep the historical material separate from the new activities. |

## Code route regressions and coverage

[Code route, example and Controller qualification](docs/CODE-ROUTE-REGRESSION-PLAN.md) tracks the owner reproductions, shared fixes and browser acceptance criteria.

## Main green and production deploy — handoff 2026-12-11

Start with [the handoff](docs/HANDOFF-2026-12-11-MAIN-GREEN.md): it says where
the programme stands and scopes the remaining work as tasks T1–T11 with a
definition of done. In short: #2609, #2664 and bw-board #866 are landed. The
only deploy blocker is the LM741 gate in `browser (light2)`, fixed by the
bw-board pin move in #2665 (T1). Follow-ups: make P21 blocking again (T4), a
new circuit must not inherit the previous bench's clock in bw-circuit-ui (T5),
device reset audit (T6), census drift (T7), Robot Lab speed wait (T8), and an
owner decision on required status checks (T11).

## Electron Starter — one Code Examples Gallery (approved 2026-12-11)

[EGallery-01–04 roadmap](docs/ELECTRON-GALLERY-ROADMAP.md): catalogue and
edition variants, shared selection/routing and learner-state ownership,
original Electron BASIC II and cassette integration, removal of the
separate Electron dropdown and packaged-IDE qualification. All editions
must use Code → BAS → Examples Gallery; preserve the full-featured/high-
resolution sources and add machine-specific variants without downgrading
them. Implementation remains open; use exact-head green CI for merging.

## Shared Code IDE across languages and targets — 2026-12-01

Implementation: [PR #1984](https://github.com/CrispStrobe/brickwright/pull/1984),
following the [merged coordination claim](lanes/2026-12-01-code-ide.md).
The [Code IDE contract](docs/CODE-IDE.md) describes the shared editor, execution
owners, target discovery and remaining qualification. SDLIDE is an interaction
reference; its BASIC-specific native debugger is not the common runtime.

The first slice adds Find/Replace/Go to line, cursor status, revision-bound
highlights and capability-gated Pause/Continue/Step/Stop/Inspect beside source.
Code and Debugger observe the same runner. The micro:bit generated-program
adapter keeps block and runtime-line steps distinct. Host console execution
retains its own cancellation owner; unrelated machines require explicit
attachment. Source editing, route changes, VM replacement and late asynchronous
replies cannot silently transfer control or stale inspection into another run.

The next work is scoped in the [Code IDE roadmap](docs/CODE-IDE-ROADMAP.md)
(IDE-01–IDE-08), updated 9 December 2026. The first language-mode, Problems and
JavaScript console language-service slices are implemented in integration PR
#2609. The [Python/Skulpt provider](lanes/2026-12-09-code-ide-python.md) is
implemented and locally qualified in stacked [PR #2636](https://github.com/CrispStrobe/brickwright/pull/2636),
respecting #2609's push freeze. Extend qualified
language/provider coverage and reuse the current
debugger and execution owners as the workspace and inspection APIs expand.
Existing LP2–LP4 board work, application WASM and LP5 device-WASM work
retain their separate runtime, ABI, memory and host qualification gates.

Shared source debugging (debug information bound to source and image digests,
statement/line units separate from into/over/out call policies, stop identity)
covers these routes as of 6 December 2026
([contract](docs/CODE-IDE.md#source-level-debugging)):

| Machine | Languages | Line information |
| --- | --- | --- |
| STC / 8051 | C, CrispBASIC (STC89C52RC) | SDCC listing, `#line` lowering |
| micro:bit simulator | MicroPython (typed or from Blocks) | interpreter line hooks |
| In-app EM22 / EM44 | ACK C, Pascal, Modula-2, BASIC, Fortran, Occam; Cowgol; CrispBASIC | em_int line stops (`ack -NL`, `cowfe -g`) |
| Calliope mini 1.x, micro:bit V2 | CrispBASIC | GCC DWARF, Cortex-M machine |
| AVR Nano, Mega 2560, ATmega168P | CrispBASIC | avr-gcc DWARF |
| RV32 console | C, CrispBASIC | GCC DWARF (stc-compiler `riscv32-gcc` with `lines`) |
| Pico (rp2040js) | C | GCC DWARF (stc-compiler `rp2040` with `lines`), exception-aware M0+ machine |
| Code console | Python (Skulpt) | per-statement debug hook, live pause |
| Z80 bench | C | SDCC `.cdb` line rows (stc-compiler `z80` with `lines`) |
| Eater 6502 (virtual or wired) | C | cc65 debug file (`eater6502` with `lines`): `line type=1` rows over segment spans |
| ACK CP/M on the Z80 machine, ACK DOS on the 8086 | C, Pascal, Modula-2 (and other ACK languages) | `-NL` line stores to `hol0`, read from the image itself; the DOS map relocated to the load segment |
| CP/M library program (sieve) | C | `z80-cpm` with `lines`: `.cdb` rows at absolute TPA addresses |
| ZX Spectrum 48K / 128K | C, CrispBASIC | the same rows (BASIC through `#line`), bound to the boot ROM page through `runMachineConfig` |
| CP1 | its own two-level step model | — |

Remaining gaps, in the order they will be taken
([survey](lanes/2026-12-06-source-debug-gaps.md)):

1. **Hosted endpoints.** The bw-board pin includes #851 and #852 (Resume
   from a breakpoint on RISC-V, ESP8266 and Z80) since `df2b2d7`.
   stc-compiler #34 (line tables for RV32, ARM, Z80/CP/M and cc65) is merged
   and deployed (2026-12-07). The AVR, micro:bit, Calliope and RV32 compile
   endpoints are not configured in the hosted app, so those routes are
   qualified in CI but not yet reachable by users.
2. **6502, rest**: Eater C is built (cc65 `-g`/`ld65 --dbgfile`, stc-compiler
   #34; Resume and Step from a breakpoint via bw-board #853, in the pin). The wired Eater
   board carries the same map. Remaining: Cowgol native backends (they drop
   `LINE`; ACK's `hol0` reader is the model) and KIM-1 BASIC,
   which also needs a debugger surface instead of its standalone terminal.
3. **Other host-run languages** on the line-event core: JavaScript (statement
   instrumentation with replay), Logo (`#line` from logoc gives the EM route),
   the CrispBASIC WASM interpreter (a host line import), Pascal-P5.
4. **ESP8266 / ESP32 BASIC firmware:** the debug target exists; an Xtensa
   toolchain for line tables does not.

Current CrispBASIC BBCSDL interpreter capabilities do not supply authored-source
pause, step, breakpoints, frames or variables. The distinct
[compiled debugger](packages/crisp-basic/docs/debug-protocol.md)
has reached the Electron profile on both Wasm targets. Integrating it into
other Code profiles remains a separate IDE-08 task. The first IDE slice does not close those supplier/consumer gates or
any unmeasured hardware/mobile qualification.

## Code profile and example execution qualification

The [language and device qualification plan](docs/LANGUAGE-DEVICE-MATRIX-PLAN.md)
tracks the remaining example and launch journeys. The Code Profile registry
supplies the matrix, picker scope, and run-profile identity. For each
advertised run path, verify an authored example on its intended engine
using both Code Run and the green flag, then verify Stop and a machine or
language switch. Check measurable output through the normal Controller,
Circuit Designer, stage, or Debugger view. Admit examples for a new
machine only after the compiler, runner, display or I/O, and source
selection have passed together. Track pending supplier pins and unavailable
media in the corresponding profile's qualification record.

### Blocks conversion

- Extend the qualified BASIC reader and generator with named GPIO and LCD operations, including text and cursor positions. Preserve the circuit's pin map, Run in Circuit runtime, timing, and error behavior through both directions before exposing either conversion in the menu.
- Define which Circuit operations have an equivalent block representation. Start with digital GPIO and the existing display and motor examples. Admit I²C and SPI after the block runner can preserve transaction boundaries, pin ownership and Stop. Verify LCD text, visible LED changes, bus frames, and idle pins on replay.
- For ACK BASIC, ACK Pascal, CrispLogo, and Cowgol, qualify source-to-blocks and blocks-to-source independently. Preserve the existing standalone conversion routes where supported. Keep actions hidden for a runtime that cannot produce an equivalent program.
- Use the same rule for owned asynchronous JavaScript, MicroPython, ASM, and NQC. Enable each direction individually after an executable conversion test. Cover unsupported operations with diagnostics that preserve the authored text and existing blocks.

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
[Simulator qualification](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#editable-crispbasic-firmware-projects)

### Circuit delivery tasks

Start with the firmware round trip and the device coverage pages. Adopt
the new native profiles as their supplier builds qualify. [CrispLib device documentation and native provider tasks](https://github.com/CrispStrobe/CrispLib/blob/main/PLAN.md#circuit-delivery-tasks)

#### Load rebuilt firmware back onto the authored circuit

**Scope.** Extend the existing CrispBASIC firmware project export so a
locally rebuilt image can return to the same Brickwright project and
wired board. Reuse the current board adapters and native image loaders.
Keep the local toolchain as the build route for this milestone.

**Definition of done**

- [x] From the Code Editor, export the edited source, authored schematic, and selected board and provider identity. Save and reopen the project with its draft, wiring, target, and native firmware recipe. Check the returned image against its source and circuit revision. [Save and reopen evidence](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#import-a-local-build-onto-the-same-circuit)
- [x] Load the result through ordinary editor controls. Validate the board profile, format, address range or slot, and build identity as applicable to the profile. A malformed, mismatched, or stale result yields a specific diagnostic and preserves the active program and circuit. Cancel and Stop leave the board in the expected idle state.
- [x] Offer board-matched export recipes for the open schematic and keep detached reference exports available. Bind file selection and validation to the originating project. Exercise board and provider mismatches, malformed results, and cancelled reads. [Import checks](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#import-a-local-build-onto-the-same-circuit)
- [x] Check artifact loading against all 16 existing export profiles. In assembled offline Chromium, edit and rebuild an L293D motor program, an HD44780 LCD program and a TCS34725 sensor program, then load each returned image through the editor. Confirm the changed drive timing or direction at the bridge, the edited text on the LCD, and the edited sensor program's result against a measured simulated input.
- [x] A second edit and rebuild runs the new image on the same board. Headless replay confirms the resulting pin or bus behavior, and the UI agrees after Stop and project reopen.

[Existing export and native replay evidence](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#editable-crispbasic-firmware-projects)

#### Adopt qualified native AVR, micro:bit and STC89 firmware in Circuit Examples

**Scope.** Adopt AVR first, then take the qualified micro:bit and STC89
image sets independently. Reuse the wired fixtures and generated
schematic previews. Add a board and language choice only when the image
and its exact board route have passed their supplier replay.

**Definition of done**

- [x] Launch ACK EM BASIC and ACK Pascal L293D firmware from the Uno and classic Nano picker and rerun the three existing native consumers on both boards. [Production Chromium and headless replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-atmega328p-l293d-motor-control)
- [x] Run all five native SPI and I²C fixtures for MAX7219, MCP3008, BH1750, AS5600, and SSD1306. Open each card on Uno and Nano through the chip picker and verify the displayed output. [Production Chromium and headless replays](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-atmega328p-spi-and-i²c-peripherals)
- [x] Open the STC89 GPIO and L293D lessons for all five CrispLib consumers in Chromium. Verify each schematic and image, press the wired button, measure the LED state and motor phases, and confirm the motor enable drops on leaving Sim mode. [STC89 browser replay](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-stc89c52rc-gpio-and-motor-control)
- [ ] Publish the micro:bit V2 gallery with the qualified LabWired pin. Check both benches in all five consumers through the installed Circuit Editor. [Native build and replay results](https://github.com/CrispStrobe/CrispLib/blob/86a7ff9/docs/microbit-v2-circuit.md)
- [x] Compile and run native CrispLogo on STC89 through the same two gallery fixtures. [MCS-51 build and replay results](https://github.com/CrispStrobe/CrispLib/blob/40518af/docs/stc89-circuit.md)
- [ ] The installed package records board, compiler, CrispLib and image revisions. The gallery and per-device documentation advertise the same completed cells, and the wider five-language work remains tracked until its remaining native cells pass.

#### Extend the standalone button, LED, and PWM cards

**Scope.** Keep the five lessons on shared gallery cards. Provide matching
schematics, named CrispLib calls, and native firmware for each chip choice.
Extend board coverage in batches that can be replayed independently.

**Definition of done**

- [x] Qualify Pico and Pico 2, STM32F030 and STM32G030, and Uno R3 and classic
  Nano across all five lessons and consumers. For each new route, confirm the
  picker opens the matching schematic and image, cold-boot the firmware, and
  measure GPIO state and LED current. Rebuild and replay an edited CrispBASIC
  ZIP for each board and lesson.
  [Uno and Nano results](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#standalone-basic-gpio-and-led-pwm-on-uno-r3-and-classic-nano)
- [x] Qualify micro:bit V2 for all five lessons with the LabWired breakout
  fixture. Check active-low input, simulated bounce and live release, LED
  current, PWM duty and period, and a low output after the last pulse.
  Verified 25 new picker routes, 75 wired runs, and five edited ZIPs.
  [Micro:bit V2 results](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#standalone-basic-gpio-and-led-pwm-on-microbit-v2)
- [x] Qualify the 65C02/W65C22 lessons with both the Eater and G-Pascal
  memory maps. Check the external pull-up, LED current, Timer 1 ticks,
  PWM waveforms and final low state. Verified 25 picker routes, 75 wired
  runs, and five edited ZIPs.
  [65C02 results](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#standalone-basic-gpio-and-led-pwm-on-65c02-with-w65c22)
- [x] Qualify the Z80/CP/M lessons with the port 0x41 input buffer and
  port 0x40 output latch. Verify 25 picker routes, 75 wired runs, and five
  edited ZIPs. Measure the PWM waveform and check invalid arguments and
  the 0% and 100% duty cases.
  [Z80 results](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#standalone-basic-gpio-and-led-pwm-on-z80cpm)
- [x] Qualify all five lessons on STC89C52RC. Verify 25 picker routes, 75
  wired runs, and five edited ZIPs. Check button transitions, inverter and
  LED current, PWM timing, and stable output after the program completes.
  [STC89 results](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#standalone-basic-gpio-and-led-pwm-on-stc89c52rc)

#### Finish the standalone servo and pressure sensor board choices

**Scope.** Keep RC servo and BMP280 on shared cards. Add the separate
native images and schematics for 65C02 with W65C22 and Z80/CP/M.

- [x] Add both RC servo routes and all five languages. Verify ten
  picker paths, 30 wired runs, five W65C22 timer-stall runs, and two
  edited CrispBASIC project round trips.
  [Servo results](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#rc-servo-on-65c02-and-z80cpm)
- [x] Add both BMP280 routes. Verified ten chip and language choices,
  60 wired runs, and two edited CrispBASIC ZIPs. The reference firmware
  reads address 0x77. The edited projects also run at address 0x76.
  [BMP280 results](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#bmp280-on-65c02-and-z80cpm)

#### Extend the seven lessons that combine peripherals or run continuously

**Scope.** The 31 standalone native cards have all five languages on
the ten current board profiles. Apply the same picker and schematic
checks to the continuous button and combined lessons. Each combination
needs a compatible wiring, pin budget, and firmware image.

- [x] Extend the continuous button and LED to all ten board choices.
  Verified 200 wired cases across the eight new boards and five
  languages, all 50 chip and language picker choices, and eight
  edited CrispBASIC export round trips. The replay measured LED current
  and verified power-off while the LED was lit.
  [Continuous button results](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#continuous-button-and-led-across-ten-board-choices)
- [ ] Extend the combined GPIO and motor, shift-registers, and digital
  and analog workbenches. Verify their individual signals and output
  states in one running program. Keep each existing standalone card
  available for smaller boards or single-device exercises.
- [ ] Extend the combined I²C peripherals, I²C sensor snapshots, and
  mixed SPI/I²C workbenches. Verify address and voltage compatibility,
  bus recovery, and each display or sensor result. Add a chip and
  language choice only after a wired replay passes from that card.
  Record pin, flash, or RAM limits for profiles that cannot run the
  full bench.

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
[December 13 build results](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#import-a-local-build-onto-the-same-circuit)

**Definition of done**

- [ ] Review the relevant open PRs and reconcile them with current main. Preserve concurrent changes, remove superseded duplicate work from the review set, and rerun qualification on the actual merge candidates.
- [ ] Merge the qualified changes to GitHub remote main in dependency order. Verify Brickwright's app, compiler, provider, and firmware pins resolve to the published commits and that the package inventory agrees with those versions.
- [ ] Open the public CrispLib README on main and follow every Circuit peripheral link. Check that the device APIs, coverage, examples, and build guide match the published sources. From a clean checkout of the published Brickwright revision, verify the packaged gallery and redo the offline firmware round trip and the five-language hosted regressions. Record the merged revisions and results.

#### Finish hosted Circuit gallery qualification

**Scope.** The previous hosted build reached the browser gates and reported
failures. The wired micro:bit V2 mixed-bus examples have separate simulator
receipts. [Hosted build](https://github.com/CrispStrobe/brickwright/actions/runs/49027466263) ·
[Wired replay and firmware hashes](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-microbit-v2-spi-and-i²c-peripherals)

**Definition of done**

- [x] Complete the local ESP32-S3 flash and ESP32-S040 display and touch
  replays on the pinned LabWired engine. Record the retained fixture and
  executing engine identities and the hashes Chrome observed.
  [Local browser evidence](docs/ESP32-S3-4848S040-PLAN.md#local-browser-replay-on-labwired-71be0f25)
- [ ] Repeat both firmware replays with the hosted build's provenance
  manifest and pinned Chromium in the combined release run.
- [x] Refresh the CI step census from completed runs for the three new
  workflows. [Recorded observations](docs/generated/ci-step-census.json)
- [x] Pass the wait census by replacing unconditional sleeps with observable
  conditions. The local census measured 195 sleeps overall and 106 in CI
  scripts, totaling 117,930 ms in those scripts.
- [ ] Rerun the published LLVM navigation job with a successful asset transfer.
  The published navigation check passed a local Chromium replay.
  [Local LLVM result](docs/LLVM-WASM-ROADMAP.md#published-navigation-replay) ·
  [GitHub download failure](https://github.com/CrispStrobe/brickwright/actions/runs/49083618738)
- [x] Open and run all 25 native micro:bit V2 Circuit cards on the current
  pinned engine in local Chromium. [Gallery replay and simulator results](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#native-microbit-v2-gallery-replay)
- [x] Replay the editable Circuit gallery and Code library in local Chromium.
  Check the chip and language picker, schematic artwork, visible PWM and Stop,
  both LCD lines on Nano and Pico, the Scratch stage filter, and the 8051 picker.
  [Gallery checks](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#circuit-gallery-chip-selection)
- [ ] Run one combined release build, confirm the served app revision,
  and open all five mixed-bus Circuit cards on that deployment. Each card
  loads its schematic and native firmware, reports `BUS OK`, and updates the
  MAX7219 matrix and SSD1306 display.

### Baseline and integration order

- Use the installed package and engine revisions as the replay baseline. The 25-card micro:bit V2 replay used Brickwright `94f2dc3c`, bw-board `8318abe`, bw-circuit-ui `cc1ff08`, CrispBASIC `f7c66b1a`, and LabWired `71be0f25`. Check [the current app pins](vendor-pins.json) and [the engine synchronizer](scripts/sync-labwired-wasm.mjs) before each new round. Qualify new supplier revisions in isolation against the same wired fixtures.
- Check active review work against current main before implementing a change. The earlier CrispBASIC compiler [#2320](https://github.com/CrispStrobe/brickwright/pull/2320), compact Logo [#2436](https://github.com/CrispStrobe/brickwright/pull/2436), and compact STC [#2284](https://github.com/CrispStrobe/brickwright/pull/2284) candidates are closed. Cowgol integration [#2441](https://github.com/CrispStrobe/brickwright/pull/2441) and CrispLib’s packed BCD [#27](https://github.com/CrispStrobe/CrispLib/pull/27) merged. Brickwright graphics recovery [#2731](https://github.com/CrispStrobe/brickwright/pull/2731) and guest media verification [#2732](https://github.com/CrispStrobe/brickwright/pull/2732) also merged. The parallel PyBadge and micro:bit graphics lessons [#2733](https://github.com/CrispStrobe/brickwright/pull/2733) and machine media preflight [#2734](https://github.com/CrispStrobe/brickwright/pull/2734) merged. [ACK AVR #324](https://github.com/CrispStrobe/ack/pull/324) and [CrispLogo MCS-51 #88](https://github.com/CrispStrobe/CrispLogo/pull/88) remain draft supplier changes. Record the merged supplier and installed artifact hashes for features that use them.
- Use the existing [CrispBASIC board host](overlay/scratch-gui/src/lib/crispbasic-board-host.js) and [Circuit session](overlay/scratch-gui/src/lib/crispbasic-circuit-session.js) for the first GPIO lesson. The portable GPIO profiles resolve one controller and explicit logical pads. The host currently admits digital output, input and toggle, with solved electrical readback and explicit whole-millisecond simulation time. ADC, PWM, interrupts and microsecond capture need additional qualified capabilities. Start with Uno LED plus button and publish trace, circuit source, program source and an unavailable-pin fixture.
- For ACK BASIC, ACK Pascal and Cowgol, use the existing EM22/EM44 console and provider-link machinery as the execution baseline. Prototype a single explicit EM-to-Circuit binding using the same clock/session and no guest access outside admitted pins. Keep console profiles available as console profiles. Prove worker stop and a missing-host diagnostic before enabling the binding for a second frontend. For CrispLogo, use a qualified interpreter/compiler adapter or the compact EM route once its runtime ships and demonstrates the same contract. Keep compiled firmware and host-driven execution separately selectable.
- Expand Circuit parts one device at a time. First extend the existing catalog/engine contracts with the variant's netlist and wiring case, then use an existing example or publish a minimal editable fixture. Require the device's observable state in Controller or instruments to respond to the executed program. Add a sidebar entry only where it improves discoverability and wire placement is proven. Coordinate terminal art updates with bw-parts.

The first replay uses the existing Pico button circuit and Uno zoetrope circuit.
The Pico filters bounce and drives GP15 after three samples. The Uno GPIO
lesson exercises both motor directions, coast and brake on the bridge.
The [packaged runtime test](test/crispbasic-integration/circuit-peripherals.test.mjs)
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
[Execution record](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md)

### Second five libraries qualified

DS3231, MCP4725, AT24C02, MAX7219, and MCP3008 pass in the same five
languages. The new route uses combined I²C and SPI mode 0 and adopts the
MCP3008 timing correction in bw-board `a334bedb`. The two batches now
have 50 browser matrix cells and 26 additional cancellation and failure
checks. Retain the single-byte transport for the existing GPIO expander
and LCD. [Second-batch execution record](docs/CRISPLIB-CIRCUIT-QUALIFICATION.md#second-five-library-batch)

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

Use the same golden input/output, allowable timing and failure cases in the CrispLib fake transport, the pin-driven circuit test, the installed Code test and the first physical-board replay. A successful console print is a linker/runtime witness. Device qualification also needs observable circuit activity. Use the existing [board host tests](test/crispbasic-board-host.test.mjs), [Circuit session tests](test/crispbasic-circuit-session.test.mjs), [ACK worker replay](test/ack-em-console-worker.test.mjs), and the upstream [palette](https://github.com/CrispStrobe/bw-circuit-ui/blob/72173f3/test/palette-engine-coverage.test.js) and [terminal contract](https://github.com/CrispStrobe/bw-circuit-ui/blob/72173f3/test/catalog-engine-contract.test.js) tests as baselines.

The Dec 6 baseline replay on the installed pin passed 18 palette/terminal checks, 154 headless engine checks and 111 Brickwright board-host, session, guard and ACK worker checks. The headless selection skipped three STC firmware cases that require an emu8051 build and prebuilt HEX input. Supply those inputs when qualifying STC. Browser replay and physical-board comparison are milestones for the first driver slice.

## Pascal variants in the Code tab

**Implementation handoff, 5 December 2026.** [Brickwright #2318](https://github.com/CrispStrobe/brickwright/pull/2318) preserves saved Pascal identities and runs the standalone CrispLib checksum on Stage EM44. Its refreshed lesson uses the exact 2,912-byte supplier source. A fresh Chromium storage context reopened the actual SB3 and compiled the edited input to the same 3,601-byte image. Controller output was 10673 before the edit and 14736 after it. [The replay commands](https://github.com/CrispStrobe/brickwright/blob/4855ecc1d54b6d07bb31a5926535d4b32ce65d67/docs/ACK-EXECUTION-QUALIFICATION.md#editable-crisplib-crc-on-the-full-em44-interpreter) distinguish component, browser module and assembled-app coverage. The full GUI gallery, green flag and File-menu checks run in hosted CI.

### Current qualification handoff

| Route | Observed on 5 December 2026 | Next acceptance check |
| --- | --- | --- |
| P5 on Firefox | The opt-in interpreter in [#2363](https://github.com/CrispStrobe/brickwright/pull/2363) printed 42 and 48 on Firefox 153 in 1.52 and 1.88 execution seconds. The origin-closed replay passed 23 core workers and both checksum edits (10673 and 14736). The native regression poisoned and verified all 2,097,153 definedness bytes. Native and Wasm bootstraps produced the same 57,765-byte package. A freshly assembled editor with the full ACK #177 candidate passed the closed-origin Code-tab test, the live 30-line burst, Stop and dialect-switch cleanup, output-limit recovery and a fresh-storage SB3 reopen at 14736, with zero compiler-service POSTs. | Native EM44 and disconnected Chromium passed the combined seven-vector program with the same 28,392-byte P-code. Firefox compiled it and exceeded 180 seconds in execution, with no partial rows from the buffered host. Profile that workload before promoting the interpreter. [Rendered Firefox and corpus results](https://github.com/CrispStrobe/brickwright/blob/5b53262479b82a57e29b73f09d58f3e5059a3f6b/services/pascal-variants/p5/README.md#rendered-firefox-code-tab-with-the-candidate-ack-host) |
| P5 on WebKit | [#2359](https://github.com/CrispStrobe/brickwright/pull/2359) ran the assembled Code tab in Linux WebKit 26.5 with the HTTP origin closed. The released ACK host and the complete local #177 candidate both passed 42 → 48, line 3 diagnostics, output-limit recovery, worker termination on Stop and dialect switch, the two checksum edits and a fresh-storage SB3 reopen at 14736. The candidate also delivered all 30 numbered lines and `ready` before Stop. [WebKit packages and results](https://github.com/CrispStrobe/brickwright/blob/47496666e798ad811f1f95dde543f23484437a8e/services/pascal-variants/p5/README.md#rendered-webkit-replay) | After ACK publishes its live-output SDK, rerun on those release bytes and the installed host pin. |
| P5 live Controller | The complete locally built ACK SDK passed the live burst test on Chromium, WebKit and Firefox. The Firefox run also used the separately identified P5 interpreter candidate. ACK #177 now carries the changes from #175 and #176 together and targets main. | After [ACK #177](https://github.com/CrispStrobe/ack/pull/177) publishes, verify and adopt the complete public ZIP, then repeat the worker and rendered checks. The production branch currently uses `734ac299`. |
| Pascal-P6 / Pascaline | [#2360](https://github.com/CrispStrobe/brickwright/pull/2360) rebuilt pcom and pint from the pinned Pascal sources with the upstream AMD64 bootstrap. The rebuilt tools and older upstream tools produced five byte-identical application decks. Pascal and C interpreters agreed on 42 → 48 (caller edit), 42 → 43 (module edit) and 42 56 → 63 56 (array edit). The two-file diagnostic checks identified the caller's missing module and the module's undeclared name. [Recipes and native receipts](https://github.com/CrispStrobe/brickwright/tree/7ce18f73f50ac49d2fd91ccba58772b17aa04aa7/services/pascal-variants/p6) | Qualify a distributable browser compiler and matching VM on edited source; inventory any runtime dependencies separately from the native bootstrap. |
| Pascual browser-hosted translator | [#2361](https://github.com/CrispStrobe/brickwright/pull/2361) provides an offline, single-file Pascal-to-C editor and downloads a desktop project. Chromium 151 compiled six authored programs from the extracted editor with zero HTTP requests. Every generated C file matched native Pascual byte for byte; Clang 19 built and ran all six downloaded projects. Two builds reproduced the 252,296-byte editor ZIP. [Translation and replay receipt](https://github.com/CrispStrobe/brickwright/blob/3a126866351d0035ee51f6cbe455eb422f1dcfa9/services/pascal-variants/pascual/translator-reference.json) | Wire the qualified translator into the Brickwright Code-tab export action, preserving the current source, diagnostics and project identity. |
| Pascal-M on KIM-1 | [#2350](https://github.com/CrispStrobe/brickwright/pull/2350) stages authored guest sources. The [draft Code worksheet in #2355](https://github.com/CrispStrobe/brickwright/pull/2355) adds the direct-SPI Machines-to-Code handoff. [#2366](https://github.com/CrispStrobe/brickwright/pull/2366) extends the headless guest proof to Corsham and K-1013, including an edited 48 after cold reopen. | Replay that worksheet in the assembled editor and check its media prerequisites before enabling it. |

### Start here

The review set is [Brickwright #2309](https://github.com/CrispStrobe/brickwright/pull/2309), [CrispLib #8](https://github.com/CrispStrobe/CrispLib/pull/8), [ACK #170](https://github.com/CrispStrobe/ack/pull/170), [bw-board #837](https://github.com/CrispStrobe/bw-board/pull/837) and [Media Lab #138](https://github.com/CrispStrobe/brickwright-media-lab/pull/138). Use those branches to follow the handoffs before all five plans land.

1. From a fresh checkout read `docs/LANGUAGE-DEVICE-MATRIX-PLAN.md`, `docs/ACK-EXECUTION-QUALIFICATION.md`, `docs/ACK-LANGUAGE-PLAN.md` and the installed toolchain locks. Run `git fetch --all --prune`, `git rev-parse HEAD` and `gh pr list --state open --limit 150` in each affected checkout. Inspect the linked supplier and consumer heads before claiming a lane. Record the app, compiler and library revisions separately. The app plan was prepared against `7d412bfe35dc`.
2. [CrispLib #13](https://github.com/CrispStrobe/CrispLib/pull/13) packages the standalone source on the five-module base. The independently relocatable [C89 provider SDK in #14](https://github.com/CrispStrobe/CrispLib/pull/14) includes the editable caller, generated declarations, C sources, headers and complete compiler request. Native ACK, the candidate Node compiler and disconnected Chromium produced the same 3,509-byte linked image for each corresponding edit. [ACK #171](https://github.com/CrispStrobe/ack/pull/171) qualifies EM44 Pascal; [#172](https://github.com/CrispStrobe/ack/pull/172) supplies the mixed request; [#173](https://github.com/CrispStrobe/ack/pull/173) measures and cold-replays the released standalone compiler. [Brickwright #2322](https://github.com/CrispStrobe/brickwright/pull/2322) imports those exact SDK inputs, preserves separate provider drafts and checks the installed compiler's capabilities. A package offering `targetDetails.em44.pascalCProviderVersion === 1` compiled the edited C89 caller after an SB3 reopen in a fresh Chromium context. The released pin refuses C89. Complete **BW-PAS-03** for end users by adopting a published provider-capable ACK package and repeating the rendered Controller, green flag, Stop and SB3 tests on that pin.
3. Continue **BW-PAS-02** from [Brickwright #2325](https://github.com/CrispStrobe/brickwright/pull/2325). The pinned Pascal-P5 1.4 compiler and matching P-machine rebuild from source on ACK EM44. Native and disconnected Chromium runs produced 42 and 48 from the two product edits. [CrispLib #16](https://github.com/CrispStrobe/CrispLib/pull/16) supplies a fixed-bound caller for the canonical standalone CRC routines. The two checksum edits produced 10673 and 14736 and matching 5,290-byte P-code files on both hosts. [CrispLib #15](https://github.com/CrispStrobe/CrispLib/pull/15) validates the two existing ACK EM44 provider records independently. The [25-worker Chromium transcript](https://github.com/CrispStrobe/brickwright/blob/64161d623c7f7e956f52aff91b6296c4f432d791/services/pascal-variants/p5/chromium-reference.txt) and [build and replay guide](https://github.com/CrispStrobe/brickwright/blob/64161d623c7f7e956f52aff91b6296c4f432d791/services/pascal-variants/p5/README.md) record all seven CRC vectors through both byte and block calls in native and offline browser execution. For production C89, [ACK #171 at c151aaeb](https://github.com/CrispStrobe/ack/pull/171) now includes main's reduced external-EM release changes, and [#172 at 64bfe775](https://github.com/CrispStrobe/ack/pull/172) carries the Pascal provider on that base. Verify hosted CI and the published provider capability before changing the Brickwright pin.
4. **Pascal-P5 Stage.** Select **Code → Pascal → None / In-app → Pascal-P5 1.4** on #2332. The native and released Wasm ACK compilers independently produced the same 57,693-byte ZIP. Disconnected Chromium matched native P-code for all seven CrispLib vectors. With the verified emitted assets, the assembled Code tab and green flag ran 42 → 48. Stop and a dialect switch closed the interpreter. A fresh File-menu reopen restored the edited source, provider, profile and separate ACK draft. The disconnected reopened editor reproduced both CRC values, 10673 and 14736. The Stage profile supplies EOF on stdin. [Archive and worker replay](https://github.com/CrispStrobe/brickwright/blob/1bebfd37f5642aab47276eaf3c634b9ad7c17b5a/services/pascal-variants/p5/README.md#local-replay-of-the-staged-package-5-december-2026) · [Assembled editor evidence](https://github.com/CrispStrobe/brickwright/blob/9c8cfd8b03c4ee8cf940407d60189f3bc51ed400/services/pascal-variants/p5/README.md#assembled-editor-results-5-december-2026)
5. **P5 Controller output.** The released host displays the completed transcript. With three pinned JS modules from ACK #175, the assembled Code tab on #2342 displayed `ready` while the program was running, closed the worker on Stop or dialect switch, and reproduced the edited checksum after a fresh SB3 reopen. A burst of short lines followed by a CPU-bound loop exposed a supplier batching defect. ACK #176 gives the worker a flush opportunity every 4,096 EM instructions when observing stdout. Its rebuilt interpreter delivered the full 271-byte guest burst, including the unterminated tail, before Stop on Node, Chromium, Firefox and WebKit. The 9,009-byte flood took 19 notifications on each host. In a separate assembled Chromium test with those candidate assets, the P5 Code tab displayed all 30 prelude lines and `ready` before Stop, closed the interpreter worker, and reran the edited program to 48 while offline. [ACK #177](https://github.com/CrispStrobe/ack/pull/177) adds a pending-output probe against the extracted archive before publication. Both published ACK hosts, `734ac299` and `d4a11b48`, timed out on that probe. [Brickwright #2349](https://github.com/CrispStrobe/brickwright/pull/2349) separates the host release lock from the compiler that rebuilds the P5 images. The two public hosts passed the disconnected Chromium worker and assembled-editor checks for buffered output. A cold build with the `d4a11b48` interpreter and the original `734ac299` compiler reproduced the native 57,693-byte P5 ZIP. A complete local ACK build from `eda50e2a` passed the two release-package profiles. Its 13,658,428-byte SDK (`eeefcf0b…29e3b`) passed the full P5 editor test on Chromium 158 and the seven-vector disconnected worker replay. The original compiler reproduced the native P5 ZIP. [Brickwright #2352](https://github.com/CrispStrobe/brickwright/pull/2352) binds the emitted GUI, adapter, EM workers and Wasm to one package-specific directory. In a real two-build deployment, a warmed tab ran 42, then 48 offline and 49 online using the older cached package even after its origin URL returned 404. Navigation in the existing storage ran 50 using the new package, and a fresh context ran 51 online and 52 offline with zero compiler-service POSTs. Read the [supplier measurements](https://github.com/CrispStrobe/ack/blob/2760d8e56e1378a6104fdb1913488750bcde5df4/doc/audit/2026-12-05/brickwright-release-stdout/README.md) and [consumer package identities and Firefox timing](https://github.com/CrispStrobe/brickwright/blob/0dd5b29d84e9194871949f132dde1ddbb49dd208/services/pascal-variants/p5/README.md#independent-ack-host-qualification-5-december-2026). With the original P5 image, Firefox 153 can spend the whole 30-second phase budget in initialization. See the current handoff above for the newly qualified candidate and the separate long-running CRC workload. For production live output, qualify the supplier on hosted CI and download its published ZIP. Update only the host lock on a review branch, set `liveStdout` to `true`, and run both the disconnected worker and assembled 30-line burst gate on those release bytes. [Controller implementation and rendered results](https://github.com/CrispStrobe/brickwright/blob/92ba47af09758426f6f06e9fe35f7e4c6a552dcc/services/pascal-variants/p5/README.md#controller-output-during-execution) · [Supplier fix and four-host receipt](https://github.com/CrispStrobe/ack/pull/176)
6. **Pascual desktop export.** BW-ENG-03 has a native CLI in #2341. A relocated ZIP rebuilds with Clang using the generated C, runtime sources and optional strict-C89 CrispLib provider inside it. Six application builds on Debian x86-64 cover the edited arithmetic and CRC programs, empty and binary input, and a bounds error. A repeated export matched byte for byte. A nested procedure reaches Clang as a nested C definition and is refused. [Brickwright #2351](https://github.com/CrispStrobe/brickwright/pull/2351) adds `--target browser-wasm`, using the build-host Pascual compiler and Emscripten 4.0.23. Eight generated apps ran in offline Chromium 158 directly from extracted `app.html` files. Re-exporting the CRC app reproduced the 117,726-byte ZIP, and rebuilding from its contents reproduced both the Wasm and HTML. A fixed-width decimal accumulator corrects a wasm32 divide-by-zero on real formatting. The [reference results](https://github.com/CrispStrobe/brickwright/blob/687ec83bd56c58af7e93298de47563ef2ef3383d/services/pascal-variants/pascual/browser-reference.json) include arithmetic, checksum edits, empty and binary inputs, a runtime diagnostic, and Stop/restart. The browser-hosted translator now has its own six-program replay in #2361 (see the current handoff). The Code-tab export action is open. [Export command and scope](https://github.com/CrispStrobe/brickwright/blob/cfc018e6af41d26edde6196cd085658c4c4bf877/services/pascal-variants/pascual/README.md) · [Native reference](https://github.com/CrispStrobe/brickwright/blob/cfc018e6af41d26edde6196cd085658c4c4bf877/services/pascal-variants/pascual/native-reference.json)

7. **Pascal-M media.** [Brickwright #2330](https://github.com/CrispStrobe/brickwright/pull/2330) adds the local KIM-1 CP/M-65 sample. [#2344](https://github.com/CrispStrobe/brickwright/pull/2344) adds a policy-controlled download of the 77,069-byte Media Lab bundle. Its headless guest compiled `HELLO.PAS` and ran the saved object after a cold boot. Keep the assembled Machines journey and the Code-tab task for edited source open until each has its own replay.

[Brickwright #2323](https://github.com/CrispStrobe/brickwright/pull/2323) implements **BW-ENG-04** for the 6502 Breadboard. Select G-Pascal in Code and import the original 32,768-byte v4.07 ROM, or reuse an existing local Machine Manager import. The guest compiles current editor text, refuses a failed compile, and receives the draft again on a new run after reset. The serial regression covers 42 → 54 → `Illegal factor` → 48. A fresh Chromium context reopened the SB3, reinstalled the local ROM and reproduced 54. The ROM is an external machine resource. [bw-board #838](https://github.com/CrispStrobe/bw-board/pull/838) records the resident compiler protocol; [#839](https://github.com/CrispStrobe/bw-board/pull/839) qualifies a separate optional serial image with the CP437 table removed. Use the original ROM digest for the Code integration. Both the [G-Pascal PR](https://github.com/CrispStrobe/brickwright/actions/runs/47512475879) and the [combined ACK provider PR](https://github.com/CrispStrobe/brickwright/actions/runs/47512474371) now request the rendered browser shard via `ci:browser`. Check the browser job's actual completion before marking the assembled journeys qualified.

| Owner and plan | Deliverable the next agent can consume |
| --- | --- |
| [CrispLib](https://github.com/CrispStrobe/CrispLib/blob/main/PLAN.md#pascal-variant-sdk-for-brickwright) | Versioned module/provider rows, original Pascal sources, C89 adapters, test vectors, source maps for composed library files, installable SDK and size receipts. Continue its existing multi-language coverage. |
| [ACK](https://github.com/CrispStrobe/ack/blob/main/PLAN.md#ack-pascal-deliverables-for-brickwright) | Classical Pascal frontend, Pascal startup and model-specific linking, public compiler/runner packages, diagnostics and EM source locations. |
| [bw-board](https://github.com/CrispStrobe/bw-board/blob/master/PLAN.md#g-pascal-guest-qualification-for-brickwright) and [KIM-1 media](https://github.com/CrispStrobe/brickwright-media-lab/blob/main/projects/kim1-cpm65/PLAN.md) | Reproducible real guest sessions, serial/disk behavior and hardware limits. The app consumes the proven machine or media identity. |
| Brickwright | Profile selection and migration, editable source, owned runs, Code tab stepping, simulation, example gallery and export. For new external engines, keep the pinned build recipe and integration adapter in this repo until an actual supplier owns a published package. |

Use `pascal` as the language family. Bind each route to a persisted **dialect/engine**, compiler host, output target/format, runtime and provider. Reuse existing ACK IDs. For new records coordinate distinct identifiers such as `pascal-p5`, `pascal-p6`, `pascual`, `gpascal` and `pascal-m` with the suppliers and machine registry. CrispLib's `p0` (classical), `p1` (modular), `p2` (extended procedural) and `p3` (object) describe requirements of library code. A Pascaline module or a Turbo-style string passes only the named feature probes. Preserve authored text, saved profile, selected provider and diagnostic positions across save/open. A profile switch must never silently recompile a document under a different dialect.

**Baseline to replay.** The [installed ACK execution table](docs/ACK-EXECUTION-QUALIFICATION.md) covers specific Pascal fixtures on CP/M, DOS, Stage EM, other guests and some 8051 parts. Use its row-specific runner and limits. The [CrispLib CRC receipt](https://github.com/CrispStrobe/CrispLib/blob/c01a533da25b42ab70c35d2cbcabfff32e487dd2/docs/ack-crc16.md) includes native-compiled Pascal-only and C-backed images, some replayed under Wasm. That experiment starts from a different input than clicking Run on edited Pascal with a selected library. The installed G-Pascal guest also compiled edited Pascal over serial in a headless replay (42, then 54). Its browser import test checks the boot banner. BW-ENG-04 adds the Code-to-Controller journey. ALICE Personal Pascal is a separate optional DOS Machines activity with its own media qualification.

### Workbench implementation

Work from the current default branch. Paths below are relative to Brickwright. GUI library names below live in
`overlay/scratch-gui/src/lib/`. Follow existing source/mirror ownership for tracked counterparts under
`packages/scratch-gui/`. Run `npm run check:mirrors`. Consult [the Code qualification plan](docs/LANGUAGE-DEVICE-MATRIX-PLAN.md)
and [ACK's execution records](docs/ACK-EXECUTION-QUALIFICATION.md) before extending either registry.

**BW-PAS-01 — Preserve published routes and saved Pascal programs.** Can start immediately.

- Inspect `bw-matrix/code-languages.js`, `bw-matrix/compiler-routes.js`, `bw-lang/ack.js`,
  `code-source-document.js`, `bw-project-bundle.js` and the Code component in
  `overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx`. Enumerate current routes by
  language, machine, compiler, execution model, artifact format, Run/export actions and evidence. Include
  the Machines/Controller ALICE DOS guest as a separately owned route with its existing media policy.
- Keep the existing `pascal` language ID, ACK profile IDs and service's legacy `{source}` default.
  Add an explicit variant/profile key using the existing profile mechanism. On loading old autosaves or
  project bundles, resolve historical ACK selections to their prior ACK route. Keep machine-media selections intact. Store the literal source and
  independent drafts for new variants. Retain an unknown variant's source and explain unavailable execution.
- **Done when** a round-trip test covers old project → edit → save → reopen on the same ACK route, two variant
  drafts surviving multiple profile/machine switches, and an unknown profile. Assert identical line endings
  and non-ASCII comments. Run `node --test --import ./scripts/lib/register-gui-scope.mjs test/code-source-document.test.mjs test/ack-external-em-code.test.mjs`.
  Record the source of each route and outstanding PR at intake. As of 5 December 2026, #2281 was a supplier
  package candidate based on #2250 and #2284 held compact STC Pascal. Verify their merge state and deployed pin.

**BW-PAS-02 — One offline Stage interpreter running edited source.** Requires BW-PAS-01 and a qualified
compiler + VM supplier package for one named dialect. Start with the selected Pascal-P5 pilot. A package
that can only execute precompiled bytecode leaves the edited-source task open.

- Follow `docs/LOGO-WASM.md` and `scripts/package-pico-logo.mjs` for archive identity, manifest, notices,
  per-file digest checks and webpack byte preservation. Add a Pascal-specific lock/import check and stage
  only the selected compiler, VM and support data. Confirm the compiler and P-machine agree on version,
  word size and image format. Keep this staging PR independent of making a Run profile visible.
- Attach the compiler and interpreter to `code-execution-session.js` using one disposable worker per run.
  Compile editor text, stream output to Controller, surface diagnostics with original filename/line, support
  EOF or documented input behavior, and cancel compilation, execution and pending input on Stop or switch.
  Preserve the rest of the Code tab when a package fails to load.
- **Done when** an offline production browser edits `6 * 7` to `6 * 8` and obtains 42 then 48 from the real
  worker. Malformed source identifies the authored line. Infinite execution, excessive output and stale replies
  terminate or are discarded. A clean rerun succeeds after each failure. Extend
  `test/code-execution-session.test.mjs` and add a Pascal-specific real-worker and built-app gate.

**BW-PAS-03 — Consume the two CrispLib Pascal paths.** Can start the ACK slice after BW-PAS-01 and the
supplier's pinned profile, source maps, fixtures and link recipe in [CrispLib's PLAN](https://github.com/CrispStrobe/CrispLib/blob/main/PLAN.md).
The Pascal-P5 follow-up needs BW-PAS-02. Deliver the two EM44 providers independently as their supplier interfaces qualify.

- Start in the full ACK EM44 Stage console. In two bounded changes, run an original CRC-16/CCITT-FALSE program twice on the same
  bytes, first with the supplier's native Pascal routines and then with the C89 provider and Pascal calling
  adapter. Use the supplier's Pascal main, startup, symbol and model contract. Expose the provider choice
  and preserve that selection on reopening. If the packaged compiler lacks the required *Pascal-main* input
  or link mode, send the reproducer to the ACK supplier, or ship the qualified Pascal-only slice first.
- Use `bw-lang/ack.js`, `bw-lang/ack-em-console.js` and `test/ack-wasm-compile-request.test.mjs`.
  Carry a mapping for composed routines, wire each published module against its exact pinned upstream
  vectors, and keep availability per engine/model/provider. Browser JS/Python worker imports in Brickwright #2301/#2304
  exercise other bindings. Do not substitute them for the Pascal routine or enter through a JS mock.
- **Done per provider** when the full-EM44 execution yields decimal 10673 for ASCII `123456789`, passes empty and
  incremental vectors, exits successfully and rejects a mismatched EM22 object before replacing the last
  good artifact (object-model control applies to the linked provider). Close the independent P5 follow-up after its standalone Pascal run passes the same vectors. Qualify EM22,
  other modules and machine ABIs in separate cells, including signed-width, bounds and buffer-mutation cases.

**BW-PAS-04 — Source stepping and one observable simulation.** Two independent slices after BW-PAS-01. Source stepping needs BW-PAS-02 or a supplier source map. Device execution needs one qualified machine ABI.

- Check #2250 and its shared `code-ide-session.js`, `code-ide-debug-adapter.js` and `code-source-stepper.js`.
  Reuse the landed IDE session. For a VM, use instruction retirement or statement events tied to the
  authored-source digest and source spans. For compiled routes, bind the supplier's map to the actual
  artifact. Enable each supported step capability separately in the Code tab.
- **Stepper done when** breakpoints, pause, step into/over a procedure and continue produce the expected
  source positions on a loop/procedure fixture for each advertised command. Edit the source and switch
  profiles while paused. Stale highlighting and breakpoints clear and the previous runner cannot resume.
  Show the explored route's actual instruction-level capability if source stepping is unavailable.
- **Simulator done when** one ACK Pascal STC12C5A60S2 UART lesson runs through the existing firmware loader
  and outputs edited values in Controller using both launch controls. Use `bw-lang/ack-i51-route.js` and
  `test/ack-8051-gallery.test.mjs`. Stop must release the same board the Debugger shows. A follow-on pin
  lesson must produce two measured public circuit transitions and a changed-input result on a wired board.
  For the pin lesson, use the CrispLib CLIB07 GPIO contract when qualified, name the pin/direction and simulated time, and reject a board without that service. Record part number, RAM/code size and cycle/time budget. Physical silicon needs its own execution receipt.

**BW-PAS-05 — Offline and export qualification per artifact.** After the applicable runtime in BW-PAS-02
or compiler route in BW-PAS-03. Retain the existing ACK artifact export actions.

- Provide editable Pascal source/project export first. Where a route supports it, add separately named actions
  for P-code with its matching VM, linked EM with model, generated C with runtime/build command, or target
  executable. Include source hash, provider/engine pin, profile, runtime dependencies, manifest and notices.
  Exercise missing runtime, wrong ABI and corrupted/mismatched package paths. Distinguish browser compiler
  Wasm from a generated application Wasm module. PWA and Tauri artifacts require their own launch tests.
- **Done when** an exported application reopens or runs outside the authoring session on its declared target
  and produces the same output, and a fresh offline session runs the staged package after installation.
  Record raw/compressed compiler/VM assets, sample application size, measured memory and host/guest model.
  If only generated C is available, publish its exact build/replay recipe and expose only that export.

**BW-PAS-06 — Admit examples and publish capability evidence.** Apply incrementally to each completed cell.

- Author a minimal edited-source example for the engine plus a diagnostic fixture. For each advertised
  runnable profile, complete the [existing twelve-lesson qualification](docs/LANGUAGE-DEVICE-MATRIX-PLAN.md).
  Scope each gallery item in `code-example-library.js` to its actual machine, dialect and profile.
  Exercise Code Run and green flag, Stop during a run, machine/language switches, save/reopen, and stale
  output suppression in the production app. Assert a measurable transcript, pin edge or screen result.
- **Done when** a retained receipt names the app revision, supplier/package hashes, input hash, tool versions,
  route and target, expected/actual result, and replay command. Generate the matrix from the registry with
  `npm run gen:matrix`. Run `npm run gen:matrix:check`, `npm run check:mirrors`, and
  `node --import ./scripts/lib/register-gui-scope.mjs scripts/audit-code-example-coverage.mjs --json`.
  On an assembled preview with `APP_URL` set, run `node scripts/verify-code-example-profile-picker.mjs "$APP_URL"`
  and extend the established browser checks with a named Pascal-variant verifier for the new profiles.
  Record unavailable media and skipped browser/hardware runs as pending at their own tier.

### Additional engines and guest compilers

Use one original source fixture for the common behavior (integer arithmetic, bounded arrays, a procedure with a `var` parameter and deterministic output) and one feature or diagnostic unique to each engine. Retain the source bytes and expected transcript. An engine unable to express the whole fixture gets a smaller named subset and a reproducible refusal. For production imports inventory the compiler, bootstrap payload, VM, standard library, generated startup/runtime code, fonts, examples, bundled media and notices separately. Apply the existing permissive-only distribution policy to the actual files. Record external build-only and reference tools in their respective roles.

**BW-ENG-01 — Pascal-P5 classical interpreter.** Can start immediately, feeds BW-PAS-02. Use [Pascal-P5 at f730c1c](https://github.com/samiam95124/Pascal-P5/tree/f730c1c03de861dfcf1a88c7b320268c3a456bcc). Read `README`, `LICENSE` and the licensing section of `doc/the_p5_compiler.docx`, including separate rights for validation suites. The documented Linux reference path is `. ./setpath`, `./configure`, `make`, then `p5 sample_programs/hello`. Its README calls for GNU Pascal. Test a rebuildable compiler-plus-interpreter chain suitable for distribution, e.g. running a source-rebuilt bootstrap compiler on a permitted VM. Record the precise stage at which a host compiler, linked runtime or compiler image enters the distributed bytes. Use original fixtures if suite redistribution is unclear.

- Create a small pinned adapter/build recipe under proposed `services/pascal-variants/p5/`. Run good and malformed source locally, plus nested scope and bounded input. Show source → P-code → output, including the compiler diagnostic filename/line. Measure compiler bytes, VM bytes, and working store separately.
- **Done for native evaluation** when an independent clean checkout repeats the commands with recorded artifacts and exact output, or documents the first build/license blocker. **Done for browser handoff** when an offline worker compiles two edits with different results using admitted bytes and rejects malformed source. A native evaluator may still supply reference results for CrispLib. Stage enablement is BW-PAS-02.

**BW-ENG-02 — Pascal-P6 / Pascaline.** Reuse the BW-ENG-01 fixture format. P5 acceptance is independent. Start from [Pascal-P6 at 8dff319](https://github.com/samiam95124/Pascal-P6/tree/8dff319af35c2a4c54a7c275ba89d36985ae2c22). Pin the recorded submodule commits. Inspect `README`, `LICENSE`, `source/pcom.pas`, the interpreter, `source/cmach/` and the supplied bootstrap binaries. Record original and added-code notices, including BSD terms. Follow the pinned Linux instructions and reproduce the compiler/interpreter from identified inputs. Test the common program and a two-file Pascaline module with a missing-import control.

- Produce a compiler/P-code/interpreter recipe and map both source files. If using the C machine, verify the matching deck format, word model and executed program. Measure its working store. Treat the upstream AMD64 generator as a separate optional export with its own startup, target OS and binary replay.
- **Done per route** when the exact source, dialect feature, model, runtime, output, diagnostic and byte sizes are reproducible. Give the app only the routes passing the same package and edited-source tests as P5. Reuse the UI adapter where it fits, but keep P5 and P6 image identities distinct.

**BW-ENG-03 — Pascual generated-C route.** Independent of the P-machines. Start from [Pascual at a99dc89](https://github.com/jtarrio/pascual/tree/a99dc89fe39ad6949fa20fce614e2a48f7218001), its Apache-2.0 license, `compiler/stage0.c`, `compiler/pascualc` and `runtime/`. From a clean checkout build with `make CC=clang`. Translate an original `input.pas` with `dist/pascual input.pas -o output.c`. Compile and run it with `clang -Idist output.c -Ldist -lpascual -lm -o output` and `./output`. Verify the actual compiler selected at each bootstrap stage. Add a Turbo-style string or bounds-check fixture and a nested-procedure probe (listed as missing by this pin).

- Record the generated C standard/extensions, emitted headers, runtime functions, allocator/files/math requirements, and source-to-generated diagnostics. Link the selected CrispLib module through a tested declaration/adapter. Use strict C89 for the CrispLib public boundary. Independently compile generated C and runtime with each proposed backend before assigning an ACK C89 or richer Clang route.
- **Done first** when the generated C export includes every permitted runtime input and a clean build/replay on one named desktop host. For an *application* Wasm follow-up build the runtime for the same target, enumerate imports and exercise the application in a browser or WASI as explicitly named. A browser-hosted compiler and a bare-metal board require their own proofs. When only native compilation exists, expose only that method or the qualified export.

**BW-ENG-04 — G-Pascal on the existing Eater machine.** Take the `gpascal` machine variant in `bw-machines/activate.js`, the [engine plan](https://github.com/CrispStrobe/bw-board/blob/master/PLAN.md#g-pascal-guest-qualification-for-brickwright) and `scripts/verify-imported-machine-profiles.mjs`. Extend the actual serial workflow from ROM boot to editing Pascal, compiling in the guest and executing on the emulated board. The 24-bit integer and limited types on this interpreter need separate CrispLib compatibility probes.

- **Done** when the existing imported profile still boots and an assembled-app check selects G-Pascal, feeds the current editor text through the resident editor/compiler, observes two changed numeric results, then catches a syntax error without running stale code. Verify Stop/reset, serial re-entry and profile switching. Expose guest/CPU debugging according to available maps, and preserve the resident interactive monitor. Use the installed ROM's SHA and matching license inventory in the receipt.

**BW-ENG-05 — Pascal-M inside CP/M-65.** Start with the existing KIM-1 CP/M-65 drive and the [media qualification plan](https://github.com/CrispStrobe/brickwright-media-lab/blob/main/projects/kim1-cpm65/PLAN.md). On one identified drive, reserve sufficient transient RAM and disk for the editor source, compiler, loader, VM, diagnostics and output. Add one optional package after the user's existing media selection logic. Mount a fresh writable copy, put the literal edited source there, run the guest `PINT` / `PLOAD` / `PINT` sequence, and inspect the result and `PROGRAM.ERR` when supplied. CP/M-80's Z80/8080 runner uses another instruction set.

- **Done** when two edits compile and run in the 6502 guest after a cold boot and a bad edit leaves the last exported image identifiable and unrunnable as the new result. Test wrong media, insufficient RAM and unavailable downloads. If only a runtime fits, qualify an explicitly named run-only OBB profile and retain the on-machine compiler as blocked. Keep the original minimal disks operational.

**BW-ENG-06 — Conditional variants.** Split these into separate intake PRs only when the corresponding host or machine exists and the variant supplies a new usable capability. Each intake ends with a pin, feature matrix, two edited-source runs, one independently checked diagnostic, size measurements, dependency/notice inventory and a recorded admit/defer decision. Use the package and Code acceptance tasks above for any promoted row.

| Candidate | First experiment and promotion condition |
| --- | --- |
| [XD Pascal for DOS](https://github.com/vtereshkov/xdp) | Compile source twice to distinct DOS COMs. Inspect required CPU instructions and x87 use, then run in the selected DOS machine. Verify the pinned compiler/bootstrap license and actual minimum CPU before labelling an 8086 profile. |
| [XD Pascal for Windows](https://github.com/vtereshkov/xdpw) | Use its distinct dialect and PE output. Inspect architecture, imports, bootstrap and RTL. Qualify a real Windows run and one method/interface fixture before offering that export. |
| [Pascal65](https://github.com/kenschenke/Pascal65) | Start with the documented MEGA65 target and a self-contained PRG. Confirm the installed machine, ROM, disk and build-tool roles. Create a PRG and run it after a cold boot. C64, C128 and X16 need separate upstream and guest receipts. |
| [RemObjects Pascal Script](https://github.com/remobjects/pascalscript) | Qualify an embedded host, a script→bytecode→VM call with an allowlisted host function, and the complete host RTL and required attribution. Scope as an application scripting profile. |

Keep other small educational compilers as references until one fills a named gap with a reproducible benefit. Use original or specifically reviewed permissive fixtures from the Pascal corpus and preserve per-file provenance. For Uno/Nano, RP2040, STM32, micro:bit v2, PyBadge, ESP8266 and ESP32 families, open one target row only after a concrete compiler + startup + link + runtime recipe exists. Record flash, static RAM, stack/heap and boot or physical evidence separately per board.

## Permissive Logo runtime and compiler programme — 2026-12-03

Approved scope: develop a portable Logo implementation in the existing
[CrispStrobe/pico-logo fork](https://github.com/CrispStrobe/pico-logo), with
Brickwright as a consumer. The [Logo language plan](docs/LOGO-LANGUAGE-PLAN.md)
defines ownership, priorities, supported-profile decisions and acceptance.
The fork owns the C runtime, native CLI, portable host API, WASM/SDL ports,
standalone packaging and future compiler work. Brickwright owns exact-source
Code integration, turtle rendering, the shared IDE/stepper adapter, simulator
connections and Academy content. Use jslogo as a separately pinned Apache-2.0
reference and evaluate its browser adapter; do not assume both dialects agree.

The initial CL01 Linux x86-64 text CLI and CL00 six-file host package slices
are complete in the supplier; the [qualification receipt](https://github.com/CrispStrobe/pico-logo/blob/568ef32a4381db487248fb53e86aaf9c9a2d1c0b/docs/qualification/2026-12-03-portable-host.md)
records local execution and the remaining system-library license boundary.
The native serial CL02 session slice is now locally qualified in supplier
[PR #4](https://github.com/CrispStrobe/pico-logo/pull/4), on implementation
[`85c19ea8`](https://github.com/CrispStrobe/pico-logo/commit/85c19ea8342c0f9b31285ab151e50d611fc4b50a). It adds fresh interpreter globals per run,
explicit lifecycle callbacks, run-tagged output/errors, latched Stop and
cooperative poll, elapsed-time and output limits; the
[session checkpoint](docs/LOGO-LANGUAGE-PLAN.md#cl02-serial-session-supplier-checkpoint--3-december-2026)
records the evidence and blocking-callback limits. The initial CL03 standalone
Linux Chromium runtime is now qualified in merged supplier PR #5; its
[permanent browser record](https://github.com/CrispStrobe/pico-logo/blob/e4c554af58c61159e67309e115a082230eaaf053/docs/qualification/2026-12-04-browser.md)
preserves all 13 real-browser scenarios and the exact hosted archive. The
[CL04 package-admission slice](docs/LOGO-WASM.md) stages those 21 unchanged files
with an independent archive lock, strict local importer and production-byte
preservation. Next qualify an owned Code session with editable source,
console and turtle graphics, followed by source stepping, native SDL graphics,
GPIO/robotics and executable/offline-web bundling. Reuse existing Code/IDE,
runtime-package, simulator and curriculum contracts; land supplier work before
adopting a reviewed immutable package identity. Keep language execution,
firmware compilation, emulation and physical-device results separate.

The later compiler track specifies supported semantics before implementing
Logo-to-JavaScript, Logo-to-C99 and a compact bytecode runtime. Interpreter
bundling is a separate deliverable. Runtime procedure definitions, dynamic
scope and lists evaluated as code must be implemented or explicitly refused
by each declared compiler profile. Larger 32-bit boards are port candidates;
AVR, 8051 and historical 8/16-bit machines require separately measured reduced
profiles, not an assumed port of the full Pico runtime.

Production inputs must satisfy the owner's permissive, non-NC/non-copyleft
policy file by file, including libraries, SDK components, fonts, examples and
generated packages. Curate the existing private Logo research corpus before
using it as a compatibility denominator; its tiers do not authorize a bulk
product import. Original and reviewed permissive fixtures can start the work.
The existing optional Berkeley Logo DOS guest and its 5.3 AT route
remain independently owned and qualified. This new programme does not replace
their machine/media routes or change their distribution policy.

Status: **initial CL01/CL00, native serial CL02 and standalone CL03 supplier
slices qualified; CL04 package admission implemented and locally verified,
Code/Controller integration remains open**. The matching [roadmap](ROADMAP.md) records CL00 through
CL13. The staged browser package does not enable a Code profile or add a compiler,
board capability or completed Academy course.

## Bill Shen standalone retrocomputers — independent implementation — 2026-11-29

Status: **planned, unclaimed; documentation only**. Owner decision: do what we
can independently now, starting with Z80ALL Rev2/Rev3 compatibility. Do not
attempt exact reproduction of original schematics, PCB layouts, CPLD source or
programming files, ROMs, monitors, disk images, fonts, artwork or other assets,
and do not redistribute those assets. Publicly downloadable is not a license.
Credit Bill Shen and link to his [Z80ALL project](https://github.com/Plasmode/Z80ALL)
and [builder pages](https://retrobrewcomputers.org/doku.php?id=builderpages:plasmo:start)
as references, not admitted content. Use documented interface facts and
independently authored source, behavioral models, circuits, tests, lessons,
firmware and artwork; preserve provenance and the project's permissive license
boundary. No automated upstream asset download/cache, bundling or build-time
fetch. Optional user-supplied media may be mounted locally only when lawfully
obtained and supported, without republishing it through the example library,
shared projects or distribution. Any later change to this boundary needs a
separate owner decision and rights review; no permission request is a
prerequisite to independently implementing the documented interfaces.

Deliver **functional first, Circuits second**, sharing one authoritative
machine, not a second GUI emulator. Engine ownership is in
[bw-board PLAN](https://github.com/CrispStrobe/bw-board/blob/master/PLAN.md);
circuit editing/rendering belongs to bw-circuit-ui, application integration to
Brickwright. Land qualified upstream behavior first and adopt reviewed exact
package SHAs through the established pin/lock/provenance gates. Do not change
the existing Z80/CP/M or lesson behavior to accommodate a new profile.

- Z80ALL-compatible standalone machine: reuse the Z80 and debugger; model
  banked 128 KiB SRAM, 16-bit I/O, CPLD bootstrap and decode behavior, 4 KiB
  dual-port video RAM (64×48 monochrome text plus 128 writable 8×8 glyphs),
  PS/2 input and vertical-blank interrupt, 8-bit CF/ATA and local disk state.
  The original board's nominal CPU clock is 25.175 MHz; distinguish functional
  time from qualified bus or pixel timing.
- Build an original bootstrap, monitor and board-specific BIOS from the
  documented interfaces, reproducibly from source. Reuse only the separately
  admitted CP/M 2.2 CCP/BDOS and licensed assets with their existing notices
  and provenance. Real cold boot from CF, native I/O and persistent disk
  behavior are acceptance targets; the existing BDOS trap/host RAM-disk
  shortcut must not be presented as a Z80ALL-compatible cold boot.
- Machine Manager preset, Widgets display and keyboard, Code/ASM/COM loader,
  run/pause/step/reset, memory/bank/port/IRQ inspection, bounded snapshots and
  disk import/export policy. Reuse the current workbench and local storage.
  Author EN/DE examples for banking, writable fonts, keyboard, interrupts,
  CF and CP/M; run offline and distinguish unavailable media or unsupported
  operations from working features. Browser/native qualification is separate.
- Independently drawn educational Circuits example, not a replica of the
  author's schematic or PCB: CPU, memory, CPLD behavioral block, dual-port RAM,
  CF, PS/2, VGA and expansion connections where modeled. Reusable components
  and explicit connectivity must drive execution, not just annotate a hidden
  preset. Inspect memory/I/O cycles and bank selects; rewire/disconnect
  meaningful nets and prove changed behavior or an explicit refusal. Label
  omitted signals, timing and electrical limits; no pin-perfect, analog or
  physical compatibility claim. Later qualify deeper circuit fidelity only
  where justified.

The [roadmap](ROADMAP.md#bill-shen-retrocomputers--independent-compatibility--2026-11-29)
carries phase gates and the follow-on family: **65ALL**, **VGA65**, **VGARC**
and **ZRC512**. Treat each as a separate revision-specific interface contract
under the same no-original-assets rule, rather than assuming that a working
Z80ALL proves the other machines. KIORC/serial expansion and a 512 KiB
Z80ALL variant are later candidates, not initial requirements or evidence.
Existing priorities and lane ownership are unchanged; claim implementation
separately before work starts.

## Full Python course and reusable Academy infrastructure — 2026-11-29

Owner-requested extension of milestone 2: a full beginner-to-intermediate
Python 3 course, integrated with existing lessons, editable examples, the
Code tab and the workbench, followed by courses for other languages.

The detailed specification is split into three coordinated documents:
[Academy architecture and delivery plan](docs/ACADEMY-PLAN.md),
[Python syllabus, competency graph and corpus budget](docs/PYTHON-CURRICULUM.md),
and [curriculum licensing, attribution and source inventory](docs/CURRICULUM-LICENSING.md).
The latter carries 28 candidate source entries, qualitative breadth and
didactic assessments, scope/rights evidence links, excluded works and
version-specific cautions. None is automatically admitted.

- Target 100–120 distinct lessons, 350–450 runnable examples, 450–650
  exercises, 12–18 projects across 18 modules (planning budget
  114/400/550/16). Core modules 1–14 need no physical hardware; 15–16
  intermediate; 17–18 optional graphics/game and physical computing tracks
  depend on separately qualified adapters. Bilingual EN/DE throughout.
- One generic curriculum engine with shared concept IDs, language/dialect
  refinements, typed interactive activities, an indexed example library,
  local versioned attempts and real behavioral assessment. Preserve the
  existing contextual drawer, lesson IDs, progress, project routing and
  manual/observed distinction through a legacy adapter. The learning
  workspace uses the actual editor, not a second IDE.
- Permit only non-NC, non-ND, non-copyleft educational assets. Pin and
  review each exact edition/file/cell; record component-level provenance
  for prose, tasks, code, tests, solutions, figures, datasets and translations.
  Preserve required notices in the editor, lesson/task UI, source/copy,
  print, project export, offline packs and app distribution; gate releases
  on missing/prohibited licenses or stripped attribution. Do not equate
  repository code and textbook rights. Original OpenStax 2024 CC BY
  edition is a conditional candidate; current online NC-SA is excluded.
- Reuse the authored-source/owned-console infrastructure merged in PR #1855
  and coordinate remaining R/LP work; canonical general Python is proposed
  qualified CPython/Pyodide (lazy, pinned), Skulpt remains explicit
  lightweight baseline, MicroPython remains distinct. Execute exact
  authored source or refuse; conversion to blocks is not required.
  Non-isolated input, native/WebView/offline and runtime package admission
  remain explicit gates. Worker lifecycle is not a security sandbox.
- Deliver EDU-0 through EDU-13 in bounded, claimed slices (see roadmap
  and detailed plan). Start EDU-9a with three original canonical lessons
  (output, expressions, assignment) using minimum schema/run/check/save
  contracts. Expand to EDU-9b: 12 lessons, 40 examples, 60 tasks, EN/DE,
  with explicit prerequisite scaffolds and separately recorded platform,
  offline and mixed-source acceptance. Both stages count toward the same
  final budget; original authoring does not depend on import tooling.
  No external import before provenance/attribution gates; expand by
  reviewed module after learner/evidence validation. EDU-11's core plus
  intermediate budget is 102/360/500/14; electives complete 114/400/550/16.
  Second-language pilot proves the generic engine before another full course.

Status: **planned, implementation unclaimed**. This documentation does not
close existing runtime, supplier, hosted or device gates, declare imported
assets approved, or imply shipping. Decide exact authoring format/location
and original educational-content license before publishing course assets.
Follow the existing lane and upstream ownership protocol.

## ACK: ANSI C, Pascal and BASIC — 2026-11-29

The [coordinated ACK plan](docs/ACK-LANGUAGE-PLAN.md) records current C,
Pascal and BASIC routes, the existing compiler integration, and per-platform
qualification. Start with the existing Pascal service and the owner’s
[CrispStrobe/ack fork](https://github.com/CrispStrobe/ack): explicit language
and DOS/CP/M ABI selection, then real compile/run receipts. Keep CrispBASIC
and established MCU compilers; no new repositories. Hosted/UI readiness and
future WASM, DPMI and 68000 work retain separate acceptance gates.


The [workbench owner roadmap](docs/WORKBENCH-OWNER-ROADMAP.md) tracks the machine, circuit, desktop, and editor requests and their verification.

## Language execution across Simulator and silicon — 2026-11-28

The owner-requested extension covers Python, JavaScript and C across the Code
tab, Simulator and physical boards. Extend the existing
[language/device matrix](docs/LANGUAGE-DEVICE-MATRIX-PLAN.md) and
[code runtime plan](docs/CODE-RUNTIME-AND-GAME-EXPORT.md); preserve the
R0–R4, G0–G4 and J0–J6 tracks and the existing capability registry.

### Current source audit

Baseline: main `b474327531ab9133f27c69fce9c6bd776bce2b50`. These are implemented
routes and their limits, not a new hardware qualification. The host application
has browser and Tauri Windows/macOS/Linux/Android/iOS targets; host packaging
does not establish which languages run on each simulated or physical machine.

| Area | Existing route | Qualification boundary / next gap |
| --- | --- | --- |
| Host Code tab | Blocks/pseudocode, Skulpt Python and browser/WebView JavaScript; owned console workers and task handling | Skulpt is not CPython. Source/target persistence and conversion repairs have an existing integration owner; console execution is not the shared circuit/device bridge |
| Pico / RP2040 | Actual MicroPython firmware in the CPU simulator; Python deployment by serial or `main.py` download; hosted C and a UF2 wrapper | Simulator install/reset already exists. Main's edited-source caller needs the already-claimed repair in PR #1855; physical deploy source selection is a separate gap. The SRAM-origin C wrapper does not prove flash-resident power-cycle boot |
| micro:bit / Calliope and MakeCode targets | MicroPython paths and offline PXT/native compilation, including supported EV3, Circuit Playground Express and Arcade profiles | PXT needs the exact matching base firmware; missing bases are explicit refusals. Qualify each target/artifact/transport combination rather than treating PXT compilation as universal hardware support |
| AVR / Arduino and STC / 8051 | Existing C/C++ and assembly toolchains, CPU simulation and target-specific deployment; optional local SDCC WASM already exists | Python/JS lowering covers declared subsets, not arbitrary interpreter semantics. Compiler location, ABI/runtime and available transport remain per-target facts |
| RISC-V, ESP8266 and retro machines | RV32 C (local shecc subset / hosted full compiler), SDK-free ESP8266 C simulation, and existing assembly/BASIC/Forth/Tcl/Lisp and other target-language routes | A working emulator/compiler does not establish a silicon transport. Preserve useful retro routes without promising full Python/JS interpreters on tiny targets |
| LEGO and specialized labs | Target-specific NQC/NXC, MicroPython/virtual-hub paths, native firmware profiles and specialized machine languages; Verilog is a separate lab | Virtual source execution, real firmware emulation and physical hub deployment have distinct limits and acceptance evidence |

The matrix and older boot notes contain historical states. Reconcile actual
callers and current pins before changing a capability: Pico reset and several
PXT/native paths are already implemented. The existing
[Code/Pico ownership claim](lanes/2026-11-27-code-document-pico-ownership.md)
and [integration PR #1855](https://github.com/CrispStrobe/brickwright/pull/1855)
remain with their owners; their unmerged candidate is not main acceptance.

### Delivery sequence

Every route must name its language/dialect, runtime, board/CPU, artifact,
compiler location, transport and evidence. Distinguish host execution,
language-level simulation, instruction-level firmware simulation, compilation,
and physical deployment. Keep native execution and lowering separate; arbitrary
Python or JavaScript must not silently become another program through blocks/C.

Source correctness and execution ownership remain the first runtime priorities:
complete R1/R2 and J1 through their existing claims, including exact-or-refused
conversion, authored source/target persistence, input, Stop and restart.
LP0/LP1 can establish route and package data independently; runtime adapters
then use the existing R3/R4 and J2 service/bridge boundaries.

1. **LP0 — current route inventory:** reconcile the matrix with actual callers,
   pinned dependencies and firmware/transport paths. Preserve evidence levels
   and generate the visible matrix from the same capability data.
2. **LP1 — runtime and toolchain packages:** record exact artifact identities,
   component licenses, source/build recipes, runtime/output exceptions,
   distribution class and emulator eligibility. Extend the existing SDCC
   download manager and build-output policy. Start with a shared package
   inventory and known-payload exclusion checks; hash-verified installation,
   cache migration and additional compilers are subsequent acceptance slices.
3. **LP2 — Python:** qualify explicit CPython/Pyodide and MicroPython modes
   without silently changing dialect. Prioritize Pico and micro:bit, then
   selected SAMD/CircuitPython and board-specific SPIKE/other 32-bit profiles.
   Use a versioned device API and clock, and qualify Simulator and physical
   execution independently. Bytecode compilation is not native machine code.
4. **LP3 — C:** finish one compile → firmware simulation → physical deployment
   route, including target ABI, linker/startup/runtime and peripheral support.
   Pico is the reference: persistent flash-resident startup/boot2 and power-cycle
   evidence, followed by micro:bit and selected SAMD cells. Expand AVR,
   STC/8051 and RISC-V cell by cell; retain the retro toolchains. Optional GCC,
   Clang/LLVM and SDCC packages compile native MCU code even when the compiler
   itself runs as browser WASM.
5. **LP4 — JavaScript on silicon:** retain browser/WebView JavaScript for host
   execution and evaluate Kaluma on the existing Pico/RP2040 simulator first.
   Measure its language subset, device API and RAM/flash footprint before
   promising other boards. QuickJS/MQuickJS are later candidates for a concrete
   target need; a bytecode-producing tool does not imply standalone native code.
6. **LP5 — portable WASM:** evaluate WAMR or another compatible device runtime
   only for a demonstrated workload and suitable 32-bit target. Browser WASM
   needs supported imports, a memory budget and an on-device interpreter/AOT
   runtime; it is not directly flashable firmware.

For each admitted Pico Python/JS/C route, the acceptance program must read a
changing input, control PWM or a motor, print output, survive project save/reopen,
and stop/restart correctly. Record source/artifact identities and independent
Simulator/physical results; C additionally proves power-cycle startup. Use the
same admitted source and API semantics where the route promises parity.

### Distribution boundary

Code and firmware vendored into BW must remain **non-NC and non-GPL**.
Separately distributed GPL WASM tools may be downloaded explicitly by the user,
with license/source disclosure, verified artifacts, cancellable installation,
offline reuse and removal. They must not enter the shipped bundle or initial
pre-cache. This supersedes the older matrix plan's hosted-only GPL wording.
WASM, Workers and separate origins do not by themselves settle whether
components form separate works.

Check compiler executables, linked runtimes/SDKs/firmware, and user programs
separately; compiler licensing alone does not determine output licensing.
The optional-GPL allowance does not approve NC dependencies. Existing
component-specific LGPL treatment, including the two 386 BIOS images, grants
no blanket approval to new LGPL packages such as pygame-ce. Prefer permissive
new engines and review their complete dependency/firmware graphs.

Preserve exact-artifact vendor-chip and emulator eligibility checks: firmware
allowed on physical silicon can still be unsuitable for Simulator. An MIT core
does not qualify all bundled wireless libraries or a complete firmware image.

LP1a implementation: the [claimed first slice](lanes/2026-11-28-lp1-toolchain-inventory.md)
now shares the existing SDCC origin, cache identity and nine members between the
loader and a selected-package inventory. The output guard rejects its directory
and eight distinctive JS/WASM filenames, while retaining the existing boot-media
and sparse-code checks. Forty-six focused source controls pass; this is not a
complete dependency/license audit or a new compiler/runtime adoption.

LP1b implementation: the [verified-installation/cache slice](lanes/2026-11-28-lp1-verified-installation-cache.md)
pins all nine SDCC members to immutable supplier bytes. Managed downloads,
cached reuse, offline installed-state inspection and browser blob resolution
check SHA-256 and byte length; corrupt entries are repaired individually, and
missing members cannot bypass verification through an origin URL. Service-worker
activation retains the exact optional cache without prefetching or creating it.
Forty-nine focused controls pass, including same-length corruption for every
member and actual worker activation. A live-origin check accepted all nine
members (6,737,737 bytes) and resolved them offline through verified snapshots.
Independent review closed a final-write cancellation gap with a regression test.

LP1 follow-up: complete compiler-component, linked-runtime and generated-output
license evidence. Full browser update/mutation qualification remains hosted:
the local browser executable is unavailable. Explicit development mode and
direct Node staged-toolchain harnesses are outside this managed-installation
guarantee. Applicable hosted gates and upstream identity still control landing;
the inherited integration failures are not waived by these focused results.

Status: **plan recorded; incremental implementation and per-target qualification
follow in claimed slices**. Existing runtime candidates and unrelated blockers
retain their recorded status. LP1's SDCC-backed inventory, known-payload boundary
and verified managed installation do not add an interpreter or accept a new
compiler payload, and do not complete LP1's separate license qualification.

## Code execution and game export (Python and JavaScript) — 2026-11-27

The owner-requested [Code runtime and game export plan](docs/CODE-RUNTIME-AND-GAME-EXPORT.md)
extends milestones 4, 5 and 9 below. Record the plan first, then evaluate the
existing Skulpt runner against direct MicroPython/WASM and Pyodide with identical
fixtures. pwasm is a reference for host capabilities and resource limits; its
Python-hosted WASM engine is not a direct browser Python loader.

Order: source/conversion integrity → owned worker execution with input/Stop →
measured runtime selection → shared simulator bridge. Preserve lazy loading and
measure editor/conversion/startup costs before claiming performance gains.
Supported host platforms and convertible language subsets are separate axes.

The same plan scopes MakeCode Arcade / Scratch / pseudocode → validated semantic
model → Python + pygame source/assets → separately qualified standalone packages.
This requires a game runtime preserving events, scheduling, sprites, collisions
and assets; it is not supplied by installing a Python interpreter. Begin with a
declared playable subset, then per-OS desktop builds. Browser and native mobile
exports, dependency licensing, and original-runtime parity have distinct gates.

The [JavaScript track](docs/CODE-RUNTIME-AND-GAME-EXPORT.md#9-javascript-execution-and-game-export-across-platforms)
uses the engines already present in browsers and Tauri WebViews. First correct
async completion, input and Stop through the shared execution service; then
qualify a playable JS web export against the same source-aware graph, assets,
renderer and simulator contracts. Keep a VM/project web player distinct from an
editable generated-JS project. Follow with complete offline web/PWA artifacts
and per-target Tauri desktop/mobile packages. Module/renderer/device capabilities
and the oldest supported WebViews have separate gates; Electron remains an
optional desktop alternative for a demonstrated need. This chapter is design
and source review, not new platform or packaging acceptance.

The [initial evaluation report](docs/CODE-RUNTIME-EVALUATION-2026-11-27.md)
records the same-engine Node/Chromium probes, a pwasm host check, silent reader
translation changes and a Linux pygame bundle with matching source/package state
and frame hashes. It supports explicit Pyodide/CPython and lightweight MicroPython
modes as follow-on candidates; production integration and device gates remain open.

The [first execution candidate](docs/CODE-RUNTIME-AND-GAME-EXPORT.md#81-first-implementation-candidate-editor-ownership-and-console-sessions)
adds delayed-conversion ownership fences and owned Python/JS console workers
with input, Stop and bounded output. Its 112 focused source controls and 19
Chromium worker cases pass; hosted qualification remains pending, including the
existing separately owned Microtronic gallery drift. This is a bounded R1/R2/J1
slice; generated game lifetimes, target/source persistence and export remain open.

The [owned-console continuation](docs/CODE-RUNTIME-AND-GAME-EXPORT.md#82-owned-javascript-console-tasks-and-input-watchdog-continuation)
adds scoped JavaScript tasks and an input-responsiveness watchdog. Its current
consumer controls pass 139/139; the canonical opt-in generator passes 201/201
after a Boolean-value correction. Real Chromium probes pass 39/39 session/task
cases and 16/16 default-worker CSP cases, including two enforced denial profiles.
These published drafts retain the inherited gallery/HDD and supplier RF landing
blockers. Whole-application/deployed-policy and native qualification, normal
supplier adoption and Code-tab mode selection remain open.

Status: **bounded evaluation recorded; first console candidate awaits qualification;
new runtimes and game export remain planned**.
The [evaluation lane](lanes/2026-11-27-code-runtime-game-export-evaluation.md)
owns documentation/probes only; the [worker ownership lane](lanes/2026-11-27-code-worker-ownership-and-javascript-plan.md)
owns the first consumer implementation. Shared-compiler repairs remain upstream
work under the existing adoption rules.

## Current status — 2026-11-05

The integration has merged, and later browser gates passed after an earlier full
run failed. The dated material below is historical. See the [current circuit/editor
handoff](docs/CIRCUIT-INSTRUMENT-REGRESSION.md#current-circuiteditor-status--2026-11-05) for exact evidence, open work and acceptance boundaries.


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

## Current circuit/instrument handoff — 2026-10-29

The [six-item campaign](lanes/2026-10-26-reference-qualified-instrument-campaign.md)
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

The [active handoff](docs/CIRCUIT-INSTRUMENT-REGRESSION.md#active-continuation--2026-10-28)
keeps exact actions, evidence boundaries and remaining limits.

## Current imported-circuit and model-accuracy sequence — 2026-10-25

The separately authorized five-item sequence has reached its bounded consumer
acceptance endpoint through [PR1413](https://github.com/CrispStrobe/brickwright/pull/1413),
merged as `b26ae0aedde4e53a254b0bc48c83b156be7cb026`. Its
[campaign record](lanes/2026-10-25-imported-circuit-instrument-campaign.md)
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
   [joint adoption](lanes/2026-10-25-meter-adc-package-adoption.md) passed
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
The [scoped follow-ons](ROADMAP.md#scoped-follow-ons-after-consumer-acceptance)
remain unclaimed; select a new priority before starting another lane.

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
   [handoff and result](docs/CIRCUIT-INSTRUMENT-REGRESSION.md) record exact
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
[handoff](docs/CIRCUIT-INSTRUMENT-REGRESSION.md) records separate release,
CLI and built-browser evidence and scopes possible follow-ups. This sequence
stops here; consult `lanes/` before claiming any further work.

Shared engine, importer and instrument changes land upstream first. Lite adopts
one reviewed full SHA with derived specifications, locks and provenance. A
package update is not proof that an installed or deployed application was tested;
report those evidence boundaries separately.

## Historical priorities — reconciled 2026-09-19

This historical shortlist started from `main` at `1a48f9212`; it is not the
current execution order or ownership table. Completed and rejected work is
recorded in `HISTORY.md`; `LANES.md` is the live ownership authority. In
particular, the former 14-file `bw-board` convergence priority is complete by a
change of architecture: `bw-board` and `bw-circuit-ui` are direct npm
dependencies pinned to exact Git SHAs. They have no tracked Lite source trees to
converge. `sb3-creator` is the sole remaining vendored tree, with its mapped
rewrite and dual-tracked mirrors still judged at its exact pin. The measured
copy-era fork counts remain historical evidence in `HISTORY.md` and
`docs/VENDORING-REGIME.md`, not current work.

Adopt upstream changes in purposeful batches. A pin is a frozen candidate that
Lite has reviewed, not a subscription to every upstream commit. The lane owner
reads the full range, advances the existing authority to one full SHA, regenerates
every pin-derived artefact, and qualifies that exact identity. Do not open a
second package-adoption lane or chase a moving upstream head while a candidate is
under review; see `docs/UPSTREAM-WIP.md`.

| Order | Bounded track | Ownership and acceptance boundary |
|---|---|---|
| 1 | Complete the consolidated circuit package refresh | **Owned by bwcx in `LANES.md`.** It carries the already-selected `bw-circuit-ui` and `bw-board` ranges through package pins/specs/locks, derived evidence, the 80286 capability/census and lesson/corpus consequences, and one hosted Build on a frozen final head. Other lanes must not duplicate that adoption or edit either package boundary. |
| 2 | Consolidate the active FPGA development without widening its delivery claim | **Unknown-state correctness and RAM canvas integration are separately owned in `LANES.md`.** Preserve the compiled HDL surface, tested hosted/local synthesis paths, hierarchy ports, localization, and the current schematic renderer while that lane reconciles the open work and the package refresh crosses beneath it. The deployable build now includes the lazily loaded FPGA code, with the tab default-off until a user enables **Settings ▸ Workspace ▸ FPGA lab**; an off build can still omit the surface. Re-test the integrated surface on the eventual package candidate rather than replacing its implementation or starting another pin move. |
| 3 | Advance the next real-hardware FPGA boundary only from measured facts | The Tang Nano board part and `gate-level` semantics are already present through Lite's shipped package pins; the package refresh adopts later work without establishing that foundation. The read-only USB-identification step is separately owned in `LANES.md`: it can classify descriptors from a granted device, but descriptors alone cannot establish which bridge or board revision is physically present. A flashing lane requires descriptor capture from the real board, independent board-revision evidence, and hardware transport proof. Keep service availability, feature-default policy, and a release claim separate from a successful synthesis/download demonstration. |

The package architecture does not weaken upstream-first ownership. Reusable
engine, renderer, importer, and generator changes land in their owning upstream
first and arrive in Lite through the exact package SHA. Application preferences,
feature gating, and packaging adaptations remain Lite-owned. The flasher is a
separate path-scoped generated artifact: its exact `stc-compiler-flasher` pin
governs only `docs/flash.js` and the two derived mirrors, not the compiler
repository as a whole.

The active-low eligibility decision is closed upstream at `c593574`.
`06-active-low-high`, `32-source-vs-sink`, and `46-port-overcurrent` now stay on
their STC12 architecture instead of advertising targets without the sinking
asymmetry they teach. The separate `56-logical-on-pin-level` lesson carries the
portable cross-family comparison with eleven device benches.

Do not revive P18–P20 without new attribution evidence. Their fixed 76,800-byte
stop gate and rejected measurements remain in `HISTORY.md`. Keep full Technic
simulation, wholesale cycle-core replacement, broad language expansion, and
framework migration in their longer-term plans.

### Flasher delivery simplification (planned, unclaimed)

Replace the generated `flasher.js` copy with a proper build-time ESM dependency.
The current exact-SHA sync and provenance gates are safe, but they compensate for
the fact that `stc-compiler` exposes its reusable browser flasher only as
`docs/flash.js`, not through an installable package API. Do not replace that with
a runtime GitHub/CDN import: flashing must remain available offline and builds
must remain reproducible.

The preferred end state is a small dedicated flasher package rather than making
consumers install the compiler/service repository. Extract the DOM-independent
protocol and transport code, expose protocol-specific entry points so the GUI
bundles only what it uses, and pin the package by full Git SHA through the normal
package/lockfile authority. Migrate and test the upstream browser first, then
Lite. Only after both consumers use the package and preserve the existing flash
sequences may Lite delete `sync-flasher.mjs`, the two generated mirrors, the
path-scoped `stc-compiler-flasher` pin, and their copy-provenance checks. The
detailed phases and acceptance gates are in `ROADMAP.md` §3.6.

### Future machine breadth — Motorola 68000 SBC (planned, unclaimed)

The next retro CPU family, when Milestone 0 and the current vendor-convergence
sequence release capacity, should be a **plain MC68000 serial SBC**. The first
product boundary is deliberately smaller than an Amiga, Macintosh, or Mega
Drive: a 68000 CPU, ROM, RAM, a memory-mapped MC6850 console, and optionally the
existing latch/buffer parts for LEDs and switches. That is enough to teach the
architecture and exercise the machine/debugger contracts without pretending
that a famous computer's custom chipset has been emulated.

[bw-board #818](https://github.com/CrispStrobe/bw-board/pull/818) adds a
minimal Musashi 68000 machine at `66ca0fd8a217c2499059b3cc9de525199f8c5f01`.
It has 64 KiB of ROM at address zero, 1 MiB of RAM at `0x100000`, and
serial status and data registers at `0xf00000` and `0xf00002`. A ROM probe
using Brickwright's packaged Musashi Wasm verified reset vectors and UART
output across two resets. Brickwright's 68000 serial bench is available
from the machine picker and Manage machines. The bundled serial echo demo
and user-provided raw ROMs run in a worker. Controller supplies the UART
terminal, reset, and return to the existing Code draft. The live browser
gate checks both ROM sources, input, reset, invalid media and Stop.
MC6850 wiring and the generic debugger remain further milestones.

The outcome is accepted only when all of these are true:

- the 68000 core is independently vector-tested across every implemented opcode
  family, exception entry/return, interrupt level, privilege transition,
  big-endian byte/word/long access, and odd-address fault; mutations prove the
  gates can fail;
- a composable 24-bit-address machine preserves byte-lane selection for 8-bit
  peripherals and boots a reviewable ROM through the real reset vectors;
- the neutral debug target exposes D0–D7, A0–A7, PC, SR, USP/SSP, memory,
  breakpoints, run/step, capabilities, and checkpoint refusal/support without a
  68000 special case in the shared UI;
- the default scheduler remains instruction-level and wall-budgeted. Exact
  bus-cycle execution is a later opt-in machine mode, never a relabelled
  instruction step;
- the first assembly/ROM path is local and reproducible. A C compiler may later
  be a separately downloaded, content-pinned and cached WASM toolchain—like the
  SDCC delivery shape—so it adds nothing to initial payload and never silently
  falls back after a local failure.

Commercial-system targets are separate future projects with their own complete
producer/consumer boundaries: video, audio, DMA, storage, controllers and ROM
provenance. The CPU/SBC milestone must not claim any of them.

Four concrete upstreams now narrow that plan. The MIT-licensed
[`dirkwhoffmann/Moira`](https://github.com/dirkwhoffmann/Moira) core is the
preferred **runtime spike**, because it already separates the CPU from its host,
supports WebAssembly, exposes precise 68000 memory-access timing, address errors
and disassembly, and does not require importing an Amiga machine. It is not yet
the selected production core: GitHub CI must first build only the core as a
full-SHA/content-hash-pinned downloadable WASM, measure compressed bytes, cold
load, memory, throughput and callback overhead, and prove the neutral target and
checkpoint ABI. The large tester/application tree is outside that licence and
delivery decision.

[`SingleStepTests/680x0`](https://github.com/SingleStepTests/680x0), the split
successor to the archived ProcessorTests monorepo, is the preferred independent
instruction-state and bus-activity oracle. It currently has no repository
licence file, however, so its absence is a hard provenance stop: do not vendor,
cache, redistribute or silently download the vectors until an explicit licence
or maintainer permission covers that use. A pinned loader may be developed
against synthetic fixtures meanwhile. The BSD-3-Clause
[`74hc595/68k-nano`](https://github.com/74hc595/68k-nano) schematic, memory map,
ROM, serial programs and debugger are a strong real-machine reference after the
minimal MC6850 machine boots; first prove only reset and NS16C550 serial output,
then treat CompactFlash, RTC, FAT16 and its intentional decode aliases as named
follow-ons. [`AmiBlitz3`](https://github.com/AmiBlitz/AmiBlitz3) is not an SBC
compiler candidate: its IDE requires AmigaOS and a 68020, its output and runtime
are Amiga-oriented, and bundled components carry separate licences. Reconsider
it only inside a later, dependency-complete Amiga compatibility project.

## How this plan is executed

Work proceeds in the numbered order below. A milestone is complete only when its
acceptance criteria and proportional automated checks pass. Every milestone should
leave the app releasable; large features use an internal flag until their complete
path is usable. Existing user work and local settings must remain readable.

The primary success measure is time to a meaningful result, not feature count:

- A new user can run or interact with something useful in under three minutes.
- Switching representation never silently changes the meaning of a project.
- Simulation and connected hardware explain their current state and failures.
- A project can be saved, reopened, shared, and recovered with no missing pieces.

## Milestone 0 — What we already ship is correct

Status: **open — takes precedence over new breadth (added 2026-08-22)**

This milestone did not exist, and its absence is the plan's main structural fault. Milestones 1–10
all describe things to *add*. Nothing in the plan owns the question *is what we already ship
right*, so that work — which has consumed most of the last week — appears only as scattered
acceptance criteria and as entries in the execution log after the fact.

The evidence that it needs to be first, not folded into the others:

- **Five gates were found that could not fail** (sb3-creator/bw-circuit-ui/bw-board audit,
  `test/GATE-AUDIT-REPORT.md`): assertions reading removed properties, a path typo that made two
  tests report "skipped" forever, a glob that never matched the primary `circuit.json`, and
  `assert.ok(true)` on both branches of an if/else. Every one had been green for weeks.
- **Five gallery examples were green and inert** — `set variable X to Y` assigns a variable *named*
  "variable X" while reads say `X`. `bw check` passed on all of them. Syntax-valid, semantically
  dead.
- **A shipped extension is missing 8 opcodes the emitter emits**, affecting three shipped examples,
  and the gate that would catch it skips in CI by construction. See `ROADMAP.md` §5.1.
- **Lessons were teaching observations their example cannot produce.** The first two put to
  technical review both failed that way (the diode lesson asked for alternating traces from a
  static polarity bench; the capacitor lesson asked for discharge from a charge-only bench).
  The full Wave 1 pass that followed found the same fault in five of its twelve lessons —
  see the ledger below and `docs/LESSON-REVIEW-WAVE-1.md`. Sixty-seven lessons remain unreviewed.

The common shape: **breadth shipped ahead of verification, and the verification that existed could
not fail.** Adding more content on that base multiplies the debt rather than the value.

Scope:

- Every shipped example is proven to *run*, not merely to parse: executed in the real VM, and
  — where it targets a device — its blocks resolved against the extension that device loads.
- Every shipped lesson's checkpoints are proven achievable against the example it names.
- Every gate is mutation-proven: re-introduce the defect it guards, confirm red, restore. A gate
  that cannot be shown to fail is treated as absent.
- Cross-repo gates either run in CI or fail loudly where they cannot. A skip is not a pass.
- No new content wave starts while its predecessor's review debt is open (see the ledger below).

Acceptance criteria:

- The example corpus gate executes every shipped program and every shipped circuit variant, and a
  deliberately broken example makes it red.
  - **Programs: done 2026-08-23.** `test/example-vm-execution.test.mjs` runs all 257
    program-bearing examples in the real Scratch VM with lite's bundled extensions; 114 are
    circuit-only placeholders and are asserted to BE placeholders, 143 carry the execution burden,
    117 execute clean. Eight mutations proven red and restored, including this milestone's own
    `set variable X to Y` re-introduced into `05-counter`. Findings and the coverage the gate does
    NOT have: `docs/EXAMPLE-CORPUS-FINDINGS.md`.
  - **Circuit variants: still open.** `test/schematic-*.test.mjs` renders all 1,034 and checks
    mechanical legibility; nothing asserts a variant is electrically what the simulator solves
    (§6).
- Every declared field in the corpus is one something reads, and every declared classification
  agrees with the files it classifies. **Done 2026-08-23** — see "The corpus-defect sweep" below.
- Extension conformance runs in CI for every device family the gallery targets, with no
  environment in which it silently skips.
- The verification-debt ledger below has no open wave older than the newest shipped wave.
- Every entry in the dead-module exclusion list is either tracked as a roadmap item or removed
  (`ROADMAP.md` §4).

**How this milestone gets executed:** see `docs/VERIFICATION-AUTOMATION.md`.
The short version, measured rather than assumed: 244 of 275 examples already
carry machine-readable `assert` blocks, `test/assert-physics.test.mjs` already
parses them. Re-measured 2026-08-23 against bw-board caeac2b: **359 tests, 317
pass, 0 fail, 42 skipped** as "unknown kind" — the 115 figure predates several
rounds of parser extension, and the two failures it used to carry were the
stale-sibling-pin ones described above. Those 42 are claims already written down
and never verified, in 21 distinct kinds, and the remaining ones are the
expensive kinds: rendered display text (`text_line_0: OLED DEMO`), audio state
(`audio_context: running`), and terminal I/O transcripts. Extending
that parser, plus a declared-pins-equal-wired-pins invariant, verifies far more
of the corpus than reading it example by example — and the reading pass is
demonstrably unreliable where it matters, since the 6502 terminal's
repeated-key bug survived a careful read and a clean `bw check` and died the
moment the program was executed. Build detectors, batch-fix what they flag,
read only the residue.

### The corpus-defect sweep (2026-08-23)

All 274 enrolled examples and all 2,098 circuit files were swept for the four defect
classes the recent finds belong to, plus a fifth the sweep turned up. Every fix is
UPSTREAM in `sb3-creator`, on `fix/milestone0-corpus`; lite picks them up on the next
vendor-forward. Per-class counts, **including the zeros**, because a zero that is not
reported reads as a class nobody looked at:

| Class | Swept | Found | Gate | Mutation-proved |
| --- | --- | --- | --- | --- |
| A. A declared field nothing reads | 2,098 circuit files, 53 (kind, key) pairs | **9 keys over 5 part kinds, in 12 examples** | `test/circuit-params-are-read.test.mjs` (two tiers) | yes, both tiers |
| B. A pin mode contradicted by its verbs | 272 programs, 120 declaring PINs | **0 mode/verb contradictions** — but 2 programs whose named purpose the pin could not serve | the compiler already warns, and `gallery.test.mjs` fails on an undeclared warning | (existing gate) |
| C. A `kind:` contradicting the files present | 274 index entries | **1** | `test/example-kind-matches-content.test.mjs` | yes, both directions |
| D. An assignment that parses to something other than what reads it back | 272 programs | **2** (3 phantom variable names, 2 dangling reads) | `test/program-reads-what-it-writes.test.mjs` | yes, all three shapes |
| E. Arithmetic that means one thing in the VM and another on the device | 272 programs, 122 emitting device C | **5** | `test/vm-and-c-agree-on-arithmetic.test.mjs` | yes, both shapes |
| F. Index metadata contradicting the files on disk | 274 entries, all 26 fields they use | **44** (36 phantom thumbnails, 8 stale refusals) | `test/index-metadata-matches-disk.test.mjs` | yes, three shapes |
| G. An EXPECTED.md quantity that no longer matches the engine | 274 EXPECTED.md, 49 prose current claims, 7 frequency+period pairs | **4** (1 bench that could not do its lesson, 2 values in the wrong field, 1 self-contradiction) | `test/expected-quantities-hold.test.mjs` | yes, three shapes |
| H. An example whose gate coverage changed when its metadata did | 274 entries against 16 metadata-filtered gates | **1** (the shared 33-inductive-no-flyback mistake) | `test/example-gate-enrolment.test.mjs` | yes, four shapes incl. the exact mistake |

**The denominators, stated, because a sweep without one cannot be told apart from a sweep
that only looked where it expected to find something.** Class A covers 53 of the 53
(kind, key) param pairs the corpus declares — exhaustive over params — and its tier-1
extraction was widened after `genPower` was briefly mis-reported dead: the reader set had
only searched each sibling's `src/`, and that field is read from `scripts/`. Circuit JSONs
also carry **35 structural key paths** beyond `params` (wires, holeWires, seats, leadMaps);
every one was checked by hand against the widened reader set and all 35 are read. Class F
covers 7 of the index's 26 fields against the world and NAMES the other 19 with the gate
that holds each, so a 27th field fails until somebody decides which it is.

Class E was not in the brief. It was found while sweeping for the others and it is the
same shape: Brickwright `/` is real division and the C emitter's `/` truncates, so five
examples were **correct under VM execution and dead on hardware** — which is precisely
the gap the VM-execution gate cannot see, because in the VM they work.

What the sweep repaired, with the evidence:

- **Class A.** `ldr.minOhms/maxOhms` -> `rLight/rDark` (pc48, pc60, pc72, pc73, pc74):
  five benches simulated a 100R-1M LDR while their own documents did the arithmetic for
  the 1k-100k part they declared. This MOVED behaviour — pc60 and pc72 switch their lamp
  a quarter-turn earlier now, pc73 later. `ntc.minOhms/maxOhms` -> `rHot/rCold` (pc55) and
  `opamp.voutLow/voutHigh` -> `railLow/railHigh` (pc40, pc48, pc54) were right by accident:
  the declared values happen to equal the engine defaults, and all four benches solve
  identically before and after. `ntc.ohms` (76-multimeter), `74hc595.outputs`
  (08-led-chaser-595) and `matrix8x8.polarity` (blinkenrocket-pendant) were dropped.
- **Class B.** No program applies a verb its pin mode forbids — the 19 Arduino fade
  programs stayed fixed. But `02-dimmer` and `10-motor-speed` drove an OUTPUT pin with
  `set <pin> to <reading> bitand 1`, bit 0 of the ADC. For a static pot that bit is a
  CONSTANT, so the duty cycle could only ever be 0% or 100%: measured 0 at ADC
  0/102/256/512 and 100 at 513/767/1023, nothing between. Their intros promise "fully off
  to fully bright" and "speeds up and slows down smoothly". Rewritten as software PWM in
  24-pwm-fade's shape; both still retarget to all seven declared devices.
- **Class C.** `33-inductive-no-flyback` declared `kind:"circuit"` while shipping a program
  that parses to the same six blocks as `01-blink`, and was the only kind:"circuit" entry
  carrying `devices`, `benches`, `tier` and `authored`. It is now `kind:"program"` with the
  ten devices its retarget dry-run offers and the ten benches to match, like its arch-tier
  neighbours 32-source-vs-sink (10) and 46-port-overcurrent (9, one ledgered refusal).
  Newly in scope once the kind changed, and run: `retarget-gallery` (devices must equal the
  dry-run), `gen-device-benches` (batch/seat/index), and the flat-partition manifest.
- **Class D.** `20-shift-register-binary` wrote the bit operators in PREFIX form, so the
  parser read three VARIABLE NAMES ("bitand val 128", "bitand", "val 1 255") and the
  emitted C was `if ((bitand_val_128 > 0))`. The 595 latched 0x00 for every counter value
  and all eight LEDs stayed dark for the whole 64-second cycle; driven under gcc, as
  shipped it matched its own EXPECTED.md table for 1 of 10 probe values, fixed for 10 of
  10. `arduino-07-row-column-scanning` wrote `set x to ...`, which is Scratch's
  `motion_setx`: it moved the sprite while `print x` read a variable nothing wrote.
- **Class E.** `arduino-01-read-analog-voltage` and `arduino-sk-p03-love-o-meter` emitted
  `* (5 / 1023)` = `* 0`; `avr02-dimmer` emitted `(adc / 1023) * 100` = 0% duty below full
  scale; `arduino-02-tone-pitch-follower` computed `1380 / 600` as 2, not 2.3.
  `arduino-05-switch-case` was the worst — broken in BOTH targets: 0 in C, and in the VM a
  fraction (0.2988 at reading 102) matching none of its four `range = N` branches, so it
  printed nothing at all.

- **Class F.** 36 entries declared a `thumbnail`; not one file exists, none ever did, and
  nothing reads the field. `gallery.test.mjs` has asserted "every index entry points to
  files that exist" the whole time and walked past all 36, because it iterates
  `entry.files` and `thumbnail` sits beside it. 8 `refusals` named a device the catalog
  OFFERS — 46-port-overcurrent told the reader arduino-uno "has more digital outputs than
  its convention offers" while offering it and shipping it a bench, and 07-buzzer-siren
  refused its own authored chip, for which retarget is the identity. All eight were
  measured against `retargetPseudocode`; all eight dry-runs succeed.
- **Class G.** `23-voltage-regulator` could not regulate: its zener is declared
  `kind: "diode"` with `vf: 5.1`, and a forward diode does not clamp in reverse, so no
  current took the zener branch and both resistors carried the same 8.642 mA. Declared as
  a `zener` with `vz: 5.1` the bench measures 11.739 / 6.513 / 5.226 mA against the
  document's own hand-derived 11.82 / 6.60 / 5.22 — the prose was right about all three
  and the circuit was wrong. `39-zener-clamp` and `pc18-zener-clamp` put the breakdown
  voltage in `vf`, the forward-drop field, and were right only by the 5.1 V default;
  measured identical before and after. `arduino-01-blink` claimed "1 Hz (period = 2 s)",
  contradicting itself and its program, which waits 1 s twice for 0.5 Hz.
- **Class H.** The gate for our own shared mistake. `test/fixtures/example-enrolment.json`
  records which of 16 metadata-filtered gates enrol each of the 274 examples, recomputed
  every run and diffed. Flipping 33-inductive-no-flyback's kind now reports
  `+[retarget-amplification, retarget-gallery]` BEFORE retarget-gallery fails on it, which
  is the ordering that was missing.

Two documents were describing a program that no longer exists, found by the same sweeps:

- `blinkenrocket-pendant` says a "smiley face" scrolls under two buttons. The program was
  rewritten on 2026-08-16 to beat two HEART frames, with the buttons slowing the beat, and
  the documents were never updated. Both intros and EXPECTED.md now show the frames read
  back out of the program itself, in both languages.
- `blinkenrocket-pendant`'s polarity checkpoint told the learner to edit the matrix's part
  number from 788AS to 788BS. Nothing reads that field (class A); `colActiveHigh` and
  `rowActiveHigh` are the controls, and the text now names them.

Found and NOT fixed, because the fix is not in this repo:

- **`battery_aa` ignores `params.volts` and `params.rInternal`.** bw-board registers it as
  a fixed 1.5 V / 0.3 ohm Thevenin (`src/devices/named-parts.js`). `75-battery-tester`
  declares 1.45 V and measures **1.4778 V for every value from 1.45 down to 0.5**, so its
  EXPECTED.md instruction "edit the volts parameter to 1.3 -> GOOD, 1.1 -> WEAK, 0.9 ->
  DEAD" cannot be carried out: the verdict is permanently FULL. Recorded as the single
  ENGINE entry in that gate's KNOWN_INERT. Swapping the part to kind `battery`, which does
  read both, was measured to restore the lesson exactly (1.45 / 1.30 / 1.10 / 0.90 V read
  back) — but that changes the drawn part and the loading behaviour, so it is a design call
  for the owner, not a repair.
- **The `cNum` truncation is silent.** The C emitter puts every numeric literal through
  `Math.trunc` and lowers `/` to C's integer `/`, with no warning either way. Class E
  exists because of that silence. The corpus is now clean and gated, but the next program
  someone writes will hit it: the emitter should warn when it truncates a fractional
  literal, and when it emits a quotient that is then scaled.

What the sweep did NOT establish, said plainly:

- **`assert-physics` skips every `current` assertion** — "current readback not yet wired" —
  so no current claim in the corpus has ever been checked by it, which is how
  41-pot-as-dimmer shipped 2.3 mA against a bench delivering 0.188. Class G's gate now
  derives current from Ohm's law across the series resistor and checks the PROSE claims;
  wiring the assert-block kind itself is still open, though the corpus currently contains
  no `current` assertion for it to check.
- **24 of 49 prose current claims cannot be compared at all**: an MCU bench's current
  depends on firmware state and an oscillator's on the sampling instant, and one solve
  speaks for neither. Closing that needs the execution harness, not another reader.
- The tier-2 probe answers "does perturbing this key move a bench", and 22 (kind, key)
  pairs have no bench in the corpus that responds — an op-amp that never saturates says
  nothing about `railHigh`, and no bench spins the `dc_motor` or drives I2C at the
  `ssd1306`'s address. Each is listed with its reason in the gate's KNOWN_INERT. They are
  coverage holes in the CORPUS, not defects, and closing one means building a bench that
  exercises it.
- The blinkenrocket polarity claim ("every LED glows dimly") is still unverified. Proving
  it needs the ATtiny88 program running against the matrix model, which the circuit-only
  harness does not do.

**A stale sibling pin, which is why `main` was red.** `test/fixtures/siblings.json` pinned
bw-board at `50c3bf7`, and `40db90f` ("a loaded pot wiper routes to MNA") landed after it.
Without that commit `41-pot-as-dimmer`'s wiper reads the UNLOADED 2.5000 V and its node
violates KCL by 2.17 mA — the two failures the suite had on a clean `origin/main`
(6406 tests, 6312 pass, 2 fail, 92 skipped, Node 22, siblings at the pinned revisions).
The example's own EXPECTED.md already said the engine had been fixed "until 2026-08-23";
the document was updated and the pin was not. sb3-creator's pins are now the full 40-hex
`caeac2b…` / `b5761ad…`, at which the bench measures 2.0301 V at the wiper and 1.9887 V at
the anode — exactly the hand-derived numbers the document carries.

**Verdict.** sb3-creator CI on `fix/milestone0-corpus`, run
[32668122092](https://github.com/CrispStrobe/sb3-creator/actions/runs/32668122092), success
in 3m35s: **6469 tests, 6374 pass, 0 fail, 0 cancelled, 95 skipped**. Local, all 97 test
files run one at a time against the pinned siblings: **6469 tests, 6377 pass, 0 fail, 0
cancelled, 92 skipped**. Same test count, same zero failures; the three-skip difference is
the local box having tools CI does not (and vice versa).

Where CI and this box have differed, the difference has been the box every time, and it is
worth writing down because each one briefly looked like a finding: nine failures that were
`[Errno 28] No space left on device` out of `python3 -m py_compile` and passed 697/0 on
retry; a `gallery-e2e` timeout at 900 s with eight files sharing four cores at load average
18-26, which CI does not reproduce; and a four-minute file mistaken for a hang, bisected to
an innocent commit. A contended, full-disk box does not produce failures that mean anything
about the code, and it takes a second run to tell which kind you are looking at.

The one time CI reported something local did not, they had not disagreed: the enrolment
gate had been run BEFORE the edit that broke it and never re-run, so the local result was
stale rather than wrong. CI ran the tree as pushed. That is the value of CI actually
rendering a verdict again.

**Two of this lane's own conclusions were wrong, and are corrected here rather than
quietly dropped**, because both are instrument failures worth knowing about:

- *"Advancing the pin hangs gallery-e2e."* It does not. That file legitimately takes about
  four minutes against the newer engine (242 s measured by the integrating session), and it
  was judged a hang from 55–70 s probes on a box running at load average 25–30 with four
  cores. The bisect that "found" `fea58ed` was really finding the point where the file grew
  past whatever budget each probe happened to allow. sb3-creator's per-file
  `--test-timeout` is now 900 s for exactly this reason. A timeout is not a hang, and a
  contended box cannot tell you which one you have.
- *"33-inductive-no-flyback should be `kind:"full"`."* It should be `kind:"program"` with
  the ten benches its arch-tier neighbours carry, which is what landed. The reasoning that
  reached "full" was driven by a gate going red (retarget-gallery demanded ten devices where
  the entry declared one) and treated the red as a classification argument instead of as
  the finding it was — the `devices` list had been wrong all along and unchecked, because
  a kind:"circuit" entry is outside that gate.

  **The generalisable trap, from the same incident:** `scripts/gen-device-benches.mjs batch`
  skips any entry with `devices.length < 2` and reads that list from index.json — so the
  list that was wrong is the same list the generator consults, and it reports "generated 0"
  as a successful no-op. **Changing an example's `kind` changes which gates apply to it, and
  metadata that was merely unchecked becomes load-bearing.** Any kind flip must name the
  gates that newly apply and be run against them.

### The open defects the seven waves left behind

Compiled and worked 2026-08-24 — **`docs/WAVE-OPEN-DEFECTS.md`**, one table of
every defect the seven lesson reviews left open, sorted by lessons affected and
carrying the repo that owns each fix. It exists because the reviews repaired
lessons and recorded causes: 38 defective lessons were fixed in copy, and 34
distinct causes were written down in seven places and worked on in none.

**Ten are now closed.** Nine by repair and one — the `dc_motor` winding — by
re-measurement, which is a weaker claim and is labelled as one: it stopped
reproducing between the Wave 1 vendor and today, and this pass only found that
out. Together they cover 39 of the 89 lesson-slots the table counts, and D1 alone is 28 of
them. An eleventh, the shift register's stuck data line, was repaired upstream
at the EXAMPLE level while this pass ran, so no lesson is blocked by it; the
compiler defect underneath survives and is counted as open.

The largest of them was on nobody's list. **28 checkpoints across four waves
observe `circuit-ready`**, which fires once when the example loads, so every one
of them ticked itself before the learner measured anything — the progress bar
filled in on load and nothing it recorded had happened. Wave 1 saw it and filed
it as "a structural note that belongs to the whole catalog"; each later wave read
past it. It is twice the next-largest defect and it was never counted, because
every wave counted defects in ITS lessons. `guided-lessons.jsx` now separates
ARMING observables from completing ones: the bench being up is reported and the
manual button stays the only thing that completes the step.

Two shapes are worth carrying forward from the rest:

- **A one-line fix in the wrong number of places is not a fix.** The four
  faceplates that opened with dead controls needed `"mode": "play"` in the
  example (sb3-creator), `mode` in `ControllerPanel.toJSON`/`fromJSON`
  (bw-board, which dropped it), and `setMode` in `gui.jsx`'s `PROJECT_LOADED`
  restore (lite, which never called it). Fixing only the example would have been
  undone by the first save.
- **The solver was right and the readout was wrong, three times.** The ammeter
  reporting 43.0 mA on a collector carrying 5.83 mA, the flat 0 on a closed
  button, and the blank `char_lcd_i2c` were all extraction or dispatch faults
  sitting on top of a solve that had the right answer. That is the same shape as
  Wave 6's whole finding — a good engine behind instruments that report pictures
  rather than numbers — and it is where the remaining 24 mostly live.

#### The four still open, and what blocks each

Updated 2026-08-29: **thirteen rows closed in one campaign** — D18, D20, D21,
D23, D24 and D31 (the instrument family, bw-board + bw-circuit-ui), D26, D27,
D32 and D36 (sb3-creator), and D25, D28 and D29 (the debugger wave, across
emu8051-stc, bw-board and lite). Their rows are struck through below with what
actually happened, which in six cases is not what the row predicted.

**Updated 2026-08-31: two more closed, and the count in this heading changed
with them.** D2 (the hosted compiler, in two halves needing opposite answers)
and D38 (AVR `bw_now()` called and not defined) both closed that day, so the
heading above read "five" for four days while four rows were open. It now reads
four: **D12, D13, D22, D30** — and three of those four (D13, D22, D30) are
labelled rather than broken.

**Note on scope, added 2026-09-04.** This table is the WAVE 6 ledger and is
closed to new rows; defects found after it was compiled live in
`docs/WAVE-OPEN-DEFECTS.md`, which has since grown a second half with its own
identifiers (D-SMOKE1, D-EMU-BP1/2/3, D-CORPUS1, D-FIRSTLOAD1, D-METHOD1). Do
not read a short table here as a small number of open defects overall — read
both.

Two of the debugger three are worth reading as corrections rather than as
closures. **D29's row was false and said so about itself** — it carried the
note "the claim is second-hand… verify before acting", the verification was
done, and the export it called missing had been in the pinned binary all
along. **D25's row named the wrong engine.** Neither is a tick; both are rows
that sent someone at the wrong thing, and the replacement text says what was
actually there.

Ordered by lessons affected, as in the table. Every row here is a decision
someone has to make, not work someone has to find.

| # | Lessons | Owner | What blocks it |
| --- | --- | --- | --- |
| ~~D2 hosted compiler~~ | 12 | lite | **CLOSED 2026-08-31, IN TWO HALVES, and the halves needed opposite answers.** *First half — the 8051 family* (routing `61a86f994`+`6899019aa`+`d26d1415b`; upstream repair `00fefb4`+`47c5041`; vendor `5bf1cea15`; browser gate `491d2dcb6`): a four-stage browser toolchain, not a smaller hosted call — cc1 writes preprocessed C, SDCC c1mode emits ASM/ADB, sdas emits REL/LST/SYM, and sdld links IHX/CDB against a provenance-pinned small-model runtime. Five supported 8051 targets route locally by default; unsupported families retain an explicit hosted route, while a supported-target local failure is never hidden by a network fallback. The first production attempt exposed two deeper defects rather than being waved through: Emscripten's 64 KiB default stack corrupted SDCC's recursive AST walk, and source-line extraction dropped instruction-less `case 0` labels needed by every scheduler task. The accepted build takes an 8 MiB checked stack, 43/44 generated 8051 examples compile (the remaining program also fails native SDCC), and generated programs yield complete symbols. The production gate blocks every external compiler POST and drives example 05 through build, run and pause, checking scheduler position, linked `count`, an exact one-cycle step and a write watchpoint transition. *Second half — everything else* (this push): avr-gcc and arm-none-eabi-gcc are not going to run in a browser, so those lesson benches take **D7's answer** and SHIP their image, with provenance. See the section below. |
| ~~D4 fixed scope record~~ | 4 | bw-circuit-ui | **CLOSED 2026-08-25** (`29f6da6`). This row was right that it was additive and that nothing blocked it but the work; it was wrong about the owner and about `addScopeChannel`. Both numbers are DEFAULTS there, not hard-coded — every read inside the engine uses `ch.intervalNs`/`ch.depth` — so no timebase argument had to be added, only passed. Measured on 43-rc-timing: 100 kHz → 0.082 s reaching 0.987 V, 1 kHz → 8.192 s reaching 4.999 V, the charged tail the old record could never hold. The control is labelled by record LENGTH, not rate, because "does my event fit" is the question. All four lessons restored: signals-rc-response → v5, signals-complex-impedance → v3, signals-aliasing-fft → v3, machines-clocks → v3. |
| ~~D3 Bode sweep has no numbers~~ | 4 | bw-circuit-ui | **CLOSED 2026-08-25** (`2c66851`). This row was right that the data was already in `runBode`'s result and that what was missing was a UI decision. It went: keep the rows in panel state, label the frequency axis, a twelve-row table (thinned, always keeping the two points the axis names), and a CSV button carrying every point at FULL precision — display rounding would have made a residual analysis measure the formatter. dB labels went to one decimal because whole decibels rendered −3.010 and −3.5 as the same string. `signals-cutoff-phase` → v3 and `signals-model-measurement` → v4; the other two lessons D3 is counted against were never worded around it, so there was nothing in them to restore. |
| ~~D7 empty machine ROMs~~ | 3 | sb3-creator | **CLOSED 2026-08-25** (sb3-creator `0a20e24`, `c3f25c1`, `fb1ae3a`, `2cb91f0`, `93838a2`; lite vendors them) by a THIRD option this row did not list. It offered "an assembler, or a checked-in binary and a provenance note"; for images this small the better answer is to ship **the source AND its assembler** — `scripts/build-machine-roms.mjs` builds all three, and `--check` refuses a hand-edited `.bin`, so the binary is reproducible and reviewable rather than trusted. **The third bench was the wrong bench, and finding out was the work.** Both Z80 examples said "There is no DEVICE Z80 program axis in the transpiler yet" — false since the Z80 core landed. But that axis is narrow: `z80Hw()` knows only `OUT0-7`/`IN0-7`, a 74HC374 latch and a 74HC244 buffer at port 0. `z80-bench`'s only I/O is an MC6850 ACIA, so it correctly stays program-less (its comment now says so for the true reason); **`z80-pd-bench`** has the latch, the buffer and `led0..led7`, so it got the program. Measured: `eater6502-blink` walks one bit at 99,940 cycles/lamp (799.5 ms), `eater6502-vdp-hello` puts HELLO on the TMS9918 at row 11 col 13, `z80-pd-bench` walks at **736,147 cycles/lamp (99.847 ms)** — the hand-computed T-state arithmetic and the core agree exactly. The first Z80 program in the corpus also exposed that `cToPseudocode` never learned the Z80 (it read back as `DEVICE STC12C5A60S2`); that is fixed, and the gate that holds it asserts FAITHFULNESS, because the degraded read-back was itself a fixed point and the corpus convergence check stayed green through it. **What is NOT closed here is D37**: `machines-interrupts-performance` needs an interrupt source, and neither Z80 bench wires one — a ROM cannot supply that. |
| ~~D8 `pc52` is an RLC used as an RL~~ | 3 | sb3-creator | **CLOSED 2026-08-25** (`4512354`) by this row's first option — a split, `pc89-rl-step`. The second option was tried first and measured: changing `pc52`'s capacitor to 0.1 µF gives `signals-resonance` its peak (+3.871 dB at 5032.9 Hz) and destroys the RL window (ratio 0.193 at one time constant). The two defects on that bench want opposite capacitors, and the old RL sentinel would have stayed GREEN through the change, so the regression would have been silent. That conflict is now a pinned `OPEN DEFECT:` test. Only `signals-rl-response` moved; `electricity-inductor` and `signals-resonance` use `pc52` as an RLC correctly. |
| ~~D37 no bench can interrupt~~ | 1 | sb3-creator | **CLOSED 2026-08-25** (sb3-creator `8ea99e0`, lite this push), opened and closed the same day — it came out of D7, and measuring corrected it TWICE. The first draft said the CPUs' interrupt pins were unconnected: they are not, all seven CPU benches tie `/IRQ` and `/NMI` to VCC, held inactive, which is correct idle wiring. The second draft said a ROM could not fix it and the emitter needed a Z80 ISR axis: also wrong, because **`M6502Machine` polls every chip's `irqAsserted`**, so the simulator never needed the wire. What was missing was a PROGRAM. `eater6502-bench` — whose `program.bw` was the one-line stub `DEVICE EATER6502` — now ships one, and the lesson moved to it from `z80-bench`. Built to be CONTRASTED: the foreground counts on port A in a 9-cycle INC/JMP loop while the VIA's free-running T1 interrupts every 4097 cycles and its handler counts on port B. Measured on the machine extracted from its own circuit.json: **ISR period 4094/4097/4100, mean 4097; foreground 452.84 passes per interrupt against 455.22 uninterrupted.** The mean is the VIA's own (latch + 2); the SPREAD is the lesson's subject, because the 6502 finishes the instruction in hand before vectoring, so latency is a distribution; and the deficit is what the interrupt costs (entry 7 + INC 6 + LDA 4 + RTI 6 = 23 cycles, measured 21.4). Four mutations bite. |
| ~~D9 sweep cost~~ | 2 | bw-circuit-ui | **CLOSED upstream and already vendored; re-audited 2026-08-30.** `sweep-session.js` runs one point per macrotask when no worker factory is injected, reports an exact point denominator, and Stop cancels the computation between points. `SweepPanel` no longer wraps one synchronous sweep in a cosmetic timeout. The default Bode method now uses analytical AC; the deliberately slower scope-measured mode retains the chunked path. Upstream `134cad0`, present in Lite's vendored tree. |
| ~~D10 `pc50` corner~~ | 2 | sb3-creator | **CLOSED 2026-08-25** (`776a96e`), by the rescale this row predicted: 10 kΩ/100 µF → 10 kΩ/100 nF, corner 0.159 Hz → 159.155 Hz, a point a decade below from 629 s of simulated time to 0.63 s. The caution in this row was right and was paid rather than skipped — EXPECTED.md is rewritten with the measured table and the reason, `circuit-flat.json` carries the change too, and `signals-bode-sweep` and `signals-model-measurement` are restored to content version 3. The evidence that only the frequency axis moved: the two points Wave 6 measured at 1 Hz and 10 Hz read the same magnitudes to the millibel at 1 kHz and 10 kHz, and the gate asserts that equality rather than the new numbers alone. |
| ~~D11 one-shot RC step~~ | 2 | sb3-creator | **CLOSED 2026-08-25** (`ac83352`) — but with a DISCHARGE switch, not the charge switch this row proposed. A charge switch open at rest would make `43-rc-timing` read 0 V in its first DC operating point, and this is the bench that demonstrates the engine reading the supply there (D23, open, sentinel and lesson hint both). Hiding a defect from its own gate is not a fix. Every pinned number is unchanged to four decimals; the repeat drains to the 0.4545 V divider floor and the second rise obeys V(t)=Vf+(V0−Vf)e^(−t/RC), which is the form the lesson's python variant already asked for. `measurement-rc-cursors` → v3, `signals-rc-response` → v4. |
| D12 generated ASM listing boundary | 1 | lite + sb3-creator | **PARTIALLY CLOSED 2026-08-31:** the STC/8051 `languages-protocols` listing is linked locally from the bundled SDCC `.rst`, source-mapped, read-only, and production-gated with hosted compiler POSTs blocked. Editable ASM assembly and the 6502 `machines-source-asm` listing remain explicitly hosted, so one lesson remains rather than falsely striking the row. |
| D13 directional `resistance()` | 2 | bw-board | **Not a bug.** `testNodeB` is the reference and ground symbols are switched out on purpose (`mna.js:354`). What is open is whether the API should refuse an ambiguous probe order rather than answering; the lessons teach the rule instead. |
| ~~D18 LM358 halts short of its gain~~ | 1 | bw-board | **CLOSED 2026-08-29** (bw-board `999eb66`+`187694f`). This row was right that the fix needed the corpus pass and wrong about what the fix was: not a bigger threshold or more iterations, but halting on the INPUT error instead of the op-amp's own output step — a secant, converging in two rounds. The corpus pass was run and is the reassuring part: 232 benches, exactly ONE moves (`76-multimeter`'s LM358 stage), 2635 claims, 0 verdict changes. Measured after the lite vendor: gain **46.4545455545** at load 25/50/75/90/95 %, and the 100 % row unchanged at 3.4966 V / 35.6651 because ×46.45 of 98.04 mV asks for 4.5544 V and the part's top swing is `vcc − 1.5`. `measurement-range-error` → v3, EN and DE. |
| ~~D20 no op-amp output limit, D21 meter has no input impedance~~ | 1 each | bw-board, bw-circuit-ui | **BOTH CLOSED 2026-08-29** (bw-board `18555e7`+`5abf9ea`, bw-circuit-ui `3f1d194`), and they came in the same wave as D18's oracle pass, which is what this row said they needed. D20 went through bw-board's MNA gate properly: `spec-updates/opamp-output-limit.md` plus hand-computed oracles in the same commit, `rout` plus a 40 mA default `iShort`. Measured after the lite vendor: the follower holds 2.499975 V down to 62.5 Ω (39.9996 mA) and is a 40 mA source below it — 1.0000 / 0.4000 / 0.0400 V into 25 / 10 / 1 Ω. D21 was **two** defects: the probe drew no current, and (unrecorded) leaving its terminals in the nets while filtering it out of `parts` made the validator reject the whole netlist, so wiring the probe emptied the board and the meter read a fabricated 0 V. `model/meter-load.js` stamps a voltage-mode meter as a 10 MΩ resistor carrying its own id; oracle 50/21 V on a 1 M/1 M divider, measured 2.3809512 against 2.3809524. `signals-loading` → v3, both regimes restored. |
| D22 bit-exact potentiometer | 1 | bw-board | Still open, and the design this row asked for is now **filed and deliberately not implemented**: bw-board `3e58fd7`, `spec-updates/seeded-measurement-noise.md`, counter-based rather than time-based so a gate that quotes a reading stays exact. It waits for a consumer — shipping an unused noise model would be the producer-must-assert-consumer bug this fleet keeps finding. |
| ~~D23 first solve is a DC operating point~~ | 1 | bw-board / bw-circuit-ui | **CLOSED 2026-08-29** (bw-board `f87adcc`), and NOT the way this row proposed. "Advance before the first read" would have papered over it in one consumer; the walker now honours the capacitor's stored state in the first solve, including the unfiled decoupling-cap-pins-rail-to-0 case. Measured after the lite vendor: a freshly loaded `43-rc-timing` reads **0.0000 V** at `c1.a` and agrees with `getCapVoltage`, and 0.5/1/2/3 τ are unchanged to four decimals. `signals-rc-response` → v6. |
| ~~D24 no FFT~~ | 1 | bw-circuit-ui + bw-board | **CLOSED 2026-08-29**, and this row's two-piece diagnosis was exactly right — bw-circuit-ui `7696656` (`model/fft.js` + the panel's spectrum view) and bw-board `9441e4f`+`2169d9b` (`addScopeChannel({capture: 'sample'})`, whose sample instants are SOLVE points: 1.2e-11 V of barrier error against 618 mV holding and 128 mV interpolating). The envelope stays the default *because* this row was right that it is the correct structure for drawing, so the spectrum is a second tap and a transform over an envelope is refused by name. Measured after the lite vendor on `49-function-generator-sine` at the tap's default 10 kHz × 8192: Nyquist 5000 Hz, bins 1.220703125 Hz, the 1 kHz sine on bin 819 interpolating to 999.9466 Hz at 2.499976 V peak, THD 0.0000 % over four harmonics. `signals-aliasing-fft` → v4. |
| ~~D25 no cycle-level step~~ | 1 | emu8051-stc, then bw-board + lite | **CLOSED 2026-08-29** (emu8051-stc `ecabd29`+`cf3c7c0`, bw-board `70c75d6`, lite this push). This row was right that a cycle step is new capability and not just a button, and **wrong about which engine**. It named the 6502; `W65C02.step()` fetches an opcode and runs `_exec` to completion, returning the instruction's cycle count, and `Z80Machine.step()`, avr8js and rp2040js are all that shape. None of the four has sub-instruction state, so a cycle button there could only relabel the instruction step — the D5 lie, shipped deliberately. emu8051 is the exception and the only one: its `tick()` advances a single oscillator clock and returns false while the instruction in flight finishes. `STEP_CYCLE` was appended to the C enum (never renumbered — the ints are a wire protocol) and completes in `dbg_tick` ABOVE the instruction-boundary return, which is the whole feature. Measured on `MOV DPTR,#1234h ; NOP ; NOP`: **3 cycle steps against 2 instruction steps** to reach PC 4, because this core executes on the first clock of an instruction and idles out the rest — so the second cycle step advances a clock in which nothing architectural changes, and that idle clock is exactly what an instruction step cannot stop on. The contrast is the gate; the first draft of the test asserted a standing-still PC and stayed green under mutation because the program ended in `SJMP $`. The other four refuse `cycle` by name with the architectural reason and point at `regs().cycles`. `machines-buses` keeps its sentinel, re-worded from OPEN DEFECT to ADJUDICATED: the 6502 must go on refusing, and the refusal must go on explaining. |
| ~~D26 prefix/infix bitop holes~~ | 1 | sb3-creator | **ISOLATED AND MOSTLY CLOSED 2026-08-29** (sb3-creator `32b1e1a`), and the answer was neither of this row's two readings. The referee's OWN truth test was inverted — `num("true")` is 0 — and the referee is the instrument every measurement in this row was taken through, so both "the comparison" and "complementary holes" were descriptions of its shadow. Underneath it, four backends answered `IF <bare value>` four different ways. One `boolishTruthTest` now serves all four, and the prefix spelling is REFUSED by name (a reference to a variable nothing writes) rather than read as zero: *"`bitand val 128` reads as a VARIABLE NAME… the bit operators are infix in this dialect"*. 0 false positives over 280 programs. Re-measured after the lite vendor: three prefix forms refused with the warning, three infix forms firing INCLUDING the bare one that was the second hole, and `not` correct in both directions in condition position. **Still open, different shape, upstream:** `not <cond>` in VALUE position is a phantom variable and `cToPseudocode` EMITS that shape — a dialect decision, pinned as an OPEN DEFECT test in sb3-creator. |
| ~~D27 `ttl-clock-module`'s dead step button~~ | 1 | sb3-creator | **CLOSED 2026-08-29** (sb3-creator `56bd1ce`) by exactly what this row scoped: a wire plus a flip-flop. `ff1` is a D flip-flop with D tied to its own Q̄ — a divide-by-two — clocked from the button and driving a second LED through `r4`. Measured after the lite vendor: Q at rest 0.0000 V, then 4.4643 / 0.0000 / 4.4643 / 0.0000 across four presses, and unchanged on RELEASE, which is what distinguishes stored state from a light following a switch. The 555 half is asserted untouched. `machines-clocks` → v4, both halves restored; `EXPECTED.md`'s claim is now the measured one. |
| ~~D28 no call stack~~ | 1 | lite | **CLOSED 2026-08-29** (lite this push), and the row's own aside turned out to be the design. It said the revised exercise — reconstruct the stack from where Step Out lands — is arguably better; that is now what the pane TEACHES. On the C target there is no call stack to display, because the program is not a stack machine: `generateC` lowers each WHEN block to a state machine over a millisecond tick, so "inside the pulse procedure" is a value in a `<task>_state` variable, and the 8051 stack underneath holds SDCC's return addresses mixed with saved registers and spilled locals with no frame pointer to separate them. So `deriveFrames` returns `callStack: null` — not `[]`, which would read as "no frames right now" and claim frames exist — with the reason in words above the data, and shows the position that DOES exist: each task's state, its deadline, the symbol table ADDRESS that state lives at (which no target exposes; only `runner.symbols()` has it) and the block it belongs to. For 6502 and Z80 a real return-address stack is walked, still labelled CANDIDATES because nothing on those machines marks a return address apart from a pushed register. Writing that walk found a bug of exactly the kind the pane exists to prevent: masking the 6502's `S + 1` to eight bits turned the reset value 0xFF into base 0x0100 and reported the whole stack page as sixteen call frames. The empty-stack test caught it. The program's variables are reported as `variables`, never as `locals` — calling a global a local is the same lie in a smaller place. `debug-call-stack` → v3, EN and DE. |
| ~~D29 watchpoints gated off~~ | 1 | emu8051-stc + bw-board + lite | **CLOSED 2026-08-29** (emu8051-stc `3c31e48`+`cf3c7c0`, bw-board `70c75d6`, lite this push), and **the caution in this row was right: the claim was false.** It was verified before acting, as instructed. Lite's pinned binary exported `_emu_dbg_set_bp_write` all along — the claim came from a comment inside `emu8051-debug.js` that said the opposite, and this row, a test comment and the `debug-watches` hint were all written around a sentence nobody had instantiated. It was never a pin bump. **Two real defects sat underneath.** (1) The halt could not say what it caught: `struct dbg_halt_reason` carried cause, pc, bp_id and t_ns, reached JS only as a pointer whose layout must not be assumed, and `bp_id` was therefore recovered by matching the halted PC — which works for code and yield breakpoints, both set AT an address, and cannot work for a watchpoint, whose subject is an address rather than a PC. Nine scalar exports now carry the reason across, the breakpoint is NAMED, and a write watchpoint reports `cause: 'watchpoint'` with space, address, value and **prev**, because a transition is the evidence and a new value with no before is half a measurement. (2) Lite never wired the consumer: `DebugStatus` renders its watchpoint field only when handed `onAddWatchpoint`, `CircuitDesigner` passes `debugState.addWatchpoint`, and `circuit-tab.jsx` never set it — producer-must-assert-consumer, from the consumer's side. Two further bugs were found by testing the path: `dbg_reset` did not re-seed the watch shadows, so an SFR watchpoint surviving a Restart fired on the reset's own rewrite of P0..P3 (a stop with a real address on it that no instruction caused), and `emu_dbg_set_bp_write` accepted any `space`, arming a watchpoint that could never fire. The honest limit is documented in three places rather than left to be discovered: this is a CHANGE detector sampled at instruction boundaries, so a store of the value already there is invisible. `debug-watches` → v3, EN and DE. |
| ~~D38 AVR `bw_now()` is called and not defined~~ | 1 | sb3-creator + lite | **CLOSED 2026-08-31** (sb3-creator `9e7f2f0` repair + `5d6d83c` native census; Lite `4d4c66f9b` image + `068c5bafc` production proof). The repair is at the producer: every non-6502 cooperative scheduler explicitly requests the clock helper before helper emission. Removing that one promotion makes both AVR generator contracts red and makes all five original reproducers fail native linking by name. The sequential real avr-gcc census maps the tracked corpus to five MCUs and links **80/80** in firmware/debug mode. Lite pins the complete upstream SHA, ships the fourteenth image with avr-gcc provenance, keeps an empty refusal ratchet, and restores `debug-timing-bugs` v3. The watched production build drove that exact bench with every cross-origin request blocked: prebuilt provenance visible, `bw_task0 state 1` visible at SRAM `0x100`, program time **333.334→483.335 ms** across run/pause, then a same-pin source edit missed the image, attempted exactly one blocked hosted POST, and showed the honest edited-program boundary. **20/20, zero page errors.** |
| D30 `microbitplus` no-ops | 1 | lite | **Deliberate and documented.** The blocks lower to MicroPython for the simulator; the VM methods are intentional no-ops. What is open is only the missing `showStatusButton`, and declaring one for an extension with no transport would be a lie. |
| ~~D31 one global V/div~~ | 1 | bw-circuit-ui | **CLOSED 2026-08-29** (bw-circuit-ui `7696656`, `model/scope-scale.js`): per-channel V/div and centre, each channel carrying its own scale. Small, additive and unblocked, exactly as this row said. |
| ~~D32 no filter to time~~ | 1 | sb3-creator | **CLOSED 2026-08-29** (sb3-creator `1d2606b`). This row's caution was right and was paid: the lesson moved with the bench, to v3. The filter is four VARIABLES, not a list — list ops lower to `0 /* item */` on the device, so a list filter would have been a no-op on real silicon and a worse lesson than none. Measured after the lite vendor: settling = window × loop period = 4 × 20 ms = **80 ms**, group delay = (N−1)/2 = 1.5 samples = **30 ms**, staircase **24 / 49 / 74 / 100 %** one quarter per pass. One caveat found by measuring: the staircase reads 24/50/75/100 unless the calibration sweep reaches BOTH rails (511/1022 is exactly 50 %; 511/1023 truncates to 49), so the gate now clips a larger sine instead of scaling a smaller one. |

Three of those — D13, D22, D30 — are labelled because they are not what they
look like: one is a documented design decision, one has its design filed and is
waiting for a consumer, and one is deliberate. Recording them as "open defects"
without that label would send someone to fix something that is not broken.
(D26 used to be the second of these three, for the honest reason that it had
never been isolated to a component. It has been now — see its struck-through
row — and the isolation is why it moved off this list rather than a repair
being found for what the row described.)

What is still open is in that table with what blocks it. D2 was the largest row
and is now closed on both halves: no lesson bench in the corpus needs the
network to start. The rows still open account for 4 lesson-slots, and no single
one affects more than two lessons.

### D2's second half: prebuilt lesson images (2026-08-31)

**What the row's own numbers got wrong, first.** It said "all ten Wave 5 lessons
declare `environment: "simulation"`" in a position that reads as though that
field picks out the affected set. Measured at tip, **68 of 70 lessons declare
it** — the two that do not are `optional-hardware`. A field almost every lesson
sets cannot select anything. The set that actually could not start offline is
the one whose bench needs a compiler: **41 lessons name an example with an MCU
program, 25 of those on a non-8051 part**, and those 25 sit on 22 distinct
examples. Wave 5's own ten split **five 8051 / four AVR / one RP2040**, which is
the shape the row should have carried.

**What was shipped.** Of the 22 non-8051 examples, four are eater6502 machine
benches that already ship ROMs (D7), four are micro:bit/SPIKE benches whose
runtimes are bundled simulators with no `/compile` route at all, and **14 need a
hosted compiler**. All fourteen now ship their compiled image under
`overlay/scratch-gui/static/lesson-images/` — 160,640 bytes of payload plus an 8,915-byte
manifest, the largest single file 23.4 KB, one per (example, target, format)
and a manifest carrying the
program's SHA-256, the compiler version from `/health`, the build date and the
lessons each image serves. D38's formerly refused fourteenth image is linked,
executed under the real AVR adapter, and production-proven offline.

**Why a first-class lookup and not a pre-seeded localStorage LRU**, since the
compile cache was the other candidate. The LRU holds six entries, evicts on
quota and swallows the quota error — correct for a cache, wrong for an asset
whose entire promise is that it is still there; it is empty on a first visit, so
seeding it needs startup code that writes every image anyway; its keys embed the
full C, so seeding pays for the source twice; and a cache entry carries no
provenance, so the panel could not say why it skipped the network. The LRU keeps
doing its own job (a user's own repeat compiles). This is a separate, read-only
lookup, asked BEFORE the LRU and before any network, and skipped entirely for
the five 8051 targets — shipping an image for a build the app can do itself
would be a second source of truth, and the stale one would win.

**`generateC({debug: true})` is not byte-stable, which the mechanism had to
survive.** Every parse mints fresh random block ids and writes them into the
`@bw yield` markers: three differing lines on `73-voltmeter`, seven on
`nano03-two-tasks`, line count identical, nothing else moving. Those ids sit in
a C comment, and the compiler proves it — the same program parsed twice and
compiled twice returned **byte-identical images** both times (2472 and 1992
bytes), while only the echoed `block` field in the symbol table differed. So the
key is the C with that one token blanked, compared character for character after
a `(target, format, length)` index — no `crypto.subtle`, which does not exist
outside a secure context. The echoed ids are DELETED from the shipped symbol
tables: both debug targets index `${task}/${state}` and never read them, and an
id belonging to a parse nobody will repeat is worse absent-than-wrong.

**The honest residue.** A program the learner has EDITED on an AVR or ARM bench
is a program nobody has compiled. It changes real code, misses the lookup, and
falls through to the hosted service — which refuses honestly with no network.
No prebuilt image ever stands in for it, and the browser gate proves that half
too: after one changed number the run goes to `error`, the blocked POST is
recorded, and the prebuilt sentence disappears rather than staying on screen
describing firmware that is no longer running. (Measured while writing that
gate, because reading the code had suggested otherwise: an edit that keeps the
same PIN SIGNATURE also rebuilds. `stop()` leaves `session` in place and the
panel only tears the runner down on a pin change, which looked like it would
resume the old image; it does not.)

**And the refusal says something.** It used to be the browser's own "Failed to
fetch" — six words naming neither what was attempted nor why the same bench had
started without a connection a minute earlier. It now says what was tried, that
avr-gcc and arm-none-eabi-gcc cannot run in a browser so they are not in the
page, that lesson benches on this family DO ship their program prebuilt, that an
edited program is not one of them because nobody has compiled it, and the three
things that would work. Branched on the family: an 8051 target only reaches that
line when its in-page router is not answering, and telling that user to switch
to an 8051 device would be nonsense.

**A defect the evidence found.** `runner.variables()` read a fixed two bytes for
every symbol, so anything narrower had its neighbour spliced into the high byte
and was reported as fact. It surfaced not from a failing test but from LOOKING
at the browser proof's screenshot: `bw_calm`, a one-byte flag, rendered as 2561
in one run and −11775 in the next. Measured on the shipped image, the byte holds
0 and the two-byte read gives 59136. Fixed here (D39), with 2 kept as the
fallback so an 8051 table that omits `size` is unchanged, and the signed reading
applied only at the emitter's own 16-bit width — nothing in the symbol table
declares a sign, and reading a one-byte counter as signed would turn 255 into −1
on exactly the variables the fix exists to stop guessing about. The argument for
a gate that leaves a picture behind is this row.

**Evidence.** `test/shipped-lesson-images.test.mjs` — 17 assertions,
mutation-proven on both families (add a script to `nano03-two-tasks` and three
go red, to `pico02-pot-print` and two do). It re-derives every manifest claim
from the corpus, and it ATTACHES each image to a real bw-board with `fetch` cut
to the shipped directory and RUNS it: the AVR blinks its LED across 428k
instructions, the Pico prints its ADC count. The browser half is
`scripts/verify-offline-lesson-image.mjs`, which loads `debug-task-scheduling`'s
own bench in Chromium with **every** cross-origin request aborted.

**Added 2026-08-25 by the post-repair re-check** (`docs/POST-REPAIR-RECHECK.md`):

| defect | lessons | owner | what blocks it |
| --- | --- | --- | --- |
| ~~D35 quasi pins armed at zero~~ | 0 | sb3-creator | **CLOSED** (`553a639`). The Pocket Calculator repair fixed the board-class half of a two-family defect; the arming loop it added passed `false` as the pull's rail, and a quasi pin idles HIGH. 43 → 22 → 1 of 67 wired controls dead. |
| ~~D36 `arduino-02-digital-input-pullup` declares the wrong polarity~~ | 0 | sb3-creator | **CLOSED 2026-08-29** (sb3-creator `934f594`), with the which-side-was-wrong verdict this row asked for: the DECLARATION was wrong, and `cToPseudocode` already agreed (*"INPUT_PULLUP is a button wired to ground: pressed reads 0. That is ACTIVE LOW"*). `PIN btn = D2 INPUT ACTIVE LOW`, and the program's own read inverted to `(1 - read btn)` so the sketch still prints the RAW pin, which is the inverted logic the example is about. **`EXPECTED_DEAD` is now EMPTY**: 67 wired controls dead → 43 → 22 → 1 → 0. It also took the counterfactual low-rail number from 22 to 21, because `input-pullup` carries its own rail in `pin-model.js` and ignores the argument — which corrected the claim that the 22 were "the 8051 side specifically". They were 21 plus this one. |

That pass also leaves one gap named rather than closed: **`declared-pins-wired`
asks whether a declared pad is WIRED, and nothing asks whether it is wired with
the polarity its declaration claims.** The new gate deliberately asks the weaker
question (does the pin CHANGE when its control is operated), because a
polarity gate written around one convention condemns the other — `26-debounce`
inverts in the program, `05-counter` lets the driver do it, and both are
correct. D36 is the single case where the two questions give different answers,
which is exactly why it is worth a row instead of a ratchet entry alone.

### Verification-debt ledger

Waves 1–7 are all recorded in the execution log as engineering/content drafts **complete**;
the technical reviews of waves 1–6 are closed and wave 7 is open. Stated plainly, so it
cannot read as finished work.

Milestone 0 gates the other ten milestones, so this table is the gate's readout. It records
what was MEASURED, against which revision, and what is still open — not what was drafted.

**Lessons.** Every closed review names the lite sha it was measured against; a review is only
as current as that sha, and several findings expired within hours of being written.

| Wave | Lessons | Draft | Technical review | Measured against | Translation | Field test |
| --- | --- | --- | --- | --- | --- | --- |
| 1 Electricity you can see | 12 | done | **full, 2026-08-23**; open defects closed 2026-08-24 — 5 of 12 defective; 5 fixed, **0 open** (the ammeter fixed at the source, the motor expired on re-measurement) | `3c6948f5d`, re-measured `7ce24a619`, re-derived `1311898d5` | open | open |
| 2 Measure rather than guess | 10 | done | **full, 2026-08-23**; 1 closed 2026-08-24, 1 more 2026-08-25 — 5 of 10 defective; 6 revised (two now at v3, four at v2), **2 open** engine defects, 2 fixed upstream | `3e87340f5`, re-measured `7ce24a619`, re-derived `1311898d5` | open | open |
| 3 One idea, several languages | 12 | done | **full, 2026-08-23** — 1 of 12 defective; 1 revised to v2 | `a3f30be6b` | open | open |
| 4 Interactive systems | 8 | done | **full, 2026-08-23**; 4 of 5 closed 2026-08-24 — 7 of 8 defective; 10 revised (three to v3), **1 open** app defect (the micro:bit no-ops, deliberate) | `2e294ceaf`, re-measured `d7325a272` then `7ce24a619`, re-derived `1311898d5` | open | open |
| 5 Debug with evidence | 10 | done | **full, 2026-08-23; debugger defects closed 2026-08-31** — 3 of 10 defective; 3 revised to v2, **0 open** | `a3f30be6b`, offline compiler proof `491d2dcb6` | open | open |
| 6 Signals and systems | 10 | done | **full, 2026-08-23**; 1 closed 2026-08-24, 5 more 2026-08-25 — 9 of 10 defective; 10 revised (one at v5, two at v4, four at v3, three at v2 — counted from the file), **5 open** instrument/engine defects | `1d10902cb`, re-derived `1311898d5` | open | open |
| 7 Computers from wires upward | 10 | done | **full, 2026-08-23**; re-measured 2026-08-24, 1 closed 2026-08-25 — 8 of 10 defective; 9 revised (three now at v3, five at v2), **6 open**, of which the shift register's is now compiler-only (its example was repaired upstream) | `1d10902cb`, re-measured `91a95ba42`, re-derived `1311898d5` | open | open |

**"Re-derived" is a weaker claim than "measured against", and the difference matters.**
A review measured against a sha means a human worked every checkpoint on that tree.
Re-derived means the numbers that tree's review PINNED were re-run on a later one and
still hold — it inherits the review's judgement and only refreshes its arithmetic. The
2026-08-25 entries are of the second kind: the whole lite suite at `b8afbc5e3` (`eed6fcc73`
plus a LANES row, so no test input differs) came back
993 pass / 0 fail / 1 skip, so every pinned wave quantity survived three bw-board vendors
(`b5c02b1` source-and-transistor honesty, `a301937` buzzer KCL, `88e96681`) that all landed
AFTER the shas those waves were measured against. Nothing in a wave doc was re-judged by
that run, and it is not evidence about any quantity a wave did not pin.

**Examples.** Milestone 0's scope covers the corpus as well as the lessons, and the ledger
never tracked it. Measured against sb3-creator `fix/milestone0-corpus`, with siblings pinned
at bw-board `dcaf05fb` and bw-circuit-ui `0a3ec00e`:

| Surface | Population | Swept for | State |
| --- | --- | --- | --- |
| Example programs | 272 `program.bw` | classes B, D, E, and the kind/content contract | **done** — 8 defects fixed, all gated |
| Circuit params | 2,098 circuit files, 53 (kind, key) pairs | class A, both tiers | **done** — 9 keys fixed; 22 pairs no bench exercises, each listed with its reason |
| Circuit structure | 35 structural key paths | class A by hand against the widened reader set | **done** — all 35 read; no gate, checked once |
| Index metadata | 274 entries, 26 fields | class F | **done** — 44 defects fixed; 7 fields gated, 19 named with the gate that holds each |
| EXPECTED.md prose | 274 files, 49 current claims, 7 freq/period pairs | class G | **partial** — 4 defects fixed; **24 of 49 current claims cannot be compared** (MCU and oscillating benches) |
| EXPECTED.md assert blocks | 359 assertions | assert-physics | **partial** — 317 pass, **42 skipped** as unknown kinds (display text, audio state, terminal transcripts) |
| Gate coverage per example | 274 examples × 16 metadata-filtered gates | class H | **done** — recorded in `test/fixtures/example-enrolment.json`, diffed every run |
| Circuit variants | 1,034 rendered | electrical faithfulness | **OPEN** — `schematic-*` checks mechanical legibility only; nothing asserts a variant is what the simulator solves |

**What the corpus sweep contributed to this table (2026-08-23).** The sweep above reviewed
the EXAMPLES, not the lessons, but four lesson waves name examples it changed, and one of
those changes is a defect in an open wave:

- **Wave 7 (`machines-gates-registers`) taught shift registers against a bench that could
  not shift.** Its example is `20-shift-register-binary`, which latched 0x00 into the 595
  for every counter value; every LED was dark for the whole 64-second count. The lesson's
  own checkpoint asks the learner to predict the data line on each clock edge and then
  compare it against the pin traces — a comparison that could only ever show a flat line.
  The example is fixed; the lesson still needs its full technical review, and this is the
  first confirmed defect found inside Wave 7 rather than scanned for.
- **Wave 3 (`languages-pins-peripherals`) asks for a "reported voltage"** from
  `arduino-01-read-analog-voltage`, which printed 0 on the device target for every input
  and the right answer in the VM. The example now reports MILLIVOLTS, because the device
  target has no floating point; the checkpoint's wording still holds but its unit changed,
  and Wave 3's review is recorded closed, so this is a re-check it did not get.
- **Wave 3 (`languages-protocols`) / Wave 2 (`measurement-2`) / Wave 6 (`signals-6`)** name
  `08-led-chaser-595`, `76-multimeter` and `pc54-opamp-follower`. Only inert declarations
  were removed from those three and all three were MEASURED to solve identically before and
  after, so no checkpoint of theirs is affected.

"Scanned" and "reviewed" are different claims and the table keeps them apart.
**Scanned** means all 79 lessons and all 180 checkpoints went through the Tier-3
detector (`docs/LESSON-ACHIEVABILITY-SWEEP.md`), which decides one question
mechanically: can this checkpoint's observation ever happen on the example it
names? **Reviewed** means a human worked through every checkpoint against a
solved bench, which is what Wave 1 got and what found the other four classes of
defect the detector cannot see.

**27 of 79 lessons have had no full technical review**, though all 79 are now machine-scanned for
the one defect class that detector understands. Treat this table as the plan's real critical path:
a lesson that teaches an observation its bench cannot produce is worse than a missing lesson,
because a learner blames themselves.

### Wave 2, and what the instrument wave turned up

Reviewed 2026-08-23 — `docs/LESSON-REVIEW-WAVE-2.md`. **10 lessons, 30 checkpoints, 5 defective,
6 revised to content version 2, 4 defects open and none of them in a lesson.** The Tier-3 detector
reported nothing on this wave, which is the expected result: none of the five is a demand for a
missing capability, so all five were found by measuring.

Two of the open defects are the same discovery from different angles — **the simulator cannot show
a reading to a learner** — and a third of that family was fixed upstream while the review ran:

- `73-voltmeter`'s OLED did not render at `3e87340f5`: the `devices` extension declared 37 opcodes
  and not one oled verb, and an undefined opcode is silent. **Resolved** by `802fc1050` (eleven
  OLED/TFT opcodes) plus `6f8d11c5c` (the `setDeviceControl` dispatcher). Re-measured by executing
  the dispatcher on the lesson's own bench — all three verbs accepted, device state changed — and
  the lesson copy is restored to its three-way comparison.
- `74-ammeter`'s LCD still does not render, for a reason far narrower than first reported. Of the
  four display models this corpus uses, `char_lcd_i2c` is the ONLY one with no `control()` handler
  — `char_lcd`, `hd44780` and `ssd1306` all have one — and `char_lcd_i2c` is exactly the kind that
  bench seats. All three verbs return false with the display unchanged.
- `76-multimeter`'s current amplifier delivers a gain of 31–39 against a documented ×46.45, and
  the realised figure depends on the input. bw-board's LM358 is a damped integrator that halts once
  its per-round output step drops below 1 mV, leaving up to 0.667 mV of input error unamplified — a
  third of a 2 mV shunt signal. The example's own EXPECTED.md is self-inconsistent as a result: it
  documents ×46.5 and records a display of `067` for a current measuring 99.96 mA.

A fourth, found while re-checking my own continuity verdict: `board.resistance(a, b)` is
**directional by design**. The solver makes `testNodeB` the reference and then switches ground
symbols out of that solve deliberately, so a dangling ground cannot fake a shunt path — so on
22-series-parallel the whole network reads 2191.6 Ω probed one way and 333 MΩ, an open circuit,
probed the other. It corrected a verdict I had already written down. My first draft called it a
simulator fault in learner-facing copy; that was wrong, and the hint now explains the reference
rule instead.

**One process finding, which cost three sessions an hour and belongs in the working rules.** The
`setDeviceControl` defect was true when reported and resolved by `6f8d11c5c` — not false. Two of us
re-measured on a tree that had moved, got a different answer, and reached for "my instrument was
broken" before checking whether the subject had changed. The instrument story was even plausible:
that same commit introduced a literal NUL byte into `board.js`, which makes GNU grep silently treat
it as binary and search nothing. But the timestamps had the answer all along. A measurement without
a sha attached is a rumour by the time it reaches a second person.

The fourth is a bench, not an engine: `43-rc-timing` has no controls at all, so the charging step
its cursor lesson measures happens once and cannot be repeated — power-off freezes the capacitor
rather than discharging it, and power-on resumes from where it stopped.

The two lessons that needed no engine change were straightforwardly wrong and are fixed:
`measurement-resistance` told the learner to apply 1/R = 1/R1 + 1/R2 to a pair of parallel
resistors that does not exist on its bench (every branch carries an LED; the whole network reads
2192 Ω rail to rail and the two branch tops are the same node), and `measurement-scope-timebase`
asked for cycle counts in 1/10/100 ms windows when the scope offers 4.096/20.48/81.92 ms.

### Wave 3, the healthiest wave, and the dependency it exposed

Reviewed 2026-08-23 — `docs/LESSON-REVIEW-WAVE-3.md`. **12 lessons, 24 checkpoints, 62 declared
language variants, 1 defective, 1 revised to v2.** Sixty-one of the sixty-two variants were
GENERATED from each lesson's own example through lite's own compiler (asserted byte-identical to
the overlay copy) — every program parses, produces blocks, and emits Python, JavaScript and C, with
nothing empty and nothing throwing. For a wave whose premise is "the same idea in several
languages", that is worth recording as a positive result.

The exception: `languages-protocols` is the only lesson declaring `asm`, and there is no ASM
emitter. The Code tab's ASM view is real but both its modes go over the network — the listing comes
from `POST stc-compiler.vercel.app/compile`, the source mode from `/assemble` — while the lesson
declares `environment: simulation`. Fixed as a disclosure: its asm variant now says so, EN and DE.

**Following that dependency upstream is what found Wave 5's defect 0**, which is larger than
anything else in either wave and is recorded there: the debugger takes the same route, for every
device family, so all ten Wave 5 lessons need a network connection before their first checkpoint —
and all ten also declare `simulation`. An in-bundle SDCC WASM exists behind a `localStorage`
opt-in, off by default and discoverable from no lesson. I found the small instance first and only
then looked upstream; the general lesson is to trace a dependency to its origin rather than stop at
the first component that answers the question.

### Wave 5, where the subject under test is the debugger

Reviewed 2026-08-23 — `docs/LESSON-REVIEW-WAVE-5.md`. **10 lessons, 20 checkpoints, 3 defective,
3 revised to v2, 3 defects open — all three in the debugger UI, none in a lesson or a bench.** All
ten benches exist and carry the parts their lessons need; the Tier-3 detector reported nothing.

This is the first wave whose observable is not a circuit, so the method changed with it: the
checkpoints ask what the DEBUGGER can show, and the gate checks the debug surface against what the
code produces and renders rather than against what the feature is called.

- **The task list displays one of the four fields its lesson asks for.** All three debug targets
  build `{ task: <name>, state, until? }`; `DebugStatus.jsx` renders `{task.name}`, which nothing
  emits, so the name column is undefined on every target. `until` — the wait deadline — is produced
  by every target and consumed by the runner's `stillWaiting()`, and never rendered. `task.label`
  is rendered and emitted by nobody.
- **There is no call stack.** `Step Out` is a real control; a frames-or-locals view exists nowhere
  in the debug UI. The lesson hedged in its prediction step ("if those frames exist") but its
  action step said "inspect frames and locals".
- **The watch surface is gated off on the target its lesson uses.** Write watchpoints are
  feature-detected on `_emu_dbg_set_bp_write`, which `emu8051-debug.js` documents the pinned lite
  build as lacking, and the panel shows the field only when the capability is advertised. The
  working surface is per-block hover values while paused.

`debug-conditional-breakpoints` deserves the opposite note: it is the best-matched lesson reviewed
so far. Its hint names `counter = 5` and `bw-debug/condition.js` parses exactly that grammar and
refuses arithmetic with a reason; its instruction to "deliberately test a misspelled variable"
lands exactly, because `countr = 5` parses and then evaluates false for ever.

### Wave 4, where the subject under test is the interactive surface

Reviewed 2026-08-23 — `docs/LESSON-REVIEW-WAVE-4.md`. **8 lessons, 16 checkpoints, 7 defective,
7 revised (one to content version 3, six to 2), 5 defects open and 1 fixed upstream mid-review —
none of them in a lesson.** The
Tier-3 detector reported 0 blocking and 0 to review on all eight, which is the right answer to the
question it asks and no answer at all to this wave's, so all seven were found by measuring.

Wave 4's checkpoints ask whether a learner can operate a control and see a display, so the gate
(`test/lesson-panel-claims-wave4.test.mjs`) drives the real `ControllerPanel` restored from each
example's own `controller.json` the way `pseudocode-importer.jsx` restores it, wired to the real
scratch-vm by the real `bindPanelToVariables`. The faceplate loop itself is sound and measured —
`mb05-faceplate-matrix` reproduces its EXPECTED.md to the digit, and `retro-console`'s D-pad,
buttons and trail all drive the program — which is what makes the seven defects specific rather
than a verdict on the surface as a whole.

Five things are open, in the order they cost a learner most:

- **No simulated micro:bit sensor can be varied from the app.** The bundled simulator models each
  one with its range, default and unit (`RangeSensor("temperature", -5, 50, 21, "°C")`,
  `RangeSensor("lightLevel", 0, 255, 127)`) and accepts `{kind:'set_value', id, value}`. The string
  `set_value` appears nowhere in lite: `MicrobitSimPane` posts only `flash`, `serial_input`, `stop`
  and `reset` and renders no sensor control. **Fix:** a slider row in that pane, which is lite-owned.
  It would make `interactive-sensor-capability` deliver the contract the simulator already declares.
- **`microbitplus` blocks are no-ops in the Scratch VM and it declares no `showStatusButton`.** The
  no-ops are deliberate and documented (the blocks lower to MicroPython for the simulator); the
  missing status button is why `interactive-extension-discovery` could not point at a connection
  indicator. **Fix:** either declare one, or keep the lesson's revised wording.
- **The widget inspector edits no functional config.** Its only `onConfig` calls are `color`,
  `fontSize`, `src` and `text` — the two decoration widgets. A button's `toggle`, a slider's
  `min`/`max`/`step`, a gauge's `min`/`max`/`label` and a matrix's `rows`/`cols` are reachable only
  by hand-editing `controller.json`. The toggle behaviour is implemented and correct, just
  unreachable, which is what broke `interactive-input-controls`. **Fix:** a per-type config section
  in `WidgetInspector` (`controller-panel-view.jsx`, lite-owned).
- **A widget cannot be re-bound from the app.** `bindToVariable`, `bindToPart` and `bindToPin` are
  called from nowhere in the GUI; the only binding call is `bindToProgram` inside `_addWidget`.
  `WidgetCard` even takes an unused `onBindPart` prop. So removing and re-adding a widget silently
  converts a variable binding into a program binding and only reloading the example restores it.
- **Four faceplate examples ship no `"mode": "play"`**, including `retro-console` and
  `lego-hub-face`, the benches for four Wave 4 lessons. The importer only calls `setMode` when the
  file says so and `ControllerPanel` defaults to `edit`, where every input control is disabled.
  **Blocked on:** one line per example, upstream in `sb3-creator`. Displays are unaffected.

**Closed mid-review, and worth keeping as evidence the ratchets work:** `arduino-03-calibration`
drove no LED — `set pwm led to outputValue` created a variable named `pwm led`, zero PWM writes
under every stimulus. It escaped `test/example-execution.test.mjs`'s `KNOWN_BROKEN` list because it
also drives a D13 status LED and "at least one pin event" was satisfied by that; **that gate hole
is the durable finding here**. The repair landed upstream as `d7325a272` while this review was
being written, taking `KNOWN_BROKEN` from thirteen to zero. Re-measured on that tree: 201 PWM
writes, 0/50/100 percent at the minimum, midpoint and maximum. The unit changed with the fix
(`percent` is 0..100 where the Arduino original is 0..255), so the lesson's predicted values moved
from 0/127/255 to 0/50/100.

Recorded while auditing the same eleven layouts, and outside every Wave 4 lesson:
`6502-terminal/controller.json` declares widget type `terminal`, which is not in
`ControllerPanel`'s `DEFAULTS`, so `addWidget` throws and the importer's bare `catch` leaves the
panel **empty** — it removes the old widgets before adding the new ones. Waves 6 and 7 should check
whether any of their lessons name it.

### Wave 6, where the instrument suite is the finding

Reviewed 2026-08-23 — `docs/LESSON-REVIEW-WAVE-6.md`. **10 lessons, 20 checkpoints, 9 defective,
10 revised (one to content version 3, nine to 2), 11 defects open — every one in an instrument or
an engine, none in a lesson.** The Tier-3 detector found one blocking (`signals-resonance` observes
`circuit-changed` on a bench with no pin declarations — the same app defect Wave 1 recorded for
`starter-circuit-path`); the other eight were found by measuring.

Nine of ten is the highest rate of any wave and it has one cause, not nine. The wave was written
against a signals toolkit that has three of its five pieces. It **has** a genuinely good AC sweep —
log-spaced, magnitude and phase, run on an offline copy of the board — and a scope with a trigger
and time cursors, both wired into the app, and the underlying solver is excellent (43-rc-timing
matches 5(1−e^(−t/τ)) to four decimals; the follower-versus-divider contrast is exact to four
figures). What is missing:

- **The Bode sweep reports no numbers.** `drawBode` writes four strings onto a 260×140 canvas: the
  two dB extremes rounded to whole decibels, and ±180°. No frequency axis, no per-point value, no
  table, no export. `signals-model-measurement` asks for "residuals with propagated uncertainty"
  and `signals-bode-sweep` for "dB/decade in three regions" from that.
- **There is no FFT anywhere in the circuit UI**, and the scope's ring buffer stores an interleaved
  (min, max) envelope rather than a sample series, so a transform bolted on later would still need
  a second tap. `signals-aliasing-fft` asks for "FFT with rectangular and tapered windows".
- **The scope timebase is fixed at 100 kHz × 8192 = 81.92 ms.** Both numbers are hard-coded in
  `addScopeChannel` and `ScopePanel` passes neither, so the record cannot hold `43-rc-timing`'s 1 s
  step or one cycle a decade below `50-rc-scope`'s cutoff (628 ms).
- **A Bode point costs 10/f seconds of simulated time** (`settleCycles` 6 + `measureCycles` 4), and
  the panel runs it synchronously. `pc50-two-stage-rc` corners at 0.159 Hz, so the decade below the
  corner its own lesson asks for is 629 s of simulation per point — measured 7.2 s wall for one
  point at 10 Hz, 57 s at 1 Hz, 84 s at 0.5 Hz. The panel's default range starts at 10 Hz, where
  that network is already at −71.5 dB.
- **The op-amp has no output limit and the meter has no input impedance.** Measured: the follower
  holds 2.5 V into 1 Ω (2.5 A) without drooping; `model/circuit.js` filters `p.kind !== 'meter'`
  out of the netlist before the solve. `signals-loading` asks the learner to find the regime where
  follower limits replace divider error, and to include probe loading.
- **The simulated potentiometer is bit-exact.** Twelve reads of a still knob give ADC count 380
  every time, standard deviation exactly 0. `signals-noise` asks for the standard deviation of raw
  and filtered series at three window sizes.
- **The first solve of a fresh board is a DC operating point**, in which a capacitor is an open
  circuit — so the meter reads 5.0000 V on `43-rc-timing`'s capacitor while the engine's own
  `getCapVoltage` says 0. One nanosecond of simulation fixes it. `signals-rc-response` asks for a
  reading at t = 0.

Two are bench-choice rather than instrument gaps, and both belong upstream in `sb3-creator`:
`pc50-two-stage-rc` would sweep in milliseconds if rescaled from 10 kΩ/100 µF to 10 kΩ/100 nF
(corner 159 Hz), and `pc52-inductor-filter` is used as an *RL* bench by `signals-rl-response` while
being an RLC — the L/R law holds beautifully for its first 300 µs (measured within 1.3 % of
50 mA × (1 − e^(−t/100 µs))) and then the 100 µF takes over, the current turns around at ~500 µs
and settles at 4.5455 mA against the RL asymptote of 50 mA.

Every lesson was revised to work within what exists, and each gap is pinned by an OPEN DEFECT test
that fails when it is closed.

### Wave 7, where the benches are whole computers

Reviewed 2026-08-23 — `docs/LESSON-REVIEW-WAVE-7.md`. **10 lessons, 20 checkpoints, 8 defective,
8 revised (one to content version 3, seven to 2), 8 defects open — five in an example, three in an
instrument, none in a lesson.** The Tier-3 detector found one blocking (`machines-contention`
observes `circuit-changed`, the third wave to meet that same dead observable after Wave 1's
`starter-circuit-path` and Wave 6's `signals-resonance`).

Much of this wave is in good shape and the good parts are load-bearing. The bus extract behind the
designer's **Build Machine** button produces exactly the map two lessons ask the learner to derive —
`MAP RAM $0000-$3FFF`, `MAP ROM $8000-$FFFF`, `CHIP via = W65C22 AT $6000`, plus notes for both
mirrors and for the 4096 open-bus addresses — and refuses the contention bench with
`bus contention at $2000: ram and via are both selected`. The machine benches also need **no
network**: `debug-runner.js` skips the image build for machine-class targets, so Wave 5's defect 0
does not reach them.

**A near-miss worth keeping.** Reading `DebugStatus.jsx` alone says the machine debugger shows a
halt flag, a step button and a millisecond counter, which would make three lessons impossible. They
are not: `ArchitectureFace.jsx` renders A/X/Y/SP/PC, the P flags, both buses, IR, the live
disassembly at PC and the cycle count, and `debug-drawer.jsx` renders paged memory and the stack.
Second time in this campaign that stopping at the first component would have produced a dramatic
wrong finding (Wave 1's flyback spike was the first).

Open, in the order they cost a learner most:

- **Three machine benches boot with an EMPTY ROM.** No example ships a ROM image (`28c256`
  parts carry `params: {}`), `sb3-creator` has no assembler, and the runner skips the build — so
  the runner says "extracted machine booted with an empty ROM — load a program (presets, file, or
  ASM tab)" and the CPU sits on `BRK` at `$0000`. The bundled presets (Tali Forth 2, MS BASIC,
  LCD Hello; Switch Mirror, BBC BASIC) fix it in one click, and no lesson mentioned them.
  **Where it belongs:** either the examples ship a ROM, or the machine lessons name a preset —
  they now name a preset.
- **`20-shift-register-binary` shifts a constant zero.** Measured over 3 s: clock 208 edges,
  latch 26, **data 0**. Isolated to the comparison, not to precedence: with `val = 128`,
  `bitand val 128 > 0` is false, `(bitand val 128) > 0` is also false, and `bitand val 128` alone
  is true. Whether the fault is the emitted comparison or the referee's evaluation was not
  isolated. **Blocked on:** deciding which, upstream in `sb3-creator`.
- **`ttl-clock-module`'s step button is wired to nothing.** Topology, not timing: the net carrying
  `btn1.b` carries only `r3.a`, and `r3` goes to ground; the 555's reset pin is strapped to the
  rail. `EXPECTED.md` still says "The manual step button injects a single pulse when pressed".
  The board also has no downstream state at all — no flip-flop, no counter — while its lesson asks
  the learner to "verify exactly one downstream transition". **Where it belongs:** upstream, and
  the fix is a wire plus a flip-flop, i.e. a real example revision rather than a typo.
- **No cycle-level step, and the scope is ten times too slow for a bus.** The 6502 target steps by
  instruction, step-over and step-out; the circuit-side button advances 50 ms (fifty thousand
  cycles at 1 MHz); the scope samples every 10 µs against a 1 µs bus cycle. `machines-buses` said
  "single-step the clock" and `machines-interrupts-performance` said "use pin edges for external
  timing".
- **The 8051 port mode changes the level a lesson quotes.** `06-active-low-high` measures
  P1.1 high = 4.93 V in push-pull and 2.12 V in the family's default quasi-bidirectional mode,
  where the active-high LED falls to 4 % brightness while the active-low one is unchanged. Now
  taught as the contrast rather than stated as one number.
- **`circuit-changed` still cannot fire on a bench with no pin declarations** — now pinned by three
  waves' gates.

### The Tier-3 detector, and what it changes about the estimate

Built and run 2026-08-23 — `docs/VERIFICATION-AUTOMATION.md` Tier 3, written up in
`docs/LESSON-ACHIEVABILITY-SWEEP.md`. **79 lessons, 180 checkpoints, 47 quoted quantities,
6 defects found, 3 fixed, 3 open.** It is mutation-proven against the two known version-1
defects — the actual lesson objects read out of git history, not synthetic ones — and asserted
not to flag either repair.

Three lessons were repaired from its findings and bumped to content version 2:
`signals-rc-response` asked for a discharge curve on a bench with no discharge path;
`machines-logic-levels` asked the learner to predict "press and release" on a bench with no
input of any kind, whose program declares two output pins; `interactive-extension-discovery`
hung a checkpoint on `starter-loaded`, which only fires for the three first-run journeys and
its example is not one of them.

Three remain open and share one cause: `bw-circuit-changed` is dispatched only when the derived
**pin declarations** move, so on an MCU-less bench no circuit edit can raise it — measured, and
ratcheted in `test/lesson-defect-detector.test.mjs`. It needs a `CircuitDesigner` change in
bw-circuit-ui. The learner is unaided rather than misled, so the lessons keep their intent.

**The estimate this changes, and the one it does not.** The detector understands exactly one
class: a checkpoint demanding a capability its bench does not have. Fed the version-1 forms of
the five defects Wave 1's reading pass found, **it flags none of them** — a wrong component name,
a false conservation equation, two nodes 0.2 mV apart, a condition to verify "while powered" on an
unpowered bench, an instrument reading 43.0 mA where its branch carries 5.8 mA. So the sweep
retires one class across all seven waves and leaves the rest of the debt exactly where it was.
Waves 2–7 still need reading; they now need it for fewer things.

Wave 1 is now reviewed in full — `docs/LESSON-REVIEW-WAVE-1.md`, every verdict backed by a
measurement taken from the engine the browser runs and re-derived on every test run by
`test/lesson-bench-claims.test.mjs` (mutation-proven: breaking a shipped circuit makes it red).
It found **five defective lessons out of twelve**, which is close to the rate the first two
predicted and is the reason waves 2–7 come before any new content:

- `electricity-polarity` asked the learner to identify two LED directions on a bench where both
  LEDs are forward-biased; the reversed part is a diode. Fixed, v2.
- `electricity-series-parallel` told the learner to write `Isource = Ibranch1 + Ibranch2`, which
  is false there by 3.158 mA at every node — all three branches share the supply rail. Fixed, v2.
- `electricity-inductor` asked to compare the signal before and after the inductor at a DC
  operating point where the two nodes are 0.2 mV apart, and never told the learner to make an
  edge. Fixed, v2.
- `electricity-motor-flyback` asked to verify the diode is reverse-biased "while powered" on a
  bench that opens with the switch off and every node at 0 V. Fixed, v2.
- `electricity-transistor-switch` switches correctly, but an ammeter on the transistor's
  collector reads 43.0 mA against 5.8 mA in its own series branch. Copy steered to the load
  resistor, v2; the engine defect is open.

Two defects could not be fixed from the lesson side and stay open, both pinned by tests that
fail when they are fixed: `branchCurrent()` reports a device model's internal quantity rather
than the solved branch current (and a flat zero for `switch`, `button`, `dc_motor`), and
`bw-circuit-changed` fires only on pin-declaration changes, so `starter-circuit-path`'s "change
one thing" checkpoint can never tick itself on an MCU-less bench. A third, found in passing:
`dc_motor` stamps its winding inductance in parallel with the winding resistance, so its DC
operating point depends on the solver's time step and its declared `windingR: 10` behaves as
4.5–5.0 Ω.

One finding is structural rather than per-lesson: ten of Wave 1's twelve lessons hang their
measuring checkpoint on `circuit-ready`, which fires when the example finishes loading. Those
checkpoints tick themselves before the learner has measured anything. Read waves 2–7 knowing
that, rather than rediscovering it seven times.

## Milestone 1 — First useful result

Status: **complete (2026-08-21)**

Create a first-run chooser with three outcome-oriented starter journeys:

1. **Build a circuit** opens a safe circuit-only battery and LED example.
2. **Program a board** opens the Blink program and its matching simulated board.
3. **Control LEGO** opens a LEGO hub project and explains that real hardware is
   optional until the connect step.

Scope:

- Show the chooser once on first use, after the editor is ready.
- Make it dismissible without blocking normal editing.
- Add “Getting started…” to Settings so it is never a one-shot surface.
- Reuse the canonical examples index and existing example loading pipeline.
- Localize the experience in English and German.
- Preserve the existing confirmation before a starter replaces project content.
- Record only local, anonymous journey events unless telemetry is explicitly on.

Acceptance criteria:

- Each card names the outcome, required hardware, and expected time.
- Choosing a journey selects the Circuit tab and loads the matching shipped entry.
- Missing index entries or files produce an actionable visible error.
- Dismissal survives reload; reopening from Settings always works.
- Keyboard focus is trapped sensibly in the dialog, Escape closes it, and all
  controls have accessible names.
- The starter IDs are validated against `examples/index.json` in CI/tests.

Non-goals: a multi-page tutorial engine, accounts, cloud progress, or mandatory
hardware pairing.

## Milestone 2 — Examples become guided lessons

Status: **79-lesson engineering draft complete; reviewed curriculum active**

2026-11-29 extension: the [full programming curriculum and Academy plan](docs/ACADEMY-PLAN.md)
builds on this schema and review history with course/module manifests, typed
activities, exact runtime execution, assessment and per-asset provenance.
See the [Python curriculum](docs/PYTHON-CURRICULUM.md) and
[licensing/source inventory](docs/CURRICULUM-LICENSING.md). The historical
engineering-lesson scope and status below remain intact; the new EDU track
is planned, not complete.

Extend selected examples with a small, versioned lesson schema: objective,
prerequisites, ordered checkpoints, hints, success conditions, and optional hardware
steps. Render one instruction at a time alongside the live editor; never replace the
editor with documentation.

### Legacy Scratch tutorial decision

Retain the useful interaction idea from Scratch's legacy Cards—small guidance beside
the live workspace, previous/next navigation, and a Tutorials library—but do not use
its deck schema as Brickwright's curriculum format. Legacy decks are JSX containing
static image or hosted-video steps. They have no stable content format, prerequisites,
learner model, language variants, live success checks, progress versioning, circuit or
instrument state, hardware state, or offline guarantee. Brickwright lessons use
versioned JSON and can be adapted into a legacy Card renderer later; Scratch decks can
likewise be imported as `presentation`-only lessons through an adapter.

### Curriculum model

Lessons are organized on independent axes rather than equating age with difficulty:

- **Domain:** computing concepts, circuits, electronic components, instruments,
  control/widgets, extensions and hardware, representation/languages, debugging,
  embedded systems, and computer architecture.
- **Depth:** discover, foundation, practitioner, advanced, research. “Discover” uses
  concrete language and pictures suitable for roughly age 9+, while “research” may
  expect calculus, signal theory, data sheets, and experimental uncertainty.
- **Representation:** Blocks, Brickwright Code, Python, JavaScript, C, BASIC, and ASM.
  A lesson names a canonical semantic task and supplies only the variants it can teach
  honestly. Generated previews are not described as independently editable source.
- **Environment:** simulation, optional hardware, or hardware required. A simulation
  fallback and manual checkpoint are explicit where physical observation cannot be
  detected reliably.
- **Pedagogy:** predict, build, run, observe, explain, change, diagnose, and extend.
  Lessons should ask learners to make and test a claim rather than merely click Next.

The initial curriculum map is:

| Strand | Discover / foundation | Practitioner | Advanced / research |
| --- | --- | --- | --- |
| Circuits | closed paths, polarity, LED + resistor, series/parallel | dividers, RC time constant, transistor/motor drive | impedance, filters, loading, stability, uncertainty |
| Instruments | continuity and voltage | current, sweep, oscilloscope triggering | Bode plots, phase, FFT/noise, probe loading |
| Code | events, sequence, loops, variables | functions, state machines, concurrency, protocols | memory, timing, interrupts, optimization |
| Representations | Blocks ↔ Code correspondence | Python/JS/C variants and conversion limits | ABI, generated C, BASIC and ASM correspondence |
| Debugging | pause, step, watch one value | breakpoints, conditions, call stack, pin trace | instruction trace, buses, races, timing faults |
| Control | buttons, sliders, gauges | two-way widget binding and dashboards | HMI design, sampling, calibration, safety |
| Hardware/extensions | simulated sensors, extension blocks | connect/deploy/reconnect and capabilities | transport protocols, latency, firmware boundaries |
| Machines | MCU pins and peripherals | 6502/Z80 buses and memory maps | contention, decode logic, timing and architecture |

### Lesson schema and runtime

Each lesson has a stable id, schema version, content version, localized title and
objective, domains, depth, age guidance (advisory only), prerequisites, estimated
time, required/optional hardware, an example id, supported language variants, and
ordered checkpoints. A checkpoint includes an action, explanation, hint, observable
condition, and an always-available manual completion label. Conditions use a small
declarative vocabulary (`starter-loaded`, `project-run`, `project-stop`,
`circuit-ready`, `circuit-changed`, `debug-phase`, `hardware-state`)—never arbitrary
code from lesson data.

Progress is stored locally under lesson id plus content version. Updating content can
migrate deliberately or starts a clean attempt; it never mislabels obsolete progress
as complete. The runner shows one checkpoint beside the editor, records automatic or
manual completion distinctly, allows previous/next, reveals hints on demand, can be
closed and resumed, and can reset progress. Automatic observation is assistance, not
assessment: every step remains manually confirmable.

### Exemplary vertical slice

The first implementation proves the architecture with curated lessons spanning:

- a battery–resistor–LED closed-path lesson for discover/foundation learners;
- Blink represented in Blocks, Brickwright Code, Python, JavaScript, and C;
- voltage-divider and RC oscilloscope instrument lessons;
- a controller-widget binding lesson;
- a breakpoint/step/watch debugger lesson;
- an impedance/filter investigation for advanced learners; and
- a 6502 bus-contention diagnosis that can extend toward ASM instruction tracing.

Only the three onboarding lessons are initially launched automatically. The remaining
catalog entries establish validated curriculum breadth and are selectable from the
Lessons library in File or Settings. Content depth then grows strand by
strand; breadth must not be faked with duplicate prose under different level labels.

### Content production waves

Each wave ends with learner testing, technical review, English/German review, and an
example/lesson validation gate. Target counts describe distinct learning experiences,
not translations or language variants counted as extra lessons.

1. **Electricity you can see (12 lessons):** closed paths, polarity, resistance,
   Ohm's law, series/parallel, voltage dividers, buttons, capacitors, inductors,
   diodes, transistor switching, and safe motor/flyback circuits. Provide discover
   and foundation tracks with concrete prediction and observation.
   **Implementation status:** all twelve bilingual lesson sequences are shipped in
   the catalog and validated against real examples; technical and learner field
   review remains before the wave is considered editorially final.
2. **Measure rather than guess (10 lessons):** continuity, voltage, current and
   burden voltage, resistance, multimeter range/error, function generator, scope
   probes, vertical scale, sweep/timebase, triggering, cursors, and RC measurement.
   **Implementation status:** all ten bilingual sequences are in the catalog. The
   scope now supplies the controls they teach—manual vertical scale and position,
   edge/level trigger with explicit wait state, and sample-derived time cursors.
   Technical and learner field review remains before editorial finalization.
3. **One idea, several languages (12 semantic tasks):** sequence, events, loops,
   conditions, variables, procedures, concurrency, state machines, arrays/data,
   messages, pins/peripherals, and protocols. Blocks and Brickwright Code lead;
   Python/JavaScript/C variants explain runtime and conversion differences. BASIC
   and ASM enter where their machine model makes the concept clearer.
   **Implementation status:** all twelve bilingual engineering drafts are in the
   catalog. They compare semantic and runtime contracts rather than surface syntax,
   cover Blocks, Brickwright Code, Python, JavaScript, C, and targeted ASM, and use
   shipped projects to test boundaries, timing, state, data, hardware mapping, and
   interface waveforms. Technical, translation, and learner field review remains.
4. **Interactive systems (8 lessons):** extension discovery, sensor capability,
   LEGO connection/deployment/recovery, buttons/sliders/joysticks, displays/gauges,
   two-way binding, dashboards, calibration, sampling, and control-loop safety.
   **Implementation status:** all eight bilingual engineering drafts are in the
   catalog. They cover capability and failure-state contracts, optional LEGO hardware,
   discrete and continuous controls, honest displays, directed bindings, operational
   dashboard design, calibration, sampling delay, clamping, and fail-safe behavior.
   Hardware, accessibility, translation, and learner field review remains.
5. **Debug with evidence (10 lessons):** reproduce/minimize, pause/step, watches,
   conditional breakpoints, call stack, task scheduling, pins/signals, serial trace,
   timing bugs, and comparing simulation with hardware. Every lesson starts with a
   question the debugger can answer.
   **Implementation status:** all ten bilingual engineering drafts are in the catalog.
   Each starts with an explicit question and collects evidence from the smallest useful
   combination of debugger state, watches, task/call state, pin and serial traces,
   circuit instruments, timestamps, or optional hardware. Target-specific capability,
   translation, and learner field review remains.
6. **Signals and systems (10 lessons):** RC/RL response, impedance, complex models,
   cutoff and phase, Bode sweeps, resonance, loading, noise, aliasing, FFT limits,
   uncertainty, and model-versus-measurement analysis.
   **Implementation status:** all ten bilingual engineering drafts are in the catalog.
   They progress from time-domain RC/RL measurements through complex response, Bode
   sweeps, resonance, loading and noise to sampling/FFT limitations and a reproducible
   competing-model study. Every lesson predicts first and qualifies measurements with
   uncertainty, assumptions, residuals, error, or explicit limits. Technical,
   translation, numerical-method, and learner field review remains.
7. **Computers from wires upward (10 lessons):** logic levels, gates/registers,
   clocks, buses, memory maps, address decoding, 6502/Z80 execution, ASM/source
   correspondence, contention, interrupts, and performance/timing tradeoffs.
   **Implementation status:** all ten bilingual engineering drafts are in the catalog.
   They connect logical meaning to measured voltages, clocked storage and transactions,
   derive memory/decode behavior, cross-check instruction and bus traces, label lossy
   source/ASM boundaries honestly, and finish with safe contention diagnosis and
   measured interrupt tradeoffs. Architecture, electrical, translation, and learner
   field review remains.

Lesson quality rubric:

- The objective names an observable capability, not “understand” or “learn about.”
- Every lesson contains prediction, action, observation, and explanation; advanced
  lessons also require uncertainty, assumptions, or competing models.
- Safety-relevant physical steps state limits and a simulation alternative.
- Every code variant is executed or round-trip tested where supported, and labels
  generated/read-only representations honestly.
- Automatic checks cannot reward an unrelated state; uncertain checks remain manual.
- Hints reveal strategy progressively without giving away the conclusion immediately.
- A nine-year-old track avoids unexplained notation; a research track does not dilute
  rigor merely to share the same example asset.

Acceptance criteria:

- At least one lesson exists for each starter journey.
- Checkpoints can observe circuit state, program/runtime state, and connection state.
- Progress persists locally per lesson version and can be reset.
- Every checkpoint has a manual fallback when automatic detection is unavailable.
- Lesson content and referenced files are validated as part of the examples gate.

## Milestone 3 — Clear product identity and language

Status: **in progress — product copy and bilingual store metadata complete**

Apply one accurate product story everywhere: in-app welcome and About surfaces,
README, App Store/TestFlight metadata, website copy, screenshots, empty states, and
release notes. Explain the relationship to Scratch components precisely without
describing Brickwright Lite as a TurboWarp fork.

Acceptance criteria:

- The first screen explains the app in one sentence and demonstrates all three core
  outcomes visually.
- No active user-facing copy contains the incorrect fork claim.
- App Store screenshots and captions show circuits, code/blocks, debugging, and LEGO.
- English and German core product strings receive the same review.

## Milestone 4 — Trustworthy representation switching

Status: **in progress — representation capability contract visible**

Follow-on: [source/projection ownership and concrete Python reader defects](docs/CODE-RUNTIME-AND-GAME-EXPORT.md#2-what-exists-and-what-the-review-found),
with exact-or-refused conversion and source-mapped diagnostics. The new game
export backend must preserve admitted source semantics through a validated model.

Make the relationship among Blocks, Brickwright Code, Python, and JavaScript visible
and honest. Show the corresponding construct when switching, distinguish editable
source from generated previews, and surface unsupported or lossy constructs before
conversion.

Acceptance criteria:

- Selection/cursor correspondence works for the supported common subset.
- Conversion reports unsupported, changed, and preserved constructs.
- No tab implies round-trip editing if it cannot preserve semantics.
- A round-trip corpus covers starter projects, devices, control flow, variables,
  procedures, events, pins, and supported part bindings.

## Milestone 5 — One run and debug model

Status: planned

Follow-on: [one execution service and runtime evaluation](docs/CODE-RUNTIME-AND-GAME-EXPORT.md#4-code-tab-architecture-and-user-experience),
including explicit source/runtime/target requests, worker-owned input, streaming
output, reliable Stop/Reset and a shared simulation clock.

Unify run, stop, pause, step, speed, breakpoints, watches, pin activity, circuit time,
and hardware state into one coherent model. Complete the compact debugger strip
already tracked in `ROADMAP.md`, then use it consistently across workspaces.

Acceptance criteria:

- One obvious run/stop control governs the active simulated or connected target.
- Source, variables, pins, signals, and circuit time agree at every paused step.
- The UI states why stepping is unavailable or why execution stopped.
- A deterministic integration suite covers pause/resume, x10 stepping, reset,
  device changes, and movement of the debugger between docks.

## Milestone 6 — Faster circuit construction

Status: planned

Reduce friction in the circuit editor: searchable parts, recently used parts,
keyboard placement, alignment/distribution, clearer wire routing, net highlighting,
pin compatibility hints, and fixes for the outstanding layout issues in `ROADMAP.md`.

Acceptance criteria:

- A keyboard-and-mouse user can assemble and run a basic LED circuit in two minutes.
- Invalid power, shorts, open nets, and incompatible pins are explained at the
  component and net involved, with a suggested correction.
- Undo/redo covers every construction action and survives switching panels.
- Representative small, dense, and retro-computer circuits pass visual regression.

## Milestone 7 — Hardware that explains itself

Status: planned

Replace the generic Bluetooth journey with explicit device state: not supported,
permission needed, scanning, found, connecting, connected, incompatible firmware,
busy, disconnected, and simulation fallback. Include capability discovery and a
non-destructive diagnostic export.

Acceptance criteria:

- Supported LEGO families and limitations are visible before scanning.
- Every failure state has a next action and preserves the project.
- Reconnect is predictable after sleep, range loss, and app restart.
- A hardware test matrix covers current supported hubs on current macOS releases.
- Simulation remains usable when hardware is absent or disconnects.

## Milestone 8 — Task-oriented workspaces

Status: planned

Turn the existing flexible pane system into named presets—Learn, Blocks, Code,
Circuit, Debug, and Controller—while keeping custom layouts. Each preset prioritizes
the active task and reduces chrome without hiding state.

Acceptance criteria:

- Presets switch without remounting or losing editor/runtime state.
- Window sizes from compact laptop to large desktop remain usable.
- Pane choices persist per project where appropriate and have a global default.
- Full-screen modes always expose one consistent exit and restore the prior layout.

## Milestone 9 — Project integrity and recovery

Status: planned

Follow-on: [versioned authored source and projections](docs/CODE-RUNTIME-AND-GAME-EXPORT.md#41-authored-source-and-projections),
including runtime/dialect, dependencies, target, revisions and conversion reports.
Generated exports also retain source/asset provenance and backend versions.

Define and enforce a versioned Brickwright project contract containing all authored
representations, circuit/controller data, device choice, assets, and migration
metadata. Add autosave, crash recovery, recent projects, and a readable compatibility
report for old or newer files.

Acceptance criteria:

- Save/reopen round trips every part of each starter and regression project.
- Forced termination loses at most the documented autosave interval.
- Import never silently drops unknown data; export is atomic.
- Migrations are fixture-tested and preserve the original until success.

## Milestone 10 — Release-quality feedback and polish

Status: planned

Add an in-app feedback path that can attach an explicitly reviewed diagnostic bundle,
then close accessibility, localization, performance, packaging, privacy, and store
presentation gaps. Use staged TestFlight cohorts before each production submission.

Acceptance criteria:

- Feedback never includes project source, identifiers, or hardware details without
  a preview and explicit consent.
- Core workflows pass keyboard, screen-reader, contrast, and reduced-motion checks.
- Cold launch, example load, tab switch, and simulation targets have regression
  budgets measured on a baseline Mac.
- Release automation validates version/build numbers, signing, notarization,
  metadata, screenshots, privacy text, and rollback notes.
- External TestFlight feedback is triaged against the milestone success measures.

## Milestone 11 — Measurement depth and interchange

Status: scoped (2026-08-23) — the work items live upstream and land here by vendoring.

Deepen the circuit engine to measurement-grade and open the format surface both ways.
Fully-scoped items: `../../bw-board/ROADMAP.md` (E0–E4: correctness fixes, sparse
solver with factorization reuse, adaptive transient, exponential junctions, true
small-signal AC, model depth, scheduled digital events — mna.js items gated on the
spec-updates filed there) and `../../bw-circuit-ui/ROADMAP.md` (X0–X2: export-path
defect fixes, document export, SPICE-netlist import, breadboard-format and
applet-text interchange, LaTeX schematic export, FFT / tolerance / parameter-stepping
instruments in workers). Lite-side integration items: `ROADMAP.md` §3.5.

Acceptance criteria:

- An exported SPICE deck from any starter circuit runs unmodified in the CI oracle
  simulator and matches the in-app operating point within stated model tolerance.
- The frequency-response view is computed by small-signal analysis and agrees with
  the time-domain measurement on linear fixtures — shown side by side as a lesson.
- A student can save a schematic as SVG/PNG and a scope trace as CSV for a lab
  report without leaving the app.
- A published breadboard-format or applet-text file imports with zero silent drops
  (every unmapped part is named), and our own exports round-trip through our own
  importers with identical net partitions.
- No copyleft code enters the shipped dependency graph; the licence tripwire fails
  the build if it does. Solver upgrades keep the full oracle suite green.

## Release sequence

- **Continuous — Milestone 0.** Not a release band. It gates every other band: a release does not
  ship while a Milestone 0 acceptance criterion is failing, and no content wave starts while its
  predecessor's review debt is open.
- **0.1.x — Find the product:** Milestones 1–3.
- **0.2.x — Trust the model:** Milestones 4–5.
- **0.3.x — Build fluently:** Milestones 6–8.
- **0.4.x — Keep and share work:** Milestones 9–10.
- **0.5.x — Measure and exchange:** Milestone 11 (upstream engine/format campaign;
  individual items may ship earlier when their vendored landings are green).

Version numbers are targets, not promises; readiness gates control shipping. Critical
data-loss, conversion, hardware-safety, accessibility-blocking, or signing defects
stop a release. Cosmetic work does not displace a broken starter journey.

Large local builds also have an operational readiness gate: `npm run build:gui`
checks one-minute load normalized by logical CPU count and exits before webpack when
the system is already saturated. `BW_MAX_LOAD_PER_CPU` can tune the threshold;
`build:gui:force` is reserved for an intentional operator override.

## Current execution log

- [x] Corrected TestFlight/App Store descriptions and release notes for 0.1.4.
- [x] Updated sibling repository inputs and shipped 0.1.4 to external TestFlight.
- [x] Defined this ordered implementation and release plan.
- [x] Implemented Milestone 1: bilingual first-run chooser, three canonical starter
  paths, persistent dismissal, Settings reopen action, local-only event history,
  accessible keyboard behavior, responsive layout, and visible transactional errors.
- [x] Verified Milestone 1 with the production webpack build, the complete repository
  test suite, starter-data validation, and Playwright at desktop and compact sizes.
- [x] Implemented the Milestone 2 vertical slice: versioned bilingual JSON schema,
  nine-lesson cross-domain catalog, prerequisite graph, selectable language concept
  lenses, language/depth/environment metadata, live sidecar runner, local resume/reset,
  hints, observable checkpoints,
  and manual fallbacks.
- [x] Verified the lesson slice with schema/breadth tests, full repository tests,
  production webpack build, component lint, and browser workflows for the library,
  automatic completion, manual persistence, and all starter-to-lesson transitions.
- [x] Produce the full 79-lesson bilingual engineering draft across all seven content
  waves above; editorial finalization remains gated by each wave's explicit reviews.
- [x] Implemented the Wave 1 engineering/content draft: twelve distinct electricity
  lessons, real example mappings, explicit prediction and observation, progressive
  prerequisites, hardware safety boundaries, and searchable level-filtered discovery.
- [ ] Complete Wave 1 technical, translation, and learner field review, then revise
  lesson versions from the evidence gathered.
- [x] Applied the first Wave 1 technical-review revisions. The diode lesson had
  requested alternating input/output traces from a static polarity example; it now
  opens the reversible four-diode bridge and teaches its conducting paths and
  two-forward-drop cost. The capacitor lesson had requested discharge observations
  from a charge-only bench; it now opens the two-switch stored-energy experiment and
  explains its non-ideal LED-threshold tail. Both advance to content version 2 and
  have curriculum/example contract tests. Corrected linked copy that made the same
  nonexistent-waveform claim. Translation and learner field review remain.
- [x] Implemented the Wave 2 engineering/content draft and the previously missing
  oscilloscope controls: V/div, vertical center, rising/falling trigger, trigger
  level/status, dual time cursors, and measured Δt.
- [ ] Complete Wave 2 instrument verification, translation review, and learner field
  testing, then revise controls and lesson versions from observed use.
- [x] Rewrote the canonical English and German App Store/TestFlight descriptions
  for 0.1.5 around circuits, honest representation boundaries, guided lessons,
  evidence-based debugging, native/offline use, and supported LEGO hardware.
- [x] Shipped the signed native macOS 0.1.5 build to the public external TestFlight
  group with bilingual testing notes. App Store Connect build
  `6ab579dc-f98b-4a7c-9927-f3fd21b1e239` is valid and its Beta App Review
  submission is `WAITING_FOR_REVIEW` (2026-08-21).
- [x] Started Wave 3 with four bilingual, cross-representation lessons covering
  sequence, events, boundary conditions, and state machines against shipped projects.
- [x] Completed the Wave 3 engineering/content draft with twelve distinct semantic
  tasks, including loops, variables, procedures, concurrency, arrays/data, messages,
  pins/peripherals, protocols, and targeted ASM-level timing.
- [ ] Complete Wave 3 runtime/round-trip verification, translation review, and learner
  field testing, then revise content versions from the evidence gathered.
- [x] Implemented the Wave 4 engineering/content draft with eight bilingual lessons
  for extensions, sensors, LEGO recovery, controls, displays, bindings, dashboards,
  calibration, sampling, and control-loop safety.
- [ ] Complete Wave 4 hardware/recovery verification, accessibility and translation
  review, and learner field testing, then revise content versions from the evidence.
- [x] Implemented the Wave 5 engineering/content draft with ten bilingual,
  question-led debugging lessons spanning reproduction through aligned
  simulation-versus-hardware diagnosis.
- [ ] Complete Wave 5 target-capability verification, translation review, and learner
  field testing, then revise content versions from the evidence gathered.
- [x] Implemented the Wave 6 engineering/content draft with ten bilingual signals-and-
  systems investigations from first-order response through research-level model
  comparison and sampling limitations.
- [ ] Complete Wave 6 numerical/instrument verification, translation review, and
  learner field testing, then revise content versions from the evidence gathered.
- [x] Implemented the Wave 7 engineering/content draft with ten bilingual lessons
  connecting logic levels, buses, memory, execution, ASM, contention, interrupts,
  and timing to live electrical and debugger evidence.
- [ ] Complete Wave 7 architecture/electrical verification, translation review, and
  learner field testing, then revise content versions from the evidence gathered.
- [x] Started Milestone 4 with an always-visible bilingual capability contract for
  every Code tab: supported-subset editable conversion, generated read-only
  micro:bit/ASM views, and one-way editable ASM are labeled before conversion.
- [x] Added a persistent bilingual conversion report after Code ↔ Blocks operations,
  separating preserved project loading, reported semantic changes, unsupported
  constructs, and complete conversion failure.
- [x] Began the 2026-08-21 regression repair pass: moved guided lessons away from
  the right-pane run controls, restored debugger dock affordances for declared MCU
  programs, made Circuit SIM start authored MCU code, separated the embedded circuit
  toolbar from the green-flag row, repaired light-theme status contrast, and taught
  the voltage-on-wires control in the voltage lesson.
- [x] Added `npm run render:schematic -- --example ID [--format svg|png|both]`
  so the gallery's actual schematic projection can be inspected without manually
  navigating the app; it also writes a machine-readable render report.
- [x] Finished the regression pass with browser proof that the debugger keeps running
  while hidden and across view/dock changes, Blocks + Circuit + Debugger coexist,
  green flag and SIM both start MCU code, schematic fit/pan/zoom work at contrasting
  pane aspect ratios, example titles replace the generic project title, and no
  ResizeObserver error reaches the user.
- [x] Rendered all 246 circuit examples through the new CLI, fixed its omitted-wire
  and false VCC/GND-short defects, bounded pathological single-column layouts
  (worst height reduced from 3,356 to under 1,000 units), and reviewed simple,
  analog, 8-bit-bank, and retro-machine output.
- [x] Re-audited every schematic as a PNG contact-sheet corpus instead of relying
  on spot checks. Dense MCU/retro examples now use conventional repeated net labels
  rather than overlapping full-height trunks; tall packages are placed using their
  connected-pin height and wrapped into columns capped near one viewport. Across
  all 246 examples the largest projection is now 1,290 × 910 units.
- [x] Made the schematic CLI load sidecars and pass each example through the same
  legacy-wire normalization and breadboard strip/jumper resolution as the live
  Circuit Designer. Its PNG/SVG output is now an electrical audit, not merely a
  renderer test that can silently omit board-hole connections.
- [x] Corrected the scope of that audit after a Pico motor example exposed the
  missing dimension: the earlier 246-file pass covered only each example's default
  circuit and checked size/overlap, not whether a wire crossed a foreign symbol or
  whether a terminal met the artwork it named.
- [x] Extended the CLI with `--circuit FILE`, `--all-variants`, and `--check` and
  audited all 1,034 `circuit*.json` files. The report now records direct wires,
  labelled collision fallbacks, wire/symbol crossings, and symbol overlaps; the
  corpus gate fails if either mechanical legibility invariant is non-zero.
- [x] Added terminal-aware anchors for NPN/PNP base, collector, and emitter;
  NMOS/PMOS gate, drain, and source; and potentiometer ends and top wiper. Routes
  that would cross any symbol body now use conventional repeated net labels. The
  1,034-variant gate reports zero remaining wire/symbol crossings and zero symbol
  overlaps, including `10-motor-speed/circuit.pico.json` from the reported defect.
- [x] Added reviewed, byte-stable SVG baselines for representative simple, dense,
  analog, and retro-machine examples, with a test that requires explicit visual
  review before accepting layout drift. Added obstacle-avoiding Manhattan detours
  for two-pin teaching nets: after the corpus repair, 2,126 nets are drawn through
  explicit detours and only 1,379 require collision-label fallback; corpus labels
  fell from 14,842 to 10,269 while all 1,034 variants retain zero wire/symbol
  crossings and zero symbol overlaps. Pin-labelled rectangles for
  MCUs, memories, logic ICs, and modules remain conventional schematic symbols;
  only replace a box where standardized non-box artwork communicates more truth.
- [x] Closed the regression tranche at deployed checkpoint `5e044cf03`: all unit,
  circuit UX, 1,034-variant rendering/placement, view-button, editor, debugger
  dock/serial, Pages deployment, and deployed-GUI gates are green. Right-docking
  now opens the optional pane without remounting or stopping the running target.
- [x] Shipped 0.1.6 to the existing external TestFlight group on 2026-08-21.
  Signed macOS build `38909d58-f93a-4446-abda-06b8ed74454f` is `VALID`, has
  export compliance declared, carries bilingual testing notes covering schematic
  legibility, the voltage overlay, three-pane lessons, dock-preserved execution,
  green-flag/SIM start, and the retro-machine serial workflow, and is
  `WAITING_FOR_REVIEW` in the public group.

## N2e — bounded numeric lists on the 8086 C route (2026-09-08)

This lane moved the Lite pin to upstream `sb3-creator` `8c17dfa898f80a875e2a4bf044144564f8a4cebc`,
whose exact-head and promoted-main CI runs are green. The route admits numeric Scratch lists only under an
explicit fixed-memory contract: signed-16 elements, 32 items per list, at most 15 lists (990 bytes of static
state), checked one-based indices, zero for invalid reads, and no-op invalid delete/insert/replace. Full-list
add/insert traps rather than silently dropping data. Every initial value and value-producing write must pass
the conservative numeric-provenance proof; ambiguous identity or storage refuses the whole C output.

The downstream acceptance executes the emitted C through SmallerC and the 80186 assembler, then runs the
actual `.COM` on the DOS bench. Its visible rows equal an independent JavaScript array model across delete
all, add, insert, replace, delete, item and length. A zero-based-read mutation changes those rows. A silent
dropped-write mutation terminates and prints forbidden length `32`, while the real full-list write remains in
the overflow trap and prints nothing. The ceiling fixture compiles all 15×32 values into a 1,618-byte image,
leaving 63,662 bytes above the load image in the 64 KiB `.COM` segment before stack use.

Reach is unchanged, by measurement rather than expectation. Among 281 upstream programs only
`arduino-03-smoothing` declares/uses a list (delete-all 1, add 1, item 2, replace 1); numeric-list lowering
crosses, but unsupported ADC still refuses the program. The existing numeric-print census remains four
direct emitted programs and broad reach 46. N2e is therefore a semantics prerequisite, not a claimed reach
increase. The ASM route remains deliberately list-free; duplicating production logic merely to construct an
oracle would weaken the evidence.

