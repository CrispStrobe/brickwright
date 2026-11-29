# Integration handoff: what is still open (2026-11-29)

This is the handoff for the 2026-11-27..29 integration (Code runtime, game export, CrispBASIC, Cowgol, xKIM, LP1, RF) across `brickwright`, `sb3-creator`, `bw-board`, `bw-circuit-ui` and `crispbasic`. Each task below says where its work is, what is done, the next step, and how to tell it is finished. Read "Rules that apply everywhere" first.

## State of main (Brickwright, 2026-11-29 morning)

Already on main:
- **#1855:** the Code runtime, owned console, authored Code document, playable game export (web and pygame), the first CrispBASIC lane, and the xKIM/KIM-1 lane. It was merged at head `737eff86e`, without the fixes for its 18 new unit failures (task 1).
- **#1833 and #1856:** STC15/8051 lessons; LP1 SDCC inventory. #1857 was closed, but its commits are in main.
- **CrispBASIC:** `recovery/crispbasic-finish-20261128`, which includes CAD lifecycle, editor proof, portable simulators, emulator/runtime ports and output-latch toggles, plus `feature/crispbasic-board-targets-20261128` and the `fix/crispbasic-*` gate branches.
- **Pins:** bw-board `cda715c1`, bw-circuit-ui `659431ce`, sb3-creator `256ae33c`.

Not on main yet:
- **Cowgol:** draft PR #1865, `feat/cowgol-platforms-20261128`, 33 commits not in main.
- **Retro media:** `feat/retro-media-followups`, 25 commits.
- **Follow-up branch:** the rest of `integ/followup-lanes-20261128`, which merged the lanes above plus the audit/rescue records.
- **Gate closure:** `wip/integ/gate-closure-20261128`.
- **CAD SDK sync:** PR #1877.

Other teams' open lanes are out of scope here: #1871 (ACK service profiles), #1875 (Academy), #1876 (project-state publication), sb3 #271, bw-board #792. Survey them before touching shared files.

## Rules that apply everywhere

- **Survey first:** list open PRs and unmerged branches in all CrispStrobe repos (`git cherry origin/main <branch>`) before starting, and bring relevant work in. Lanes are often squash-merged, which `git cherry` cannot detect. Check the PR state too.
- **Twins:** every `overlay/scratch-gui/src/...` file has a tracked twin under `packages/scratch-gui/src/...` (gitignored but tracked: use `git add -f`). Keep them byte-identical.
- **Generated files** (docs/generated/*, ROM/BIOS provenance, census, capability report, language/device matrix, Arcade vocabulary, PART-PROFILES.md): regenerate with their producer (`scripts/gen-*.mjs`, `scripts/sync-*.mjs --dir <checkout at the pin>`). Never hand-edit.
- **Browser job evidence:** a step with `id:` in the `browser` job of `.github/workflows/build.yml` must appear, in step order, in the four `BW_BROWSER_RUNNER_TERMINALS_V1*` scalars (100 rows per part, header unchanged). Otherwise every shard's audit refuses. `test/audit-job-steps.test.mjs` must pass when run alone.
- **Fetch census:** any network fetch needs an honest row in `test/fetch-pinning.test.mjs` CENSUS. Available classes are `sha-const`, `content-hash`, `waived` (with a reason), and so on. A movable release tag is only acceptable as `content-hash`, meaning the bytes are verified before use.
- **Pin moves:**
  - Only to commits on the supplier's master/main.
  - The text positions are vendor-pins.json, package.json, package-lock.json (root and packages/scratch-gui) and `static/licenses/bw-packages.sources.json`; check them with `node scripts/pin-packages.mjs --check`.
  - Then run the producers for the census, i8086 BIOS/demo provenance, capability report and language/device matrix.
  - Then check the bundled Controller record (`overlay/scratch-vm/src/extension-support/bundled-upstream-pins.json`; verify the bytes at the new commit) and update the current-pin literals: the package-adoption tests, the instrument and FreeDOS workflows, and `test/pin-move-chain.test.mjs` LIVE_X86_*.
  - Brickwright's Build refuses a bw-board pin without a green bw-board CI run on that exact sha.
  - sb3 pin moves use `node scripts/sync-sb3creator.mjs --dir <sb3 checkout> --pin` plus `node scripts/sync-examples.mjs --dir ...`.
- **Baseline:** main has long-standing red tests. A change is acceptable when it adds no failing test compared with main's latest full Build, compared by test name, not job conclusion.
- **Resources:** CI runners are scarce (dozens of queued jobs), so batch pushes. Never run the app's webpack build locally. Heavy toolchains (Emscripten, pico-sdk, avr-gcc, cross compilers) go in GitHub Actions.
- **Honesty:** never loosen an assertion or tolerance to pass, and never raise an audit allowance.
- **Clean room:** no commercial kit names in repos.
- **Commits** end with a `Co-Authored-By:` line naming the model. PRs from agents are not self-merged unless the task says so.

## 1. Fix the 18 unit tests that #1855 introduced (main)

#1855 merged with 18 tests failing that were not failing on main's previous full Build (run 46110586110; #1855's run was 46162137594). A fix was in progress on `integ/code-runtime-20261127`, with a WIP snapshot on `wip/integ/code-runtime-20261127` (1 commit). Rebase it onto current main as `fix/post-1855-unit-regressions` and open a PR.

| Test file | Failing test(s) | Known cause / approach |
|---|---|---|
| `test/native-confirm.test.mjs` | file crash; "does not proceed on Cancel…" for loadAsmExample and loadArduinoSketchExample; "each site driver turns red…" | The asm example loading was refactored (`renderAsmExamplePicker`, `deliverAssembly`). Point the test at the real sites, keeping its intent: every overwrite prompt goes through `confirmAsync`. |
| `test/conversion-failure-diagnostics.test.mjs` | file crash; "an idle prior export run…", "prior identity cannot substitute…" | Method-extraction boundaries or missing collaborators after the CrispBASIC composition. Use the shared fixture `test/helpers/code-document-editor.mjs`. |
| `test/i18n-no-hardcoded-strings.test.mjs` | "no component hardcodes a title…", "no lib module hardcodes…" | xKIM added literals ("ACE KIM · 65C02" in controller-panel-view.jsx, "CP/M-65 for KIM-1" in machine-manager.jsx, …). Route them through `lib/bw-i18n.js` (en and de). |
| `test/pico-sim-run-ownership.test.mjs` | "late completion of an aborted Pico deployment preserves its successor" → "Another circuit run is preparing" | `lib/pico-sim-run.js` wraps the start in CrispBASIC's `runtime.bwCircuitRunPreparing` guard. An aborted preparation (its `signal.aborted`) must stop blocking; the successor takes the marker; the old `finally` must not clear the new marker. `test/crispbasic-circuit-guard.test.mjs` must still pass. |
| `test/bw-parts-conformance.test.mjs` | (1), (1b), (4) | New bw-board device ids at `cda715c1` (`cardiac`, …) lack rows in `lib/bw-parts/profiles.js`. Add honest profiles or named refusals, then regenerate PART-PROFILES.md. |
| `test/circuit-corpus-invariants.test.mjs` | "every selectable example × MCU combination…" | The counts moved from 1177/1315 to 1185/1323 with the newer sb3 gallery. Verify the 8 new combinations are overlap-free, then record the measured counts. |
| `test/esp32s040-host.test.mjs` | "the checked host source connects exact owner…" | A merge inserted a statement before the input release in the host teardown. Restore the order. |
| `test/cad-browser-fixtures.test.mjs` | "CAD browser inputs retain their canonical source and license bytes", "the canonical DWG reproduces…" | Not yet diagnosed. |
| `test/i80386-hdd-gui-actual.test.mjs` | "internal V8 tag is excluded…" | Not yet diagnosed. Its sealed F10 scripts must never be re-pinned. |
| `test/i8086-wait-reach.test.mjs`, `test/i8086-print-reach.test.mjs` | the 699-program gallery censuses | Probably recorded against the old gallery; regenerate with the producer. |
| (`grep -rl "piccolo confirms the runtime" test`) | "piccolo confirms the runtime, paces listing lines…" | Not yet diagnosed. |

**Done when:** each file passes locally (or its CI shard), the next main Build shows none of these 18, and nothing new fails.

## 2. Land Cowgol, retro-media and the rest of the follow-up branch

`integ/follow-up-lanes-20261128` is not a real name; the branch is `integ/followup-lanes-20261128`, at `7367d5455`. A newer WIP snapshot is `wip/integ/followup-lanes-20261128`. The branch contains:
- **Cowgol:** `feat/cowgol-platforms-20261128`, up to b50f566a9. The branch tip is `5b8c0717`, which is #1865's final head; take the newest tip.
- **Retro media:** `feat/retro-media-followups`, up to 6403e369a. The tip moved to bb144734c; take the newest.
- **Audit/rescue:** records for `audit/circuit-catalog-20261126` and the six `rescue/*-20261127` branches. All of their content was already in main except one CAD doc correction.

Main has since absorbed most of the rest, so the simplest route is a fresh branch from main:
1. Merge the newest `feat/cowgol-platforms-20261128` and `feat/retro-media-followups` tips.
2. Apply the CAD-docs correction from the follow-up branch (`docs/CAD-EDITOR-INTEGRATION.md`: camera gesture intents already live in `editor-interaction/camera-pointer.js`).
3. Resolve against main using the rules above.

Cowgol's sibling repos are already merged: `CrispStrobe/cowgol` master `84cd7402`, `CrispStrobe/stc-compiler` main `bf9da5c4`, sb3 #264.

**Cowgol's landing blockers, from its own report:**
- 24 browser probes without established CI execution: the coverage audit is `docs/receipts/2026-11-28-cowgol-gate-wiring-audit.json` and the inherited inventory `test/fixtures/gate-coverage-inherited.json`.
- 5 inherited audit findings: four path-matching (retro-6502 test, gallery artwork verifier, RobotLab startup-download verifier) and one fixed-length search (machine-library launcher verifier), all with zero allowances.
- After both pass, the strict workflow publishes a final-tree receipt, and the lane's temporary evidence workflow is removed (see `lanes/2026-11-28-cowgol-*.md`).
- Gate-closure work on these is in `wip/integ/gate-closure-20261128` (gate-shape fixes in progress, robotview/Firefox probe fixes, and CAD/artwork probe fixes). Some CrispBASIC gate work already landed on main via the `fix/crispbasic-*` branches; check which probes those already cover.

**Done when:** a PR from main with Cowgol and retro-media has a strict run with 0 uncovered probes and 0 findings, the receipt is published, and the full Build adds no failing test compared with main.

## 3. Final supplier pin move (after task 2, or alongside it)

Targets:
- **sb3-creator:** main at or after `83b9890e`. That commit includes #258/#262–#268: the bw-board master pin, the CrispBASIC generator, game-export fixes, the VHF tracking superhet, the i8086 electrical writepin and the Cowgol producer. Main now pins `256ae33c`; check what moved since.
- **bw-board:** master at or after `e3943522` (#795). It fixes #790's solver-robustness-r2 regression: a 2e-15 s rounding sliver at the end of an advance was being tried as its own step, and now the step takes the remainder; a regression test is included. It contains #791. Pin it only once master CI on that sha is green; Brickwright's Build checks this.
- **bw-circuit-ui:** master (`659431ce` or later).

Follow the pin-move procedure in "Rules". **Done when:** the pins point at supplier master/main, `pin-packages --check` passes, and the pin, census, adoption and KIM suites add no failures.

## 4. CAD SDK sync (PR #1877)

`chore/cad-sdk-1c21666`, head `34172ba5`, is based on the follow-up branch. It touches only `overlay/scratch-gui/static/cad-sdk/*` and `scripts/lib/cad-sdk-fetch-pins.mjs`. After task 2, merge main into it, then run:
- `node scripts/sync-cad-sdk.mjs <brickwright-cad checkout> --check`
- `npm run gen:cad-robots:check`
- `node --test test/cad-sdk-fetch-pins.test.mjs`

Then merge it.

## 5. CrispBASIC: finish the move to `CrispStrobe/crispbasic`

**The switchover is done.** Brickwright main adopted `scripts/sync-crispbasic.mjs`, the identity test and `test/crispbasic-integration/` (commits `a1e53c4f3`, `07f4734d9`, `b8825813c`). It pins `crispbasic` at `550f8396`.

`crispbasic` is now the source of truth:
- Its main contains the former `switchover` branch plus PRs #1–#9 (compiler, SDL bundles, audits).
- The transition mirror guard and the re-extraction tool are retired.
- crispbasic main has moved ahead to `6084d4e` or later.

Steps:
1. **Merge crispbasic PR #10** (`feat/standalone-board-target-pins`), whose CI passed:
   - It adds the repo's own `pins.json` (bw-board `cda715c1`) and changes `scripts/sync-board-targets.mjs` to read only that file plus `--bw-board-dir`.
   - It adds a CI `board-targets` job.
   - Coupling: Brickwright's identity test requires the catalog's bw-board commit to equal Brickwright's own bw-board pin. Move `pins.json` together with every Brickwright bw-board bump, as documented in `BOARD-TARGETS.md`.
2. **Bump Brickwright's pin** on a branch from main: `node scripts/sync-crispbasic.mjs --dir <crispbasic checkout> --pin`. Update `crispbasic-compiler.lock.json` (added by the compiler work) and run the identity and integration tests.
3. **Cut `v0.1.0`** (also in crispbasic `.github/README.md`, "Cutting a release"):
   1. Set `package.json` to `0.1.0` on main and let CI pass.
   2. Run `gh workflow run ci.yml -R CrispStrobe/crispbasic --ref main -f release_dry_run=true` and check the release artifact. A dry run already passed: run 46240336154, with the files `crispbasic.mjs`, `crispbasic.wasm`, `build.json`, licence notices and `SHA256SUMS`.
   3. Push the tag `v0.1.0` on that commit.
4. **Pin the release in Brickwright:** pin each release file by its `SHA256SUMS` line, through a fetch script with a `content-hash` row in `test/fetch-pinning.test.mjs`. This isn't written yet.
5. **Delete the obsolete branches:** Brickwright `chore/crispbasic-upstream-20261128` and `chore/crispbasic-upstream-switchover-20261128`, whose content is already on main in another form.

## 6. CrispBASIC on the Pico (PicoBB firmware)

- **Goal:** CrispBASIC programs, using the portable pin and timing library, run on the emulated RP2040 as real firmware: PicoBB plus a CrispBASIC library.
- **Qualification:** in Brickwright's rp2040js Pico simulator, against fixed expected pin, timing and latch traces. Then add a selectable route consistent with the `pico-bbcbasic` / standalone profiles in `lib/bw-matrix/code-languages.js`.
- **Work in progress:** branch `feat/crispbasic-pico-20261128`, with newer WIP on `wip/feat/crispbasic-pico-20261128`. A trial driver for the blink example was being written.
- Reuse the board-targets lane's Pico target and pin profile, now on main.
- Build the UF2 in CI, with pinned PicoBB sources, toolchain version and sha256 receipts.

**Done when:** the examples run on the emulated Pico with trace evidence, PORTABILITY.md and VALIDATION.md state exactly what the evidence covers (not physical boards), and the route is selectable.

## 7. CrispBASIC bundler and BASIC→C compiler

**Clean room:** don't consult ABC, !BBC_C or BB4W's compiler. BBCSDL (zlib) may be reused, with its notices.

- **Bundler:** `crispbasic bundle prog.bas` produces standalone native Linux executables (x64, ARM64, ARMv7) and an offline web bundle (WASM runtime plus program). Output must be byte-identical to the CLI.
- **Compiler:** `crispbasic compile prog.bas --emit c` translates a checked subset to C99 plus a runtime library.
  - **Supported:** `%`, float and `$` variables, DIM, PROC/FN with LOCAL, structured control flow including CASE, PRINT/INPUT, string and maths functions, TIME, and the portable pin library.
  - **Refused, with source-line diagnostics:** EVAL, the inline assembler, indirection, dynamic variables, OS calls.
  - **Evidence:** a differential corpus that compares compiled native output against the BBCSDL interpreter. These are independent implementations.
  - **Board HALs:** at least RP2040 and one AVR, built in CI, with simulator pin traces where possible. The HALs reuse the board-target profiles.
- **Work in progress:** branch `feat/crispbasic-compile-20261128`, with WIP on `wip/feat/crispbasic-compile-20261128`. A port of BBCSDL's tokenizer rules was under way. crispbasic draft PR #1 is an earlier duplicate; it serves as a reference and should be closed with a note.
- **Check first what crispbasic PRs #1–#9 already delivered** (the compiler and SDL bundles landed there from another lane). Compare it with the done-criteria below. The local `feat/crispbasic-compile-20261128` work may be partly superseded; carry over only what's missing. Develop in `crispbasic`.

**Done when:** both commands exist, differential tests pass with every mismatch explained, and the MCU HALs build in CI.

## 8. Cowgol compiling offline (WASM)

- **Goal:** build the Cowgol compiler stages with Emscripten, from exactly what `CrispStrobe/stc-compiler` uses (its pinned cowgol commit, backends and recipe). Run them in a Web Worker with the same request/response contract as `lib/bw-lang/cowgol-compile.js`. Offline becomes the default, with the hosted service as fallback, following the remote-toolchain policy.
- **Byte-identity:** prove it against stc-compiler's nine-target CI bundle and the Cowgol lane's witnesses (the 2,074-byte DOS MZ, the CP/M HTTP/CLI artifacts, the AVR HEX profiles).
- **Order:** native back ends first (Z80/8080 CP/M, 8086 DOS, 65C02 Eater ROM). RISC-V and AVR need a C toolchain in WASM. Evaluate it; LP1's WASM SDCC covers only Z80/8080/8051/STM8. If none fits, keep those two on the service, with the reason documented.
- **Packaging:** follow CrispBASIC's WASM packaging (build/payload manifests, licence texts, provenance) and LP1's optional-payload, cache and licence-guard rules.
- **Work in progress:** branch `feat/cowgol-wasm-20261128`, with WIP on `wip/feat/cowgol-wasm-20261128`. Porting of the service's `build_cowgol` native branch was under way, and a CI build run was pending. It is based on the Cowgol lane, so rebase after task 2.

**Done when:** each native target compiles offline byte-identically, with sizes reported, and the remaining hosted-only targets are justified.

## 9. Game export: close the real-project gaps (sb3-creator)

- **Latest measurement:** 310 real Scratch projects (a private corpus held by the owner; never commit project data), scored against real Scratch (scratch-vm plus scratch-render in headless Chromium; `scripts/game-corpus-score.mjs --render --raster`, oracle in `test/browser/oracle.entry.js`).

  | Result | Count |
  |---|---|
  | Exported | 238 (77%) |
  | Frame-identical | 119 (50% of exported) |
  | Diverging | 110, 61 within 30 frames |
  | Refused | 66 |
  | Crashes | 1 |
  | Timeouts | 6 |

  `event_whengreaterthan` alone blocks 47 projects.
- **Priorities:**
  1. `event_whengreaterthan` (TIMER and LOUDNESS, edge-triggered, with scratch-vm semantics);
  2. the `self.goTo is not a function` crash;
  3. bucket the early divergences by cause, and fix the top causes in both `runtime/bwgame.js` and `runtime/bwgame.py`;
  4. the 6 timeouts (hang or slow);
  5. honest approximations for text2speech, music and translate, marked `approximate`;
  6. the 8 oracle errors.

  Then rescore the corpus.
- **Work in progress:** branch `fix/game-export-corpus-gaps-20261128`, with WIP on `wip/fix/game-export-corpus-gaps-20261128`. Base on current sb3 main.
- **Requirements:** JS↔Python parity tests must pass, the threshold ratchet applies (assert measured values exactly), and lint stays clean.

**Done when:** a PR with before/after corpus numbers is merged and CI is green.

## 10. RF: what is left

- **sb3 #252** (draft, r7a benches): lab-rod-pickup is red because its 470 kΩ collector-to-base bias pins the base current at audio. The rectification happens, but it shows up in base-emitter voltage, not in collector current. That is a bench design issue, not an engine defect. The redesign: give the base a low audio impedance (divider bias plus a bypassed emitter resistor), keeping the row's intent: an untuned ferrite rod, a local station, an audible programme.
  - Measure the new bench, update EXPECTED.md and provenance with the producer, and get CI green without loosening checks.
  - The clean-room owner confirms whether the original topology is required.
- **Parked engine work.** All of it needs a redesign of how bw-board's RF bands handle strong feedback and radiated impulses:
  - **The squeg's "radio front end error"** (lab-meissner-squegg). About 70 slope corners land in one 16 ns substep (roughly 70× a physical estimate). Two attempts did not qualify:
    - radiating only from untuned coils broke the keyed transmitter in radio-envelope-bands;
    - per-segment radiation still runs away at 2.002 ms.
    - The bench sits in the strong-feedback regime (envelope e-folding in about 1/12 carrier period).
  - **An oscillator band centring on a nearby station:** a 61 nH tank never starts. The broad fix (stop centring when the tank self-oscillates) broke lab-vhf-superhet, lab-mosfet-regen and bw-board's VHF superhet mixing test, so it needs a narrower rule.
  - **Rows not built:** keyed chirp, FM on medium wave, the VHF FM link. Groundwork: a varicap-tuned discrete VHF Colpitts runs steadily.
  - **lab-vhf-tracking-superhet:** still lacks "two images" (the FM IF IC limits fully above 30 µV) and audible clicks between stations. An air-coil click carries almost nothing at 98 MHz unless the engine models spark-fast edges.
  - **Harmonics** (2f/3f) stay not-simulable.
  - **The 21 declined RF claims** were not re-checked.
- **Records:** bw-board `docs/RF-MEISSNER-REFERENCE-2026-11-27.md` (merged as #783), sb3 `docs/RF-DIRECT-CONVERSION-QUALIFICATION.md` (with #266). Branches dropped with recorded reasons: `r11/rf-bias-gm-candidates-20261127`, `r11/rf-meissner-reference-20261127`, `codex/rf-bias-history-2026-11-27`, `r11/eng-solver-speed-on-rf-20261127`.

## 11. Cleanup once tasks 1–4 have landed

- **Delete branches whose content is on main:**
  - `integ/code-runtime-20261127`, `codex/code-worker-ownership-2026-11-27`;
  - `integ/followup-lanes-20261128`;
  - the six `rescue/*-20261127` branches and `audit/circuit-catalog-20261126`;
  - the CrispBASIC recovery/feature branches;
  - LP1's `codex/lp1-*` branches;
  - the `wip/*` snapshots listed above.

  Before each deletion, verify with `git merge-base --is-ancestor` or by patch-id.
- Close draft #1865 once Cowgol is on main.
- In crispbasic, close the duplicate draft PR #1 with a note if it's still open.
- Keep the dropped RF branches; their reasons are referenced from the RF docs.
