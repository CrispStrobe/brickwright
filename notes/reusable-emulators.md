# Reusable emulator packages — notes

Detail for the `reusable-emulators` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.
The full plan is [docs/REUSABLE-EMULATORS.md](../docs/REUSABLE-EMULATORS.md).

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Reusable emulators for external projects

The [reusable emulator package plan](../docs/REUSABLE-EMULATORS.md) inventories
the existing CPUs, machines and reusable peripherals. Pilot the CPU API and
headless CLI with 6502/65C02, then Z80. Build the first full PC player on the
existing x86 worker, and test the same package in Brickwright. Use an existing
supplier repository until an independent release boundary is proven. Audit
licenses and contributions before applying MPL 2.0 to new packages.

<!-- added to PLAN.md on main later on 2026-12-15, moved here verbatim -->
- **EMBED-5.** Define the versioned ESM/TypeScript API, CLI and browser
  worker. Qualify W65C02 and NMOS 6502 first, then Z80. Done when an external
  consumer and Brickwright use the same release and pass the same fixture.
- **EMBED-6/7.** Qualify standalone Node/V8 and Deno deliverables, then
  measure Bun/JavaScriptCore and QuickJS on the same fixtures. Done when
  runtime choice is backed by guest parity, size, startup, steady throughput
  and clean-target runs.
- **EMBED-8.** Evaluate Porffor's native AOT path with the unchanged 6502
  and Z80 cores. Done when the generated C is reproducible and the compiled
  fixture matches the reference CPU and bus traces on every advertised target.
- **EMBED-9.** Package the embeddable player and release platform binaries.
  Done when the shared session API drives both standalone and Brickwright
  surfaces, and each installer passes signed release and clean-machine checks.
- **EMBED-10.** Qualify the functional x86 worker and runtime choices with
  real guests. Done when repeated FreeDOS, TOPBENCH and Whetstone runs agree
  on guest outcomes and provide valid baseline and candidate comparisons.

See the [acceptance matrix](../docs/REUSABLE-EMULATORS.md#standalone-package-and-runtime-roadmap)
for the scope, license checks and packaging targets for each task.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Reusable emulator packages

- [ ] **EMBED-0.** Inventory file provenance, supplier ownership and media
  redistribution terms. Define versioned CPU and machine API boundaries.
- [ ] **EMBED-1.** Publish a reusable 6502/65C02 package candidate and qualify
  an external CLI and one Brickwright consumer against the same artifact.
- [ ] **EMBED-2.** Add Z80 and package CP/M and Spectrum profiles separately
  from the CPU. Admit the cycle backend as its own capability.
- [ ] **EMBED-3.** Ship a standalone x86 PC runner and embeddable screen
  using the same functional worker as Brickwright.
- [ ] **EMBED-4.** Package CARDIAC, CP1 and Microtronic trainers, circuit
  simulation and authoring, then the RV32 machine and MCU adapter contracts.

<!-- the next items were added to ROADMAP.md on main later on 2026-12-15 -->
- [ ] **EMBED-5.** Release a shared ESM API, CLI and browser worker with
  external and Brickwright parity fixtures.
- [ ] **EMBED-6.** Qualify Node/V8 and Deno binaries on macOS, Linux and
  Windows with no separately installed runtime.
- [ ] **EMBED-7.** Benchmark Bun and QuickJS with matching workloads and
  audit their distribution dependencies.
- [ ] **EMBED-8.** Qualify Porffor native builds for standalone 6502/65C02
  and Z80 after conformance and bus-trace parity.
- [ ] **EMBED-9.** Ship the browser player and Tauri installers, then qualify
  additional desktop architectures and mobile builds separately.
- [ ] **EMBED-10.** Compare real x86 guests across runtime candidates.
  FreeDOS functional parity is recorded. Repeat timing comparisons on a quiet
  host and add TOPBENCH and Whetstone before changing the default.

See the [candidate inventory and release criteria](../docs/REUSABLE-EMULATORS.md).

