# Inline assembly in CrispBASIC

## First release goal

Edit a BASIC operand, run both assembly passes inside a BASIC loop, step through
the generated 6502 routine, and read the result through both USR and shared RAM.
The acceptance program uses X=6, X=10 and X=0. With an addend of 7 it must
print 42, 70 and 0. Reassemble with 9 in the same run and expect 54, 90 and 0.
Check the immediate byte as well as the output. A precomputed answer or a
single build-time assembly pass cannot satisfy this test.

The December 2026 experiment used a fixed 32-byte buffer and a text protocol
over standard I/O. Treat its results as a baseline. Production integrations
must leave ordinary program output and input available to BASIC.

## Boundaries and ownership

- **CrispBASIC** owns BBC syntax and expression evaluation, allocation, register
  conventions, compiler lowering and conformance programs. Select the guest
  profile explicitly. Existing native assembly and restricted interpreter
  policies stay unchanged by default.
- **[bw-board](https://github.com/CrispStrobe/bw-board)** owns instruction
  forms, encoding, disassembly, CPU, bus and bounded stepping. Keep the
  encoder usable from a standalone ASM editor without loading BASIC.
- **[Brickwright](https://github.com/CrispStrobe/brickwright)** owns profile
  selection, offline packaging, the mixed editor and debugger. Pin tested
  supplier revisions and keep the existing board catalog pin coordinated.
- **ACK and CrispLib** join at the object and calling-convention milestones.
  Consider a separate library only after two consumers use the same API.
  Keep runtime suppliers MIT, BSD or Apache licensed. Record provenance and
  retain notices. Keep historical reference software out of shipped builds.

Use a 64 KiB guest address space for the initial NMOS profile. Reserve zero page,
the processor stack and low workspace. Start DIM blocks at &2000. A later
machine profile owns ROM, screen and device mapping. Only the trusted native
interpreter route may run native instructions. A guest address always refers
to guest memory, including when BASIC was compiled for a desktop.

## Execution order and definitions of done

Each row is a separately testable change. A phase is complete when all its
rows pass. Record exact commands, tested profiles and outstanding differences
below. Keep execution results separate from successful builds and source checks.

### P0 · Existing implementations and the first 6502 program

| ID | Owner and scope | Depends on | Definition of done |
| --- | --- | --- | --- |
| ASM-00a | CrispBASIC. Provide editable native x86-64 and AArch64, Z80 and Pico Thumb examples. | Existing runtimes | Document each entry convention and expected output. Exercise passes, labels, variable operands and memory writes across the set. Add automated checks and identify which hosts actually ran. |
| ASM-00b | CrispBASIC and Brickwright. Qualify each existing machine. | 00a | Execute the relevant fixtures on both native architectures, CPC, Z80 runner, full CP/M and emulated PicoBB. Record independent results for graphics or buffer writes and a changed operand. Report real boards separately. |
| ASM-01a | bw-board. Define a reusable instruction interface. | None | A client can enumerate forms, parse an operand without evaluating BASIC, encode a resolved value, and get a stable diagnostic code and source location for invalid input. |
| ASM-01b | CrispBASIC. Select the guest profile and map mixed source. | 01a | Explicit selection reaches the encoder. Preserve physical lines, BASIC line numbers and instruction positions in diagnostics and listings. Reject unknown profiles and preserve existing default behavior. |
| ASM-02a | bw-board. Encode documented NMOS 6502 instructions. | 01a | Independently check all 151 opcode forms and lengths. Cover every addressing mode, little endian words, zero-page boundaries, relative offsets −128 and +127 and both out-of-range neighbors. Reject CMOS-only forms. |
| ASM-02b | bw-board. Correct index-register disassembly. | None | DEX, DEY, INX and INY decode correctly in both CPU profiles. Check adjacent opcodes and run existing CPU and disassembler tests. |
| ASM-03a | CrispBASIC. Parse mixed blocks and emit code at run time. | 01b, 02a | Run a two-pass loop with P%, OPT 0/2, dot labels, forward and backward branches and BASIC expressions. Reassembly changes bytes. Test malformed blocks, missing symbols, width and range errors. |
| ASM-03b | CrispBASIC. Complete the dialect profile. | 03a | Check OPT 1/3 listings, offset assembly with O%, EQUB/EQUW/EQUD/EQUS, repeated blocks, procedure macros, deferred zero-page widths and phase errors. Document syntax differences by dialect. |
| ASM-04a | bw-board. Execute a guest subroutine. | 02b | On persistent 64 KiB RAM, exercise A/X/Y/carry entry, packed signed result, nested JSR/RTS, writes, changed code and single stepping. Bound runaway execution and reject invalid entry/return. |
| ASM-04b | CrispBASIC. Connect DIM, CALL and USR. | 03a, 04a | Execute the acceptance program above, two allocations and byte and word accesses. Check address and allocation limits, repeat calls, negative packed results and reset. No host pointers or console protocol. |
| ASM-04c | CrispBASIC. Add structured arguments. | 04b | Test strings, arrays and scalar parameter blocks in both directions. Check lengths, aliasing, lifetimes and rejected invalid descriptors against a reference. |
| ASM-05a | CrispBASIC. Compile the guest program for offline WASM. | 04b, 09a | In the WASM host, compare generated bytes, RAM and output against the CPU oracle for all 253 pairs of addends 1…253 and n+2. Verify normal console I/O, errors and isolation across runs. |
| ASM-05b | CrispBASIC. Add a restricted interpreter profile. | 05a | Run edited source offline in a worker. Verify cancellation, instruction limits, reset and fresh state. Retain refusal tests on the original restricted and SDL web profiles. |
| ASM-06a | Brickwright. Select a machine and edit a mixed listing. | 01b, 03a | Switch BASIC and assembler highlighting at brackets. Complete labels and valid mnemonics, show form and timing help, navigate diagnostics and listing rows, and reopen an edited project offline. |
| ASM-06b | Brickwright. Connect live debugging. | 04b, 05b, 06a | Pause in BASIC, enter USR, step through a loop, stop on a write, inspect registers, stack and RAM, then step out to the correct BASIC line. Exercise self-modification, cancellation and restart. |

### P0 and P1 · Compiler and additional processors

| ID | Owner and scope | Depends on | Definition of done |
| --- | --- | --- | --- |
| ASM-09a | CrispBASIC. Lower dynamic assembly in the independent compiler. | 03a, 04a | Run generated code with two operand values in one process. Check bytes, branching, errors, guest calls and return to BASIC. Ordinary compiler profiles retain their prior behavior. |
| ASM-08a | bw-board. Portable Z80 assembler. | 01a | Cover documented base, CB, ED, DD/FD and indexed CB forms with independent byte vectors. Reject invalid displacements, unsupported forms and undefined labels. |
| ASM-08b | CrispBASIC and Brickwright. BBCZ80 ABI and debugger. | 00b, 08a | Replay identical sources on CPC, CP/M and portable Z80. Verify both HL pairs, memory writes, forward branches and returning to BASIC in the debugger. |
| ASM-07 | bw-board and CrispBASIC. W65C02 profile. | 02a, 04b | Compare added instructions and address modes with the W65C02 core, run a CMOS-only fixture and prove the NMOS profile still rejects it. |
| ASM-09b | CrispBASIC and ACK. Static emission and firmware. | 09a | Distinguish constant and dynamic operands. Compare object bytes and relocation results, link and execute one firmware routine and report ROM/RAM cost. Reject unsupported runtime generation on static-only targets. |
| ASM-10a | CrispBASIC and bw-board. Thumb on RP2040. | 00b, 04b | Reproduce PicoBB register and buffer results, check Thumb alignment and out-of-range branches and step to the BASIC caller. |
| ASM-10b | CrispBASIC, bw-board and CrispLib. 8086 and RV32IM. | 04b | For each profile document its address model and registers. Compare a numeric result and buffer mutation with the existing local assembler and CPU. Verify mismatched profiles fail. |

### P2 and later · Machine compatibility

| ID | Owner and scope | Depends on | Definition of done |
| --- | --- | --- | --- |
| ASM-11a | CrispBASIC and bw-board. Independent BBC MOS calls. | 04b | Exercise OSWRCH, selected OSBYTE and OSWORD functions, register preservation and malformed parameter blocks. Publish a supported-function table and explicit unsupported calls. |
| ASM-11b | Brickwright and bw-board. Electron display and devices. | 11a | Check screen writes against known pixels. Test keyboard, sound, timers and interrupt entry/return with deterministic machine traces. Keep timing and binary compatibility claims specific to verified fixtures. |
| ASM-11c | Interactive execution | 11b | Pause inside input or CALL, step, inspect, modify and resume. Keep program and CPU state across guest slices. |
| ASM-11d | Machine timing | 11b | Compare device and interrupt timing against an independent Electron model with separate evidence for each covered instruction family. |
| ASM-11e | Starter integration | 11c | Keep both editions and languages independently editable, execute meaningful input and qualify offline restoration inside USR. |
| ASM-12 | Profile owners. Evaluate 8051, AVR, Thumb-2, independent native x86-64/AArch64, then 68000 and Xtensa. | 09b, 10b | For each architecture record licensing, tool and core availability, memory spaces and costs, then require a tested return value, shared write and error case before listing it as supported. |

## Evidence

Baseline at CrispBASIC `dccd5608` and bw-board `6cda6322`. The independent
compiler's [host routines](../src/compiler/host-routines.mjs) implement a
limited native OPT/NOP path. The [restricted WASM profile](../src/wasm-capabilities.mjs)
has separate rules. Neither baseline constitutes portable assembler support.

### Execution results, 10 December 2026

- **ASM-00a/b** passed on the [seven existing routes](../examples/assembler/EXISTING.md).
  The six listings passed 20 combinations of machine and operand, then
  20 runs reading back all 324 expected bytes. Linux x86-64 ran directly.
  Both ARM Linux targets, the BBCZ80 runner, CP/M, CPC 6128 and RP2040
  used emulation. No physical boards or graphics paths were exercised.
- **ASM-01a, 02a/b and 04a** use the [bw-board implementation](https://github.com/CrispStrobe/bw-board/pull/862)
  at `3fc6a191`. [Supplier CI passed](https://github.com/CrispStrobe/bw-board/actions/runs/48617433922).
  The [assembler lock](../src/assembler/bw-board.lock.json) pins the MIT
  sources separately from the board catalog.
- **ASM-01b, 03a/b, 04b, 05a and 09a** passed the
  [compiled guest checks](../examples/assembler/README.md) with Node
  24.22.3 and WASI SDK 25. `npm run test:assembler:wasm` passed 16 tests.
  They cover all 151 documented encodings, all eight OPT modes,
  procedure emission, offset assembly, modified code, failure cases
  and the mixed debugger. A checked pass reports label drift if a
  forward operand shrinks to zero page. Layout does not iterate.
  Across 253 input pairs the source interpreter and compiled application
  agreed on text, assembly and CPU traces, and all 65,536 bytes of RAM at
  each of 1,518 returns. They share the parser and CPU. Separate expected
  results check the changed operand and products.
- **ASM-04c** has [structured CALL](../examples/assembler/CALL.md) on both
  compiled targets. Tests cover aliased arguments, type and length checks,
  cleanup and rejection of malformed descriptors. The [Model B comparison](../qualification/assembler-6502/README.md)
  matched 515 invocations across four programs after normalizing addresses
  and capacities. BASIC II allocated four bytes for the tested four-byte
  string. The guest reserves 255. A fifth program found 252 low-bit
  differences in 510 arguments computed with the power operator before
  machine code ran. Whole-array syntax is an extension. Malformed descriptors
  were tested only on the portable profile.
- **ASM-05b** has a separate opt-in [source interpreter](../examples/assembler/INTERPRETER.md).
  `npm test` exercises worker cancellation, budgets, isolation, debugging
  and restart. The [updated subset](../examples/assembler/INTERPRETER.md) includes five-byte CALL reals and user functions. The original restricted interpreter and SDL
  web policies are unchanged. At `bbf3ca0f`, Emscripten 3.1.64 produced
  the restricted build for 248 WASM tests, including 86 policy cases,
  and 19 browser worker checks. On Linux, Chromium 141 passed 15 offline
  SDL checks each for the Linux-built runtime and the
  [Windows-built runtime](https://github.com/CrispStrobe/crispbasic/actions/runs/48630074440).
  The restricted profile refused inline assembly, CALL and USR. Both
  SDL artifacts reported the upstream web assembler refusal.
- **ASM-06a/b** passed the [standalone lab](../examples/assembler/README.md#offline-6502-lab)
  workflow in Chromium 141 with the network disabled. With `WASI_CC` set,
  `npm run test:assembler:browser` also ran the multiplication and parameter
  programs directly and in module workers on both compiled targets.
  The general `npm run verify:compiled-wasm` and
  `npm run test:compiled-wasm:browser` runs separately covered 68 modules
  and 272 executions each in Node and Chromium.
- **ASM-06a/b in Brickwright.** [PR #2651](https://github.com/CrispStrobe/brickwright/pull/2651)
  takes the NMOS supplier at `bbf3ca0f`. In the assembled editor, Chromium
  reached line 22, executed LDA on line 8, stopped on a write of 42 to
  `&201F` after 63 cycles and returned to line 23. All twelve lessons ran
  offline. After a reload in a fresh, separately warmed context, the saved
  `.sb3` restored the selected profile and printed 180, 44, 0, 192, 64, 0.
  The [walkthrough](https://github.com/CrispStrobe/brickwright/blob/da767c3c7f421d7359b8b954c624fe9a299ed5e9/docs/BBC-BASIC-6502.md)
  covers stop semantics and caching. The local production-mode build had
  minification disabled. Hosted qualification and landing are separate.
- **ASM-07 source profile.** [bw-board #863](https://github.com/CrispStrobe/bw-board/pull/863)
  at `9a473f8a` supplies 61 additional encodings with independent byte
  vectors. The [source tests](../tests/assembler-w65c02.test.mjs) round-trip
  all 212 W65C02 forms. The bounded guest supports 209 and refuses BRK,
  WAI and STP. The lab runs [Bit flag](../examples/assembler/w65c02/flag.bas)
  to an observed store of 42 after 22 cycles. Replacing SMB3 with RMB3
  changes both results to zero. The default NMOS path refuses STZ on
  line 6 and rejects raw CMOS opcodes. Run `npm run test:assembler:browser`
  to repeat the edit and CPU switches.
- **ASM-07 compiled profile.** The [versioned ABI](../examples/assembler/README.md#compiled-guest-abi)
  handles four-character bit operations and both BASIC operands of a bit
  branch. On WASI SDK clang 19.1.5, `npm run test:assembler:wasm` passed
  24 tests including all 212 W65C02 forms on both targets, offset passes,
  signed branch limits, dynamic operands, raw byte writes and a live W65C02
  debugger stop. Source and compiled executions agree on traces and memory
  at return for the comparison fixtures. The same decimal addition ends
  with P=&E9 in 19 cycles on NMOS and P=&6B in 20 on W65C02. The browser
  suite runs the two NMOS lessons and both variants of Bit flag on each
  compiled target in Chromium, directly and in a worker. Emscripten 3.1.64
  also passed the 24 tests and compiled browser runs. The compiled debugger
  test command runs the assembler suite with the same toolchain in CI.
- **ASM-07 in Brickwright.** [Brickwright #2651](https://github.com/CrispStrobe/brickwright/pull/2651)
  at `4485277e` pins CrispBASIC `bf2dee66`. In the production-mode GUI
  built locally with minification disabled, Chromium ran the 12 NMOS and
  16 W65C02 lessons offline. Both edited projects reopened and reran
  in an independently warmed browser with the server disconnected.
  The asset checks verified 68 runtime files and 25 compiler files.
- **ASM-08a.** [bw-board #864](https://github.com/CrispStrobe/bw-board/pull/864)
  at `2ff37c4a` covers all seven canonical Z80 opcode groups. SDASZ80
  4.5.0 and [four BASIC environments](../examples/assembler/EXISTING.md#run-the-checks)
  agreed on 696 encodings. The four BASIC runs each verified 1,416 bytes
  and final addresses. The bounded guest accepts 661 forms by default.
- **ASM-08b in CrispBASIC.** The [source debugger](../examples/assembler/Z80.md)
  traces EXX, both register banks, indexed bits, stack operations and writes.
  The 28 comparison tests include returning through both HL pairs,
  a forward JR, relocated tables and a CALL updating an aliased integer,
  a string, a byte and an array cell on each runner. The downloadable lab
  runs without external machine images.

- **ASM-08b in Brickwright.** [PR #2652](https://github.com/CrispStrobe/brickwright/pull/2652)
  at `cfcbc41e` ran the earlier set of 32 lesson combinations offline.
  All three edited projects reopened. The Z80 multiply example returned
  63. The existing machine profile remains separate.
- **ASM-09a for Z80.** [ABI 3](../examples/assembler/Z80.md#compile-and-debug-the-same-listing)
  covers the 696 encodings on both compiled targets. Checks compare
  source and compiled traces and memory, the two HL banks, all 256 signed
  displacements, forward jumps, error paths, structured arguments and
  the EXX stop. Run `npm run test:assembler:wasm` with WASI SDK 25.
- **ASM-04c and 05b follow-up.** The [source interpreter](../examples/assembler/INTERPRETER.md)
  now handles fractional arithmetic, string operations, user-defined
  functions and array parameters. The [6502 comparison](../qualification/assembler-6502/README.md)
  matched 515 normalized calls and reproduced the known rounding difference
  in the power experiment. [Z80 tests](../examples/assembler/EXISTING.md)
  check the five-byte layout and whole-array headers on the portable CPU,
  BBCZ80 runner, CP/M and CPC with rebuilt ROMs.
- **ASM-11a.** [bw-board #865](https://github.com/CrispStrobe/bw-board/pull/865)
  supplies bounded service entry points. The [MOS table](../examples/assembler/MOS.md)
  covers seven entry points, eight OSBYTE functions and OSWORD 0–6.
  Nine [Model B recordings](../qualification/assembler-mos/README.md)
  matched both source profiles and both compiled targets per CPU. Each
  configuration checked 152 service returns, 1,663 instruction bytes,
  42 VDU bytes and 24 result bytes. The test models the calling contract
  and text cells. No firmware timing or graphics claim is implied.

### Electron display and devices, 11 December 2026

**ASM-11b** has a separate [Electron profile](../examples/assembler/ELECTRON.md)
using bw-board `100549c2`. The reference probe boots an independent Electron
emulator with OS and BASIC II. Two captures matched. Changing the immediate
operand from FF to 81 changed eight lit pixels to two. All seven normalized
mode hashes (601,600 RAM-backed pixels) and 24 key checks matched. The
comparison omits inter-row blank lines in modes 3 and 6 and uses steady
colours in mode 2. Five observed tone counter settings support the frequency
scale. Neither analogue output nor IRQ timing was measured on hardware.

The [source tests](../tests/assembler-electron.test.mjs) cover six device
lessons, seven Starter workshops and isolation. The [compiler tests](../tests/assembler-electron-wasm.test.mjs)
compare each lesson's instruction stream, VDU output, screen and final
frame across source, direct WASM and WASM workers on both targets. In
Brickwright the first store changes the rendered canvas at the watch,
and an edited AA survives an offline project round trip. The assembled
editor ran 45 lesson/profile combinations. The local webpack check used
separate asset and code passes without minification or module concatenation.

### Interactive Electron, 11 December 2026

**ASM-11c** is implemented for the source interpreter. The
[live lab](../examples/assembler/ELECTRON.md) keeps the same machine
through a keyboard wait, watch, step, operand edit and resume. Reverse steps and checkpoint restores
reconstruct state from the bounded history. The [worker checks](../tests/assembler-electron-live.test.mjs)
include polling for a chord beyond 100,000 instructions and atomic
refusal of stale edits. Offline Chromium exercises PIANO and checks
the waveform of timed ULA tones, rests, envelopes and cancellation.

**ASM-11d** has one [calibration fixture](../qualification/assembler-electron/README.md).
Seven modes matched 126 sampled write totals. All seven interrupt handlers
acknowledged the injected clock on row 100. Display-end and physical
latency remain open. **ASM-11e** covers [38 teaching listings](../examples/assembler/ELECTRON-WORKSHOPS.md)
and 36 live launches and returns in a browser. The
[expanded set](../examples/assembler/ELECTRON-EXPANDED.md) adds the 19
programs in both languages from `527d59be`. Tests exercise every sample
with scripted input and individual live characters. Each routine writes
to &72 and &73. The four extended workshops have separate experiments
for ear training, driver comparison, typing history and drawing recipes.
The lab keeps separate drafts. The Brickwright gallery has 121 selectable
combinations across the four mixed-language profiles.

### Live sessions and static firmware

- **ASM-11c, source checkpoints.** The [source worker](../examples/assembler/ELECTRON.md#save-and-restore-a-live-pause)
  can rebuild a paused generator from a versioned recording. Tests cover
  an unfinished line, OSRDCH inside CALL, queued keys during WAIT,
  patches, reverse steps, corrupted data and exhausted history. Four
  expanded workshops restart inside USR, rewind and complete an edited
  operation. The lab exports JSON. Brickwright carries the checkpoint
  with the active Code document in its project archive.
- **ASM-05 and ASM-11c, compiled execution.** Both [WASM hosts](../examples/assembler/ELECTRON-COMPILED.md)
  support interactive stops without unwinding the BASIC stack. The
  worker needs shared memory. The [mixed debugger](../examples/assembler/ELECTRON-COMPILED.md#step-from-basic-into-usr)
  supports BASIC breakpoints and statement steps on both targets. It
  inspects scalars and multidimensional arrays at a BASIC stop, steps
  into USR and returns through RTS. Tests restore a checkpoint before
  the call, change a source breakpoint from the guest, step across two
  statements on one line and rewind through the return. The browser check sends a real key,
  breaks at a BASIC line, watches a video write and steps through RTS.
  The [compiled session](../src/assembler/compiled-session.mjs) records
  input, timing, debugger stops and literal operand edits. Rewind reuses
  the artifact in a new worker and can stop inside a long Continue.
  Restore rebuilds from the listing, checks the replayed stops and compares
  the final machine snapshot. Both targets pass restore inside CALL.
- **ASM-06 and ASM-11e, Brickwright.** [Code #2666](https://github.com/CrispStrobe/brickwright/pull/2666)
  adds two compiled choices to the existing Electron panel. The source
  interpreter remains the offline default. Focused Chromium checks cover
  German INTRO to PIANO, a write watch, rewind, a live octave edit and
  explicit restore. A separate archive test restores the paused program
  from a project after clearing storage. Expanded INTRO shares emulated
  time, guided tour position, visits and DODGEMS records in Code.
  The [local word port](../examples/assembler/ELECTRON-COMPILED.md#local-starter-data)
  carries validated records for the 16 other expanded activities. The
  interpreter and both compiled workers ran all 76 gallery listings.
  The expanded checks compare completed records against the interpreter
  and replay a paused guest store with fresh and transferred data.
  The standalone Assembly Lab still runs the source interpreter.
- **ASM-09b, NMOS 6502 and W65C02.** The [object writer and linker](../examples/assembler/STATIC-6502.md)
  reject dynamic operands and emit relocatable ACK objects. All 151 and
  212 forms are tested. ACK `em_led` and the local linker agree at three
  origins per profile. The Eater demo uses 58 ROM bytes in a 32 KiB image,
  touches five distinct RAM bytes and transmits 42 on the simulated ACIA.
  This route accepts static units. No C or Pascal calling convention or
  physical board test is implied.

### Classroom comparisons on 11 December 2026

The [expanded lab](../examples/assembler/ELECTRON-EXPANDED.md#compare-basic-and-6502)
now compares recorded [street driving](../examples/assembler/DRIVER.md),
[fixed-point pixel plotting](../examples/assembler/WAVE.md) and a
[two-axis final approach](../examples/assembler/TERRAIN.md) alongside the
original vertical descent. All four exercises use guest RAM for the CPU
result. The measurement tables separate guest instruction counts and
modelled cycles from elapsed time on real hardware.

### Remaining integration

| ID | Scope | Definition of done |
| --- | --- | --- |
| ASM-11d | Timing | Extend the calibration to display-end requests, indexed instructions and measured IRQ latency. |
| ASM-11e | Transfers | Repeat the gallery, project reload and reset checks on the hosted editor with its configured build service. |
| ASM-11c | Compiled UI | Qualify the deployed editor and compiler service together, including cancellation and a mixed source checkpoint. |
| ASM-09b | Further targets | Add a qualified static unit for another processor and test its own object relocations, entry convention, error paths and memory costs. |

ASM-10 and ASM-12 retain their independent acceptance criteria.
