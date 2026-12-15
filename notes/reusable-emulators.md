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

See the [candidate inventory and release criteria](../docs/REUSABLE-EMULATORS.md).

