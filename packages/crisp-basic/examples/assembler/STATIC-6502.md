# Static 6502 objects and Eater firmware

[ASM-09b](../../docs/assembler-roadmap.md) supports the NMOS 6502 and
W65C02. The [static assembler](../../src/assembler/static-6502.mjs)
uses the same BASIC parser and instruction encoders as the Assembly Lab.
It produces a relocatable ACK object from each static source file. The
objects can be linked offline without the ACK tools.

## Build a ROM

Run from the CrispBASIC root with Node 22 or later. Use a fresh output
directory each time. The tool refuses to overwrite files.

```sh
out=$(mktemp -d)
tool=scripts/assemble-static-6502.mjs
src=examples/assembler/firmware
node "$tool" object w65c02 "$src/main.sbas" "$out/main.o" multiply
node "$tool" object w65c02 "$src/multiply.sbas" "$out/multiply.o"
node "$tool" link 0x2000 "$out/code.bin" "$out/main.o" "$out/multiply.o"
node "$tool" rom entry "$out/eater.rom" "$out/main.o" "$out/multiply.o"
```

[main.sbas](firmware/main.sbas) initializes the W65C51 ACIA for 19200
8N1 and calls [multiply.sbas](firmware/multiply.sbas) with X = 6. The
final argument `multiply` on the first command declares the imported
label. The routine adds 7 six times and stores 42 at `&0200`. The caller
sends that byte as a single asterisk on the serial port and returns with
42 in A. Change the constant expression to `3*3`, rebuild and expect 54,
the character **6**.

The raw `link` command places the two routines at `&2000` and reports
symbol addresses. The ROM command adds its own startup object and links
from `&8000` into a 32 KiB image. Reset disables maskable interrupts,
clears decimal mode, initializes the hardware stack and calls `entry`.
The CPU loops at `cb_exit` after RTS. NMI and IRQ vectors point to a
single RTI. The ROM uses the [Eater address map](../../compiler-platforms/retro/eater6502.cfg).
No BASIC runtime, guest allocator, monitor ROM or host call is required.

| Resource | Demo |
| --- | ---: |
| Entry routine including ACIA setup | 24 bytes |
| Multiply routine | 16 bytes |
| Startup and RTI | 12 bytes |
| Vectors | 6 bytes |
| Used ROM | 58 bytes |
| Image including FF padding | 32,768 bytes |
| Observed RAM writes to distinct addresses | 5 bytes |

The five RAM bytes are the result and four stack bytes for two nested
JSRs. This is a measured execution path with no interrupt delivery.
It places no upper bound on stack use in other programs. Both profiles
produce SHA-256 `da9825c6d3883e5e4bdba9c5d3bbb1d7e087e0ce8f77f608c7f8789d35a26b9b`
for this sample, which uses common opcodes.

## Static units and API

The examples use the extension `.sbas` to identify standalone static
units. The API accepts plain BASIC source text with optional line numbers.

```js
import {assembleStatic6502, linkStatic6502, buildEater6502Rom}
    from '@crispstrobe/crispbasic/assembler/static-6502';

const opts = {assembler: 'w65c02'};
const caller = assembleStatic6502('[.entry JSR value:STA &0200:RTS]',
    {...opts, imports: ['value']});
const routine = assembleStatic6502('n%=6*7\n[.value LDA #n%:RTS]', opts);
const {bytes, symbols} = linkStatic6502([caller, routine], {origin: 0x2000});
const {rom, resources} = buildEater6502Rom([caller, routine]);
```

- Select `nmos6502` (the API default) or `w65c02` consistently across
  objects. The linker accepts a list of byte arrays. Symbol names are
  case-sensitive. All dot labels are exported and must be unique across
  objects. The startup reserves `cb_reset`, `cb_exit` and `cb_irq`.
- Each unit can begin with single assignments to integer constants
  ending in `%`. Operands accept signed 32-bit integer constants, earlier
  constants, parentheses, unary signs, addition, subtraction and
  multiplication. Arithmetic overflow is an error. Only checked assembly
  is available. Omit OPT or specify `OPT 2`.
- Absolute operands and EQUW accept a label plus an unsigned 16-bit
  constant offset. A symbolic address always retains its full width.
  Explicit numeric addresses still select zero page where available.
  Relative branches require a local label within range. They are resolved
  at assembly time, including W65C02 bit branches. EQUB, EQUW, EQUD and
  literal Latin-1 EQUS data are supported.
- Undeclared variables, runtime input, loops, P%/O% changes, immediate
  address fragments and external relative branches are refused. Use the
  [dynamic profile](README.md) for run-time code generation. Static units
  provide a separate build route. The ordinary BASIC compiler, its compact
  C89 board adapters and their calling conventions are unchanged.

The [object codec](../../src/assembler/ack-6502.mjs) implements a subset of
[ACK out.h](https://github.com/CrispStrobe/ack/blob/63e74acc3266b6115e1cc53c451fc90e93b43cbd/h/out.h)
with stamp 0, one alignment-1 text section, RELO2 records and a symbol
table. The local section name identifies the CPU for the offline linker.
The linker validates this subset, checks every patch location and rejects
address overflow. The generic ACK linker does not enforce the CPU marker.
Symbols refer to raw assembly entry points with caller-defined register
conventions. No ACK C or Pascal ABI wrapper is implied.

## Qualification

```sh
node --test tests/assembler-static-6502.test.mjs

# Include the independent linker and full board model.
ACK_LED=/path/to/em_led ASM_BW_BOARD=/path/to/bw-board \
    node --test tests/assembler-static-6502.test.mjs
```

The [tests](../../tests/assembler-static-6502.test.mjs) check all 151 NMOS
and 212 W65C02 forms, branch boundaries, malformed objects, the CLI and
both reset paths. They also compare a relocated table against dynamic
two-pass offset assembly. Two optional tests ran on 11 December 2026.

- [ACK em_led](https://github.com/CrispStrobe/ack/tree/63e74acc3266b6115e1cc53c451fc90e93b43cbd/util/led)
  linked four objects at `&2000`, `&8000` and `&FEFB` for each profile.
  All six results matched byte for byte. The reset tests executed the
  externally linked text at `&8000` in both CPU cores.
- The [bw-board EATER6502 preset](https://github.com/CrispStrobe/bw-board/blob/02f1caed17172e2cb2cd365e937b678ab408aa06/src/m6502-machine.js)
  ran the W65C02 ROM for 5,000 steps and reported one transmitted byte,
  42, with the same value in RAM. Physical hardware remains untested.
