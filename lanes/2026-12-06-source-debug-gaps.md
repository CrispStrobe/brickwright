# Source debugging: remaining routes — survey, 6 December 2026

Status: research complete. Pico/RP2040 C, Skulpt Python and Z80 bench C are built on `integration/source-debug-dec5`. The Pico and Z80 routes wait for stc-compiler #34 to deploy; Z80 Resume also needs bw-board #852 in the pin.
Owner lane: Code IDE source debugging ([contract](../docs/CODE-IDE.md#source-level-debugging),
[plan](../PLAN.md)).

Checkouts read: brickwright `integration/source-debug-dec5`, stc-compiler `532c54d`,
ack `aa6dd3f72`, cowgol `c69bbcdf`, crisplogo. Local tools: cc65 2.19, SDCC 4.5.0,
the packaged ACK WASM compiler, logoc, arm-none-eabi-gcc 16.1.0.

## Pico / RP2040 C

- bw-board `src/rp2040js-debug.js` has everything a source machine needs:
  `state`, `run`, `halt`, `step('insn', n)`, code breakpoints anywhere (flash and
  SRAM), `readMem('code'|'sram')`, `regs()` with pc/sp/lr, `runFor`. Resuming from
  a breakpoint does not re-fire it (one-instruction grace after halt).
- Code's Run C sends `target: 'rp2040', format: 'bin'` to stc-compiler; the result
  is a raw SRAM image at 0x20000000. `build_arm` adds `-gdwarf-2` only for
  `symbols`/`disassemble`; it needs a `lines` option returning
  `{file, decodedLine}` like `services/riscv-cc`.
- The Cortex-M machine's call/return rules hold on the M0+. Its interrupt rule does
  not: rp2040js takes a pending exception before the instruction executes and
  stacks that instruction's own PC, and the handler's first instruction runs in the
  same step. The RP2040 machine therefore runs a taken exception natively back to
  the interrupted instruction and retries the step.
- Step out from a frameless leaf (no PUSH): fixed 2026-12-06. Machines whose
  calls link through a register (Cortex-M, RISC-V) declare
  `linkRegisterCalls`. The stepper counts the calls it descended into, and a
  return at depth 0 with SP back at the step's start leaves the frame.
- Pico BASIC is the PicoBB interpreter (UF2); compiled CrispBASIC for the Pico is
  refused (needs the Pico SDK), so there is no BASIC line table yet.

## Native CPU routes

| # | Route | Compiler | Line mapping | Target | Effort | Value |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Spectrum C and BASIC, Z80 bench, SDCC CP/M | SDCC (hosted `build_z80`) | honours `#line`; `--debug` writes absolute `.cdb` line rows; image unchanged (one test, 4.5.0) | ready (`z80-debug.js`) | Medium: service `lines`, `.cdb` reader, Z80 machine | High |
| 2 | ACK native CP/M (8080) and DOS: C, Pascal, M2, BASIC, Occam | **Built 2026-12-06.** ACK WASM with `-NL` | each `lin` stores the line to `hol0`, `lni` increments it. Built as an address map read from those stores in the image (no watch needed); DOS relocated to the load segment | done | done: `test/ack-cpm-source-debug.test.mjs`, `test/ack-dos-source-debug.test.mjs`. Fortran stays plain (f2c's lines) | done |
| 3 | Eater 6502 C | cc65 (hosted `build_6502`) | `cc65 -g` + `ld65 --dbgfile`: line rows with spans, physical C lines; image unchanged | ready (`m6502-debug.js`) | Medium | Medium |
| 4 | KIM-1 CrispBASIC | cl65 (services/kim1-crispbasic) | same `.dbg`; map physical C lines to BASIC through our own `#line` lowering | no KIM-1 debug target (runs in `createKim1Tty`) | Medium–high | Medium |
| 5 | Cowgol native (Z80, 8080, 8086, 6502) | cowgol | `cowfe -g` emits LINE but these backends drop it; they need ACK's `hol0` store | ready | Medium | Medium |
| 6 | SmallerC / Small-C (DOS) | — | none known | 8086 | High | Low |

ACK has no native stabs for these CPUs; `-Gline` exists only for the 8051 backend.
SDCC 4.5 also targets the 6502 (`-mmos6502`) and honours `#line` there.

Source machines (all stacks grow down):

- 6502: calls `JSR` (2 bytes pushed), IRQ/NMI/`BRK` (3); returns `RTS`, `RTI`.
  cc65 keeps C locals on a software stack, so the hardware SP alone identifies frames.
- Z80/8080: calls `CALL`, conditional `CALL`, `RST n`; IM1 and NMI push the PC;
  returns `RET`, conditional `RET`, `RETI`, `RETN`. SDCC calls through `jp (hl)`,
  so stepping into a function pointer is lost.
- 8086: calls `E8`, `FF /2`, `9A`, `FF /3` after prefixes; returns `C3`, `C2`, `CB`,
  `CA`, `CF`; `INT n` pushes 6 bytes. Compare SS:SP; rebase by the load CS.

Order: 1 → 2 → 3 → 5 → 4 → 6.

## Host-run languages

| Language | How Code runs it | Hook |
| --- | --- | --- |
| Python (Skulpt) | code-execution-workers.js, `asyncToPromise(importMainWithBody(...))` | `Sk.configure({debugging, breakpoints})`; every statement calls `Sk.breakpoints(file, line, col)`; a `'Sk.debug'` suspension carries `$lineno`, `$loc`, `$gbl` and the call chain, and its handler may return a promise (real pause) |
| JavaScript | `new AsyncFunction(...)`, no hooks | acorn instrumentation `__bwLine(N, depth)`; replay-to-stop like `prompt` |
| Logo | Compact Logo → logoc C89 → ACK EM | logoc emits no `#line`; adding it gives Logo the existing EM route |
| Pascal-P5 | `createP5Runner` | pint line markers (guess) |
| G-Pascal | guest ROM on the Eater 6502 | guest-level only; low value |
| CrispBASIC WASM | Asyncify build; `sourceMap[basicLine]` exists | a sync `crisp_host_line(line, depth)` import on the new-line path plus an async pause import (patch point is a guess) |

Design: extract the step decisions of `em-source-session` into a `line-event-session`
driven by `{line, file, depth}` events (stop ids, reasons, breakpoints,
`line`/`line-over`/`line-out`). Each runtime supplies a probe
`{mode: 'live' | 'replay', start({shouldStop}), resume(), stop(), locals?()}`.
A `createLineEventIdeAdapter`, modelled on em-ide-adapter.js, publishes the step
kinds, location and breakpoints, offers Pause only for live probes, and registers
with `codeIdeSessionFor(vm)`. ACK/Cowgol native (route 2) can feed the same session
from the `hol0` watch.

First slice: Skulpt Python — `debugging: true`, a `breakpoints` callback over a
worker-side table and the step state, an `'Sk.debug'` handler that awaits a resume
message, the extracted step core, worker messages `debug-config` / `debug-stop` /
`debug-resume`, the adapter, and a Node test of one breakpoint stop per FOR
iteration plus the step sequence.
