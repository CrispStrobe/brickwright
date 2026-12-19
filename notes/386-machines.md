# 386 machines: 386DX on a breadboard and functional PC — notes

Detail for the `386-machines` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Wired lesson checkpoint on 16 December 2026

[Brickwright #2781](https://github.com/CrispStrobe/brickwright/pull/2781)
merged the memory, POST and COM1 lessons. The earlier extracts below
describe the pre-merge state. Continue with the [wired PC tasks](../docs/BREADBOARD-ROADMAP.md#bb-pc)
and [W386 milestones](../docs/TARGET-EMULATOR-PERFORMANCE.md#wired-386dx-breadboard).
Use the edited circuit for each observation. The separate functional PC
remains available for machine-level checks.

## Remaining task detail

Use these conditions with the current plan. The historical notes below retain
the state of the earlier proposals.

- Wire PIC and PIT register accesses and timer output, then qualify interrupt acknowledge and ordered bus ownership changes (W386 milestones).
  *Done when:* the corresponding W386 milestones in docs/TARGET-EMULATOR-PERFORMANCE.md are qualified by lessons running on the edited circuit.
- Compare accelerated wired execution with clock stepping, then drive ISA, DOS and protected-mode exercises from the same edited circuit.
  *Done when:* a parity check between clock-stepped and accelerated runs passes, and ISA/DOS/protected-mode lessons use circuit-driven I/O.
- Adopt the bw-board functional PC worker in Machines/Controller after the pin advances; qualify boot, pause, Stop, reset, keyboard, mouse, debugger stops and floppy export.
  *Done when:* the pin includes the worker and each listed interaction has a passing check on the Machines route.
- Prototype Tiny386 as the functional PC backend and evaluate ao486 (W386-14) as a separate RTL target.
  *Done when:* Sieve/TOPBENCH/Whetstone and DOS/ELKS results for browser and native builds are recorded; ao486 interface, licenses and executable fixture evaluated in notes.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## 386DX on a breadboard and functional PC

The [wired 386DX milestones](../docs/TARGET-EMULATOR-PERFORMANCE.md#wired-386dx-breadboard)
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

The [functional 386 plan](../docs/TARGET-EMULATOR-PERFORMANCE.md#functional-386-performance)
evaluates Tiny386 with one backend owning CPU, memory, virtual time and
devices. Use Sieve, TOPBENCH, Whetstone and live DOS/ELKS interaction to
qualify speed and compatibility. The CPU-only comparison informs the
experiment. ao486 is a separate RTL-based 486 investigation.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## 386 machines

- [ ] **Wired 386DX lessons.** The SRAM/POST and byte-level COM1 suppliers
  have landed and Brickwright's hosted browser acceptance passed. Land
  the app integration, then wire PIC, PIT and ISA. DOS, protected
  mode, and parity between clock-stepped and accelerated execution
  remain open. [Wired 386DX roadmap](../docs/TARGET-EMULATOR-PERFORMANCE.md#wired-386dx-breadboard)
- [ ] **Functional 386 PC.** Adopt the bw-board worker in Machines and
  Controller after the upstream pin advances. Qualify keyboard, mouse,
  debugger stops, and floppy export at slice boundaries. Prototype Tiny386
  on the same functional PC route. Compare throughput,
  responsiveness and hardware-facing behavior across browser and native
  builds. [Tiny386 evaluation](../docs/TARGET-EMULATOR-PERFORMANCE.md#tiny386-native-backend-evaluation)
- [ ] **RTL 486.** Evaluate ao486 as its own target, including the interface,
  source licenses and executable fixture. [W386-14](../docs/TARGET-EMULATOR-PERFORMANCE.md#wired-386dx-breadboard)

## Verification of 19 December 2026

Checked on main `cd11d893e` for the PLAN.md "(verify whether done)" audit.

- 386 debugger pump: done in f76cbc71bb (on main). `wireMachineBench` gives `i8086` and `i80386`
  the same `{wallBudgetMs: 8, maxQuantumNs: 1_000_000}`; the test "all 386 machine benches use the
  capped x86 pump" in `test/i80386-debugger-user-paths.test.mjs` pins it. Moved to HISTORY.md.
