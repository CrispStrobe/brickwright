# LLVM-04: first CrispLLVM compiler route (C → freestanding WASM)

- Owner: Claude (session for the LLVM roadmap; supplier work in CrispStrobe/CrispLLVM).
- Status: Active
- Base: `b53b560ff7f81219c035a19d46737f5953414929` (integration PR #2609; work stacks on it under the merge hold).
- Branch / PR: `feat/llvm-04-c-wasm-route`, PR stacked on #2609.
- Worktree: an isolated clone on the VPS.
- Roadmap: [docs/LLVM-WASM-ROADMAP.md](../docs/LLVM-WASM-ROADMAP.md) LLVM-04 (PR #2642).
- Scope: the CrispLLVM pack as an optional runtime package (inventory entry,
  install/inspect/remove through the existing cache machinery, `sw.js` retained
  cache), a new `src/lib/llvm-wasm/` adapter, a C → freestanding-WASM route row in
  `bw-matrix/code-languages.js` / `compiler-routes.js`, compile/Stop/run wiring in
  `pseudocode-importer.jsx` limited to that route, Clang diagnostics as located
  Problems rows (through the existing Problems model, no change to its ownership),
  an optional package-identity field in the code document record, tracked mirrors,
  focused unit tests and one browser journey.
- Extended 2026-12-10 to the Brickwright half of LLVM-05: a `llvm-rv32` C row for
  the RV32 console (device riscv32) compiling with the pack's `riscv32-console`
  profile and booting through the existing RV32 image path (`bw-asm-rom-ready`),
  on branch `feat/llvm-05-rv32-route` stacked on the LLVM-04 branch.
- Extended 2026-12-10 to the Brickwright half of LLVM-07: a `llvm-avr` C row on
  ATmega328P boards (Uno, Nano, bare 328P) delivering the pack's Intel HEX through
  the existing sketch hand-off (`runSketchOnAvr('llvm')`), on branch
  `feat/llvm-07-avr-route` stacked on the LLVM-05 branch. (This extension was
  recorded after that branch's first commit; no other lane touches these paths.)
- Extended 2026-12-10 to the Brickwright half of LLVM-12's first slice: a
  `llvm-wasi` C row (no device) compiling with the pack's `wasm32-wasi-console`
  profile and running the program with the adapter's `runWasiInWorker` (streamed
  output, Stop, time limit), on branch `feat/llvm-12-wasi-route` stacked on the
  LLVM-07 branch.
- Extended 2026-12-10 to the Brickwright half of LLVM-06 and LLVM-08b:
  a `llvm-stm32` C row (no project device; the F103 is a LabWired chip, not a
  code device) that compiles with the pack's `stm32f103-console` profile and
  hands the ELF to the Debug panel's LabWired chip path (`labwiredChip:
  'stm32f103'`), and a compiled-CrispBASIC profile through the WASI console,
  on `feat/llvm-12-wasi-route` and `feat/llvm-06-stm32-route`. No new device,
  capability or engine mapping.
- Extended 2026-12-10 to the Brickwright half of LLVM-13 (IDE-03): a
  lazily loaded `crispllvm-c` completion provider in the existing
  language-service interface, active only for C on a Clang route, using the
  installed pack's `operation: 'complete'` (CrispLLVM adapter 0.5.0+); it never
  installs anything. Recorded after the provider was written locally on
  `feat/llvm-12-wasi-route` and before it was pushed. No change to the
  language-service session, CodeMirror binding or other providers.
- Excludes: the Problems model and panel, language services, the language matrix
  UI, SDCC and every other compiler route, CrispLLVM itself, project tabs (IDE-07).
- Coordination: any change needed inside `code-problems.js` or the IDE session
  modules is a small hook proposed to their Codex lanes, not taken over here.

## Checkpoint 2026-12-11 — start here

**State.** All work is pushed. Nothing is uncommitted. The supplier side is in CrispStrobe/CrispLLVM; its `PLAN.md` checkpoint lists T1–T8.

| PR | Branch (base) | Content | State |
| --- | --- | --- | --- |
| #2649 | `feat/llvm-04-c-wasm-route` (`integrate/main-green-20261209`) | LLVM-04: C → freestanding WASM. Pack v0.1.0 pinned. Install/inspect/remove, Problems, Stop, `llvm` document field, docs in `docs/COMPILER-WORKFLOWS.md`. | Draft. Source checks green after the i18n/gate-coverage fixes, except `production`, which fails identically on #2609's head (pre-existing). The `ci:build` site runs were cancelled in the queue twice. `scripts/verify-llvm-route.mjs --built` PASSes locally. |
| #2659 | `feat/llvm-05-rv32-route` (#2649) | **Pins CrispLLVM v0.2.0** (manifest `50b69d58…`). LLVM-05 RV32 picker option `llvm`. | Draft. RV32 journey PASS locally. |
| #2660 | `feat/llvm-07-avr-route` (#2659) | LLVM-07: "Clang · ATmega328P" for Uno/Nano/328P. | Draft. Uno journey PASS locally. |
| #2661 | `feat/llvm-12-wasi-route` (#2660) | LLVM-12 C console (WASI, streamed, Stop); LLVM-08b compiled CrispBASIC; LLVM-13 `crispllvm-c` completion provider (inactive until adapter 0.5.0 is pinned). | Draft. C console and compiled-BASIC journeys PASS locally. |
| #2662 | `feat/llvm-06-stm32-route` (#2661) | LLVM-06: "Clang · STM32F103 Blue Pill (LabWired)", ELF to the Debug panel's LabWired chip path. | Draft. Hidden until CrispLLVM v0.3.0 is pinned. |

**Fix found by the browser journey, on all branches:** run choices are keyed by the Run button's test id, not the matrix route id. Each LLVM profile declares its `action`. Without this, a saved Clang document reopened on the first route.

**How to resume locally** (details in memory `bw-local-gui-build-and-journeys`):
1. Run `node scripts/integrate.mjs`.
2. Run `cd packages/scratch-gui && NODE_OPTIONS=--max-old-space-size=4096 node_modules/.bin/webpack`. Do not use `npm run build:gui`: `~/.npm` is a dangling symlink on this box.
3. Run `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/mnt/volume1/tmp/claude-1000/pw-browsers/chromium-1255/chrome-linux64/chrome node scripts/verify-llvm-route.mjs --built`. `LLVM_ROUTE_TRACE=1` prints step traces.
4. Before pushing, run `node scripts/test-source.mjs` **and** the repo-wide gates: `test/i18n-no-hardcoded-strings.test.mjs` and `test/gate-coverage.test.mjs`. File-name test subsets miss these.

Notes on the local run:
- `pico-logo-package.test.mjs` fails locally only because of this worktree's file modes (0664 vs 0644).
- After editing `overlay/`, keep `packages/` mirrors equal (`node scripts/check-mirrors.mjs`).
- After route changes, regenerate the matrix: `npm run gen:matrix`.

### Next tasks (in order)

| ID | Task | Definition of done |
| --- | --- | --- |
| **B1** | Get #2649 through CI: re-add `ci:build` when the queue allows, and keep the stack merged forward after any base change. | `Build (permissive base)` is green on #2649's head. Every other check is green, or failing identically on #2609's head (state the run ids in a PR comment). |
| **B2** | After #2609 lands (merge hold lifted): merge #2649, then retarget each stacked PR to `main` in order (#2659 → #2660 → #2661 → #2662), merging forward between steps. | Each PR merged with green checks, and `main` contains all five. The lane file's status is set to Done for LLVM-04/05/07/12/08b. |
| **B3** | Pin **CrispLLVM v0.3.0** (after supplier T1) on `feat/llvm-06-stm32-route`: `node scripts/pin-crispllvm-release.mjs v0.3.0 --write`, then `node scripts/generate-runtime-package-inventory.mjs` and `npm run gen:matrix`. | The record lists 5 targets including `stm32f103-console`. The Pages and release manifests are identical. Related tests are green. In a local build, `verify-llvm-route.mjs --built` passes every section **including LLVM-06 STM32F103** ("f103 says 42" in the Controller terminal). |
| **B4** | LLVM-13 in the app: once v0.3.0 (adapter 0.5.0) is pinned, add a journey step: type `sca` in a Clang C document and accept the completion. | The completion list shows `scale` from the document's own `calc.h`-style declaration. Accepting inserts it. An edit while the request is pending drops the stale reply (language-service `isCurrent`). The journey passes locally. |
| **B5** | LLVM-14 in the app (bw-board + Debug panel; needs its own lane claim): build STM32 programs with `debug: true` and bind LabWired's DWARF API (`source_line_to_pc`, `set_breakpoints`, `frame_variables`, `step_source_line`) to Code-tab breakpoints. | An authored C loop stops on a gutter breakpoint, steps, and shows one local's value. Edited source invalidates the bindings. Covered by a browser journey. |
| **B6** | C++ in the app (after B3): a C++ console route on the pack's `wasm32-wasi-console` profile (`.cpp` units), with the profile's limits stated in the UI (no exceptions/RTTI/std library). | A C++ example runs with streamed output. A `throw` or `<vector>` is a located Problem. The journey passes. |
| **B7** | Consumer qualifying runs (owned by each consumer repo): CrispBASIC (LLVM-08b), CrispLib (LLVM-08a), CrispLogo (LLVM-08c) against the released pack, using the supplier probes in CrispLLVM `tests/consumers/`. | Each consumer repo records a receipt with the pack version and manifest sha. |
| B8 | `production` (CrispBASIC native and WASM runtimes) fails on #2609's head as well: hand it to #2609's owner. Not this lane's to fix. | Noted on #2609, or fixed there. |
