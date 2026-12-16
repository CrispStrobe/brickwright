# Code example matrix and wiring gate — notes

Detail for the `code-matrix-wiring-gate` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Current detail (2026-12-15)

The route-by-route plan, the case lists and the "Full sharded matrix, 2026-12-15"
results are in [docs/CODE-ROUTE-REGRESSION-PLAN.md](../docs/CODE-ROUTE-REGRESSION-PLAN.md).
This section holds what the lane's PLAN.md tasks need beyond that.

### Open PRs and merge order

- Main has no required checks, so `gh pr merge --auto` would merge immediately.
  Never use it. Merge with `gh pr merge <n> --merge` once every check is
  success, skipped or neutral.
- brickwright #2805 (`fix/matrix-open-cases`): matrix harness fixes and the full
  matrix results.
- #2805 and #2781 are red only because of the 6b54697e45 breakage (#2805's
  `controls` job fails on the same `i80386-hdd-gui` guard projections). Both wait
  for #2806 (`fix/workflow-byte-tests-6b54697`): once it merges, merge main into
  each and merge them when green.
- brickwright #2781 (`feat/wired-386dx-machines`): pins bw-board `fd543317` and
  bw-circuit-ui `dc30669e`. The converter session's #2803 has pins that descend
  from these, so #2781 merges first. Once the workflow byte-test repair lands on
  main, merge main into #2781 before merging it.
- sb3-creator #308: speakers behind 220 ohm. Red on:
  - `lab-npn-horn-follower`: pitch 0 Hz, expected 895 Hz;
  - `lab-one-transistor-radio`: earphone current 0.48 mA, expected 0.745 mA;
  - `lab-noise-hiss`;
  - the "8 ohm" wording, which the claim checker reads as a resistor.
  Suspected cause: bw-board #887 takes speaker and earphone samples only from
  accepted transient steps. Fix that in bw-board, bump #308's bw-board pin, then
  merge #308.
  The open fix is bw-board #889, "Seed a transducer's tone tracker from the
  coil's DC operating point".

### Workflow byte tests

Commit `6b54697e45` broke 25 byte-checked workflow tests on main. The repair is
on branch `fix/workflow-byte-tests-6b54697`, PR #2806 (in progress). Keep the draft guards;
never edit sealed files (docs/receipts/** and tests that seal exact bytes).

### Adopting sb3-creator main with #308

One commit touches: `scripts/sync-sb3creator.mjs`, the pins, `LIVE_X86_SB3` in
`test/pin-move-chain.test.mjs` and `test/lego-spike-roundtrip.test.mjs`, and
deletes every speaker entry in `test/seated-part-matches-declared-name.test.mjs`
(that test fails when its counts drop, so the entries must go in the same
commit). Brickwright's bw-circuit-ui pin must be at `fa996cfb` or later (the
keep-seats device fix, bw-circuit-ui #241).

### Full matrix: 27 failing rows

The full sharded matrix (2026-12-15) ran 6,158 cases: 5,321 pass, 500
unavailable, 337 fail in 27 rows. The largest groups are 153 SPIKE `.ldr`
models and the Electron gallery examples on non-Electron profiles. Run heavy
jobs on Colab CPU (`~/code/colab_usage.md`) and stop every session afterwards.

### Build (permissive base)

No push run of Build (permissive base) has completed on main since `77d78cfc5`.
Two waits in `scripts/lib/sim-lab-measurement-experiments-gate.mjs` (lines 28
and 117) are known to be flaky.

### Owner decisions pending

- The six `i80386-hdd-gui-actual` tests stay Linux-only: macOS lacks `O_PATH`
  and needs Python 3.12.
- The Tauri audit times out when another session holds cargo's package lock.
- PDP-11 V7, G-Pascal, CPC 6128 and pico-usb need the owner's media.
- Steam-train hiss flicker: `lab-steam-train` passes, but the flicker has not
  been reproduced in the app.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- Get main's CrispBASIC production step green: reproduce and fix the scripts after `verify-code-machine-profile-regressions` (serial-widget, wired-examples, example-repairs, wired-run, pseudocode-roms, arduboy-python, spectrum-examples, stage-c-examples).
  *Done when:* every workflow on main is success or skipped, each fix says whether product or script changed (verify whether done).
- Finish Mega CrispBASIC `ssd1306-stop` (no output after Stop) and `servo-stop` (hosted simulation request limit) matrix cases.
  *Done when:* both pass in `verify-code-example-matrix.mjs`, or each has a written product decision in docs/CODE-ROUTE-REGRESSION-PLAN.md.
- Add a matrix stimulus that presses the circuit button for the two AVR wired-button lessons (currently `needs-input`).
  *Done when:* AVR assembly reads 14 of 14 in the matrix.
- Fix the ESP8266 seat bug upstream: bw-circuit-ui seat generator should use `breadboardFootprintForPart`, not `FOOTPRINTS[part.kind]`.
  *Done when:* a bw-circuit-ui PR makes both agree with a device-parameterised MCU test, and sb3-creator `unseat-unhonoured` is a no-op on regeneration.
- Fix speaker-drawn-as-buzzer upstream: sb3-creator seating rule seats a `speaker` with its series resistor, then regenerate benches.
  *Done when:* counts in test/seated-part-matches-declared-name.test.mjs drop to zero and the entries are deleted.
- Owner decides whether to install GNU binutils `as`/`ld` on macOS for `i80386-freedos-interaction-fixture` or leave it Linux-only.
  *Done when:* decision recorded in notes.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Checkpoint 2026-12-11: wiring gate, Code example matrix and suite repair (#2637)

Start here if you are picking up `integrate/dec9-wiring-gate` (PR #2637). This section is
the whole handoff; the history behind it is in `lanes/2026-12-09-wiring-gate.md` and
`docs/CODE-ROUTE-REGRESSION-PLAN.md` ("Functional matrix run, 2026-12-10").

### Where it stands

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

1. **Get main green after #2637.**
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

3. **Teach the matrix to wire a button.**
   The two AVR wired-button lessons report `needs-input`. Add a stimulus that presses
   the circuit button (the harness already drives micro:bit A/B/P0 and serial lines).
   *Done when:* AVR assembly is 14 of 14 in the matrix.

4. **Run the full matrix, sharded.**
   5,561 cases take about 13 hours on one machine. Run with `--shard i/n` against a
   served production build with `static/crispbasic/`.
   *Done when:* the per-row results are recorded in `docs/CODE-ROUTE-REGRESSION-PLAN.md`
   and every new failure is a checklist item there.

5. **Fix the ESP8266 seat bug at its root, upstream.**
   bw-circuit-ui's seat generator uses `FOOTPRINTS[part.kind]`, so an `mcu` with
   `device: 'esp8266'` got an 8051 seat. sb3-creator now drops unhonoured seats
   (`dropUnhonouredSeats`). The generator should ask `breadboardFootprintForPart` instead.
   *Done when:* a bw-circuit-ui PR makes the seater and `breadboardFootprintForPart`
   agree, with a test for a device-parameterised MCU, and sb3-creator's
   `unseat-unhonoured` pass becomes a no-op on regeneration.

6. **Host requirements on macOS (optional; CI is unaffected).**
   - `i80386-freedos-interaction-fixture` needs GNU binutils `as`/`ld` on PATH; it fails by
     name by design.
   - `tauri-embedded-asset-audit` needs `$CARGO_HOME/bin/cargo` (here: rust from Homebrew;
     `ln -s /opt/homebrew/bin/cargo ~/.cargo/bin/cargo` satisfies it; ask the owner first).
   - Six `i80386-hdd-gui-actual` tests run the original reader, which needs Linux `O_PATH`
     and Python 3.12. They cannot be platform-gated in place: their file is sealed and
     `i80386-conf-control-projection` rebuilds its historical bytes.
   *Done when:* the owner has chosen to install the tools or to leave these as Linux-only.

7. **Speaker drawn as buzzer.**
   `test/seated-part-matches-declared-name.test.mjs` records exact counts (tone-melody
   14, sk-p07-keyboard 12, melody-lists 12, tone-multiple 42, ...). The fix is upstream:
   sb3-creator's seating rule must seat a `speaker` with its series resistor.
   *Done when:* sb3-creator regenerates those benches, the counts drop to zero and the
   entries are deleted.

8. **Owner-supplied media.**
   PDP-11 V7 (48 cases), G-Pascal (12), CPC 6128 BASIC (12) and pico-usb (4) stay
   unavailable until the owner provides media or hardware.
   *Done when:* each is qualified with the owner's media, or recorded as permanently
   unavailable.

9. **Open owner question.**
   A steam-train hiss flicker was reported and has not been investigated.
   *Done when:* reproduced and fixed, or closed with the owner.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Code route regressions and coverage

[Code route, example and Controller qualification](../docs/CODE-ROUTE-REGRESSION-PLAN.md) tracks the owner reproductions, shared fixes and browser acceptance criteria.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Code example matrix and wiring gate checkpoint — 2026-12-11

Every Code example route is now checked by a functional browser matrix
(`scripts/verify-code-example-matrix.mjs`): 218 of 277 route rows passed
completely in the first stratified run, and every product failure it found
has been fixed on #2637. The remaining work (two Mega CrispBASIC cases,
wired-button stimulus, the full sharded run, the upstream ESP8266 seat
fix) is scoped with definitions of done in PLAN.md, "Checkpoint 2026-12-11".
