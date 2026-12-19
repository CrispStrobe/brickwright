# Build computers and instruments on breadboards

This is the delivery plan for Circuit, Code, Controller and Debugger. Start with
three builds that reuse the installed engine. Each numbered row is an open task. The last column
is its definition of done (DoD), in addition to the [release checks](#release-checks).
Phases order work within this roadmap. They do not change unrelated release priorities.

| Phase | First useful result | Depends on |
|---|---|---|
| P0 | Stack and CALL/RET, a W65C02 playing and drawing a note, a Z80 text terminal | Existing examples, checked parts and the current decoders |
| P1 | Swappable Z80 cards, matrix and tile displays, a programmer that supplies a boot ROM | P0 fixtures for the relevant bus |
| P2 | 68000 and ELF computers, 8088 instrumentation, discrete VGA and linked machines | Selectable cards, input and capture contracts as needed |
| P3 | Programmable TTL trainer, banked machines, compiled programs and signal processing | Verified memory, stack, timing and I/O paths |
| P4 | Discrete video computers, historical expansions, RV32I and HDL comparison | Reference traces and a qualified digital execution path |
| Parallel | [Wired 386DX](#bb-pc) interrupts, ISA, boot and parity | Existing POST and COM1 lessons |

## Ownership and dependencies

Follow the task IDs across repositories. Take only the prerequisites for the
selected build. The engine can test control signals before the final artwork
exists. A physical layout needs both the agreed model and the correct footprint.

| Topic | [bw-parts](https://github.com/CrispStrobe/cw-parts/blob/main/docs/BREADBOARD-ROADMAP.md) | [bw-board](https://github.com/CrispStrobe/cw-board/blob/master/docs/BREADBOARD-ROADMAP.md) | [bw-circuit-ui](https://github.com/CrispStrobe/cw-circuit-ui/blob/master/docs/BREADBOARD-ROADMAP.md) |
|---|---|---|---|
| [Shared infrastructure](#bb-base) | PART-01, 05 | ENG-01–05 | UI-02, 05, 09–10 |
| [TTL trainer](#bb-ttl) | PART-02, 14 | ENG-06–10 | UI-01, 14 |
| [Music workstation](#bb-music) | PART-03 | ENG-11 | UI-03 |
| [Z80](#bb-z80) | PART-04–06 | ENG-12–15 | UI-04, 06 |
| [Video](#bb-video) | PART-07, 17 | ENG-16–18 | UI-07, 13, 16 |
| [PC hardware](#bb-pc) | PART-09–11 | ENG-19–22 | UI-12, 20 |
| [Processor families](#bb-cpu) | PART-12, 15–16 | ENG-23–30 | UI-11, 15, 18 |
| [Laboratory projects](#bb-lab) | PART-08, 13, 17 | ENG-31–37 | UI-08, 10, 17–18 |
| [Logic to FPGA](#bb-fpga) | PART-17 | ENG-38–39 | UI-16, 18–19 |

Numbers in each supplier column share its task prefix. The parts repository
supplies geometry and pin identities. The engine supplies
behavior and diagnostics. The editor owns placement, instruments and generators.
Author shared gallery examples in [sb3-creator](https://github.com/CrispStrobe/sb3-creator/tree/main/examples)
and [sync them](CIRCUIT-EXAMPLE-AUTHORING.md) to Brickwright. Keep the ROM,
lesson, source profile, project state and installed-app checks together here
or in the referenced example source, according to their existing ownership.

## BB-BASE

### Shared simulation and wiring requirements

A **functional machine** has a configured map. A **wired machine** derives
behavior from the edited circuit. Within Circuit, identify electrical solving,
clocked digital logic and accelerated execution separately. Report which
pins participate, whether time is instruction-, frame- or edge-based, and
whether a reading is a voltage, logic state or rendered sample. Preserve the
[existing manifest choices](TARGET-EMULATOR-PERFORMANCE.md#execution-modes-in-machine-manifests).

| Task | Scope and prerequisite | Done when |
|---|---|---|
| BASE-01 · P0 ✅ | Publish the mapping between example, program, model and observations for TTL-01, MUSIC-01 and Z80-01. | Each fixture names installed revisions, reset state, measured result, changed wire and expected failure. A stale ROM or unsupported mode cannot display an earlier success. |
| BASE-02 · P1 ✅ | Surface decoded memory and port maps from ENG-01 and UI-02. | Selecting a conflict reveals its address, active devices and nets. Editing the decoder invalidates the run and changes the next map. Read and write sharing works where legal. |
| BASE-03 · P1 | Save and reuse modules after PART-05, ENG-02 and UI-05. | Two instances have independent state. Unplug, undo and project reload preserve pin order and probe identities. The equivalent flat drawing gives the same trace. |
| BASE-04 · P2 | Run two machines on one timeline with ENG-03 and UI-10. | Two different clock rates exchange a request and reply at three slice sizes. Pause, reset, Stop and replay preserve event order. Removing the link prevents delivery. |
| BASE-05 · P1–P2 ✅ | Bind audio and video instruments to ENG-04. | Captured samples and frames have timestamps and a source. Removing the input silences audio or loses sync. A register-rendered frame cannot satisfy a wire-level measurement. Complete: `bw-board` `751f071d` ENG-04 `SignalCapture`/`captureAudioBus` records timestamped audio chunks and video frame metadata with source, rendering class, gaps, active bounds, sync-loss invalidation, disconnect clearing and refusal of register-rendered sources for wire-level measurement (`test/signal-capture.test.mjs`); `bw-circuit-ui` `07d76354` adds `src/model/signal-instruments.js` and binds the live ScopePanel audio instrument (`scope:<net>`, analogue wire-level source, timestamped chunks, disconnect on channel/source removal, visible capture metadata) and VdpScreen video instrument (register-rendered frames with source/timestamps, invalid-frame sync loss and unmount disconnect; `requireWire` refuses register frames) with unit tests and a Chromium VdpScreen capture test. |
| BASE-06 · P1 pilot ✅, P4 expansion open | Compare ENG-05 with reference stepping for a stack, a raster and a large computer as each becomes available. | Identical stimuli yield matching ordered writes, waits, outputs and faults. Publish workload, device, throughput, memory, Stop latency and parity bounds. Only offer acceleration for the verified subset. Complete P1 pilot: `bw-board` `31c99ca9` adds `scripts/lib/breadboard-execution-parity.mjs`, `scripts/execution-parity-report.mjs` and `test/execution-parity.test.mjs` comparing stack (W65C02+VIA T1 nested JSR/PHA/PLA WAI), raster (W65C02+TMS9918A VDP text/VBLANK) and large computer (Harris 80C286 interrupt workload on compiled/scheduled/staged-journal/packed/drive-layout backend) against explicit reference stepping with exact ordered events/writes/waits, final state/frame digest and fault parity (`FLOATING`, `CONTENTION`); nextWake veto and compiled-backend opt-in refuse unverified acceleration; the published receipt is `bw-board/docs/BREADBOARD-EXECUTION-PARITY.md` (stack 4759→92 steps, raster 83134→94 steps, large computer 3348 clocks, 135 ordered bus completions, observed wall/memory/Stop latency). P4 expansion remains open. |

## BB-TTL

### From the stack to a programmable 8-bit computer

Start from [the two logic ladders](https://github.com/CrispStrobe/cw-circuit-ui/blob/master/docs/LADDERS.md).
The [eight-bit machine](../overlay/scratch-gui/examples/pc118-eight-bit-machine/intro.md)
still has a four-bit address path. Preserve its 100 + 100 demonstration.
Keep the stack, flags and microcode visible between clock edges.

| Task | Scope and prerequisite | Done when |
|---|---|---|
| TTL-01 · P0 ✅ | After PART-02 and ENG-06, use UI-01 to publish c14 as `pc115-the-stack`. | All 16 counter pins seat correctly. Push two values, pop in reverse order, check wrap and reset, then break one count clock and identify the wrong pointer. |
| TTL-02 · P0 ✅ | Publish c15 as `pc116-call-and-return` after TTL-01 and ENG-07. | Nested calls restore both return addresses and stack depth. Flipping one control bit breaks the return. The generator and synchronized examples retain pc117 and pc118. |
| TTL-03 · P3 | Combine pc113 branches, pc114 flags, pc117 control ROM and pc118 datapath with TTL-02. | Single-step and free run agree on carry, zero, sign and overflow for boundary vectors. Branches take both paths and a nested subroutine returns. |
| TTL-04 · P3 | Specify operand extension and grow to 256 addressable bytes, then 16-bit addresses and external SRAM. | The first board reaches byte 255. Its successor distinguishes `$00FF`, `$0100` and the top populated address. An open high line causes visible aliasing or a diagnosis. |
| TTL-05 · P3 | Add keyboard, character display, timer, IRQ, mapped graphics and sound in separate circuits after TTL-04. | A key prints once. A masked tick leaves state alone. An enabled tick updates one pixel and one note and returns to the saved PC. Cutting IRQ suppresses service. |
| TTL-06 · P3 | Freeze the teaching ISA, write an assembler and connect the debugger to ENG-10. | Labels, forward branches, invalid operands and overflow have tests. Compare emitted bytes with hand encoding. Break on a source line and step through the corresponding microinstructions without changing state on inspection. |
| TTL-07 · P3 | Define the calling convention and implement a small CrispBASIC or Cowgol backend after TTL-06. | A compiled loop calls a subroutine, passes arguments and writes the expected display bytes on the drawn machine. Check stack balance, code size and a rejected unsupported construct. |

## BB-MUSIC

### W65C02 music workstation

Use [the existing video lesson](../overlay/scratch-gui/examples/eater6502-vdp-hello/intro.md)
and [AY decoder fixture](https://github.com/CrispStrobe/cw-board/blob/master/test/m6502-extract-ay.test.mjs)
as starting points. The following is a **new map**. It differs from the Eater
serial and Aurora benches. Preserve those configurations.

| Range | Intended use |
|---|---|
| `$0000–$3FFF` | 16 KiB RAM |
| `$4000–$5FFF` | AY-3-8912 with register select at `$4000` and data write at `$4001` |
| `$6000–$6FFF` | TMS9918 data at `$6000` and control at `$6001` |
| `$7000–$7FFF` | W65C22 VIA with register selects on A0–A3 |
| `$8000–$FFFF` | 32 KiB ROM including reset vector |

| Task | Scope and prerequisite | Done when |
|---|---|---|
| MUSIC-01 · P0 ✅ | Recreate the combined ENG-11 fixture, seat it with PART-03 and expose it via UI-03. | From reset at 1 MHz, a bounded 11,000-step run produces VIA B `$55`, varying PCM and one 13-pixel note. Check the measured period against the declared model. Moving MODE to A1 diagnoses A0. Complete: `bw-board/test/m6502-music-workstation.test.mjs` measures the reset fixture and A0/MODE refusal, `sb3-creator` ships the seated `w65c02-music-workstation` example with its generated ROM and lesson, and `docs/BREADBOARD-FIXTURES.md` maps the fixture. |
| MUSIC-02 · P0 ✅ | Turn the tone into a VIA-scanned piano. | Press, hold, release and simultaneous keys produce the expected sequence of note-on and note-off events. A missing row changes only the relevant keys. |
| MUSIC-03 · P1 ✅ | Add three voices, mixer noise and envelopes after MUSIC-02. | Solo and mute each voice independently, compare the envelope and noise trace with a reference, then verify reset silences playback. |
| MUSIC-04 · P1 ✅ | Display a score, add a pattern sequencer and make a tracker row editable. | Save a four-bar pattern, change one note and replay it. Only the expected step changes in the display and audio trace. Reopening retains the edit and tempo. Complete: `bw-board/src/ay-pattern.js` is a four-bar × 16-step AY-3-8912 tracker with note-to-period conversion, deterministic per-step PCM/Hz replay trace and JSON save/reopen; `test/ay-pattern.test.mjs` proves editing one cell changes only that step's display row, trace metadata and samples while tempo/note survive reload. `bw-circuit-ui` `AyFace` shows the score and editable tracker, saves edits + tempo to localStorage and replays the trace; `test/ay-face.test.js` covers the edit, replay comparison and reopen in a real browser. |
| MUSIC-05 · P1–P3 ✅ | Publish assembly first, then C via LLVM-MOS and CrispBASIC as each target supports this map. | Each advertised profile rebuilds edited source, uses the right vectors and agrees on an ordered sequence of register writes. Unavailable profiles give an actionable reason. Complete: `w65c02-music-workstation/profiles.json` advertises rebuildable `blocks` (`program.bw`), `c-cc65` (`program.c`) and `asm-ca65` (`main.s` + `rom.cfg`); `test/music-workstation-profiles.test.mjs` rebuilds all three with reset/IRQ/NMI vectors at `$8000`, proves boot + key press/release produce the identical ordered 62-write AY/VDP/VIA trace, and edits each source to change only the intended AY R0 write. `c-llvm-mos` names the optional Toolchains pack and `crispbasic` names the missing AY/TMS9918A/W65C22 primitives, both pointing to available routes. |

For a reproducible MUSIC-01 fixture, use AY registers 0, 1, 7 and 8 with
values 71, 0, 62 and 15 respectively. On the TMS9918 select text mode with registers 1, 2, 4 and 7 set to
`D0 00 01 F1` in hex. Set the name table to
zero, place character 1 in its first cell and load its eight rows at `$0808`
in video RAM with `10 18 14 10 10 70 70 00` in hex. The initial engine probe
tested address selection. Keep full strobe timing and analogue audio validation
separate.

## BB-Z80

### Text computer and modular backplane

| Task | Scope and prerequisite | Done when |
|---|---|---|
| Z80-01 · P0 ✅ | Extend [z80-bench](../overlay/scratch-gui/examples/z80-bench/intro.md) with an MC6845, a redistributable font and shared RAM. | `OUT` to `$00/$01` programs 40 columns. Writing `$41` to `$F000` displays a legible A in a 320 × 200 frame. Serial still works. Disconnecting `/CS` names the missing connection. Complete: `bw-board/test/z80-text-terminal.test.mjs` verifies the 40-column CRTC frame with the FUNSCII A, shared RAM, serial K and the named `/CS` refusal; `sb3-creator` ships the seated `z80-text-terminal` example with its ROM and lesson. |
| Z80-02 · P0 ✅ | Add a PS/2 capture interface and a BASIC terminal after Z80-01. | With a separately selected keyboard buffer, a scanned key appears once. A program entered at the keyboard prints 42. A cut data-available line prevents input. Verify the BASIC image runs on this map. Complete: `kbd1.da` is wired through a spare inverter gate to Z80 `/INT`; the Z80 adapter bridge requires DA and consumes each captured byte once, cutting DA blocks input, and BBC BASIC runs on the extracted CRTC/PS-2-buffer/ACIA I/O map with `10 PRINT 6*7` / `RUN` entered over the PS/2 keyboard printing `42` on the CRTC screen. |
| Z80-03 · P1 | After BASE-03, split clock, CPU, ROM, RAM, serial and parallel I/O into interchangeable RC2014-style cards. | Two card orders boot the same ROM. An IN buffer and OUT latch share a port by direction. Removing RAM or duplicating a write select produces the expected fault. |
| Z80-04 · P1 ✅ | Add TMS9918 extraction and port aliases with ENG-14 and UI-06. | A select covering `$80–$FF` conflicts at `$98`. Move ACIA `/CS2` from ground to A4, retain `$80/$81`, then write `$5A` through `$98/$99` into VRAM on the edited bench. Confirm the full read/write mask and the interrupt path. Complete: `bw-board/test/z80-vdp-extract.test.mjs` covers the `$98` conflict, ACIA `/CS2` on A4 releasing `$98-$9F` while retaining `$80-$8F`, all four VDP aliases writing VRAM and ACIA aliases reaching serial, and the TMS9918 VBLANK VDP IE interrupt path servicing the Z80 IM 1 handler repeatedly then suppressing service when IE is cleared. (UI-06 modular backplane remains its own supplier task.) |
| Z80-05 · P1–P3 | Add a CTC timer, AY sound, then banked memory and removable storage to Z80-03. | A timer controls a melody. Save it, switch banks, reset and restore it from the card. Missing cards fail individually. Record any shared work with [the Z80ALL plan](../notes/retro-machines.md). |

The initial Z80 probe checked the ACIA conflict in **extraction** with a
two-port test select. The TMS9918 write used a **configured** port pair.
Z80-04 joins those paths. Decode the CRTC and keyboard separately before
combining them. The simple A7 split of the first text fixture occupies the
whole low half of port space.

## BB-EXAMPLES

### Executable gallery examples, faces and controller widgets

The seeded P0 gallery entries (`pc115-the-stack`, `w65c02-music-workstation`,
`z80-text-terminal`) ship seated circuits, lessons, generated ROMs and tests.
The two computer entries ship executable blocks workspaces, generated C/ROM
pipelines, source profiles, live controller widgets, matching editor faces and
block/code transpilation round-trips under EX-01–EX-04.

| Task | Scope and prerequisite | Done when |
|---|---|---|
| EX-01 · P1 ✅ | Make `z80-text-terminal` executable from Code/Blocks with a `DEVICE Z80` program and block-extension primitives for the MC6850, MC6845, 74HC244 and PS/2 port window. | Editing the Blocks program regenerates ROM/register writes; blocks→C→pseudocode→blocks preserves the ACIA `K`, CRTC 40-column geometry and PS/2 poll; unsupported constructs give actionable reasons. Complete: `CHIP <name> = MC6845/MC6850/74HC244 IN buffer AT PORT $xxxx` parses, `write crtc/acia/memory` and `read input buffer/memory` primitives emit C and round-trip with refusal warnings/refusals for missing or misplaced hardware, `z80-text-terminal/program.bw` is executable with kind `full`, and `scripts/build-block-roms.mjs` generates the committed ROM via SDCC; the native toolchain gate verifies the image and boots it on the extracted bench. |
| EX-02 · P1 ✅ | Make `w65c02-music-workstation` executable from Code/Blocks with `DEVICE EATER6502` primitives for VIA, TMS9918 and AY-3-8912. | Edited Blocks/C source regenerates the reset sequence (VIA B `$55`, 13-pixel note, PA key scan, AY tone retune); round-trip blocks↔C↔pseudocode and unsupported constructs are tested. Complete: `CHIP <name> = AY38912 AT $xxxx` parses, `write ay/vdp/via` and `read via port a` primitives emit C and round-trip with refusal warnings/refusals for missing or misplaced hardware, `w65c02-music-workstation/program.bw` is executable with kind `full`, and `scripts/build-block-roms.mjs` generates the committed ROM via cc65; the native toolchain gate verifies the image and boots it on the extracted workstation (VIA $55, 13-pixel glyph, keyed AY retune). |
| EX-03 · P1 ✅ | Add live controller widgets and matching circuit-editor faces for the music and Z80 terminals. | Controller widgets show live AY voices/registers, VIA B/keys and CRTC terminal/PS2 state instead of a static hint; they bind inputs/outputs, work in EN/DE and have browser tests; faces label machine audio separately from probe voltage and show missing-font state. Complete: live AY voices/registers and VIA B `audio` widget, live VIA key/port-B and CRTC geometry/frame/PS-2 `status` widgets, the AY/VIA/CRTC faces and the AY editor face are in; `test/controller-widgets-browser.test.mjs` drives the real `ControllerPanel` in Chromium through live voice/VIA/status updates and EN/DE chrome, AyFace has a browser test for live updates and machine-audio-vs-probe labels, VdpScreen's missing-font browser regression passes, and React tests cover both controller widget faces plus GUI polling/teardown. |
| EX-04 · P1 ✅ | Publish complete source profiles and regenerate artifacts for both computer examples. | Each example ships executable `program.bw`, source profile (assembly/C/CrispBASIC where supported), `controller.json` widgets, ROM hash checked against its generator, and all observations/limits in `EXPECTED.md`. Complete: `z80-text-terminal` ships `main.s` and `w65c02-music-workstation` ships `program.c`; `build-block-roms.mjs --check` and the native `machine-roms-boot` gate keep ROMs fresh, fixture SHA-256s and `EXPECTED.md` observations are current, and controller widgets are declared in both faceplates. |

## BB-VIDEO

### From a matrix to a graphics accelerator

Run each circuit on its own first. Use the same input pattern when plugging
it into the trainer. Compare captured signals with a rendered reference only
at the fidelity the circuit supports.

| Task | Scope and prerequisite | Done when |
|---|---|---|
| VID-01 · P1 ✅ | Clock a 74LS161 with a 555. Use a 74HC138 for active-low column selection and a 28C256 for row data. | All eight columns light individually. At 1/8 duty the complete 8×8 pattern remains visible. Switching the ROM bank animates it and an address swap permutes the expected columns. Complete: `bw-board/test/vid01-discrete-matrix.test.mjs` wires a 555 R/C astable (R1=R2=10 kΩ, C=100 nF, ~481 Hz) to 74LS161/74HC138/28C256/8×8-matrix, verifies exactly one active-low column at each of all eight scan positions, integrates a full 8×8 glyph to ~0.125 brightness at 1/8 duty (and the matrix model now keeps 1/8-duty pixels at visible dim level 1), switches A8/A9 ROM banks through three distinct animation frames plus an all-on frame, and swaps Q0/Q1 into the 74HC138 to permute the lit columns exactly. |
| VID-02 · P1 ✅ | Add glyph ROM and shift register to VID-01. Extend Z80-01 with observable MC6845 scan addressing and a monochrome terminal. | A known character yields the expected serial bit order. Changing one glyph row changes every instance. Display start and cursor addressing work at the first and last cells. Complete: `bw-board/test/vid02-glyph-shift-terminal.test.mjs` loads a 28C256 glyph ROM into a 74HC165 and proves D7..D0 MSB-first serial order plus a single-row edit changing only that row's stream; MC6845 now exposes `displayAddress`/`scanCell` MA/RA/glyph/cursor bits used by `z80-debug` `peripheralState('crtc')` (`firstCellAddr`, `lastCellAddr`, `scanRow`), and tests cover a glyph-row change in both referencing cells, display start wrapping at first/last cells, cursor at the first and last cell, and a Z80 terminal ROM programming start/cursor and rendering both cells. |
| VID-03 · P1 ✅ | Expose a color tile editor and tile table on the W65C02 and Z80 video cards, one at a time. | The same original tile data gives the expected palette and pattern on each admitted card. Changing a name-table entry changes only its cell. Complete: `bw-board/src/tile-table.js` (`createTileTable`, `tileTableFor`) binds one TMS9918A (W65C02/Z80 VDP card, Graphics II) or TileVGA card at a time, exposes name-table entries, 8×8 colour-index tile pixels, fixed/programmable palette access and `commit()`; TMS9918 adds `tileName*` and `graphics2PatternAddress`/`ColorAddress` helpers and TileVGA adds tilemap/palette/4bpp-charset helpers. `test/vid03-tile-table.test.mjs` pushes the same original tile grids through W65C02, Z80 and TileVGA cards, checks each card's expected palette/pattern, proves a name-table edit changes only its cell (including a TileVGA palette recolour), and refuses ambiguous multi-card binding until `{cardName}` selects one. |
| VID-04 · P2 ✅ | After BASE-05, drive a VGA monitor directly with counters, blanking, sync, EEPROM and resistor DAC outputs. | A documented profile locks for two frames and matches the expected bars. Measure line and frame periods. Break sync, observe loss of lock and restore it. Keep the existing SimpleVGA card independent. Complete: `bw-board` `c703d7e5` adds `src/discrete-vga.js` and `test/vid04-discrete-vga.test.mjs`: `VGA_PROFILE` documents 640×480@60 (25.175 MHz, 800×525 totals, negative sync, 0.7 V 3-3-2 resistor DAC), `DiscreteVGA` counts pixels/blanking and reads a 28C256 picture EEPROM in 8×8 blocks, and `VgaMonitor` observes only RGB/sync wires. The test verifies line/porch/pulse/frame counts over two frames, lock after two clean frames with exact colour bars and measured 31.78 µs line / 16.683 ms frame periods, loss of lock and cleared frame when HSYNC or VSYNC is broken followed by two-frame relock, refusal after an invalid 816-pixel divider, picture change when a DAC colour bit is removed, and `SimpleVGA` independence. ENG-17 is marked complete in bw-board. |
| VID-05 · P4 ✅ | Replace the picture ROM with writable SRAM and a bus arbiter after VID-04. | CPU and scanout requests overlap in a test. Show ownership and waits, verify one changed pixel and detect conflicting enables. Complete: `bw-board` `9d8264c9` adds `src/sram-vga.js` and `test/vid05-sram-vga.test.mjs`: `VgaPictureSram` is a 512Kx8 writable RGB332 picture SRAM (`v*640+h`, with guard addresses above the visible range), `VgaBusArbiter` grants scanout on visible pixels and the CPU on the first blanking cycle while tracing ownership transitions and counting wait cycles, and `SramVGA` emits the VID-04 timing/RGB signals so `VgaMonitor` locks on SRAM bars. The test queues a CPU write during active scanout, observes scanout ownership for all 640 waits and CPU grant in blanking, verifies read/write/guard addressing and reset persistence, and proves two completed frames later exactly the single target pixel changed. Raw forced scanout+CPU enables are refused with a conflict witness and perform no read/write; normal arbitration records zero conflicts. |
| VID-06 · P4 ✅ | Add coordinate comparators and sprite priority to VID-05. | Moving, overlapping and partially clipped sprites produce expected pixels, priority and collision state. Changing the priority wire changes the overlap. Complete: `bw-board` `7c3deea8` adds `src/sprite-vga.js` and `test/vid06-sprite-vga.test.mjs`: `SpriteVGA` overlays up to 32 palette-index sprites (0 transparent) on the VID-05 SRAM picture using h/v rectangle comparators, signed positions clipped to the active scan, a priority wire (0 = lower index wins, 1 = higher index wins), composed RGB332 DAC volts, and per-frame collision pixels/mask/pairs. The test verifies exact comparator boundaries and clipped edges, full expected frames for moving/overlapping/partially clipped sprites at both priority-wire settings, collision changes and `lastFrameCollision` across frames, transparency, and reset preserving sprite/SRAM configuration while clearing collision state. |
| VID-07 · P4 ✅ | Add a 2D engine with a blitter, fill and line drawing after VID-05. | Compare overlapping copies, clipped fills and lines in different octants with independent pixel arrays. Check busy and completion signals and unchanged guard bytes. Complete: `bw-board` `762efc0f` adds `src/vga-2d.js`, extends `src/sram-vga.js` with engine-aware arbitration (scanout > CPU > 2D during blanking) and adds `test/vid07-vga-2d.test.mjs`. `Vga2DEngine` provides snapshot-semantics overlapping blits, clipped fills and eight-octant Bresenham lines with `busy`, latched `done`, `completed`, per-operation pixel/bus/wait results and bus-arbitrated requests. The test checks clipped fills, overlap blits in both directions, clipped blits, lines in all eight octants and crossing screen edges against independent pixel arrays, busy/done/idle latches, unchanged 512K SRAM guard bytes, and deterministic scanout/CPU/engine ownership and wait traces with zero conflicts. bw-board ENG-18 is marked complete. |

## BB-PC

### Wired x86 systems and expansion cards

| Task | Scope and prerequisite | Done when |
|---|---|---|
| PC-01 · P2 | Build an 8088 trainer around the 8255, serial console, PIT and PIC. Preserve existing simplified bus parts. | A switch controls the LED port, a serial byte echoes and a periodic ISR increments a counter. Masking the IRQ suppresses service. A separate ALE exercise requires a latched address trace. |
| PC-02 · P2 | After ENG-20 and UI-12, add ADC0809 and DAC0832 cards to PC-01. | A stepped input on two channels follows the conversion deadline. Record quantization error and the held output before transfer. Identify the assumed output amplifier. A missing reference prevents a valid reading. |
| PC-03 · P2 | Join two PC-01 machines with NE2000 cards and the local hub after BASE-04. | Local loopback, a peer frame and its reply match expected guest buffers. Unplugging the link prevents delivery. The example runs offline. |
| PC-04 · Parallel | Continue W386-08–09 from the [merged POST and COM1 lessons](https://github.com/CrispStrobe/crispwright/pull/2781). Reconcile any existing IRQ work before adding fixtures. | Each stage has its own edited-circuit run for PIT output, PIC masking, acknowledge, ISA, DMA grants, locked transfers and address pipelining. Cutting the timer or acknowledge path changes service. Keep POST `$5A` and COM1 echo as controls. |
| PC-05 · Parallel | After PC-04, complete W386-10–12. | The same edited circuit boots permitted DOS media and runs a protected-mode program. Reference and accelerated traces agree on RAM, ordered transfers, waits and faults. Publish throughput and Stop latency. |

Use [the W386 criteria](TARGET-EMULATOR-PERFORMANCE.md#wired-386dx-breadboard)
for individual sign-off. Keep direct pin wiring and breadboard-strip connectivity
distinct. Require a separate connected-strip and cut-strip test for seating.
The functional PC worker, Tiny386 and ao486 evaluations keep their existing
[scope](../notes/386-machines.md).

## BB-CPU

### Processor families and front panels

Give each machine its own reset program, accepted instruction subset, address
map, IRQ model and debug controls. Start with a short hand-encoded program.
Add a compiler or operating system only after its calling convention or boot
path is tested. For families with an existing emulator, reuse it where capable
and qualify the new bus attachment independently.

| Task | Scope and prerequisite | Done when |
|---|---|---|
| CPU-01 · P2 | Extend the [68000 serial bench](../notes/product-milestones.md) after ENG-23 with paired ROM and RAM, MC6850 and a visible bus. | Read reset SSP and PC from the ROM pair. Check even and odd byte writes, DTACK wait, odd word fault, UART echo and a debugger stop. Breaking one lane identifies the affected access. |
| CPU-02 · P2 | Target CPU-01 from ACK C using the existing bare-image work in [the retro compiler plan](NES-AMIGA-ROADMAP.md). | The linker map, vectors and high/low ROM images rebuild from source. An edited C string appears through the wired UART and a breakpoint resolves to the correct instruction. |
| CPU-03 · P2 | Build a CDP1802 COSMAC ELF with eight switches, LOAD, RUN, DMA input, hex readout and Q. | Deposit and examine bytes, run a switch-entered program that toggles Q, then suppress DMA and show the address and memory remain unchanged. |
| CPU-04 · P3 | Build an Apple-1-style terminal with 6502, PIA, keyboard, discrete display and original monitor after VID-02 and ENG-25. | A strobed key is echoed once. Examine, deposit and run work through the monitor. Busy or a missing strobe blocks the transfer. |
| CPU-05 · P3 | Build a 6809 ROM, RAM and ACIA computer. Qualify monitor, BASIC and Forth as separate milestones. | Test indexed and stack operations and IRQ versus FIRQ. The monitor edits memory. BASIC prints 42 and a Forth definition produces 42 in separate reproducible boots. |
| CPU-06 · P3 | Add the 8085 multiplexed bus, address latch, 8255, hex keypad and display. | Deposit two distinct bytes, single-step a port write and trigger an interrupt. With ALE disconnected the address check fails. |
| CPU-07 · P3 | Upgrade the 65xx bench to a 65C816 with bank latch and native width selection. | Trace the transition from emulation mode, access two bytes at identical offsets above and below 64 KiB, then step through a long call and return. A stuck bank bit is detected. |
| CPU-08 · P4 | Give the 8080 an Altair-style expansion bus, serial port and front panel. | Examine, deposit, single-step and run produce the same result as loading the same bytes. Disabling the RAM card breaks the expected cycle. |
| CPU-09 · P4 | Build a 4004 teaching system with ROM, RAM and I/O. | Show instruction fetch, nibble order and carry on the multiplexed bus. A missing phase prevents the expected output. |
| CPU-10 · P4 | Implement a 12-bit PDP-8-style front panel, indirect addressing and paper tape. | Load an original tape, follow an indirect memory reference, trace an IOT and reproduce the word result. Reject an invalid tape record. |
| CPU-11 · P4 | Connect a PDP-11 profile to RAM, a console and an interrupting peripheral. | An original bare program exercises word and byte MMIO, interrupt entry and return. Stop and inspect the saved PC. Boot media remain a separate qualification. |
| CPU-12 · P4 | Extend CPU-01 to a 68020 profile with dynamic bus sizing. | Trace a long transfer against different port widths and one 68020-specific addressing case. Keep base 68000 tests unchanged and reject unsupported CPU settings. |

## BB-LAB

### Instruments and experiments

The [laboratory task list](BREADBOARD-LABS.md) assigns a separate observable
result to every instrument, sound project, modem, storage device, calculator,
control experiment and alternative processor. Start with LAB-01, the EEPROM
programmer, and LAB-02, the wavetable generator. Both reuse the 28C256.

A behavioral-only JavaScript model is an oracle/reference helper, not a
completed breadboard circuit lab. The classification and evidence live in
`cw-board/docs/BREADBOARD-ROADMAP.md` (BB-LAB): `cw-board` PR #910
(`603ff8d5`, branch `feat/real-board-labs`) adds exported real `BoardImpl`
circuit benches for LAB-16, LAB-25, LAB-26, LAB-29, LAB-31 and LAB-32;
PR #911 (`1e4a4505`, branch `feat/real-labs-28-30-and-spice-noise`) adds
real benches for LAB-28 and LAB-30. Standalone pure-JS LAB-19, LAB-22..24
and LAB-27 remain demoted to behavioral-only/pending circuit integration,
and standalone oracles for the bench labs are no longer counted as circuit
completion.

## BB-FPGA

### Export and compare logic designs

Use the existing [Tang Nano 20K plan](TANG-NANO.md) for HDL, synthesis,
constraints, feature flags and board access. The new deliverable is equivalence
between a learner's wiring and an exported design. Preserve the existing
flag-off build and separate synthesis, place and route, simulation and
physical board evidence.

| Task | Scope and prerequisite | Done when |
|---|---|---|
| FPGA-01 · P4 | With ENG-38 and VID-04, create an original Gigatron-style 74-series processor producing video and audio in software. | Inspect ALU, registers and ROM at a chosen instruction. Compare two frames and audio against expected timing. A one-cycle program change causes an observable sync error. |
| FPGA-02 · P4 | Build an RV32I datapath from registers, immediate decoder, ALU, branches and memory. Begin with a named subset. | Compare retired instructions, PC, register writes, x0, memory writes and traps with the functional core. Reject unsupported instructions. Claim full RV32I only after its declared conformance suite passes. |
| FPGA-03 · P4 | Export the supported synchronous digital subset to HDL and constraints, first for a counter and then the TTL-06 trainer. | Preserve reset, clock, ROM contents and pin mapping. Reject analogue elements, unresolvable drivers and incompatible or reserved pins. Show the offending net. The generated HDL synthesizes for the selected board. |
| FPGA-04 · P4 | Compare the same program in reference logic, accelerated logic and HDL after FPGA-03. Extend to FPGA-01 and FPGA-02 separately. | Captured writes, outputs and reset agree at declared boundaries. A deliberate bit error identifies the first differing cycle and signal. Record the resource and timing reports. |
| FPGA-05 · P4 | Complete a transistor-to-program teaching path and verify a hardware run separately. | A learner follows a transistor gate through register, ALU and CPU, edits a Blocks, BASIC or C program, and observes its output in Circuit and in HDL. Record a matching board trace for the physical milestone, with exact board and bitstream identity. |

## Retrocomputer and console breadboards

Added 17 December 2026. All RB tasks below are open. Build recognizable,
rewirable computers and consoles using original or verified permissively
licensed software, including the firmware and examples. This lane extends
BB-BASE, BB-CPU, BB-Z80, BB-VIDEO and BB-FPGA. It also complements the existing
[functional retro machines](RETRO-MACHINES.md), [NES/Amiga compiler targets](NES-AMIGA-ROADMAP.md)
and [LLVM roadmap](LLVM-WASM-ROADMAP.md). Preserve their separate
qualification and avoid duplicate CPU or compiler work.

### Delivery sequence and owners

| Phase | Delivery scope |
|---|---|
| RB-P0 | Strict licensing closure work, pin-level adapters, common board/ROM contracts, independent tests and editor integration |
| RB-P1 | Spectrum 48K, then MSX1 and Sega SG-1000 with shared Z80 peripherals; pursue CPC and C64 pilots in parallel as their chip adapters qualify |
| RB-P2 | CPC 464 and 6128, C64, VIC-20 |
| RB-P3 | NES NROM (mapper 0), Atari 2600, Sega Master System |
| RB-P4 | Game Boy DMG, two-machine serial link, Game Boy Color |
| RB-P5 | Spectrum 128K extension, Apple II, additional cartridge mappers and Amiga 500 OCS; qualify each separately |

The first priorities are Spectrum, CPC and C64. These phases express
dependencies inside the retro lane and leave other release priorities
unchanged. Start each machine with an original small diagnostic boot program.
Existing functional emulators provide comparison fixtures after their own
license review. A passing functional emulator test does not qualify its
breadboard wiring or prove compatibility with the original proprietary ROM.

Supplier plans for this lane:

- [bw-board engine tasks RB-ENG](https://github.com/CrispStrobe/cw-board/blob/master/docs/BREADBOARD-ROADMAP.md)
  own component adapters, bus scheduling and measured net behavior.
- [bw-circuit-ui tasks RB-UI](https://github.com/CrispStrobe/cw-circuit-ui/blob/master/docs/BREADBOARD-ROADMAP.md)
  own editable circuit kits, placement, instrumentation and interactions.
- [bw-parts tasks RB-PART](https://github.com/CrispStrobe/cw-parts/blob/main/docs/BREADBOARD-ROADMAP.md)
  own package geometry, pin identities, breakout/module contracts and part origins.
- Brickwright owns profile selection, Code/Machines/Controller/Debugger
  integration, licensing closure, curriculum and end-to-end release evidence.
  Coordinate reusable changes with [chips](https://github.com/CrispStrobe/chips),
  compiler and firmware suppliers through their existing repositories. Adopt
  immutable tested revisions through [dependency updates](DEPENDENCY-UPDATES.md).

### Strict permissive-only profile

Apply this policy to the new retro breadboard profile and all its required
code, data, tools and artifacts, including browser, desktop/native and
optional HDL paths that are actually offered. Other existing lanes retain
their documented policies. Licensing is an independent delivery gate;
planning, independently authored fixtures and engine tests with already
qualified inputs may proceed while app-level closure is open.

Accept verified MIT/Expat, BSD-2-Clause, BSD-3-Clause, Apache-2.0 and
zlib/libpng terms, with retained notices. Admit genuine CC0/public-domain
dedications for data only after documenting provenance and effective rights.
Evaluate permissive exceptions such as Apache-2.0 WITH LLVM-exception
explicitly. Exclude GPL, LGPL, MPL, AGPL, share-alike, NC, ND, unknown and
license-incompatible inputs, including optional components pulled into the
profile indirectly. The Unlicense/SID provenance and measured data without
an explicit grant require separate rights review or independent replacement.
No proprietary BIOS, KERNAL, chargen, games, cartridge logos, copied character
art, audio or copyrighted test dumps are supplied or fetched by this
profile. Historical hardware names describe the modeled architecture.
Original fixtures may use independently authored unbranded graphics and
sounds. Do not equate public availability or a repository-level license
with permission for every file.

**Known blockers and candidate evidence (source review, not clearance):**

- [bw-parts LICENSE](https://github.com/CrispStrobe/cw-parts/blob/main/LICENSE)
  and [bw-circuit-ui LICENSE](https://github.com/CrispStrobe/cw-circuit-ui/blob/master/LICENSE)
  currently use MPL-2.0. Even the existing editor/part stack needs explicit
  permissive grants covering required files and contributors or qualified
  replacements before a strict integrated release. Separately audit
  [bw-board](https://github.com/CrispStrobe/cw-board/blob/master/THIRD-PARTY.md)
  including test fixtures and the whole Brickwright dependency closure.
- [chips NOTICE](../overlay/scratch-gui/static/chips/NOTICE) credits the
  Pepto VIC-II palette without explicit license terms and a tedplay-derived
  SID implementation under the Unlicense. Review the exact pin, all
  included headers and compiled bytes. Prefer an independently derived
  palette. The current [Wasm wrapper](https://github.com/CrispStrobe/chips/blob/bw-web/web/bw-chips.c)
  calls fixed CPC/C64 machine executors; expose chip ticks and connect them
  through the board's resolved nets to qualify editable machines.
- [C64 open ROM manifest](../overlay/scratch-gui/static/c64-open/manifest.json)
  records MIT replacement BASIC/KERNAL, BSD-2 Spleen letters and authored
  graphics replacing an upstream LGPL character font. The
  [CPC open ROM manifest](../overlay/scratch-gui/static/cpc-open/manifest.json)
  records BSD-3 replacement lower/extension ROMs and zlib/BSD BASIC variants.
  Both require binary provenance and a permissive build route. Current CPC
  firmware and CrispBASIC CPC builds use SDCC tools; the existing Spectrum
  C ROM route also uses SDCC. Its assembler/linker/compiler are GPL and its
  runtime has distinct terms ([SDCC component licenses](https://sdcc.sourceforge.net/)).
  The strict toolchain must avoid those tools/runtimes; this does not change
  the licensing of independent output or other build profiles.
- Spectrum OpenSE BASIC 3.2.1 is [GPL-2.0-or-later or CC-BY-SA-3.0](https://metadata.ftp-master.debian.org/changelogs/main/o/opense-basic/opense-basic_3.2.1-1_copyright).
  Exclude it and its optional loader/fetch route from the strict profile.
  Use the existing original reset-ROM assembler route first.
- NES needs no vendor boot ROM for an original NROM cartridge. Reuse the
  [zlib 6502 pin model](https://github.com/CrispStrobe/chips/blob/bw-web/chips/m6502.h)
  with decimal arithmetic disabled, and qualify original 2A03/2C02
  components. TetaNES remains an evaluation candidate; its
  [GPL frontend shader](https://github.com/lukexor/tetanes/blob/main/tetanes/shaders/crt-easymode.wgsl),
  embedded game database, generated palette and test ROMs must be excluded,
  independently replaced or cleared as applicable. A whole-machine core
  also needs a genuine external-bus adapter. Exclude the frontend.
- [SameBoy](https://github.com/LIJI32/SameBoy/blob/master/LICENSE) has an
  Expat-licensed core (exceptions for iOS and HexFiend directories) and is
  a DMG/CGB evaluation candidate. Audit embedded assets, tables, boot files,
  build tools, and required components. Avoid copying Nintendo logo data
  from its boot headers or games. Supply an original boot or a clearly
  labeled documented post-boot state plus an original logo-free cartridge.
  Stock DMG boot checks the logo and header; do not claim stock-console
  startup compatibility for the logo-free profile.
- The previous NES/Amiga plan permits evaluation of MPL vAmiga Core. Exclude
  that core from the strict profile unless a separately verified permissive
  grant or independently authored alternative covers the selected code.
  Reuse qualified permissive 68000 work (e.g. evaluate Moira or Musashi);
  implement/qualify chipset behavior and original bare boot separately.

| Task | Scope and dependencies | Definition of done |
|---|---|---|
| RB-LIC-01 · RB-P0 | Inventory and enforce the profile allowlist across direct/transitive runtime and build dependencies, test inputs, generated firmware/HDL, artwork, fonts, media, docs/examples and package assets. | Machine-readable SPDX inventory maps every required artifact to exact source/revision, grant, retained notices, generator/tool versions and hashes. CI compares resolved locks and actual shipped and used inputs; denied, unknown, missing and changed provenance fixtures fail. No network ROM or asset fetch at runtime; offline first boot passes with an empty cache. Record the scope and limits of the audit for every offered distribution and toolchain. |
| RB-LIC-02 · RB-P0 | In coordination with RB-PART-01, RB-UI-01 and RB-ENG-01 resolve current MPL part/editor packages and every other incompatible or unknown dependency required by the integrated profile. | Per-file rights/contributor evidence and an explicit authorized permissive grant for all required code exist, or independently implemented permissive equivalents are installed; excluded code is absent from the profile's import graph, source/runtime payload and required build/test path. Verify clean build from pinned inputs and original-only tests. Do not relabel an existing license or imply the integrated stack already qualifies. |
| RB-LIC-03 · RB-P0–P2 | Qualify C64 and CPC chip dependencies and C64 firmware via RB-LIC-01/02; coordinate any chips changes upstream. | Compare independently derived palette against own tolerances, verify SID and all borrowed algorithm grants or replacements, retain notices, build original ROMs and reproduce declared artifact hashes. Audit fonts/graphics separately; no vendor ROM, old LGPL chargen or uncleared fixtures in the strict path. |
| RB-LIC-04 · RB-P0–P2 | Provide permissive Z80/6502 boot and build tools for Spectrum/CPC and related machines. Begin with the existing MIT assemblers. Extend qualified assembler/linker dialect support or choose a qualified permissive compiler path as needed. | Original padded ROMs with verified entry addresses/vectors, generated bytes and rebuild hashes run in their profiles. Port CPC lower/slot 7 and selected BASIC firmware to an audited permissive build route before bundling them. No OpenSE, SDCC tools or unapproved linked runtime bytes, fonts or tapes enter required build/test/run paths. |
| RB-LIC-05 · RB-P3–P4 | Qualify console chip adapters, cartridge programs, graphics, palette and audio fixture generation; audit TetaNES/SameBoy at a pin before using any part. | NES starts an original NROM and DMG starts a logo-free original program under the stated startup contract. No uncleared embedded database, palette, boot header, copied game, trademark art or test ROM reaches the profile. Log exact admitted code and its dependency closure. If candidate code fails review, leave the feature open or use independently written code. |
| RB-LIC-06 · RB-P5 | Qualify Apple II and Amiga replacements, advanced/mapper support and any selected FPGA core, synthesis, constraints and firmware independently. | Publish a separate provenance record for each admitted profile and build chain; deny an MPL/GPL core, vendor BIOS/Kickstart, original commercial media, missing-license HDL or unknown assets. Rebuild and run original bare programs; scope any hardware or generated artifact claims to verified rights and tested outputs. |

### Shared app and curriculum tasks

The first tier is a preassembled editable machine. The second exposes
CPU, video, audio, memory and I/O as reconnectable modules. The third uses
individually modeled ICs, decoders, clock generators and inspectable buses.
Each example declares its supported tier and timing fidelity; a module is
an abstraction when its internal pins are not modeled. Capture signal traces from the actual wired execution path.

| Task | Scope and dependencies | Definition of done |
|---|---|---|
| RB-APP-01 · RB-P0 | With RB-ENG-01–03, RB-PART-01–02 and RB-UI-01–02, register a versioned machine/circuit/ROM profile, clock and observable pin/net contract. Share BASE-01–06; use existing Code and Circuit route state. | The host selects the engine using the drawn project, shows a decoded map and provenance/fidelity, invalidates a run on relevant edits, and retains independent clocks and deterministic reset. Compare reference and batched/accelerated execution at declared device-event boundaries. Report unsupported wirings, contention and timing limitations; never fall back silently to the fixed machine. |
| RB-APP-02 · RB-P1–P5 | Publish the three construction tiers incrementally per qualified machine with supplier kits, EN/DE guides and accessible original software; follow existing gallery source and synchronization workflow. | Every advertised tier has a saved circuit, pinout connections, source/ROM hashes, meaningful positive and broken-wire checks, repair instructions, trace probes and stated machine limitations. Beginners can run and repair, intermediate users can swap a module, advanced users can change a decoder or wire and see the expected behavior. Reload and export/import retain topology and independently stored firmware. |
| RB-APP-03 · RB-P1–P5 | Connect Code to the exact board/profile, first with original assembly and deterministic ROM/cartridge builders. Expand BASIC/C and other compiler lanes through their existing target/SDK roadmaps after ABI, reset and bus contracts pass and license closure is verified. | Editing source changes the generated artifact and outcome on the same board. The debugger opens registers, memory, breakpoints, source mapping and bus traces at supported boundaries without changing guest state. Reject wrong mapper, CPU, size, vector/map or profile before reset; preserve existing fixed-machine and Eater routes. |
| RB-APP-04 · RB-P1–P5 | Run original-only gallery qualification and the per-machine checks below after applicable license/engine/parts/UI tasks, including RB-UI-12; coordinate browser, native and optional acceleration. | Record exact installed revisions and both locks, full circuit/ROM/profile hashes, bounded run and trace evidence for reset, pause/step, Stop, input, edit/fault/repair, save/reopen, offline launch and timing. For reference and accelerated modes compare ordered events and output; publish performance/Stop latency and any fidelity differences. Skipped checks leave that variant open. |
| RB-APP-05 · RB-P5 | Optional real build/FPGA path after RB-PART-16 and FPGA-03–05. Separate historical physical packages and electrically valid module/breakout representations, including SoCs and bespoke ICs. | Each claimed hardware design has verified electrical constraints, pinout/power and clocks, BOM with appropriate parts, expansion/connector direction, permitted HDL/tool/firmware provenance and repeatable on-hardware trace. Flag unsupported abstractions as simulation-only. Desktop/browser simulation receipts do not certify a solderless physical design or FPGA implementation. |

### Machine-specific tasks

The table gives the initial bounded acceptance for each machine, in
addition to RB-APP-01–04, the applicable RB-LIC gates and the general release
checks below. Each row remains open until the supplier tasks needed for the
advertised fidelity and integrated app evidence are complete. Preserve
distinct timing profiles, regions and original media formats; broader
software compatibility is an additional milestone.

| Task | Scope and supplier dependencies | Definition of done |
|---|---|---|
| RB-MACH-01 · RB-P1 · ZX Spectrum 48K | RB-ENG-03/04, RB-PART-03, RB-UI-03. Reuse the existing [ULA](https://github.com/CrispStrobe/cw-board/blob/master/src/zx-ula.js), Z80 and standalone 16 KiB reset ROM loader. Wire shared screen RAM, ROM, ULA decode, matrix, beeper and interrupt. Full 16-bit I/O selection is needed for A8–A15 keyboard rows; the current extractor's low-port sweep alone is insufficient. | Own ROM from reset fills bitmap/attributes at $4000/$5800, changes border, sounds a tone, reads all eight keyboard half-rows and updates on frame IRQ. Rewire one keyboard address line and measure changed keys; cut ULA selection or IRQ and observe changed behavior. Compare ULA timing/contention against a documented reference. No stock or OpenSE ROM. |
| RB-MACH-02 · RB-P1 · MSX1-style | RB-ENG-05, RB-PART-04, RB-UI-04 after Z80-04. Wire Z80, TMS9918A, AY-3-8910, i8255, primary slot selection, memory, keyboard and cartridge. Original monitor, no MSX BIOS. | Source builds to a bootable image, draws an original tile, plays a note, scans keys and reads data from alternate slots. Change a slot select or VDP port wire and verify the corresponding memory/pixel/interrupt effect. Declare limits of MSX software compatibility. |
| RB-MACH-03 · RB-P1 · Sega SG-1000 | RB-ENG-06, RB-PART-05, RB-UI-04. Reuse Z80/TMS9918A adapter, add SN76489, controller, RAM and ROM cartridge. | Original cartridge from reset draws a movable tile/sprite, reads input, writes PSG and services VDP IRQ. Disconnect controller or sound select and observe the expected effect without breaking unrelated video. No commercial cartridge or BIOS. |
| RB-MACH-04 · RB-P2 · Amstrad CPC 464 | RB-ENG-07, RB-PART-06, RB-UI-05. Expose Z80, MC6845, AM40010 gate array, 8255, AY, RAM, keyboard, cassette and ROM decode using verified per-chip ticks. Start with an original diagnostic ROM, add permissively rebuilt firmware after RB-LIC-04. | From reset, validate programmed CRTC display mode/timing, gate-array palette, AY tone, PPI keyboard path and cassette loopback using original data. Changing CRTC address/control or cutting PPI–AY wiring changes the tested display/keyboard behavior respectively. No hidden fixed-machine map. |
| RB-MACH-05 · RB-P2 · CPC 6128 | Extend RB-MACH-04, add 128 KiB banking, upper ROM selection, uPD765 and original disk fixture. Track firmware/extension ROM slot 7 and host-backed file I/O separately. | Independent banks retain different values at the same window, selected upper ROM reads are correct, and a boot/read/write test on an original disk image passes via the declared controller route. A disconnected bank select or floppy signal breaks that observation. Host filesystem shortcuts are visibly distinct from wired disk execution. |
| RB-MACH-06 · RB-P2 · Commodore 64 | RB-ENG-08, RB-PART-07, RB-UI-06, RB-LIC-03. Reuse 6510, VIC-II, SID and two CIAs from the qualified chips subset; expose 6510 port, PLA/banking, raster, BA/AEC and keyboard/joystick/IRQ. Start own original program, then admit open BASIC/KERNAL/chargen. | Boot original code and, after qualification, replacement BASIC prompt printing 42. Write RAM and ROM overlays at expected banks, show the raster, sample a SID tone and CIA keyboard/interrupt. Removing SID chip select silences output while video continues; change a banking or VIC bus ownership signal and capture its effect/fault. No vendor firmware/font. |
| RB-MACH-07 · RB-P2 · VIC-20 | RB-ENG-09, RB-PART-08, RB-UI-06. Reuse NMOS 6502 and VIA, add VIC-I, two 6522s, color RAM and decoded memory/expansion. Original monitor/ROM. | Original program displays text/tile and tone, scans input and verifies VIA timer IRQ. Rewire an expansion address or VIA IRQ and observe the changed map/service. Validate VIC-I-specific timing and pin map without assuming C64 VIC-II equivalence. |
| RB-MACH-08 · RB-P3 · NES / Famicom NROM | RB-ENG-10, RB-PART-09, RB-UI-07, RB-LIC-05. Coordinate NES-01–04 with the compiler lane. Model 2A03 CPU/APU/DMA (binary-only decimal behavior), 2C02 PPU, CPU RAM, CIRAM, controller and cartridge PRG/CHR buses. First NTSC profile, PAL separately. | Own 16/32 KiB PRG and 8 KiB CHR image boots using mapper 0 in Circuit. Original tiles and sprites, controller shifting, vblank NMI, DMA and an APU tone pass. Rewire CIRAM A10 between PPU A10 and A11 to change nametable mirroring; disconnect NMI and show frame counter service stops while scanout continues. Verify traces and actual image format, no BIOS/lockout code or commercial ROM required. |
| RB-MACH-09 · RB-P3 · Atari 2600 | RB-ENG-11, RB-PART-10, RB-UI-08. 6507, RIOT, TIA, joystick and simple unbanked cartridge. Original beam-timed kernel. | Own ROM produces repeatable scanlines, original moving sprite/playfield, tone, joystick and RIOT timer observations with declared NTSC timing. Change a TIA selection or joystick wire; expected timing/input changes and trace identifies why. PAL and more cartridge types need separate tests. |
| RB-MACH-10 · RB-P3 · Sega Master System | RB-ENG-12, RB-PART-11, RB-UI-08 after RB-MACH-03. Qualify enhanced VDP, PSG, cartridge banking, control input and interrupt timing using original program and no vendor boot. | Own banked cartridge verifies mode-4 tiles/sprites, bank selection, sound and input; cut mapper select and identify the incorrect bank while other accepted operations retain their results. Record profile region, video mode and unsupported hardware. |
| RB-MACH-11 · RB-P4 · Game Boy DMG | RB-ENG-13, RB-PART-12, RB-UI-09, RB-LIC-05. SM83, PPU and APU integrated SoC module with external 8 KiB WRAM, 8 KiB VRAM, 32 KiB ROM-only cartridge, LCD, audio, buttons and serial pins. Separate internal teaching parts must be labeled as such. Start with original boot or documented post-boot state. | Own logo-free cartridge executes, renders original tiles/sprites, samples input and audio, tests timers and PPU/DMA memory restrictions under the chosen clock. Pull cartridge ROM or RAM select and observe failed load or changed access. Save/reopen repeats the exact startup; debug boundaries and LCD abstraction documented. No claim of stock BIOS startup. |
| RB-MACH-12 · RB-P4 · Two linked DMGs | RB-ENG-14, RB-PART-12, RB-UI-10, BASE-04 after RB-MACH-11. Model bidirectional serial data and clock signals with independent state; local offline simulation. | Two original ROMs exchange known bytes/acknowledgments in both directions. Check clock ownership, disconnected data/clock, mismatched start/reset and replay at three scheduler slice sizes. Inspect both circuit traces and no cross-instance state leakage. |
| RB-MACH-13 · RB-P4 · Game Boy Color | RB-ENG-15, RB-PART-13, RB-UI-10 after RB-MACH-11/12. CGB-specific WRAM/VRAM banking, palettes, speed switch, DMA and supported compatibility modes. | Original CGB ROM demonstrates different bank contents, color tiles, speed-dependent timer/DMA timing and serial link. A stuck bank-select path or omitted module changes the claimed state/fails with a diagnosis. Keep DMG receipts and label additional compatibility limits. |
| RB-MACH-14 · RB-P5 · ZX Spectrum 128K | Extend RB-MACH-01 and RB-PART-03 with separate follow-on engine and editor slices beyond the 48K RB-ENG-04/RB-UI-03 acceptance; use existing functional paging/AY as qualified references. | Original reset program selects independent memory and display pages and produces AY sound; verify paging latch lock/reset, full port decode and meaningful altered-latch/PSG wiring case. No vendor/OpenSE BASIC; 48K regressions pass. |
| RB-MACH-15 · RB-P5 · Apple II-style | RB-ENG-16, RB-PART-14, RB-UI-11. NMOS 6502, original monitor, soft switches, RAM/ROM, keyboard, video logic, speaker and bounded expansion slot. | Own code deposits/runs bytes, shows original text/graphics and a speaker transition, scans keys and reads one slot device; alter a soft-switch selection or slot decode and observe changed video/access. No proprietary monitor, font or disk image. |
| RB-MACH-16 · RB-P5 · Cartridge expansion | RB-ENG-17, RB-PART-09/11–13, RB-UI-11 following baseline machines. Add NES UxROM/CNROM then MMC1 and later timing-sensitive mapper variants; DMG/CGB MBC1 then later bank/RTC variants; qualify each format and mapper separately. | Original small cartridges test bank selection/aliasing, bus conflicts or IRQ/save/RTC only where the hardware supports them, and relaunch with reproducible persistence. Removing a bank wire changes the mapped contents. Reject unknown mappers; no bundled game database or ROMs. |
| RB-MACH-17 · RB-P5 · Amiga 500 OCS | RB-ENG-18, RB-PART-15, RB-UI-11, RB-LIC-06. Extend CPU-01/02 and AMIGA-01–08. Model base 68000, Agnus/Denise/Paula, CIA, clock, shared Chip RAM and DMA using qualified permissive code; start with original bare firmware. | Original bare program draws bitplanes, schedules Copper events, performs bounded blit/audio DMA and reads input/interrupt. Editing DMA ownership/control or CIA wiring demonstrably changes a trace/output. Observe reset vectors and bus arbitration. Original Kickstart/AmigaOS and commercial software excluded; fuller compatibility requires separate permitted firmware and tests. |

## Release checks

1. Record each new example ID, owner, required supplier revisions and supported
   mode. Audit source and distribution rights for any cores, firmware, fonts,
   media and sample programs. Supply original or redistributable fixtures.
2. Follow [dependency updates](DEPENDENCY-UPDATES.md) and check exact installed
   revisions, both package locks and gallery mirrors as applicable. Preserve
   existing examples. Include English and German instructions, expected readings,
   probe points, timing tolerance and a meaningful fault to diagnose.
3. For each gallery fixture run `npm run cli -- circuit test <id> --json`.
   Require a functional assertion or a dedicated timed test. In the assembled
   editor load over an unrelated project, run, perturb the circuit, repair it,
   save and reopen the project, and repeat. Check pause, step where supported,
   reset, Stop and stale output. Record browser and native results separately.
4. Save the command, versions, circuit and guest hashes, input, expected and
   actual output, and evidence for the negative case. A skipped or unavailable
   check leaves that claim open. Record supplier completion separately from
   app delivery and move completed [plan](../PLAN.md) entries to [history](../HISTORY.md).
