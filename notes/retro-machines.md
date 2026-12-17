# Retro machines: CPC 6128, C64, ZX Spectrum keyboard, Bill Shen computers — notes

Detail for the `retro-machines` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- T-B1: land #2647 (with #2641 and #2638) on main.
  *Done when:* all three are merged into main with green CI (verify whether done).
- T-B2: rebase or close #2639.
  *Done when:* #2639 is rebased and merged, or closed with a reason.
- Complete remaining CPC 6128/C64 tasks T-B3 to T-H2 in docs/RETRO-MACHINES.md.
  *Done when:* each task meets its definition of done in docs/RETRO-MACHINES.md.
- Spectrum TZX and snapshot intake (lanes/2026-12-06-spectrum-picker-tape-snapshot.md).
  *Done when:* the lane's acceptance criteria pass (verify whether done).
- SHEN-0: write the revision-specific Z80ALL behavior/provenance contract from public interface facts, recording ambiguities (fixed upper bank, reset alias) and model limits.
  *Done when:* contract document lists source links, exact revisions, interface facts and resolved-or-refused ambiguities, with no upstream asset intake.
- SHEN-1: implement a functional Z80ALL-compatible engine in bw-board (banked 128 KiB SRAM, 16-bit I/O, video RAM with mutable glyphs, PS/2, VBlank IRQ).
  *Done when:* original positive and negative fixtures pass for banking/reset/ROM disable, text and glyphs, PS/2 and IRQ enable/ack, with no regression in existing Z80 machines.
- SHEN-2: author original bootstrap, monitor and BIOS and add 8-bit CF/ATA so licensed CP/M 2.2 cold-boots from emulated storage.
  *Done when:* reproducible owned firmware cold-boots CP/M; DIR/TYPE/SAVE/COM and read/write/reopen persistence pass; absent/invalid media errors explicit; no host BDOS shortcut used.
- SHEN-3: integrate the qualified bw-board pin into Brickwright Machine Manager, Widgets, Code/ASM/COM loader and bank-aware debugger with EN/DE examples.
  *Done when:* exact pin adopted; screen, input, run/step/reset, disk and snapshot boundaries work; EN/DE examples have browser, native and offline receipts.
- SHEN-4: add bw-board device contracts and bw-circuit-ui rendering for an independently drawn educational Z80ALL circuit and lesson.
  *Done when:* execution derives from wiring; disconnect/rewire of meaningful nets changes behavior or refuses explicitly; functional versus electrical/timing fidelity labelled separately.
- SHEN-5/SHEN-6a–d: qualify Z80ALL expansions and follow-on machines (65ALL, VGA65, VGARC, ZRC512) each under its own revision contract, after claiming separately.
  *Done when:* each machine has its own provenance gate, tests and fidelity label, proven independently of Z80ALL.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Simulated CPC 6128 and C64 with open ROMs — checkpoint 2026-12-11

The CPC 6128 and the C64 run in the browser on our chips fork. They use open ROMs: the Open CPC
firmware with its slot-7 extension ROM, and Pascual's BASIC/KERNAL. Both pass every testable
conformance entry against the original ROMs. CrispBASIC CPC and CrispBASIC Compact run on top.

**Start here:** [docs/RETRO-MACHINES.md](../docs/RETRO-MACHINES.md). It lists the state of every
repository involved, the rules, the test commands and tasks T-B1 to T-H2 with definitions of
done. First is **T-B1**: land #2647 (with #2641 and #2638) on main. Then **T-B2**: rebase or
close #2639.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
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

The [roadmap](retro-machines.md#bill-shen-retrocomputers--independent-compatibility--2026-11-29)
carries phase gates and the follow-on family: **65ALL**, **VGA65**, **VGARC**
and **ZRC512**. Treat each as a separate revision-specific interface contract
under the same no-original-assets rule, rather than assuming that a working
Z80ALL proves the other machines. KIORC/serial expansion and a 512 KiB
Z80ALL variant are later candidates, not initial requirements or evidence.
Existing priorities and lane ownership are unchanged; claim implementation
separately before work starts.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## ZX Spectrum Controller keyboard — 2026-12-06

The keyboard maps supported host punctuation to Spectrum Symbol Shift
chords and respects layout-aware Latin letters. Arrow keys, Alt for Symbol
Shift, and Esc for Break are available. The [headless regression](../test/machine-console-window-blur.test.mjs)
types a BASIC expression through the Controller input path and checks the
result on the current Board pin. TZX and snapshot intake are tracked
separately in [the Spectrum media lane](../lanes/2026-12-06-spectrum-picker-tape-snapshot.md).

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Bill Shen retrocomputers — independent compatibility — 2026-11-29

**Planned, implementation unclaimed.** Owner scope: independently implement
Z80ALL functionality first and an educational circuit where feasible; no exact
reproduction or redistribution of original assets. See [PLAN](retro-machines.md#bill-shen-standalone-retrocomputers--independent-implementation--2026-11-29)
and the [engine roadmap](https://github.com/CrispStrobe/bw-board/blob/master/ROADMAP.md).
Use [Rev3 public interface documentation](https://github.com/Plasmode/Z80ALL/blob/main/Z80ALL_rev3/Memory_and_IO_Map.md)
as factual reference, not a license to import code/designs. Do not promote an
unverified map, original firmware or disk image to a shipped artifact.

| Phase | Scope | Acceptance / evidence |
| --- | --- | --- |
| SHEN-0 | Revision-specific behavior/provenance contract | Original implementation only; record source links, exact revisions, interface facts, ambiguities (especially fixed upper bank/reset alias) and model limits; no upstream asset intake. Resolve ambiguous behavior with independent tests or explicit refusal. |
| SHEN-1 | Functional Z80ALL-compatible engine in bw-board | Native Z80 I/O reaches 16-bit video addresses; bank switches/reset/ROM disable, text and mutable glyphs, PS/2 register semantics and IRQ enable/ack tested with original positive and negative fixtures; no regression to existing Z80 machines. |
| SHEN-2 | Original firmware + 8-bit CF/ATA + real CP/M | Cold boot through emulated storage, reproducible owned bootstrap/BIOS, licensed CP/M with provenance, DIR/TYPE/SAVE/COM and read/write/reopen persistence; absent/invalid media and errors explicit; no host BDOS shortcut represented as board execution. |
| SHEN-3 | Brickwright Machine Manager / Widgets / Code / ASM | Exact qualified bw-board pin, real screen and input, run/step/reset, bank-aware debugger, disk and snapshot boundaries; original EN/DE examples, browser/native and offline receipts; no unsupported feature silently advertised. |
| SHEN-4 | Circuits and reusable parts | bw-board device contracts and bw-circuit-ui rendering/extraction, then independent circuit example and lesson; wiring-derived execution, real changes on disconnected/rewired selects, meaningful refusal; functional and electrical/timing fidelity stated separately. |
| SHEN-5 | Optional Z80ALL expansion | Separate serial/KIORC/RCBus device qualifications; investigate 512 KiB Z80ALL variant and separately licensed RomWBW compatibility without assuming ZRC512 equivalence. |
| SHEN-6a | 65ALL-compatible | Standalone W65C02, its own memory-mapped CPLD/CF/VGA/PS/2 contract and independently authored reset/bootstrap/monitor; existing 6502 core and shared devices where compatible; prove native program, boot and circuit scope independently. |
| SHEN-6b | VGA65-compatible | Minimal standalone 6502 bitmap/VGA machine; independently implement documented CPU-driven scanout and keyboard timing rather than substitute Z80ALL character VRAM; prove display generation, retrace workload and bounded timing. |
| SHEN-6c | VGARC-compatible | Reusable RCBus VGA/PS/2 add-on, revision-specific register/scroll/IRQ behavior and host-bus adapter; prove host interaction independently, then integration with compatible Z80 SBCs. |
| SHEN-6d | ZRC512-compatible | Independent 512 KiB banked Z80/RCBus, CF boot, serial, RTC and other documented peripherals in stages; qualify ROM-less RomWBW only against an audited, separately admissible build or lawful local media; eventually combine with VGARC. |

Follow-on references: [Bill Shen's project index](https://retrobrewcomputers.org/doku.php?id=builderpages:plasmo:start),
[65ALL Rev1](https://www.retrobrewcomputers.org/doku.php?id=builderpages:plasmo:65all:65all_r1),
[VGA65 discussion](https://groups.google.com/g/retro-comp/c/NlLsPXgX550/m/FcOhpmznAgAJ),
[VGARC](https://www.retrobrewcomputers.org/doku.php?id=builderpages:plasmo:vgarc),
[ZRC512](https://www.retrobrewcomputers.org/doku.php?id=builderpages:plasmo:zrc512:zrc512home).
The follow-on order is provisional; the shared video/storage/keyboard/bus
contracts should reduce duplication, not erase differences. Each has its own
revision, legal/provenance gate, tests, qualification and honest fidelity
label. No original schematics, Gerbers, CPLD/ROM/monitor binaries or sources,
disk images, fonts or artwork are admitted by this plan; no automated fetch or
redistribution. Local user-supplied media is optional and non-bundled.
No feature, asset, release or implementation lane is qualified by this
documentation decision.
