# Expanded KIM-1 Compact CrispBASIC qualification

The compiler emits compact C89, links for the NMOS 6502 with cc65 and writes
Intel HEX for the existing KIM-1 program loader. The source and runtime fit in
the `$2000`–`$3BFF` RAM range. A 1 KiB software stack sits at `$3C00`–`$3FFF`.
The application uses the KIM monitor’s ROM TTY entry at `$1EA0` and returns to
`KIM>` at `$1C4F`. The KIM-1 target requires RAM expansion and a 300-baud
monitor terminal.

The execution check uses Brickwright’s [pinned bw-board source](https://github.com/CrispStrobe/bw-board/tree/b63701e58f47b949503a0779eb8453bab3262c91).
It installs the compiled Intel HEX on an already booted KIM-1, sends `2000 G`
over the emulated 300-baud line and observes the output and prompt produced by
executing the shipped monitor ROM and NMOS CPU. The normal case prints
`TOTAL 15` twice across two launches on the same machine. The corrupt-image
check exercises the monitor import boundary. Division by zero prints
`BASIC line 3: division by zero`, skips the following print and returns to the
monitor. This replay covers the emulator. Physical hardware and a dedicated
Brickwright Code profile remain to be qualified.

With Node 22, cc65 installed and the pinned bw-board source available in a
separate checkout, run:

```sh
CRISPBASIC_KIM1_BOARD=/path/to/bw-board node --test tests/compiler-kim1.test.mjs
node bin/crispbasic.mjs compile program.bas --target kim1 -o program.hex
```
