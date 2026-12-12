# LLVM-04: first CrispLLVM compiler route (C → freestanding WASM)

- Owner: Claude (session for the LLVM roadmap; supplier work in CrispStrobe/CrispLLVM).
- Status: Integrated for the v0.4.0 profiles below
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

## Integration on current main

The combined branch preserves the history of #2642, #2649, #2659–#2662 and
#2674–#2678. It replaces the earlier v0.1.0–v0.3.0 pins with the single
v0.4.0 release. The #2609 hold ended when that work landed.
See the [roadmap](../docs/LLVM-WASM-ROADMAP.md#repeat-the-application-checks)
for the checks and the [compiler workflows](../docs/COMPILER-WORKFLOWS.md)
for use in Code. Supplier evidence and application support remain separate.
