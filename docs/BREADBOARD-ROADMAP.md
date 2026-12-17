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

| Topic | [bw-parts](https://github.com/CrispStrobe/bw-parts/blob/main/docs/BREADBOARD-ROADMAP.md) | [bw-board](https://github.com/CrispStrobe/bw-board/blob/master/docs/BREADBOARD-ROADMAP.md) | [bw-circuit-ui](https://github.com/CrispStrobe/bw-circuit-ui/blob/master/docs/BREADBOARD-ROADMAP.md) |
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
| BASE-01 · P0 | Publish the mapping between example, program, model and observations for TTL-01, MUSIC-01 and Z80-01. | Each fixture names installed revisions, reset state, measured result, changed wire and expected failure. A stale ROM or unsupported mode cannot display an earlier success. |
| BASE-02 · P1 | Surface decoded memory and port maps from ENG-01 and UI-02. | Selecting a conflict reveals its address, active devices and nets. Editing the decoder invalidates the run and changes the next map. Read and write sharing works where legal. |
| BASE-03 · P1 | Save and reuse modules after PART-05, ENG-02 and UI-05. | Two instances have independent state. Unplug, undo and project reload preserve pin order and probe identities. The equivalent flat drawing gives the same trace. |
| BASE-04 · P2 | Run two machines on one timeline with ENG-03 and UI-10. | Two different clock rates exchange a request and reply at three slice sizes. Pause, reset, Stop and replay preserve event order. Removing the link prevents delivery. |
| BASE-05 · P1–P2 | Bind audio and video instruments to ENG-04. | Captured samples and frames have timestamps and a source. Removing the input silences audio or loses sync. A register-rendered frame cannot satisfy a wire-level measurement. |
| BASE-06 · P1 pilot, P4 expansion | Compare ENG-05 with reference stepping for a stack, a raster and a large computer as each becomes available. | Identical stimuli yield matching ordered writes, waits, outputs and faults. Publish workload, device, throughput, memory, Stop latency and parity bounds. Only offer acceleration for the verified subset. |

## BB-TTL

### From the stack to a programmable 8-bit computer

Start from [the two logic ladders](https://github.com/CrispStrobe/bw-circuit-ui/blob/master/docs/LADDERS.md).
The [eight-bit machine](../overlay/scratch-gui/examples/pc118-eight-bit-machine/intro.md)
still has a four-bit address path. Preserve its 100 + 100 demonstration.
Keep the stack, flags and microcode visible between clock edges.

| Task | Scope and prerequisite | Done when |
|---|---|---|
| TTL-01 · P0 | After PART-02 and ENG-06, use UI-01 to publish c14 as `pc115-the-stack`. | All 16 counter pins seat correctly. Push two values, pop in reverse order, check wrap and reset, then break one count clock and identify the wrong pointer. |
| TTL-02 · P0 | Publish c15 as `pc116-call-and-return` after TTL-01 and ENG-07. | Nested calls restore both return addresses and stack depth. Flipping one control bit breaks the return. The generator and synchronized examples retain pc117 and pc118. |
| TTL-03 · P3 | Combine pc113 branches, pc114 flags, pc117 control ROM and pc118 datapath with TTL-02. | Single-step and free run agree on carry, zero, sign and overflow for boundary vectors. Branches take both paths and a nested subroutine returns. |
| TTL-04 · P3 | Specify operand extension and grow to 256 addressable bytes, then 16-bit addresses and external SRAM. | The first board reaches byte 255. Its successor distinguishes `$00FF`, `$0100` and the top populated address. An open high line causes visible aliasing or a diagnosis. |
| TTL-05 · P3 | Add keyboard, character display, timer, IRQ, mapped graphics and sound in separate circuits after TTL-04. | A key prints once. A masked tick leaves state alone. An enabled tick updates one pixel and one note and returns to the saved PC. Cutting IRQ suppresses service. |
| TTL-06 · P3 | Freeze the teaching ISA, write an assembler and connect the debugger to ENG-10. | Labels, forward branches, invalid operands and overflow have tests. Compare emitted bytes with hand encoding. Break on a source line and step through the corresponding microinstructions without changing state on inspection. |
| TTL-07 · P3 | Define the calling convention and implement a small CrispBASIC or Cowgol backend after TTL-06. | A compiled loop calls a subroutine, passes arguments and writes the expected display bytes on the drawn machine. Check stack balance, code size and a rejected unsupported construct. |

## BB-MUSIC

### W65C02 music workstation

Use [the existing video lesson](../overlay/scratch-gui/examples/eater6502-vdp-hello/intro.md)
and [AY decoder fixture](https://github.com/CrispStrobe/bw-board/blob/master/test/m6502-extract-ay.test.mjs)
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
| MUSIC-01 · P0 | Recreate the combined ENG-11 fixture, seat it with PART-03 and expose it via UI-03. | From reset at 1 MHz, a bounded 11,000-step run produces VIA B `$55`, varying PCM and one 13-pixel note. Check the measured period against the declared model. Moving MODE to A1 diagnoses A0. |
| MUSIC-02 · P0 | Turn the tone into a VIA-scanned piano. | Press, hold, release and simultaneous keys produce the expected sequence of note-on and note-off events. A missing row changes only the relevant keys. |
| MUSIC-03 · P1 | Add three voices, mixer noise and envelopes after MUSIC-02. | Solo and mute each voice independently, compare the envelope and noise trace with a reference, then verify reset silences playback. |
| MUSIC-04 · P1 | Display a score, add a pattern sequencer and make a tracker row editable. | Save a four-bar pattern, change one note and replay it. Only the expected step changes in the display and audio trace. Reopening retains the edit and tempo. |
| MUSIC-05 · P1–P3 | Publish assembly first, then C via LLVM-MOS and CrispBASIC as each target supports this map. | Each advertised profile rebuilds edited source, uses the right vectors and agrees on an ordered sequence of register writes. Unavailable profiles give an actionable reason. |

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
| Z80-01 · P0 | Extend [z80-bench](../overlay/scratch-gui/examples/z80-bench/intro.md) with an MC6845, a redistributable font and shared RAM. | `OUT` to `$00/$01` programs 40 columns. Writing `$41` to `$F000` displays a legible A in a 320 × 200 frame. Serial still works. Disconnecting `/CS` names the missing connection. |
| Z80-02 · P0 | Add a PS/2 capture interface and a BASIC terminal after Z80-01. | With a separately selected keyboard buffer, a scanned key appears once. A program entered at the keyboard prints 42. A cut data-available line prevents input. Verify the BASIC image runs on this map. |
| Z80-03 · P1 | After BASE-03, split clock, CPU, ROM, RAM, serial and parallel I/O into interchangeable RC2014-style cards. | Two card orders boot the same ROM. An IN buffer and OUT latch share a port by direction. Removing RAM or duplicating a write select produces the expected fault. |
| Z80-04 · P1 | Add TMS9918 extraction and port aliases with ENG-14 and UI-06. | A select covering `$80–$FF` conflicts at `$98`. Move ACIA `/CS2` from ground to A4, retain `$80/$81`, then write `$5A` through `$98/$99` into VRAM on the edited bench. Confirm the full read/write mask and the interrupt path. |
| Z80-05 · P1–P3 | Add a CTC timer, AY sound, then banked memory and removable storage to Z80-03. | A timer controls a melody. Save it, switch banks, reset and restore it from the card. Missing cards fail individually. Record any shared work with [the Z80ALL plan](../notes/retro-machines.md). |

The initial Z80 probe checked the ACIA conflict in **extraction** with a
two-port test select. The TMS9918 write used a **configured** port pair.
Z80-04 joins those paths. Decode the CRTC and keyboard separately before
combining them. The simple A7 split of the first text fixture occupies the
whole low half of port space.

## BB-VIDEO

### From a matrix to a graphics accelerator

Run each circuit on its own first. Use the same input pattern when plugging
it into the trainer. Compare captured signals with a rendered reference only
at the fidelity the circuit supports.

| Task | Scope and prerequisite | Done when |
|---|---|---|
| VID-01 · P1 | Clock a 74LS161 with a 555. Use a 74HC138 for active-low column selection and a 28C256 for row data. | All eight columns light individually. At 1/8 duty the complete 8×8 pattern remains visible. Switching the ROM bank animates it and an address swap permutes the expected columns. |
| VID-02 · P1 | Add glyph ROM and shift register to VID-01. Extend Z80-01 with observable MC6845 scan addressing and a monochrome terminal. | A known character yields the expected serial bit order. Changing one glyph row changes every instance. Display start and cursor addressing work at the first and last cells. |
| VID-03 · P1 | Expose a color tile editor and tile table on the W65C02 and Z80 video cards, one at a time. | The same original tile data gives the expected palette and pattern on each admitted card. Changing a name-table entry changes only its cell. |
| VID-04 · P2 | After BASE-05, drive a VGA monitor directly with counters, blanking, sync, EEPROM and resistor DAC outputs. | A documented profile locks for two frames and matches the expected bars. Measure line and frame periods. Break sync, observe loss of lock and restore it. Keep the existing SimpleVGA card independent. |
| VID-05 · P4 | Replace the picture ROM with writable SRAM and a bus arbiter after VID-04. | CPU and scanout requests overlap in a test. Show ownership and waits, verify one changed pixel and detect conflicting enables. |
| VID-06 · P4 | Add coordinate comparators and sprite priority to VID-05. | Moving, overlapping and partially clipped sprites produce expected pixels, priority and collision state. Changing the priority wire changes the overlap. |
| VID-07 · P4 | Add a 2D engine with a blitter, fill and line drawing after VID-05. | Compare overlapping copies, clipped fills and lines in different octants with independent pixel arrays. Check busy and completion signals and unchanged guard bytes. |

## BB-PC

### Wired x86 systems and expansion cards

| Task | Scope and prerequisite | Done when |
|---|---|---|
| PC-01 · P2 | Build an 8088 trainer around the 8255, serial console, PIT and PIC. Preserve existing simplified bus parts. | A switch controls the LED port, a serial byte echoes and a periodic ISR increments a counter. Masking the IRQ suppresses service. A separate ALE exercise requires a latched address trace. |
| PC-02 · P2 | After ENG-20 and UI-12, add ADC0809 and DAC0832 cards to PC-01. | A stepped input on two channels follows the conversion deadline. Record quantization error and the held output before transfer. Identify the assumed output amplifier. A missing reference prevents a valid reading. |
| PC-03 · P2 | Join two PC-01 machines with NE2000 cards and the local hub after BASE-04. | Local loopback, a peer frame and its reply match expected guest buffers. Unplugging the link prevents delivery. The example runs offline. |
| PC-04 · Parallel | Continue W386-08–09 from the [merged POST and COM1 lessons](https://github.com/CrispStrobe/brickwright/pull/2781). Reconcile any existing IRQ work before adding fixtures. | Each stage has its own edited-circuit run for PIT output, PIC masking, acknowledge, ISA, DMA grants, locked transfers and address pipelining. Cutting the timer or acknowledge path changes service. Keep POST `$5A` and COM1 echo as controls. |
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
